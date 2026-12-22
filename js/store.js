/* =====================================================
   ROA STORE — واجهة المتجر للزبون
   صفحات حقيقية لكل منتج وقسم (تُبنى مسبقًا لجوجل)، ثم يكمل
   المتجر في المتصفح بدون إعادة تحميل.
===================================================== */

(function () {
    "use strict";

    const V = ATHR.views;
    const esc = ATHR.escape;
    const t = ATHR.t;
    const L = ATHR.L;
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
    const BASE = ATHR.base();

    const API = {
        url: window.ATHR_SUPABASE_URL,
        key: window.ATHR_SUPABASE_PUBLISHABLE_KEY
    };

    const KEYS = {
        cache: "athr_cache_v4",
        cart: "athr_cart_v2",
        customer: "athr_customer",
        lastOrder: "athr_last_order",
        lastSeen: "athr_last_seen",
        cartBarClosed: "athr_cart_bar_closed",
        country: "athr_country",
        channel: "athr_ch",
        channelLast: "athr_ch_last",
        sort: "athr_sort",
        lang: "athr_lang",
        mode: "athr_mode",
        giftIntent: "athr_gift_intent",
        offer: "athr_offer",
        favs: "athr_favs",
        restock: "athr_restock",
        coupon: "athr_coupon",
        points: "athr_points"
    };

    // أسماء ولايات عُمان (اقتراحات فقط، ويمكن للعميل كتابة غيرها)
    const WILAYAS = {
        "مسقط": ["مسقط", "مطرح", "بوشر", "السيب", "العامرات", "قريات"],
        "ظفار": ["صلالة", "طاقة", "مرباط", "رخيوت", "ثمريت", "ضلكوت", "المزيونة", "مقشن", "شليم وجزر الحلانيات", "سدح"],
        "مسندم": ["خصب", "دبا", "بخا", "مدحاء"],
        "البريمي": ["البريمي", "محضة", "السنينة"],
        "الداخلية": ["نزوى", "بهلاء", "منح", "الحمراء", "أدم", "إزكي", "سمائل", "بدبد", "الجبل الأخضر"],
        "شمال الباطنة": ["صحار", "شناص", "لوى", "صحم", "الخابورة", "السويق"],
        "جنوب الباطنة": ["الرستاق", "العوابي", "نخل", "وادي المعاول", "بركاء", "المصنعة"],
        "جنوب الشرقية": ["صور", "الكامل والوافي", "جعلان بني بو حسن", "جعلان بني بو علي", "مصيرة"],
        "شمال الشرقية": ["إبراء", "المضيبي", "بدية", "القابل", "وادي بني خالد", "دماء والطائيين", "سناو"],
        "الظاهرة": ["عبري", "ينقل", "ضنك"],
        "الوسطى": ["هيماء", "محوت", "الدقم", "الجازر"]
    };
    ATHR.WILAYAS = WILAYAS;

    const S = {
        config: ATHR.fullConfig({}),
        categories: [],
        products: [],
        reviews: [],
        proof: null,
        top: [],
        pairs: [],
        loaded: false,
        preview: false,
        isAdmin: false,
        sort: "default",
        media: new Map(),
        returningGap: 0,
        country: "OM",
        route: { name: "home" },
        ctx: null,
        lastAdded: [],
        homeCat: "",
        shown: {},
        coupon: null
    };

    let readyResolve;
    const ready = new Promise((resolve) => { readyResolve = resolve; });

    // ---------- safe storage ----------
    const storage = {
        get(key, fallback = null) {
            try {
                const raw = localStorage.getItem(key);
                return raw === null ? fallback : JSON.parse(raw);
            } catch {
                return fallback;
            }
        },
        set(key, value) {
            try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ }
        },
        del(key) {
            try { localStorage.removeItem(key); } catch { /* ignore */ }
        }
    };

    const session = {
        get(key) { try { return sessionStorage.getItem(key); } catch { return null; } },
        set(key, value) { try { sessionStorage.setItem(key, value); } catch { /* ignore */ } },
        del(key) { try { sessionStorage.removeItem(key); } catch { /* ignore */ } }
    };

    const C = () => S.config;
    const money = (value) => ATHR.money(value, C());
    const CC = () => ATHR.country(C(), S.country);
    const isBase = () => S.country === ATHR.BASE_COUNTRY;
    const local = (value) => ATHR.moneyIn(value, C(), S.country);
    const approx = (value) => (isBase() ? "" : ` (≈ ${local(value)})`);
    const fill = (text, extra) => ATHR.fill(text, C(), extra);
    const ct = (path) => ATHR.ct(C(), path);
    // اسم الخصم المحفوظ بالعربي ← بلغة الزائر
    const discountText = (label) => {
        const m = String(label || "").match(/^خصم الكمية\s+([\d.]+)%/);
        if (m) return t("خصم الكمية {pct}%", { pct: m[1] });
        if (label === "خصم الباقة") return t("خصم الباقة");
        return label ? label : t("الخصم");
    };
    const v = () => {
        if (!S.ctx) {
            S.ctx = V.ctx({
                cfg: S.config,
                products: S.products,
                categories: S.categories,
                reviews: S.reviews,
                proof: S.proof,
                top: S.top,
                pairs: S.pairs,
                country: S.country,
                cartQty,
                isFav: (id) => favSet().has(id)
            });
        }
        return S.ctx;
    };

    // ---------- toast ----------
    let toastTimer;
    function toast(message, link = null) {
        const el = $("#toast");
        if (link) el.innerHTML = `<span>${esc(message)}</span> <a href="${esc(link.href)}">${esc(link.text)}</a>`;
        else el.textContent = message;
        el.classList.toggle("has-link", Boolean(link));
        el.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove("show"), link ? 3600 : 2400);
    }

    async function copyText(text, label = t("تم النسخ")) {
        try {
            await navigator.clipboard.writeText(text);
        } catch {
            const area = document.createElement("textarea");
            area.value = text;
            area.setAttribute("readonly", "");
            area.style.position = "fixed";
            area.style.opacity = "0";
            document.body.appendChild(area);
            area.select();
            try { document.execCommand("copy"); } catch { /* ignore */ }
            area.remove();
        }
        toast(label);
    }

    // =====================================================
    // API (بدون مكتبة، أخف وأسرع على الجوال)
    // =====================================================

    async function rest(path, { method = "GET", body, prefer, timeout = 12000 } = {}) {
        const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), timeout) : null;
        try {
            const headers = { apikey: API.key, Accept: "application/json" };
            if (body !== undefined) headers["Content-Type"] = "application/json";
            if (prefer) headers.Prefer = prefer;
            const res = await fetch(`${API.url}/rest/v1/${path}`, {
                method,
                headers,
                body: body !== undefined ? JSON.stringify(body) : undefined,
                signal: ctrl ? ctrl.signal : undefined
            });
            const text = await res.text();
            let data = null;
            try { data = text ? JSON.parse(text) : null; } catch { data = null; }
            if (!res.ok) {
                const error = new Error((data && data.message) || `HTTP ${res.status}`);
                error.code = data && data.code;
                error.status = res.status;
                throw error;
            }
            return data;
        } finally {
            if (timer) clearTimeout(timer);
        }
    }

    function sendBeacon(k) {
        try {
            fetch(`${API.url}/rest/v1/rpc/track`, {
                method: "POST",
                headers: { apikey: API.key, "Content-Type": "application/json" },
                body: JSON.stringify({ k }),
                keepalive: true
            }).catch(() => {});
        } catch { /* ignore */ }
    }

    // مشاهدة/إضافة لكل منتج (عدّاد يومي بدون أي بيانات شخصية)، مرة لكل منتج في الجلسة، ولا يعمل على جهاز المالك أو معاينة المتجر
    function productHit(kind, id) {
        try {
            if (!id || trackingOff()) return;
            const key = `athr_ph_${kind}_${id}`;
            if (session.get(key)) return;
            session.set(key, "1");
            fetch(`${API.url}/rest/v1/rpc/product_hit`, { method: "POST", headers: { apikey: API.key, "Content-Type": "application/json" }, body: JSON.stringify({ p: id, k: kind }), keepalive: true }).catch(() => {});
        } catch { /* ignore */ }
    }

    // =====================================================
    // CART
    // =====================================================

    function getCart() {
        const cart = storage.get(KEYS.cart, null);
        if (!cart || !Array.isArray(cart.items)) return { items: [], updated: 0 };
        return cart;
    }

    function cartItems() {
        const ids = new Set(S.products.map((p) => p.id));
        return getCart().items.filter((item) => !S.loaded || ids.has(item.id));
    }

    function saveCart(items) {
        storage.set(KEYS.cart, { items, updated: Date.now() });
        updateCartUI();
        captureCart();
    }

    // تسجيل السلة غير المكتملة: المنتجات والقيمة وآخر نشاط. الرقم لا يُسجَّل إلا إذا وافق الزبون على العروض
    const SID_KEY = "athr_cart_sid";
    const CMP_KEY = "athr_cmp";
    const UTM_KEY = "athr_utm";
    const PXSENT_KEY = "athr_px_sent";
    const CONSENT_KEY = "athr_consent";
    let capTimer = 0;
    let capCtx = null;
    function cartSid() {
        let sid = storage.get(SID_KEY, "");
        if (!sid || typeof sid !== "string" || sid.length < 8) {
            sid = `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
            storage.set(SID_KEY, sid);
        }
        return sid;
    }
    function captureCart(ctx) {
        if (ctx !== undefined) capCtx = ctx;
        if (trackingOff()) return;
        clearTimeout(capTimer);
        capTimer = setTimeout(() => {
            const items = getCart().items.map((i) => ({ id: i.id, qty: i.qty }));
            if (!items.length && !storage.get(SID_KEY, "")) return;
            const consent = Boolean(capCtx && capCtx.consent && capCtx.phone);
            rest("rpc/cart_capture", { method: "POST", timeout: 8000, body: { p_sid: cartSid(), p_items: items, p_phone: consent ? capCtx.phone : null, p_name: null, p_country: (capCtx && capCtx.country) || S.country || "OM", p_consent: consent } }).catch(() => {});
        }, 2500);
    }
    function campaignCode() {
        const c = storage.get(CMP_KEY, null);
        return c && c.c && Date.now() - c.t < 7 * 864e5 ? String(c.c) : null;
    }

    // روابط الحملات الإعلانية (UTM): نحفظ آخر مصدر لمدة 7 أيام ونرسله مع الطلب
    const utmClean = (v) => String(v || "").toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9_.-]/g, "").slice(0, 60);
    (function bootUtm() {
        try {
            const q = new URLSearchParams(location.search);
            const s0 = utmClean(q.get("utm_source")), c0 = utmClean(q.get("utm_campaign"));
            if (!s0 && !c0) return;
            storage.set(UTM_KEY, { s: s0, m: utmClean(q.get("utm_medium")), c: c0, x: utmClean(q.get("utm_content")), t: Date.now() });
        } catch { /* اختياري */ }
    })();
    function getUtm() {
        const u = storage.get(UTM_KEY, null);
        return u && Date.now() - u.t < 7 * 864e5 ? u : null;
    }
    function utmFields() {
        const u = getUtm();
        return u ? { utm_source: u.s || null, utm_medium: u.m || null, utm_campaign: u.c || null, utm_content: u.x || null } : {};
    }
    // أحداث قمع الحملة (زيارة، مشاهدة منتج، إضافة للسلة، بدء الطلب): مرة لكل جلسة، وفقط للحملات المسجلة في اللوحة
    function adEvent(event, productId = "") {
        const u = getUtm();
        if (!u || !u.c || trackingOff()) return;
        const key = `athr_ad_${event}_${productId}`;
        if (session.get(key)) return;
        session.set(key, "1");
        try {
            fetch(`${API.url}/rest/v1/rpc/ad_event`, {
                method: "POST",
                headers: { apikey: API.key, "Content-Type": "application/json" },
                body: JSON.stringify({ p_campaign: u.c, p_event: event, p_product: productId || "" }),
                keepalive: true
            }).catch(() => {});
        } catch { /* ignore */ }
    }
    function adRoute(route) {
        adEvent("visit");
        if (route.name === "product") { const p = findProduct(route.slug); if (p) adEvent("view", p.id); }
        else if (route.name === "checkout" && computeCart().count) adEvent("checkout");
    }

    function cartQty(id) {
        const item = getCart().items.find((i) => i.id === id);
        return item ? item.qty : 0;
    }

    function maxQty() {
        return Math.max(1, Math.min(99, Number(C().order.max_qty) || 10));
    }

    // أقصى كمية لهذا المنتج: حد الطلب أو المتوفر في المخزون
    function maxFor(id) {
        const stock = ATHR.stockOf(productById(id));
        return stock === null ? maxQty() : Math.min(maxQty(), stock);
    }
    function limitText(id) {
        const stock = ATHR.stockOf(productById(id));
        return stock !== null && stock < maxQty() ? t("المتوفر من هذا المنتج {n} فقط", { n: stock }) : t("أقصى كمية من المنتج الواحد {n}", { n: maxQty() });
    }

    function setQty(id, qty, { silent = false } = {}) {
        const product = productById(id);
        const items = getCart().items.filter((i) => i.id !== id || qty > 0);
        const limit = maxFor(id);
        const clamped = Math.min(qty, limit);
        const existing = items.find((i) => i.id === id);
        if (clamped > 0) {
            if (product && product.is_available === false) {
                toast(C().texts.sold_out);
                return false;
            }
            if (existing) existing.qty = clamped;
            else items.push({ id, qty: clamped });
        }
        saveCart(items);
        if (!silent && qty > limit) toast(limitText(id));
        return true;
    }

    function addToCart(id, qty = 1) {
        const product = productById(id);
        if (!product) return false;
        if (product.is_available === false) {
            toast(C().texts.sold_out);
            return false;
        }
        const current = cartQty(id);
        if (current >= maxFor(id)) {
            toast(limitText(id));
            return false;
        }
        setQty(id, current + qty, { silent: true });
        track("add");
        productHit("add", id);
        pixelAdd(id, qty);
        const count = $("#cartCount");
        count.classList.remove("bump");
        void count.offsetWidth;
        count.classList.add("bump");
        setTimeout(() => renderCartFloat({ bump: true }), 0);
        return true;
    }

    function computeCart() {
        return ATHR.computeCart(cartItems(), S.products, C(), S.country);
    }

    function updateCartUI() {
        const totals = computeCart();
        const count = $("#cartCount");
        count.textContent = totals.count;
        count.hidden = totals.count === 0;
        if (!S.loaded) return;

        $$("[data-action-for]").forEach((el) => {
            const product = productById(el.dataset.actionFor);
            if (product) el.innerHTML = V.cardAction(v(), product);
        });
        renderBars();
        renderCartFloat();
        const name = S.route.name;
        if (name === "cart") renderCart({ keep: true });
        if (name === "checkout") updateCheckoutSummary();
        if (name === "product") renderBuyBar();
        if (!$("#sheet").hidden && $("#sheet").dataset.kind === "added") openAdded(S.lastAdded, { refresh: true });
    }

    // =====================================================
    // COUNTRY
    // =====================================================

    function guessCountry() {
        const saved = storage.get(KEYS.country, null);
        if (saved) return saved;
        try {
            const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
            return { "Asia/Dubai": "AE", "Asia/Riyadh": "SA", "Asia/Kuwait": "KW", "Asia/Qatar": "QA", "Asia/Bahrain": "BH" }[tz] || "OM";
        } catch {
            return "OM";
        }
    }

    function setCountry(code, { silent = false } = {}) {
        const c = ATHR.countries(C()).find((x) => x.code === code && x.enabled);
        if (!c) return;
        S.country = c.code;
        S.ctx = null;
        storage.set(KEYS.country, c.code);
        renderChrome();
        if (!silent) {
            render({ scroll: "keep" });
            toast(c.code === "OM" ? t("الأسعار بالريال العماني") : t("الأسعار الآن ب{currency} تقريبًا", { currency: L(c, "currency_def") }));
        }
    }

    // =====================================================
    // DATA
    // =====================================================

    function productById(id) {
        return S.products.find((p) => p.id === id);
    }

    const nfc = (s) => {
        try { return String(s || "").normalize("NFC"); } catch { return String(s || ""); }
    };

    function findProduct(slug) {
        const key = nfc(slug);
        return S.products.find((p) => nfc(p.slug) === key) || S.products.find((p) => p.id === key) || null;
    }

    function findCategory(slug) {
        const key = nfc(slug);
        return S.categories.find((c) => nfc(c.slug) === key) || null;
    }

    function colorById(id) {
        return (C().colors || []).find((c) => c.id === id);
    }

    function applyData(data, { fromCache = false } = {}) {
        S.config = ATHR.fullConfig(data.config || {});
        S.categories = (data.categories || []).slice().sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
        const sorted = (data.products || []).filter((p) => p.is_visible !== false)
            .slice().sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
        S.products = ATHR.applyComponents(ATHR.assignSlugs(sorted, S.config));
        S.reviews = data.reviews || [];
        S.proof = data.proof && data.proof.p ? data.proof : null;
        S.loaded = true;
        S.ctx = null;
        if (!ATHR.countries(S.config).some((c) => c.code === S.country && c.enabled)) S.country = ATHR.BASE_COUNTRY;
        applyTheme();
        renderChrome();
        render({ scroll: "keep", hydrate: true, fromCache });
        readyResolve();
    }

    async function fetchData() {
        const productCols = "id,name,name_en,slug,price,old_price,category_id,image_url,thumb_url,is_available,is_visible,is_best_seller,is_new_arrival,description,description_en,color_id,sort_order,video_url,weight_g,stock,created_at,components";
        const [settings, categories, products, reviews, proof] = await Promise.all([
            rest("store_settings?select=config&id=eq.1"),
            rest("categories?select=id,name,name_en,slug,sort_order,image_url,description,description_en&order=sort_order.asc"),
            rest(`products?select=${productCols}&is_visible=eq.true&order=sort_order.asc`),
            rest("reviews?select=id,product_id,name,rating,text,created_at,verified&status=eq.approved&order=created_at.desc&limit=300")
                .catch(() => rest("reviews?select=id,product_id,name,rating,text,created_at&status=eq.approved&order=created_at.desc&limit=300"))
                .catch(() => []),
            // الإثبات الاجتماعي (اختياري): لو تعذر، يعمل المتجر بدونه
            rest("rpc/social_proof", { method: "POST", body: {}, timeout: 8000 }).catch(() => null)
        ]);
        return {
            config: (settings && settings[0] && settings[0].config) || {},
            categories: categories || [],
            products: products || [],
            reviews: reviews || [],
            proof: proof && proof.p ? { ...proof, recv: Date.now() } : null
        };
    }

    // ترتيب المبيعات الفعلي (معرّفات ووحدات فقط) لقسم «الأكثر مبيعاً»؛ يُحفظ بالجهاز لتظهر النتيجة من أول فتح
    const TOP_KEY = "athr_top";
    async function loadTop() {
        try {
            const cached = storage.get(TOP_KEY, null);
            if (cached && Array.isArray(cached.rows)) S.top = cached.rows;
        } catch { /* ignore */ }
        try {
            const rows = await rest("rpc/top_sellers", { method: "POST", body: { lim: 40 }, timeout: 8000 });
            if (!Array.isArray(rows)) return;
            const clean = rows.map((r) => ({ product_id: r.product_id, units: Number(r.units) || 0 }));
            storage.set(TOP_KEY, { rows: clean, at: Date.now() });
            if (JSON.stringify(clean) === JSON.stringify(S.top)) return;
            S.top = clean;
            S.ctx = null;
            if (S.loaded && !S.preview && S.route && S.route.name === "home") render({ scroll: "keep" });
        } catch { /* المتجر يعمل بدونه */ }
    }

    // منتجات اشتراها العملاء معاً فعلاً (معرّفات وعدد فقط) لاقتراحات «يكمل هذا المنتج»
    async function loadPairs() {
        try {
            const cached = storage.get("athr_pairs", null);
            if (cached && Array.isArray(cached.rows)) S.pairs = cached.rows;
        } catch { /* ignore */ }
        try {
            const rows = await rest("rpc/bought_together", { method: "POST", body: { min_n: 2 }, timeout: 8000 });
            if (!Array.isArray(rows)) return;
            const clean = rows.map((r) => ({ a: r.a, b: r.b, n: Number(r.n) || 0 }));
            storage.set("athr_pairs", { rows: clean, at: Date.now() });
            if (JSON.stringify(clean) === JSON.stringify(S.pairs)) return;
            S.pairs = clean;
            S.ctx = null;
        } catch { /* المتجر يعمل بدونه */ }
    }

    // عند مغادرة الصفحة يلغي المتصفح الطلبات الجارية؛ هذا ليس خطأ
    let leavingPage = false;
    window.addEventListener("beforeunload", () => { leavingPage = true; });
    window.addEventListener("pagehide", () => { leavingPage = true; });

    // بصمة البيانات المعروضة: لو وصلت نفس البيانات من الخادم ما نعيد رسم الصفحة (أسلس وما يرمش)
    const dataKey = (d) => {
        try { return JSON.stringify([d.config, d.categories, d.products, d.reviews]); } catch { return String(Math.random()); }
    };

    async function loadData() {
        const cached = storage.get(KEYS.cache, null);
        const built = window.ATHR_CATALOG && window.ATHR_CATALOG.data;
        // آخر بيانات محفوظة في الجهاز لو جديدة (أقل من يوم)، وإلا النسخة الجاهزة من بناء المتجر
        const fresh24 = cached && cached.products && Date.now() - (Number(cached.savedAt) || 0) < 864e5;
        const hasBuilt = built && built.products && built.products.length;
        const first = fresh24 ? cached : hasBuilt ? built : cached && cached.products ? cached : null;
        let shown = "";
        if (first) { applyData(first, { fromCache: true }); shown = dataKey(first); }
        try {
            const fresh = await fetchData();
            storage.set(KEYS.cache, { ...fresh, savedAt: Date.now() });
            if (S.preview) return;
            if (dataKey(fresh) !== shown) applyData(fresh);
            else if (fresh.proof && !S.proof) { S.proof = fresh.proof; proofRoute(S.route.name); }
        } catch (error) {
            if (leavingPage) return;
            console.error("Store load error:", error);
            if (!first && !cached && !$("#view").dataset.prerendered) {
                $("#view").innerHTML = `<div class="wrap empty"><p>${esc(t("تعذر تحميل المتجر. تأكد من اتصالك بالإنترنت ثم أعد المحاولة."))}</p><button class="btn btn-primary" type="button" onclick="location.reload()">${esc(t("إعادة المحاولة"))}</button></div>`;
            }
        }
    }

    async function loadMedia(productId) {
        if (S.media.has(productId)) return S.media.get(productId);
        // صور المنتج من النسخة الجاهزة فوراً، ونحدّثها بالخلفية للمرة الجاية
        const built = window.ATHR_CATALOG && window.ATHR_CATALOG.media && window.ATHR_CATALOG.media[productId];
        if (built) {
            S.media.set(productId, built);
            rest(`product_media?select=media_type,media_url,sort_order&product_id=eq.${encodeURIComponent(productId)}&order=sort_order.asc`)
                .then((rows) => { if (Array.isArray(rows)) S.media.set(productId, rows); }).catch(() => {});
            return built;
        }
        let rows = [];
        try {
            rows = await rest(`product_media?select=media_type,media_url,sort_order&product_id=eq.${encodeURIComponent(productId)}&order=sort_order.asc`) || [];
        } catch {
            rows = [];
        }
        S.media.set(productId, rows);
        return rows;
    }

    // =====================================================
    // THEME
    // =====================================================

    // لوحة التحكم تعتمد على هذا الصنف للوضع الداكن
    const darkQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    function syncDark() {
        const mode = document.documentElement.dataset.mode;
        document.documentElement.classList.toggle("theme-dark", mode === "dark" || (mode === "auto" && Boolean(darkQuery && darkQuery.matches)));
    }
    if (darkQuery && darkQuery.addEventListener) darkQuery.addEventListener("change", syncDark);

    // اختيار الزائر للمظهر (فاتح / داكن / تلقائي) إن سمحت به من لوحة التحكم
    function visitorMode() {
        if (C().theme.visitor_mode === false) return "";
        const m = storage.get(KEYS.mode, "");
        return ["light", "dark", "auto"].includes(m) ? m : "";
    }

    function setMode(mode) {
        storage.set(KEYS.mode, mode);
        applyTheme();
        $$("[data-set-mode]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.setMode === mode)));
    }

    function applyTheme() {
        const cfg = C();
        const root = document.documentElement;
        const vars = ATHR.themeVars(cfg);
        const style = $("#themeVars");
        if (style && style.textContent !== vars) style.textContent = vars;
        root.dataset.mode = "light"; // المتجر بالمظهر الفاتح فقط
        syncDark();
        const keep = Array.from(root.classList).filter((c) => !/^(r-sharp|r-round|head-light|tpl-[\w-]+)$/.test(c));
        const next = [...keep, ...ATHR.themeClasses(cfg)].join(" ");
        if (root.className !== next) root.className = next;
        const href = ATHR.fontHref(cfg);
        const link = $("#fontLink");
        if (link && href && link.getAttribute("href") !== href) link.setAttribute("href", href);
        const meta = $('meta[name="theme-color"]');
        if (meta) meta.setAttribute("content", ATHR.headColor(cfg));
    }

    // =====================================================
    // CHROME: header, bars, footer, float
    // =====================================================

    function renderChrome() {
        const cfg = C();
        const brand = $("#brand");
        const brandHTML = V.brand(v());
        if (brand.dataset.html !== brandHTML) {
            brand.innerHTML = brandHTML;
            brand.dataset.html = brandHTML;
        }
        brand.setAttribute("aria-label", `${ATHR.storeName(cfg) || t("المتجر")} — ${t("الرئيسية")}`);

        const showSearch = cfg.theme.show_search !== false;
        $("#searchBox").hidden = !showSearch;
        $(".top-row").classList.toggle("no-search", !showSearch);
        $("#searchInput").placeholder = ct("texts.search_placeholder") || "";
        $("#searchInput").setAttribute("aria-label", t("بحث في المنتجات"));
        $("#menuBtn").setAttribute("aria-label", t("القائمة"));
        $(".cart-btn").setAttribute("aria-label", t("السلة"));
        $(".skip-link").textContent = t("انتقل إلى المحتوى");
        $("#waFloat").setAttribute("aria-label", t("تواصل عبر واتساب"));
        const langBtn = $("#langBtn");
        if (langBtn) {
            langBtn.textContent = ATHR.isEn() ? "عربي" : "EN";
            langBtn.setAttribute("lang", ATHR.isEn() ? "ar" : "en");
            langBtn.setAttribute("aria-label", ATHR.isEn() ? "التبديل إلى العربية" : "Switch to English");
        }
        $("#menuBtn").hidden = !(cfg.contact.menu_show || S.isAdmin);
        $(".top-row").classList.toggle("no-menu", !(cfg.contact.menu_show || S.isAdmin));

        const multi = ATHR.countries(cfg).filter((c) => c.enabled).length > 1;
        const cur = CC();
        $("#curBtn").hidden = !multi;
        $("#curFlag").textContent = cur.flag;
        $("#curSym").textContent = cur.symbol;
        $("#curSym").textContent = ATHR.isEn() ? cur.currency : cur.symbol;
        $("#curBtn").setAttribute("aria-label", t("الدولة والعملة: {country}، {currency}", { country: L(cur, "name"), currency: L(cur, "currency_name") }));

        const float = $("#waFloat");
        float.hidden = !(cfg.contact.wa_float && ATHR.isValidWhatsapp(cfg.order.whatsapp));
        float.href = ATHR.waLink(cfg.order.whatsapp, fill(ct("contact.wa_float_msg")));

        const footer = V.footer(v());
        const f = $("#footer");
        if (f.dataset.html !== footer) {
            f.innerHTML = footer;
            f.dataset.html = footer;
        }
        renderBars();
        updateCartUI();
    }

    function renderBars() {
        const cfg = C();
        const parts = [];
        if (S.preview) {
            parts.push(`<div class="preview-flag">${esc(t("أنت تشاهد المسودة قبل النشر"))} <button type="button" data-exit-preview>${esc(t("رجوع للوحة"))}</button></div>`);
        }
        if (cfg.texts.announce_show && ct("texts.announce_text")) {
            parts.push(`<div class="bar bar-announce">${esc(fill(ct("texts.announce_text")))}</div>`);
        }
        // تذكير بالعرض الخاص في كل الصفحات (ما عدا صفحة المنتج نفسه والطلب)
        const offer = !S.preview && activeOffer();
        if (offer && !(S.route.name === "product" && findProduct(S.route.slug) === offer.product) && !["checkout", "done", "gift"].includes(S.route.name)) {
            parts.push(`<div class="bar bar-offer"><span aria-hidden="true">🎁</span> <span>${esc(offer.name ? t("عرضك الخاص يا {name}:", { name: offer.name }) : t("عرضك الخاص:"))}</span> <a href="${ATHR.url.product(offer.product)}">${esc(V.pname(offer.product))}</a>${offer.ends ? ` <span class="bo-left">⏳ <b data-offer-left="${offer.ends}">${offerClock(offer.ends)}</b></span>` : ""}</div>`);
        }
        // كود المؤثر مفعّل: تذكير بسيط حتى يكمل الطلب
        if (S.coupon && cfg.sales.coupons !== false && !["checkout", "done", "gift"].includes(S.route.name)) {
            parts.push(`<div class="bar bar-coupon"><span aria-hidden="true">🎟️</span> ${esc(t("كود {code} مفعّل: {desc} عند إتمام الطلب", { code: S.coupon.code, desc: couponDesc(S.coupon) }))}</div>`);
        }
        const totals = computeCart();
        const freeMin = Number(cfg.order.free_min) || 0;
        const routeName = S.route.name;
        // الصفحة الرئيسية بدون الشريط: الإعلان يبدأ مباشرة تحت رأس المتجر
        if (cfg.sales.free_bar_show && totals.freeEligible && freeMin > 0 && !["home", "done", "checkout", "gift"].includes(routeName)) {
            let text;
            let pct = 0;
            let done = false;
            if (totals.count === 0) {
                text = fill(ct("sales.free_before"));
            } else if (totals.freeShipping) {
                text = fill(ct("sales.free_done"));
                pct = 100;
                done = true;
            } else {
                text = fill(ct("sales.free_during"), { left: money(totals.leftForFree) });
                pct = Math.min(100, (totals.afterDiscount / freeMin) * 100);
            }
            parts.push(`<div class="bar bar-ship${done ? " done" : ""}"><div>${esc(text)}</div>${totals.count ? `<div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><span style="width:${pct}%"></span></div>` : ""}</div>`);
        }
        if (cfg.sales.abandoned_show && S.returningGap >= 10 * 60 * 1000 && totals.count > 0
            && !session.get(KEYS.cartBarClosed) && !["cart", "checkout", "done", "gift"].includes(routeName)) {
            const n = ATHR.isEn() ? (totals.count === 1 ? "1 item" : `${totals.count} items`) : totals.count === 1 ? "منتج واحد" : totals.count === 2 ? "منتجان" : `${totals.count} منتجات`;
            parts.push(`<div class="bar bar-cart"><span>${esc(fill(ct("sales.abandoned_text"), { n }))}</span><a href="${BASE}cart/">${esc(t("أكمل الطلب"))}</a><button type="button" data-close-cartbar aria-label="${esc(t("إخفاء"))}">×</button></div>`);
        }
        if (session.get(KEYS.giftIntent) && cfg.sales.gift_enabled && !["checkout", "done", "gift"].includes(routeName)) {
            parts.push(`<div class="bar bar-gift">${V.icon.gift}<span>${esc(t("تجهّز هدية: اختر المنتج ثم اضغط «أرسله هدية»"))}</span>${totals.count ? `<a href="${BASE}checkout/?gift=1">${esc(t("أكمل الهدية"))}</a>` : ""}<button type="button" data-gift-cancel aria-label="${esc(t("إلغاء"))}">×</button></div>`);
        }
        const html = parts.join("");
        const bars = $("#bars");
        if (bars.innerHTML !== html) bars.innerHTML = html;
    }

    // =====================================================
    // ROUTER (روابط حقيقية بدون إعادة تحميل)
    // =====================================================

    function parseRoute(loc = location) {
        let path = loc.pathname;
        try { path = decodeURIComponent(path); } catch { /* keep raw */ }
        let rel = path.startsWith(BASE) ? path.slice(BASE.length) : path.replace(/^\//, "");
        rel = rel.replace(/(^|\/)index\.html$/, "").replace(/^\/+|\/+$/g, "");
        const params = new URLSearchParams(loc.search);
        const [a, b] = rel.split("/");
        switch (a || "") {
            case "": return { name: "home" };
            case "p": return { name: "product", slug: b || "" };
            case "c": return { name: "category", slug: b || "" };
            case "cart":
            case "checkout":
            case "shipping":
            case "privacy":
            case "returns":
                return { name: a };
            case "track": return { name: "track", o: (params.get("o") || "").slice(0, 20) };
            case "support": return { name: "support", o: (params.get("o") || "").slice(0, 20), t: params.get("t") || "" };
            case "done": return { name: "done", no: params.get("no") || "" };
            case "review": return { name: "review", p: params.get("p") || "", o: params.get("o") || "" };
            case "search": return { name: "search", q: (params.get("q") || "").slice(0, 80), f: V.parseFilters(params), sort: ["rel", "best", "new", "asc", "desc"].includes(params.get("sort")) ? params.get("sort") : "" };
            case "fav": return { name: "fav" };
            case "points": return { name: "points" };
            case "gift": return { name: "gift", c: params.get("c") || "" };
            case "g": return { name: "gift", k: ATHR.GIFT_KEY_RE.test(b || "") ? b : "-" };
            default: return { name: "notfound" };
        }
    }

    // روابط الإصدار السابق (#/p/..) تتحول للروابط الجديدة
    function convertLegacyHash() {
        const h = location.hash;
        if (!h.startsWith("#/")) return;
        let rest = h.slice(2);
        try { rest = decodeURIComponent(rest); } catch { /* keep */ }
        const [a, b] = rest.split("/");
        let target = BASE;
        if (a === "p" && b) target = `${BASE}p/${encodeURIComponent(b)}/`;
        else if (a === "c" && b) target = `${BASE}c/${encodeURIComponent(b)}/`;
        else if (a === "cart") target = `${BASE}cart/`;
        else if (a === "checkout") target = `${BASE}checkout/`;
        else if (a === "done" && b) target = `${BASE}done/?no=${encodeURIComponent(b)}`;
        else if (a === "search") target = `${BASE}search/`;
        else if (a === "reviews") target = `${BASE}#reviews`;
        history.replaceState(null, "", target);
    }

    function saveScroll() {
        try {
            history.replaceState({ ...(history.state || {}), scroll: window.scrollY }, "");
        } catch { /* ignore */ }
    }

    function navigate(path, { replace = false } = {}) {
        closeSheet();
        if (!replace) saveScroll();
        const url = new URL(path, location.href);
        history[replace ? "replaceState" : "pushState"]({}, "", url.pathname + url.search + url.hash);
        render({ scroll: replace ? "keep" : url.hash ? "hash" : "top" });
    }

    function internalUrl(a) {
        if (!a || a.target || a.hasAttribute("download") || a.dataset.native !== undefined) return null;
        const href = a.getAttribute("href");
        if (!href || href.startsWith("#") || /^(mailto|tel|https?:\/\/wa\.me)/i.test(href)) return null;
        let url;
        try { url = new URL(a.href, location.href); } catch { return null; }
        if (url.origin !== location.origin || !url.pathname.startsWith(BASE)) return null;
        if (/\.[a-z0-9]{2,5}$/i.test(url.pathname) && !/\/index\.html$/i.test(url.pathname)) return null;
        return url;
    }

    let lastRouteKey = "";

    function render({ scroll = "top", hydrate = false } = {}) {
        const route = parseRoute();
        S.route = route;
        const owner = location.hash === "#admin" || location.hash === "#orders";
        if (owner) openOwnerArea(location.hash.slice(1));
        if (!S.loaded) return;

        const key = JSON.stringify(route);
        const changed = key !== lastRouteKey;
        lastRouteKey = key;

        const view = $("#view");
        view.dataset.route = route.name;
        delete view.dataset.prerendered;

        switch (route.name) {
            case "home": renderHome(); break;
            case "category": renderCategory(route); break;
            case "product": renderProduct(route, { changed }); break;
            case "search": renderSearch(route); break;
            case "fav": renderFav(); break;
            case "points": navigate(BASE, { replace: true }); return;
            case "shipping": view.innerHTML = V.shipping(v()); break;
            case "privacy": view.innerHTML = V.privacy(v()); break;
            case "returns": view.innerHTML = V.returns(v()); break;
            case "track": renderTrack(route); break;
            case "support": renderSupport(route); break;
            case "cart": renderCart(); break;
            case "checkout": renderCheckout(); break;
            case "done": renderDone(route.no); break;
            case "review": renderReview(route); break;
            case "gift": giftFont(); if (route.k) renderGiftKey(route.k); else view.innerHTML = V.giftPage(v(), ATHR.giftDecode(route.c)); break;
            default: renderNotFound();
        }

        document.documentElement.classList.remove("i18n-wait");
        document.title = V.titles(v(), { ...route, product: route.name === "product" ? findProduct(route.slug) : null, cat: route.name === "category" ? findCategory(route.slug) : null });
        renderBars();
        renderBuyBar();
        renderCartFloat();
        const float = $("#waFloat");
        float.classList.toggle("off", ["product", "cart", "checkout", "done", "review", "gift", "track", "support"].includes(route.name));
        const input = $("#searchInput");
        if (route.name === "search" && document.activeElement !== input) input.value = route.q;
        if (route.name !== "search" && !hydrate && document.activeElement !== input) input.value = "";
        if (S.hideSg) S.hideSg();
        if (S.syncClear) S.syncClear();
        startDeferredMedia();

        if (!hydrate && changed) {
            if (scroll === "top") window.scrollTo({ top: 0, left: 0, behavior: "instant" });
            else if (scroll === "restore") window.scrollTo({ top: (history.state && history.state.scroll) || 0, left: 0, behavior: "instant" });
            else if (scroll === "hash" && location.hash.length > 1) {
                const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
                if (target) setTimeout(() => target.scrollIntoView({ block: "start", behavior: "instant" }), 20);
            }
            if (scroll !== "keep") $("#view").focus({ preventScroll: true });
        }

        if (route.name === "product") { track("view"); const hp = findProduct(route.slug); if (hp) productHit("view", hp.id); }
        if (route.name === "checkout" && computeCart().count) track("checkout");
        if (route.name === "cart" && computeCart().count) track("cart");
        S.exitPage = route.name === "home" ? "home" : route.name === "product" ? "product" : route.name === "cart" ? "cart" : route.name === "checkout" ? "checkout" : route.name === "category" || route.name === "search" ? "shop" : "other";
        pixelRoute(route);
        adRoute(route);
        proofRoute(route.name);
    }

    // =====================================================
    // الإثبات الاجتماعي: إشعار صغير «أحد العملاء من السيب طلب …»
    // من آخر الطلبات الحقيقية فقط (المنتج + الولاية + الوقت، بدون اسم أو رقم)،
    // 3 مرات كحد أقصى في الزيارة، ولا يظهر في السلة وصفحات الطلب.
    // =====================================================
    const PROOF_ROUTES = new Set(["home", "category", "product", "search", "fav"]);
    const PROOF_KEY = "athr_proof_pop";
    const PROOF_MAX = 3;
    let proofTimer = null;
    let proofHideTimer = null;

    function proofState() {
        try { return JSON.parse(sessionStorage.getItem(PROOF_KEY)) || { n: 0 }; } catch { return { n: 0 }; }
    }

    function proofSave(st) {
        try { sessionStorage.setItem(PROOF_KEY, JSON.stringify(st)); } catch { /* اختياري */ }
    }

    function proofPlace(r) {
        if (r.c && r.c !== ATHR.BASE_COUNTRY) {
            const c = ATHR.COUNTRIES.find((x) => x.code === r.c);
            return c ? (ATHR.isEn() ? c.name_en : c.name) : "";
        }
        return ATHR.isEn() ? "" : String(r.w || "").trim();
    }

    function proofFeed() {
        const pr = S.proof;
        const pc = C().proof || {};
        if (!pr || S.preview || pc.popup === false || !Array.isArray(pr.recent)) return [];
        const vv = v();
        const maxAge = Math.max(1, Number(pc.recent_days) || 7) * 864e5;
        const serverNow = (Number(new Date(pr.at)) || Date.now()) + Math.max(0, Date.now() - (Number(pr.recv) || Date.now()));
        return pr.recent.map((r) => {
            const p = vv.byId.get(r.p);
            const ago = serverNow - (Number(new Date(r.t)) || 0);
            if (!p || p.is_available === false || !(ago >= 0) || ago > maxAge) return null;
            return { p, ago, place: proofPlace(r) };
        }).filter(Boolean);
    }

    function proofEl() {
        let el = document.getElementById("proofPop");
        if (!el) {
            el = document.createElement("aside");
            el.id = "proofPop";
            el.className = "proof-pop";
            el.setAttribute("aria-live", "polite");
            el.hidden = true;
            document.body.appendChild(el);
        }
        return el;
    }

    function hideProof() {
        clearTimeout(proofHideTimer);
        const el = document.getElementById("proofPop");
        if (!el || el.hidden) return;
        el.classList.remove("show");
        proofHideTimer = setTimeout(() => { el.hidden = true; }, 260);
    }

    function proofRoute(name) {
        clearTimeout(proofTimer);
        hideProof();
        if (!PROOF_ROUTES.has(name)) return;
        const st = proofState();
        if (st.off || st.n >= PROOF_MAX || !proofFeed().length) return;
        proofTimer = setTimeout(showProof, st.n ? 25000 : 9000);
    }

    function showProof() {
        const feed = proofFeed();
        const st = proofState();
        if (!feed.length || st.off || st.n >= PROOF_MAX || !PROOF_ROUTES.has(S.route.name)) return;
        const sheet = document.getElementById("sheet");
        if (sheet && !sheet.hidden) { proofTimer = setTimeout(showProof, 8000); return; }
        const item = feed[st.n % feed.length];
        const vv = v();
        const name = V.label(vv, item.p);
        const who = ATHR.isEn()
            ? (item.place ? `A customer from ${item.place}` : "A customer")
            : (item.place ? `أحد العملاء من ${item.place}` : "أحد العملاء");
        const src = V.img(item.p);
        const el = proofEl();
        el.innerHTML = `<a class="pp-link" href="${ATHR.url.product(item.p)}">
                ${src ? `<img src="${esc(src)}" alt="" width="56" height="56">` : ""}
                <span class="pp-txt"><b>${esc(who)}</b><span>${esc(ATHR.isEn() ? `ordered “${name}”` : `طلب «${name}»`)}</span><small>${V.icon.clock}${esc(V.ago(item.ago))}</small></span>
            </a>
            <button class="pp-x" type="button" data-proof-close aria-label="${esc(t("إغلاق"))}">×</button>`;
        el.hidden = false;
        requestAnimationFrame(() => el.classList.add("show"));
        proofSave({ ...st, n: st.n + 1 });
        clearTimeout(proofHideTimer);
        proofHideTimer = setTimeout(() => {
            hideProof();
            if (st.n + 1 < PROOF_MAX) proofTimer = setTimeout(showProof, 25000);
        }, 6500);
    }

    document.addEventListener("click", (e) => {
        if (e.target.closest("[data-proof-close]")) {
            proofSave({ ...proofState(), off: true });
            clearTimeout(proofTimer);
            hideProof();
        } else if (e.target.closest("#proofPop .pp-link")) {
            hideProof();
        }
    });

    window.addEventListener("popstate", () => {
        closeSheet();
        render({ scroll: "restore" });
    });

    window.addEventListener("hashchange", () => {
        if (location.hash === "#admin" || location.hash === "#orders") openOwnerArea(location.hash.slice(1));
        else if (location.hash.startsWith("#/")) {
            convertLegacyHash();
            render();
        }
    });

    // الصور الكبيرة والفيديو بعد ظهور النصوص
    function startDeferredMedia() {
        if (location.hash === "#admin" || location.hash === "#orders") return;
        const run = () => {
            $$("[data-deferred-src]").forEach((el) => {
                el.src = el.dataset.deferredSrc;
                el.removeAttribute("data-deferred-src");
                if (el.tagName === "VIDEO") {
                    el.load();
                    const play = el.play();
                    if (play && play.catch) play.catch(() => {});
                }
            });
        };
        if (document.readyState === "complete") (window.requestIdleCallback || ((fn) => setTimeout(fn, 120)))(run);
        else window.addEventListener("load", () => setTimeout(run, 60), { once: true });
    }

    // =====================================================
    // PAGES: home, category, search, not found
    // =====================================================

    const shownKey = () => (S.route.name === "home" ? `home:${S.homeCat}` : S.route.name === "search" ? `search:${location.search}` : `${S.route.name}:${S.route.slug || ""}`);

    let openRails = []; // الأقسام المفتوحة بـ«عرض الكل»

    function renderHome() {
        const old = new Map([...document.querySelectorAll("#ad video")].filter((x) => x.readyState > 0).map((x) => [x.getAttribute("src"), x]));
        $("#view").innerHTML = V.home(v(), { sort: S.sort, cat: S.homeCat, shown: S.shown[shownKey()] || 0, open: openRails });
        // نفس فيديو الإعلان يكمل بدون ما يرجع يتحمّل من البداية
        document.querySelectorAll("#ad video").forEach((nv) => { const o = old.get(nv.getAttribute("src")); if (o && o !== nv) nv.replaceWith(o); });
        setupAdSlider();
        setupAdImpressions();
        playAd();
        homeFavRail();
    }

    // تشغيل فيديو (لو الجوال منع التشغيل التلقائي، مثل وضع توفير الطاقة، تظهر الصورة مع زر تشغيل)
    function playVideo(vid) {
        vid.muted = true;
        vid.defaultMuted = true;
        vid.playsInline = true;
        const box = vid.closest(".ad-media");
        const p = vid.play();
        if (p && p.then) p.then(() => box && box.classList.remove("ad-paused")).catch(() => { if (box) box.classList.add("ad-paused"); });
    }

    // الصور المتحركة: تحمّل وتشتغل للإعلان الظاهر فقط، والباقي يبقى بصورة ثابتة خفيفة (يوفّر نحو 2.5 ميجا ويخفف الجهاز)
    function animateAds() {
        const box = $("#ad");
        if (!box) return;
        const multi = box.classList.contains("ad-multi");
        const slides = [...box.querySelectorAll(".ad-slide")];
        box.querySelectorAll("img[data-anim]").forEach((img) => {
            const slide = img.closest(".ad-slide");
            const idx = slide ? slides.indexOf(slide) : 0;
            const active = !multi || idx === AD.i;
            if (active && img.getAttribute("src") !== img.dataset.anim) img.setAttribute("src", img.dataset.anim);
            else if (!active && img.dataset.poster && img.getAttribute("src") !== img.dataset.poster) img.setAttribute("src", img.dataset.poster);
        });
        if (multi && slides.length > 1) {
            const nxt = slides[(AD.i + 1) % slides.length].querySelector("img[data-anim]");
            if (nxt) { const pre = new Image(); pre.src = nxt.dataset.anim; } // تحميل مسبق للإعلان التالي
        }
    }

    // إعلان واحد: يشتغل فيديوه. أكثر من إعلان: يشتغل فيديو الإعلان الظاهر بس، والباقي يوقف
    function playAd() {
        const box = $("#ad");
        if (!box) return;
        animateAds();
        if (!box.classList.contains("ad-multi")) {
            const vid = box.querySelector("video");
            if (vid) playVideo(vid);
            return;
        }
        box.querySelectorAll(".ad-slide").forEach((slide, i) => {
            const vid = slide.querySelector("video");
            if (!vid) return;
            if (i === AD.i) playVideo(vid);
            else if (!vid.paused) vid.pause();
        });
    }

    // =====================================================
    // شريط الإعلانات: سحب باليد + نقاط + تقليب تلقائي (يوقف لما يلمسه الزبون)
    // =====================================================
    const AD = { i: 0, timer: 0, hold: 0, visible: true, io: null };
    const adParts = () => {
        const box = $("#ad.ad-multi");
        if (!box) return null;
        const track = box.querySelector(".ad-track");
        const slides = track ? [...track.children] : [];
        return slides.length > 1 ? { box, track, slides } : null;
    };
    const adStep = (p) => Math.abs(p.slides[1].offsetLeft - p.slides[0].offsetLeft) || p.track.clientWidth || 1;
    const adSign = (p) => (getComputedStyle(p.track).direction === "rtl" ? -1 : 1);

    function adGo(i, smooth) {
        const p = adParts();
        if (!p) return;
        const n = p.slides.length;
        AD.i = ((i % n) + n) % n;
        p.track.scrollTo({ left: adSign(p) * AD.i * adStep(p), behavior: smooth ? "smooth" : "auto" });
        adMark();
    }

    function adMark() {
        const p = adParts();
        if (!p) return;
        p.box.querySelectorAll("[data-ad-dot]").forEach((d, i) => { if (i === AD.i) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current"); });
        p.slides.forEach((sl, i) => sl.classList.toggle("is-on", i === AD.i)); // الإعلان الظاهر بارز، والجيران يظهر طرفهم أصغر وأخف
        playAd();
    }

    function adSchedule() {
        clearTimeout(AD.timer);
        const p = adParts();
        if (!p || p.box.hasAttribute("data-manual") || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
        const vid = p.slides[AD.i] && p.slides[AD.i].querySelector("video");
        // الصورة تبقى 3 ثواني، والفيديو مدته (بين 3 و 12 ثانية)
        const ms = vid && Number.isFinite(vid.duration) && vid.duration > 0 ? Math.min(Math.max(vid.duration * 1000, 3000), 12000) : 3000;
        AD.timer = setTimeout(() => {
            if (document.hidden || !AD.visible || Date.now() < AD.hold) { adSchedule(); return; }
            adGo(AD.i + 1, true);
            adSchedule();
        }, Math.max(ms, AD.hold - Date.now()));
    }

    function setupAdSlider() {
        clearTimeout(AD.timer);
        if (AD.io) { AD.io.disconnect(); AD.io = null; }
        const p = adParts();
        if (!p) { AD.i = 0; return; }
        if (AD.i >= p.slides.length) AD.i = 0;
        if (AD.i) p.track.scrollTo({ left: adSign(p) * AD.i * adStep(p), behavior: "auto" });
        adMark();
        p.box.setAttribute("data-peek", "");
        // لمس طرف الإعلان المجاور ينقل إليه بدل فتح رابطه
        p.track.addEventListener("click", (e) => {
            const sl = e.target.closest(".ad-slide");
            const q = adParts();
            if (!sl || !q) return;
            const i = q.slides.indexOf(sl);
            if (i < 0 || i === AD.i) return;
            e.preventDefault();
            e.stopPropagation();
            AD.hold = Date.now() + 7000;
            adGo(i, true);
            adSchedule();
        }, true);
        let settle = 0;
        p.track.addEventListener("scroll", () => {
            clearTimeout(settle);
            settle = setTimeout(() => {
                const q = adParts();
                if (!q) return;
                const i = Math.min(q.slides.length - 1, Math.round(Math.abs(q.track.scrollLeft) / adStep(q)));
                if (i !== AD.i) { AD.i = i; adMark(); adSchedule(); }
            }, 80);
        }, { passive: true });
        const touched = () => { AD.hold = Date.now() + 7000; };
        ["touchstart", "pointerdown", "wheel"].forEach((ev) => p.track.addEventListener(ev, touched, { passive: true }));
        p.box.addEventListener("click", (e) => {
            const dot = e.target.closest("[data-ad-dot]");
            if (!dot) return;
            touched();
            adGo(Number(dot.dataset.adDot), true);
            adSchedule();
        });
        if ("IntersectionObserver" in window) {
            AD.io = new IntersectionObserver((entries) => { AD.visible = entries.some((x) => x.isIntersecting); });
            AD.io.observe(p.box);
        }
        adSchedule();
    }

    // قياس الإعلانات: ظهور (إعلان ظاهر ≥60% لمدة ثانية، مرة لكل جلسة) ونقر. أرقام مجهولة بلا بيانات شخصية، ولا تُسجَّل من جهاز المالك أو المعاينة
    function adLog(key, event) {
        try {
            if (!key || trackingOff()) return;
            if (event === "imp") {
                const sk = `athr_adi_${key}`;
                if (session.get(sk)) return;
                session.set(sk, "1");
            }
            fetch(`${API.url}/rest/v1/rpc/ad_slide_log`, {
                method: "POST",
                headers: { apikey: API.key, "Content-Type": "application/json" },
                body: JSON.stringify({ p_ad: key, p_event: event, p_sid: cartSid(), p_device: window.innerWidth < 760 ? "m" : "d" }),
                keepalive: true
            }).catch(() => {});
        } catch { /* اختياري */ }
    }
    let adImpIo = null;
    const adImpTimers = new Map();
    // الإعلان ما زال ظاهراً فعلاً (≥60% من مساحته داخل الشاشة) لحظة التسجيل
    function adStillVisible(el) {
        if (!el || !el.isConnected) return false;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return false;
        const w = Math.min(r.right, window.innerWidth) - Math.max(r.left, 0);
        const h = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
        return w > 0 && h > 0 && (w * h) / (r.width * r.height) >= 0.6;
    }
    function setupAdImpressions() {
        if (adImpIo) { adImpIo.disconnect(); adImpIo = null; }
        adImpTimers.forEach((t) => clearTimeout(t));
        adImpTimers.clear();
        if (trackingOff() || !("IntersectionObserver" in window)) return;
        const timers = adImpTimers;
        adImpIo = new IntersectionObserver((entries) => {
            entries.forEach((en) => {
                const key = en.target.getAttribute("data-ad");
                if (!key) return;
                if (en.isIntersecting && en.intersectionRatio >= 0.6) {
                    if (timers.has(en.target)) return;
                    timers.set(en.target, setTimeout(() => {
                        timers.delete(en.target);
                        if (!document.hidden && adStillVisible(en.target)) adLog(key, "imp");
                    }, 1000));
                } else if (timers.has(en.target)) {
                    clearTimeout(timers.get(en.target));
                    timers.delete(en.target);
                }
            });
        }, { threshold: [0, 0.6, 1] });
        document.querySelectorAll("#ad [data-ad]").forEach((el) => adImpIo.observe(el));
    }
    document.addEventListener("click", (e) => {
        const a = e.target && e.target.closest ? e.target.closest("#ad a[href]") : null;
        const box = a && a.closest("[data-ad]");
        if (box) adLog(box.getAttribute("data-ad"), "click");
    }, true);

    // «مفضلتك» في الرئيسية لمن حفظ تصاميم
    function homeFavRail() {
        if (C().sales.favorites === false) return;
        const vv = v();
        const items = favIds().map((id) => vv.byId.get(id)).filter(Boolean).slice(0, 12);
        if (!items.length) return;
        const html = V.rail(vv, { id: "favs", title: `♥ ${t("مفضلتك")}`, link: { href: `${BASE}fav/`, text: t("عرض الكل") }, items });
        const anchor = $("#view .gift-hub") || $("#view .tiles");
        if (anchor) anchor.insertAdjacentHTML(anchor.classList.contains("tiles") ? "afterend" : "beforebegin", html);
    }

    function renderFav() {
        $("#view").innerHTML = V.favPage(v(), favIds());
    }

    function renderCategory(route) {
        const cat = findCategory(route.slug);
        if (!cat) return renderNotFound();
        $("#view").innerHTML = V.category(v(), cat, { sort: S.sort, shown: S.shown[shownKey()] || 0 });
        const on = $(".tile.on");
        if (on && on.scrollIntoView) on.scrollIntoView({ inline: "center", block: "nearest" });
    }

    function renderSearch(route) {
        $("#view").innerHTML = V.search(v(), route.q, { sort: route.sort, f: route.f, shown: S.shown[shownKey()] || 0 });
    }

    function renderNotFound() {
        const best = V.bestSellers(v());
        $("#view").innerHTML = `<div class="wrap empty page"><h1>${esc(t("الصفحة غير موجودة"))}</h1><p>${esc(t("ربما تغيّر رابط المنتج أو لم يعد متوفرًا. تصفّح أقسامنا:"))}</p><a class="btn btn-primary" href="${BASE}">${esc(t("العودة للمتجر"))}</a></div>
            ${V.tiles(v())}
            ${best.length ? V.rail(v(), { id: "best", title: ct("sales.best_title"), items: best }) : ""}`;
    }

    function rerenderGrid() {
        const box = $("#gridBox");
        if (!box) return;
        const r = S.route;
        const vv = v();
        if (r.name === "home") {
            const inner = $("#catalogInner");
            if (inner) inner.innerHTML = V.catalogHome(vv, { sort: S.sort, cat: S.homeCat, shown: S.shown[shownKey()] || 0 });
            return;
        }
        if (r.name === "fav") {
            renderFav();
            return;
        }
        let list = [];
        if (r.name === "category") {
            const cat = findCategory(r.slug);
            if (cat) list = V.listings(vv, vv.products.filter((p) => p.category_id === cat.id));
            box.innerHTML = V.limitedGrid(vv, V.sortList(list, S.sort), S.shown[shownKey()] || 0);
            return;
        }
        if (r.name === "search") { renderSearch(r); return; }
        box.innerHTML = V.grid(vv, V.sortList(list, S.sort));
    }

    // «عرض المزيد»: نضيف الدفعة التالية تحت الموجود بدون قفز الصفحة
    function showMore() {
        const box = $("#gridBox");
        const grid = box && box.querySelector(".grid");
        if (!grid) return;
        const vv = v();
        const r = S.route;
        let list = [];
        if (r.name === "home") list = V.listings(vv, vv.products.filter((p) => !S.homeCat || p.category_id === S.homeCat));
        else if (r.name === "category") {
            const cat = findCategory(r.slug);
            if (cat) list = V.listings(vv, vv.products.filter((p) => p.category_id === cat.id));
        }
        if (r.name === "search") list = V.searchList(vv, r.q, r.f, r.sort).list;
        else list = V.sortList(list, S.sort);
        const size = V.pageSize(vv) || list.length;
        const now = grid.children.length;
        const next = Math.min(list.length, now + size);
        grid.insertAdjacentHTML("beforeend", list.slice(now, next).map((p) => V.card(vv, p, { search: r.name === "search" })).join(""));
        S.shown[shownKey()] = next;
        const more = box.querySelector(".more-wrap");
        if (more) more.outerHTML = V.moreBtn(vv, list.length, next);
        startDeferredMedia();
    }

    // =====================================================
    // المفضلة (على جهاز الزبون فقط) + عدّاد بسيط لكل منتج لصاحب المتجر
    // =====================================================

    function favIds() {
        const list = storage.get(KEYS.favs, []);
        return Array.isArray(list) ? list.filter((id) => typeof id === "string").slice(0, 200) : [];
    }
    function favSet() {
        return new Set(favIds());
    }

    function toggleFav(id) {
        const p = productById(id);
        if (!p) return;
        const list = favIds();
        const on = !list.includes(id);
        const next = on ? [id, ...list] : list.filter((x) => x !== id);
        storage.set(KEYS.favs, next);
        $$(`[data-fav="${CSS.escape(id)}"]`).forEach((b) => {
            b.classList.toggle("on", on);
            b.setAttribute("aria-pressed", String(on));
            b.setAttribute("aria-label", on ? t("إزالة من المفضلة") : t("أضف للمفضلة"));
            const label = b.querySelector("span");
            if (label) label.textContent = on ? t("في المفضلة") : t("أضف للمفضلة");
            if (on) {
                b.classList.remove("pop");
                void b.offsetWidth;
                b.classList.add("pop");
            }
        });
        toast(on ? t("أُضيف للمفضلة ♥") : t("أُزيل من المفضلة"), on ? { href: `${BASE}fav/`, text: t("عرض المفضلة") } : null);
        if (on) pixelSend("AddToWishlist", [{ product: p, qty: 1 }]);
        if (!trackingOff()) rest("rpc/fav", { method: "POST", body: { p: id, d: on ? 1 : -1 } }).catch(() => {});
        if (S.route.name === "fav" && !on) renderFav();
    }

    // =====================================================
    // «أخبرني عند التوفر»: الاسم والرقم يُحفظان لصاحب المتجر فقط
    // =====================================================

    function restockDone(id) {
        const list = storage.get(KEYS.restock, []);
        return Array.isArray(list) && list.includes(id);
    }

    function markRestockButtons() {
        $$("[data-notify]").forEach((b) => {
            if (restockDone(b.dataset.notify)) {
                b.classList.add("done");
                b.innerHTML = `${V.icon.check}${esc(t("سنخبرك عند التوفر ✓"))}`;
            }
        });
    }

    function openNotify(id) {
        const p = productById(id);
        if (!p) return;
        const saved = storage.get(KEYS.customer, null) || {};
        const countries = ATHR.countries(C()).filter((c) => c.enabled);
        const code = countries.some((c) => c.code === S.country) ? S.country : (countries[0] || ATHR.country(C(), "OM")).code;
        const dial = countries.length > 1
            ? `<select class="dial dial-pick" id="notifyCountry" dir="ltr" aria-label="${esc(t("مفتاح الدولة"))}">${countries.map((x) => `<option value="${x.code}"${x.code === code ? " selected" : ""}>${x.flag} +${x.dial}</option>`).join("")}</select>`
            : `<span class="dial" dir="ltr">+${ATHR.country(C(), code).dial}</span>`;
        openSheet(`
            <div class="sheet-head"><h2>${V.icon.bell}${esc(t("أخبرني عند التوفر"))}</h2><button class="close" type="button" data-close-sheet aria-label="${esc(t("إغلاق"))}">×</button></div>
            <form class="notify-form" id="notifyForm" data-product="${esc(p.id)}" novalidate>
                <div class="notify-item">${V.img(p) ? `<img src="${esc(V.img(p))}" alt="" width="56" height="70">` : ""}<div><b>${esc(V.label(v(), p))}</b><small>${esc(t("أول ما يتوفر نرسل لك رسالة على واتساب."))}</small></div></div>
                <label class="field"><span>${esc(t("الاسم"))}</span><input class="input" name="n" maxlength="80" autocomplete="name" value="${esc(saved.name || "")}"></label>
                <label class="field"><span>${esc(t("رقم الواتساب"))}</span><span class="phone-wrap">${dial}<input class="input" name="ph" type="tel" inputmode="numeric" dir="ltr" autocomplete="tel-national" value="${esc(saved.phoneLocal || "")}" required></span></label>
                <p class="err" id="notifyErr" role="alert"></p>
                <button class="btn btn-primary btn-block" type="submit">${esc(t("نبّهني"))}</button>
                <small class="muted">${esc(t("نستخدم رقمك لهذا التنبيه فقط."))}</small>
            </form>`, { label: t("أخبرني عند التوفر"), kind: "notify" });
    }

    async function submitNotify(form) {
        const id = form.dataset.product;
        const code = $("#notifyCountry") ? $("#notifyCountry").value : S.country;
        const values = Object.fromEntries(new FormData(form).entries());
        const phone = ATHR.parsePhone(values.ph, code);
        const err = $("#notifyErr");
        if (!phone.valid) {
            err.textContent = t("اكتب رقم {country} الصحيح: {hint}.", { country: L(ATHR.country(C(), code), "name"), hint: L(phone.rule, "hint") });
            return;
        }
        const btn = form.querySelector("button[type=submit]");
        btn.disabled = true;
        try {
            await rest("rpc/request_restock", { method: "POST", body: { p: id, n: String(values.n || "").trim(), ph: ATHR.country(C(), code).dial + phone.local, c: code } });
            const list = storage.get(KEYS.restock, []);
            storage.set(KEYS.restock, [...new Set([...(Array.isArray(list) ? list : []), id])].slice(-100));
            form.outerHTML = `<div class="notify-done"><span aria-hidden="true">🔔</span><b>${esc(t("تم! سنخبرك أول ما يتوفر"))}</b><small>${esc(t("تصلك رسالة على واتساب. وتقدر تحفظه في المفضلة ♥ حتى ترجع له."))}</small><button class="btn btn-ghost btn-block" type="button" data-close-sheet>${esc(t("تم"))}</button></div>`;
            markRestockButtons();
        } catch (error) {
            console.warn("Restock request failed:", error);
            err.textContent = t("تعذر الإرسال. تأكد من الإنترنت وحاول مرة أخرى.");
            btn.disabled = false;
        }
    }

    // =====================================================
    // كود الخصم: من خانة الطلب أو من رابط المؤثر (?code=SARA10)
    // =====================================================

    async function applyCoupon(raw, { quiet = false } = {}) {
        const code = ATHR.couponCode(raw);
        if (!ATHR.couponValid(code)) return { error: t("اكتب الكود بالحروف الإنجليزية والأرقام.") };
        try {
            const data = await rest("rpc/check_coupon", { method: "POST", body: { c: code } });
            if (!data || !data.code) {
                const why = data && data.error;
                return { error: why === "expired" ? t("انتهت صلاحية هذا الكود.") : why === "not_started" ? t("هذا الكود لم يبدأ بعد.") : why === "used_up" ? t("اكتمل عدد استخدامات هذا الكود.") : t("الكود غير صحيح.") };
            }
            S.coupon = { code: data.code, kind: data.kind, value: Number(data.value), min_total: Number(data.min_total) || 0, phone_bound: Boolean(data.phone_bound), ends_at: data.ends_at || null, exclusive: Boolean(data.exclusive), product_ids: data.product_ids || null, category_ids: data.category_ids || null };
            session.set(KEYS.coupon, JSON.stringify(S.coupon));
            if (!quiet) toast(t("تم تفعيل الكود {code} ✓", { code: data.code }));
            return { ok: true };
        } catch {
            return { error: t("تعذر التحقق من الكود. حاول مرة أخرى.") };
        }
    }

    function removeCoupon() {
        S.coupon = null;
        session.del(KEYS.coupon);
    }

    function captureCouponParam() {
        const raw = new URLSearchParams(location.search).get("code");
        if (!raw || C().sales.coupons === false) return;
        applyCoupon(raw, { quiet: true }).then((r) => {
            if (r.ok) {
                renderBars();
                if (S.route.name === "checkout") { renderCouponBox(); updateCheckoutSummary(); }
            }
        });
    }

    function couponDesc(c) {
        if (!c) return "";
        if (c.kind === "ship") return ATHR.freeOfficeOnly(C()) ? t("توصيل مجاني للمكتب") : t("توصيل مجاني");
        if (c.kind === "fixed") return t("خصم {amount}", { amount: money(c.value) });
        return t("خصم {pct}%", { pct: Number(c.value) });
    }

    // شروط الكود بوضوح: المنتجات المشمولة، انتهاؤه، وسبب عدم انطباقه على السلة الحالية
    function couponNote(c, tt) {
        const bits = [];
        if (tt && tt.couponReason === "scope") bits.push(t("لا يوجد في سلتك منتج يشمله الكود"));
        else if (tt && tt.couponReason === "exclusive") bits.push(t("لا يجتمع مع خصم الباقة أو الكمية المطبّق على سلتك"));
        else if (ATHR.couponScoped(c)) {
            const names = (c.product_ids || []).map((id) => productById(id)).filter(Boolean).map((p) => p.name);
            const cats = (c.category_ids || []).map((id) => (S.categories || []).find((x) => x.id === id)).filter(Boolean).map((x) => x.name);
            bits.push(t("يشمل: {list}", { list: [...cats, ...names].slice(0, 4).join("، ") + (names.length + cats.length > 4 ? "…" : "") }));
        }
        if (c.exclusive) bits.push(t("لا يجتمع مع خصم الباقات والكمية"));
        if (c.ends_at) bits.push(t("ينتهي {date}", { date: ATHR.muscatParts(c.ends_at).date }));
        return bits.length ? ` · ${esc(bits.join(" · "))}` : "";
    }

    function renderCouponBox() {
        const box = $("#couponBox");
        if (!box) return;
        if (C().sales.coupons === false) {
            box.innerHTML = "";
            return;
        }
        const c = S.coupon;
        if (c) {
            const tt = checkoutTotals();
            box.innerHTML = `<div class="coupon-on">
                <span class="cp-ico" aria-hidden="true">🎟️</span>
                <span class="cp-txt"><b dir="ltr">${esc(c.code)}</b><small>${esc(couponDesc(c))}${tt.couponShort > 0 ? ` · ${esc(t("أضف {amount} لتفعيله", { amount: money(tt.couponShort) }))}` : ""}${couponNote(c, tt)}${c.phone_bound ? ` · 🔒 ${esc(t("يعمل برقم صاحب الكود فقط"))}` : ""}</small></span>
                <button class="link-btn" type="button" data-coupon-remove>${esc(t("إزالة"))}</button>
            </div>`;
            return;
        }
        box.innerHTML = `<details class="coupon-box">
            <summary>🎟️ ${esc(t("عندك كود خصم؟"))}</summary>
            <div class="coupon-row">
                <input class="input" id="couponInput" dir="ltr" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="SARA10" maxlength="20">
                <button class="btn btn-ghost btn-sm" type="button" data-coupon-apply>${esc(t("تطبيق"))}</button>
            </div>
            <small class="err" id="couponErr" role="alert"></small>
        </details>`;
    }



    // =====================================================
    // PRODUCT PAGE
    // =====================================================

    let gallery = { items: [], index: 0, product: null };

    // =====================================================
    // العرض الخاص: من رابط أرسله صاحب المتجر للعميل في واتساب
    // =====================================================

    function captureOffer(p) {
        const code = new URLSearchParams(location.search).get("o");
        if (!code) return;
        const o = ATHR.offerDecode(code);
        if (!o) return;
        if (o.ends && o.ends <= Date.now()) return;
        storage.set(KEYS.offer, { pid: p.id, name: o.name, ends: o.ends, at: Date.now() });
    }

    function activeOffer() {
        const o = storage.get(KEYS.offer, null);
        if (!o || !o.pid) return null;
        const until = o.ends || (o.at || 0) + 7 * 864e5;
        if (Date.now() > until) {
            storage.del(KEYS.offer);
            return null;
        }
        const p = S.products.find((x) => x.id === o.pid);
        return p && p.is_available !== false ? { ...o, product: p } : null;
    }

    // أقل من يومين: ساعة رقمية تعدّ تنازلياً (05:12:09)، وأكثر: «3 أيام و5 ساعات»
    function offerClock(ends) {
        const ms = Math.max(0, ends - Date.now());
        if (ms > 48 * 36e5) return esc(ATHR.leftText(ms));
        const sec = Math.floor(ms / 1000);
        const parts = [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60].map((n) => String(n).padStart(2, "0"));
        return `<span class="clock" dir="ltr">${parts.map((n) => `<i>${n}</i>`).join("<em>:</em>")}</span>`;
    }

    function offerBanner(p) {
        const o = activeOffer();
        if (!o || o.product.id !== p.id) return "";
        const sale = Number(p.old_price) > Number(p.price);
        const pct = sale ? Math.round((1 - p.price / p.old_price) * 100) : 0;
        return `<div class="offer-banner" id="offerBanner">
            <div class="ob-head">
                <span class="ob-ico" aria-hidden="true">🎁</span>
                <div class="ob-txt">
                    <b>${esc(o.name ? t("عرض خاص لك يا {name}!", { name: o.name }) : t("عرض خاص لك!"))}</b>
                    <span>${sale ? esc(t("خصم {pct}%: بدل {old} صار {price}", { pct, old: local(p.old_price), price: local(p.price) })) : esc(t("اخترناه لك خصيصاً"))}</span>
                </div>
                ${sale ? `<span class="ob-pct" dir="ltr">-${pct}%</span>` : ""}
            </div>
            ${o.ends ? `<div class="ob-left"><small>${esc(t("ينتهي العرض خلال"))}</small><b data-offer-left="${o.ends}">${offerClock(o.ends)}</b></div>` : ""}
        </div>`;
    }

    function tickOffers() {
        const els = $$("[data-offer-left]");
        if (!els.length) return;
        els.forEach((el) => {
            const ends = Number(el.dataset.offerLeft);
            if (ends - Date.now() <= 0) {
                el.closest(".offer-banner, .bar-offer")?.remove();
                storage.del(KEYS.offer);
            } else el.innerHTML = offerClock(ends);
        });
    }
    setInterval(tickOffers, 1000);

    function renderProduct(route, { changed }) {
        const p = findProduct(route.slug);
        if (!p) return renderNotFound();
        const canonical = ATHR.url.product(p);
        captureOffer(p);
        if (nfc(route.slug) !== nfc(p.slug) && p.slug) history.replaceState(history.state, "", canonical + location.search + location.hash);
        $("#view").innerHTML = V.product(v(), p);
        const banner = offerBanner(p);
        if (banner) $("#view .pdp")?.insertAdjacentHTML("beforebegin", banner);
        markRestockButtons();
        if (location.hash === "#notify" && p.is_available === false && C().sales.restock !== false) {
            history.replaceState(history.state, "", location.pathname + location.search);
            setTimeout(() => openNotify(p.id), 60);
        }

        const keepIndex = !changed && gallery.product === p.id;
        gallery = { items: p.image_url ? [{ type: "image", url: p.image_url }] : [], index: keepIndex ? gallery.index : 0, product: p.id };
        renderGallery(p);
        loadMedia(p.id).then((rows) => {
            if (S.route.name !== "product" || findProduct(S.route.slug) !== p) return;
            const images = rows.filter((r) => r.media_type === "image").slice(0, 5).map((r) => ({ type: "image", url: r.media_url }));
            const video = rows.find((r) => r.media_type === "video");
            gallery.items = [...(p.image_url ? [{ type: "image", url: p.image_url }] : []), ...images, ...(video ? [{ type: "video", url: video.media_url }] : [])];
            renderGallery(p);
        });
        watchBuyBox();
    }

    function renderGallery(p) {
        const el = $("#gallery");
        if (!el) return;
        const items = gallery.items;
        if (items.length < 2) {
            if (!el.querySelector(".stage img") && items[0]) el.innerHTML = V.galleryStage(v(), p);
            return;
        }
        const i = Math.max(0, Math.min(gallery.index, items.length - 1));
        const item = items[i];
        const label = V.label(v(), p);
        const arrow = (dir) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${dir === "prev" ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"}"/></svg>`;
        el.innerHTML = `
            <div class="stage" id="stage">
                ${item.type === "video"
                    ? `<video src="${esc(item.url)}" controls playsinline autoplay muted loop></video>`
                    : `<img src="${esc(ATHR.thumb(item.url, "m"))}" alt="${esc(label)}${i ? ` (${i + 1})` : ""}" width="800" height="1000">`}
                ${item.type === "video" ? "" : V.zoomBtn()}
                ${V.pdpBadges(v(), p)}
                <button class="stage-nav prev" type="button" data-gal="-1" aria-label="${esc(t("السابق"))}">${arrow("prev")}</button>
                <button class="stage-nav next" type="button" data-gal="1" aria-label="${esc(t("التالي"))}">${arrow("next")}</button>
                <span class="stage-count">${esc(t("{i} من {n}", { i: i + 1, n: items.length }))}</span>
            </div>
            <div class="thumbs" role="tablist" aria-label="${esc(t("صور المنتج"))}">
                ${items.map((it, n) => `<button type="button" data-gal-to="${n}" aria-current="${n === i}" aria-label="${esc(it.type === "video" ? t("فيديو المنتج") : t("صورة {n}", { n: n + 1 }))}">
                    ${it.type === "video" ? `${p.image_url ? `<img src="${esc(V.img(p))}" alt="">` : ""}<span class="play">▶</span>` : `<img src="${esc(ATHR.thumb(it.url, "s"))}" alt="" loading="lazy">`}
                </button>`).join("")}
            </div>`;
        const stage = $("#stage");
        let startX = null;
        stage.addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; }, { passive: true });
        stage.addEventListener("touchend", (e) => {
            if (startX === null) return;
            const dx = e.changedTouches[0].clientX - startX;
            startX = null;
            if (Math.abs(dx) > 40) moveGallery(dx > 0 ? 1 : -1);
        });
    }

    // تكبير صور المنتج: شاشة كاملة، تنقل بالأسهم أو السحب، وضغطة على الصورة تكبّرها (وتقدر تتحرك داخلها)
    let lbIndex = 0;
    function lbItems() { return gallery.items.filter((x) => x.type === "image"); }
    function openLightbox() {
        const items = lbItems();
        if (!items.length) return;
        const cur = gallery.items[gallery.index];
        lbIndex = Math.max(0, items.findIndex((x) => cur && x.url === cur.url));
        let el = document.getElementById("lb");
        if (!el) {
            el = document.createElement("div");
            el.id = "lb";
            el.className = "lb";
            el.setAttribute("role", "dialog");
            el.setAttribute("aria-modal", "true");
            el.setAttribute("aria-label", t("صور المنتج"));
            document.body.appendChild(el);
        }
        el.hidden = false;
        document.documentElement.classList.add("lb-open");
        lbRender();
        const close = el.querySelector("[data-lb-close]");
        if (close) close.focus({ preventScroll: true });
    }
    function lbRender() {
        const el = document.getElementById("lb");
        if (!el) return;
        const items = lbItems();
        const n = items.length;
        lbIndex = ((lbIndex % n) + n) % n;
        const arrow = (dir) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${dir === "prev" ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"}"/></svg>`;
        el.innerHTML = `<div class="lb-top"><span class="lb-count">${n > 1 ? esc(t("{i} من {n}", { i: lbIndex + 1, n })) : ""}</span>
                <button class="lb-btn" type="button" data-lb-close aria-label="${esc(t("إغلاق"))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
            <div class="lb-view" id="lbView"><img src="${esc(items[lbIndex].url)}" alt="" draggable="false"></div>
            ${n > 1 ? `<button class="lb-nav prev" type="button" data-lb="-1" aria-label="${esc(t("السابق"))}">${arrow("prev")}</button><button class="lb-nav next" type="button" data-lb="1" aria-label="${esc(t("التالي"))}">${arrow("next")}</button>` : ""}`;
        const view = el.querySelector("#lbView");
        const img = view.querySelector("img");
        let startX = null;
        // الأصل بجودة عالية، وإن تعذّر تحميله نعرض النسخة المتوسطة
        img.addEventListener("error", () => { const m = ATHR.thumb(items[lbIndex].url, "m"); if (img.getAttribute("src") !== m) img.setAttribute("src", m); }, { once: true });
        img.addEventListener("click", () => { view.classList.toggle("zoomed"); if (view.classList.contains("zoomed")) { view.scrollLeft = (view.scrollWidth - view.clientWidth) / 2; view.scrollTop = (view.scrollHeight - view.clientHeight) / 2; } });
        view.addEventListener("touchstart", (e) => { startX = e.touches.length === 1 && !view.classList.contains("zoomed") ? e.touches[0].clientX : null; }, { passive: true });
        view.addEventListener("touchend", (e) => {
            if (startX === null) return;
            const dx = e.changedTouches[0].clientX - startX;
            startX = null;
            if (Math.abs(dx) > 50) lbMove(dx > 0 ? 1 : -1);
        });
    }
    function lbMove(step) { if (lbItems().length > 1) { lbIndex += step; lbRender(); } }
    function closeLightbox() {
        const el = document.getElementById("lb");
        if (!el || el.hidden) return;
        el.hidden = true;
        el.innerHTML = "";
        document.documentElement.classList.remove("lb-open");
        // الصورة التي وقفت عندها تصير الظاهرة في المعرض
        const items = lbItems();
        const idx = gallery.items.findIndex((x) => items[lbIndex] && x.url === items[lbIndex].url);
        if (idx >= 0 && idx !== gallery.index) { gallery.index = idx; const p = productById(gallery.product); if (p) renderGallery(p); }
    }
    document.addEventListener("keydown", (e) => {
        const el = document.getElementById("lb");
        if (!el || el.hidden) return;
        if (e.key === "Escape") closeLightbox();
        else if (e.key === "ArrowLeft") lbMove(document.dir === "rtl" || document.documentElement.dir === "rtl" ? 1 : -1);
        else if (e.key === "ArrowRight") lbMove(document.dir === "rtl" || document.documentElement.dir === "rtl" ? -1 : 1);
    });
    window.addEventListener("popstate", () => closeLightbox());

    function moveGallery(step) {
        const n = gallery.items.length;
        if (n < 2) return;
        gallery.index = (gallery.index + step + n) % n;
        const p = productById(gallery.product);
        if (p) renderGallery(p);
    }

    // شريط الشراء الثابت أسفل الشاشة (الجوال)
    let buyObserver = null;
    let buyBoxVisible = true;

    function watchBuyBox() {
        if (buyObserver) buyObserver.disconnect();
        const box = $("#buyBox");
        buyBoxVisible = true;
        if (!box || typeof IntersectionObserver === "undefined") return;
        buyObserver = new IntersectionObserver((entries) => {
            buyBoxVisible = entries[0].isIntersecting;
            renderBuyBar();
        }, { rootMargin: "0px 0px -40px 0px" });
        buyObserver.observe(box);
    }

    // =====================================================
    // زر السلة العائم في كل المتجر: العدد + حلقة تتقدّم نحو الشحن المجاني
    // =====================================================

    const CART_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.8 4h2.4l2.2 10.3a1.6 1.6 0 0 0 1.6 1.3h8.3a1.6 1.6 0 0 0 1.5-1.2L20.6 8H6"/><circle cx="9.6" cy="19.6" r="1.5"/><circle cx="17.2" cy="19.6" r="1.5"/></svg>';

    // الزبون يسحب زر السلة لأي مكان في الشاشة، ويبقى مكانه محفوظاً بين الصفحات والزيارات.
    // المكان يُحفظ كنسبة من المساحة المتاحة حتى يبقى صحيحاً لو تدوّر الجوال أو تغيّر حجم النافذة.
    const CF_POS_KEY = "athr_cf_pos";
    const CF_GAP = 8;
    let cfJustDragged = false;

    // المنطقة الآمنة: بعيداً عن الحواف، تحت الرأس، وفوق شريط الشراء (ابدأ / أضف للسلة) إن ظهر
    function cfRoom(el) {
        const vw = document.documentElement.clientWidth || window.innerWidth;
        const vh = window.innerHeight;
        const br = el.getBoundingClientRect();
        const w = br.width || el.offsetWidth, h = br.height || el.offsetHeight;
        let top = CF_GAP;
        const head = document.querySelector("header.top, .top");
        if (head) { const hb = head.getBoundingClientRect().bottom; if (hb > 0 && hb < vh / 3) top = Math.max(top, hb + CF_GAP); }
        let bottom = vh - CF_GAP;
        const bar = $("#buyBar");
        if (bar && !bar.hidden && bar.offsetHeight) bottom = Math.min(bottom, vh - bar.offsetHeight - CF_GAP);
        return { minY: top, maxX: Math.max(CF_GAP, vw - w - CF_GAP), maxY: Math.max(top, bottom - h) };
    }

    function cfPlace(el, x, y, { snap = false } = {}) {
        const room = cfRoom(el);
        let cx = Math.min(room.maxX, Math.max(CF_GAP, x));
        let cy = Math.min(room.maxY, Math.max(room.minY, y));
        // لا يبقى في المنتصف: ينجذب لأقرب حافة يمين/يسار
        let side = null;
        if (snap) { const w0 = el.getBoundingClientRect().width || el.offsetWidth; side = cx + w0 / 2 < (room.maxX + w0 + CF_GAP) / 2 ? "l" : "r"; cx = side === "l" ? CF_GAP : room.maxX; }
        // لا يغطي زر واتساب العائم إن تقاطعا: يرتفع فوقه
        const wa = $("#waFloat");
        if (wa && !wa.hidden && !wa.classList.contains("off")) {
            const r = wa.getBoundingClientRect(), eb = el.getBoundingClientRect(), w = eb.width, h = eb.height;
            if (r.width && cx < r.right + 4 && cx + w > r.left - 4 && cy < r.bottom + 4 && cy + h > r.top - 4) cy = Math.max(room.minY, r.top - h - 8);
        }
        el.classList.add("moved");
        if (side) el.classList.toggle("at-r", side === "r");
        // عند الالتصاق بالحافة نثبّته بها (right/left) حتى لا يبتعد لو تغيّر عرض الزر
        if (side === "r") { el.style.left = "auto"; el.style.right = `${CF_GAP}px`; }
        else { el.style.right = "auto"; el.style.left = `${Math.round(cx)}px`; }
        el.style.top = `${Math.round(cy)}px`;
        el.style.bottom = "auto";   // قاعدة .has-buybar تضبط bottom وتتغلب على .moved
        const span = room.maxY - room.minY;
        return { fx: side ? (side === "r" ? 1 : 0) : room.maxX > CF_GAP ? (cx - CF_GAP) / (room.maxX - CF_GAP) : 0, fy: span > 0 ? (cy - room.minY) / span : 0 };
    }

    function cfRestore(el) {
        const pos = storage.get(CF_POS_KEY);
        if (!el || el.hidden || el.classList.contains("dragging") || !el.offsetHeight) return;
        if (!pos || typeof pos.fx !== "number" || typeof pos.fy !== "number") return;
        const room = cfRoom(el);
        const f = (n) => Math.min(1, Math.max(0, n));
        // مواضع قديمة محفوظة في الوسط تنجذب للحافة أيضاً
        cfPlace(el, CF_GAP + f(pos.fx) * (room.maxX - CF_GAP), room.minY + f(pos.fy) * (room.maxY - room.minY), { snap: true });
    }

    function cfDraggable(el) {
        el.draggable = false;
        let drag = null;
        el.addEventListener("pointerdown", (e) => {
            if (e.pointerType === "mouse" && e.button !== 0) return;
            const r = el.getBoundingClientRect();
            drag = { id: e.pointerId, px: e.clientX, py: e.clientY, x: r.left, y: r.top, moved: false };
            // نلتقط المؤشر من البداية حتى لو تحرك الماوس بسرعة خارج الزر
            try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        });
        el.addEventListener("pointermove", (e) => {
            if (!drag || e.pointerId !== drag.id) return;
            const dx = e.clientX - drag.px, dy = e.clientY - drag.py;
            if (!drag.moved) {
                if (Math.hypot(dx, dy) < 8) return;   // لمسة عادية: تفتح السلة
                drag.moved = true;
                el.classList.add("dragging");
            }
            e.preventDefault();
            cfPlace(el, drag.x + dx, drag.y + dy);
        });
        const end = (e) => {
            if (!drag || e.pointerId !== drag.id) return;
            if (drag.moved) {
                el.classList.remove("dragging");
                const r = el.getBoundingClientRect();
                el.classList.add("snapping");
                setTimeout(() => el.classList.remove("snapping"), 300);
                storage.set(CF_POS_KEY, cfPlace(el, r.left, r.top, { snap: true }));
                cfJustDragged = true;
                setTimeout(() => { cfJustDragged = false; }, 350);
            }
            drag = null;
        };
        el.addEventListener("pointerup", end);
        el.addEventListener("pointercancel", end);
        // بعد السحب لا نفتح السلة
        el.addEventListener("click", (e) => {
            if (!cfJustDragged) return;
            e.preventDefault();
            e.stopPropagation();
            cfJustDragged = false;
        });
        el.addEventListener("dragstart", (e) => e.preventDefault());
    }

    let cfResizeRaf = 0;
    window.addEventListener("resize", () => {
        cancelAnimationFrame(cfResizeRaf);
        cfResizeRaf = requestAnimationFrame(() => cfRestore($("#cartFloat")));
    });

    function renderCartFloat({ bump = false } = {}) {
        let el = $("#cartFloat");
        const cfg = C();
        const off = !S.loaded || cfg.sales.cart_float === false || ["cart", "checkout", "done", "gift"].includes(S.route.name);
        if (off) {
            if (el) el.hidden = true;
            return;
        }
        if (!el) {
            el = document.createElement("a");
            el.id = "cartFloat";
            el.className = "cart-float";
            document.body.appendChild(el);
            cfDraggable(el);
        }
        const tt = computeCart();
        const pct = tt.freeEligible ? Math.min(100, Math.round(((Number(cfg.order.free_min) - tt.leftForFree) / Number(cfg.order.free_min)) * 100)) : (tt.count ? 100 : 0);
        const short = (n) => ATHR.trimZeros(local(n));
        const pill = !tt.count ? ""
            : tt.freeShipping ? `<span class="cf-pill ok">${esc(tt.freeOffice ? t("مكتب مجاني") : t("شحن مجاني"))}</span>`
            : tt.freeEligible ? `<span class="cf-pill">${esc(t("باقي {amount}", { amount: short(tt.leftForFree) }))}</span>`
            : `<span class="cf-pill">${esc(local(tt.total !== undefined ? tt.total : tt.afterDiscount))}</span>`;
        el.href = ATHR.url.page("cart");
        el.hidden = false;
        el.classList.toggle("has-items", tt.count > 0);
        el.classList.toggle("cf-done", Boolean(tt.count && tt.freeShipping));
        el.setAttribute("aria-label", `${t("السلة")} (${tt.count})`);
        el.innerHTML = `<span class="cf-ring" style="--p:${Math.max(0, pct)}%"><span class="cf-in">${CART_ICON}<small>${esc(t("السلة"))}</small></span></span>
            ${tt.count ? `<b class="cf-count">${tt.count > 99 ? "99+" : tt.count}</b>` : ""}${pill}`;
        cfRestore(el);
        if (bump) {
            el.classList.remove("bump");
            void el.offsetWidth;
            el.classList.add("bump");
        }
    }

    function renderBuyBar() {
        const bar = $("#buyBar");
        const r = S.route.name;
        let html = "";
        if (S.loaded && r === "product") {
            const p = findProduct(S.route.slug);
            if (p && p.is_available !== false && !buyBoxVisible) {
                const inCart = cartQty(p.id);
                html = `<div class="buybar-inner">
                    <div class="bb-info"><b>${local(p.price)}</b><small>${esc(V.label(v(), p))}</small></div>
                    ${inCart
                        ? `<a class="btn btn-primary" href="${BASE}checkout/">${esc(t("إتمام الطلب ({n})", { n: computeCart().count }))}</a>`
                        : `<button class="btn btn-primary" type="button" data-pdp-add="${esc(p.id)}">${esc(ct("texts.add_to_cart"))}</button>`}
                </div>`;
            }
        } else if (S.loaded && r === "cart") {
            const tt = computeCart();
            if (tt.count) html = `<div class="buybar-inner"><div class="bb-info"><b>${money(tt.afterDiscount)}</b><small>${ATHR.piecesText(tt.count)}</small></div><a class="btn btn-primary" href="${BASE}checkout/">${esc(t("متابعة الطلب"))}</a></div>`;
        } else if (S.loaded && r === "checkout") {
            if (computeCart().count) {
                const tt = checkoutTotals();
                html = `<div class="buybar-inner"><div class="bb-info"><b>${money(tt.total)}</b><small>${esc(t("الإجمالي مع التوصيل"))}</small></div><button class="btn btn-primary" type="submit" form="checkoutForm">${esc(t("تأكيد الطلب"))}</button></div>`;
            }
        }
        if (bar.innerHTML !== html) bar.innerHTML = html;
        bar.hidden = !html;
        document.body.classList.toggle("has-buybar", Boolean(html));
        cfRestore($("#cartFloat"));
        setTimeout(() => cfRestore($("#cartFloat")), 350);
    }

    // =====================================================
    // «أُضيف إلى سلتك» + الطقم + اقتراحات (رفع قيمة الطلب)
    // =====================================================

    function miniItem(p, { action = "add" } = {}) {
        return `<div class="mini">
            <a href="${ATHR.url.product(p)}">${V.img(p) ? `<img src="${esc(V.img(p))}" alt="" width="64" height="80" loading="lazy">` : ""}</a>
            <div class="mini-info"><a href="${ATHR.url.product(p)}">${esc(V.label(v(), p))}</a><b>${local(p.price)}</b></div>
            ${action === "add" ? `<button class="btn btn-ghost btn-sm" type="button" data-add-mini="${esc(p.id)}" aria-label="${esc(t("أضف {name}", { name: V.pname(p) }))}">+ ${esc(t("أضف"))}</button>` : ""}
        </div>`;
    }

    function progressHTML(totals) {
        const cfg = C();
        const parts = [];
        const freeMin = Number(cfg.order.free_min) || 0;
        if (totals.freeEligible && freeMin > 0) {
            const pct = Math.min(100, (totals.afterDiscount / freeMin) * 100);
            parts.push(`<div class="progress${totals.freeShipping ? " done" : ""}">
                <span>${esc(totals.freeShipping ? fill(ct("sales.free_done")) : fill(ct("sales.free_during"), { left: money(totals.leftForFree) }))}</span>
                <div class="meter"><span style="width:${pct}%"></span></div>
            </div>`);
        }
        const vol = totals.volume;
        if (vol && vol.tiers.length) {
            if (vol.next) {
                const need = vol.next.min - totals.count;
                const now = vol.tier && totals.discountType === "volume" ? `${esc(t("خصمك الآن {pct}%.", { pct: vol.tier.pct }))} ` : "";
                parts.push(`<p class="vol-hint">${V.icon.tag}<span>${now}${t("أضف {pieces} ووفّر <b>{pct}%</b> على طلبك كله", { pieces: esc(ATHR.piecesText(need)), pct: vol.next.pct })}</span></p>`);
            } else if (vol.tier && totals.discountType === "volume") {
                parts.push(`<p class="vol-hint ok">${V.icon.check}<span>${esc(t("حصلت على خصم الكمية {pct}%", { pct: vol.tier.pct }))}</span></p>`);
            }
        }
        return parts.join("");
    }

    function openAdded(ids, { refresh = false } = {}) {
        const cfg = C();
        const vv = v();
        S.lastAdded = ids;
        // بدون نافذة: يُضاف المنتج بهدوء، مع رسالة صغيرة ونبضة في زر السلة
        if (!cfg.sales.upsell_show) {
            if (!refresh) toast(`${ids.length > 1 ? t("أُضيف الطقم إلى سلتك") : t("أُضيف إلى السلة")} ✓`, { href: `${BASE}cart/`, text: t("عرض السلة") });
            renderCartFloat({ bump: true });
            return;
        }
        const added = ids.map(productById).filter(Boolean);
        if (!added.length) return;
        const totals = computeCart();
        const inCart = new Set(cartItems().map((i) => i.id));
        const offer = V.validBundles(vv).find((b) => ids.includes(b.a) && !inCart.has(b.b));
        const suggestions = V.relatedFor(vv, Array.from(inCart), 8)
            .filter((p) => !inCart.has(p.id) && !(offer && p.id === offer.b))
            .slice(0, 3);
        const offerHTML = offer ? (() => {
            const other = productById(offer.b);
            return `<div class="added-offer">
                <b>${esc(t("أكمل الطقم ووفّر {pct}%", { pct: Number(offer.pct) }))}</b>
                ${miniItem(other, { action: "none" })}
                <button class="btn btn-primary btn-sm" type="button" data-add-mini="${esc(other.id)}">${esc(t("أضف بخصم {pct}%", { pct: Number(offer.pct) }))}</button>
            </div>`;
        })() : "";
        const html = `
            <div class="sheet-head">
                <h2>${V.icon.check} ${esc(ids.length > 1 ? t("أُضيف الطقم إلى سلتك") : t("أُضيف إلى سلتك"))}</h2>
                <button class="close" type="button" data-close-sheet aria-label="${esc(t("إغلاق"))}">×</button>
            </div>
            <div class="added-items">${added.map((p) => miniItem(p, { action: "none" })).join("")}</div>
            ${progressHTML(totals)}
            ${offerHTML}
            ${suggestions.length ? `<h3 class="added-title">${esc(ct("sales.related_title") || t("قد يعجبك أيضاً"))}</h3><div class="added-list">${suggestions.map((p) => miniItem(p)).join("")}</div>` : ""}
            <div class="added-actions">
                ${cfg.sales.gift_enabled && session.get(KEYS.giftIntent) ? V.giftCta(vv, { href: `${BASE}checkout/?gift=1`, title: t("أكمل طلب الهدية"), sub: money(totals.afterDiscount) }) : ""}
                <a class="btn btn-primary btn-block" href="${BASE}checkout/">${esc(t("إتمام الطلب"))} · ${money(totals.afterDiscount)}</a>
                <a class="btn btn-ghost btn-block" href="${BASE}cart/">${esc(t("عرض السلة ({n})", { n: totals.count }))}</a>
                <button class="link-btn" type="button" data-close-sheet>${esc(t("مواصلة التسوق"))}</button>
            </div>`;
        if (refresh) {
            const panel = $("#sheet .sheet-panel");
            if (panel) {
                const top = panel.scrollTop;
                panel.innerHTML = html;
                panel.scrollTop = top;
                return;
            }
        }
        openSheet(html, { modal: true, label: t("أُضيف إلى السلة"), kind: "added" });
    }

    // =====================================================
    // WHATSAPP MESSAGES
    // =====================================================

    function quickOrderMessage(lines, totals) {
        return ATHR.withLang("ar", () => quickOrderMessageAr(lines, totals));
    }

    function quickOrderMessageAr(lines, totals) {
        const cfg = C();
        const c = CC();
        const decimals = Number.isInteger(Number(cfg.order.decimals)) ? Number(cfg.order.decimals) : 3;
        const num = (v) => Number(v || 0).toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
        const out = [fill(cfg.texts.wa_first_line), `🧾 رقم الطلب: ${ATHR.newOrderNo()}`];
        if (!isBase()) out.push(`📍 ${c.flag} ${c.name}`);
        out.push("", ...lines.map((l) => `• ${ATHR.productLabel(l.product, cfg)}${l.qty > 1 ? ` ×${l.qty}` : ""} · ${num(l.total)}`));
        if (totals.discount > 0) out.push(`${totals.discountLabel}: -${num(totals.discount)}`);
        out.push(`💰 المجموع: ${money(totals.afterDiscount)} (بدون التوصيل)${approx(totals.afterDiscount)}`);
        out.push("", isBase() ? "اسمي وولايتي وعنواني:" : "اسمي ومدينتي وعنواني:");
        return out.filter((l, i) => l !== "" || i > 0).join("\n");
    }

    function quickOrder(lines) {
        const cfg = C();
        const totals = ATHR.computeCart(lines.map((l) => ({ id: l.product.id, qty: l.qty })), S.products, cfg, S.country);
        window.open(ATHR.waLink(cfg.order.whatsapp, quickOrderMessage(totals.lines, totals)), "_blank", "noopener");
    }

    function orderMessage(order) {
        return ATHR.withLang("ar", () => orderMessageAr(order));
    }

    function orderMessageAr(order) {
        const cfg = C();
        const card = order.gift && cfg.sales.gift_card !== false;
        return ATHR.orderText(order, cfg, {
            first: fill(cfg.texts.wa_first_line),
            last: fill(cfg.texts.wa_last_line || ""),
            cardUrl: card ? new URL(ATHR.giftCardPath(order), location.origin).href : ""
        });
    }

    // =====================================================
    // CART PAGE
    // =====================================================

    // منتجات تقرّب العميل من التوصيل المجاني أو الشريحة التالية
    function cartSuggestions(totals) {
        const vv = v();
        const inCart = new Set(totals.lines.map((l) => l.product.id));
        const pool = V.listings(vv, vv.products.filter((p) => p.is_available !== false && !inCart.has(p.id)));
        if (totals.freeEligible && totals.leftForFree > 0) {
            const left = totals.leftForFree;
            const list = pool.slice().sort((a, b) => {
                const da = a.price >= left ? a.price - left : 100 + (left - a.price);
                const db = b.price >= left ? b.price - left : 100 + (left - b.price);
                return da - db || (b.is_best_seller ? 1 : 0) - (a.is_best_seller ? 1 : 0);
            });
            return { title: totals.freeOffice ? t("أضف {amount} واحصل على توصيل مجاني للمكتب", { amount: money(left) }) : t("أضف {amount} واحصل على توصيل مجاني", { amount: money(left) }), items: list.slice(0, 4) };
        }
        const related = V.relatedFor(vv, Array.from(inCart), 4);
        if (totals.volume && totals.volume.next) {
            return { title: t("أضف {pieces} ووفّر {pct}%", { pieces: ATHR.piecesText(totals.volume.next.min - totals.count), pct: totals.volume.next.pct }), items: related };
        }
        return { title: ct("sales.related_title"), items: related };
    }

    function renderCart({ keep = false } = {}) {
        const cfg = C();
        const totals = computeCart();
        const view = $("#view");
        const top = window.scrollY;

        if (!totals.lines.length) {
            const best = V.bestSellers(v());
            view.innerHTML = `<div class="wrap"><h1 class="page-title">${esc(t("السلة"))}</h1>
                <div class="panel empty cart-empty"><span class="ce-ico" aria-hidden="true">${CART_ICON}</span><h2>${esc(t("سلتك فارغة"))}</h2><p>${esc(t("اختر تصميمك وأضفه للسلة، ونوصله لك."))}</p><a class="btn btn-primary" href="${BASE}">${esc(t("تصفّح المنتجات"))}</a></div></div>
                ${V.tiles(v())}
                ${best.length ? V.rail(v(), { id: "best", title: V.bestTitle(v()), items: best }) : ""}`;
            return;
        }

        const wa = ATHR.isValidWhatsapp(cfg.order.whatsapp);
        const delivery = ATHR.deliveriesFor(cfg, S.country);
        const c = CC();
        const sug = cfg.sales.related_show ? cartSuggestions(totals) : { items: [] };

        view.innerHTML = `
            <div class="wrap">
                <h1 class="page-title">${esc(t("السلة"))} <small class="muted">(${ATHR.piecesText(totals.count)})</small></h1>
                <div class="layout-2">
                    <div>
                        <div class="panel">
                            ${totals.lines.map((l) => `
                                <div class="cart-line">
                                    <a class="cl-img" href="${ATHR.url.product(l.product)}">${V.img(l.product) ? `<img src="${esc(V.img(l.product))}" alt="" width="60" height="60" loading="lazy">` : ""}</a>
                                    <div class="cl-body">
                                        <div class="cl-top">
                                            <a class="name" href="${ATHR.url.product(l.product)}">${esc(V.pname(l.product))}</a>
                                            <button class="cl-del" type="button" data-remove="${esc(l.product.id)}" aria-label="${esc(t("حذف"))}" title="${esc(t("حذف"))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 7h15M9.5 7V5.2c0-.7.5-1.2 1.2-1.2h2.6c.7 0 1.2.5 1.2 1.2V7M6.5 7l.8 11.6c.1 1 .9 1.9 2 1.9h5.4c1.1 0 1.9-.9 2-1.9L17.5 7M10.2 11v5.5M13.8 11v5.5"/></svg></button>
                                        </div>
                                        <div class="cl-meta">${V.colorTag(v(), l.product)}${l.qty > 1 ? `<span class="cl-each">${esc(t("{price} للقطعة", { price: money(l.product.price) }))}</span>` : ""}</div>
                                        <div class="cart-line-foot">
                                            <div class="stepper sm" role="group" aria-label="${esc(t("الكمية"))}">
                                                <button type="button" data-inc="${esc(l.product.id)}" aria-label="${esc(t("زيادة"))}"${l.qty >= maxFor(l.product.id) ? " disabled" : ""}>+</button>
                                                <output>${l.qty}</output>
                                                <button type="button" data-dec="${esc(l.product.id)}" aria-label="${esc(t("إنقاص"))}">−</button>
                                            </div>
                                            <b class="cl-total">${money(l.total)}</b>
                                        </div>
                                    </div>
                                </div>`).join("")}
                        </div>
                        ${progressHTML(totals) || totals.savings.length || totals.hints.length ? `<div class="panel cart-info">
                            ${progressHTML(totals)}
                            ${totals.savings.map((s) => `<div class="save-line"><span>${esc(t("وفر الطقم: {name} بخصم {pct}%", { name: V.pname(s.b), pct: s.pct }))}${s.pairs > 1 ? ` × ${s.pairs}` : ""}</span><span>-${money(s.amount)}</span></div>`).join("")}
                            ${totals.hints.map((h) => `<div class="hint"><span>${esc(t("أكمل الطقم ووفّر: «{name}» بخصم {pct}%", { name: V.label(v(), h.b), pct: h.pct }))}</span><button class="btn btn-primary btn-sm" type="button" data-add-quiet="${esc(h.b.id)}">${esc(t("أضف"))}</button></div>`).join("")}
                        </div>` : ""}
                        ${sug.items.length ? `<div class="panel cart-sug"><h2>${esc(sug.title)}</h2><div class="csug-row">${sug.items.map((p) => `
                            <div class="csug">
                                <a class="csug-img" href="${ATHR.url.product(p)}">${V.img(p) ? `<img src="${esc(V.img(p))}" alt="" width="96" height="96" loading="lazy">` : ""}</a>
                                <button class="csug-add" type="button" data-add-quiet="${esc(p.id)}" aria-label="${esc(t("أضف {name}", { name: V.pname(p) }))}">+</button>
                                <a class="csug-name" href="${ATHR.url.product(p)}">${esc(V.label(v(), p))}</a>
                                <b class="csug-price">${local(p.price)}</b>
                            </div>`).join("")}</div></div>` : ""}
                    </div>
                    <aside>
                        <div class="panel cart-sum">
                            <h2>${esc(t("ملخص الطلب"))}</h2>
                            <div class="rows">
                                <div class="row"><span>${esc(t("المنتجات ({n})", { n: totals.count }))}</span><span>${money(totals.subtotal)}</span></div>
                                ${totals.discount > 0 ? `<div class="row ok"><span>${esc(ATHR.discountName(totals))}</span><span>-${money(totals.discount)}</span></div>` : ""}
                                <div class="row"><span>${esc(t("التوصيل إلى {flag} {country}", { flag: c.flag, country: L(c, "name") }))}</span><span class="muted">${esc(totals.freeShipping && delivery.every((d) => ATHR.freeForDelivery(C(), d)) ? t("مجاني") : delivery.length ? t("يُحدَّد في الخطوة التالية") : t("غير متاح حاليًا"))}</span></div>
                                ${(totals.freeShipping && delivery.every((d) => ATHR.freeForDelivery(C(), d))) || !delivery.length ? "" : `<ul class="ship-list">${delivery.map((d) => `<li><span class="muted">${esc(L(d, "name"))}</span>${(() => {
                                    const cost = totals.freeShipping && d.pricing !== "per_kg" ? ATHR.shipAfterFree(C(), d, Number(d.price) || 0) : null;
                                    if (cost === null) return `<span>${esc(V.deliveryPriceLabel(v(), d))}</span>`;
                                    if (!(cost > 0)) return `<span class="ok">${esc(t("مجاني"))}</span>`;
                                    return cost < Number(d.price) ? `<span class="ok"><s class="muted">${money(Number(d.price))}</s> ${money(cost)}</span>` : `<span>${money(cost)}</span>`;
                                })()}</li>`).join("")}</ul>`}
                                <div class="row total"><span>${esc(t("المجموع قبل التوصيل"))}</span><span>${money(totals.afterDiscount)}</span></div>
                                ${isBase() ? "" : `<div class="row muted"><span>${esc(t("بعملتك تقريبًا"))}</span><span>≈ ${local(totals.afterDiscount)}</span></div>`}
                            </div>
                            <div class="cart-actions">
                                <a class="btn btn-primary btn-block" href="${BASE}checkout/">${esc(t("متابعة الطلب"))}</a>
                                ${cfg.sales.gift_enabled && cfg.sales.gift_button ? V.giftCta(v(), { href: `${BASE}checkout/?gift=1`, attrs: "data-gift-start", title: t("أرسل الطلب هدية"), sub: "" }) : ""}
                                ${cfg.sales.wa_quick && wa ? `<button class="btn btn-wa btn-block" type="button" data-wa-cart>${V.waIcon()}${esc(t("اطلب عبر واتساب"))}</button>` : ""}
                                <a class="link-btn center" href="${BASE}">${esc(t("مواصلة التسوق"))}</a>
                            </div>
                            ${V.trust(v())}
                        </div>
                    </aside>
                </div>
            </div>`;
        if (keep) window.scrollTo(0, top);
        renderBuyBar();
    }

    // =====================================================
    // CHECKOUT
    // =====================================================

    function savedCustomer() {
        return C().sales.remember_customer ? storage.get(KEYS.customer, null) : null;
    }

    function field(name, label, control, help = "") {
        return `<label class="field" data-field="${name}"><span>${label}</span>${control}${help ? `<small>${help}</small>` : ""}<span class="err" data-err="${name}"></span></label>`;
    }

    function wilayaOptions() {
        return Object.values(WILAYAS).flat().map((w) => `<option value="${esc(w)}">`).join("");
    }

    // هدية: الطلب يُرسل لشخص آخر (رقم صاحب الهدية ورقم المُهدى إليه وعنوانه)
    function giftOn() {
        return Boolean(C().sales.gift_enabled);
    }

    function giftMode(keep) {
        if (!giftOn()) return false;
        if (keep && keep.gift !== undefined) return keep.gift === "1";
        return new URLSearchParams(location.search).get("gift") === "1" || Boolean(session.get(KEYS.giftIntent));
    }

    // «أرسل هدية» من الرئيسية أو القائمة أو السلة: نجهّز وضع الهدية
    function giftStart() {
        session.set(KEYS.giftIntent, "1");
        closeSheet();
        locStash.self = null;
        locStash.gift = null;
        if (computeCart().count) {
            navigate(`${BASE}checkout/?gift=1`);
            return;
        }
        if (S.route.name !== "home") navigate(`${BASE}#catalog`);
        else document.getElementById("catalog")?.scrollIntoView({ block: "start", behavior: "smooth" });
        renderBars();
        toast(t("اختر الهدية ثم اضغط «أرسله هدية» 🎁"));
    }

    // خط عربي مزخرف لبطاقة الإهداء فقط
    function giftFont() {
        const font = (C().gift || {}).font || "Aref Ruqaa";
        const param = ATHR.FONT_PARAMS[font];
        let link = document.getElementById("giftFont");
        if (!param) {
            if (link) link.remove();
            return;
        }
        const href = `https://fonts.googleapis.com/css2?family=${param}&display=swap`;
        if (!link) {
            link = document.createElement("link");
            link.id = "giftFont";
            link.rel = "stylesheet";
            document.head.appendChild(link);
        }
        if (link.getAttribute("href") !== href) link.setAttribute("href", href);
    }

    function giftEnd() {
        session.del(KEYS.giftIntent);
    }

    function giftPayments(list, gift) {
        if (!gift || !C().sales.gift_prepaid) return list;
        const prepaid = list.filter((p) => p.type !== "cod");
        return prepaid.length ? prepaid : list;
    }

    const LOC_KEYS = ["wilaya", "gov", "address", "office"];
    const GIFT_KEYS = ["gift_name", "gift_phone", "gift_message", "gift_hide_price", "gift_seen", "sender_country", "gift_occasion", "gift_occasion_text", "gift_for", "gift_from", "gift_sender"];

    // اختيار الزبون: الهدية لولد (أزرق) أو لبنت (وردي)
    function giftForField(saved) {
        const cfg = C();
        if (!ATHR.giftGendersOn(cfg)) return "";
        const opt = (id) => {
            const f = ATHR.giftFor(id, cfg);
            return `<label class="gfor-opt gfor-${id}" style="--gf:${esc(f.colors.box)};--gf-bg:${esc(f.colors.bg)}"><input type="radio" name="gift_for" value="${id}"${saved.gift_for === id ? " checked" : ""}><span><i aria-hidden="true">${esc(f.emoji)}</i><b>${esc(L(f, "label"))}</b><em aria-hidden="true"><s></s><s></s></em></span></label>`;
        };
        return `<div class="field gfor-field" data-field="gift_for"><span>${esc(t("الهدية لـ"))}</span>
            <div class="gfor" role="radiogroup" aria-label="${esc(t("الهدية لـ"))}">${opt("boy")}${opt("girl")}</div>
            <small>${esc(t("نلوّن بطاقة الإهداء على حسب اختيارك."))}</small>
            <span class="err" data-err="gift_for"></span>
        </div>`;
    }

    function giftSugs(occasion) {
        const o = ATHR.giftOccasion(occasion, C());
        return L(o, "msgs").map((m) => `<button type="button" class="sug" data-gift-sug="${esc(m)}">${esc(m)}</button>`).join("");
    }
    const locStash = { self: null, gift: null };

    function locationField(c, saved, gift) {
        const cfg = C();
        if (c.code === "OM") {
            if (!gift && !cfg.order.show_wilaya) return "";
            const required = gift || cfg.order.wilaya_required;
            return field("wilaya", required ? (gift ? t("ولاية المُهدى إليه") : t("الولاية")) : t("الولاية (اختياري)"), `<input class="input" name="wilaya" list="wilayaList" autocomplete="off" placeholder="${esc(t("مثال: السيب"))}" value="${esc(saved.wilaya || "")}"><datalist id="wilayaList">${wilayaOptions()}</datalist>`);
        }
        const label = c.code === "AE" ? t("الإمارة / المدينة") : t("المدينة");
        return field("gov", gift ? t("{label} (للمُهدى إليه)", { label }) : label, `<input class="input" name="gov" autocomplete="${gift ? "off" : "address-level2"}" value="${esc(saved.country === c.code ? saved.gov || "" : "")}" required>`);
    }

    function renderCheckout(keep = null) {
        const cfg = C();
        const totals = computeCart();
        if (!totals.lines.length) {
            navigate(`${BASE}cart/`, { replace: true });
            return;
        }
        const base = savedCustomer() || {};
        const gift = giftMode(keep);
        const saved = keep || (gift ? { ...base, wilaya: "", gov: "", address: "", office: "" } : base);
        const c = CC();
        const rule = ATHR.PHONE_RULES[c.code] || ATHR.PHONE_RULES.OM;
        const delivery = ATHR.deliveriesFor(cfg, c.code);
        const payments = giftPayments(ATHR.paymentsFor(cfg, c.code, totals.afterDiscount), gift);
        const hiddenCod = ATHR.paymentsFor(cfg, c.code).find((p) => p.type === "cod" && Number(p.min_total) > totals.afterDiscount);
        const codHidden = hiddenCod ? Number(hiddenCod.min_total) : 0;
        const pickDelivery = delivery.find((d) => d.id === saved.delivery) || delivery[0];
        const pickPayment = payments.find((p) => p.id === saved.payment) || payments[0];
        const countries = ATHR.countries(cfg).filter((x) => x.enabled);
        const senderCode = gift ? ((keep && keep.sender_country) || base.country || c.code) : c.code;
        const sender = ATHR.country(cfg, senderCode);
        const senderRule = ATHR.PHONE_RULES[sender.code] || rule;
        const myPhone = keep ? (keep.phone || "") : (base.country && base.country !== senderCode ? "" : (base.phoneLocal || (senderCode === "OM" ? base.phone : "") || ""));
        const hidePrice = keep && keep.gift_seen ? Boolean(keep.gift_hide_price) : true;
        const countryField = countries.length > 1
            ? field("country", gift ? t("دولة المُهدى إليه") : t("الدولة"), `<select class="input" name="country" id="countrySelect">${countries.map((x) => `<option value="${x.code}"${x.code === c.code ? " selected" : ""}>${x.flag} ${esc(L(x, "name"))}</option>`).join("")}</select>`)
            : "";
        const senderDial = gift && countries.length > 1
            ? `<select class="dial dial-pick" name="sender_country" id="senderCountry" dir="ltr" aria-label="${esc(t("مفتاح الدولة"))}">${countries.map((x) => `<option value="${x.code}"${x.code === sender.code ? " selected" : ""}>${x.flag} +${x.dial}</option>`).join("")}</select>`
            : `<span class="dial" dir="ltr">+${sender.dial}</span>`;

        $("#view").innerHTML = `
            <div class="wrap">
                <h1 class="page-title">${esc(gift ? t("إرسال هدية") : t("إتمام الطلب"))}</h1>
                <details class="sum-mobile">
                    <summary><span>${esc(t("ملخص الطلب ({pieces})", { pieces: ATHR.piecesText(totals.count) }))}</span><b id="sumMobileTotal"></b></summary>
                    <div id="checkoutSummaryM"></div>
                </details>
                <form class="layout-2" id="checkoutForm" novalidate>
                    <div class="form">
                        ${(saved.phoneLocal || saved.phone) && !keep ? `<div class="saved-note"><span>${esc(t("عبّأنا بياناتك من طلبك السابق."))}</span><button class="link-btn" type="button" data-forget-me>${esc(t("مسح بياناتي"))}</button></div>` : ""}
                        ${giftOn() ? `<div class="panel who-pick">
                            <h2>${esc(t("لمن الطلب؟"))}</h2>
                            <div class="seg2" role="radiogroup" aria-label="${esc(t("لمن الطلب؟"))}">
                                <label><input type="radio" name="gift" value="0"${gift ? "" : " checked"}><span>${V.icon.user}${esc(t("لي"))}</span></label>
                                <label><input type="radio" name="gift" value="1"${gift ? " checked" : ""}><span>${V.icon.gift}${esc(t("هدية لشخص"))}</span></label>
                            </div>
                            ${gift ? `<p class="muted small" style="margin:8px 0 0">${esc(t("نوصل الهدية للمُهدى إليه، ونتواصل معك لتأكيد الطلب."))}</p>` : ""}
                        </div>` : ""}
                        <div class="panel form">
                            <h2>${esc(gift ? t("بياناتك (صاحب الهدية)") : t("بياناتك"))}</h2>
                            ${gift ? "" : countryField}
                            ${field("phone", gift ? t("رقمك (واتساب)") : t("رقم الهاتف (واتساب)"), `<span class="phone-wrap">${senderDial}<input class="input" name="phone" type="tel" inputmode="numeric" autocomplete="tel-national" dir="ltr" placeholder="${senderRule.example}" value="${esc(myPhone)}" required></span>`, esc(t("رقم {country}: {hint}", { country: L(sender, "name"), hint: L(senderRule, "hint") })))}
                            ${gift ? "" : locationField(c, saved, false)}
                            <input type="hidden" name="mk_seen" value="1">
                            <label class="check-line mk-line"><input type="checkbox" name="marketing_ok" value="1"${(keep && keep.mk_seen ? Boolean(keep.marketing_ok) : cfg.sales.marketing_default === true) ? " checked" : ""}><span>${esc(t("أرسلوا لي العروض والخصومات على واتساب"))}</span></label>
                        </div>
                        ${gift ? `<div class="panel form gift-panel">
                            <h2>${V.icon.gift}${esc(t("بيانات المُهدى إليه"))}</h2>
                            <input type="hidden" name="gift_seen" value="1">
                            ${giftForField(saved)}
                            ${countryField}
                            ${field("gift_phone", t("رقم المُهدى إليه"), `<span class="phone-wrap"><span class="dial" dir="ltr">+${c.dial}</span><input class="input" name="gift_phone" type="tel" inputmode="numeric" autocomplete="off" dir="ltr" placeholder="${rule.example}" value="${esc(saved.gift_phone || "")}" required></span>`, esc(t("نتواصل معه لتنسيق التوصيل فقط.")))}
                            ${locationField(c, saved, true)}
                            <div class="field occ-field"><span>${esc(t("المناسبة"))}</span>
                                <div class="occ-chips" role="radiogroup" aria-label="${esc(t("المناسبة"))}">${ATHR.giftOccasions(cfg, { all: false }).map((o) => `<label class="occ"><input type="radio" name="gift_occasion" value="${o.id}"${(saved.gift_occasion || "other") === o.id ? " checked" : ""}><span>${o.emoji} ${esc(L(o, "name"))}</span></label>`).join("")}${cfg.gift.custom_occasion !== false ? `<label class="occ occ-own"><input type="radio" name="gift_occasion" value="custom"${saved.gift_occasion === "custom" ? " checked" : ""}><span>✏️ ${esc(t("مناسبة أخرى"))}</span></label>` : ""}</div>
                                ${cfg.gift.custom_occasion !== false ? `<label class="occ-custom"${saved.gift_occasion === "custom" ? "" : " hidden"}><span>${esc(t("اكتب اسم المناسبة"))}</span><input class="input" name="gift_occasion_text" maxlength="40" autocomplete="off" placeholder="${esc(t("مثال: عيد الأم، ترقية، نجاح، ذكرى زواج"))}" value="${esc(saved.gift_occasion_text || "")}"></label>` : ""}
                                <span class="err" data-err="gift_occasion_text"></span>
                            </div>
                            ${field("gift_message", t("رسالة الهدية (اختياري)"), `<textarea class="input" name="gift_message" rows="2" maxlength="300" placeholder="${esc(t("اكتب رسالتك أو اختر من المقترحات"))}">${esc(saved.gift_message || "")}</textarea>`)}
                            <div class="msg-sugs" id="msgSugs">${giftSugs(saved.gift_occasion)}</div>
                            <div class="field from-field"><span>${esc(t("من المُهدي؟"))}</span>
                                <div class="seg2" role="radiogroup" aria-label="${esc(t("من المُهدي؟"))}">
                                    <label><input type="radio" name="gift_from" value="name"${saved.gift_from === "anon" ? "" : " checked"}><span>${V.icon.user}${esc(t("أكتب اسمي"))}</span></label>
                                    <label><input type="radio" name="gift_from" value="anon"${saved.gift_from === "anon" ? " checked" : ""}><span>${V.icon.gift}${esc(t("مجهول"))}</span></label>
                                </div>
                                <label class="from-name"${saved.gift_from === "anon" ? " hidden" : ""}><input class="input" name="gift_sender" maxlength="40" autocomplete="given-name" placeholder="${esc(t("اسمك كما يظهر في بطاقة الإهداء"))}" value="${esc(saved.gift_sender || "")}"></label>
                                <small class="from-help">${esc(saved.gift_from === "anon" ? t("لن يظهر اسمك في البطاقة ولا في رسالة واتساب.") : t("يظهر اسمك في بطاقة الإهداء ورسالة واتساب."))}</small>
                                <span class="err" data-err="gift_sender"></span>
                            </div>
                            ${cfg.sales.gift_card !== false ? `<p class="gift-card-note">💌 ${esc(t("يستلم المُهدى إليه بطاقة إهداء رقمية فيها رسالتك بعد تأكيد الطلب."))}</p>` : ""}
                            <label class="check-line"><input type="checkbox" name="gift_hide_price" value="1"${hidePrice ? " checked" : ""}><span>${esc(t("لا تذكر السعر للمُهدى إليه"))}</span></label>
                        </div>` : ""}
                        <div class="panel form">
                            <h2>${esc(t("طريقة التوصيل"))}</h2>
                            ${delivery.length ? `<div class="choice" role="radiogroup">
                                ${delivery.map((d) => `<label class="option">
                                    <input type="radio" name="delivery" value="${esc(d.id)}"${pickDelivery && pickDelivery.id === d.id ? " checked" : ""}>
                                    <span><b>${esc(L(d, "name"))}</b>${L(d, "note") ? `<small>${esc(L(d, "note"))}</small>` : ""}${d.eta ? `<small>${esc(t("المدة المتوقعة: {eta}", { eta: d.eta }))}</small>` : ""}</span>
                                    <span class="opt-price" data-ship-price="${esc(d.id)}"></span>
                                </label>`).join("")}
                            </div>` : `<p class="err">${esc(t("التوصيل إلى {country} غير متاح حاليًا. تواصل معنا عبر واتساب.", { country: L(c, "name") }))}</p>`}
                            ${delivery.length && cfg.order.free_enabled && Number(cfg.order.free_min) > 0 && ATHR.freeAppliesTo(cfg, c.code) ? `<p class="muted ship-free-note">${esc(V.freeLine(v()))}</p>` : ""}
                            <div id="addressField"></div>
                            ${cfg.order.show_notes ? field("notes", t("ملاحظات (اختياري)"), `<textarea class="input" name="notes" rows="2" maxlength="500">${esc(keep ? keep.notes || "" : "")}</textarea>`) : ""}
                        </div>
                        <div class="panel form">
                            <h2>${esc(t("طريقة الدفع"))}</h2>
                            ${payments.length ? `<div class="choice" role="radiogroup">
                                ${payments.map((p) => `<label class="option">
                                    <input type="radio" name="payment" value="${esc(p.id)}"${pickPayment && pickPayment.id === p.id ? " checked" : ""}>
                                    <span><b>${esc(L(p, "name"))}</b>${L(p, "note") ? `<small>${esc(fill(L(p, "note")))}</small>` : ""}</span>
                                    <span></span>
                                </label>`).join("")}
                            </div>` : `<p class="err">${esc(t("لا توجد طريقة دفع متاحة لـ{country} حاليًا.", { country: L(c, "name") }))}</p>`}
                            ${codHidden ? `<p class="muted" style="margin:10px 0 0">${esc(t("الدفع عند الاستلام يتوفر للطلبات من {amount} فأكثر.", { amount: ATHR.trimZeros(local(codHidden)) }))}</p>` : ""}
                            <div id="payExtra"></div>
                        </div>
                    </div>
                    <aside>
                        <div class="panel">
                            <h2>${esc(t("ملخص الطلب"))}</h2>
                            <div id="couponBox"></div>
                            <div id="checkoutSummary"></div>
                            <div class="cart-actions">
                                <button class="btn btn-primary btn-block" type="submit" id="placeOrder"${delivery.length && payments.length ? "" : " disabled"}>${esc(gift ? t("تأكيد طلب الهدية") : t("تأكيد الطلب"))}</button>
                                <a class="link-btn center" href="${BASE}cart/">${esc(t("رجوع للسلة"))}</a>
                            </div>
                            <div class="err" id="formErr" role="alert"></div>
                            ${V.trust(v())}
                        </div>
                    </aside>
                </form>
            </div>`;

        renderAddressField(saved);
        renderPayExtra();
        renderCouponBox();
        updateCheckoutSummary();
    }

    function isGiftForm() {
        return $('#checkoutForm input[name="gift"]:checked')?.value === "1";
    }

    function selectedDelivery() {
        const id = $('input[name="delivery"]:checked')?.value;
        return ATHR.deliveriesFor(C(), S.country).find((d) => d.id === id);
    }

    function selectedPayment() {
        const id = $('input[name="payment"]:checked')?.value;
        return ATHR.paymentsFor(C(), S.country, computeCart().afterDiscount).find((p) => p.id === id);
    }

    function renderAddressField(saved = {}) {
        const box = $("#addressField");
        if (!box) return;
        // عُمان: نكتفي بالولاية، والعنوان لباقي دول الخليج
        if (S.country === "OM") { box.innerHTML = ""; return; }
        const d = selectedDelivery();
        const isOffice = d && d.type === "office";
        const current = box.querySelector("textarea, input")?.value;
        const value = current ?? (isOffice ? saved.office : saved.address) ?? "";
        const gift = isGiftForm();
        box.innerHTML = isOffice
            ? field("office", gift ? t("المكتب الذي يستلم منه المُهدى إليه") : t("اسم المكتب"), `<input class="input" name="office" value="${esc(value)}" placeholder="${esc(t("مثال: مكتب جيناكم - السيب"))}">`)
            : field("address", gift ? t("عنوان المُهدى إليه") : t("العنوان"), `<textarea class="input" name="address" rows="2" autocomplete="${gift ? "off" : "street-address"}" placeholder="${esc(t("المنطقة، رقم البيت أو أقرب معلم"))}">${esc(value)}</textarea>`);
    }

    function bankRows(p) {
        const b = p.bank || {};
        const rows = [
            [t("الرقم المفعّل للتحويل"), b.number],
            [t("اسم البنك"), ATHR.isEn() && /صحار الدولي/.test(b.bank || "") ? "Sohar International" : b.bank],
            [t("اسم صاحب الحساب"), b.holder],
            [t("رقم الحساب"), b.account],
            [t("رمز SWIFT"), b.swift],
            ["IBAN", b.iban]
        ].filter(([, value]) => value && String(value).trim());
        const hasAccount = [b.number, b.account, b.iban].some((value) => value && String(value).trim());
        if (!hasAccount) return `<p class="muted" style="margin:10px 0 0">${esc(t("نرسل لك بيانات الحساب للتحويل عبر واتساب بعد إرسال الطلب."))}</p>`;
        return `<div class="bank">${rows.map(([label, value]) => `
            <div class="bank-row"><div><small>${label}</small><strong>${esc(value)}</strong></div>
            <button class="copy" type="button" data-copy="${esc(value)}">${esc(t("نسخ"))}</button></div>`).join("")}</div>`;
    }

    function renderPayExtra() {
        const box = $("#payExtra");
        if (!box) return;
        const p = selectedPayment();
        if (p && p.type === "bank") box.innerHTML = bankRows(p);
        else if (p && p.type === "online") box.innerHTML = `<p class="muted" style="margin:10px 0 0">${esc(t("بعد تأكيد الطلب يظهر لك زر الانتقال لصفحة الدفع."))}</p>`;
        else if (p && p.type === "cod" && isGiftForm()) box.innerHTML = `<p class="muted gift-cod" style="margin:10px 0 0">${esc(t("بالدفع عند الاستلام يُدفع المبلغ عند تسليم الهدية. لتكون مفاجأة كاملة اختر الدفع المسبق."))}</p>`;
        else box.innerHTML = "";
    }

    function checkoutTotals() {
        const totals = computeCart();
        const d = selectedDelivery() || ATHR.deliveriesFor(C(), S.country)[0];
        const shipping = ATHR.shippingFor(d, totals.lines, C());
        const coupon = C().sales.coupons === false ? null : S.coupon;
        const eff = ATHR.couponEffect(coupon, totals.afterDiscount, totals);
        const freeWanted = totals.freeShipping || eff.freeShip;
        // بعد الحد: المكتب مجاني، والبيت بالسعر المخفّض (مثل 1 ر.ع)
        const ship = freeWanted ? ATHR.shipAfterFree(C(), d, shipping.cost) : shipping.cost;
        return {
            ...totals, ship, kg: ship === shipping.cost ? shipping.kg : 0, delivery: d,
            freeMissed: freeWanted && ship > 0, shipFull: shipping.cost,
            coupon: coupon && coupon.code ? coupon : null, couponAmount: eff.amount, couponFree: eff.freeShip, couponShort: eff.short, couponReason: eff.reason,
            total: Math.round((totals.afterDiscount - eff.amount + ship) * 1000) / 1000
        };
    }

    function updateCheckoutSummary() {
        const box = $("#checkoutSummary");
        if (!box) return;
        const tt = checkoutTotals();
        if (!tt.lines.length) {
            navigate(`${BASE}cart/`, { replace: true });
            return;
        }
        $$("[data-ship-price]").forEach((el) => {
            const d = ATHR.deliveriesFor(C(), S.country).find((x) => x.id === el.dataset.shipPrice);
            const s = ATHR.shippingFor(d, tt.lines, C());
            const cost = tt.freeShipping || tt.couponFree ? ATHR.shipAfterFree(C(), d, s.cost) : s.cost;
            el.innerHTML = !(cost > 0) ? esc(t("مجاني")) : cost < s.cost ? `<s>${money(s.cost)}</s> ${money(cost)}` : money(cost);
        });
        const html = `<div class="rows">
            ${tt.lines.map((l) => `<div class="row"><span>${esc(V.label(v(), l.product))} × ${l.qty}</span><span>${money(l.total)}</span></div>`).join("")}
            ${tt.discount > 0 ? `<div class="row ok"><span>${esc(ATHR.discountName(tt))}</span><span>-${money(tt.discount)}</span></div>` : ""}
            ${tt.couponAmount > 0 ? `<div class="row ok"><span>🎟️ ${esc(t("كود {code}", { code: tt.coupon.code }))}</span><span>-${money(tt.couponAmount)}</span></div>` : ""}
            <div class="row"><span>${esc(tt.kg ? t("التوصيل ({kg} كيلو تقريبًا)", { kg: tt.kg }) : t("التوصيل"))}</span><span>${tt.ship > 0 ? money(tt.ship) : esc(t("مجاني"))}</span></div>
            <div class="row total"><span>${esc(t("الإجمالي"))}</span><span>${money(tt.total)}</span></div>
            ${isBase() ? "" : `<div class="row muted"><span>${esc(t("بعملتك تقريبًا"))}</span><span>≈ ${local(tt.total)}</span></div>`}
            ${ATHR.pointsFor(tt.total - tt.ship, C()) > 0 ? `<div class="row pts"><span>⭐ ${esc(t("نقاط الولاء من هذا الطلب"))}</span><span>+${ATHR.pointsFor(tt.total - tt.ship, C())}</span></div>` : ""}
            ${tt.kg ? `<p class="muted small" style="margin:4px 0 0">${esc(t("سعر التوصيل حسب الوزن التقريبي، ونؤكد لك الوزن النهائي قبل الشحن."))}</p>` : ""}
            ${tt.freeMissed ? `<p class="free-miss">💡 ${esc(tt.ship < tt.shipFull
                ? t("وصلت للحد: التوصيل للبيت صار بـ{home} بدل {full}، والاستلام من المكتب مجاني.", { home: money(tt.ship), full: money(tt.shipFull) })
                : t("التوصيل المجاني للاستلام من المكتب فقط. اختر المكتب ويصير التوصيل مجاني."))}</p>` : ""}
        </div>`;
        box.innerHTML = html;
        if (S.coupon && $("#couponBox .coupon-on")) renderCouponBox();
        const m = $("#checkoutSummaryM");
        if (m) m.innerHTML = html;
        const mt = $("#sumMobileTotal");
        if (mt) mt.textContent = money(tt.total);
        renderBuyBar();
    }

    function validateCheckout(form) {
        const cfg = C();
        const values = Object.fromEntries(new FormData(form).entries());
        const errors = {};
        const isOm = S.country === "OM";
        const gift = giftOn() && values.gift === "1";
        const senderCode = gift && values.sender_country ? values.sender_country : S.country;
        const name = "";
        const phone = ATHR.parsePhone(values.phone, senderCode);
        const giftPhone = gift ? ATHR.parsePhone(values.gift_phone, S.country) : null;
        const d = selectedDelivery();
        const p = selectedPayment();

        if (!phone.valid) errors.phone = t("اكتب رقم {country} الصحيح: {hint}.", { country: L(ATHR.country(cfg, senderCode), "name"), hint: L(phone.rule, "hint") });
        if (gift) {
            if (ATHR.giftGendersOn(cfg) && !ATHR.GIFT_FOR.includes(values.gift_for)) errors.gift_for = t("اختر: الهدية لولد أو لبنت.");
            if (!giftPhone.valid) errors.gift_phone = t("اكتب رقم المُهدى إليه الصحيح: {hint}.", { hint: L(giftPhone.rule, "hint") });
            else if (phone.valid && ATHR.storePhone(giftPhone.local, S.country, "XX") === ATHR.storePhone(phone.local, senderCode, "XX")) errors.gift_phone = t("رقم المُهدى إليه نفس رقمك. اكتب رقم الشخص الذي ستصله الهدية.");
            if (values.gift_from !== "anon" && String(values.gift_sender || "").trim().length < 2) errors.gift_sender = t("اكتب اسمك، أو اختر «مجهول».");
            if (values.gift_occasion === "custom" && cfg.gift.custom_occasion !== false && ATHR.cleanOccasion(values.gift_occasion_text).length < 2) errors.gift_occasion_text = t("اكتب اسم المناسبة، مثل: عيد الأم.");
        }
        if (!isOm && !String(values.gov || "").trim()) errors.gov = t("اكتب المدينة.");
        if (isOm && (gift || (cfg.order.show_wilaya && cfg.order.wilaya_required)) && !String(values.wilaya || "").trim()) errors.wilaya = gift ? t("اكتب ولاية المُهدى إليه.") : t("اكتب الولاية.");
        if (!d) errors.delivery = t("اختر طريقة التوصيل.");
        else if (isOm) { /* عُمان: الولاية تكفي، بدون عنوان */ }
        else if (d.type === "office") {
            if (String(values.office || "").trim().length < 3) errors.office = t("اكتب اسم المكتب (3 أحرف على الأقل).");
        } else if (String(values.address || "").trim().length < 6) errors.address = gift ? t("اكتب عنوان المُهدى إليه بوضوح (6 أحرف على الأقل).") : t("اكتب عنوانك بوضوح (6 أحرف على الأقل).");
        if (!p) errors.payment = t("اختر طريقة الدفع.");

        $$("[data-err]", form).forEach((el) => { el.textContent = ""; });
        $$(".field.invalid", form).forEach((el) => el.classList.remove("invalid"));
        Object.entries(errors).forEach(([k, message]) => {
            const err = form.querySelector(`[data-err="${k}"]`);
            if (err) {
                err.textContent = message;
                err.closest(".field")?.classList.add("invalid");
            }
        });
        const keys = Object.keys(errors);
        $("#formErr").textContent = keys.length ? (errors.delivery || errors.payment || t("راجع الخانات المظللة بالأحمر.")) : "";
        if (keys.length) {
            // أول خانة فيها خطأ، ونفضّل خانة الكتابة فيها (مثل اسم المناسبة) على أزرار الاختيار
            const first = $$(".field.invalid", form).map((f) => f.querySelector(".input") || f.querySelector("input[type=radio]")).find(Boolean);
            if (first) {
                first.focus({ preventScroll: true });
                first.scrollIntoView({ block: "center" });
            }
        }
        return keys.length ? null : { values, name, phone, d, p, gift, senderCode, giftPhone };
    }

    let placing = false;

    async function placeOrder(form) {
        if (placing) return;
        track("csubmit");
        const ok = validateCheckout(form);
        if (!ok) { track("cerr"); return; }
        placing = true;
        try {
            await submitOrder(ok);
        } catch (error) {
            const button = $("#placeOrder");
            if (button) {
                button.disabled = false;
                button.textContent = t("تأكيد الطلب");
            }
            if (error && error.stock) {
                const msg = error.stock.left > 0
                    ? t("«{name}» المتوفر منه {n} فقط الآن، عدّلنا الكمية في سلتك.", { name: error.stock.name, n: error.stock.left })
                    : t("«{name}» نفد من المخزون للتو، حذفناه من سلتك.", { name: error.stock.name });
                const err = $("#formErr");
                if (err) err.textContent = msg;
                toast(msg);
                // نحدّث المنتجات والسلة حسب المخزون الجديد
                ATHR.store.reload().then(() => {
                    getCart().items.forEach((i) => { if (i.qty > maxFor(i.id) || productById(i.id)?.is_available === false) setQty(i.id, productById(i.id)?.is_available === false ? 0 : maxFor(i.id), { silent: true }); });
                    updateCartUI();
                    if (S.route.name === "checkout") updateCheckoutSummary();
                }).catch(() => {});
                return;
            }
            console.error("Order failed:", error);
            toast(t("تعذر إرسال الطلب. حاول مرة أخرى."));
        } finally {
            placing = false;
        }
    }

    async function submitOrder(ok) {
        const cfg = C();
        const { values, name, phone, d, p, gift, senderCode, giftPhone } = ok;
        const isOm = S.country === "OM";
        // مناسبة يكتبها الزبون بنفسه (مثل: عيد الأم)
        const customOcc = gift && values.gift_occasion === "custom" && cfg.gift.custom_occasion !== false ? ATHR.cleanOccasion(values.gift_occasion_text) : "";
        const tt = checkoutTotals();
        const button = $("#placeOrder");
        button.disabled = true;
        button.textContent = t("جاري تأكيد الطلب...");
        const channel = orderChannel();

        const order = {
            order_no: ATHR.newOrderNo(),
            ordered_at: new Date().toISOString(),
            source: "web",
            country: S.country,
            channel,
            cart_sid: cartSid(),
            campaign: campaignCode(),
            ...utmFields(),
            customer_name: gift && values.gift_from !== "anon" ? String(values.gift_sender || "").trim().replace(/\s+/g, " ").slice(0, 40) || null : null,
            phone: ATHR.storePhone(phone.local, senderCode, S.country),
            governorate: isOm ? null : String(values.gov || "").trim(),
            wilaya: isOm && (gift || cfg.order.show_wilaya) ? String(values.wilaya || "").trim() || null : null,
            address: isOm || d.type === "office" ? null : String(values.address || "").trim() || null,
            office: !isOm && d.type === "office" ? String(values.office || "").trim() || null : null,
            notes: cfg.order.show_notes ? String(values.notes || "").trim() || null : null,
            gift,
            gift_message: gift ? String(values.gift_message || "").trim().slice(0, 300) || null : null,
            gift_name: null,
            gift_phone: gift ? giftPhone.stored : null,
            gift_hide_price: gift && Boolean(values.gift_hide_price),
            gift_occasion: gift ? ATHR.giftOccasion(customOcc ? "custom" : values.gift_occasion === "custom" ? "other" : values.gift_occasion, cfg, customOcc).id : null,
            gift_occasion_text: customOcc || null,
            gift_for: gift && ATHR.giftGendersOn(cfg) && ATHR.GIFT_FOR.includes(values.gift_for) ? values.gift_for : null,
            // رمز الرابط المختصر لبطاقة الإهداء (roa-om.com/g/الرمز)
            gift_code: gift && cfg.sales.gift_card !== false ? ATHR.newGiftKey() : null,
            marketing_ok: Boolean(values.marketing_ok),
            delivery_name: d.name,
            delivery_type: d.type === "office" ? "office" : "home",
            delivery_price: tt.ship,
            payment_name: p.name,
            payment_type: ["cod", "bank", "online", "other"].includes(p.type) ? p.type : "other",
            items: tt.lines.map((l) => ({
                id: l.product.id,
                name: l.product.name,
                color: colorById(l.product.color_id)?.name || null,
                label: ATHR.productLabel(l.product, cfg),
                qty: l.qty,
                price: Number(l.product.price),
                total: l.total
            })),
            subtotal: tt.subtotal,
            discount: tt.discount,
            discount_label: tt.discount > 0 ? tt.discountLabel : null,
            coupon: tt.coupon ? tt.coupon.code : null,
            coupon_discount: tt.couponAmount || 0,
            total: tt.total
        };

        let saved = false;
        let netRetried = false;
        let lastFail = "other";
        for (let attempt = 0; attempt < 4 && !saved; attempt++) {
            try {
                await rest("orders", { method: "POST", body: order, timeout: 15000 });
                saved = true;
            } catch (error) {
                if (String(error.code) === "23505" || error.status === 409) {
                    // لو سبق وأعدنا المحاولة بسبب انقطاع، فالأرجح أن الطلب انحفظ فعلاً والرد ضاع: لا نكرره
                    if (netRetried) { saved = true; break; }
                    order.order_no = ATHR.newOrderNo();
                    if (order.gift_code) order.gift_code = ATHR.newGiftKey();
                } else if (/^athr: stock\|/.test(String(error.message || ""))) {
                    // الكمية نفدت أثناء الطلب: نوقف ونخبر الزبون بدل إرسال طلب لا يمكن تجهيزه
                    const [, name, left] = String(error.message).split("|");
                    const stockError = new Error("stock");
                    stockError.stock = { name, left: Number(left) || 0 };
                    throw stockError;
                } else if (!error.status) {
                    // انقطاع/بطء شبكة (شائع داخل متصفح إنستغرام): نعيد المحاولة بنفس رقم الطلب
                    lastFail = error.name === "AbortError" ? "timeout" : "net";
                    netRetried = true;
                    console.warn("Order save retry:", error);
                    await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
                } else {
                    lastFail = "http";
                    console.warn("Order save failed:", error);
                    break;
                }
            }
        }
        if (!saved) {
            queueOrder(order);
            sendBeacon("orderfail:" + lastFail);
        }

        if (cfg.sales.remember_customer) {
            // في الهدية نحفظ اسمك ورقمك فقط، ويبقى عنوانك السابق كما هو
            const prev = storage.get(KEYS.customer, null) || {};
            storage.set(KEYS.customer, gift
                ? { ...prev, name: "", marketing_ok: Boolean(values.marketing_ok), country: senderCode, phone: senderCode === "OM" ? phone.local : "", phoneLocal: phone.local, ...(prev.country && prev.country !== senderCode ? { gov: "", wilaya: "", address: "", office: "" } : {}) }
                : {
                    name: "", marketing_ok: Boolean(values.marketing_ok), country: S.country, phone: isOm ? phone.local : "", phoneLocal: phone.local,
                    gov: isOm ? "" : values.gov, wilaya: values.wilaya || "", address: values.address || "", office: values.office || "",
                    delivery: d.id, payment: p.id
                });
        }
        locStash.self = null;
        locStash.gift = null;
        giftEnd();
        // نقاطي: نحفظ الرقم ورقم الطلب على الجهاز حتى تظهر النقاط مباشرة
        if (saved && ATHR.loyaltyOn(cfg)) {
            storage.set(KEYS.points, { ph: ATHR.customerWhatsapp(order.phone, order.country || "OM"), no: order.order_no, local: phone.local });
            PTS.data = null;
        }

        if (saved) track("order");
        if (saved) purchaseOnce(order, tt.lines);
        // الرابط المختصر يعمل بعد حفظ الطلب فقط؛ إذا لم يُحفظ نستخدم رابط البطاقة الكامل
        const message = orderMessage({ ...order, ship_kg: tt.kg, ...(saved ? {} : { gift_code: null }) });
        storage.set(KEYS.lastOrder, { order, message, payment: p, saved });
        placing = false;
        history.pushState({}, "", `${BASE}done/?no=${encodeURIComponent(order.order_no)}`);
        storage.set(KEYS.cart, { items: [], updated: Date.now() });
        storage.set(SID_KEY, "");
        capCtx = null;
        render({ scroll: "top" });
        updateCartUI();
    }

    // =====================================================
    // THANK YOU
    // =====================================================

    function deliveryName(name) {
        const d = (C().order.delivery || []).find((x) => x.name === name);
        return d ? L(d, "name") : name;
    }

    // الرابط المختصر roa-om.com/g/الرمز: نجلب محتوى البطاقة من الطلب المحفوظ (الاسم والرسالة والمناسبة فقط)
    const giftKeyCache = new Map();
    async function renderGiftKey(k) {
        const view = $("#view");
        const show = (card) => {
            if (S.route.name !== "gift" || S.route.k !== k) return;
            view.innerHTML = V.giftPage(v(), card);
        };
        if (giftKeyCache.has(k)) { show(giftKeyCache.get(k)); return; }
        view.innerHTML = `<div class="wrap page-loading" aria-busy="true"><span class="spinner" aria-hidden="true"></span></div>`;
        let card = null;
        if (ATHR.GIFT_KEY_RE.test(k)) {
            for (let attempt = 0; attempt < 3 && !card; attempt++) {
                try {
                    const d = await rest("rpc/gift_card", { method: "POST", body: { k }, timeout: 10000 });
                    card = ATHR.giftFromData(d);
                    break;
                } catch (error) {
                    if (error.status) break;
                    await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
                }
            }
        }
        if (card) giftKeyCache.set(k, card);
        show(card);
    }

    // بطاقة الإهداء الرقمية بعد طلب الهدية: معاينة وإرسال للمُهدى إليه عبر واتساب
    function giftDoneHTML(order, code) {
        const cfg = C();
        if (!order.gift || cfg.sales.gift_card === false) return "";
        const occ = ATHR.giftOccasion(order.gift_occasion, cfg, order.gift_occasion_text);
        const cardUrl = new URL(ATHR.giftCardPath(order), location.origin).href;
        const from = String(order.customer_name || "").trim();
        const text = ATHR.giftWhatsApp({ to: order.gift_name, from, msg: order.gift_message, occasion: order.gift_occasion, occasionText: order.gift_occasion_text, link: cardUrl, store: ATHR.storeName(cfg), config: cfg });
        const wa = order.gift_phone ? ATHR.waLink(ATHR.customerWhatsapp(order.gift_phone, code), text) : "";
        const gf = ATHR.giftGendersOn(cfg) ? ATHR.giftFor(order.gift_for, cfg) : null;
        return `<div class="panel gift-done${gf ? ` gd-${gf.id}` : ""}"${gf ? ` style="--gd:${esc(gf.colors.box)};--gd-bg:${esc(gf.colors.bg)}"` : ""}>
            <div class="gd-card">
                <span class="gd-emoji" aria-hidden="true">${gf ? gf.emoji : occ.emoji}</span>
                <div><b>${esc(order.gift_name ? t("بطاقة إهداء لـ{name}", { name: order.gift_name }) : t("بطاقة الإهداء"))}${gf ? ` ${gf.heart}` : ""}</b><small>${esc(order.gift_message || L(occ, "title"))}</small></div>
            </div>
            ${wa ? `<a class="btn btn-wa btn-block" href="${esc(wa)}" target="_blank" rel="noopener">${V.waIcon()}${esc(order.gift_name ? t("أرسل البطاقة لـ{name} عبر واتساب", { name: order.gift_name }) : t("أرسل البطاقة للمُهدى إليه عبر واتساب"))}</a>` : ""}
            <div class="gd-row">
                <a class="link-btn" href="${esc(cardUrl)}" target="_blank" rel="noopener">${esc(t("معاينة البطاقة"))}</a>
                <button class="link-btn" type="button" data-copy="${esc(cardUrl)}">${esc(t("نسخ رابط البطاقة"))}</button>
            </div>
            <p class="muted small">${esc(t("أرسلها الآن، أو احتفظ بالرابط وأرسلها يوم وصول الهدية."))}</p>
        </div>`;
    }

    // ⭐ نقاط الولاء بعد الطلب
    function loyaltyDoneHTML(order) {
        const cfg = C();
        const pts = ATHR.pointsFor(Number(order.total) - Number(order.delivery_price || 0), cfg);
        if (!pts) return "";
        const ly = cfg.sales.loyalty;
        return `<div class="loyal-note"><span aria-hidden="true">⭐</span><div><b>${esc(t("تكسب {pts} من هذا الطلب", { pts: ATHR.pointsText(pts) }))}</b><small>${esc(t("تُضاف بعد استلام طلبك. كل {points} نقطة = خصم {value}، ونرسل لك الكود على واتساب.", { points: Number(ly.reward_points) || 50, value: money(Number(ly.reward_value) || 0) }))}</small><a class="loyal-link" href="${BASE}points/">${esc(t("شوف نقاطك"))} ${V.icon.side}</a></div></div>`;
    }

    // =====================================================
    // نقاطي: الزبون يشوف رصيد نقاطه وكم باقي على الخصم
    // (برقم جواله ورقم أحد طلباته حتى لا يشوف أحد نقاط غيره)
    // =====================================================
    const PTS = { data: null, key: "", editing: false, error: "", busy: false };

    function pointsCreds() {
        const saved = storage.get(KEYS.points, null);
        if (saved && saved.ph && saved.no) return saved;
        const last = storage.get(KEYS.lastOrder, null);
        if (last && last.saved && last.order && last.order.phone && last.order.order_no) {
            return { ph: ATHR.customerWhatsapp(last.order.phone, last.order.country || "OM"), no: last.order.order_no, auto: true };
        }
        return null;
    }

    function pointsHow(d) {
        const cfg = C();
        const ly = cfg.sales.loyalty || {};
        const per = Number((d && d.per_omr) || ly.per_omr) || 1;
        const need = Number((d && d.need) || ly.reward_points) || 50;
        const value = ATHR.trimZeros(money(Number((d && d.value) || ly.reward_value) || 0));
        return `<div class="panel pts-how">
            <h2>${esc(t("كيف تكسب النقاط؟"))}</h2>
            <ul>
                <li>${esc(t("كل 1 {cur} تشتري فيه = {pts} (بدون التوصيل)", { cur: ATHR.lang === "en" ? "OMR" : (cfg.order.currency || "ر.ع"), pts: ATHR.pointsText(per) }))}</li>
                <li>${esc(t("تنضاف النقاط بعد استلام طلبك"))}</li>
                <li>${esc(t("كل {need} نقطة = خصم {value}، نرسل لك الكود على واتساب", { need, value }))}</li>
            </ul>
        </div>`;
    }

    function pointsHead() {
        return `<div class="pts-head"><span class="pts-ico" aria-hidden="true">${V.icon.star}</span><h1>${esc(t("نقاطي"))}</h1></div>`;
    }

    function pointsFormHTML() {
        const cfg = C();
        const c = CC();
        const rule = ATHR.PHONE_RULES[c.code] || ATHR.PHONE_RULES.OM;
        const saved = storage.get(KEYS.points, null) || {};
        const cust = storage.get(KEYS.customer, null) || {};
        const local = saved.local || (cust.country === c.code ? cust.phoneLocal || "" : "");
        const last = storage.get(KEYS.lastOrder, null);
        const no = saved.no || (last && last.order ? last.order.order_no : "");
        return `<div class="wrap points-page">
            ${pointsHead()}
            <p class="pts-intro">${esc(t("اكتب رقم جوالك ورقم أي طلب سابق لك، ونعرض لك نقاطك."))}</p>
            <form class="panel pts-form" id="pointsForm" novalidate>
                ${field("ph", t("رقم الجوال"), `<span class="phone-wrap"><span class="dial" dir="ltr">+${c.dial}</span><input class="input" name="ph" type="tel" inputmode="numeric" autocomplete="tel-national" dir="ltr" placeholder="${rule.example}" value="${esc(local)}" required></span>`)}
                ${field("no", t("رقم الطلب"), `<input class="input" name="no" dir="ltr" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="RO-12345" value="${esc(no)}" required>`, esc(t("تلقاه في رسالة طلبك على واتساب.")))}
                <p class="err pts-err" id="ptsErr" role="alert">${esc(PTS.error)}</p>
                <button class="btn btn-primary btn-block" type="submit"${PTS.busy ? " disabled" : ""}>${esc(PTS.busy ? t("جاري البحث...") : t("اعرض نقاطي"))}</button>
            </form>
            ${pointsHow(null)}
        </div>`;
    }

    function pointsResultHTML(d) {
        const need = Math.max(1, Number(d.need) || 50);
        const pts = Math.max(0, Number(d.points) || 0);
        const value = ATHR.trimZeros(money(Number(d.value) || 0));
        const ready = pts >= need;
        const pct = Math.min(100, Math.round((pts / need) * 100));
        const left = Math.max(0, need - pts);
        const cp = d.coupon && d.coupon.code ? d.coupon : null;
        const ends = cp && cp.ends_at ? new Date(cp.ends_at).toLocaleDateString(ATHR.lang === "en" ? "en-GB" : "ar-OM-u-nu-latn", { day: "numeric", month: "long", timeZone: "Asia/Muscat" }) : "";
        return `<div class="wrap points-page">
            ${pointsHead()}
            <div class="panel pts-card">
                ${d.name ? `<p class="pts-hi">${esc(t("هلا {name}", { name: d.name }))}</p>` : ""}
                <div class="pts-big"><b>${pts}</b><span>${esc(t("رصيد نقاطك"))}</span></div>
                <div class="pts-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${need}" aria-valuenow="${Math.min(pts, need)}" aria-label="${esc(t("التقدم نحو الخصم"))}"><i style="width:${pct}%"></i></div>
                <div class="pts-scale"><span>0</span><span>${need}</span></div>
                <p class="pts-goal${ready || cp ? " ready" : ""}">${cp
                    ? esc(t("مكافأتك جاهزة! استخدم الكوبون تحت."))
                    : ready
                        ? esc(t("وصلت {need} نقطة! نرسل لك كوبون خصم {value} على واتساب.", { need, value }))
                        : esc(t("باقي {left} وتحصل على خصم {value}", { left: ATHR.pointsText(left), value }))}</p>
                ${Number(d.pending) > 0 ? `<p class="pts-pending">${esc(t("{pts} تنضاف لك بعد استلام طلبك الحالي", { pts: ATHR.pointsText(d.pending) }))}</p>` : ""}
                ${cp ? `<div class="pts-coupon">
                    <div><small>${esc(t("كوبونك جاهز"))}</small><b dir="ltr">${esc(cp.code)}</b><small>${esc(t("خصم {value}", { value: ATHR.trimZeros(money(Number(cp.value) || 0)) }))}${ends ? ` · ${esc(t("صالح حتى {date}", { date: ends }))}` : ""}</small></div>
                    <button class="btn btn-ghost btn-sm" type="button" data-copy="${esc(cp.code)}">${esc(t("نسخ"))}</button>
                </div><p class="pts-note">${esc(t("اكتبه في السلة عند طلبك القادم. يعمل برقمك فقط."))}</p>` : ""}
            </div>
            ${pointsHow(d)}
            <div class="pts-actions">
                <a class="btn btn-primary" href="${BASE}">${esc(t("تسوّق واكسب نقاط"))}</a>
                <button class="link-btn" type="button" data-points-change>${esc(t("مو رقمك؟ غيّره"))}</button>
            </div>
        </div>`;
    }

    function pointsOffHTML() {
        return `<div class="wrap empty page">${pointsHead()}<p>${esc(t("برنامج النقاط غير مفعّل حالياً."))}</p><a class="btn btn-primary" href="${BASE}">${esc(t("العودة للمتجر"))}</a></div>`;
    }

    function renderPoints() {
        const view = $("#view");
        if (!ATHR.loyaltyOn(C())) { view.innerHTML = pointsOffHTML(); return; }
        const creds = PTS.editing ? null : pointsCreds();
        const key = creds ? `${creds.ph}|${String(creds.no).toUpperCase()}` : "";
        if (creds && PTS.data && PTS.key === key) { view.innerHTML = pointsResultHTML(PTS.data); return; }
        if (creds && !PTS.busy) { lookupPoints(creds); return; }
        view.innerHTML = pointsFormHTML();
    }

    async function lookupPoints(creds, fromForm = false) {
        PTS.busy = true;
        PTS.error = "";
        if (!fromForm) $("#view").innerHTML = `<div class="wrap points-page">${pointsHead()}<div class="panel pts-card pts-loading">${esc(t("جاري تحميل نقاطك..."))}</div></div>`;
        else renderPointsForm();
        let data = null;
        try {
            data = await rest("rpc/loyalty_status", { method: "POST", body: { ph: creds.ph, ono: String(creds.no).trim().toUpperCase() }, timeout: 8000 });
        } catch (error) {
            console.warn("points:", error);
            PTS.busy = false;
            PTS.error = t("تعذّر الاتصال. حاول مرة ثانية.");
            if (S.route.name === "points") renderPointsForm();
            return;
        }
        PTS.busy = false;
        if (S.route.name !== "points") return;
        if (!data || data.enabled === false) { $("#view").innerHTML = pointsOffHTML(); return; }
        if (!data.ok) {
            if (creds.auto) storage.set(KEYS.points, null);
            PTS.editing = true;
            PTS.error = fromForm || !creds.auto ? t("ما لقينا طلب بهذا الرقم. تأكد من رقم الجوال ورقم الطلب.") : "";
            renderPointsForm();
            return;
        }
        storage.set(KEYS.points, { ph: creds.ph, no: String(creds.no).trim().toUpperCase(), local: creds.local || "" });
        PTS.data = data;
        PTS.key = `${creds.ph}|${String(creds.no).trim().toUpperCase()}`;
        PTS.editing = false;
        $("#view").innerHTML = pointsResultHTML(data);
    }

    function renderPointsForm() {
        $("#view").innerHTML = pointsFormHTML();
    }

    function submitPoints(form) {
        if (PTS.busy) return;
        const values = Object.fromEntries(new FormData(form).entries());
        const c = CC();
        const phone = ATHR.parsePhone(values.ph, c.code);
        const no = String(values.no || "").trim().toUpperCase().replace(/\s+/g, "");
        $$("[data-err]", form).forEach((el) => { el.textContent = ""; });
        $$(".field.invalid", form).forEach((el) => el.classList.remove("invalid"));
        const bad = (k, msg) => { const el = form.querySelector(`[data-err="${k}"]`); if (el) { el.textContent = msg; el.closest(".field").classList.add("invalid"); } };
        let ok = true;
        if (!phone.valid) { bad("ph", t("اكتب رقم {country} الصحيح: {hint}.", { country: L(c, "name"), hint: L(phone.rule, "hint") })); ok = false; }
        if (!/^[A-Z]{1,4}-[0-9A-Z]{3,10}$/.test(no)) { bad("no", t("اكتب رقم الطلب كما في رسالتك، مثل RO-12345.")); ok = false; }
        if (!ok) return;
        lookupPoints({ ph: c.dial + phone.local, no, local: phone.local }, true);
    }

    function renderDone(no) {
        const cfg = C();
        const last = storage.get(KEYS.lastOrder, null);
        if (!last || last.order.order_no !== no) {
            $("#view").innerHTML = `<div class="wrap empty page"><p>${esc(t("لا توجد تفاصيل لهذا الطلب على هذا الجهاز."))}</p><a class="btn btn-primary" href="${BASE}">${esc(t("العودة للمتجر"))}</a></div>`;
            return;
        }
        const { order, message, payment } = last;
        const wa = ATHR.isValidWhatsapp(cfg.order.whatsapp);
        const isOnline = payment && payment.type === "online" && ATHR.isUrl(payment.link);
        const code = order.country || "OM";
        $("#view").innerHTML = `
            <div class="wrap thanks">
                <div class="thanks-head">
                    <div class="check">${V.icon.check}</div>
                    <h1>${esc(order.customer_name ? t("شكرًا لك، {name}", { name: String(order.customer_name).split(" ")[0] }) : t("شكرًا لك!"))}</h1>
                    <span class="muted">${esc(t("رقم طلبك"))}</span>
                    <span class="order-no">${esc(order.order_no)}</span>
                </div>
                ${last.saved === false ? `<div class="panel unsaved-note" id="unsavedNote" role="alert"><b>${esc(t("طلبك لم يصل لمتجرنا بعد"))}</b><p>${esc(t("بسبب ضعف الاتصال لم نتمكن من تسجيل الطلب. أرسله الآن عبر واتساب بالزر أدناه حتى نؤكده معك، ونحاول إرساله تلقائياً أيضاً."))}</p></div>` : ""}
                <div class="step">
                    <p>${esc(t("الخطوة الأخيرة:"))} ${esc(fill(ct("texts.thanks_text")))}</p>
                    ${wa ? `<a class="btn btn-wa btn-block" href="${esc(ATHR.waLink(cfg.order.whatsapp, message))}" target="_blank" rel="noopener">${V.waIcon()}${esc(t("أرسل الطلب عبر واتساب"))}</a>` : ""}
                    ${isOnline ? `<a class="btn btn-primary btn-block" href="${esc(payment.link)}" target="_blank" rel="noopener">${esc(t("ادفع الآن ({amount})", { amount: money(order.total) }))}</a>` : ""}
                    ${payment && payment.type === "bank" ? `<div><p class="muted" style="font-weight:500">${esc(t("حوّل {amount}:", { amount: `${money(order.total)}${code === "OM" ? "" : ` (≈ ${ATHR.moneyIn(order.total, cfg, code)})`}` }))}</p>${bankRows(payment)}</div>` : ""}
                </div>
                ${giftDoneHTML(last.saved === false ? { ...order, gift_code: null } : order, code)}
                ${loyaltyDoneHTML(order)}
                <p class="muted" style="text-align:center"><a href="${ATHR.url.page("track", `o=${encodeURIComponent(order.order_no)}`)}">${esc(t("تتبع حالة طلبك"))}</a></p>
                <div class="panel">
                    <h2>${esc(t("ملخص الطلب"))}</h2>
                    <div class="rows">
                        ${order.items.map((it) => {
                            const p = productById(it.id);
                            return `<div class="row"><span>${esc(p ? V.label(v(), p) : it.label)} × ${it.qty}</span><span>${money(it.total)}</span></div>`;
                        }).join("")}
                        ${order.discount > 0 ? `<div class="row ok"><span>${esc(discountText(order.discount_label))}</span><span>-${money(order.discount)}</span></div>` : ""}
                        ${Number(order.coupon_discount) > 0 ? `<div class="row ok"><span>🎟️ ${esc(t("كود {code}", { code: order.coupon }))}</span><span>-${money(order.coupon_discount)}</span></div>` : ""}
                        <div class="row"><span>${esc(t("التوصيل ({name})", { name: deliveryName(order.delivery_name) }))}</span><span>${order.delivery_price > 0 ? money(order.delivery_price) : esc(t("مجاني"))}</span></div>
                        <div class="row total"><span>${esc(t("الإجمالي"))}</span><span>${money(order.total)}</span></div>
                        ${code === "OM" ? "" : `<div class="row muted"><span>${esc(t("بعملتك تقريبًا"))}</span><span>≈ ${ATHR.moneyIn(order.total, cfg, code)}</span></div>`}
                        <div class="row"><span class="muted">${esc(t("الدفع"))}</span><span>${esc(payment ? L(payment, "name") : order.payment_name)}</span></div>
                        <div class="row"><span class="muted">${esc(t("حالة الدفع"))}</span><span>${esc(t(ATHR.payStatusText(order.payment_type, "pending")))}</span></div>
                        ${order.office || order.address ? `<div class="row"><span class="muted">${esc(order.office ? t("المكتب") : t("العنوان"))}</span><span>${esc(order.office || order.address)}</span></div>`
                            : order.wilaya || order.governorate ? `<div class="row"><span class="muted">${esc(code === "OM" ? t("الولاية") : t("المدينة"))}</span><span>${esc(order.wilaya || order.governorate)}</span></div>` : ""}
                        ${order.gift && (order.gift_name || order.gift_phone) ? `<div class="row"><span class="muted">${esc(t("المُهدى إليه"))}</span><span>${order.gift_name ? `${esc(order.gift_name)} · ` : ""}<span dir="ltr">${esc(ATHR.phoneText(order.gift_phone, code))}</span></span></div>` : ""}
                        ${order.gift ? `<div class="row"><span class="muted">${esc(t("هدية"))}</span><span>${esc(order.gift_message || t("نعم"))}</span></div>` : ""}
                    </div>
                </div>
                <a class="btn btn-ghost" href="${BASE}">${esc(t("العودة للمتجر"))}</a>
            </div>`;
        if (last.saved === false) {
            // نعيد المحاولة الآن، وإن نجحت نخفي التنبيه ونسجّل أن الطلب وصل
            flushPendingOrders().then((sent) => {
                if (!sent.includes(order.order_no)) return;
                storage.set(KEYS.lastOrder, { ...last, saved: true });
                track("order");
                document.getElementById("unsavedNote")?.remove();
            }).catch(() => {});
        }
    }

    // =====================================================
    // REVIEW PAGE (تقييم العميل، يظهر بعد موافقتك)
    // =====================================================

    function renderReview(route, { sent = false } = {}) {
        const vv = v();
        if (sent) {
            $("#view").innerHTML = `<div class="wrap thanks">
                <div class="thanks-head"><div class="check">${V.icon.check}</div><h1>${esc(t("شكرًا لتقييمك"))}</h1>
                <p class="muted">${esc(t("يظهر تقييمك في المتجر بعد مراجعته. رأيك يساعد غيرك يختار."))}</p></div>
                <a class="btn btn-primary" href="${BASE}">${esc(t("العودة للمتجر"))}</a></div>`;
            return;
        }
        const chosen = route.p ? findProduct(route.p) : null;
        const saved = storage.get(KEYS.customer, null) || {};
        const last = storage.get(KEYS.lastOrder, null);
        const lo = last && last.order ? last.order : null;
        const orderNo = /^[A-Z]{1,4}-[0-9A-Z]{3,10}$/.test(route.o) ? route.o : (lo ? lo.order_no : "");
        const known = lo && lo.order_no === orderNo ? lo : null;
        const pool = known ? known.items.map((it) => productById(it.id)).filter(Boolean) : vv.products;
        const options = pool.map((p) => `<option value="${esc(p.id)}"${chosen && chosen.id === p.id ? " selected" : ""}>${esc(V.label(vv, p))}</option>`).join("");
        $("#view").innerHTML = `<div class="wrap page review-page">
            <h1>${esc(t("قيّم تجربتك مع {name}", { name: ATHR.storeName(C()) }))}</h1>
            <p class="muted">${esc(t("التقييم لمن استلم طلبه فقط، حتى تبقى التقييمات حقيقية. يظهر تقييمك بعد مراجعته."))}</p>
            ${chosen ? `<div class="review-product">${miniItem(chosen, { action: "none" })}</div>` : ""}
            <form class="panel form" id="reviewForm" novalidate>
                ${field("order_no", t("رقم الطلب"), `<input class="input" name="order_no" value="${esc(orderNo)}" placeholder="RO-12345" autocomplete="off" dir="ltr" maxlength="20">`)}
                ${field("phone", t("رقم الجوال المسجّل في الطلب"), `<input class="input" name="phone" type="tel" inputmode="tel" value="${esc(known ? known.phone || "" : "")}" autocomplete="tel" dir="ltr" maxlength="20">`)}
                ${field("product", t("المنتج"), `<select class="input" name="product"><option value="">${esc(t("تقييم عام للطلب"))}</option>${options}</select>`)}
                <fieldset class="rate-input" aria-label="${esc(t("التقييم"))}">
                    <legend>${esc(t("تقييمك"))}</legend>
                    ${[5, 4, 3, 2, 1].map((n) => `<input type="radio" name="rating" id="rate${n}" value="${n}"${n === 5 ? " checked" : ""}><label for="rate${n}" title="${esc(t("{r} من 5", { r: n }))}">★</label>`).join("")}
                </fieldset>
                ${field("name", t("اسمك"), `<input class="input" name="name" maxlength="60" value="${esc(saved.name ? saved.name.split(" ")[0] : "")}" autocomplete="given-name">`, esc(t("يظهر الاسم الأول فقط.")))}
                ${field("text", t("رأيك"), `<textarea class="input" name="text" rows="4" maxlength="1000" placeholder="${esc(t("كيف كانت الجودة والتغليف والتوصيل؟"))}"></textarea>`)}
                <p class="err" id="reviewErr" role="alert"></p>
                <button class="btn btn-primary btn-block" type="submit" id="reviewSend">${esc(t("إرسال التقييم"))}</button>
            </form>
        </div>`;
    }

    const REVIEW_ERR = {
        order_mismatch: "رقم الطلب أو الجوال غير مطابق.",
        not_delivered: "تقدر تقيّم بعد تسليم طلبك.",
        product_not_in_order: "هذا المنتج مو ضمن هذا الطلب.",
        duplicate: "سبق وقيّمت هذا المنتج لهذا الطلب. شكراً لك!",
        bad_input: "تأكد من الاسم والرأي (سطر على الأقل)."
    };

    async function sendReview(form) {
        const values = Object.fromEntries(new FormData(form).entries());
        const err = $("#reviewErr");
        const name = String(values.name || "").trim();
        const text = String(values.text || "").trim();
        const rating = Math.max(1, Math.min(5, Number(values.rating) || 5));
        if (name.length < 2) { err.textContent = t("اكتب اسمك (حرفان على الأقل)."); return; }
        if (text.length < 3) { err.textContent = t("اكتب رأيك في سطر على الأقل."); return; }
        if (!String(values.order_no || "").trim() || String(values.phone || "").replace(/\D/g, "").length < 8) { err.textContent = t("اكتب رقم الطلب ورقم الجوال المسجّل به."); return; }
        const btn = $("#reviewSend");
        btn.disabled = true;
        btn.textContent = t("جاري الإرسال...");
        try {
            const out = await rest("rpc/review_submit", {
                method: "POST",
                body: { p_order_no: String(values.order_no).trim().toUpperCase(), p_phone: String(values.phone).trim(), p_product: values.product || null, p_name: name.slice(0, 60), p_rating: rating, p_text: text.slice(0, 1000) }
            });
            if (out && out.error) {
                err.textContent = t(REVIEW_ERR[out.error] || "تعذر الإرسال، حاول مرة أخرى.");
                btn.disabled = false;
                btn.textContent = t("إرسال التقييم");
                return;
            }
            renderReview(S.route, { sent: true });
            window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        } catch (error) {
            console.warn("review failed");
            err.textContent = t("تعذر الإرسال. تأكد من الإنترنت وحاول مرة أخرى.");
            btn.disabled = false;
            btn.textContent = t("إرسال التقييم");
        }
    }

    // =====================================================
    // خدمة العملاء: تتبع الطلب، الدعم، الاستبدال
    // الحالات المعروضة هي حالات الطلب الفعلية في لوحة التحكم فقط (جديد / جاري التجهيز / تم التسليم)
    // =====================================================
    const TRACK_STEPS = [["new", "تم استلام الطلب"], ["preparing", "قيد التجهيز"], ["ready", "جاهز للشحن"], ["out", "خرج للتوصيل"], ["delivered", "تم التسليم"]];
    const STAGE_LABEL = { pending: "قيد التجهيز", ready: "جاهز للشحن", out: "خرج للتوصيل", delivered: "تم التسليم", failed: "تعذّر التسليم" };
    const TICKET_TYPES = { inquiry: "استفسار", issue: "مشكلة في الطلب", exchange: "طلب استبدال", return: "طلب استرجاع", feedback: "ملاحظات عن تجربة الشراء والتوصيل" };
    const TICKET_STATUS = { new: "تم الاستلام", in_progress: "قيد المعالجة", resolved: "تمت المعالجة", closed: "مغلقة" };
    const fmtDate = (x) => { try { return new Date(x).toLocaleDateString("ar-OM-u-nu-latn", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Muscat" }); } catch { return ""; } };

    function renderTrack(route) {
        const last = storage.get(KEYS.lastOrder, null);
        const lo = last && last.order ? last.order : null;
        const no = /^[A-Z]{1,4}-[0-9A-Z]{3,10}$/.test((route.o || "").toUpperCase()) ? route.o.toUpperCase() : (lo ? lo.order_no : "");
        const known = lo && lo.order_no === no ? lo : null;
        $("#view").innerHTML = `<div class="wrap page trk-page">
            <h1>${esc(t("تتبع طلبي"))}</h1>
            <p class="muted">${esc(t("اكتب رقم طلبك ورقم الجوال المسجّل به. تقدر تكتب رقم متابعة الدعم (SP-…) لمعرفة حالة طلب الدعم."))}</p>
            <form class="panel form" id="trackForm" novalidate>
                ${field("no", t("رقم الطلب أو رقم المتابعة"), `<input class="input" name="no" value="${esc(no)}" placeholder="RO-12345" dir="ltr" autocomplete="off" maxlength="20">`)}
                ${field("phone", t("رقم الجوال"), `<input class="input" name="phone" type="tel" inputmode="tel" value="${esc(known ? known.phone || "" : "")}" dir="ltr" autocomplete="tel" maxlength="20">`)}
                <p class="err" id="trackErr" role="alert"></p>
                <button class="btn btn-primary btn-block" type="submit" id="trackSend">${esc(t("عرض الحالة"))}</button>
            </form>
            <div id="trackOut"></div>
        </div>`;
    }

    function supportWaLink(text) {
        const cfg = C();
        return ATHR.isValidWhatsapp(cfg.order.whatsapp) ? ATHR.waLink(cfg.order.whatsapp, text) : "";
    }

    function ticketCard(x) {
        return `<div class="trk-ticket"><div class="trk-t-head"><b>${esc(x.ticket_no)}</b><span class="trk-badge s-${esc(x.status)}">${esc(t(TICKET_STATUS[x.status] || x.status))}</span></div>
            <span class="muted">${esc(t(TICKET_TYPES[x.type] || x.type))} · ${esc(fmtDate(x.created_at))}</span>
            ${x.public_reply ? `<p class="trk-reply">${esc(x.public_reply)}</p>` : ""}</div>`;
    }

    async function sendTrack(form) {
        const values = Object.fromEntries(new FormData(form).entries());
        const err = $("#trackErr");
        const out = $("#trackOut");
        const no = String(values.no || "").trim().toUpperCase();
        const phone = String(values.phone || "").trim();
        err.textContent = "";
        if (!no || phone.replace(/\D/g, "").length < 8) { err.textContent = t("اكتب رقم الطلب ورقم الجوال المسجّل به."); return; }
        const btn = $("#trackSend");
        btn.disabled = true;
        btn.textContent = t("جاري البحث...");
        try {
            if (/^SP-/.test(no)) {
                const x = await rest("rpc/support_status", { method: "POST", body: { p_ticket_no: no, p_phone: phone } });
                out.innerHTML = x ? `<div class="panel">${ticketCard(x)}${x.order_no ? `<p><a href="${ATHR.url.page("track", `o=${encodeURIComponent(x.order_no)}`)}">${esc(t("عرض الطلب {no}", { no: x.order_no }))}</a></p>` : ""}</div>` : `<div class="panel"><p>${esc(t("ما لقينا طلب بهذه البيانات. تأكد من الرقم والجوال."))}</p></div>`;
            } else {
                const o = await rest("rpc/order_track", { method: "POST", body: { p_no: no, p_phone: phone } });
                if (!o) {
                    out.innerHTML = `<div class="panel"><p>${esc(t("ما لقينا طلب بهذه البيانات. تأكد من رقم الطلب والجوال، أو تواصل معنا."))}</p>${supportWaLink(`مرحباً، أبي أستفسر عن طلب رقم ${no}`) ? `<a class="btn btn-wa btn-block" target="_blank" rel="noopener" href="${esc(supportWaLink(`مرحباً، أبي أستفسر عن طلب رقم ${no}`))}">${V.waIcon()}${esc(t("تواصل عبر واتساب"))}</a>` : ""}</div>`;
                } else {
                    const sh = o.shipment || null;
                    const known = ["new", "preparing", "delivered"].includes(o.status);
                    let idx = o.status === "delivered" ? 4 : o.status === "preparing" ? 1 : 0;
                    if (sh) idx = sh.stage === "delivered" ? 4 : sh.stage === "out" || sh.stage === "failed" ? 3 : sh.stage === "ready" ? 2 : Math.max(idx, o.status === "new" ? 0 : 1);
                    const failed = sh && sh.stage === "failed";
                    const shipBox = sh ? `<div class="trk-ship">
                            ${sh.carrier ? `<div class="row"><span>${esc(t("شركة التوصيل"))}</span><b>${esc(sh.carrier)}</b></div>` : ""}
                            ${sh.tracking_no ? `<div class="row"><span>${esc(t("رقم التتبع"))}</span><b dir="ltr">${esc(sh.tracking_no)}</b></div>` : ""}
                            ${failed ? `<p class="err">${esc(t("تعذّر التسليم"))}${sh.public_note ? `: ${esc(sh.public_note)}` : ""}. ${esc(t("تواصل معنا لترتيب موعد جديد."))}</p>` : sh.public_note ? `<p class="muted">${esc(sh.public_note)}</p>` : ""}
                            ${(sh.history || []).length ? `<ul class="trk-hist">${sh.history.map((h) => `<li><span>${esc(t(STAGE_LABEL[h.stage] || h.stage))}</span><small>${esc(fmtDate(h.at))}</small></li>`).join("")}</ul>` : ""}
                        </div>` : "";
                    out.innerHTML = `<div class="panel trk-card">
                        <div class="trk-head"><div><span class="muted">${esc(t("رقم الطلب"))}</span><b class="order-no">${esc(o.order_no)}</b></div><span class="muted">${esc(fmtDate(o.created_at))}</span></div>
                        ${known ? `<ol class="trk-steps">${TRACK_STEPS.map(([k, label], i) => `<li class="${i < idx ? "done" : i === idx ? "now" : ""}${failed && i === idx ? " bad" : ""}"><span class="dot"></span><span>${esc(t(failed && i === idx ? "تعذّر التسليم" : label))}</span></li>`).join("")}</ol>` : `<p>${esc(t("حالة الطلب غير متاحة حالياً. تواصل معنا للتأكد."))}</p>`}
                        ${shipBox}
                        <div class="rows">${(o.items || []).map((it) => `<div class="row"><span>${esc(it.name)} × ${Number(it.qty) || 1}</span></div>`).join("")}
                            <div class="row"><span>${esc(t("الإجمالي"))}</span><b>${money(o.total)}</b></div>
                            ${o.delivery_name ? `<div class="row"><span>${esc(t("التوصيل"))}</span><span>${esc(o.delivery_name)}</span></div>` : ""}
                            ${o.payment_name ? `<div class="row"><span>${esc(t("الدفع"))}</span><span>${esc(o.payment_name)}</span></div>` : ""}
                            ${o.payment_status ? `<div class="row"><span>${esc(t("حالة الدفع"))}</span><b>${esc(t(ATHR.payStatusText(o.payment_type, o.payment_status)))}</b></div>` : ""}
                            ${o.has_invoice ? `<button class="btn btn-ghost" type="button" id="trkInv" data-no="${esc(o.order_no)}">${esc(t("عرض الفاتورة"))}</button>` : ""}</div>
                        ${(o.tickets || []).length ? `<h2>${esc(t("طلبات الدعم لهذا الطلب"))}</h2>${o.tickets.map(ticketCard).join("")}` : ""}
                        <div class="trk-actions">
                            <a class="btn btn-primary" href="${ATHR.url.page("support", `o=${encodeURIComponent(o.order_no)}&t=issue`)}">${esc(t("أبلغ عن مشكلة"))}</a>
                            <a class="btn btn-ghost" href="${ATHR.url.page("support", `o=${encodeURIComponent(o.order_no)}&t=exchange`)}">${esc(t("استبدال أو استرجاع"))}</a>
                            ${o.status === "delivered" ? `<a class="btn btn-ghost" href="${ATHR.url.page("review", `o=${encodeURIComponent(o.order_no)}`)}">${esc(t("قيّم تجربتك"))}</a>` : ""}
                            ${supportWaLink(`مرحباً، استفسار عن طلب رقم ${o.order_no}`) ? `<a class="btn btn-wa" target="_blank" rel="noopener" href="${esc(supportWaLink(`مرحباً، استفسار عن طلب رقم ${o.order_no}`))}">${V.waIcon()}${esc(t("واتساب"))}</a>` : ""}
                        </div></div>`;
                    const ib = $("#trkInv");
                    if (ib) ib.addEventListener("click", async () => {
                        ib.disabled = true;
                        try {
                            const iv = await rest("rpc/invoice_get", { method: "POST", body: { p_no: no, p_phone: phone } });
                            if (iv) document.body.insertAdjacentHTML("beforeend", ATHR.invoiceHtml(iv, ATHR.storeName(C())));
                            else err.textContent = t("تعذّر عرض الفاتورة الآن.");
                        } catch { err.textContent = t("تعذّر عرض الفاتورة الآن."); }
                        ib.disabled = false;
                    });
                }
            }
        } catch (error) {
            console.warn("track failed");
            err.textContent = t("تعذر الاتصال. حاول مرة أخرى بعد قليل.");
        }
        btn.disabled = false;
        btn.textContent = t("عرض الحالة");
    }

    function renderSupport(route, { ticket = null } = {}) {
        const cfg = C();
        if (ticket) {
            const msg = `مرحباً، قدّمت طلب دعم رقم ${ticket.no}${ticket.order ? ` بخصوص الطلب ${ticket.order}` : ""}`;
            $("#view").innerHTML = `<div class="wrap thanks">
                <div class="thanks-head"><div class="check">${V.icon.check}</div><h1>${esc(t("وصلنا طلبك"))}</h1>
                <span class="muted">${esc(t("رقم المتابعة"))}</span><span class="order-no">${esc(ticket.no)}</span>
                <p class="muted">${esc(t("احتفظ بالرقم. تقدر تتابع حالة طلبك من «تتبع طلبي» بالرقم وجوالك."))}</p></div>
                ${supportWaLink(msg) ? `<a class="btn btn-wa btn-block" target="_blank" rel="noopener" href="${esc(supportWaLink(msg))}">${V.waIcon()}${esc(t("أرسل الرقم لنا عبر واتساب"))}</a>` : ""}
                <a class="btn btn-primary btn-block" href="${ATHR.url.page("track")}">${esc(t("تتبع طلبي"))}</a>
                <a class="btn btn-ghost btn-block" href="${BASE}">${esc(t("العودة للمتجر"))}</a></div>`;
            return;
        }
        const last = storage.get(KEYS.lastOrder, null);
        const lo = last && last.order ? last.order : null;
        const saved = storage.get(KEYS.customer, null) || {};
        const no = /^[A-Z]{1,4}-[0-9A-Z]{3,10}$/.test((route.o || "").toUpperCase()) ? route.o.toUpperCase() : (lo ? lo.order_no : "");
        const known = lo && lo.order_no === no ? lo : null;
        const type = TICKET_TYPES[route.t] ? route.t : "inquiry";
        $("#view").innerHTML = `<div class="wrap page trk-page">
            <h1>${esc(t("الدعم والمساعدة"))}</h1>
            <p class="muted">${esc(t("اختر نوع طلبك واكتب التفاصيل، ونرد عليك. المشاكل والاستبدال تتطلب رقم الطلب."))}</p>
            <form class="panel form" id="supportForm" novalidate>
                ${field("type", t("نوع الطلب"), `<select class="input" name="type">${Object.entries(TICKET_TYPES).map(([k, l]) => `<option value="${k}"${k === type ? " selected" : ""}>${esc(t(l))}</option>`).join("")}</select>`)}
                ${field("order_no", t("رقم الطلب"), `<input class="input" name="order_no" value="${esc(no)}" placeholder="RO-12345" dir="ltr" autocomplete="off" maxlength="20">`, esc(t("اختياري للاستفسارات العامة")))}
                ${field("phone", t("رقم الجوال"), `<input class="input" name="phone" type="tel" inputmode="tel" value="${esc(known ? known.phone || "" : "")}" dir="ltr" autocomplete="tel" maxlength="20">`)}
                ${field("name", t("اسمك"), `<input class="input" name="name" maxlength="60" value="${esc(saved.name ? saved.name.split(" ")[0] : "")}" autocomplete="given-name">`)}
                ${field("message", t("التفاصيل"), `<textarea class="input" name="message" rows="5" maxlength="1500" placeholder="${esc(t("اشرح لنا باختصار، وإذا في تلف اذكر ذلك وجهّز صور المنتج."))}"></textarea>`)}
                <p class="err" id="supportErr" role="alert"></p>
                <button class="btn btn-primary btn-block" type="submit" id="supportSend">${esc(t("إرسال الطلب"))}</button>
            </form>
            ${ATHR.isValidWhatsapp(cfg.order.whatsapp) ? `<p class="muted" style="text-align:center">${esc(t("تفضّل واتساب؟"))} <a href="${esc(ATHR.waLink(cfg.order.whatsapp))}" target="_blank" rel="noopener">${esc(t("راسلنا مباشرة"))}</a></p>` : ""}
        </div>`;
    }

    const SUPPORT_ERR = {
        bad_phone: "اكتب رقم جوال صحيح.",
        bad_message: "اكتب التفاصيل (3 أحرف على الأقل).",
        order_required: "اكتب رقم الطلب لهذا النوع من الطلبات.",
        order_mismatch: "رقم الطلب أو الجوال غير مطابق.",
        too_many: "أرسلت طلبات كثيرة، حاول بعد ساعة أو راسلنا على واتساب."
    };

    async function sendSupport(form) {
        const values = Object.fromEntries(new FormData(form).entries());
        const err = $("#supportErr");
        const btn = $("#supportSend");
        err.textContent = "";
        btn.disabled = true;
        btn.textContent = t("جاري الإرسال...");
        try {
            const out = await rest("rpc/support_create", {
                method: "POST",
                body: { p_order_no: String(values.order_no || "").trim().toUpperCase() || null, p_phone: String(values.phone || "").trim(), p_name: String(values.name || "").trim().slice(0, 60), p_type: values.type, p_message: String(values.message || "").trim().slice(0, 1500) }
            });
            if (out && out.ticket_no) {
                renderSupport(S.route, { ticket: { no: out.ticket_no, order: String(values.order_no || "").trim().toUpperCase() } });
                window.scrollTo({ top: 0, left: 0, behavior: "instant" });
                return;
            }
            err.textContent = t(SUPPORT_ERR[out && out.error] || "تعذر الإرسال، حاول مرة أخرى.");
        } catch (error) {
            console.warn("support failed");
            err.textContent = t("تعذر الإرسال. تأكد من الإنترنت وحاول مرة أخرى.");
        }
        btn.disabled = false;
        btn.textContent = t("إرسال الطلب");
    }

    // =====================================================
    // SHEETS: menu, currency
    // =====================================================

    let lastFocus = null;

    function openSheet(html, { modal = false, label = "", kind = "" } = {}) {
        const sheet = $("#sheet");
        lastFocus = document.activeElement;
        sheet.className = `sheet${modal ? " modal" : ""}${kind ? ` sheet-${kind}` : ""}`;
        sheet.dataset.kind = kind;
        sheet.innerHTML = `<div class="sheet-backdrop" data-close-sheet></div><div class="sheet-panel" role="dialog" aria-modal="true" aria-label="${esc(label)}">${html}</div>`;
        sheet.hidden = false;
        document.body.classList.add("locked");
        setTimeout(() => sheet.querySelector(".close")?.focus(), 30);
    }

    function closeSheet() {
        const sheet = $("#sheet");
        if (sheet.hidden) return;
        sheet.hidden = true;
        sheet.innerHTML = "";
        sheet.dataset.kind = "";
        document.body.classList.remove("locked");
        if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
    }

    // قائمة النقاط الثلاث: أقسام تنفتح بسهم + اختصارات قليلة + حساباتنا
    let menuCatsOpen = false;

    function openMenu() {
        const cfg = C();
        const vv = v();
        const cats = vv.categories.filter((c) => vv.counts.get(c.id));
        const wa = ATHR.isValidWhatsapp(cfg.order.whatsapp);
        const multi = ATHR.countries(cfg).filter((c) => c.enabled).length > 1;
        const cur = CC();
        const chev = `<span class="mchev">${V.icon.side}</span>`;
        const row = (inner, { href = "", attrs = "", cls = "" } = {}) => href
            ? `<a class="mrow${cls}" href="${href}" ${attrs}>${inner}${chev}</a>`
            : `<button class="mrow${cls}" type="button" ${attrs}>${inner}${chev}</button>`;
        const ico = (svg, extra = "") => `<span class="mi${extra}">${svg}</span>`;
        const parts = [];
        if (cfg.contact.menu_show || S.isAdmin) {
            const main = [];
            if (cfg.contact.menu_home !== false) main.push(row(`${ico(V.icon.home)}<span class="ml">${esc(t("الصفحة الرئيسية"))}</span>`, { href: BASE }));
            if (cfg.sales.favorites !== false) main.push(row(`${ico(V.icon.heart, " fav")}<span class="ml">${esc(t("المفضلة"))}</span>${favIds().length ? `<small class="mval">${favIds().length}</small>` : ""}`, { href: `${BASE}fav/` }));
            if (ATHR.loyaltyOn(cfg)) main.push(row(`${ico(V.icon.star, " star")}<span class="ml">${esc(t("نقاطي"))}<small>${esc(t("رصيدك وكم باقي على الخصم"))}</small></span>${PTS.data ? `<small class="mval">${Number(PTS.data.points) || 0}</small>` : ""}`, { href: `${BASE}points/` }));
            if (cats.length) {
                main.push(`<button class="mrow" type="button" data-menu-cats aria-expanded="${menuCatsOpen}" aria-controls="menuCats">${ico(V.icon.grid)}<span class="ml">${esc(t("تسوّق حسب القسم"))}</span><small class="mval">${cats.length}</small><span class="mchev down">${V.icon.chevron}</span></button>
                    <div class="menu-cats" id="menuCats"${menuCatsOpen ? "" : " hidden"}>${cats.map((c) => {
                        const img = V.categoryImage(vv, c);
                        return `<a class="menu-cat" href="${ATHR.url.category(c)}"><span class="mc-img">${img ? `<img src="${esc(img)}" alt="" loading="lazy" width="40" height="40">` : ""}</span><span class="mc-name">${esc(V.cname(c))}</span><small class="mc-n">${vv.counts.get(c.id)}</small></a>`;
                    }).join("")}</div>`);
            }
            if (cfg.sales.gift_enabled) main.push(row(`${ico(V.icon.gift, " gift")}<span class="ml">${esc(t("أرسل هدية"))}<small>${esc(V.giftSub(vv))}</small></span>`, { attrs: "data-gift-start", cls: " mrow-gift" }));
            if (cfg.contact.policy_show) main.push(row(`${ico(V.icon.truck)}<span class="ml">${esc(t("التوصيل والدفع"))}</span>`, { href: `${BASE}shipping/` }));
            parts.push(`<div class="mgroup">${main.join("")}</div>`);

            const settings = [];
            if (multi) settings.push(row(`<span class="mi flag">${esc(cur.flag)}</span><span class="ml">${esc(t("الدولة والعملة"))}</span><small class="mval">${esc(ATHR.isEn() ? cur.currency : cur.symbol)}</small>`, { attrs: "data-open-currency" }));
            parts.push(`<p class="menu-label">${esc(t("الإعدادات"))}</p><div class="mgroup">${settings.join("")}</div>`);

            // آخر سطر: إنستغرام، تيك توك، واتساب (مع أيقوناتها)
            const follow = [];
            const socials = (cfg.texts.socials || []).filter((x) => ATHR.isUrl(x.url));
            const ig = socials.find((x) => /instagram\.com/i.test(x.url));
            const tt = socials.find((x) => /tiktok\.com/i.test(x.url));
            if (ig) follow.push(`<a class="mf ig" href="${esc(ig.url)}" target="_blank" rel="noopener">${V.icon.instagram}<span>${esc(t("إنستغرام"))}</span></a>`);
            if (tt) follow.push(`<a class="mf tt" href="${esc(tt.url)}" target="_blank" rel="noopener">${V.icon.tiktok}<span>${esc(t("تيك توك"))}</span></a>`);
            if (wa) follow.push(`<a class="mf wa" href="${esc(ATHR.waLink(cfg.order.whatsapp, fill(ct("contact.wa_float_msg"))))}" target="_blank" rel="noopener">${V.waIcon()}<span>${esc(t("واتساب"))}</span></a>`);
            const others = V.socials({ ...vv, cfg: { ...cfg, texts: { ...cfg.texts, socials: socials.filter((x) => x !== ig && x !== tt) } } }, "msoc");
            if (follow.length || others) parts.push(`<p class="menu-label">${esc(t("تابعنا وتواصل معنا"))}</p><div class="mfollow">${follow.join("")}</div>${others ? `<div class="menu-social">${others}</div>` : ""}`);
        }
        if (S.isAdmin) {
            parts.push(`<p class="menu-label">${esc(t("لك وحدك"))}</p>
                <div class="mgroup owner">
                    <a class="mrow" href="#admin" data-native><span class="ml">تعديل المتجر</span></a>
                    <a class="mrow" href="#orders" data-native><span class="ml">دفتر الطلبيات والتقييمات والأداء</span></a>
                </div>`);
        }
        const logo = cfg.logo_url ? `<span class="menu-logo${ATHR.logos(cfg).wide ? " wide" : ""}"><img src="${esc(V.asset(cfg.logo_url))}" alt="${esc(ATHR.storeName(cfg))}" height="26"></span>` : `<b>${esc(ATHR.storeName(cfg))}</b>`;
        openSheet(`
            <div class="sheet-head menu-head"><a class="menu-brand" href="${BASE}" aria-label="${esc(ATHR.storeName(cfg))}">${logo}</a><button class="close" type="button" data-close-sheet aria-label="${esc(t("إغلاق"))}">×</button></div>
            <nav class="menu" aria-label="${esc(t("القائمة"))}">${parts.join("")}</nav>`, { label: t("القائمة"), kind: "menu" });
    }

    function openCurrency() {
        const cfg = C();
        const countries = ATHR.countries(cfg).filter((c) => c.enabled);
        openSheet(`
            <div class="sheet-head"><h2>${esc(t("الدولة والعملة"))}</h2><button class="close" type="button" data-close-sheet aria-label="${esc(t("إغلاق"))}">×</button></div>
            <p class="muted" style="margin:0 0 10px">${esc(t("اختر دولتك لتظهر الأسعار بعملتها وطرق التوصيل والدفع المتاحة لك. الأسعار تقريبية، ويُحسب الطلب بالريال العماني."))}${ATHR.liveRates(cfg) ? ` ${esc(t("أسعار الصرف تُحدَّث تلقائياً كل يوم."))}` : ""}</p>
            <ul class="cur-list">
                ${countries.map((c) => `<li><button type="button" data-set-country="${c.code}" aria-pressed="${c.code === S.country}">
                    <span class="cur-flag" aria-hidden="true">${c.flag}</span>
                    <span class="cur-name"><b>${esc(c.name)}</b><small>${esc(c.currency_name)} (${esc(c.symbol)})</small></span>
                    <span class="cur-rate">${c.code === "OM" ? "" : `<bdi>${esc(ATHR.money(1, cfg).replace(/^1\.0+\s*/, "1 "))}</bdi> ≈ <bdi>${ATHR.moneyIn(1, cfg, c.code)}</bdi>`}</span>
                </button></li>`).join("")}
            </ul>`, { modal: true, label: t("الدولة والعملة") });
    }

    async function shareUrl(url, title, text) {
        if (navigator.share) {
            try {
                await navigator.share({ title, text, url });
                return;
            } catch (error) {
                if (error && error.name === "AbortError") return;
            }
        }
        copyText(url, t("نُسخ الرابط، الصقه في واتساب أو إنستغرام"));
    }

    // =====================================================
    // TRACKING (عدّاد بسيط للزيارات والطلبات بدون بيانات شخصية)
    // =====================================================

    const AUTH_KEY = (() => {
        try { return `sb-${new URL(API.url).hostname.split(".")[0]}-auth-token`; } catch { return ""; }
    })();

    // جهاز صاحب المتجر لا يُحتسب في الزيارات: إما مسجّل دخول للوحة، أو عليه علامة دائمة
    // (تُوضع تلقائياً عند أول دخول للوحة، أو بفتح الرابط roa-om.com/?notrack=1 ، ويلغيها ?notrack=0)
    const NOTRACK_KEY = "athr_notrack";
    try {
        const nt = new URLSearchParams(location.search).get("notrack");
        if (nt === "1") localStorage.setItem(NOTRACK_KEY, "1");
        else if (nt === "0") localStorage.removeItem(NOTRACK_KEY);
    } catch { /* اختياري */ }
    const ownerDevice = () => {
        try { return Boolean((AUTH_KEY && localStorage.getItem(AUTH_KEY)) || localStorage.getItem(NOTRACK_KEY) === "1"); } catch { return false; }
    };

    function detectChannel() {
        const params = new URLSearchParams(location.search);
        const src = (params.get("utm_source") || params.get("ref") || params.get("src") || (params.get("o") ? "offer" : "")).toLowerCase();
        const ref = (document.referrer || "").toLowerCase();
        const ua = (navigator.userAgent || "").toLowerCase();
        const test = (s) => {
            if (!s) return "";
            if (/instagram|(^|[^a-z])ig([^a-z]|$)/.test(s)) return "instagram";
            if (/tiktok|musical_ly|bytedance/.test(s)) return "tiktok";
            if (/whatsapp|wa\.me/.test(s)) return "whatsapp";
            if (/snapchat/.test(s)) return "snapchat";
            if (/facebook|fban|fbav|fb\.com/.test(s)) return "facebook";
            if (/google/.test(s)) return "google";
            if (/(^|\.|\/)x\.com|twitter|t\.co\//.test(s)) return "x";
            return "";
        };
        let ch = (/^offer/.test(src) ? "offer" : "") || test(src) || test(ref) || test(ua);
        if (!ch && src) ch = "other";
        if (!ch && ref && !ref.includes(location.host)) ch = "other";
        return ch || "direct";
    }

    function sessionChannel() {
        let ch = session.get(KEYS.channel);
        const params = new URLSearchParams(location.search);
        const tagged = ["utm_source", "ref", "src", "o"].some((k) => params.get(k));
        if (!ch || (tagged && ch === "direct")) {
            ch = detectChannel();
            session.set(KEYS.channel, ch);
            if (ch !== "direct") storage.set(KEYS.channelLast, { ch, t: Date.now() });
        }
        return ch;
    }

    // الطلب يُنسب لآخر مصدر خلال 7 أيام (مثلاً: رأى المنتج في إنستغرام ثم رجع مباشرة)
    function orderChannel() {
        const ch = sessionChannel();
        if (ch !== "direct") return ch;
        const last = storage.get(KEYS.channelLast, null);
        return last && Date.now() - last.t < 7 * 864e5 ? last.ch : "direct";
    }

    function trackingOff() {
        return S.preview || S.isAdmin || ownerDevice() || (navigator.webdriver && !window.__ATHR_TRACK_TEST);
    }

    // =====================================================
    // بكسل الإعلانات (Meta / TikTok): يعمل فقط إذا أضاف صاحب المتجر الرقم،
    // ولا يعمل على جهاز صاحب المتجر حتى لا تختلط زياراته بنتائج الإعلانات
    // =====================================================

    const PX = { meta: "", tiktok: "", ga4: "", gtm: "", on: false, lastUrl: "" };

    // موافقة التتبع: إن فعّلها صاحب المتجر لا تُحمَّل أدوات الطرف الثالث قبل قبول الزائر
    function consentOk() {
        const t = C().tracking || {};
        return !t.consent_required || storage.get(CONSENT_KEY, "") === "1";
    }
    function trackersConfigured() {
        const t = C().tracking || {};
        return Boolean(ATHR.metaPixelId(t.meta_pixel) || ATHR.tiktokPixelId(t.tiktok_pixel) || ATHR.ga4Id(t.ga4_id) || ATHR.gtmId(t.gtm_id));
    }
    function consentBar() {
        const t = C().tracking || {};
        if (!t.consent_required || !trackersConfigured() || trackingOff() || storage.get(CONSENT_KEY, "") !== "" || $("#consentBar")) return;
        const bar = document.createElement("div");
        bar.id = "consentBar";
        bar.className = "consent-bar";
        bar.setAttribute("role", "dialog");
        bar.innerHTML = `<p>${esc(ATHR.t("نستخدم أدوات قياس إعلانية لنعرف أي إعلان وصّلك للمتجر. هل توافق على ذلك؟"))}</p><div><button type="button" class="btn btn-primary" data-consent="1">${esc(ATHR.t("أوافق"))}</button><button type="button" class="btn btn-ghost" data-consent="0">${esc(ATHR.t("لا، شكراً"))}</button></div>`;
        document.body.appendChild(bar);
        bar.addEventListener("click", (e) => {
            const b = e.target.closest("[data-consent]");
            if (!b) return;
            storage.set(CONSENT_KEY, b.dataset.consent);
            bar.remove();
            if (b.dataset.consent === "1" && PX.route) { PX.lastUrl = ""; pixelRoute(PX.route); }
        });
    }

    function setupPixels() {
        if (PX.on) return;
        const t = C().tracking || {};
        const meta = ATHR.metaPixelId(t.meta_pixel);
        const tiktok = ATHR.tiktokPixelId(t.tiktok_pixel);
        const ga4 = ATHR.ga4Id(t.ga4_id);
        const gtm = ATHR.gtmId(t.gtm_id);
        if ((!meta && !tiktok && !ga4 && !gtm) || trackingOff()) return;
        if (!consentOk()) { consentBar(); return; }
        // إذا وُجد GTM نكتفي به (وGA4 يُضاف داخله) حتى لا يُحسب كل حدث مرتين
        Object.assign(PX, { meta, tiktok, ga4: gtm ? "" : ga4, gtm, on: true });
        try {
            window.dataLayer = window.dataLayer || [];
            if (gtm) {
                window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
                const sc = document.createElement("script");
                sc.async = true;
                sc.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm)}`;
                document.head.appendChild(sc);
            } else if (ga4) {
                window.gtag = function () { window.dataLayer.push(arguments); };
                window.gtag("js", new Date());
                window.gtag("config", ga4, { send_page_view: false });
                const sc = document.createElement("script");
                sc.async = true;
                sc.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`;
                document.head.appendChild(sc);
            }
            if (meta) {
                /* eslint-disable */
                !function (f, b, e, v, n, tt, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; tt = b.createElement(e); tt.async = !0; tt.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(tt, s); }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
                /* eslint-enable */
                window.fbq("init", meta);
            }
            if (tiktok) {
                /* eslint-disable */
                !function (w, d, t) { w.TiktokAnalyticsObject = t; var ttq = w[t] = w[t] || []; ttq.methods = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie", "holdConsent", "revokeConsent", "grantConsent"], ttq.setAndDefer = function (t, e) { t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))); }; }; for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]); ttq.instance = function (t) { for (var e = ttq._i[t] || [], n = 0; n < ttq.methods.length; n++) ttq.setAndDefer(e, ttq.methods[n]); return e; }, ttq.load = function (e, n) { var r = "https://analytics.tiktok.com/i18n/pixel/events.js", o = n && n.partner; ttq._i = ttq._i || {}, ttq._i[e] = [], ttq._i[e]._u = r, ttq._t = ttq._t || {}, ttq._t[e] = +new Date, ttq._o = ttq._o || {}, ttq._o[e] = n || {}; n = document.createElement("script"); n.type = "text/javascript", n.async = !0, n.src = r + "?sdkid=" + e + "&lib=" + t; e = document.getElementsByTagName("script")[0]; e.parentNode.insertBefore(n, e); }; }(window, document, "ttq");
                /* eslint-enable */
                window.ttq.load(tiktok);
            }
        } catch (error) {
            console.warn("Pixel setup failed:", error);
        }
    }

    // نفس البيانات بصيغة كل منصة. القيم بالدولار (المنصات تدعمه دائماً)
    function pixelSend(event, lines = [], { value, eventId, extra = {} } = {}) {
        if (!PX.on) return;
        const items = lines.filter((l) => l && l.product);
        const usd = ATHR.toUSD(value !== undefined ? value : items.reduce((sum, l) => sum + Number(l.product.price) * l.qty, 0));
        try {
            if (PX.meta && window.fbq) {
                const data = items.length ? { content_ids: items.map((l) => l.product.id), contents: items.map((l) => ({ id: l.product.id, quantity: l.qty })), content_type: "product", content_name: items.length === 1 ? items[0].product.name : undefined, num_items: items.reduce((n, l) => n + l.qty, 0), value: usd, currency: "USD", ...extra } : { ...extra };
                if (eventId) window.fbq("track", event, data, { eventID: eventId });
                else window.fbq("track", event, data);
            }
            if (PX.tiktok && window.ttq) {
                const data = items.length ? { contents: items.map((l) => ({ content_id: l.product.id, content_type: "product", content_name: l.product.name, quantity: l.qty, price: ATHR.toUSD(l.product.price) })), content_ids: items.map((l) => l.product.id), content_type: "product", value: usd, currency: "USD", ...extra } : { ...extra };
                if (eventId) window.ttq.track(event, data, { event_id: eventId });
                else window.ttq.track(event, data);
            }
            ecomSend(event, items, { value, eventId, extra });
        } catch (error) {
            console.warn("Pixel event failed:", error);
        }
    }

    // GA4 / GTM: أحداث التجارة الإلكترونية بالريال العماني OMR
    const GA_EVENTS = { ViewContent: "view_item", AddToCart: "add_to_cart", InitiateCheckout: "begin_checkout", Purchase: "purchase", Search: "search" };
    function ecomSend(event, items, { value, eventId, extra = {} } = {}) {
        const name = GA_EVENTS[event];
        if (!name || (!PX.ga4 && !PX.gtm)) return;
        const list = items.map((l) => ({ item_id: l.product.id, item_name: l.product.name, price: Number(l.product.price) || 0, quantity: Number(l.qty) || 1 }));
        const params = name === "search" ? { search_term: extra.search_string || "" } : { currency: "OMR", value: Number(value !== undefined ? value : list.reduce((s0, i) => s0 + i.price * i.quantity, 0)) || 0, items: list };
        if (name === "purchase") {
            params.transaction_id = eventId;
            if (extra.shipping !== undefined) params.shipping = extra.shipping;
            if (extra.coupon) params.coupon = extra.coupon;
        }
        if (PX.ga4 && window.gtag) window.gtag("event", name, params);
        if (PX.gtm) { window.dataLayer.push({ ecommerce: null }); window.dataLayer.push({ event: name, ecommerce: params }); }
    }

    // الشراء يُسجَّل مرة واحدة لكل رقم طلب (حتى لو تكرر التنفيذ أو أُعيد تحميل الصفحة)، وفقط للطلب المحفوظ فعلاً
    function purchaseOnce(order, lines) {
        if (!order || !order.order_no) return;
        const sent = storage.get(PXSENT_KEY, []);
        if (Array.isArray(sent) && sent.includes(order.order_no)) return;
        storage.set(PXSENT_KEY, [...(Array.isArray(sent) ? sent : []), order.order_no].slice(-40));
        pixelSend("Purchase", lines, { value: order.total, eventId: order.order_no, extra: { shipping: Number(order.delivery_price) || 0, coupon: order.coupon || "" } });
        capiSend(order);
    }

    // Meta Conversions API: يمر عبر دالة خادم (المفتاح السري يبقى هناك ولا يظهر في المتصفح)
    function capiSend(order) {
        if (!PX.on || !PX.meta) return;
        try {
            const ck = (n) => ((document.cookie.match(new RegExp(`(?:^|; )${n}=([^;]*)`)) || [])[1] || "");
            fetch(`${API.url}/functions/v1/meta-capi`, {
                method: "POST",
                headers: { apikey: API.key, Authorization: `Bearer ${API.key}`, "Content-Type": "application/json" },
                body: JSON.stringify({ order_no: order.order_no, fbp: ck("_fbp"), fbc: ck("_fbc"), url: location.href.slice(0, 300) }),
                keepalive: true
            }).catch(() => {});
        } catch { /* ignore */ }
    }

    // زيارة صفحة + مشاهدة منتج / بحث / بدء الطلب (مرة لكل صفحة)
    function pixelRoute(route) {
        PX.route = route;
        setupPixels();
        if (!PX.on) return;
        const url = location.pathname + location.search;
        if (url === PX.lastUrl) return;
        PX.lastUrl = url;
        try {
            if (PX.meta && window.fbq) window.fbq("track", "PageView");
            if (PX.tiktok && window.ttq) window.ttq.page();
            if (PX.ga4 && window.gtag) window.gtag("event", "page_view", { page_location: location.href, page_title: document.title });
            if (PX.gtm) window.dataLayer.push({ event: "athr_page_view", page_location: location.href, page_title: document.title });
        } catch { /* ignore */ }
        if (route.name === "product") {
            const p = findProduct(route.slug);
            if (p) pixelSend("ViewContent", [{ product: p, qty: 1 }]);
        } else if (route.name === "search" && route.q) {
            pixelSend("Search", [], { extra: { search_string: String(route.q).slice(0, 100) } });
        } else if (route.name === "checkout") {
            const tt = computeCart();
            if (tt.count) pixelSend("InitiateCheckout", tt.lines, { value: tt.afterDiscount });
        }
    }

    function pixelAdd(id, qty = 1) {
        const p = productById(id);
        if (p) adEvent("add", p.id);
        if (p) pixelSend("AddToCart", [{ product: p, qty }]);
    }

    // الصفحة التي غادر منها الزائر دون إتمام طلب (عدّاد مجهول، مرة لكل جلسة)
    window.addEventListener("pagehide", () => {
        try {
            if (trackingOff() || session.get("athr_tr_order") || session.get("athr_tr_exit")) return;
            session.set("athr_tr_exit", "1");
            sendBeacon(`exit:${S.exitPage || "other"}`);
        } catch { /* ignore */ }
    });

    function track(stage) {
        if (trackingOff()) return;
        const key = `athr_tr_${stage}`;
        if (session.get(key)) return;
        session.set(key, "1");
        sendBeacon(stage);
        if (stage === "visit") sendBeacon(`visit:${sessionChannel()}`);
        if (stage === "order") sendBeacon(`order:${orderChannel()}`);
    }

    // =====================================================
    // EVENTS
    // =====================================================

    function afterReady(fn) {
        if (S.loaded) fn();
        else ready.then(fn);
    }

    document.addEventListener("click", (e) => {
        // فيديو الإعلان موقوف (الجوال منع التشغيل التلقائي): أول ضغطة تشغّله
        const adBox = e.target.closest(".ad-media.ad-paused");
        const adVid = adBox && adBox.querySelector("video");
        if (adVid && adVid.paused) {
            e.preventDefault();
            adVid.play().then(() => adBox.classList.remove("ad-paused")).catch(() => {});
            return;
        }
        const el = e.target.closest("button, a");
        if (!el) {
            if (e.target.closest("[data-close-sheet]")) closeSheet();
            return;
        }
        const d = el.dataset;
        if (d.fopen !== undefined) { openFilters(); return; }
        if (d.fclear !== undefined) { clearFilters(); return; }
        if (d.fpatch) { try { setSearch(JSON.parse(d.fpatch)); } catch { /* ignore */ } return; }
        // تواصل عبر واتساب (زر واتساب العائم أو أزرار واتساب)
        if (el.id === "waFloat" || el.classList.contains("btn-wa")) pixelSend("Contact");

        if (d.fav) {
            e.preventDefault();
            afterReady(() => toggleFav(d.fav));
            return;
        }
        if (d.favAll !== undefined) {
            afterReady(() => {
                const ids = favIds().filter((id) => { const p = productById(id); return p && p.is_available !== false; });
                let n = 0;
                ids.forEach((id) => { if (!cartQty(id) && setQty(id, 1, { silent: true })) { n++; track("add"); pixelAdd(id, 1); } });
                updateCartUI();
                toast(n ? t("أُضيف {n} للسلة", { n: ATHR.piecesText(n) }) : t("كلها موجودة في سلتك"), { href: `${BASE}cart/`, text: t("السلة") });
            });
            return;
        }
        if (d.notify) {
            afterReady(() => openNotify(d.notify));
            return;
        }
        if (d.more !== undefined) {
            showMore();
            return;
        }
        if (d.homeCat !== undefined) {
            S.homeCat = d.homeCat;
            rerenderGrid();
            // الزر المختار يبقى ظاهراً في وسط شريط الأقسام
            const row = $(".cat-chips");
            const on = row && row.querySelector(".chip.on");
            if (on && row.scrollBy) {
                const a = on.getBoundingClientRect();
                const b = row.getBoundingClientRect();
                row.scrollBy({ left: (a.left + a.width / 2) - (b.left + b.width / 2) });
            }
            const head = $("#catalog");
            if (head && head.getBoundingClientRect().top < 0) head.scrollIntoView({ block: "start" });
            return;
        }
        if (d.couponApply !== undefined) {
            const input = $("#couponInput");
            const err = $("#couponErr");
            el.disabled = true;
            applyCoupon(input ? input.value : "").then((r) => {
                el.disabled = false;
                if (r.ok) {
                    renderCouponBox();
                    updateCheckoutSummary();
                } else if (err) err.textContent = r.error;
            });
            return;
        }
        if (d.couponRemove !== undefined) {
            removeCoupon();
            renderCouponBox();
            updateCheckoutSummary();
            renderBars();
            return;
        }

        if (d.giftStart !== undefined) {
            e.preventDefault();
            afterReady(giftStart);
            return;
        }
        if (d.giftOpen !== undefined) {
            const stage = $("#giftStage");
            const card = $("#giftCard");
            if (stage && card && !stage.classList.contains("opening")) {
                stage.classList.add("opening");
                try { if ((C().gift || {}).vibrate !== false && navigator.vibrate) navigator.vibrate([30, 60, 40]); } catch { /* اختياري */ }
                setTimeout(() => {
                    stage.hidden = true;
                    card.hidden = false;
                    card.classList.remove("show");
                    void card.offsetWidth;
                    card.classList.add("show");
                    window.scrollTo({ top: card.getBoundingClientRect().top + window.scrollY - 70, behavior: "smooth" });
                }, 1350);
            }
            return;
        }
        if (d.giftReplay !== undefined) {
            const stage = $("#giftStage");
            const card = $("#giftCard");
            if (stage && card) {
                card.hidden = true;
                card.classList.remove("show");
                stage.classList.remove("opening");
                stage.hidden = false;
                window.scrollTo({ top: stage.getBoundingClientRect().top + window.scrollY - 70, behavior: "smooth" });
            }
            return;
        }
        if (d.giftSug) {
            const box = $('#checkoutForm textarea[name="gift_message"]');
            if (box) {
                box.value = d.giftSug;
                box.dispatchEvent(new Event("input", { bubbles: true }));
            }
            return;
        }
        if (d.giftCancel !== undefined) {
            giftEnd();
            renderBars();
            return;
        }

        // روابط داخل المتجر بدون إعادة تحميل
        if (el.tagName === "A" && !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
            const href = el.getAttribute("href") || "";
            if (href.startsWith("#") && href.length > 1 && !["#admin", "#orders"].includes(href)) {
                const target = document.getElementById(decodeURIComponent(href.slice(1)));
                if (target) {
                    e.preventDefault();
                    closeSheet();
                    target.scrollIntoView({ behavior: "smooth", block: "start" });
                }
                return;
            }
            const url = internalUrl(el);
            if (url) {
                e.preventDefault();
                if (!S.loaded) {
                    location.href = url.href;
                    return;
                }
                const sameRoute = url.pathname === location.pathname && url.search === location.search;
                if (sameRoute && url.hash) {
                    closeSheet();
                    const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
                    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
                    return;
                }
                navigate(url.pathname + url.search + url.hash, { replace: d.replace !== undefined });
                return;
            }
            if (d.closeSheet !== undefined) closeSheet();
            return;
        }

        if (d.closeSheet !== undefined) { closeSheet(); return; }
        if (el.id === "menuBtn") { afterReady(openMenu); return; }
        if (el.id === "langBtn") { afterReady(() => setLang(ATHR.isEn() ? "ar" : "en")); return; }
        if (d.setLang) { const l = d.setLang; afterReady(() => setLang(l)); return; }
        if (d.setMode) { setMode(d.setMode); return; }
        if (d.menuCats !== undefined) {
            menuCatsOpen = !menuCatsOpen;
            el.setAttribute("aria-expanded", String(menuCatsOpen));
            const box = $("#menuCats");
            if (box) box.hidden = !menuCatsOpen;
            return;
        }
        if (d.openCurrency !== undefined || el.id === "curBtn") { afterReady(openCurrency); return; }
        if (d.setCountry) { closeSheet(); setCountry(d.setCountry); return; }
        if (d.add) {
            const id = d.add;
            afterReady(() => { if (addToCart(id)) openAdded([id]); });
            return;
        }
        if (d.addQuiet) {
            const id = d.addQuiet;
            afterReady(() => { if (addToCart(id)) toast(t("أُضيف إلى السلة")); });
            return;
        }
        if (d.addMini) {
            const id = d.addMini;
            afterReady(() => {
                if (addToCart(id)) {
                    toast(t("أُضيف إلى السلة"));
                    openAdded(S.lastAdded, { refresh: true });
                }
            });
            return;
        }
        if (d.inc) { const id = d.inc; afterReady(() => addToCart(id)); return; }
        if (d.dec) { const id = d.dec; afterReady(() => setQty(id, cartQty(id) - 1)); return; }
        if (d.remove) { const id = d.remove; afterReady(() => { setQty(id, 0); toast(t("حُذف من السلة")); }); return; }
        if (d.swap) {
            afterReady(() => {
                const card = el.closest("[data-card]");
                const p = productById(d.swap);
                if (card && p) {
                    const html = V.card(v(), p, { eager: true });
                    const tmp = document.createElement("div");
                    tmp.innerHTML = html.trim();
                    card.replaceWith(tmp.firstElementChild);
                }
            });
            return;
        }
        if (d.railAll) {
            const section = el.closest(".section");
            const open = section.classList.toggle("open");
            openRails = openRails.filter((x) => x !== d.railAll).concat(open ? [d.railAll] : []);
            el.setAttribute("aria-expanded", open);
            el.textContent = open ? t("عرض أقل") : t("عرض الكل");
            if (!open) { section.querySelector(".rail").scrollLeft = 0; section.scrollIntoView({ block: "nearest" }); }
            return;
        }
        if (d.addBundle) {
            const [a, b] = d.addBundle.split("|");
            afterReady(() => {
                const okA = cartQty(a) ? true : addToCart(a);
                const okB = cartQty(b) ? true : addToCart(b);
                if (okA && okB) openAdded([a, b]);
            });
            return;
        }
        if (d.zoom !== undefined) { openLightbox(); return; }
        if (d.lbClose !== undefined) { closeLightbox(); return; }
        if (d.lb) { lbMove(Number(d.lb)); return; }
        if (d.gal) { moveGallery(Number(d.gal)); return; }
        if (d.galTo) {
            gallery.index = Number(d.galTo);
            const p = productById(gallery.product);
            if (p) renderGallery(p);
            return;
        }
        if (d.pdpStep) {
            const out = $("#pdpQty");
            const pid = S.route.name === "product" && $("#buyBox [data-pdp-add]") ? $("#buyBox [data-pdp-add]").dataset.pdpAdd : "";
            const cap = pid ? Math.max(1, maxFor(pid) - cartQty(pid)) : maxQty();
            if (out) {
                const next = Number(out.textContent) + Number(d.pdpStep);
                if (next > cap && Number(d.pdpStep) > 0) toast(limitText(pid));
                out.textContent = Math.max(1, Math.min(cap, next));
            }
            return;
        }
        if (d.pdpAdd) {
            const id = d.pdpAdd;
            afterReady(() => {
                const qty = Number($("#pdpQty")?.textContent) || 1;
                const current = cartQty(id);
                if (current + qty > maxFor(id)) toast(limitText(id));
                if (current >= maxFor(id)) return;
                if (setQty(id, current + qty, { silent: true })) {
                    track("add");
                    productHit("add", id);
                    pixelAdd(id, qty);
                    openAdded([id]);
                }
            });
            return;
        }
        if (d.buyNow) {
            const id = d.buyNow;
            afterReady(() => {
                const qty = Number($("#pdpQty")?.textContent) || 1;
                if (cartQty(id) < qty) setQty(id, qty, { silent: true });
                track("add");
                productHit("add", id);
                pixelAdd(id, qty);
                navigate(`${BASE}checkout/`);
            });
            return;
        }
        if (d.giftNow) {
            const id = d.giftNow;
            afterReady(() => {
                const qty = Number($("#pdpQty")?.textContent) || 1;
                if (cartQty(id) < qty) setQty(id, qty, { silent: true });
                track("add");
                productHit("add", id);
                pixelAdd(id, qty);
                locStash.self = null;
                locStash.gift = null;
                session.set(KEYS.giftIntent, "1");
                navigate(`${BASE}checkout/?gift=1`);
            });
            return;
        }
        if (d.waProduct) {
            const id = d.waProduct;
            afterReady(() => {
                const p = productById(id);
                const qty = Number($("#pdpQty")?.textContent) || 1;
                if (p) quickOrder([{ product: p, qty }]);
            });
            return;
        }
        if (d.waCart !== undefined) { quickOrder(computeCart().lines); return; }
        if (d.copy) { copyText(d.copy); return; }
        if (d.pointsChange !== undefined) {
            PTS.editing = true;
            PTS.data = null;
            PTS.error = "";
            renderPointsForm();
            return;
        }
        if (d.forgetMe !== undefined) {
            storage.del(KEYS.customer);
            toast(t("مُسحت بياناتك من هذا الجهاز"));
            renderCheckout();
            return;
        }
        if (d.share !== undefined) {
            shareUrl(new URL(BASE, location.origin).href, ATHR.storeName(C()), fill(ct("texts.hero_title")));
            return;
        }
        if (d.shareProduct) {
            const p = productById(d.shareProduct);
            if (p) shareUrl(new URL(ATHR.url.product(p), location.origin).href, V.label(v(), p), t("{name} من {store}", { name: V.label(v(), p), store: ATHR.storeName(C()) }));
            return;
        }
        if (d.closeCartbar !== undefined) { session.set(KEYS.cartBarClosed, "1"); renderBars(); return; }
        if (d.exitPreview !== undefined) { ATHR.store.exitPreview(true); }
    });

    document.addEventListener("change", (e) => {
        const el = e.target;
        if (el.id === "sortSelect" && S.route.name === "search") { setSearch({ sort: el.value }); return; }
        if (el.closest && el.closest("#fsheet")) { applyFilterSheet(); return; }
        if (el.id === "sortSelect") {
            S.sort = el.value;
            rerenderGrid();
            return;
        }
        if (el.id === "countrySelect") {
            const form = $("#checkoutForm");
            const keep = Object.fromEntries(new FormData(form).entries());
            keep.delivery = null;
            keep.payment = null;
            keep.gov = "";
            keep.wilaya = "";
            keep.gift_phone = "";
            if (keep.gift !== "1") keep.phone = "";
            keep.country = el.value;
            locStash.self = null;
            locStash.gift = null;
            setCountry(el.value, { silent: true });
            renderCheckout(keep);
            renderBars();
            toast(t("التوصيل والدفع الآن لـ{country}", { country: L(CC(), "name") }));
            return;
        }
        if (el.name === "gift_from") {
            const anon = el.value === "anon";
            const own = $(".from-name");
            if (own) {
                own.hidden = anon;
                if (!anon) setTimeout(() => own.querySelector("input")?.focus(), 30);
            }
            const help = $(".from-help");
            if (help) help.textContent = anon ? t("لن يظهر اسمك في البطاقة ولا في رسالة واتساب.") : t("يظهر اسمك في بطاقة الإهداء ورسالة واتساب.");
            const err = $('[data-err="gift_sender"]');
            if (err) { err.textContent = ""; err.closest(".field")?.classList.remove("invalid"); }
            return;
        }
        if (el.name === "gift_occasion") {
            const box = $("#msgSugs");
            if (box) box.innerHTML = giftSugs(el.value);
            // «مناسبة أخرى»: خانة يكتب فيها الزبون اسم المناسبة
            const own = $(".occ-custom");
            if (own) {
                own.hidden = el.value !== "custom";
                if (el.value === "custom") setTimeout(() => own.querySelector("input")?.focus(), 30);
            }
            return;
        }
        if (el.name === "gift" && el.closest("#checkoutForm")) {
            if (el.value !== "1") giftEnd();
            const form = $("#checkoutForm");
            const keep = Object.fromEntries(new FormData(form).entries());
            const next = keep.gift === "1" ? "gift" : "self";
            const was = next === "gift" ? "self" : "gift";
            const keys = (mode) => (mode === "gift" ? [...LOC_KEYS, ...GIFT_KEYS] : LOC_KEYS);
            locStash[was] = Object.fromEntries(keys(was).map((k) => [k, keep[k] || ""]));
            const base = savedCustomer() || {};
            const restore = locStash[next] || (next === "self" && (!base.country || base.country === S.country) ? base : {});
            keys(next).forEach((k) => { keep[k] = restore[k] || ""; });
            keep.country = S.country;
            if (next === "self" && keep.sender_country && keep.sender_country !== S.country) keep.phone = "";
            const url = new URL(location.href);
            if (next === "gift") url.searchParams.set("gift", "1");
            else url.searchParams.delete("gift");
            history.replaceState(history.state, "", url.pathname + url.search + url.hash);
            renderCheckout(keep);
            renderBars();
            return;
        }
        if (el.id === "senderCountry") {
            const form = $("#checkoutForm");
            const keep = Object.fromEntries(new FormData(form).entries());
            keep.country = S.country;
            renderCheckout(keep);
            return;
        }
        if (el.name === "delivery") {
            renderAddressField();
            updateCheckoutSummary();
            return;
        }
        if (el.name === "payment") renderPayExtra();
    });

    function checkoutCapture() {
        const f = $("#checkoutForm");
        if (!f) return;
        const country = (f.elements.country && f.elements.country.value) || S.country || "OM";
        const parsed = ATHR.parsePhone(f.elements.phone ? f.elements.phone.value : "", country);
        const mk = f.elements.marketing_ok;
        if (parsed && parsed.valid) track("cphone");
        captureCart({ phone: parsed && parsed.valid ? ATHR.storePhone(parsed.local, country, country) : "", consent: Boolean(mk && mk.checked), country });
    }
    document.addEventListener("input", (e) => {
        if (e.target && e.target.form && e.target.form.id === "checkoutForm" && (e.target.name === "phone" || e.target.name === "marketing_ok")) checkoutCapture();
        const fieldEl = e.target.closest && e.target.closest("form .field.invalid");
        if (fieldEl) {
            fieldEl.classList.remove("invalid");
            const err = fieldEl.querySelector("[data-err]");
            if (err) err.textContent = "";
            const form = fieldEl.closest("form");
            if (form && !form.querySelector(".field.invalid") && $("#formErr")) $("#formErr").textContent = "";
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && e.target && e.target.id === "couponInput") {
            e.preventDefault();
            $("[data-coupon-apply]")?.click();
        }
    });

    document.addEventListener("submit", (e) => {
        const f = e.target;
        if (f.id === "notifyForm") {
            e.preventDefault();
            submitNotify(f);
            return;
        }
        if (f.id === "pointsForm") {
            e.preventDefault();
            afterReady(() => submitPoints(f));
            return;
        }
        if (f.id === "checkoutForm") {
            e.preventDefault();
            afterReady(() => placeOrder(f));
        } else if (f.id === "trackForm") {
            e.preventDefault();
            sendTrack(f);
        } else if (f.id === "supportForm") {
            e.preventDefault();
            sendSupport(f);
        } else if (f.id === "reviewForm") {
            e.preventDefault();
            sendReview(f);
        } else if (f.id === "searchBox") {
            e.preventDefault();
            const q = $("#searchInput").value.trim();
            $("#searchInput").blur();
            if (S.hideSg) S.hideSg();
            const keep = S.route.name === "search" ? S.route : { f: V.parseFilters(new URLSearchParams()), sort: "" };
            afterReady(() => navigate(`${BASE}search/${V.searchQuery(q, keep.f, keep.sort)}`, { replace: S.route.name === "search" }));
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeSheet();
    });

    // ---------- البحث: اقتراحات فورية + فلاتر ----------
    function setSearch(patch) {
        const r = S.route.name === "search" ? S.route : { q: "", f: V.parseFilters(new URLSearchParams()), sort: "" };
        const f = { ...r.f };
        ["cats", "min", "max", "avail", "isNew", "sale", "type"].forEach((k) => { if (patch[k] !== undefined) f[k] = patch[k]; });
        const q = patch.q !== undefined ? patch.q : r.q;
        const sort = patch.sort !== undefined ? patch.sort : r.sort;
        const url = `${BASE}search/${V.searchQuery(q, f, sort)}`;
        if (S.route.name !== "search") { navigate(url); return; }
        history.replaceState({ ...(history.state || {}) }, "", url);
        render({ scroll: "keep" });
    }

    function clearFilters() {
        setSearch({ cats: [], min: 0, max: 0, avail: false, isNew: false, sale: false, type: "" });
        refreshFilterCount();
        const form = $("#fsheet");
        if (form) { const r = S.route; $("#sheet .sheet-panel").innerHTML = V.filterSheet(v(), r.f, V.searchList(v(), r.q, r.f, r.sort).list.length); }
    }

    function openFilters() {
        const r = S.route;
        if (r.name !== "search") return;
        openSheet(V.filterSheet(v(), r.f, V.searchList(v(), r.q, r.f, r.sort).list.length), { modal: true, label: t("تصفية المنتجات"), kind: "filters" });
    }

    function refreshFilterCount() {
        const btn = $("#fCount");
        if (btn && S.route.name === "search") btn.textContent = V.countLabel(V.searchList(v(), S.route.q, S.route.f, S.route.sort).list.length);
    }

    // أي تغيير داخل نافذة الفلاتر يُطبَّق فوراً على النتائج خلفها، وزر الأسفل يعرض العدد
    function applyFilterSheet() {
        const form = $("#fsheet");
        if (!form) return;
        form.querySelectorAll(".fopt").forEach((l) => { const i = l.querySelector("input"); l.classList.toggle("on", Boolean(i && i.checked)); });
        const num = (n) => { const x = Number(String(form.elements[n].value || "").replace(/[^\d.]/g, "")); return Number.isFinite(x) && x > 0 ? x : 0; };
        let min = num("min"), max = num("max");
        if (min && max && min > max) [min, max] = [max, min];
        const checked = (n) => Boolean(form.querySelector(`input[name="${n}"]:checked`));
        const typeEl = form.querySelector('input[name="type"]:checked');
        setSearch({
            cats: [...form.querySelectorAll('input[name="cat"]:checked')].map((i) => i.value),
            min, max, avail: checked("avail"), isNew: checked("new"), sale: checked("sale"), type: typeEl ? typeEl.value : ""
        });
        refreshFilterCount();
    }

    let searchTimer;
    (function setupSearchBox() {
        const box = $("#searchBox");
        const input = $("#searchInput");
        if (!box || !input) return;
        const sg = document.createElement("div");
        sg.id = "suggest";
        sg.hidden = true;
        const clr = document.createElement("button");
        clr.type = "button";
        clr.className = "s-clear";
        clr.hidden = true;
        clr.textContent = "×";
        clr.setAttribute("aria-label", t("مسح البحث"));
        box.append(clr, sg);
        input.setAttribute("aria-autocomplete", "list");
        input.setAttribute("aria-controls", "suggest");
        let sgTimer;
        const opts = () => [...sg.querySelectorAll('[role="option"]')];
        const hide = () => { sg.hidden = true; sg.innerHTML = ""; input.setAttribute("aria-expanded", "false"); };
        const sync = () => { clr.hidden = !input.value; };
        const show = () => {
            const q = input.value.trim();
            if (!q || !S.loaded || S.route.name === "search") { hide(); return; }
            const html = V.suggest(v(), q);
            if (!html) { hide(); return; }
            sg.innerHTML = html;
            sg.hidden = false;
            input.setAttribute("aria-expanded", "true");
        };
        S.hideSg = hide;
        S.syncClear = sync;
        input.addEventListener("input", () => {
            const q = input.value.trim();
            sync();
            clearTimeout(searchTimer);
            clearTimeout(sgTimer);
            if (S.route.name === "search") {
                hide();
                searchTimer = setTimeout(() => afterReady(() => setSearch({ q })), 250);
                return;
            }
            sgTimer = setTimeout(() => afterReady(show), 90);
        });
        input.addEventListener("focus", () => { sync(); show(); });
        input.addEventListener("keydown", (e) => {
            if (e.key === "Escape") { hide(); return; }
            if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
            const list = opts();
            if (!list.length || sg.hidden) return;
            e.preventDefault();
            const cur = list.findIndex((x) => x.classList.contains("sel"));
            const next = e.key === "ArrowDown" ? (cur + 1) % list.length : (cur - 1 + list.length) % list.length;
            list.forEach((x, i) => { x.classList.toggle("sel", i === next); x.setAttribute("aria-selected", String(i === next)); });
            list[next].scrollIntoView({ block: "nearest" });
        });
        box.addEventListener("submit", (e) => {
            const sel = opts().find((x) => x.classList.contains("sel"));
            if (sel) { e.preventDefault(); e.stopImmediatePropagation(); hide(); sel.click(); }
        }, true);
        clr.addEventListener("click", () => {
            input.value = "";
            sync();
            hide();
            input.focus();
            if (S.route.name === "search") afterReady(() => setSearch({ q: "" }));
        });
        document.addEventListener("click", (e) => {
            if (!e.target.closest("#searchBox")) hide();
        });
        sg.addEventListener("click", () => { setTimeout(hide, 0); });
        // خانة البحث المدمجة في الجوال: تتوسّع أثناء الكتابة وترجع بعدها
        const close = () => box.classList.remove("open");
        box.addEventListener("click", (e) => { if (!e.target.closest("button, a, #suggest")) input.focus(); });
        input.addEventListener("focus", () => box.classList.add("open"));
        box.addEventListener("focusout", (e) => {
            if (e.relatedTarget && !box.contains(e.relatedTarget)) close();
            else setTimeout(() => { if (!box.contains(document.activeElement) && sg.hidden) close(); }, 200);
        });
        input.addEventListener("keydown", (e) => { if (e.key === "Escape") { close(); input.blur(); } });
        box.addEventListener("submit", close);
        document.addEventListener("click", (e) => { if (!e.target.closest("#searchBox")) close(); });
        S.hideSg = () => { hide(); if (document.activeElement !== input) close(); };
    })();

    // =====================================================
    // OWNER AREA (لوحة التحكم ودفتر الطلبيات)
    // =====================================================

    let adminLoading = null;
    const assetVersion = (() => {
        const s = $$("script[src*='store.js']")[0];
        const m = s && s.src.match(/[?&]v=([^&]+)/);
        return m ? m[1] : "3";
    })();

    function loadAdminScripts() {
        if (window.ATHR_ADMIN) return Promise.resolve();
        if (adminLoading) return adminLoading;
        const jsUrl = `${BASE}js/admin-panel.js?v=${assetVersion}`;
        // التنسيق وملف اللوحة يبدون التحميل فوراً مع مكتبة supabase، وننفّذ الملف بعد ما تجهز المكتبة
        const css = document.createElement("link");
        css.rel = "stylesheet";
        css.href = `${BASE}css/admin-panel.css?v=${assetVersion}`;
        const cssReady = new Promise((resolve) => { css.onload = resolve; css.onerror = resolve; setTimeout(resolve, 4000); });
        document.head.appendChild(css);
        const pre = document.createElement("link");
        pre.rel = "preload";
        pre.as = "script";
        pre.href = jsUrl;
        document.head.appendChild(pre);
        adminLoading = window.athrLoadSupabase().then(() => new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = jsUrl;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error("admin script"));
            document.body.appendChild(script);
        })).then(() => cssReady).catch((error) => {
            adminLoading = null;
            throw error;
        });
        return adminLoading;
    }

    // دخول صاحب المتجر من أي مكان (مثل التطبيق المنزّل اللي ما فيه شريط عنوان):
    // ضغطة طويلة على الشعار، أو 5 ضغطات سريعة عليه
    (() => {
        let timer = null;
        let fired = false;
        let taps = [];
        const openAdmin = () => { if (location.hash === "#admin") openOwnerArea("admin"); else location.hash = "#admin"; };
        document.addEventListener("pointerdown", (e) => {
            if (!e.target.closest || !e.target.closest("#brand")) return;
            fired = false;
            clearTimeout(timer);
            timer = setTimeout(() => { fired = true; openAdmin(); }, 900);
        });
        ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => document.addEventListener(ev, () => clearTimeout(timer)));
        document.addEventListener("contextmenu", (e) => { if (e.target.closest && e.target.closest("#brand")) e.preventDefault(); });
        document.addEventListener("click", (e) => {
            if (!e.target.closest || !e.target.closest("#brand")) return;
            if (fired) { fired = false; e.preventDefault(); e.stopImmediatePropagation(); return; }
            const now = Date.now();
            taps = taps.filter((x) => now - x < 2500);
            taps.push(now);
            if (taps.length >= 5) { taps = []; e.preventDefault(); e.stopImmediatePropagation(); openAdmin(); }
        }, true);
    })();

    let ownerOpening = false;
    // شاشة «جاري فتح لوحة التحكم» تظهر من أول ضغطة لين تجهز اللوحة
    function ownerLoading(on) {
        let el = document.getElementById("ownerLoading");
        if (!on) { if (el) el.remove(); document.documentElement.classList.remove("owner-boot"); return; }
        if (el || (window.ATHR_ADMIN && !document.querySelector("#adm[hidden]") && document.querySelector("#adm"))) return;
        el = document.createElement("div");
        el.id = "ownerLoading";
        el.className = "owner-loading";
        el.setAttribute("role", "status");
        el.innerHTML = `<span class="ol-spin" aria-hidden="true"></span><b>جاري فتح لوحة التحكم…</b>`;
        document.body.appendChild(el);
    }

    async function openOwnerArea(name) {
        if (ownerOpening) return;
        ownerOpening = true;
        ownerLoading(true);
        try {
            const scripts = loadAdminScripts();
            await ready;
            await scripts;
            // لوحة التحكم بالعربي دائمًا
            if (ATHR.isEn()) {
                S.langBeforeOwner = "en";
                applyLang("ar");
                render({ scroll: "keep" });
            }
            window.ATHR_ADMIN.open(name);
        } catch (error) {
            console.error("Owner area failed:", error);
            toast(t("تعذر فتح لوحة التحكم. تأكد من الإنترنت وحاول مرة ثانية."));
        } finally {
            ownerOpening = false;
            ownerLoading(false);
        }
    }

    async function checkAdmin() {
        if (!ownerDevice()) return;
        try {
            const sb = await window.athrLoadSupabase();
            const { data } = await sb.auth.getSession();
            if (!data || !data.session) return;
            const { data: row } = await sb.from("admin_users").select("id").eq("id", data.session.user.id).maybeSingle();
            S.isAdmin = Boolean(row);
            if (S.isAdmin) { try { localStorage.setItem(NOTRACK_KEY, "1"); } catch { /* اختياري */ } }
            renderChrome();
            if (S.isAdmin) (window.requestIdleCallback || ((fn) => setTimeout(fn, 1500)))(() => loadAdminScripts().catch(() => {}), { timeout: 5000 });
        } catch { /* not signed in */ }
    }

    // واجهة تستعملها لوحة التحكم
    ATHR.store = {
        state: () => S,
        reload: async () => {
            const fresh = await fetchData();
            storage.set(KEYS.cache, { ...fresh, savedAt: Date.now() });
            S.media.clear();
            S.preview = false;
            applyData(fresh);
        },
        preview(data, path) {
            S.preview = true;
            S.media.clear();
            (data.products || []).forEach((p) => {
                if (Array.isArray(p.media)) S.media.set(p.id, p.media.map((m, i) => ({ media_type: m.type, media_url: m.url, sort_order: i })));
            });
            history.replaceState(null, "", path || BASE);
            applyData({ ...data, reviews: S.reviews, proof: S.proof });
            window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        },
        exitPreview(reopen) {
            S.preview = false;
            S.media.clear();
            const cached = storage.get(KEYS.cache, null);
            if (cached) applyData(cached);
            if (reopen) location.hash = "#admin";
        },
        closeOwner() {
            if (location.hash === "#admin" || location.hash === "#orders") history.replaceState(history.state, "", location.pathname + location.search);
            startDeferredMedia();
            if (S.langBeforeOwner) {
                const back = S.langBeforeOwner;
                S.langBeforeOwner = null;
                setLang(back, { persist: false });
            }
        },
        setAdmin(value) {
            S.isAdmin = Boolean(value);
            renderChrome();
        },
        render,
        toast,
        copyText
    };

    // =====================================================
    // LANGUAGE (عربي / English)
    // =====================================================

    function applyLang(lang) {
        const l = "ar"; // المتجر بالعربية فقط
        ATHR.lang = l;
        const root = document.documentElement;
        root.lang = l;
        root.dir = l === "en" ? "ltr" : "rtl";
        S.ctx = null;
    }

    function setLang(lang, { persist = true } = {}) {
        applyLang(lang);
        if (persist) storage.set(KEYS.lang, ATHR.lang);
        closeSheet();
        if (S.loaded) {
            // في صفحة إتمام الطلب نحتفظ بما كتبه الزبون عند تغيير اللغة
            const form = S.route && S.route.name === "checkout" ? $("#checkoutForm") : null;
            const keep = form ? { ...Object.fromEntries(new FormData(form).entries()), country: S.country } : null;
            renderChrome();
            render({ scroll: "keep" });
            if (keep && $("#checkoutForm")) renderCheckout(keep);
        }
    }

    // =====================================================
    // ألغينا فكرة التطبيق: نشيل عامل الخدمة القديم والمحفوظ منه من أجهزة الزوار
    // =====================================================
    function removeOldApp() {
        try {
            if ("serviceWorker" in navigator) navigator.serviceWorker.getRegistrations().then((list) => list.forEach((r) => r.unregister())).catch(() => {});
            if (window.caches && caches.keys) caches.keys().then((keys) => keys.filter((k) => k.startsWith("athr-")).forEach((k) => caches.delete(k))).catch(() => {});
            ["athr_app_banner", "athr_push", "athr_push_card"].forEach((k) => localStorage.removeItem(k));
        } catch { /* اختياري */ }
    }

    // =====================================================
    // START
    // =====================================================

    // لو فشل تحميل الصورة المتحركة: نرجع للصورة الثابتة الخفيفة (ما تظهر علامة خطأ)
    document.addEventListener("error", (e) => {
        const img = e.target;
        if (!img || img.tagName !== "IMG" || !img.closest || !img.closest(".ad-media")) return;
        if (img.dataset.poster && img.getAttribute("src") !== img.dataset.poster) {
            img.setAttribute("src", img.dataset.poster);
            delete img.dataset.anim;
        } else if (!img.dataset.retried) {
            img.dataset.retried = "1";
            const u = img.getAttribute("src");
            setTimeout(() => img.setAttribute("src", u + (u.includes("?") ? "&" : "?") + "r=" + Date.now()), 1200);
        }
    }, true);

    // شريط الأقسام في الرئيسية: انسياب مستمر وبطيء (حركة CSS على المعالج الرسومي = سلسة 60 إطار بدون تقطيع)
    // عند لمس الزائر للشريط يتحول لتمرير يدوي طبيعي من نفس الموضع، وبعد ثواني من السكون يكمل الانسياب من حيث وقف
    function startTilesAuto() {
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const SPEED = 26;       // بكسل في الثانية
        const IDLE_MS = 3500;   // سكون قبل استئناف الانسياب
        let idleTimer = 0;
        let cur = null;

        const dist = (nav) => parseFloat(nav.style.getPropertyValue("--mq-d")) || 0;
        const rtlOf = (nav) => getComputedStyle(nav).direction === "rtl";

        function enhance(nav) {
            if (nav.dataset.mq || nav.querySelector(".tile.on")) return;
            const tiles = Array.from(nav.children).filter((n) => n.classList.contains("tile"));
            if (tiles.length < 3) return;
            const gap = parseFloat(getComputedStyle(nav).columnGap || getComputedStyle(nav).gap) || 0;
            const set = tiles.reduce((w, t) => w + t.getBoundingClientRect().width, 0) + gap * tiles.length;
            // الانسياب يشتغل كل ما كانت الأقسام أعرض من الشاشة (كان يشترط 10% زيادة، فكانت واقفة ومقصوصة في الآيباد)
            if (set <= nav.clientWidth) return;
            nav.dataset.mq = "1";
            const track = document.createElement("div");
            track.className = "tiles-track";
            tiles.forEach((t) => track.appendChild(t));
            tiles.forEach((t) => {
                const c = t.cloneNode(true);
                c.setAttribute("aria-hidden", "true");
                c.tabIndex = -1;
                c.querySelectorAll("img").forEach((i) => { i.loading = "eager"; });
                track.appendChild(c);
            });
            nav.appendChild(track);
            const rtl = rtlOf(nav);
            nav.dataset.rtl = rtl ? "1" : "";
            // الحركة دائمًا من اليمين لليسار: في العربية يبدأ المسار مزاحًا لليمين بمقدار نسخة كاملة ثم يرجع للصفر
            nav.style.setProperty("--mq-a", (rtl ? 0 : -set) + "px");
            nav.style.setProperty("--mq-b", (rtl ? set : 0) + "px");
            nav.style.setProperty("--mq-d", set + "px");
            nav.style.setProperty("--mq-dur", (set / SPEED).toFixed(1) + "s");
            nav.classList.add("mq-ready");
            play(nav, 0);
        }

        function play(nav, pos) {
            nav.scrollLeft = 0;
            nav.style.setProperty("--mq-delay", "-" + (pos / SPEED).toFixed(2) + "s");
            nav.classList.remove("mq-manual");
            nav.classList.add("mq");
        }

        function toManual(nav) {
            if (!nav.classList.contains("mq")) return;
            const track = nav.querySelector(".tiles-track");
            const m = new DOMMatrixReadOnly(getComputedStyle(track).transform);
            const tx = m.m41;
            nav.classList.remove("mq");
            nav.classList.add("mq-manual");
            nav.scrollLeft = nav.dataset.rtl ? -tx : -tx;
        }

        function resume(nav) {
            const d = dist(nav);
            if (!d || !nav.isConnected) return;
            const m = Math.abs(nav.scrollLeft) % d;
            // المسافة المقطوعة في الدورة: عربي d - m، إنجليزي m
            play(nav, nav.dataset.rtl ? m : d - m);
        }

        const touched = (e) => {
            const nav = e.target && e.target.closest && e.target.closest("nav.tiles.mq-ready");
            if (!nav) return;
            toManual(nav);
            clearTimeout(idleTimer);
            idleTimer = setTimeout(() => resume(nav), IDLE_MS);
        };
        ["touchstart", "pointerdown", "wheel", "focusin"].forEach((ev) => document.addEventListener(ev, touched, { passive: true, capture: true }));
        ["touchend", "scroll"].forEach((ev) => document.addEventListener(ev, (e) => {
            const nav = e.target && e.target.closest && e.target.closest("nav.tiles.mq-manual");
            if (!nav) return;
            clearTimeout(idleTimer);
            idleTimer = setTimeout(() => resume(nav), IDLE_MS);
        }, { passive: true, capture: true }));

        // إيقاف الحركة عندما يكون الشريط خارج الشاشة أو التبويب مخفي
        const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("mq-off", !e.isIntersecting))) : null;
        document.addEventListener("visibilitychange", () => {
            document.documentElement.classList.toggle("tab-hidden", document.visibilityState !== "visible");
        });

        // الشريط يُعاد رسمه عند تغيير الصفحة: نفحص كل ثانية ونفعّل الجديد
        setInterval(() => {
            const nav = document.querySelector("#view nav.tiles");
            if (!nav || nav === cur) return;
            cur = nav;
            if (io) io.observe(nav);
            enhance(nav);
        }, 700);
    }

    // سحب الإصبع على الأشرطة الأفقية (الإعلانات، الأقسام، المنتجات): المتصفح هو اللي يحرّكها عادةً.
    // في سفاري الآيباد/الآيفون أحياناً ما يتحرك الشريط مع السحبة (الإصبع يروح لتمرير الصفحة)،
    // فبعد رفع الإصبع لو كانت السحبة أفقية واضحة والشريط ما تحرك أبداً، نحرّكه نحن خطوة بنفس الاتجاه.
    // لو المتصفح حرّكه بنفسه (مثل الجوال) ما نسوي شي، فالحركة الحالية تبقى كما هي.
    function startSwipeAssist() {
        const SEL = ".ad-track, .rail, nav.tiles";
        let st = null;
        document.addEventListener("touchstart", (e) => {
            st = null;
            if (e.touches.length !== 1) return;
            const el = e.target && e.target.closest && e.target.closest(SEL);
            if (!el) return;
            const t = e.touches[0];
            st = { el, x: t.clientX, y: t.clientY, sl: el.scrollLeft, ad: el.classList.contains("ad-track") ? AD.i : -1 };
        }, { passive: true, capture: true });
        document.addEventListener("touchend", (e) => {
            const s = st;
            st = null;
            if (!s || !s.el.isConnected || e.touches.length) return;
            const t = e.changedTouches[0];
            const dx = t.clientX - s.x, dy = t.clientY - s.y;
            if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.8) return; // سحبة عمودية أو قصيرة: نتركها للصفحة
            setTimeout(() => {
                const el = s.el;
                if (!el.isConnected || Math.abs(el.scrollLeft - s.sl) > 6) return; // المتصفح حرّكه بنفسه
                if (s.ad >= 0 && AD.i !== s.ad) return;
                const rtl = getComputedStyle(el).direction === "rtl";
                if (s.ad >= 0) {
                    const p = adParts();
                    if (!p || p.track !== el) return;
                    // في العربية السحب لليمين يجيب الإعلان التالي، وفي الإنجليزية العكس (بدون رجوع من الأخير للأول)
                    const next = s.ad + (dx > 0 ? 1 : -1) * (rtl ? 1 : -1);
                    if (next < 0 || next >= p.slides.length) return;
                    AD.hold = Date.now() + 7000;
                    adGo(next, true);
                    adSchedule();
                    return;
                }
                el.scrollBy({ left: -Math.sign(dx) * Math.max(120, el.clientWidth * 0.8), behavior: "smooth" });
            }, 320);
        }, { passive: true, capture: true });
        document.addEventListener("touchcancel", () => { st = null; }, { passive: true, capture: true });
    }

    // رمز الريال العماني: يستبدل النص «ر.ع» بصورة الرمز الرسمي (PNG شفاف) في كل الأسعار داخل المتجر
    // التحويل على العرض فقط، أما النصوص المنسوخة ورسائل الواتساب والـSEO فتبقى «ر.ع»
    function startOmrSymbol() {
        const RE = /ر\.\s?ع/;
        const SRC = (window.ATHR_BASE || "/") + "images/omr.png";
        const SKIP = "script,style,textarea,input,select,option,title,#adm,[data-no-omr]";
        const fix = (root) => {
            if (!root || ATHR.lang === "en") return;
            const base = root.nodeType === 3 ? root.parentNode : root;
            if (!base || !base.closest || base.closest(SKIP)) return;
            const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
                acceptNode: (n) => RE.test(n.nodeValue) && n.parentNode && !n.parentNode.closest(SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
            });
            const list = [];
            while (w.nextNode()) list.push(w.currentNode);
            list.forEach((n) => {
                const parts = n.nodeValue.split(/ر\.\s?ع/);
                const frag = document.createDocumentFragment();
                parts.forEach((p, i) => {
                    if (i) {
                        const im = document.createElement("img");
                        const cm = (getComputedStyle(n.parentNode).color.match(/[\d.]+/g) || [0, 0, 0]).map(Number);
                        const light = (0.299 * cm[0] + 0.587 * cm[1] + 0.114 * cm[2]) > 170;
                        im.src = SRC; im.alt = "ر.ع"; im.className = light ? "omr omr-w" : "omr"; im.width = 19; im.height = 10; im.decoding = "async";
                        frag.appendChild(im);
                    }
                    // المسافة قبل الرمز غير قابلة للكسر: لا ينفصل الرمز عن الرقم في سطرين
                    if (p) frag.appendChild(document.createTextNode(i < parts.length - 1 ? p.replace(/[ \t]$/, "\u00A0") : p));
                });
                n.parentNode.replaceChild(frag, n);
            });
        };
        let queued = new Set(), raf = 0;
        const flush = () => { raf = 0; const q = queued; queued = new Set(); q.forEach((n) => { if (n.isConnected) fix(n); }); };
        const mo = new MutationObserver((muts) => {
            muts.forEach((mu) => {
                if (mu.type === "characterData") queued.add(mu.target);
                else mu.addedNodes.forEach((n) => { if (n.nodeType === 1 || n.nodeType === 3) queued.add(n); });
            });
            if (!raf) raf = requestAnimationFrame(flush);
        });
        const go = () => { fix(document.body); mo.observe(document.body, { childList: true, subtree: true, characterData: true }); };
        if (document.body) go(); else document.addEventListener("DOMContentLoaded", go);
    }

    // طلب لم يُحفظ (انقطاع نت أو خلل مؤقت): نحتفظ به على الجهاز ونعيد إرساله تلقائيًا في الزيارة التالية
    const PENDING_KEY = "athr_pending_orders";
    function queueOrder(order) {
        try {
            const list = JSON.parse(localStorage.getItem(PENDING_KEY) || "[]");
            list.push({ at: Date.now(), order });
            localStorage.setItem(PENDING_KEY, JSON.stringify(list.slice(-5)));
        } catch { /* التخزين غير متاح */ }
    }
    async function flushPendingOrders() {
        let list = [];
        try { list = JSON.parse(localStorage.getItem(PENDING_KEY) || "[]"); } catch { return []; }
        if (!list.length) return [];
        const left = [];
        const sent = [];
        for (const it of list) {
            if (Date.now() - it.at > 7 * 864e5) continue;
            try { await rest("orders", { method: "POST", body: it.order, timeout: 8000 }); sent.push(it.order.order_no); }
            catch (e) { if (String(e.code) !== "23505" && e.status !== 409) left.push(it); else sent.push(it.order.order_no); }
        }
        try { localStorage.setItem(PENDING_KEY, JSON.stringify(left)); } catch { /* */ }
        return sent;
    }
    setTimeout(flushPendingOrders, 4000);

    // إلغاء استقبال العروض برابط خاص بكل عميل (يصل في آخر رسالة تسويقية)
    function showUnsub(token) {
        const draw = () => {
            const box = document.createElement("div");
            box.className = "unsub-box";
            box.innerHTML = `<div class="unsub-card" role="dialog" aria-live="polite"><h2>${esc(t("إلغاء استقبال العروض"))}</h2><p id="unsubMsg">${esc(t("جاري إلغاء الاشتراك..."))}</p><a class="btn btn-primary" href="${BASE}">${esc(t("العودة للمتجر"))}</a></div>`;
            document.body.appendChild(box);
            const say = (m) => { const el = $("#unsubMsg"); if (el) el.textContent = m; };
            rest("rpc/marketing_unsubscribe", { method: "POST", body: { t: token }, timeout: 10000 })
                .then((ok) => say(ok ? t("تم إلغاء اشتراكك، ولن تصلك رسائل العروض بعد الآن. شكراً لك.") : t("هذا الرابط غير صالح.")))
                .catch(() => say(t("تعذر إلغاء الاشتراك الآن. جرّب مرة ثانية، أو أرسل لنا كلمة «إيقاف» على واتساب.")));
            try { const u = new URL(location.href); u.searchParams.delete("unsub"); history.replaceState(history.state, "", u.pathname + u.search + u.hash); } catch { /* */ }
        };
        if (document.body) draw(); else document.addEventListener("DOMContentLoaded", draw);
    }

    function trackVisit() {
        const lastSeen = Number(storage.get(KEYS.lastSeen, 0)) || 0;
        S.returningGap = lastSeen ? Date.now() - lastSeen : 0;
        const mark = () => storage.set(KEYS.lastSeen, Date.now());
        mark();
        setInterval(() => { if (document.visibilityState === "visible") mark(); }, 30000);
        document.addEventListener("visibilitychange", mark);
        window.addEventListener("pagehide", mark);
    }

    applyLang(storage.get(KEYS.lang, "ar"));
    removeOldApp();
    convertLegacyHash();
    S.route = parseRoute();
    trackVisit();
    startTilesAuto();
    startSwipeAssist();
    startOmrSymbol();
    S.country = guessCountry();
    updateCartUI();
    sessionChannel();
    (function bootMarketing() {
        const q = new URLSearchParams(location.search);
        const cmp = q.get("cmp");
        if (cmp && /^[a-z0-9]{3,24}$/i.test(cmp)) storage.set(CMP_KEY, { c: cmp, t: Date.now() });
        const tk = q.get("unsub");
        if (tk && /^[0-9a-f-]{36}$/i.test(tk)) showUnsub(tk);
    })();
    track("visit");
    try { S.coupon = JSON.parse(session.get(KEYS.coupon) || "null"); } catch { S.coupon = null; }
    loadTop();
    loadPairs();
    loadData().then(() => { captureCouponParam(); return checkAdmin(); });
})();
