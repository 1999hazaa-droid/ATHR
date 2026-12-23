/* =====================================================
   ROA STORE — قوالب الصفحات (HTML)
   دوال نقية تستعملها واجهة المتجر في المتصفح، وسكربت بناء
   صفحات جوجل (tools/build.mjs) لتطابق الصفحة قبل وبعد التحميل.
   كل نص للزائر يمر عبر t() ليظهر بالعربي أو الإنجليزي.
===================================================== */

(function (root) {
    "use strict";

    const ATHR = root.ATHR;
    const esc = ATHR.escape;
    const t = ATHR.t;
    const L = ATHR.L;
    const V = ATHR.views = {};

    // =====================================================
    // CONTEXT
    // =====================================================

    // v = { cfg, products, categories, reviews, country, cartQty(id), prerender }
    V.ctx = function (o) {
        const cfg = o.cfg;
        const products = (o.products || []).filter((p) => p.is_visible !== false)
            .slice().sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
        const categories = (o.categories || []).slice().sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
        const byId = new Map(products.map((p) => [p.id, p]));
        const catById = new Map(categories.map((c) => [c.id, c]));
        const counts = new Map();
        const groups = ATHR.buildGroups(products, cfg);
        const seenGroup = new Set();
        products.forEach((p) => {
            const g = groups.get(p.id);
            if (g) {
                if (seenGroup.has(g)) return;
                seenGroup.add(g);
            }
            counts.set(p.category_id, (counts.get(p.category_id) || 0) + 1);
        });
        const reviews = (o.reviews || []).filter((r) => r && r.text);
        const reviewsByProduct = new Map();
        reviews.forEach((r) => {
            if (!r.product_id) return;
            const g = groups.get(r.product_id);
            const keys = g ? g.map((p) => p.id) : [r.product_id];
            keys.forEach((k) => {
                if (!reviewsByProduct.has(k)) reviewsByProduct.set(k, []);
                reviewsByProduct.get(k).push(r);
            });
        });
        // الإثبات الاجتماعي (أرقام حقيقية من social_proof): أرقام كل ألوان التصميم الواحد معاً
        const proof = o.proof && o.proof.p ? o.proof : null;
        const proofById = new Map();
        if (proof) {
            const serverNow = (Number(new Date(proof.at)) || Date.now()) + Math.max(0, Date.now() - (Number(proof.recv) || Date.now()));
            const designKey = (p) => `${p.category_id || ""}|${String(p.name || "").trim()}`;
            products.forEach((p) => {
                const g = groups.get(p.id) || [p];
                let nMax = 0;
                let f = 0;
                let last = 0;
                g.forEach((x) => {
                    const r = proof.p[x.id];
                    if (!r) return;
                    nMax = Math.max(nMax, Number(r.n) || 0);
                    f += Number(r.f) || 0;
                    const at = r.last ? Number(new Date(r.last)) || 0 : 0;
                    if (at > last) last = at;
                });
                const keys = new Set(g.map(designKey));
                const n = g.length > 1 && keys.size === 1 && proof.g && proof.g[[...keys][0]] ? Number(proof.g[[...keys][0]]) : nMax;
                if (n || f || last) proofById.set(p.id, { n, f, ago: last ? Math.max(0, serverNow - last) : null });
            });
        }
        // المبيعات الفعلية (من الطلبات عبر top_sellers): وحدات كل تصميم بكل ألوانه
        const sold = new Map();
        (Array.isArray(o.top) ? o.top : []).forEach((r) => {
            const pr = byId.get(r && r.product_id);
            if (!pr) return;
            const g = groups.get(pr.id);
            const key = g ? g[0].id : pr.id;
            sold.set(key, (sold.get(key) || 0) + (Number(r.units) || 0));
        });
        // أزواج المنتجات المشتراة معاً فعلاً (من الطلبات الحقيقية، طلبان فأكثر)
        const pairs = new Map();
        (Array.isArray(o.pairs) ? o.pairs : []).forEach((r) => {
            const n = Number(r && r.n) || 0;
            if (!r || !byId.has(r.a) || !byId.has(r.b) || n < 2) return;
            if (!pairs.has(r.a)) pairs.set(r.a, new Map());
            if (!pairs.has(r.b)) pairs.set(r.b, new Map());
            pairs.get(r.a).set(r.b, (pairs.get(r.a).get(r.b) || 0) + n);
            pairs.get(r.b).set(r.a, (pairs.get(r.b).get(r.a) || 0) + n);
        });
        return (V._ctx = {
            pairs,
            cfg,
            products,
            categories,
            reviews,
            proof,
            proofById,
            sold,
            country: o.country || ATHR.BASE_COUNTRY,
            cartQty: o.cartQty || (() => 0),
            isFav: o.isFav || (() => false),
            prerender: Boolean(o.prerender),
            byId,
            catById,
            counts,
            groups,
            reviewsByProduct,
            colorById: new Map((cfg.colors || []).map((c) => [c.id, c]))
        });
    };

    // =====================================================
    // SMALL HELPERS
    // =====================================================

    const fill = (v, text, extra) => ATHR.fill(text, v.cfg, extra);
    const ct = (v, path) => ATHR.ct(v.cfg, path);
    const money = (v, n) => ATHR.money(n, v.cfg);
    const isBase = (v) => v.country === ATHR.BASE_COUNTRY;
    const local = (v, n) => ATHR.moneyIn(n, v.cfg, v.country);
    const sep = () => t("، ");
    V.money = money;
    V.local = local;
    V.fill = fill;
    V.ct = ct;

    const ICON = {
        filter: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
        truck: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.5h11v9.5H3z"/><path d="M14 9.5h4l3 3.2V16h-7z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/></svg>',
        card: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h3"/></svg>',
        check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
        share: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4M8.2 13.2l7.6 4"/></svg>',
        gift: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5V20h14v-7.5M12 8.5V20M12 8.5C10 4 6.5 5 7.5 7.2 8.2 8.5 12 8.5 12 8.5ZM12 8.5c2-4.5 5.5-3.5 4.5-1.3-.7 1.3-4.5 1.3-4.5 1.3Z"/></svg>',
        tag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 12.2V4.5h7.7l9.3 9.3-7.7 7.7z"/><circle cx="8" cy="9" r="1.4"/></svg>',
        chevron: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6"/></svg>',
        home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.5 12 4l8 6.5"/><path d="M6 9v10.5h4.5V14h3v5.5H18V9"/></svg>',
        sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/></svg>',
        moon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10Z"/></svg>',
        auto: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4v16a8 8 0 0 0 0-16Z" class="fill"/></svg>',
        user: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.2-3.8 4-5.5 7.5-5.5s6.3 1.7 7.5 5.5"/></svg>',
        users: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8.5" r="3.3"/><path d="M3 19.5c.9-3.3 3.2-4.9 6-4.9s5.1 1.6 6 4.9"/><path d="M15.2 5.6a3.2 3.2 0 0 1 0 6M17.3 14.9c1.8.6 3 2.1 3.7 4.6"/></svg>',
        clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
        verified: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.2 1.6 2.7-.2.9 2.6 2.2 1.6-.9 2.6.9 2.6-2.2 1.6-.9 2.6-2.7-.2L12 21l-2.2-1.6-2.7.2-.9-2.6-2.2-1.6.9-2.6-.9-2.6 2.2-1.6.9-2.6 2.7.2Z"/><path d="M8.6 12.2l2.3 2.3 4.6-4.8"/></svg>',
        grid: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/></svg>',
        globe: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.6 5.2 3.6 8.5s-1.2 6.1-3.6 8.5c-2.4-2.4-3.6-5.2-3.6-8.5S9.6 5.9 12 3.5Z"/></svg>',
        side: '<svg class="side" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg>',
        heart: '<svg class="heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3s-7.8-4.6-7.8-10.3A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.8 2.7c0 5.7-7.8 10.3-7.8 10.3Z"/></svg>',
        star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>',
        bell: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15l1.5-2Z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>',
        instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1.1" class="fill"/></svg>',
        tiktok: '<svg class="solid" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>'
    };
    V.icon = ICON;

    V.waIcon = () => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6a9.3 9.3 0 0 0-8 14.1L2.7 21.4l4.8-1.3A9.3 9.3 0 1 0 12 2.6Z"/><path class="wa-glyph" d="M8.4 7.6c.2-.4.4-.4.7-.4h.6c.2 0 .4.1.5.4l.8 1.8c.1.3.1.5-.1.7l-.7.8c.7 1.3 1.7 2.3 3 3l.8-.7c.2-.2.4-.2.7-.1l1.8.8c.3.1.4.3.4.5v.6c0 .3-.1.5-.4.7-.4.3-1 .5-1.6.5-1.4 0-3.2-.8-4.7-2.3S8 9.9 8 8.5c0-.4.1-.7.4-.9Z"/></svg>';

    // روابط حسابات التواصل: إنستغرام وتيك توك بأيقونتيهما، والباقي بالاسم
    // الأيقونات من مكتبة Simple Icons العامة
    const SOCIAL = [
        { re: /instagram\.com/i, key: "instagram", label: "Instagram" },
        { re: /tiktok\.com/i, key: "tiktok", label: "TikTok" },
        { re: /snapchat\.com/i, key: "snapchat", label: "Snapchat" },
        { re: /(^|\/\/|\.)(x|twitter)\.com/i, key: "x", label: "X" },
        { re: /facebook\.com/i, key: "facebook", label: "Facebook" },
        { re: /youtube\.com|youtu\.be/i, key: "youtube", label: "YouTube" }
    ];
    V.socials = function (v, cls = "soc") {
        return (v.cfg.texts.socials || []).filter((s) => s.name && ATHR.isUrl(s.url)).map((s) => {
            const known = SOCIAL.find((x) => x.re.test(s.url));
            if (!known) return `<a class="${cls}" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>`;
            const label = s.name || known.label;
            return `<a class="${cls} ${cls}-icon" href="${esc(s.url)}" target="_blank" rel="noopener" aria-label="${esc(label)}" title="${esc(label)}"><span class="soc-ico" style="--icon:url('https://cdn.jsdelivr.net/npm/simple-icons@13/icons/${known.key}.svg')" aria-hidden="true"></span></a>`;
        }).join("");
    };

    V.colorOf = (v, p) => v.colorById.get(p.color_id) || null;
    V.label = (v, p) => ATHR.displayLabel(p, v.cfg);
    V.pname = (p) => L(p, "name");
    // اسم طريقة الدفع مع حدّها الأدنى إن وُجد: «الدفع عند الاستلام (للطلبات من 11 ر.ع)»
    V.payLabel = (v, p) => Number(p.min_total) > 0 ? t("{name} (للطلبات من {amount})", { name: L(p, "name"), amount: ATHR.trimZeros(money(v, p.min_total)) }) : L(p, "name");
    V.cname = (c) => L(c, "name");
    V.img = (p) => p.thumb_url || ATHR.thumb(p.image_url, "s");
    V.big = (p) => ATHR.thumb(p.image_url, "m");
    V.catOf = (v, p) => v.catById.get(p.category_id) || null;
    V.description = (v, p) => {
        const own = String(L(p, "description") || "").trim();
        if (own) return own;
        const cat = V.catOf(v, p);
        return cat ? String(L(cat, "description") || "").trim() : "";
    };
    V.countryName = (c) => L(c, "name");

    // قائمة البطاقات: لون واحد فقط من كل تصميم
    V.listings = function (v, list) {
        const seen = new Set();
        const out = [];
        list.forEach((p) => {
            const g = v.groups.get(p.id);
            if (g) {
                if (seen.has(g)) return;
                seen.add(g);
                const firstAvailable = g.find((x) => x.is_available !== false && list.includes(x)) || p;
                out.push(firstAvailable);
                return;
            }
            out.push(p);
        });
        return out;
    };

    // الأكثر مبيعاً = وحدات الطلبات الفعلية (v.sold)، والأحدث = تاريخ الإضافة الفعلي
    V.unitsOf = (v, p) => v.sold.get((v.groups.get(p.id) || [p])[0].id) || 0;
    V.sortList = function (list, sort) {
        const out = list.slice();
        const v = V._ctx;
        if (sort === "asc") out.sort((a, b) => a.price - b.price);
        else if (sort === "desc") out.sort((a, b) => b.price - a.price);
        else if (sort === "best" && v) { const idx = new Map(out.map((p, i) => [p, i])); out.sort((a, b) => V.unitsOf(v, b) - V.unitsOf(v, a) || idx.get(a) - idx.get(b)); }
        else if (sort === "new") { const idx = new Map(out.map((p, i) => [p, i])); out.sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")) || idx.get(a) - idx.get(b)); }
        return out;
    };

    V.reviewStats = function (list) {
        if (!list || !list.length) return null;
        const avg = list.reduce((s, r) => s + Number(r.rating || 0), 0) / list.length;
        return { avg: Math.round(avg * 10) / 10, count: list.length };
    };

    V.stars = function (rating, cls = "") {
        const r = Math.max(0, Math.min(5, Number(rating) || 0));
        const full = Math.round(r);
        return `<span class="stars ${cls}" role="img" aria-label="${esc(t("{r} من 5", { r }))}">${"★".repeat(full)}<span class="off">${"★".repeat(5 - full)}</span></span>`;
    };

    // =====================================================
    // الإثبات الاجتماعي: أرقام حقيقية فقط، ولا يظهر رقم قبل حدّه الأدنى (من لوحة التحكم)
    // =====================================================

    V.proofOf = function (v, p) {
        const pc = v.cfg.proof || {};
        const r = v.proofById && v.proofById.get(p.id);
        if (!r) return null;
        const dayMs = 864e5;
        const out = {
            n: pc.counts !== false && r.n >= Math.max(1, Number(pc.min_buyers) || 3) ? r.n : 0,
            f: pc.favs !== false && v.cfg.sales.favorites !== false && r.f >= Math.max(1, Number(pc.min_favs) || 5) ? r.f : 0,
            ago: pc.last !== false && r.ago !== null && r.ago <= Math.max(1, Number(pc.recent_days) || 7) * dayMs ? r.ago : null
        };
        return out.n || out.f || out.ago !== null ? out : null;
    };

    // «قبل 3 ساعات»
    V.ago = function (ms) {
        const h = Math.floor(ms / 36e5);
        const d = Math.floor(ms / 864e5);
        if (ATHR.isEn()) {
            if (h < 1) return "less than an hour ago";
            if (d < 1) return h === 1 ? "1 hour ago" : `${h} hours ago`;
            return d === 1 ? "yesterday" : `${d} days ago`;
        }
        if (h < 1) return "قبل أقل من ساعة";
        if (d < 1) return h === 1 ? "قبل ساعة" : h === 2 ? "قبل ساعتين" : h <= 10 ? `قبل ${h} ساعات` : `قبل ${h} ساعة`;
        return d === 1 ? "أمس" : d === 2 ? "قبل يومين" : d <= 10 ? `قبل ${d} أيام` : `قبل ${d} يوماً`;
    };

    // «12 عميلاً طلبوه»
    V.buyersText = function (n) {
        if (ATHR.isEn()) return n === 1 ? "1 customer ordered this" : `${n} customers ordered this`;
        if (n === 1) return "عميل واحد طلبه";
        if (n === 2) return "عميلان طلباه";
        return n <= 10 ? `${n} عملاء طلبوه` : `${n} عميلاً طلبوه`;
    };

    // «أضافه 5 أشخاص للمفضلة»
    V.favsText = function (n) {
        if (ATHR.isEn()) return n === 1 ? "Saved by 1 person" : `Saved by ${n} people`;
        const who = n === 1 ? "شخص واحد" : n === 2 ? "شخصان" : n <= 10 ? `${n} أشخاص` : `${n} شخصاً`;
        return `أضافه ${who} للمفضلة`;
    };

    // «25 عميلاً طلبوا من روا» (أعلى الصفحة الرئيسية)
    V.storeTotal = function (v) {
        const pc = v.cfg.proof || {};
        const n = v.proof && Number(v.proof.total);
        if (pc.total === false || !n || n < Math.max(1, Number(pc.min_total) || 20)) return "";
        const name = ATHR.storeName(v.cfg);
        if (ATHR.isEn()) return `${n} customers ordered from ${name}`;
        if (n === 1) return `عميل واحد طلب من ${name}`;
        if (n === 2) return `عميلان طلبا من ${name}`;
        return n <= 10 ? `${n} عملاء طلبوا من ${name}` : `${n} عميلاً طلبوا من ${name}`;
    };

    V.cardProof = function (v, p) {
        const pr = V.proofOf(v, p);
        return pr && pr.n ? `<span class="card-proof">${ICON.users}<span>${esc(V.buyersText(pr.n))}</span></span>` : "";
    };

    V.pdpProof = function (v, p) {
        const pr = V.proofOf(v, p);
        if (!pr) return "";
        const items = [];
        if (pr.n) items.push(`<li>${ICON.users}<span>${esc(V.buyersText(pr.n))}</span></li>`);
        if (pr.ago !== null) items.push(`<li>${ICON.clock}<span>${esc(ATHR.isEn() ? `Last ordered ${V.ago(pr.ago)}` : `آخر طلب ${V.ago(pr.ago)}`)}</span></li>`);
        if (pr.f) items.push(`<li>${ICON.heart}<span>${esc(V.favsText(pr.f))}</span></li>`);
        return items.length ? `<ul class="pdp-proof">${items.join("")}</ul>` : "";
    };

    V.reviewCount = (n) => (ATHR.isEn()
        ? (n === 1 ? "1 review" : `${n} reviews`)
        : (n === 1 ? "تقييم واحد" : n === 2 ? "تقييمان" : `${n} تقييمات`));

    // =====================================================
    // PRICE / COLOR / CARD
    // =====================================================

    V.priceHTML = function (v, p, { big = false } = {}) {
        const old = Number(p.old_price) > Number(p.price);
        const save = old ? Number(p.old_price) - Number(p.price) : 0;
        return `<div class="price${big ? " big" : ""}">
            <b>${local(v, p.price)}</b>
            ${old ? `<s>${local(v, p.old_price)}</s>` : ""}
            ${old && big ? `<span class="save">${esc(t("وفّر {amount}", { amount: local(v, save) }))}</span>` : ""}
            ${isBase(v) ? "" : `<small class="base-price">${money(v, p.price)}</small>`}
        </div>`;
    };

    V.dot = function (color) {
        const hex = color && /^#[0-9a-f]{6}$/i.test(color.hex || "") ? color.hex : "#cccccc";
        return `<span class="dot" style="background:${hex}"></span>`;
    };

    V.colorTag = function (v, p) {
        const c = V.colorOf(v, p);
        return c ? `<span class="color-tag">${V.dot(c)}${esc(L(c, "name"))}</span>` : "";
    };

    // دوائر الألوان داخل البطاقة (تبدّل الصورة والزر)
    V.cardSwatches = function (v, p) {
        const g = v.groups.get(p.id);
        if (!g) return V.colorTag(v, p);
        return `<div class="swatches" role="group" aria-label="${esc(t("الألوان"))}">
            ${g.map((x) => {
                const c = V.colorOf(v, x);
                return `<button type="button" class="sw${x.id === p.id ? " on" : ""}" data-swap="${esc(x.id)}" aria-pressed="${x.id === p.id}" aria-label="${esc(c ? L(c, "name") : "")}"${x.is_available === false ? ' data-out="1"' : ""}>${V.dot(c)}</button>`;
            }).join("")}
            <span class="sw-name">${esc(L(V.colorOf(v, p) || {}, "name"))}</span>
        </div>`;
    };

    V.maxQty = (v) => Math.max(1, Math.min(99, Number(v.cfg.order.max_qty) || 10));
    // أقصى كمية لمنتج: حد الطلب، أو الكمية المتوفرة في المخزون إن كانت أقل
    V.maxFor = (v, p) => {
        const stock = ATHR.stockOf(p);
        return stock === null ? V.maxQty(v) : Math.min(V.maxQty(v), stock);
    };
    // «باقي N فقط»: حقيقي من المخزون
    V.lowStock = (v, p) => {
        const stock = ATHR.stockOf(p);
        const limit = Number(v.cfg.sales.low_stock) || 0;
        return v.cfg.sales.low_stock_show !== false && stock !== null && stock > 0 && limit > 0 && stock <= limit && p.is_available !== false ? stock : 0;
    };

    V.cardAction = function (v, p) {
        if (p.is_available === false) {
            return v.cfg.sales.restock !== false
                ? `<a class="btn btn-ghost notify-link" href="${ATHR.url.product(p)}#notify">${ICON.bell}${esc(t("أخبرني عند التوفر"))}</a>`
                : `<button class="btn btn-ghost" type="button" disabled>${esc(ct(v, "texts.sold_out"))}</button>`;
        }
        const qty = v.cartQty(p.id);
        if (qty > 0) {
            return `<div class="stepper" role="group" aria-label="${esc(t("الكمية في السلة"))}">
                <button type="button" data-inc="${esc(p.id)}" aria-label="${esc(t("زيادة"))}"${qty >= V.maxFor(v, p) ? " disabled" : ""}>+</button>
                <output aria-live="polite">${qty}</output>
                <button type="button" data-dec="${esc(p.id)}" aria-label="${esc(t("إنقاص"))}">−</button>
            </div>`;
        }
        return `<button class="btn btn-primary" type="button" data-add="${esc(p.id)}">${esc(ct(v, "texts.add_to_cart"))}</button>`;
    };

    V.card = function (v, p, { eager = false, high = false, search = false, save = false } = {}) {
        const out = p.is_available === false;
        const sale = !out && Number(p.old_price) > Number(p.price);
        const pct = sale ? Math.round((1 - p.price / p.old_price) * 100) : 0;
        const url = ATHR.url.product(p);
        const stats = V.reviewStats(v.reviewsByProduct.get(p.id));
        let badge = "";
        if (out) badge = `<span class="badge out">${esc(ct(v, "texts.sold_out"))}</span>`;
        else if (sale) badge = `<span class="badge sale">${esc(t("خصم {pct}%", { pct }))}</span>`;
        else if (V.isTopSeller(v, p)) badge = `<span class="badge hot">${esc(ATHR.isEn() ? "Best seller" : t("الأكثر مبيعاً"))}</span>`;
        else if (p.is_best_seller) badge = `<span class="badge hot">${esc(ATHR.isEn() ? "Best seller" : ct(v, "sales.best_title") || t("الأكثر طلباً"))}</span>`;
        const cut = V.cut(p);
        const src = cut ? cut.src : V.img(p);
        return `<article class="card${out ? " soldout" : ""}" data-card="${esc(p.id)}">
            <a class="card-img${cut ? ` cut cut-${cut.kind}` : ""}" href="${url}" tabindex="-1" aria-hidden="true">
                ${src ? `<img src="${esc(src)}" alt="${esc(V.label(v, p))}" width="400" height="500"${eager ? "" : ' loading="lazy"'}${high ? ' fetchpriority="high"' : ""} decoding="async">` : ""}
                ${badge}
            </a>
            ${V.favBtn(v, p)}
            <div class="card-body">
                <a class="card-name" href="${url}">${esc(V.pname(p))}</a>
                ${stats ? `<span class="card-rate">${V.stars(stats.avg, "sm")}<small>(${stats.count})</small></span>` : ""}
                ${V.cardProof(v, p)}
                ${V.cardSwatches(v, p)}
                ${V.priceHTML(v, p)}
                ${save && sale ? `<span class="set-save">${esc(t("وفّر {amount}", { amount: local(v, Math.round((p.old_price - p.price) * 1000) / 1000) }))}</span>` : ""}
                ${V.lowStock(v, p) ? `<span class="card-low">🔥 ${esc(t("باقي {n} فقط", { n: V.lowStock(v, p) }))}</span>` : ""}
                ${search ? `<span class="card-stock ${out ? "no" : "yes"}">${esc(out ? t("غير متوفر حالياً") : t("متوفر"))}</span>` : ""}
            </div>
            <div class="card-action" data-action-for="${esc(p.id)}">${V.cardAction(v, p)}</div>
            ${search ? `<a class="card-view" href="${url}">${esc(t("عرض المنتج"))}</a>` : ""}
        </article>`;
    };

    // زر القلب (المفضلة)
    V.favBtn = function (v, p, { big = false } = {}) {
        if (v.cfg.sales.favorites === false) return "";
        const on = v.isFav(p.id);
        return `<button class="fav-btn${big ? " big" : ""}${on ? " on" : ""}" type="button" data-fav="${esc(p.id)}" aria-pressed="${on}" aria-label="${esc(on ? t("إزالة من المفضلة") : t("أضف للمفضلة"))}">${ICON.heart}${big ? `<span>${esc(on ? t("في المفضلة") : t("أضف للمفضلة"))}</span>` : ""}</button>`;
    };

    V.grid = function (v, list, { eagerCount = 4, search = false } = {}) {
        if (!list.length) return "";
        const one = Number(v.cfg.theme.grid_mobile) === 1;
        return `<div class="grid${one ? " one" : ""}">${list.map((p, i) => V.card(v, p, { eager: i < eagerCount, high: i < 2, search })).join("")}</div>`;
    };

    // compact: قسم ببطاقات صغيرة مربعة، و«عرض الكل» يفتحه شبكة في مكانه (open)
    V.rail = function (v, { id, title, link, items, cards, compact = false, open = false }) {
        const inner = cards || (items || []).map((p) => V.card(v, p)).join("");
        if (!inner) return "";
        const count = compact ? (inner.match(/<article /g) || []).length : 0;
        const all = count > 2 ? `<button class="more rail-all${count <= 6 ? " few" : ""}" type="button" data-rail-all="${id}" aria-expanded="${open}">${esc(open ? t("عرض أقل") : t("عرض الكل"))}</button>` : "";
        return `<section class="section${compact ? " boxed" : ""}${open ? " open" : ""}" id="${id}" aria-labelledby="${id}-t">
            <div class="wrap">
                <div class="section-head">
                    <h2 id="${id}-t">${esc(title)}</h2>
                    ${link ? `<a class="more" href="${link.href}">${esc(link.text)}</a>` : ""}${all}
                </div>
                <div class="rail">${inner}</div>
            </div>
        </section>`;
    };

    // =====================================================
    // BUNDLES (الأطقم)
    // =====================================================

    V.validBundles = function (v) {
        return (v.cfg.sales.bundles || []).filter((b) => {
            if (!b.enabled || !b.a || !b.b || b.a === b.b || !ATHR.bundleActive(b)) return false;
            const a = v.byId.get(b.a);
            const bb = v.byId.get(b.b);
            return a && bb && a.is_available !== false && bb.is_available !== false;
        });
    };

    const bundlePrice = (a, b, pct) => Math.round((Number(a.price) + Number(b.price) * (1 - pct / 100)) * 1000) / 1000;

    // صور مفرّغة (الخلفية فقط محذوفة من صورة المنتج الأصلية) في images/cut باسم بصمة رابط الصورة.
    // الرقم = العرض ÷ الارتفاع. منتج بلا صورة مفرّغة، أو تغيّرت صورته، يظهر بصورته الأصلية كما هو.
    V.CUTS = {"2x5javnkg0":1.141,"1l8nbfcnlp0":1.003,"za1xge3mhw":1.127,"1iybsdphdc4":1.08,"t5sfmeikxj":1.135,"xb61rhwu4a":1.079,"28gbozy4u59":1.132,"27e4p0kktvw":1.0,"cetjxpv22q":0.552,"1mroae4nrll":1.0,"1b41mho90k2":0.54,"128hpp8ukyo":1.03,"23l0vhl5wui":0.545,"pq4g9fdcs2":0.977,"1eljifcjw2b":1.13,"1909j5r3h63":1.079,"7hb9e2vzqo":1.151,"jykwzckznn":1.082,"1kpjc21d9pe":1.151,"18krko4ddo1":1.081,"1ke69lhn2e6":1.155,"soi2esjsae":1.076,"1r7e5srbfs8":0.558,"1huz846n9kc":1.064,"1kcpydh3yre":1.066,"1qtac5vyjfl":1.111,"2cy8iomj45b":1.08,"h6js4ol9te":0.995,"1f60a4wx7tt":1.005,"ht6g7rdr50":1.072,"24ek0g0gfim":1.078,"e6z3z9be12":1.093,"19ub7ledq6x":1.08,"lee41rfoe5":1.093,"i6u7vy9goc":1.124,"1zazdgg6aya":1.121,"2f2rv3hq1vg":1.071,"xyjp6fyluv":1.113,"262paypbw9j":0.575,"2f38nnl7b7s":0.575,"13n3dnn3b87":0.575,"1aax3cz44rv":0.575,"170e7qcc6tq":0.573,"161t1nmr4wm":0.575,"tvictocec":0.575,"6gcxtquccj":0.93,"253q3wjydfx":0.943,"w19u7lzpjj":0.537,"1eb7sxe2oaa":0.903,"157uir2jj4c":1.143,"26wm6ectbps":1.142,"z4pf526urd":0.56,"b5sqca6kzr":1.149,"2g9apa0duk4":1.177,"bihbemafg":1.038,"7vcms8hodq":1.057,"29392nuzw8y":1.148,"5k3y1hx8tr":1.174,"66s8xw22p8":0.497,"1hc1b33jp27":0.502,"131pg8m0m05":1.202,"m7s7f1efe":0.907,"1mp6q5x5kwr":0.913,"78v470wyng":0.905,"2956wjny1xe":0.901,"1pmjxlbqahh":0.902,"1bez93gdjbb":0.887,"1n63dkzjs2o":0.892,"1fsciku6q8w":0.923,"1sxsif1txeh":0.92,"1oofkq2orgy":0.931,"7h4f13cwly":0.944,"z56pmmhapz":0.941,"1w1dpwvjdvv":0.932,"1vvdkxcqgp":1.0,"2a3j6evj285":0.558,"f0pgihkbym":0.958,"1ztp8pjrwin":1.026,"j27mjtwo":0.992,"atjd5rp36i":0.992,"2c2jrt7x7s1":1.116};
    V.cut = function (p) {
        const h = p && p.image_url ? ATHR.hashStr(p.image_url) : "";
        const r = V.CUTS[h];
        if (!r) return null;
        const kind = r < 0.75 ? "tall" : /محفظة|wallet/i.test(`${p.name || ""} ${p.name_en || ""}`) ? "wallet" : "cup";
        return { src: `${ATHR.base()}images/cut/${h}.webp`, kind };
    };
    // صور الطقم داخل مساحة واحدة: عند توفر كل القطع مفرّغة
    const setImages = function (v, parts, alts) {
        const cuts = parts.map(V.cut);
        const ok = cuts.every(Boolean);
        const order = parts.map((x, i) => i);
        // القطعة الطويلة (المج الحافظ) هي الرئيسية دائمًا
        if (ok) order.sort((i, j) => (cuts[j].kind === "tall") - (cuts[i].kind === "tall"));
        const spans = order.map((i) => {
            const src = ok ? cuts[i].src : V.img(parts[i]);
            return `<span>${src ? `<img src="${esc(src)}" alt="${esc(alts ? V.label(v, parts[i]) : "")}" loading="lazy" decoding="async" width="300" height="375">` : ""}</span>`;
        }).join("<i aria-hidden=\"true\">+</i>");
        return { spans, cls: ok ? ` cuts${cuts.some((c) => c.kind === "tall") ? " has-tall" : ""}` : "" };
    };

    V.bundleCard = function (v, b) {
        const a = v.byId.get(b.a);
        const other = v.byId.get(b.b);
        const pct = Math.max(1, Math.min(90, Number(b.pct) || 0));
        const full = Number(a.price) + Number(other.price);
        const imgs = setImages(v, [a, other], true);
        return `<article class="set-card">
            <a class="set-imgs${imgs.cls}" href="${ATHR.url.product(a)}" aria-label="${esc(V.label(v, a))}">${imgs.spans}</a>
            <div class="set-body">
                <b class="set-name">${esc(V.pname(a))} + ${esc(V.pname(other))}</b>
                <div class="price"><b>${local(v, bundlePrice(a, other, pct))}</b><s>${local(v, full)}</s></div>
                <span class="set-save">${esc(t("وفّر {amount}", { amount: local(v, Math.round(Number(other.price) * pct * 10) / 1000) }))}</span>
                ${b.ends ? `<small class="set-ends">${esc(t("ينتهي العرض {date}", { date: ATHR.muscatParts(b.ends + "T12:00:00+04:00").date }))}</small>` : ""}
            </div>
            <button class="btn btn-primary btn-sm" type="button" data-add-bundle="${esc(b.a)}|${esc(b.b)}">${esc(t("أضف الطقم"))}</button>
        </article>`;
    };

    // باقة مميزة تظهر أول بطاقة في «الأطقم» (مثل باقة اليوم الوطني): منتج الباقة + صور مكوناتها
    V.featuredSetCard = function (v) {
        const f = (v.cfg.sales || {}).featured_set;
        if (!f || !f.enabled || !f.id) return "";
        const pkg = v.byId.get(f.id);
        if (!pkg || pkg.is_available === false) return "";
        const parts = (f.items || []).map((id) => v.byId.get(id)).filter(Boolean).slice(0, 3);
        if (!parts.length) return "";
        const old = Number(pkg.old_price) || 0;
        const pct = old > Number(pkg.price) ? Math.round((1 - Number(pkg.price) / old) * 100) : 0;
        const imgs = setImages(v, parts, false);
        return `<article class="set-card set-feature">
            <a class="set-imgs n${parts.length}${imgs.cls}" href="${ATHR.url.product(pkg)}" aria-label="${esc(V.label(v, pkg))}">${imgs.spans}</a>
            <div class="set-body">
                <b class="set-name">${esc(V.pname(pkg))}</b>
                <div class="price"><b>${local(v, Number(pkg.price))}</b>${old > Number(pkg.price) ? `<s>${local(v, old)}</s>` : ""}</div>
                ${pct ? `<span class="set-save">${esc(t("وفّر {pct}% على الباقة كاملة", { pct }))}</span>` : ""}
            </div>
            <button class="btn btn-primary btn-sm" type="button" data-add="${esc(pkg.id)}">${esc(t("أضف الباقة"))}</button>
        </article>`;
    };

    // طقم واحد لكل تصميم (مثلاً: كوب ريال مدريد بلونيه + المحفظة = طقم واحد)
    // باقات الهدايا الجاهزة (منتجات) تظهر هنا بعد الباقة المميزة، بنفس المنتج وصفحته وسعره
    V.setCards = function (v, gifts = [], max = 12) {
        const seen = new Set();
        const out = [];
        V.validBundles(v).forEach((b) => {
            const pa = v.byId.get(b.a), pb = v.byId.get(b.b);
            const key = pa && pb ? `${V.pname(pa)}|${V.pname(pb)}|${b.pct}` : `${b.a}|${b.b}`;
            if (seen.has(key)) return;
            seen.add(key);
            out.push(b);
        });
        const featured = (v.cfg.sales || {}).featured_set;
        const ready = gifts.filter((p) => !(featured && featured.enabled && featured.id === p.id));
        return V.featuredSetCard(v) + ready.map((p) => V.card(v, p, { save: true })).join("") + out.slice(0, max).map((b) => V.bundleCard(v, b)).join("");
    };

    // عروض الطقم في صفحة المنتج
    V.bundleOffers = function (v, p) {
        const seen = new Set();
        return V.validBundles(v).filter((b) => b.a === p.id || b.b === p.id).filter((b) => {
            const o = v.byId.get(b.a === p.id ? b.b : b.a);
            if (!o || o.is_available === false || seen.has(V.label(v, o))) return false;
            seen.add(V.label(v, o));
            return true;
        }).map((b) => {
            const a = v.byId.get(b.a);
            const other = v.byId.get(b.b);
            const show = b.a === p.id ? other : a;
            const pct = Number(b.pct) || 0;
            const full = Number(a.price) + Number(other.price);
            const text = b.a === p.id
                ? t("أكمل الطقم: «{name}» بخصم {pct}%", { name: V.label(v, other), pct })
                : t("اشترِ «{name}» واحصل على هذا المنتج بخصم {pct}%", { name: V.label(v, a), pct });
            return `<div class="offer">
                <a href="${ATHR.url.product(show)}">${V.img(show) ? `<img src="${esc(V.img(show))}" alt="${esc(V.label(v, show))}" loading="lazy" width="104" height="130">` : ""}</a>
                <div>
                    <strong>${esc(text)}</strong>
                    <span class="price"><b>${esc(t("الطقم {price}", { price: local(v, bundlePrice(a, other, pct)) }))}</b><s>${local(v, full)}</s></span>
                </div>
                <button class="btn btn-primary btn-sm" type="button" data-add-bundle="${esc(b.a)}|${esc(b.b)}">${esc(t("أضف الطقم"))}</button>
            </div>`;
        }).join("");
    };

    V.volumeTeaser = function (v) {
        const tiers = ATHR.volumeTiers(v.cfg);
        if (!tiers.length) return "";
        const parts = tiers.map((x, i) => t(i === tiers.length - 1 ? "{pieces} أو أكثر خصم {pct}%" : "{pieces} خصم {pct}%", { pieces: ATHR.piecesText(x.min), pct: x.pct }));
        return `<div class="volume">${ICON.tag}<span><b>${esc(t("وفّر أكثر كلما زادت القطع:"))}</b> ${esc(parts.join(sep()))}. ${esc(t("يُطبَّق تلقائيًا في السلة."))}</span></div>`;
    };

    // =====================================================
    // DELIVERY / PAYMENT TEXT
    // =====================================================

    V.deliveryPriceLabel = function (v, d) {
        if (d.pricing === "per_kg") return t("{price} لكل كيلو", { price: money(v, d.price) });
        return Number(d.price) > 0 ? money(v, d.price) : t("مجاني");
    };

    V.countriesText = (list) => list.map((c) => `${c.flag} ${V.countryName(c)}`).join(sep());

    V.flagsFor = (v, item) => ATHR.countries(v.cfg).filter((c) => c.enabled && ATHR.inCountries(item, c.code));

    V.paymentGroups = function (v) {
        const groups = new Map();
        ATHR.countries(v.cfg).filter((c) => c.enabled).forEach((c) => {
            const names = ATHR.paymentsFor(v.cfg, c.code).map((p) => V.payLabel(v, p));
            if (!names.length) return;
            const key = names.join(sep());
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(c);
        });
        return Array.from(groups.entries()).map(([names, countries]) => ({ names, countries }));
    };

    // عبارة قصيرة موحّدة لشرط التوصيل المجاني (الشرط «من المبلغ فأكثر» وليس «فوق»)
    V.freeShort = function (v, { inOman = false } = {}) {
        const cfg = v.cfg;
        const amount = ATHR.trimZeros(money(v, cfg.order.free_min));
        const home = ATHR.freeHomePrice(cfg);
        if (ATHR.freeOfficeOnly(cfg)) {
            return home !== null
                ? t("للطلبات من {amount} فأكثر{where}: التوصيل للمكتب مجاني وللبيت بـ{home}", { amount, where: inOman ? t(" داخل عُمان") : "", home: ATHR.trimZeros(money(v, home)) })
                : t("للطلبات من {amount} فأكثر{where}: التوصيل للمكتب مجاني", { amount, where: inOman ? t(" داخل عُمان") : "" });
        }
        return t("توصيل مجاني للطلبات من {amount} فأكثر{where}", { amount, where: inOman ? t(" داخل عُمان") : "" });
    };

    V.freeLine = function (v) {
        const cfg = v.cfg;
        if (!cfg.order.free_enabled || !(Number(cfg.order.free_min) > 0)) return "";
        const enabled = ATHR.countries(cfg).filter((c) => c.enabled);
        const list = enabled.filter((c) => ATHR.freeAppliesTo(cfg, c.code));
        const where = list.length === 1 && list[0].code === "OM" ? t("داخل عُمان") : list.length < enabled.length ? t("إلى {countries}", { countries: V.countriesText(list) }) : "";
        const home = ATHR.freeHomePrice(cfg);
        return (ATHR.freeOfficeOnly(cfg)
            ? (home !== null
                ? t("التوصيل للمكتب مجاني {where} للطلبات من {free} أو أكثر، وللبيت بـ{home}.", { where, free: money(v, cfg.order.free_min), home: money(v, home) })
                : t("التوصيل للمكتب مجاني {where} للطلبات من {free} أو أكثر.", { where, free: money(v, cfg.order.free_min) }))
            : t("التوصيل مجاني {where} للطلبات من {free} أو أكثر.", { where, free: money(v, cfg.order.free_min) })).replace(/\s+/g, " ");
    };

    V.deliveryLines = function (v) {
        const enabledCount = ATHR.countries(v.cfg).filter((c) => c.enabled).length;
        const lines = (v.cfg.order.delivery || []).filter((d) => d.enabled).map((d) => {
            const list = V.flagsFor(v, d);
            const where = list.length && list.length < enabledCount ? ` — ${list.map((c) => c.flag).join(" ")}` : "";
            return `${L(d, "name")}: ${V.deliveryPriceLabel(v, d)}${where}`;
        });
        const free = V.freeLine(v);
        if (free) lines.push(free);
        const groups = V.paymentGroups(v);
        if (groups.length === 1) lines.push(t("طرق الدفع: {names}.", { names: groups[0].names }));
        else groups.forEach((g) => lines.push(t("{flags} الدفع: {names}.", { flags: g.countries.map((c) => c.flag).join(" "), names: g.names })));
        return lines;
    };

    // صندوق «التوصيل والدفع» لدولة الزائر
    V.deliveryBox = function (v, p) {
        const cfg = v.cfg;
        const c = ATHR.country(cfg, v.country);
        const methods = ATHR.deliveriesFor(cfg, c.code);
        const pays = ATHR.paymentsFor(cfg, c.code);
        const multi = ATHR.countries(cfg).filter((x) => x.enabled).length > 1;
        const free = cfg.order.free_enabled && Number(cfg.order.free_min) > 0 && ATHR.freeAppliesTo(cfg, c.code);
        const lines = methods.map((d) => {
            let price = V.deliveryPriceLabel(v, d);
            if (d.pricing === "per_kg" && p) {
                const s = ATHR.shippingFor(d, [{ product: p, qty: 1 }], cfg);
                price = t("{price} لكل كيلو (هذا المنتج {cost})", { price: money(v, d.price), cost: money(v, s.cost) });
            }
            return `<span>${esc(L(d, "name"))}: <b>${esc(price)}</b>${d.eta ? ` <small class="muted">· ${esc(t("المدة المتوقعة: {eta}", { eta: d.eta }))}</small>` : ""}</span>`;
        });
        return `<div class="info-box">
            <div class="info-row">${ICON.truck}<div>
                <b>${esc(t("التوصيل إلى {flag} {country}", { flag: c.flag, country: V.countryName(c) }))}</b>
                ${lines.length ? lines.join("") : `<span>${esc(t("غير متاح حاليًا، تواصل معنا عبر واتساب."))}</span>`}
                ${free ? `<span class="ok">${esc(ATHR.freeOfficeOnly(cfg)
                    ? (ATHR.freeHomePrice(cfg) !== null
                        ? t("للطلبات من {free} أو أكثر: المكتب مجاني والبيت بـ{home}", { free: money(v, cfg.order.free_min), home: money(v, ATHR.freeHomePrice(cfg)) })
                        : t("التوصيل للمكتب مجاني للطلبات من {free} أو أكثر", { free: money(v, cfg.order.free_min) }))
                    : t("مجاني للطلبات من {free} أو أكثر", { free: money(v, cfg.order.free_min) }))}</span>` : ""}
            </div></div>
            ${pays.length ? `<div class="info-row">${ICON.card}<div><b>${esc(t("الدفع"))}</b><span>${esc(pays.map((x) => V.payLabel(v, x)).join(sep()))}</span></div></div>` : ""}
            ${V.returnsLines(v).length ? `<div class="info-row">${ICON.check}<div><b>${esc(t("الاستبدال والاسترجاع"))}</b>${V.returnsLines(v).map((x) => `<span>${esc(x)}</span>`).join("")}</div></div>` : ""}
            ${multi ? `<button class="link-btn" type="button" data-open-currency>${esc(t("لست في {country}؟ غيّر الدولة", { country: V.countryName(c) }))}</button>` : ""}
        </div>`;
    };

    // «الدفع عند الاستلام» مع حد أدنى للطلب لو مفعّل (مثل: للطلبات فوق 11 ر.ع)
    V.codText = function (v) {
        const min = ATHR.codMin(v.cfg);
        return min > 0 ? t("الدفع عند الاستلام للطلبات من {amount}", { amount: ATHR.trimZeros(money(v, min)) }) : t("الدفع عند الاستلام");
    };

    V.trust = function (v) {
        const cfg = v.cfg;
        if (!cfg.sales.trust_show) return "";
        const pays = ATHR.paymentsFor(cfg, v.country);
        const items = [];
        (ct(v, "sales.trust_custom") || []).filter(Boolean).slice(0, 3).forEach((x) => items.push(fill(v, x)));
        if (pays.some((p) => p.type === "cod")) items.push(V.codText(v));
        if (pays.some((p) => p.type === "bank")) items.push(pays.some((p) => p.type === "bank" && /دولي/.test(p.name)) ? t("تحويل بنكي دولي") : t("تحويل بنكي مباشر"));
        if (pays.some((p) => p.type === "online")) items.push(t("دفع إلكتروني آمن"));
        const gulf = (cfg.order.delivery || []).some((d) => d.enabled && Array.isArray(d.countries) && d.countries.some((x) => x !== "OM"));
        items.push(gulf ? t("توصيل لكل دول الخليج") : t("توصيل داخل سلطنة عُمان"));
        if (ATHR.isValidWhatsapp(cfg.order.whatsapp)) items.push(t("تواصل مباشر عبر واتساب"));
        return `<ul class="trust">${items.map((x) => `<li>${ICON.check}${esc(x)}</li>`).join("")}</ul>`;
    };

    // =====================================================
    // HOME
    // =====================================================

    // لا نعرض إعلاناً مربوطاً بقسم أو بعروض ليس فيها منتج متوفر الآن
    V.adLive = function (v, ad) {
        const link = String((ad && ad.link) || "");
        const m = /\/c\/([^/?#]+)/.exec(link);
        if (m) {
            const slug = decodeURIComponent(m[1]);
            const cat = v.categories.find((c) => c.slug === slug);
            return !cat || v.products.some((p) => p.category_id === cat.id && p.is_available !== false);
        }
        if (/\/search\/\?[^#]*\bsale=1/.test(link)) return v.products.some((p) => p.is_available !== false && Number(p.old_price) > Number(p.price));
        return true;
    };

    V.ad = function (v) {
        if (!v.cfg.ad.show) return "";
        // الإعلان المقفول يبقى محفوظ في الإعدادات لكنه ما يدخل الشريط ولا النقاط
        // i = مكانه الأصلي (الأول نصوصه من config.ad)، lead = أول إعلان يظهر فعلاً
        let lead = true;
        const parts = ATHR.adSlides(v.cfg).map((s, i) => {
            if (!ATHR.adOn(s) || !V.adLive(v, s)) return "";
            const html = V.adSlide(v, s, i, lead);
            if (html) lead = false;
            return html;
        }).filter(Boolean);
        if (!parts.length) return "";
        if (parts.length === 1) return `<section class="ad wrap" id="ad">${parts[0]}</section>`;
        // أكثر من إعلان: الزبون يسحب يمين ويسار، والنقاط تحت توضح وين وصل
        const n = parts.length;
        return `<section class="ad wrap ad-multi" id="ad" aria-roledescription="carousel" aria-label="${esc(t("العروض"))}"${v.cfg.ad.auto === false ? ' data-manual=""' : ""}>
            <div class="ad-track">${parts.map((p, i) => `<div class="ad-slide" role="group" aria-roledescription="slide" aria-label="${i + 1} / ${n}">${p}</div>`).join("")}</div>
            <div class="ad-dots">${parts.map((_, i) => `<button type="button" data-ad-dot="${i}" aria-label="${esc(t("إعلان {n}", { n: i + 1 }))}"${i ? "" : ' aria-current="true"'}></button>`).join("")}</div>
        </section>`;
    };

    // إعلان واحد: الأول نصوصه من config.ad (وترجمته)، والإضافي من حقوله مباشرة
    V.adSlide = function (v, ad, i, lead = i === 0) {
        if (!ATHR.adReady(ad)) return "";
        const own = i === 0;
        const first = lead;
        const txt = (k) => (own ? ct(v, `ad.${k}`) : ATHR.L(ad, k));
        const raw = ATHR.isSafeLink(ad.link) && ad.link ? ad.link : "";
        const local = ATHR.adLocalLink(raw);
        const link = local && !/^https?:/i.test(local) && !local.startsWith("#") ? ATHR.base() + local.replace(/^\//, "") : local;
        const ext = /^https?:/i.test(link);
        const key = ATHR.adKey(ad);
        const dk = key ? ` data-ad="${esc(key)}"` : "";
        const open = (inner, cls) => link
            ? `<a class="${cls}"${dk} href="${esc(link)}"${ext ? ' target="_blank" rel="noopener"' : ""}>${inner}</a>`
            : `<div class="${cls}"${dk}>${inner}</div>`;
        if (ad.type === "image" && ad.image_url) {
            // صورة خفيفة ثابتة تظهر فوراً خلف الصورة المتحركة، فلا يظهر مربع فارغ أو علامة خطأ
            const poster = V.adPoster(ad.image_url);
            const animUrl = V.asset(ad.image_url);
            const imgAttrs = poster ? `src="${esc(poster)}" data-anim="${esc(animUrl)}" data-poster="${esc(poster)}"` : `src="${esc(animUrl)}"`;
            return open(`<img ${imgAttrs} alt="${esc(txt("image_alt") || "")}" width="1560" height="600"${first ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}>`, "ad-media");
        }
        if (ad.type === "video" && ad.video_url) {
            // نسخة الفيديو المضغوطة من بناء المتجر (تشتغل في كل الجوالات) + صورة غلاف تظهر فوراً
            const cat = typeof ATHR_CATALOG !== "undefined" && ATHR_CATALOG && ATHR_CATALOG.ad ? ATHR_CATALOG.ad[ad.video_url] : null;
            const src = cat ? ATHR.base() + cat.v : V.asset(ad.video_url);
            const poster = cat ? ATHR.base() + cat.p : ad.image_url ? V.asset(ad.image_url) : "";
            // الفيديو الأول يشتغل تلقائياً، والباقي يشتغل لما يوصله الزبون
            return open(`<video muted loop playsinline${first ? ' autoplay preload="auto"' : ' preload="none"'} src="${esc(src)}"${poster ? ` poster="${esc(poster)}"` : ""}${cat && cat.w && cat.h ? ` width="${cat.w}" height="${cat.h}"` : ""} aria-label="${esc(txt("video_alt") || "")}"></video><span class="ad-play" aria-hidden="true"></span>`, "ad-media");
        }
        const title = txt("title");
        const text = txt("text");
        const button = txt("button");
        if (ad.type === "text" && (title || text)) {
            const bg = /^#[0-9a-f]{6}$/i.test(ad.bg) ? ad.bg : v.cfg.theme.primary;
            const btnHref = link || "#catalog";
            return `<div class="ad-text"${dk} style="background:${esc(bg)}">
                ${title ? `<h2>${esc(fill(v, title))}</h2>` : ""}
                ${text ? `<p>${esc(fill(v, text))}</p>` : ""}
                ${button ? `<a class="btn" href="${esc(btnHref)}"${ext ? ' target="_blank" rel="noopener"' : ""}>${esc(fill(v, button))}</a>` : ""}
            </div>`;
        }
        return "";
    };

    // مزايا المتجر المختصرة من إعدادات التوصيل والدفع (دائماً صحيحة)
    V.storePoints = function (v) {
        const cfg = v.cfg;
        const gulf = ATHR.countries(cfg).some((c) => c.enabled && c.code !== ATHR.BASE_COUNTRY);
        const free = cfg.order.free_enabled && Number(cfg.order.free_min) > 0;
        const cod = (cfg.order.payments || []).some((p) => p.enabled && p.type === "cod");
        return [
            free ? [V.icon.tag, V.freeShort(v)] : null,
            [V.icon.card, cod ? V.codText(v) : t("تحويل بنكي آمن")],
            [V.icon.truck, gulf ? t("توصيل للخليج") : t("توصيل لكل عُمان")]
        ].filter(Boolean);
    };

    V.hero = function (v) {
        const cfg = v.cfg;
        if (!cfg.theme.hero_show) return `<h1 class="sr-only">${esc(V.titles(v, { name: "home" }))}</h1>`;
        // الواجهة المختصرة: العنوان وسطر مزايا صغير فقط
        if (cfg.theme.hero_compact !== false && !cfg.theme.hero_image) {
            const kicker = ct(v, "texts.hero_kicker");
            const cta = ct(v, "texts.hero_button");
            return `<section class="hero hero-compact${cfg.theme.hero_pattern ? " pattern" : ""}">
            <div class="wrap hero-inner">
                ${V.heroArt()}
                ${kicker ? `<p class="hero-kicker" lang="it" dir="ltr">${esc(kicker)}</p>` : ""}
                <h1>${esc(fill(v, ct(v, "texts.hero_title")))}</h1>
                ${cta ? `<a class="btn btn-primary hero-cta" href="#catalog">${esc(cta)}</a>` : ""}
                <ul class="hero-mini">${V.storePoints(v).map(([ico, label]) => `<li>${ico}<span>${esc(label)}</span></li>`).join("")}</ul>
                ${V.storeTotal(v) ? `<p class="hero-proof">${ICON.users}<span>${esc(V.storeTotal(v))}</span></p>` : ""}
            </div>
        </section>`;
        }
        const features = (ct(v, "texts.hero_features") || []).filter(Boolean).slice(0, 4).map((f) => `<li>${ICON.check}${esc(fill(v, f))}</li>`).join("");
        const image = cfg.theme.hero_image && (ATHR.isUrl(cfg.theme.hero_image) || !cfg.theme.hero_image.includes(":")) ? cfg.theme.hero_image : "";
        const text = ct(v, "texts.hero_text");
        return `<section class="hero${cfg.theme.hero_pattern ? " pattern" : ""}${image ? " has-image" : ""}">
            ${image ? `<div class="hero-bg"><img data-deferred-src="${esc(V.asset(image))}" alt=""></div>` : ""}
            <div class="wrap hero-inner">
                <h1>${esc(fill(v, ct(v, "texts.hero_title")))}</h1>
                ${text ? `<p>${esc(fill(v, text))}</p>` : ""}
                ${features ? `<ul class="hero-features">${features}</ul>` : ""}
                ${V.storeTotal(v) ? `<p class="hero-proof">${ICON.users}<span>${esc(V.storeTotal(v))}</span></p>` : ""}
                ${image ? "" : V.heroShots(v)}
            </div>
        </section>`;
    };

    // رسمة فنجان من فوق (هوية روا) — مخفية في باقي القوالب
    V.heroArt = () => `<svg class="hero-art" viewBox="0 0 160 160" aria-hidden="true" focusable="false">
            <circle cx="80" cy="80" r="66" fill="var(--art-saucer, #FAF6EE)"/>
            <rect x="112" y="72" width="30" height="16" rx="8" fill="var(--art-ink, #570418)"/>
            <circle cx="78" cy="80" r="40" fill="var(--art-ink, #570418)"/>
            <circle cx="78" cy="80" r="33" fill="var(--art-saucer, #FAF6EE)"/>
            <circle cx="78" cy="80" r="28" fill="var(--art-coffee, #23120D)"/>
        </svg>`;

    // صور منتجات صغيرة داخل الواجهة: مخفية في القالب الكلاسيكي، وتظهر بأشكال مختلفة في بعض القوالب
    V.heroShots = function (v) {
        const list = V.listings(v, v.products.filter((p) => p.is_available !== false && V.img(p)));
        const best = list.filter((p) => p.is_best_seller);
        const pick = (best.length >= 3 ? best : list).slice(0, 3);
        if (pick.length < 3) return "";
        return `<div class="hero-shots" aria-hidden="true">${pick.map((p, i) => `<span class="hs hs${i + 1}"><img src="${esc(V.img(p))}" alt="" loading="lazy" decoding="async" width="200" height="250"></span>`).join("")}</div>`;
    };

    // صورة القسم: صورته إن وُجدت، وإلا صورة أول منتج فيه
    V.categoryImage = function (v, c) {
        if (c.image_url) return ATHR.thumb(c.image_url, "s");
        const p = v.products.find((x) => x.category_id === c.id && V.img(x));
        return p ? V.img(p) : "";
    };

    // أقسام مخفية من التنقل (الأيقونات، الفلاتر، القائمة، الفوتر). منتجاتها تبقى في «أطقم وهدايا» و«الكل».
    // لإرجاع «باقات الهدايا»: فرّغ القائمة.
    V.HIDDEN_CATS = ["gift-bundles"];
    V.isHiddenCat = (c) => Boolean(c) && V.HIDDEN_CATS.includes(c.slug);
    V.navCats = (v) => v.categories.filter((c) => v.counts.get(c.id) && !V.isHiddenCat(c));

    V.tiles = function (v, current) {
        const cats = V.navCats(v);
        if (!cats.length) return "";
        return `<nav class="tiles wrap" aria-label="${esc(t("الأقسام"))}">
            ${cats.map((c) => {
                const img = V.categoryImage(v, c);
                return `<a class="tile${current && current.id === c.id ? " on" : ""}" href="${ATHR.url.category(c)}"${current && current.id === c.id ? ' aria-current="page"' : ""}>
                    <span class="tile-img">${img ? `<img src="${esc(img)}" alt="" loading="lazy" decoding="async" width="180" height="236">` : ""}</span>
                    <span class="tile-name">${esc(V.cname(c))}</span>
                </a>`;
            }).join("")}
        </nav>`;
    };

    V.sortSelect = function (v, sort, { rel = false } = {}) {
        if (v.cfg.theme.show_sort === false) return "";
        const o = (val, label) => `<option value="${val}"${(sort === val || (!sort && val === (rel ? "rel" : "default"))) ? " selected" : ""}>${esc(label)}</option>`;
        return `<label class="sr-only" for="sortSelect">${esc(t("ترتيب النتائج"))}</label>
            <select class="select" id="sortSelect">
                ${rel ? o("rel", t("الأكثر صلة")) : o("default", t("الترتيب الافتراضي"))}
                ${o("best", t("الأكثر مبيعاً"))}
                ${o("new", t("الأحدث إضافة"))}
                ${o("asc", t("السعر: الأقل أولاً"))}
                ${o("desc", t("السعر: الأعلى أولاً"))}
            </select>`;
    };

    V.curNote = function (v) {
        if (isBase(v)) return "";
        const c = ATHR.country(v.cfg, v.country);
        return `<p class="cur-note">${esc(t("{flag} الأسعار ب{currency} تقريبية، ويُحسب الطلب بالريال العماني.", { flag: c.flag, currency: L(c, "currency_def") }))} <button class="link-btn" type="button" data-open-currency>${esc(t("تغيير"))}</button></p>`;
    };

    // باقات الهدايا: منتجات قسم «باقات الهدايا»
    V.isGiftCat = (c) => Boolean(c) && (c.slug === "gift-bundles" || /باقات\s*الهدايا|gift\s*bundles/i.test(`${c.name || ""} ${c.name_en || ""}`));
    V.giftCategory = (v) => v.categories.find(V.isGiftCat) || null;
    V.giftBundles = function (v) {
        const cat = V.giftCategory(v);
        if (!cat) return [];
        return V.listings(v, v.products.filter((p) => p.category_id === cat.id && p.is_available !== false));
    };

    // الأكثر مبيعاً: ترتيب حقيقي من الطلبات (3 تصاميم على الأقل لها مبيعات)، وإلا المنتجات التي علّمها المالك «الأكثر طلباً»
    V.bestInfo = function (v) {
        if (v._best) return v._best;
        const gift = V.giftCategory(v);
        const ok = (p) => p.is_available !== false && !(gift && p.category_id === gift.id);
        const list = V.listings(v, v.products.filter(ok));
        const unitsOf = (p) => v.sold.get((v.groups.get(p.id) || [p])[0].id) || 0;
        const real = list.map((p, i) => ({ p, i, u: unitsOf(p) })).filter((x) => x.u > 0)
            .sort((a, b) => b.u - a.u || a.i - b.i);
        let out;
        if (real.length >= 3) out = { real: true, list: real.slice(0, 10).map((x) => x.p) };
        else {
            const flagged = V.listings(v, v.products.filter((p) => p.is_best_seller && ok(p)));
            out = { real: false, list: flagged.length >= 2 ? flagged.slice(0, 12) : [] };
        }
        v._best = out;
        return out;
    };
    V.bestSellers = (v) => V.bestInfo(v).list;
    V.bestTitle = (v) => (V.bestInfo(v).real ? t("الأكثر مبيعاً") : ct(v, "sales.best_title") || t("الأكثر طلباً"));
    V.isTopSeller = (v, p) => {
        const b = V.bestInfo(v);
        return b.real && b.list.slice(0, 3).some((x) => x.id === p.id || (v.groups.get(p.id) || []).includes(x));
    };

    // وصل حديثاً: المضاف خلال آخر 30 يوماً فقط (بتاريخ الإضافة الفعلي)
    V.NEW_DAYS = 30;
    V.newArrivals = function (v, exclude) {
        const gift = V.giftCategory(v);
        const since = Date.now() - V.NEW_DAYS * 864e5;
        const recent = v.products.filter((p) => p.is_available !== false && !(gift && p.category_id === gift.id)
            && (!exclude || !exclude.has(p.id)) && Number(new Date(p.created_at)) >= since)
            .slice().sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
        return V.listings(v, recent).slice(0, 10);
    };

    // تخطيط الرئيسية: كل منتج يظهر في قسم واحد فقط (هدايا ← مبيعات ← جديد ← بقية المنتجات)
    V.homeLayout = function (v) {
        const used = new Set();
        const mark = (list) => list.forEach((p) => (v.groups.get(p.id) || [p]).forEach((x) => used.add(x.id)));
        const gifts = V.giftBundles(v);
        mark(gifts);
        const best = V.bestSellers(v).filter((p) => !used.has(p.id));
        mark(best);
        let fresh = V.newArrivals(v, used);
        if (fresh.length < 2) fresh = [];
        mark(fresh);
        return { gifts, best, fresh, used };
    };

    V.storeReviews = function (v) {
        const c = v.cfg.contact;
        const own = (c.reviews || []).filter((r) => r.text).map((r) => ({ ...r, rating: r.stars, curated: true }));
        const customer = v.reviews.slice().sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || ""))).slice(0, 10);
        const all = own.concat(customer);
        if (!all.length) return "";
        return `<section class="section reviews" id="reviews" aria-labelledby="reviews-t">
            <div class="wrap">
                <div class="section-head"><h2 id="reviews-t">${esc(ct(v, "contact.reviews_title"))}</h2></div>
                <div class="rail">${all.map((r) => V.reviewCard(v, r, { withProduct: true })).join("")}</div>
            </div>
        </section>`;
    };

    V.reviewCard = function (v, r, { withProduct = false } = {}) {
        const product = withProduct && r.product_id ? v.byId.get(r.product_id) : null;
        return `<figure class="review">
            ${V.stars(r.rating || r.stars || 5)}
            <blockquote>${esc(r.text)}</blockquote>
            ${(r.images || []).length || r.video ? `<div class="review-media">
                ${(r.images || []).slice(0, 3).map((src) => `<img src="${esc(src)}" alt="${esc(t("صورة من العميل"))}" loading="lazy">`).join("")}
                ${r.video ? `<video src="${esc(r.video)}" controls playsinline preload="metadata"></video>` : ""}
            </div>` : ""}
            <figcaption>${r.name ? esc(r.name) : esc(t("عميل"))}${r.verified && v.cfg.proof && v.cfg.proof.verified !== false ? ` <span class="rv-verified">${ICON.verified}${esc(ATHR.isEn() ? "Verified buyer" : "مشتري موثّق")}</span>` : ""}${product ? ` · <a href="${ATHR.url.product(product)}">${esc(V.pname(product))}</a>` : ""}</figcaption>
        </figure>`;
    };

    // =====================================================
    // GIFT (بنر الهدية، زر الهدية المميز، وبطاقة الإهداء)
    // =====================================================

    V.giftSub = (v) => (v.cfg.sales.gift_card !== false ? ct(v, "gift.cta_sub") || t("بطاقة إهداء رقمية فيها رسالتك، وبدون ذكر السعر") : t("نوصلها لمن تحب، وبدون ذكر السعر"));

    V.giftCta = function (v, { attrs = "", href = "", title, sub = V.giftSub(v) }) {
        const inner = `<span class="gcta-ico">${V.icon.gift}</span><span class="gcta-txt"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span><span class="gcta-go">${V.icon.side}</span>`;
        return href ? `<a class="gift-cta" href="${href}" ${attrs}>${inner}</a>` : `<button class="gift-cta" type="button" ${attrs}>${inner}</button>`;
    };

    // قسم الهدايا في الرئيسية: لوحة الإهداء + مزايا البطاقة الرقمية
    V.giftBanner = function (v) {
        const s = v.cfg.sales;
        if (!s.gift_enabled || s.gift_banner === false) return "";
        const card = s.gift_card !== false;
        const feats = [
            card ? [V.icon.gift, t("بطاقة إهداء رقمية برسالتك")] : null,
            [V.icon.gift, t("بدون ذكر السعر")],
            [V.icon.gift, t("نوصلها لمن تحب")]
        ].filter(Boolean);
        return `<section class="gift-hub" id="gifts" aria-label="${esc(t("أرسل هدية"))}">
            <div class="wrap gift-promo">
                <a class="gp" href="${ATHR.url.page("checkout", "gift=1")}" data-gift-start>
                    <span class="gp-art" aria-hidden="true">${V.icon.gift}</span>
                    <span class="gp-text"><b>${esc(ct(v, "gift.banner_title") || t("أرسلها هدية لمن تحب"))}</b><small>${esc(ct(v, "gift.banner_text") || (card ? t("نوصلها لمن تحب مع بطاقة إهداء رقمية فيها رسالتك، وبدون ذكر السعر.") : t("نوصلها لمن تحب مع رسالتك، وبدون ذكر السعر.")))}</small>
                        <span class="gp-feats">${feats.map(([ico, label]) => `<i>${esc(label)}</i>`).join("")}</span></span>
                    <span class="gp-go">${esc(ct(v, "gift.banner_button") || t("ابدأ"))}${V.icon.side}</span>
                </a>
            </div>
        </section>`;
    };

    // بطاقة الإهداء: صندوق هدية فاخر يتفتح، ثم بطاقة ورقية بإطار ذهبي
    // ألوان وخط بطاقة الإهداء من لوحة التحكم
    V.giftStyle = function (v, gender = "") {
        const g = v.cfg.gift || {};
        const c = ATHR.giftColors(v.cfg, gender);
        const font = ATHR.FONT_PARAMS[g.font] ? `"${g.font}"` : g.font === "system" ? "system-ui" : `"Aref Ruqaa"`;
        return `--g-bg:${c.bg};--g-box:${c.box};--g-ribbon:${c.ribbon};--g-paper:${c.paper};--g-ink:${c.ink};--g-accent:${c.accent};--g-font:${font}`;
    };

    // بطاقة الإهداء: صندوق بسيط بألوان هادئة يتفتح، ثم بطاقة ورقية بإطار رفيع
    // (ألوان لوحة التحكم تُخفَّف تلقائياً في التصميم حتى تبقى هادئة)
    V.giftPage = function (v, card) {
        const cfg = v.cfg;
        const g = cfg.gift || {};
        const store = ATHR.storeName(cfg);
        if (!card) {
            return `<div class="wrap empty page"><p>${esc(t("رابط بطاقة الإهداء غير صحيح."))}</p><a class="btn btn-primary" href="${ATHR.base()}">${esc(t("العودة للمتجر"))}</a></div>`;
        }
        const vars = { to: card.to, from: card.from || "", store };
        const txt = (key, fallback) => ATHR.giftFill(ct(v, `gift.${key}`) || fallback, vars);
        const o = ATHR.giftOccasion(card.occasion, cfg, card.occasionText);
        const logo = V.asset(ATHR.logos(cfg).light || ATHR.logos(cfg).header);
        const gender = ATHR.giftGendersOn(cfg) && ATHR.giftFor(card.gender, cfg) ? card.gender : "";
        const stars = g.stars === false ? "" : Array.from({ length: 12 }, (_, i) => `<i style="--x:${(i * 61 + 7) % 100}%;--y:${(i * 37 + 11) % 100}%;--d:${((i * 0.53) % 4).toFixed(2)}s;--s:${0.6 + ((i * 7) % 5) / 10}"></i>`).join("");
        const party = g.confetti !== false;
        const burst = party ? Array.from({ length: 16 }, (_, i) => `<i style="--a:${i * (360 / 16)}deg;--r:${90 + ((i * 37) % 60)}px;--d:${(i % 4) * 50}ms"></i>`).join("") : "";
        const confetti = party ? Array.from({ length: 18 }, (_, i) => `<i style="--x:${(i * 37 + 5) % 100}%;--d:${(i * 151) % 1100}ms;--t:${(2.8 + ((i * 7) % 10) / 6).toFixed(2)}s;--r:${(i % 2 ? 1 : -1) * (120 + ((i * 53) % 200))}deg"></i>`).join("") : "";
        const msg = String(card.msg || "").trim() || txt("empty_msg", t("هدية مختارة لك بكل حب"));
        return `<div class="gift-page${gender ? ` gift-${gender}` : ""}" data-occ="${esc(o.id)}" style="${esc(V.giftStyle(v, gender))}">
            <section class="gx" id="giftStage">
                ${stars ? `<div class="gx-stars" aria-hidden="true">${stars}</div>` : ""}
                <p class="gx-kicker">${esc(txt("kicker", t("هدية خاصة لك")))}</p>
                <h1 class="gx-title">${esc(txt("title", card.to ? t("{name}، وصلتك هدية!", { name: card.to }) : t("وصلتك هدية!")))}</h1>
                <button class="gx-box" type="button" data-gift-open aria-label="${esc(txt("button", t("افتح هديتك")))}">
                    <span class="gx-shadow" aria-hidden="true"></span>
                    <span class="gx-burst" aria-hidden="true">${burst}</span>
                    <span class="gx-body" aria-hidden="true"></span>
                    <span class="gx-lid" aria-hidden="true"><span class="gx-bow"><i></i><i></i><b></b></span></span>
                    ${g.tag === false || !card.to ? "" : `<span class="gx-tag" aria-hidden="true">${esc(card.to)}</span>`}
                </button>
                <button class="gx-cta" type="button" data-gift-open>${esc(txt("button", t("افتح هديتك")))}</button>
                <p class="gx-hint">${esc(txt("hint", t("اضغط على الصندوق لتفتحها")))}</p>
            </section>
            <section class="gx gx-open" id="giftCard" hidden>
                ${stars ? `<div class="gx-stars" aria-hidden="true">${stars}</div>` : ""}
                ${confetti ? `<div class="confetti" aria-hidden="true">${confetti}</div>` : ""}
                <article class="gcard">
                    <div class="gc-seal" aria-hidden="true">${V.icon.gift}</div>
                    ${card.to ? `<p class="gc-to">${esc(t("إلى"))}</p>
                    <h2 class="gc-name">${esc(card.to)}</h2>` : ""}
                    <p class="gc-occ">${esc(L(o, "title"))}</p>
                    <div class="gc-line" aria-hidden="true"><span></span></div>
                    <blockquote class="gc-msg">${esc(msg)}</blockquote>
                    ${card.from ? `<p class="gc-from"><span>${esc(txt("closing", t("مع خالص المحبة،")))}</span><b>${esc(card.from)}</b></p>` : ""}
                    <div class="gc-foot"><span class="gc-logo"><img src="${esc(logo)}" alt="" width="30" height="30"></span><span>${esc(txt("footer", t("هديتك في الطريق إليك من {store} 🎁", { store })))}</span></div>
                </article>
                <div class="gx-actions">
                    <button class="gx-again" type="button" data-gift-replay>${esc(t("افتحها مرة ثانية"))}</button>
                    <a class="gx-shop" href="${ATHR.base()}">${esc(t("تسوّق من {store}", { store }))}</a>
                </div>
            </section>
        </div>`;
    };

    // عدد المنتجات قبل «عرض المزيد» (0 = الكل)
    V.pageSize = (v) => {
        const n = Number(v.cfg.theme.page_size);
        return Number.isFinite(n) && n >= 0 ? n : 12;
    };

    // «عرض المزيد» تحت الشبكة
    V.moreBtn = function (v, total, shown) {
        const left = total - shown;
        return left > 0 ? `<div class="more-wrap"><button class="btn btn-ghost more-btn" type="button" data-more>${esc(t("عرض المزيد"))} <small>(${left})</small></button></div>` : "";
    };

    V.limitedGrid = function (v, list, shown, opts = {}) {
        const size = V.pageSize(v);
        const n = size ? Math.max(size, shown || 0) : list.length;
        return `${V.grid(v, list.slice(0, n), opts)}${V.moreBtn(v, list.length, Math.min(n, list.length))}`;
    };

    // كل المنتجات في الرئيسية: فلترة سريعة بالقسم + «عرض المزيد»
    V.catalogHome = function (v, { sort = "default", cat = "", shown = 0 } = {}) {
        const cats = V.navCats(v);
        const current = cat && cats.find((c) => c.id === cat) ? cat : "";
        // بدون تصفية: نعرض بقية المنتجات فقط (ما ظهر في الهدايا والأكثر مبيعاً ووصل حديثاً لا يتكرر)
        const used = current ? null : V.homeLayout(v).used;
        const all = V.sortList(V.listings(v, v.products.filter((p) => (current ? p.category_id === current : !used.has(p.id)))), sort);
        const total = V.listings(v, v.products).length;
        const chips = v.cfg.theme.home_filter !== false && cats.length > 1
            ? `<div class="cat-chips" role="group" aria-label="${esc(t("تصفية حسب القسم"))}">
                <button type="button" class="chip${current ? "" : " on"}" data-home-cat="" aria-pressed="${!current}">${esc(ct(v, "texts.all_label") || t("الكل"))} <small>${total}</small></button>
                ${cats.map((c) => `<button type="button" class="chip${current === c.id ? " on" : ""}" data-home-cat="${esc(c.id)}" aria-pressed="${current === c.id}">${esc(V.cname(c))} <small>${v.counts.get(c.id)}</small></button>`).join("")}
            </div>`
            : "";
        const curCat = current ? v.catById.get(current) : null;
        return `<div class="section-head">
                <h2 id="catalog-t">${esc(curCat ? V.cname(curCat) : t("المزيد من منتجاتنا"))} <small class="muted">(${all.length})</small></h2>
                ${V.sortSelect(v, sort)}
            </div>
            ${chips}
            ${V.curNote(v)}
            <div id="gridBox">${V.limitedGrid(v, all, shown)}</div>`;
    };

    // «العروض الحالية»: ملخص لما هو مفعّل فعلاً (أطقم، خصم الكمية، التوصيل المجاني). لا يظهر شيء غير حقيقي.
    V.offersStrip = function (v) {
        const sets = V.validBundles(v);
        const tiers = ATHR.volumeTiers(v.cfg);
        const free = V.freeLine(v);
        const items = [];
        if (sets.length) {
            const max = Math.max(...sets.map((b) => Math.min(90, Number(b.pct) || 0)));
            const ends = sets.map((b) => b.ends).filter(Boolean).sort()[0];
            const allEnd = sets.every((b) => b.ends);
            items.push(`<li><div><b>${esc(t("أطقم بسعر أقل"))}</b><span>${esc(t("اشترِ القطعة الأولى واحصل على الثانية بخصم حتى {pct}%", { pct: max }))}${allEnd && ends ? ` · ${esc(t("ينتهي {date}", { date: ATHR.muscatParts(ends + "T12:00:00+04:00").date }))}` : ""}</span></div></li>`);
        }
        if (v.cfg.sales.volume && v.cfg.sales.volume.enabled && tiers.length) {
            items.push(`<li><div><b>${esc(t("خصم الكمية"))}</b><span>${esc(tiers.map((x) => t("{n} قطع أو أكثر: خصم {pct}%", { n: x.min, pct: x.pct })).join(" · "))}</span></div></li>`);
        }
        const today = ATHR.todayMuscat();
        (v.cfg.sales.offers || []).filter((x) => x.enabled && String(x.name || "").trim() && !((x.starts && x.starts > today) || (x.ends && x.ends < today))).forEach((x) => {
            const rule = x.type === "multi" && Number(x.qty) >= 2 && x.price !== "" && x.price !== null ? t("اشترِ {n} قطع بـ {price}", { n: x.qty, price: local(v, x.price) }) : x.type === "spend" && Number(x.min_total) > 0 ? t("خصم {pct}% عند الشراء بـ {amount} أو أكثر", { pct: Number(x.pct) || 0, amount: local(v, x.min_total) }) : "";
            if (!rule) return;
            items.push(`<li><div><b>${esc(x.name)}</b><span>${esc(rule)}${x.ends ? ` · ${esc(t("ينتهي {date}", { date: ATHR.muscatParts(x.ends + "T12:00:00+04:00").date }))}` : ""}</span></div></li>`);
        });
        if (free) items.push(`<li><div><b>${esc(t("توصيل مجاني"))}</b><span>${esc(free)}</span></div></li>`);
        if (!items.length) return "";
        return `<section class="offers-strip wrap" id="offers" aria-label="${esc(t("العروض الحالية"))}"><h2>${esc(t("العروض الحالية"))}</h2><ul>${items.join("")}</ul></section>`;
    };

    V.home = function (v, { sort = "default", cat = "", shown = 0, open = [] } = {}) {
        const lay = V.homeLayout(v);
        const sets = V.setCards(v, lay.gifts);
        const about = ct(v, "texts.about");
        const intro = about ? `<p class="intro">${esc(fill(v, about))}</p>` : "";
        return `${V.ad(v)}
            ${V.hero(v)}
            ${V.tiles(v)}
            ${V.giftBanner(v)}
            ${lay.best.length ? V.rail(v, { id: "best", title: V.bestTitle(v), items: lay.best, compact: true, open: open.includes("best") }) : ""}
            <!-- قسم «العروض الحالية» محذوف من الرئيسية بطلب المالك (الدالة V.offersStrip باقية) -->
            ${sets ? V.rail(v, { id: "sets", title: ct(v, "sales.sets_title") || t("أطقم بسعر أقل"), cards: sets, compact: true, open: open.includes("sets") }) : ""}
            ${lay.fresh.length ? V.rail(v, { id: "new", title: ct(v, "sales.new_title") || t("وصل حديثاً"), items: lay.fresh }) : ""}
            <section class="catalog section" id="catalog" aria-labelledby="catalog-t">
                <div class="wrap" id="catalogInner">${V.catalogHome(v, { sort, cat, shown })}</div>
            </section>
            ${V.storeReviews(v)}
            <section class="wrap seo-intro">${intro}</section>`;
    };

    // =====================================================
    // CATEGORY / SEARCH
    // =====================================================

    V.crumbs = function (items) {
        return `<nav class="crumbs wrap" aria-label="${esc(t("مسار التصفح"))}">
            ${items.map((it, i) => (it.href && i < items.length - 1
                ? `<a href="${it.href}">${esc(it.name)}</a>`
                : `<span aria-current="page">${esc(it.name)}</span>`)).join('<span class="sep" aria-hidden="true">›</span>')}
        </nav>`;
    };

    V.category = function (v, cat, { sort = "default", shown = 0 } = {}) {
        const list = V.sortList(V.listings(v, v.products.filter((p) => p.category_id === cat.id)), sort);
        const desc = L(cat, "description");
        return `${V.crumbs([{ name: t("الرئيسية"), href: ATHR.url.home() }, { name: V.cname(cat) }])}
            ${V.tiles(v, cat)}
            <section class="catalog section" id="catalog">
                <div class="wrap">
                    <div class="section-head">
                        <h1>${esc(V.cname(cat))} <small class="muted">(${list.length})</small></h1>
                        ${V.sortSelect(v, sort)}
                    </div>
                    ${desc ? `<p class="cat-desc">${esc(desc)}</p>` : ""}
                    ${V.curNote(v)}
                    <div id="gridBox">${list.length ? V.limitedGrid(v, list, shown) : `<div class="empty"><p>${esc(t("لا توجد منتجات في هذا القسم حاليًا."))}</p><a class="btn btn-primary" href="${ATHR.url.home()}">${esc(t("تصفّح كل المنتجات"))}</a></div>`}</div>
                </div>
            </section>
            ${V.moreCategories(v, cat)}`;
    };

    // روابط داخلية لبقية الأقسام (تساعد الزائر ومحركات البحث على الوصول لكل قسم)
    V.moreCategories = function (v, cat) {
        const others = (v.categories || []).filter((c) => c.id !== cat.id && c.slug && !V.isHiddenCat(c) && v.products.some((p) => p.category_id === c.id && p.is_visible !== false));
        if (!others.length) return "";
        return `<section class="cat-more section" aria-labelledby="catMoreT"><div class="wrap">
            <h2 id="catMoreT">${esc(t("تصفّح أقسام أخرى في {name}", { name: ATHR.storeName(v.cfg) || "" }))}</h2>
            <nav class="cat-links" aria-label="${esc(t("الأقسام"))}">${others.map((c) => `<a href="${ATHR.url.category(c)}">${esc(V.cname(c))}</a>`).join("")}</nav>
        </div></section>`;
    };

    // =====================================================
    // البحث الذكي: يفهم العربي والإنجليزي، والكلمات المتقاربة، والأخطاء الإملائية البسيطة
    // =====================================================

    const SEARCH_SYN = [
        ["ريال", "real", "madrid", "مدريد", "الريال"], ["برشلونه", "barcelona", "barca", "برشا", "بارسا"], ["هلال", "hilal", "alhilal"],
        ["نصر", "nassr", "nasr", "alnassr"], ["اتحاد", "ittihad", "itihad"], ["اهلي", "ahli", "alahli"], ["يوفنتوس", "juventus", "juve", "يوفي"],
        ["بايرن", "bayern", "munich", "ميونخ", "ميونيخ"], ["رونالدو", "ronaldo", "cr7", "كريستيانو"], ["ستيتش", "stitch", "ستتش"],
        ["انجل", "angel", "انجيل"], ["هيلوكيتي", "هيلو", "كيتي", "هيلوكاتي", "hello", "kitty", "hellokitty"], ["فيونكا", "bow", "فيونكه"],
        ["محفظه", "محافظ", "wallet", "wallets", "بوك"], ["كوب", "اكواب", "كاسه", "كاسات", "كأس", "كاس", "فنجان", "cup", "cups"],
        ["مج", "مجات", "mug", "mugs", "تمبلر", "tumbler"], ["حراري", "حراريه", "thermal", "thermos", "ثيرمو"], ["ريدبول", "redbull", "ردبول", "مضيئ", "مضيء", "مضيئه", "glow"],
        ["جامعه", "جامعات", "كليه", "كليات", "university", "college"], ["هديه", "هدايا", "gift", "gifts"], ["قهوه", "coffee", "قهوة"],
        ["مكياج", "makeup", "حقيبه", "شنطه", "bag"], ["بنات", "girls", "girl", "بناتي"], ["اندية", "انديه", "نادي", "club", "clubs", "فريق"],
        ["عبارات", "عباره", "اشعار", "شعر", "quotes"], ["اسود", "black", "سوداء"], ["ابيض", "white", "بيضاء"], ["وردي", "pink", "زهري"], ["ازرق", "blue", "زرقاء"]
    ];
    const synMap = (() => {
        const m = new Map();
        SEARCH_SYN.forEach((group) => {
            const g = group.map((w) => ATHR.normName(w));
            g.forEach((w) => m.set(w, g));
        });
        return m;
    })();
    const stripAl = (w) => (w.length > 4 && w.startsWith("ال") ? w.slice(2) : w);
    // مسافة التحرير (لأخطاء الكتابة البسيطة)
    const editDistance = (a, b, max) => {
        if (Math.abs(a.length - b.length) > max) return max + 1;
        let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
        for (let i = 1; i <= a.length; i++) {
            const cur = [i];
            let best = cur[0];
            for (let j = 1; j <= b.length; j++) {
                cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
                if (cur[j] < best) best = cur[j];
            }
            if (best > max) return max + 1;
            prev = cur;
        }
        return prev[b.length];
    };

    // درجة تطابق كلمة واحدة مع نص المنتج (0 = لا تطابق)
    function wordScore(w, hay, tokens) {
        if (hay.includes(w)) return 3;
        const base = stripAl(w);
        if (base !== w && hay.includes(base)) return 3;
        const syn = synMap.get(base) || synMap.get(w);
        if (syn && syn.some((x) => hay.includes(x))) return 2.5;
        if (base.length >= 4) {
            const max = base.length >= 7 ? 2 : 1;
            if (tokens.some((tk) => tk.length >= 3 && editDistance(base, stripAl(tk), max) <= max)) return 1.5;
            if (tokens.some((tk) => tk.length > base.length && tk.startsWith(base.slice(0, -1)))) return 1.2;
        }
        return 0;
    }

    V.searchIndex = function (v) {
        if (v._searchIndex) return v._searchIndex;
        v._searchIndex = v.products.map((p, i) => {
            const cat = V.catOf(v, p);
            const color = V.colorOf(v, p);
            const name = ATHR.normName([p.name, p.name_en].filter(Boolean).join(" "));
            const hay = ATHR.normName([p.name, p.name_en, p.description, p.description_en, cat && cat.name, cat && cat.name_en, color && color.name, color && color.name_en].filter(Boolean).join(" "));
            return { p, i, name, hay, tokens: hay.split(" ").filter(Boolean) };
        });
        return v._searchIndex;
    };

    // النتائج مرتبة من الأقرب. إن لم تتطابق كل الكلمات نعرض الأقرب لأي كلمة
    V.searchScored = function (v, q) {
        const term = ATHR.normName(q);
        if (!term) return { list: [], loose: false };
        const words = term.split(" ").filter(Boolean);
        const scoreOf = (row, all) => {
            let total = 0;
            for (const w of words) {
                const s = wordScore(w, row.hay, row.tokens);
                if (!s && all) return 0;
                total += s + (s && row.name.includes(stripAl(w)) ? 1 : 0);
            }
            return total;
        };
        const index = V.searchIndex(v);
        let rows = index.map((row) => ({ row, s: scoreOf(row, true) })).filter((x) => x.s > 0);
        let loose = false;
        if (!rows.length && words.length > 1) {
            rows = index.map((row) => ({ row, s: scoreOf(row, false) })).filter((x) => x.s > 0);
            loose = rows.length > 0;
        }
        rows.sort((a, b) => b.s - a.s || (b.row.p.is_available !== false) - (a.row.p.is_available !== false) || a.row.i - b.row.i);
        return { list: V.listings(v, rows.map((x) => x.row.p)), loose };
    };

    V.searchResults = (v, q) => V.searchScored(v, q).list;

    // ---------- الفلاتر (تُحفظ في الرابط ليسهل الرجوع والمشاركة) ----------
    V.parseFilters = function (params) {
        const num = (k) => { const x = Number(String(params.get(k) || "").replace(/[^\d.]/g, "")); return Number.isFinite(x) && x > 0 ? x : 0; };
        const cats = String(params.get("cat") || "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 12);
        const type = ["single", "bundle"].includes(params.get("type")) ? params.get("type") : "";
        return { cats, min: num("min"), max: num("max"), avail: params.get("avail") === "1", isNew: params.get("new") === "1", sale: params.get("sale") === "1", type };
    };
    V.filtersCount = (f) => (f.cats.length ? 1 : 0) + (f.min || f.max ? 1 : 0) + (f.avail ? 1 : 0) + (f.isNew ? 1 : 0) + (f.sale ? 1 : 0) + (f.type ? 1 : 0);
    V.searchQuery = function (q, f, sort) {
        const p = new URLSearchParams();
        if (q) p.set("q", q);
        if (f.cats.length) p.set("cat", f.cats.join(","));
        if (f.min) p.set("min", String(f.min));
        if (f.max) p.set("max", String(f.max));
        if (f.avail) p.set("avail", "1");
        if (f.isNew) p.set("new", "1");
        if (f.sale) p.set("sale", "1");
        if (f.type) p.set("type", f.type);
        if (sort) p.set("sort", sort);
        const out = p.toString();
        return out ? `?${out}` : "";
    };
    V.isBundle = (v, p) => {
        const gift = V.giftCategory(v);
        return Boolean(gift && p.category_id === gift.id) || (Array.isArray(p.components) && p.components.length > 0);
    };
    V.filterList = function (v, list, f) {
        const ids = new Set(v.categories.filter((c) => f.cats.includes(c.slug)).map((c) => c.id));
        return list.filter((p) => {
            if (f.cats.length && !ids.has(p.category_id)) return false;
            if (f.min && Number(p.price) < f.min) return false;
            if (f.max && Number(p.price) > f.max) return false;
            const ok = p.is_available !== false && ATHR.stockOf(p) !== 0;
            if (f.avail && !ok) return false;
            if (f.sale && !(ok && Number(p.old_price) > Number(p.price))) return false;
            if (f.isNew && !V.isNew(v, p)) return false;
            if (f.type && (f.type === "bundle") !== V.isBundle(v, p)) return false;
            return true;
        });
    };
    // قائمة نتائج البحث بعد الفلاتر والترتيب (الأكثر صلة = ترتيب التطابق)
    V.searchList = function (v, q, f, sort) {
        const has = String(q || "").trim();
        const found = has ? V.searchScored(v, q) : { list: V.listings(v, v.products), loose: false };
        const filtered = V.filterList(v, found.list, f);
        const mode = sort || (has ? "rel" : "default");
        return { list: mode === "rel" || mode === "default" ? filtered : V.sortList(filtered, mode), loose: found.loose, total: found.list.length, mode };
    };

    // «هل تقصد؟»: أقرب كلمة موجودة فعلاً في منتجاتنا (حتى خطأين في الكتابة)
    V.didYouMean = function (v, q) {
        const words = ATHR.normName(q).split(" ").filter((w) => w.length >= 3);
        if (!words.length) return "";
        const vocab = new Map();
        V.searchIndex(v).forEach((r) => r.tokens.forEach((tk) => { if (tk.length >= 3 && !/^\d+$/.test(tk)) vocab.set(tk, (vocab.get(tk) || 0) + 1); }));
        let changed = false;
        const out = words.map((w) => {
            if (vocab.has(w) || vocab.has(stripAl(w)) || synMap.has(w) || synMap.has(stripAl(w))) return w;
            let best = null, bd = 3;
            vocab.forEach((n, tk) => {
                const d = editDistance(stripAl(w), stripAl(tk), 2);
                if (d < bd || (d === bd && best && n > vocab.get(best))) { bd = d; best = tk; }
            });
            if (best && bd <= 2) { changed = true; return best; }
            return w;
        });
        return changed ? out.join(" ") : "";
    };

    const filterChips = (v, q, f, sort) => {
        const chips = [];
        const rm = (patch, label) => chips.push(`<button class="chip on fchip" type="button" data-fpatch='${esc(JSON.stringify(patch))}'>${esc(label)} <span aria-hidden="true">×</span><span class="sr-only">${esc(t("إزالة"))}</span></button>`);
        f.cats.forEach((slug) => { const c = v.categories.find((x) => x.slug === slug); if (c) rm({ cats: f.cats.filter((x) => x !== slug) }, V.cname(c)); });
        if (f.min || f.max) rm({ min: 0, max: 0 }, `${f.min ? t("من {n}", { n: f.min }) : ""}${f.min && f.max ? " " : ""}${f.max ? t("إلى {n}", { n: f.max }) : ""} ${t("ر.ع")}`);
        if (f.avail) rm({ avail: false }, t("المتوفر فقط"));
        if (f.isNew) rm({ isNew: false }, t("الجديد"));
        if (f.sale) rm({ sale: false }, t("المخفّض"));
        if (f.type) rm({ type: "" }, f.type === "bundle" ? t("باقات الهدايا") : t("منتجات منفردة"));
        return chips.length ? `<div class="fchips">${chips.join("")}<button class="link-btn" type="button" data-fclear>${esc(t("مسح الكل"))}</button></div>` : "";
    };

    V.filterSheet = function (v, f, count) {
        const cats = V.navCats(v);
        const chk = (name, val, label, on, extra = "") => `<label class="chip fopt${on ? " on" : ""}"><input type="${name === "cat" ? "checkbox" : "checkbox"}" name="${name}" value="${esc(val)}"${on ? " checked" : ""} hidden>${esc(label)}${extra}</label>`;
        return `<div class="sheet-head"><h2>${esc(t("تصفية المنتجات"))}</h2><button class="close" type="button" data-close-sheet aria-label="${esc(t("إغلاق"))}">×</button></div>
            <form class="fsheet" id="fsheet" onsubmit="return false">
                <fieldset><legend>${esc(t("التصنيف"))}</legend><div class="fgrid">${cats.map((c) => chk("cat", c.slug, V.cname(c), f.cats.includes(c.slug), ` <small>${v.counts.get(c.id)}</small>`)).join("")}</div></fieldset>
                <fieldset><legend>${esc(t("السعر (ر.ع)"))}</legend><div class="fprice">
                    <label><span>${esc(t("من"))}</span><input class="input" name="min" type="number" inputmode="decimal" min="0" step="0.5" value="${f.min || ""}" placeholder="0"></label>
                    <label><span>${esc(t("إلى"))}</span><input class="input" name="max" type="number" inputmode="decimal" min="0" step="0.5" value="${f.max || ""}" placeholder="∞"></label></div></fieldset>
                <fieldset><legend>${esc(t("الحالة"))}</legend><div class="fgrid">
                    ${chk("avail", "1", t("المتوفر فقط"), f.avail)}${chk("new", "1", t("الجديد"), f.isNew)}${chk("sale", "1", t("المخفّض فعلياً"), f.sale)}</div></fieldset>
                <fieldset><legend>${esc(t("نوع المنتج"))}</legend><div class="fgrid">
                    <label class="chip fopt${!f.type ? " on" : ""}"><input type="radio" name="type" value="" ${!f.type ? "checked" : ""} hidden>${esc(t("الكل"))}</label>
                    <label class="chip fopt${f.type === "single" ? " on" : ""}"><input type="radio" name="type" value="single" ${f.type === "single" ? "checked" : ""} hidden>${esc(t("منتجات منفردة"))}</label>
                    <label class="chip fopt${f.type === "bundle" ? " on" : ""}"><input type="radio" name="type" value="bundle" ${f.type === "bundle" ? "checked" : ""} hidden>${esc(t("باقات الهدايا"))}</label></div></fieldset>
            </form>
            <div class="fsheet-foot"><button class="btn btn-ghost" type="button" data-fclear>${esc(t("مسح الكل"))}</button><button class="btn btn-primary" type="button" data-close-sheet id="fCount">${esc(V.countLabel(count))}</button></div>`;
    };
    V.countLabel = (n) => (n ? t("عرض {n} منتج", { n }) : t("لا توجد نتائج"));

    // بحث/تصفح بالفلاتر. بدون كلمة ولا فلاتر: صفحة البداية (أقسام) كما كانت
    V.search = function (v, q, { sort = "", f = null, shown = 0 } = {}) {
        f = f || V.parseFilters(new URLSearchParams());
        const has = String(q || "").trim();
        const nf = V.filtersCount(f);
        const res = V.searchList(v, q, f, sort);
        const list = res.list;
        const browsing = has || nf;
        const best = V.bestSellers(v);
        const dym = has && !res.total ? V.didYouMean(v, q) : "";
        const empty = browsing && !list.length;
        const cats = V.navCats(v);
        const noSales = res.mode === "best" && !v.sold.size;
        return `<section class="catalog section" id="catalog">
            <div class="wrap">
                <div class="section-head">
                    <h1>${has ? esc(t("نتائج «{q}»", { q })) : esc(f.sale ? t("العروض") : nf ? t("المنتجات") : t("ابحث في المنتجات"))}${browsing ? ` <small class="muted" id="resCount">(${list.length})</small>` : ""}</h1>
                </div>
                <div class="ftools">
                    <button class="btn btn-ghost fbtn" type="button" data-fopen aria-haspopup="dialog">${ICON.filter || ""}<span>${esc(t("تصفية"))}</span>${nf ? `<b class="fbadge">${nf}</b>` : ""}</button>
                    ${browsing && list.length ? V.sortSelect(v, res.mode, { rel: Boolean(has) }) : ""}
                </div>
                ${filterChips(v, q, f, sort)}
                ${V.curNote(v)}
                ${res.loose ? `<p class="search-loose">${esc(t("ما لقينا كل الكلمات، هذه أقرب النتائج:"))}</p>` : ""}
                ${noSales && list.length ? `<p class="search-loose">${esc(t("لا توجد بيانات مبيعات كافية بعد، فالترتيب الحالي افتراضي."))}</p>` : ""}
                ${!browsing ? `<div class="cat-chips search-chips">${cats.slice(0, 10).map((c) => `<a class="chip" href="${ATHR.url.category(c)}">${esc(V.cname(c))}</a>`).join("")}</div>` : ""}
                <div id="gridBox">${list.length ? V.limitedGrid(v, list, shown, { search: true }) : empty ? V.noResults(v, q, f, dym, cats, best) : `<div class="empty"><p>${esc(t("اكتب اسم فريق أو شخصية أو جامعة في خانة البحث بالأعلى."))}</p></div>`}</div>
            </div>
        </section>
        ${browsing ? "" : V.tiles(v)}`;
    };

    V.noResults = function (v, q, f, dym, cats, best) {
        const hasQ = String(q || "").trim();
        const filtered = V.filtersCount(f) > 0;
        const link = (patchQ) => `${ATHR.url.page("search", patchQ)}`;
        return `<div class="empty nores">
            <h2>${esc(filtered && (!hasQ || V.searchScored(v, q).list.length) ? t("لا توجد منتجات بهذه الفلاتر") : t("ما لقينا نتائج لبحثك"))}</h2>
            ${dym ? `<p>${esc(t("هل تقصد:"))} <a class="dym" href="${ATHR.url.page("search", `q=${encodeURIComponent(dym)}`)}"><b>${esc(dym)}</b></a>؟</p>` : ""}
            <p>${esc(filtered ? t("جرّب تخفيف الفلاتر أو مسحها.") : t("جرّب كلمة أبسط، أو اسم فريق أو شخصية أو قسم، أو بالإنجليزي."))}</p>
            ${filtered ? `<button class="btn btn-primary" type="button" data-fclear>${esc(t("مسح الفلاتر"))}</button>` : ""}
            <h3>${esc(t("تصفّح الأقسام"))}</h3>
            <div class="cat-chips search-chips">${cats.slice(0, 12).map((c) => `<a class="chip" href="${ATHR.url.category(c)}">${esc(V.cname(c))} <small>${v.counts.get(c.id)}</small></a>`).join("")}</div>
            ${best.length ? `<h3>${esc(t("قد يعجبك"))}</h3>${V.grid(v, best.slice(0, 4), { search: true })}` : ""}
        </div>`;
    };

    // اقتراحات فورية تحت مربع البحث: منتجات بصورها وأسعارها وأقسام مطابقة
    V.suggest = function (v, q) {
        const term = ATHR.normName(q);
        if (!term) return "";
        const found = V.searchScored(v, q);
        const items = found.list.slice(0, 6);
        const words = term.split(" ").filter(Boolean);
        const cats = V.navCats(v).filter((c) => { const nm = ATHR.normName(`${c.name} ${c.name_en || ""}`); return words.every((w) => nm.includes(w) || nm.includes(stripAl(w))); }).slice(0, 3);
        const url = (qq) => `${ATHR.url.page("search", `q=${encodeURIComponent(qq)}`)}`;
        if (!items.length && !cats.length) {
            const dym = V.didYouMean(v, q);
            return `<div class="sg-empty">${esc(t("ما لقينا نتائج"))}${dym ? ` — ${esc(t("هل تقصد:"))} <a href="${url(dym)}" data-sg><b>${esc(dym)}</b></a>؟` : ""}</div>`;
        }
        const row = (p) => {
            const out = p.is_available === false || ATHR.stockOf(p) === 0;
            const src = V.img(p);
            const sale = !out && Number(p.old_price) > Number(p.price);
            return `<a class="sg-row" role="option" href="${ATHR.url.product(p)}" data-sg>
                <span class="sg-img">${src ? `<img src="${esc(src)}" alt="" width="44" height="44" loading="lazy" decoding="async">` : ""}</span>
                <span class="sg-txt"><b>${esc(V.pname(p))}</b><small>${esc(V.isHiddenCat(V.catOf(v, p)) ? "" : L(V.catOf(v, p) || {}, "name") || "")}</small></span>
                <span class="sg-price">${out ? `<em class="sg-out">${esc(t("غير متوفر"))}</em>` : `<b>${local(v, p.price)}</b>${sale ? `<s>${local(v, p.old_price)}</s>` : ""}`}</span>
            </a>`;
        };
        return `<div class="sg-list" role="listbox">
            ${cats.map((c) => `<a class="sg-cat" role="option" href="${ATHR.url.category(c)}" data-sg>${esc(t("قسم"))}: <b>${esc(V.cname(c))}</b> <small>${v.counts.get(c.id)}</small></a>`).join("")}
            ${items.map(row).join("")}
            <a class="sg-all" role="option" href="${url(q)}" data-sg>${esc(t("عرض كل النتائج"))} (${found.list.length})</a>
        </div>`;
    };

    // =====================================================
    // PRODUCT PAGE
    // =====================================================

    V.relatedFor = function (v, ids, count) {
        const set = new Set();
        ids.forEach((id) => {
            set.add(id);
            const g = v.groups.get(id);
            if (g) g.forEach((x) => set.add(x.id));
        });
        const sources = ids.map((id) => v.byId.get(id)).filter(Boolean);
        if (!sources.length) return [];
        const partners = new Set();
        V.validBundles(v).forEach((b) => {
            if (set.has(b.a)) partners.add(b.b);
            if (set.has(b.b)) partners.add(b.a);
        });
        const together = new Map();
        set.forEach((id) => { const m = v.pairs && v.pairs.get(id); if (m) m.forEach((n, other) => together.set(other, (together.get(other) || 0) + n)); });
        const avg = sources.reduce((s, p) => s + Number(p.price), 0) / sources.length;
        const scored = v.products
            .filter((p) => !set.has(p.id) && p.is_available !== false)
            .map((p) => {
                let score = 0;
                if (partners.has(p.id)) score += 1000;
                if (together.has(p.id)) score += 500 + Math.min(together.get(p.id), 50);
                if (sources.some((s) => s.category_id && s.category_id === p.category_id)) score += 100;
                if (p.is_best_seller) score += 20;
                if (sources.some((s) => s.color_id && s.color_id === p.color_id)) score += 5;
                score += Math.max(0, 9 - Math.abs(Number(p.price) - avg));
                return { p, score };
            })
            .sort((a, b) => b.score - a.score)
            .map((x) => x.p);
        return V.listings(v, scored).slice(0, count);
    };

    V.variantPicker = function (v, p) {
        const g = v.groups.get(p.id);
        if (!g) return "";
        const current = V.colorOf(v, p);
        return `<div class="variants">
            <span class="variants-label">${esc(t("اللون:"))} <b>${esc(current ? L(current, "name") : "")}</b></span>
            <div class="variant-list">
                ${g.map((x) => {
                    const c = V.colorOf(v, x);
                    const on = x.id === p.id;
                    return `<a class="variant${on ? " on" : ""}${x.is_available === false ? " out" : ""}" href="${ATHR.url.product(x)}" data-replace${on ? ' aria-current="true"' : ""}>
                        ${V.img(x) ? `<img src="${esc(V.img(x))}" alt="${esc(V.label(v, x))}" width="56" height="70" loading="lazy">` : ""}
                        <span>${V.dot(c)}${esc(c ? L(c, "name") : "")}</span>
                    </a>`;
                }).join("")}
            </div>
        </div>`;
    };

    // شريط المزايا تحت صورة المنتج: الشحن المجاني (حسب إعداداتك الحقيقية) + الدفع عند الاستلام
    V.pdpPerks = function (v, p) {
        const cfg = v.cfg;
        if (cfg.sales.pdp_perks === false) return "";
        const items = [];
        const min = Number(cfg.order.free_min) || 0;
        if (cfg.order.free_enabled && min > 0 && ATHR.freeAppliesTo(cfg, v.country)) {
            items.push([ATHR.freeOfficeOnly(cfg)
                ? (Number(p.price) >= min ? t("التوصيل للمكتب مجاناً") : t("توصيل مجاني للمكتب للطلبات من {amount} فأكثر", { amount: ATHR.trimZeros(local(v, min)) }))
                : (Number(p.price) >= min ? t("الشحن مجاناً") : t("شحن مجاني للطلبات من {amount} فأكثر", { amount: ATHR.trimZeros(local(v, min)) })), true]);
        }
        const pays = ATHR.paymentsFor(cfg, v.country);
        if (pays.some((x) => x.type === "cod")) items.push([V.codText(v)]);
        (ct(v, "sales.trust_custom") || []).filter(Boolean).forEach((x) => items.push([fill(v, x)]));
        if (items.length < 2) {
            const gulf = (cfg.order.delivery || []).some((d) => d.enabled && Array.isArray(d.countries) && d.countries.some((x) => x !== "OM"));
            items.push([gulf ? t("توصيل لكل دول الخليج") : t("توصيل داخل سلطنة عُمان")]);
        }
        const inner = items.slice(0, 2).map(([x, hot]) => `<span class="perk${hot ? " hot" : ""}">${ICON.check}<span>${esc(x)}</span></span>`).join('<i class="perk-sep" aria-hidden="true"></i>');
        return cfg.contact.policy_show
            ? `<a class="perks" href="${ATHR.url.page("shipping")}">${inner}<span class="perks-go">${ICON.chevron}</span></a>`
            : `<div class="perks">${inner}</div>`;
    };

    // شارات على الصورة: خصم حقيقي، الأكثر مبيعاً (من الطلبات)، جديد (آخر 60 يوماً)
    V.isNew = (v, p) => Number(new Date(p.created_at)) >= Date.now() - V.NEW_DAYS * 864e5;
    V.pdpBadges = function (v, p) {
        if (p.is_available === false) return "";
        const b = [];
        if (Number(p.old_price) > Number(p.price)) b.push(`<span class="badge sale">${esc(t("خصم {pct}%", { pct: Math.round((1 - p.price / p.old_price) * 100) }))}</span>`);
        if (V.isTopSeller(v, p)) b.push(`<span class="badge hot">${esc(t("الأكثر مبيعاً"))}</span>`);
        else if (V.isNew(v, p)) b.push(`<span class="badge new">${esc(t("جديد"))}</span>`);
        return b.length ? `<div class="stage-badges">${b.join("")}</div>` : "";
    };

    // توفر المخزون من الحقل الفعلي (بدون رقم إن لم يكن المخزون مضبوطاً)
    V.stockLine = function (v, p) {
        if (p.is_available === false) return "";
        const low = V.lowStock(v, p);
        const stock = ATHR.stockOf(p);
        if (low) return `<p class="pdp-stock low"><i aria-hidden="true"></i>${esc(t("باقي {n} فقط، اطلبه قبل نفاده", { n: low }))}</p>`;
        return `<p class="pdp-stock ok"><i aria-hidden="true"></i>${esc(stock !== null && stock <= 10 ? t("متوفر: {n} قطع في المخزون", { n: stock }) : t("متوفر وجاهز للطلب"))}</p>`;
    };

    // وصف منظّم: فقرات + نقاط (سطر يبدأ بـ - أو • أو ✓) + مواصفات (سطر «عنوان: قيمة» قصير)
    V.descHTML = function (text) {
        const lines = String(text || "").split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
        if (!lines.length) return "";
        const out = [];
        let list = [];
        let specs = [];
        const flush = () => {
            if (list.length) out.push(`<ul class="pd-list">${list.map((x) => `<li>${ICON.check}<span>${esc(x)}</span></li>`).join("")}</ul>`);
            if (specs.length) out.push(`<dl class="pd-specs">${specs.map(([k, val]) => `<div><dt>${esc(k)}</dt><dd>${esc(val)}</dd></div>`).join("")}</dl>`);
            list = [];
            specs = [];
        };
        lines.forEach((ln) => {
            const bullet = ln.match(/^[-•✓✔*▪●]\s*(.+)$/);
            const kv = !bullet && ln.length <= 70 ? ln.match(/^([^:：]{2,22})[:：]\s*(.+)$/) : null;
            if (bullet) { if (specs.length) flush(); list.push(bullet[1]); }
            else if (kv) { if (list.length) flush(); specs.push([kv[1].trim(), kv[2].trim()]); }
            else { flush(); out.push(`<p>${esc(ln)}</p>`); }
        });
        flush();
        return `<div class="pdp-desc rich">${out.join("")}</div>`;
    };

    // «الاستبدال والاسترجاع»: من نصوص الثقة التي كتبها المالك فقط (لا نخترع سياسة)
    V.returnsLines = (v) => (ct(v, "sales.trust_custom") || []).filter((x) => x && /استبدال|استرجاع|إرجاع|ارجاع|ترجيع/.test(x)).map((x) => fill(v, x));

    // السعر قبل وبعد الخصم + شارة «خصم %» + «وفّر» + «الأكثر طلباً»
    V.pdpPrice = function (v, p) {
        const sale = Number(p.old_price) > Number(p.price);
        const pct = sale ? Math.round((1 - p.price / p.old_price) * 100) : 0;
        const chips = [];
        if (sale) {
            chips.push(`<span class="pchip off">${esc(t("خصم {pct}%", { pct }))}</span>`);
            chips.push(`<span class="pchip save">${esc(t("وفّر {amount}", { amount: local(v, Math.round((p.old_price - p.price) * 1000) / 1000) }))}</span>`);
        }
        const low = V.lowStock(v, p);
        if (low) chips.push(`<span class="pchip hot">⏳ ${esc(t("باقي {n} فقط", { n: low }))}</span>`);
        if (p.is_available !== false && V.isTopSeller(v, p)) chips.push(`<span class="pchip hot">🔥 ${esc(ATHR.isEn() ? "Best seller" : t("الأكثر مبيعاً"))}</span>`);
        else if (!low && p.is_best_seller && p.is_available !== false) chips.push(`<span class="pchip hot">🔥 ${esc(ATHR.isEn() ? "Best seller" : ct(v, "sales.best_title") || t("الأكثر طلباً"))}</span>`);
        if (p.is_available !== false && V.isNew(v, p)) chips.push(`<span class="pchip new">${esc(t("جديد"))}</span>`);
        const pts = p.is_available === false ? 0 : ATHR.pointsFor(p.price, v.cfg);
        if (pts > 0) chips.push(`<span class="pchip pts">⭐ ${esc(t("تكسب {pts}", { pts: ATHR.pointsText(pts) }))}</span>`);
        return `<div class="pdp-price">
            <div class="pp-row">${sale ? `<s class="pp-was">${local(v, p.old_price)}</s>` : ""}<b class="pp-now">${local(v, p.price)}</b></div>
            ${isBase(v) ? "" : `<small class="base-price">${money(v, p.price)}</small>`}
            ${chips.length ? `<div class="pp-chips">${chips.join("")}</div>` : ""}
        </div>`;
    };

    V.zoomBtn = () => `<button class="stage-zoom" type="button" data-zoom aria-label="${esc(t("تكبير الصورة"))}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M10.5 8v5M8 10.5h5"/></svg></button>`;

    V.galleryStage = function (v, p) {
        const label = V.label(v, p);
        return `<div class="stage">${p.image_url ? `<img src="${esc(V.big(p))}" alt="${esc(label)}" fetchpriority="high" decoding="async" width="800" height="1000">${V.zoomBtn()}` : ""}${V.pdpBadges(v, p)}</div>`;
    };

    V.buyBox = function (v, p) {
        const cfg = v.cfg;
        if (p.is_available === false) {
            if (cfg.sales.restock !== false) {
                return `<div class="buy out" id="buyBox">
                    <div class="out-note">${esc(ct(v, "texts.sold_out"))}. ${esc(t("نخبرك على واتساب أول ما يتوفر."))}</div>
                    <button class="btn btn-primary btn-block" type="button" data-notify="${esc(p.id)}">${ICON.bell}${esc(t("أخبرني عند التوفر"))}</button>
                </div>`;
            }
            return `<div class="out-note" id="buyBox">${esc(ct(v, "texts.sold_out"))}. ${ATHR.isValidWhatsapp(cfg.order.whatsapp) ? esc(t("تواصل معنا لمعرفة موعد توفره.")) : ""}</div>`;
        }
        const wa = ATHR.isValidWhatsapp(cfg.order.whatsapp) && cfg.sales.wa_quick;
        const buyNow = cfg.sales.buy_now;
        return `<div class="buy" id="buyBox">
            <div class="buy-row">
                <div class="stepper lg" role="group" aria-label="${esc(t("الكمية"))}">
                    <button type="button" data-pdp-step="1" aria-label="${esc(t("زيادة"))}">+</button>
                    <output id="pdpQty" aria-live="polite">1</output>
                    <button type="button" data-pdp-step="-1" aria-label="${esc(t("إنقاص"))}">−</button>
                </div>
                <button class="btn btn-primary" type="button" data-pdp-add="${esc(p.id)}">${esc(ct(v, "texts.add_to_cart"))}</button>
            </div>
            ${buyNow || wa ? `<div class="buy-alt${buyNow && wa ? "" : " single"}">
                ${buyNow ? `<button class="btn btn-ghost" type="button" data-buy-now="${esc(p.id)}">${esc(t("اشترِ الآن"))}</button>` : ""}
                ${wa ? `<button class="btn btn-wa" type="button" data-wa-product="${esc(p.id)}">${V.waIcon()}${esc(t("اطلب عبر واتساب"))}</button>` : ""}
            </div>` : ""}
            ${cfg.sales.gift_enabled && cfg.sales.gift_button ? `${V.giftCta(v, { attrs: `data-gift-now="${esc(p.id)}"`, title: ct(v, "gift.cta_title") || t("أرسله هدية") })}
` : ""}
        </div>`;
    };

    V.productReviews = function (v, p) {
        const list = (v.reviewsByProduct.get(p.id) || []).slice()
            .sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
        const stats = V.reviewStats(list);
        const writeHref = ATHR.url.page("review", `p=${encodeURIComponent(p.slug || p.id)}`);
        // بدون تقييمات حقيقية: لا نعرض قسماً فارغاً، فقط رابط صغير لكتابة أول تقييم
        if (!stats) return `<p class="reviews-none"><a href="${writeHref}" rel="nofollow">${esc(t("اشتريته؟ اكتب أول تقييم"))}</a></p>`;
        return `<section class="section reviews-block" id="reviews" aria-labelledby="pr-t">
            <div class="section-head"><h2 id="pr-t">${esc(t("تقييمات العملاء"))}</h2></div>
            ${stats ? `<div class="rate-summary"><b>${stats.avg.toFixed(1)}</b>${V.stars(stats.avg)}<span>${esc(V.reviewCount(stats.count))}</span></div>
                <div class="review-list">${list.slice(0, 6).map((r) => V.reviewCard(v, r)).join("")}</div>`
            : `<p class="muted">${esc(t("لا توجد تقييمات لهذا التصميم بعد. اشتريته؟ شاركنا رأيك."))}</p>`}
            <a class="btn btn-ghost btn-sm" href="${writeHref}" rel="nofollow">${esc(t("اكتب تقييمك"))}</a>
        </section>`;
    };

    // معلومات المنتج: وصف + توصيل + دفع + استبدال في أقسام قابلة للطي، مع سطر توصيل واحد ظاهر دائماً
    V.pdpInfo = function (v, p, desc) {
        const cfg = v.cfg;
        const c = ATHR.country(cfg, v.country);
        const methods = ATHR.deliveriesFor(cfg, c.code);
        const pays = ATHR.paymentsFor(cfg, c.code);
        const multi = ATHR.countries(cfg).filter((x) => x.enabled).length > 1;
        const free = cfg.order.free_enabled && Number(cfg.order.free_min) > 0 && ATHR.freeAppliesTo(cfg, c.code);
        const sum = methods.length
            ? methods.map((d) => `${L(d, "name")} <b>${esc(V.deliveryPriceLabel(v, d))}</b>`).join(" · ")
            : esc(t("غير متاح حاليًا، تواصل معنا عبر واتساب."));
        const rows = methods.map((d) => {
            let price = V.deliveryPriceLabel(v, d);
            if (d.pricing === "per_kg" && p) {
                const s = ATHR.shippingFor(d, [{ product: p, qty: 1 }], cfg);
                price = t("{price} لكل كيلو (هذا المنتج {cost})", { price: money(v, d.price), cost: money(v, s.cost) });
            }
            return `<span>${esc(L(d, "name"))}: <b>${esc(price)}</b>${d.eta ? ` <small class="muted">· ${esc(t("المدة المتوقعة: {eta}", { eta: d.eta }))}</small>` : ""}</span>`;
        });
        const ret = V.returnsLines(v);
        const sec = (title, body, open) => `<details class="acc"${open ? " open" : ""}><summary>${esc(title)}${ICON.chevron}</summary><div class="acc-body">${body}</div></details>`;
        const out = [];
        if (desc) out.push(sec(t("وصف المنتج"), V.descHTML(desc), true));
        out.push(sec(t("التوصيل إلى {flag} {country}", { flag: c.flag, country: V.countryName(c) }),
            `${rows.join("")}${free ? `<span class="ok">${esc(V.freeShort(v))}</span>` : ""}${multi ? `<button class="link-btn" type="button" data-open-currency>${esc(t("لست في {country}؟ غيّر الدولة", { country: V.countryName(c) }))}</button>` : ""}`));
        if (pays.length) out.push(sec(t("الدفع"), `<span>${esc(pays.map((x) => V.payLabel(v, x)).join(sep()))}</span>`));
        if (ret.length) out.push(sec(t("الاستبدال والاسترجاع"), ret.map((x) => `<span>${esc(x)}</span>`).join("")));
        return `<p class="ship-sum">${ICON.truck}<span>${sum}${free ? ` · <em>${esc(V.freeShort(v))}</em>` : ""}</span></p><div class="accs">${out.join("")}</div>`;
    };

    V.product = function (v, p) {
        const cfg = v.cfg;
        const cat = V.catOf(v, p);
        const stats = V.reviewStats(v.reviewsByProduct.get(p.id));
        const desc = V.description(v, p);
        const related = cfg.sales.related_show ? V.relatedFor(v, [p.id], Number(cfg.sales.related_count) || 4) : [];
        const crumbs = [{ name: t("الرئيسية"), href: ATHR.url.home() }];
        if (cat && !V.isHiddenCat(cat)) crumbs.push({ name: V.cname(cat), href: ATHR.url.category(cat) });
        crumbs.push({ name: V.pname(p) });
        return `${V.crumbs(crumbs)}
            <div class="wrap">
                <div class="pdp">
                    <div class="gallery" id="gallery">${V.galleryStage(v, p)}</div>
                    <div class="pdp-info">
                        <div class="pdp-title"><h1>${esc(V.pname(p))}</h1>${V.favBtn(v, p)}</div>
                        ${stats ? `<a class="pdp-rate" href="#reviews">${V.stars(stats.avg)}<span>${stats.avg.toFixed(1)} · ${esc(V.reviewCount(stats.count))}</span></a>` : ""}
                        ${V.pdpPrice(v, p)}
                        ${V.pdpProof(v, p)}
                        ${v.groups.get(p.id) ? V.variantPicker(v, p) : (V.colorOf(v, p) ? `<div class="pdp-color">${esc(t("اللون:"))} ${V.colorTag(v, p)}</div>` : "")}
                        ${V.stockLine(v, p)}
                        ${V.buyBox(v, p)}
                        ${p.is_available === false ? "" : V.volumeTeaser(v)}
                        ${V.bundleOffers(v, p)}
                        ${V.pdpInfo(v, p, desc)}
                        ${p.video_url && ATHR.isUrl(p.video_url) ? `<div class="pdp-details">
                            <a class="btn btn-ghost btn-sm" href="${esc(p.video_url)}" target="_blank" rel="noopener">▶ ${esc(t("شاهد فيديو المنتج"))}</a>
                        </div>` : ""}
                        <div class="share-row">
                            <button class="link-btn" type="button" data-share-product="${esc(p.id)}">${ICON.share} ${esc(t("شارك المنتج مع صديق"))}</button>
                        </div>
                    </div>
                </div>
                ${V.productReviews(v, p)}
            </div>
            ${related.length ? V.rail(v, { id: "related", title: ct(v, "sales.related_title"), items: related }) : ""}`;
    };

    // =====================================================
    // SHIPPING / POLICY PAGE
    // =====================================================

    // سياسة الخصوصية: تصف ما يحدث فعلاً في المتجر (مطلوبة أيضاً لتشغيل وكيل واتساب في Meta)
    // سياسة الاستبدال والاسترجاع: من كلام صاحب المتجر فقط (لا نخترع شروطاً ولا مدداً ولا رسوماً)
    V.returns = function (v) {
        const cfg = v.cfg;
        const wa = ATHR.isValidWhatsapp(cfg.order.whatsapp);
        const title = ct(v, "contact.returns_title") || t("الاستبدال والاسترجاع");
        const notes = String(ct(v, "contact.returns_notes") || "").split("\n").map((x) => x.trim()).filter(Boolean);
        const lines = V.returnsLines(v);
        const all = [...lines, ...notes];
        return `${V.crumbs([{ name: t("الرئيسية"), href: ATHR.url.home() }, { name: title }])}
            <article class="wrap page policy">
                <h1>${esc(title)}</h1>
                ${all.length ? all.map((x) => `<p>${esc(fill(v, x))}</p>`).join("") : `<p class="muted">${esc(t("لأي طلب استبدال أو استرجاع تواصل معنا وسنراجع طلبك معك."))}</p>`}
                <h2>${esc(t("كيف أقدّم طلباً؟"))}</h2>
                <ol>
                    <li>${esc(t("جهّز رقم طلبك ورقم الجوال المسجّل به."))}</li>
                    <li>${esc(t("افتح صفحة الدعم واختر «استبدال» أو «استرجاع» أو «مشكلة في الطلب»، واكتب التفاصيل."))}</li>
                    <li>${esc(t("تصلك رقم متابعة تقدر تشوف بها حالة طلبك في أي وقت."))}</li>
                </ol>
                <p><a class="btn btn-primary" href="${ATHR.url.page("support", "t=return")}">${esc(t("تقديم طلب استبدال أو استرجاع"))}</a></p>
                ${wa ? `<p><a href="${esc(ATHR.waLink(cfg.order.whatsapp))}" target="_blank" rel="noopener">${esc(t("أو تواصل معنا عبر واتساب"))}</a></p>` : ""}
            </article>`;
    };

    V.privacy = function (v) {
        const cfg = v.cfg;
        const name = ATHR.storeName(cfg);
        const wa = ATHR.isValidWhatsapp(cfg.order.whatsapp);
        const waLink = wa ? `<a href="${esc(ATHR.waLink(cfg.order.whatsapp))}" target="_blank" rel="noopener">${esc(t("واتساب المتجر"))}</a>` : esc(t("واتساب المتجر"));
        const P = (s) => `<p>${esc(t(s, { name }))}</p>`;
        const LI = (arr) => `<ul>${arr.map((s) => `<li>${esc(t(s, { name }))}</li>`).join("")}</ul>`;
        return `${V.crumbs([{ name: t("الرئيسية"), href: ATHR.url.home() }, { name: t("سياسة الخصوصية") }])}
            <article class="wrap page policy">
                <h1>${esc(t("سياسة الخصوصية"))}</h1>
                ${P("نحترم خصوصيتك. هذه الصفحة توضّح البيانات اللي نحتاجها في متجر «{name}» وكيف نستخدمها.")}
                <h2>${esc(t("البيانات اللي نحتاجها"))}</h2>
                ${LI([
                    "عند الطلب: رقم هاتفك، والولاية (أو المدينة والعنوان خارج عُمان)، والمنتجات، وطريقة التوصيل والدفع، وملاحظتك إن وجدت. ما نطلب إنشاء حساب.",
                    "عند إرسال هدية: رقم المُهدى إليه ورسالة الإهداء اللي تكتبها.",
                    "عند مراسلتنا على واتساب: نحفظ المحادثة حتى نخدمك ونتابع طلبك."
                ])}
                <h2>${esc(t("المساعد الآلي في واتساب"))}</h2>
                ${P("قد يرد عليك في واتساب مساعد آلي يكتب الرد من معلومات المتجر باستخدام خدمة ذكاء اصطناعي (Google Gemini). نرسل لهذه الخدمة نص المحادثة واسمك الأول فقط، ولا نرسل رقم هاتفك. وتقدر تطلب التحدث مع صاحب المتجر في أي وقت.")}
                <h2>${esc(t("كيف نستخدم بياناتك"))}</h2>
                ${LI([
                    "لتجهيز طلبك وتوصيله والتواصل معك بخصوصه.",
                    "لخدمة العملاء والرد على أسئلتك.",
                    "نرسل لك العروض فقط إذا وافقت، وتقدر توقفها متى ما تبي برسالة."
                ])}
                <h2>${esc(t("مع من نشاركها"))}</h2>
                ${P("ما نبيع بياناتك لأي أحد. نشارك فقط ما يلزم مع شركة التوصيل لتوصيل طلبك، ومع الخدمات التقنية اللي يشتغل عليها المتجر (الاستضافة وقاعدة البيانات وواتساب). وقد نستخدم إحصاءات زيارات مجمّعة وأدوات قياس الإعلانات لتحسين المتجر.")}
                <h2>${esc(t("حذف بياناتك"))}</h2>
                <p>${esc(t("تقدر تطلب حذف بياناتك ومحادثاتك في أي وقت برسالة على"))} ${waLink}.</p>
                <p class="muted">${esc(t("آخر تحديث: أكتوبر 2026"))}</p>
            </article>`;
    };

    V.shipping = function (v) {
        const cfg = v.cfg;
        const enabledCount = ATHR.countries(cfg).filter((c) => c.enabled).length;
        const delivery = (cfg.order.delivery || []).filter((d) => d.enabled);
        const notes = String(ct(v, "contact.policy_notes") || "").split("\n").map((s) => s.trim()).filter(Boolean);
        const free = V.freeLine(v);
        const wa = ATHR.isValidWhatsapp(cfg.order.whatsapp);
        const custom = (ct(v, "sales.trust_custom") || []).filter(Boolean);
        const title = ct(v, "contact.policy_title");
        return `${V.crumbs([{ name: t("الرئيسية"), href: ATHR.url.home() }, { name: title }])}
            <article class="wrap page policy">
                <h1>${esc(title)}</h1>
                <h2>${esc(t("طرق التوصيل وأسعارها"))}</h2>
                ${delivery.map((d) => {
                    const list = V.flagsFor(v, d);
                    const note = L(d, "note");
                    return `<p><b>${esc(L(d, "name"))}</b>: ${esc(V.deliveryPriceLabel(v, d))}${d.eta ? `<br><span class="muted">${esc(t("المدة المتوقعة: {eta}", { eta: d.eta }))}</span>` : ""}${list.length && list.length < enabledCount ? `<br><span class="muted">${esc(t("إلى: {countries}", { countries: V.countriesText(list) }))}</span>` : ""}${note ? `<br><span class="muted">${esc(note)}</span>` : ""}</p>`;
                }).join("")}
                ${free ? `<p>${esc(free)}</p>` : ""}
                <p class="muted">${esc(t("نوصّل لكل ولايات سلطنة عُمان."))}</p>
                ${(() => { const off = ATHR.countries(cfg).filter((c) => c.enabled && !ATHR.deliveriesFor(cfg, c.code).length); return off.length ? `<p class="muted">${esc(t("غير متاح حاليًا التوصيل إلى: {countries}", { countries: V.countriesText(off) }))}</p>` : ""; })()}
                <h2>${esc(t("طرق الدفع"))}</h2>
                ${V.paymentGroups(v).map((g) => `<p>${g.countries.length < enabledCount ? `<b>${esc(V.countriesText(g.countries))}:</b> ` : ""}${esc(g.names)}</p>`).join("")}
                ${(cfg.order.payments || []).filter((p) => p.enabled && L(p, "note")).map((p) => `<p class="muted">${esc(L(p, "name"))}: ${esc(fill(v, L(p, "note")))}</p>`).join("")}
                ${custom.length ? `<h2>${esc(t("ضماننا لك"))}</h2>${custom.map((x) => `<p>${esc(fill(v, x))}</p>`).join("")}` : ""}
                <h2>${esc(t("كيف أطلب؟"))}</h2>
                <ol>
                    <li>${esc(t("اختر تصميمك وأضفه للسلة."))}</li>
                    <li>${esc(t("اكتب رقمك وولايتك (والعنوان خارج عُمان)، واختر طريقة التوصيل والدفع، بدون تسجيل حساب."))}</li>
                    <li>${esc(t("أرسل الطلب عبر واتساب بضغطة، ونؤكده ونجهّزه لك."))}</li>
                </ol>
                <h2>${esc(t("العملات"))}</h2>
                <p class="muted">${esc(t("نعرض الأسعار بعملة دولتك تقريبيًا، ويُحسب الطلب بالريال العماني."))}</p>
                ${notes.length ? `<h2>${esc(t("ملاحظات"))}</h2>${notes.map((n) => `<p>${esc(fill(v, n))}</p>`).join("")}` : ""}
                ${wa ? `<p><a class="btn btn-wa" href="${esc(ATHR.waLink(cfg.order.whatsapp, fill(v, ct(v, "contact.wa_float_msg"))))}" target="_blank" rel="noopener">${V.waIcon()}${esc(t("اسألنا عبر واتساب"))}</a></p>` : ""}
            </article>`;
    };

    // =====================================================
    // FOOTER
    // =====================================================

    // تذييل مختصر: نبذة، ثلاث مزايا، أقسام وتوصيل قابلة للفتح، وأيقونات التواصل
    V.footerDelivery = function (v) {
        const cfg = v.cfg;
        const own = String(ct(v, "texts.footer_delivery_text") || "").trim();
        if (own) return own.split("\n").filter(Boolean).map((line) => fill(v, line));
        const lines = (cfg.order.delivery || []).filter((d) => d.enabled)
            .map((d) => `${L(d, "name")} · ${V.deliveryPriceLabel(v, d)}`);
        const free = V.freeLine(v);
        if (free) lines.push(free);
        V.paymentGroups(v).forEach((g, i, all) => {
            lines.push(all.length === 1
                ? t("الدفع: {names}", { names: g.names })
                : t("الدفع في {countries}: {names}", { countries: g.countries.map((c) => L(c, "name")).join(sep()), names: g.names }));
        });
        return lines;
    };

    V.footer = function (v) {
        const cfg = v.cfg;
        const wa = ATHR.isValidWhatsapp(cfg.order.whatsapp);
        const cats = V.navCats(v);
        const about = ct(v, "texts.about");
        const enabled = ATHR.countries(cfg).filter((c) => c.enabled);
        const gulf = enabled.some((c) => c.code !== ATHR.BASE_COUNTRY);
        const free = cfg.order.free_enabled && Number(cfg.order.free_min) > 0;
        const cod = (cfg.order.payments || []).some((p) => p.enabled && p.type === "cod");
        const points = [
            [V.icon.truck, gulf ? t("توصيل لكل دول الخليج") : t("توصيل لكل ولايات عُمان")],
            free ? [V.icon.tag, V.freeShort(v, { inOman: gulf && enabled.filter((c) => ATHR.freeAppliesTo(cfg, c.code)).every((c) => c.code === ATHR.BASE_COUNTRY) })] : null,
            [V.icon.card, cod ? V.codText(v) : t("تحويل بنكي آمن")]
        ].filter(Boolean);
        const socials = (cfg.texts.socials || []).filter((x) => ATHR.isUrl(x.url));
        const ig = socials.find((x) => /instagram\.com/i.test(x.url));
        const tt = socials.find((x) => /tiktok\.com/i.test(x.url));
        const follow = [
            ig ? `<a href="${esc(ig.url)}" target="_blank" rel="noopener" aria-label="${esc(t("إنستغرام"))}">${V.icon.instagram}</a>` : "",
            tt ? `<a href="${esc(tt.url)}" target="_blank" rel="noopener" aria-label="${esc(t("تيك توك"))}">${V.icon.tiktok}</a>` : "",
            wa ? `<a class="wa" href="${esc(ATHR.waLink(cfg.order.whatsapp))}" target="_blank" rel="noopener" aria-label="${esc(t("واتساب"))}">${V.waIcon()}</a>` : ""
        ].join("");
        const others = V.socials({ ...v, cfg: { ...cfg, texts: { ...cfg.texts, socials: socials.filter((x) => x !== ig && x !== tt) } } }, "fsoc");
        const bottom = [
            `© ${new Date().getFullYear()} ${esc(ATHR.storeName(cfg))}`,
            cfg.contact.policy_show ? `<a href="${ATHR.url.page("shipping")}">${esc(ct(v, "contact.policy_title"))}</a>` : "",
            cfg.contact.returns_show !== false ? `<a href="${ATHR.url.page("returns")}">${esc(ct(v, "contact.returns_title") || t("الاستبدال والاسترجاع"))}</a>` : "",
            `<a href="${ATHR.url.page("track")}" rel="nofollow">${esc(t("تتبع طلبي"))}</a>`,
            cfg.contact.support_show !== false ? `<a href="${ATHR.url.page("support")}" rel="nofollow">${esc(t("الدعم والمساعدة"))}</a>` : "",
            cfg.contact.reviews_share_btn ? `<a href="${ATHR.url.page("review")}" rel="nofollow">${esc(ct(v, "contact.reviews_share_text"))}</a>` : "",
            `<a href="${ATHR.url.page("privacy")}">${esc(t("سياسة الخصوصية"))}</a>`
        ].filter(Boolean);
        return `<div class="wrap foot">
            <div class="foot-head">
                <div class="footer-brand${ATHR.logos(cfg).footer ? " stacked" : ""}"><img src="${esc(V.asset(ATHR.logos(cfg).footer || ATHR.logos(cfg).header))}" alt="${esc(ATHR.storeName(cfg))}" width="40" height="40"></div>
                ${about ? `<p class="foot-about">${esc(fill(v, about))}</p>` : ""}
            </div>
            <ul class="foot-points">${points.map(([ic, text]) => `<li>${ic}<span>${esc(text)}</span></li>`).join("")}</ul>
            ${cats.length ? `<details class="foot-acc">
                <summary>${esc(t("الأقسام"))}${V.icon.chevron}</summary>
                <ul class="footer-cats">${cats.map((c) => `<li><a href="${ATHR.url.category(c)}">${esc(V.cname(c))}</a></li>`).join("")}</ul>
            </details>` : ""}
            <details class="foot-acc">
                <summary>${esc(ct(v, "texts.footer_delivery_title"))}${V.icon.chevron}</summary>
                <ul class="foot-lines">${V.footerDelivery(v).map((line) => `<li>${esc(line)}</li>`).join("")}</ul>
                ${cfg.contact.policy_show ? `<a class="foot-more" href="${ATHR.url.page("shipping")}">${esc(t("التفاصيل كاملة"))}</a>` : ""}
            </details>
            ${follow || others ? `<div class="foot-follow"><span>${esc(ct(v, "texts.footer_contact_title"))}</span><div class="foot-icons">${follow}</div>${others ? `<div class="footer-social">${others}</div>` : ""}</div>` : ""}
            <div class="footer-bottom">${bottom.join(" · ")}</div>
        </div>`;
    };

    // مسار صورة داخل المتجر (images/...) أو رابط كامل
    V.adPoster = (src) => {
        const m = /^(https?:\/\/[^?#]*\/images\/banners\/[a-z0-9-]+)\.webp(?:[?#].*)?$/i.exec(String(src || ""));
        return m ? `${m[1]}-p.jpg` : "";
    };
    V.asset = (src) => (!src || /^https?:|^data:|^\//i.test(src) ? src : ATHR.base() + src);

    V.brand = function (v) {
        const cfg = v.cfg;
        const L = ATHR.logos(cfg);
        const logo = L.header;
        if (L.wide) {
            return `<span class="brand-logo wide" id="brandLogo"><img src="${esc(V.asset(logo))}" alt="" height="30"></span>
            <span class="brand-name" id="brandName" hidden>${esc(ATHR.storeName(cfg))}</span>`;
        }
        const photo = !/logo\.png$|\.svg$/.test(logo);
        return `<span class="brand-logo shape-${esc(cfg.logo_shape || "rounded")}${photo ? " has-photo" : ""}" id="brandLogo"><img src="${esc(V.asset(logo))}" alt="" width="44" height="44"></span>
            <span class="brand-name" id="brandName"${cfg.show_name ? "" : " hidden"}>${esc(ATHR.storeName(cfg))}</span>`;
    };

    // =====================================================
    // TITLES
    // =====================================================

    // صفحة المفضلة
    V.favPage = function (v, ids) {
        const list = ids.map((id) => v.byId.get(id)).filter(Boolean);
        const avail = list.filter((p) => p.is_available !== false);
        return `<section class="catalog section fav-page" id="catalog">
            <div class="wrap">
                <div class="section-head">
                    <h1>${ICON.heart} ${esc(t("المفضلة"))} <small class="muted">(${list.length})</small></h1>
                    ${avail.length > 1 ? `<button class="btn btn-primary btn-sm" type="button" data-fav-all>${esc(t("أضف الكل للسلة"))}</button>` : ""}
                </div>
                ${list.length
                    ? `<p class="cat-desc">${esc(t("التصاميم التي أعجبتك محفوظة هنا على جهازك. ارجع لها متى ما تحب."))}</p><div id="gridBox">${V.grid(v, list)}</div>`
                    : `<div class="empty"><span class="fav-empty" aria-hidden="true">${ICON.heart}</span><p>${esc(t("لا توجد منتجات في المفضلة بعد. اضغط ♡ على أي تصميم يعجبك لتحفظه هنا."))}</p><a class="btn btn-primary" href="${ATHR.url.home()}">${esc(t("تصفّح المنتجات"))}</a></div>`}
            </div>
        </section>`;
    };

    V.titles = function (v, route) {
        const cfg = v.cfg;
        const name = ATHR.storeName(cfg) || t("المتجر");
        switch (route.name) {
            case "product": {
                const p = route.product;
                const c = p ? V.colorOf(v, p) : null;
                if (!p) return name;
                const base = `${V.pname(p)}${c ? ` ${L(c, "name")}` : ""}`;
                const cat = p.category_id && v.catById ? v.catById.get(p.category_id) : null;
                const cn = cat ? V.cname(cat) : "";
                const full = `${base} | ${cn} | ${name}`;
                return cn && !base.includes(cn) && full.length <= 62 ? full : `${base} | ${name}`;
            }
            case "category": return route.cat ? `${V.cname(route.cat)} | ${name}` : name;
            case "shipping": return `${ct(v, "contact.policy_title")} | ${name}`;
            case "privacy": return `${t("سياسة الخصوصية")} | ${name}`;
            case "returns": return `${ct(v, "contact.returns_title") || t("الاستبدال والاسترجاع")} | ${name}`;
            case "track": return `${t("تتبع طلبي")} | ${name}`;
            case "support": return `${t("الدعم والمساعدة")} | ${name}`;
            case "cart": return `${t("السلة")} | ${name}`;
            case "checkout": return `${t("إتمام الطلب")} | ${name}`;
            case "done": return `${t("تم استلام طلبك")} | ${name}`;
            case "review": return `${t("قيّم تجربتك")} | ${name}`;
            case "search": return `${t("بحث")} | ${name}`;
            case "fav": return `${t("المفضلة")} | ${name}`;
            case "points": return `${t("نقاطي")} | ${name}`;
            case "gift": return `${t("🎁 وصلتك هدية")} | ${name}`;
            default: {
                const seo = ct(v, "seo.home_title");
                return seo || `${name} | ${fill(v, ct(v, "texts.hero_title"))}`;
            }
        }
    };
})(typeof window !== "undefined" ? window : globalThis);
