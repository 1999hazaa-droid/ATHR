-- =====================================================
-- تقوية أمان متجر روا (مراجعة 2026-12-22)
-- يُشغَّل بعد setup.sql. لو أعدت تشغيل setup.sql فأعد تشغيل هذا الملف بعده،
-- لأنه يلفّ دوال الزوار بحدود عدد المحاولات.
-- آمن للتكرار.
-- =====================================================

-- ---------- 1) حدود عدد الطلبات وسجل الأمان (خارج واجهة الـ API) ----------
create table if not exists private.rate_hits (
    bucket       text not null,
    key          text not null,
    window_start timestamptz not null,
    hits         int  not null default 0,
    primary key (bucket, key, window_start)
);
alter table private.rate_hits enable row level security;

create table if not exists private.security_events (
    id     bigint generated always as identity primary key,
    at     timestamptz not null default now(),
    kind   text not null,
    ip     text,
    detail text
);
alter table private.security_events enable row level security;
revoke all on private.rate_hits, private.security_events from anon, authenticated;

-- عنوان الزائر كما يضعه Cloudflare أمام Supabase (لا يقدر الزائر يزوّره)
create or replace function private.client_ip() returns text
language plpgsql stable set search_path = pg_catalog as $$
declare h json;
begin
    h := nullif(current_setting('request.headers', true), '')::json;
    if h is null then return null; end if;
    return left(coalesce(h ->> 'cf-connecting-ip', nullif(split_part(h ->> 'x-forwarded-for', ',', 1), ''), 'unknown'), 60);
exception when others then
    return 'unknown';
end $$;

-- true = مسموح. المدير ودوال الخادم لا يُحسب عليهم حد
create or replace function private.rate_ok(p_bucket text, p_key text, p_max int, p_window interval) returns boolean
language plpgsql security definer set search_path = pg_catalog, public, private as $$
declare w timestamptz; n int; secs numeric := extract(epoch from p_window);
begin
    if p_key is null or p_key = '' then return true; end if;
    if coalesce(auth.role(), '') = 'service_role' or public.is_admin() then return true; end if;
    w := to_timestamp(floor(extract(epoch from now()) / secs) * secs);
    insert into private.rate_hits as r (bucket, key, window_start, hits)
    values (p_bucket, left(p_key, 60), w, 1)
    on conflict (bucket, key, window_start) do update set hits = r.hits + 1 where r.hits <= p_max
    returning r.hits into n;
    if n is null then return false; end if;
    if n > p_max then
        insert into private.security_events (kind, ip, detail) values ('rate_limit', private.client_ip(), p_bucket);
        return false;
    end if;
    if random() < 0.01 then
        delete from private.rate_hits where window_start < now() - interval '2 days';
        delete from private.security_events where at < now() - interval '90 days';
    end if;
    return true;
end $$;

-- البحث برقم الطلب والجوال: حد لكل عنوان، وقفل رقم الجوال بعد 10 محاولات خاطئة في الساعة
create or replace function private.lookup_ok(p_bucket text, p_phone text) returns boolean
language plpgsql security definer set search_path = pg_catalog, public, private as $$
begin
    if coalesce(auth.role(), '') = 'service_role' or public.is_admin() then return true; end if;
    if not private.rate_ok(p_bucket, private.client_ip(), 60, interval '10 minutes') then return false; end if;
    return coalesce((select sum(h.hits) from private.rate_hits h
                      where h.bucket = 'lookup_fail' and h.key = coalesce(p_phone, '')
                        and h.window_start > now() - interval '1 hour'), 0) < 10;
end $$;

create or replace function private.lookup_failed(p_phone text) returns void
language plpgsql security definer set search_path = pg_catalog, public, private as $$
declare n int;
begin
    if coalesce(p_phone, '') = '' or coalesce(auth.role(), '') = 'service_role' or public.is_admin() then return; end if;
    insert into private.rate_hits as r (bucket, key, window_start, hits)
    values ('lookup_fail', left(p_phone, 60), date_trunc('hour', now()), 1)
    on conflict (bucket, key, window_start) do update set hits = r.hits + 1
    returning r.hits into n;
    if n = 10 then
        insert into private.security_events (kind, ip, detail) values ('lookup_locked', private.client_ip(), 'محاولات بحث خاطئة متكررة');
    end if;
end $$;

revoke all on function private.client_ip(), private.rate_ok(text, text, int, interval), private.lookup_ok(text, text), private.lookup_failed(text) from public, anon, authenticated;

-- ---------- 2) حماية إدخال الطلبات من المتجر ----------
create or replace function private.guard_web_order() returns trigger
language plpgsql security definer set search_path = pg_catalog, public, private as $$
begin
    if public.is_admin() or coalesce(auth.role(), '') = 'service_role' then return new; end if;
    new.created_at := now();
    new.campaign := left(new.campaign, 80);
    new.cart_sid := left(new.cart_sid, 60);
    if coalesce(new.phone, '') !~ '^\+?[0-9 ]{8,20}$'
       or (new.gift_phone is not null and new.gift_phone !~ '^\+?[0-9 ]{8,20}$') then
        raise exception 'athr: رقم غير صالح' using errcode = '22023';
    end if;
    if not private.rate_ok('order_ip', private.client_ip(), 15, interval '1 hour')
       or not private.rate_ok('order_phone', private.athr_digits8(new.phone), 6, interval '1 hour') then
        raise log 'security: order rate limit reached';
        raise exception 'athr: طلبات كثيرة، حاول بعد قليل' using errcode = 'PT429';
    end if;
    return new;
end $$;
revoke all on function private.guard_web_order() from public, anon, authenticated;
drop trigger if exists athr_guard_order on public.orders;
-- يعمل قبل athr_recompute_order (الترتيب أبجدي) فلا يُخصم المخزون لطلب مرفوض
create trigger athr_guard_order before insert on public.orders for each row execute function private.guard_web_order();

-- أقل مبلغ لطريقة الدفع (مثل: الدفع عند الاستلام من 11 ر.ع) كان في المتصفح فقط، فنتحقق منه هنا بعد إعادة الحساب
create or replace function private.verify_payment_min() returns trigger
language plpgsql security definer set search_path = pg_catalog, public, private as $$
declare mn numeric;
begin
    if public.is_admin() or coalesce(auth.role(), '') = 'service_role' then return new; end if;
    select nullif(x.v ->> 'min_total', '')::numeric into mn
      from public.store_settings s, jsonb_array_elements(coalesce(s.config #> '{order,payments}', '[]')) as x(v)
     where s.id = 1 and coalesce((x.v ->> 'enabled')::boolean, false) and x.v ->> 'name' = new.payment_name
       and (jsonb_array_length(coalesce(x.v -> 'countries', '[]')) = 0 or x.v -> 'countries' ? new.country)
     limit 1;
    if coalesce(mn, 0) > 0 and round(new.subtotal - new.discount, 3) < mn then
        raise exception 'athr: طريقة الدفع غير متاحة لهذا المبلغ' using errcode = '22023';
    end if;
    return new;
end $$;
revoke all on function private.verify_payment_min() from public, anon, authenticated;
drop trigger if exists athr_verify_payment on public.orders;
create trigger athr_verify_payment before insert on public.orders for each row execute function private.verify_payment_min();

-- ---------- 3) لفّ دوال الزوار بالحدود (المنطق الأصلي كما هو) ----------
do $move$
declare f record;
begin
    for f in select * from (values
        ('order_track', 'text, text'), ('invoice_get', 'text, text'), ('support_status', 'text, text'),
        ('support_create', 'text, text, text, text, text'), ('review_submit', 'text, text, uuid, text, integer, text'),
        ('loyalty_status', 'text, text'), ('check_coupon', 'text'), ('request_restock', 'uuid, text, text, text'),
        ('cart_capture', 'text, jsonb, text, text, text, boolean')) as v(name, args)
    loop
        if to_regprocedure(format('private.%I(%s)', f.name || '_impl', f.args)) is not null then
            -- أعيد إنشاء الأصلية (setup.sql): نأخذ النسخة الأحدث
            if exists (select 1 from pg_proc p where p.oid = to_regprocedure(format('public.%I(%s)', f.name, f.args))
                        and position(f.name || '_impl' in p.prosrc) = 0) then
                execute format('drop function private.%I(%s)', f.name || '_impl', f.args);
            else
                continue;
            end if;
        end if;
        execute format('alter function public.%I(%s) set schema private', f.name, f.args);
        execute format('alter function private.%I(%s) rename to %I', f.name, f.args, f.name || '_impl');
        execute format('revoke all on function private.%I(%s) from public, anon, authenticated', f.name || '_impl', f.args);
    end loop;
end $move$;

create or replace function public.order_track(p_no text, p_phone text) returns jsonb
language plpgsql volatile security definer set search_path = pg_catalog, public, private as $$
declare r jsonb; k text := private.athr_digits8(p_phone);
begin
    if not private.lookup_ok('order_track', k) then perform set_config('response.status', '429', true); return null; end if;
    r := private.order_track_impl(p_no, p_phone);
    if r is null then perform private.lookup_failed(k); end if;
    return r;
end $$;

create or replace function public.invoice_get(p_no text, p_phone text) returns jsonb
language plpgsql volatile security definer set search_path = pg_catalog, public, private as $$
declare r jsonb; k text := private.athr_digits8(p_phone);
begin
    if not private.lookup_ok('invoice_get', k) then perform set_config('response.status', '429', true); return null; end if;
    r := private.invoice_get_impl(p_no, p_phone);
    if r is null then perform private.lookup_failed(k); end if;
    return r;
end $$;

create or replace function public.support_status(p_ticket_no text, p_phone text) returns jsonb
language plpgsql volatile security definer set search_path = pg_catalog, public, private as $$
declare r jsonb; k text := private.athr_digits8(p_phone);
begin
    if not private.lookup_ok('support_status', k) then perform set_config('response.status', '429', true); return null; end if;
    r := private.support_status_impl(p_ticket_no, p_phone);
    if r is null then perform private.lookup_failed(k); end if;
    return r;
end $$;

create or replace function public.support_create(p_order_no text, p_phone text, p_name text, p_type text, p_message text) returns jsonb
language plpgsql volatile security definer set search_path = pg_catalog, public, private as $$
declare r jsonb; k text := private.athr_digits8(p_phone);
begin
    if not private.lookup_ok('support_create_any', k)
       or not private.rate_ok('support_create', private.client_ip(), 10, interval '1 hour') then
        return jsonb_build_object('error', 'too_many');
    end if;
    r := private.support_create_impl(p_order_no, p_phone, p_name, p_type, p_message);
    if r ->> 'error' = 'order_mismatch' then perform private.lookup_failed(k); end if;
    return r;
end $$;

create or replace function public.review_submit(p_order_no text, p_phone text, p_product uuid, p_name text, p_rating integer, p_text text) returns jsonb
language plpgsql volatile security definer set search_path = pg_catalog, public, private as $$
declare r jsonb; k text := private.athr_digits8(p_phone);
begin
    if not private.lookup_ok('review_any', k)
       or not private.rate_ok('review_submit', private.client_ip(), 15, interval '1 hour') then
        return jsonb_build_object('error', 'too_many');
    end if;
    r := private.review_submit_impl(p_order_no, p_phone, p_product, p_name, p_rating, p_text);
    if r ->> 'error' = 'order_mismatch' then perform private.lookup_failed(k); end if;
    return r;
end $$;

create or replace function public.loyalty_status(ph text, ono text) returns jsonb
language plpgsql volatile security definer set search_path = pg_catalog, public, private as $$
declare r jsonb; k text := private.athr_digits8(ph);
begin
    if not private.lookup_ok('loyalty', k) then perform set_config('response.status', '429', true); return null; end if;
    r := private.loyalty_status_impl(ph, ono);
    if r ->> 'ok' = 'false' then perform private.lookup_failed(k); end if;
    return r;
end $$;

create or replace function public.check_coupon(c text) returns jsonb
language plpgsql volatile security definer set search_path = pg_catalog, public, private as $$
begin
    if not private.rate_ok('coupon', private.client_ip(), 30, interval '10 minutes') then
        perform set_config('response.status', '429', true); return jsonb_build_object('error', 'too_many');
    end if;
    return private.check_coupon_impl(c);
end $$;

create or replace function public.request_restock(p uuid, n text, ph text, c text) returns void
language plpgsql volatile security definer set search_path = pg_catalog, public, private as $$
begin
    if not private.rate_ok('restock', private.client_ip(), 15, interval '1 hour') then
        perform set_config('response.status', '429', true); return;
    end if;
    perform private.request_restock_impl(p, n, ph, c);
end $$;

create or replace function public.cart_capture(p_sid text, p_items jsonb, p_phone text, p_name text, p_country text, p_consent boolean) returns void
language plpgsql volatile security definer set search_path = pg_catalog, public, private as $$
begin
    if not private.rate_ok('cart', private.client_ip(), 120, interval '10 minutes') then
        perform set_config('response.status', '429', true); return;
    end if;
    perform private.cart_capture_impl(p_sid, p_items, p_phone, p_name,
        case when p_country ~ '^[A-Z]{2}$' then p_country else 'OM' end, p_consent);
end $$;

-- ---------- 4) سجل محاولات الدخول الفاشلة (من صفحة الدخول) ----------
create or replace function public.security_login_failed() returns void
language plpgsql volatile security definer set search_path = pg_catalog, public, private as $$
begin
    if private.rate_ok('login_fail', private.client_ip(), 30, interval '1 hour') then
        insert into private.security_events (kind, ip, detail) values ('login_failed', private.client_ip(), null);
    end if;
end $$;

create or replace function public.security_recent() returns jsonb
language plpgsql stable security definer set search_path = pg_catalog, public, private as $$
begin
    if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
    return coalesce((select jsonb_agg(to_jsonb(x)) from
        (select at, kind, ip, detail from private.security_events order by id desc limit 50) x), '[]'::jsonb);
end $$;

do $grants$
declare f record;
begin
    for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'public' and p.proname in ('order_track','invoice_get','support_status','support_create',
                    'review_submit','loyalty_status','check_coupon','request_restock','cart_capture','security_login_failed')
    loop
        execute format('revoke all on function %s from public', f.sig);
        execute format('grant execute on function %s to anon, authenticated, service_role', f.sig);
    end loop;
end $grants$;
revoke all on function public.security_recent() from public, anon;
grant execute on function public.security_recent() to authenticated;

-- ---------- 5) تضييق الصلاحيات ----------
-- التقييمات تمر فقط عبر review_submit (يتحقق من الطلب)، بدون إدخال مباشر
drop policy if exists "visitors send reviews for approval" on public.reviews;
-- جدول قديم غير مستعمل كان يقبل إدخال أي زائر
drop policy if exists "visitors log events" on public.events;
revoke insert on public.events from anon;
revoke all on public.ad_slide_events from anon;
revoke insert, update, delete on public.ad_slide_events from authenticated;
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke truncate, references, trigger on tables from anon, authenticated;

-- ---------- 6) رفع الملفات: النوع والحجم على الخادم ----------
update storage.buckets
   set file_size_limit = 52428800,
       allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime']
 where id = 'product-images';

-- ---------- 7) التقييمات المعتمدة تظهر للزوار (بدون رقم الطلب) ----------
drop policy if exists "visitors read approved reviews" on public.reviews;
create policy "visitors read approved reviews" on public.reviews
    for select to anon using (status = 'approved');
drop policy if exists "admin reads all reviews" on public.reviews;
create policy "admin reads all reviews" on public.reviews
    for select to authenticated using ((select public.is_admin()));
revoke select on public.reviews from anon;
grant select (id, created_at, product_id, name, rating, text, status, verified) on public.reviews to anon;
