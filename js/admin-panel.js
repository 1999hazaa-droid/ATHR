/* =====================================================
   ROA STORE — لوحة التحكم ودفتر الطلبيات (للمالك فقط)
   التعديلات تُحفظ مسودة على الجوال حتى تضغط «نشر التغييرات».
===================================================== */

(function () {
    "use strict";

    const esc = ATHR.escape;
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
    const sb = window.athrSupabase;
    const BUCKET = "product-images";
    const DRAFT_KEY = "athr_admin_draft_v2";

    const A = {
        view: null,
        server: null,
        draft: null,
        tab: "home",
        rowMenu: null,
        editing: null,
        productFilter: "",
        errors: [],
        busy: false,
        orders: [],
        ordersLoaded: false,
        filter: { q: "", status: "all", pay: "all", from: "", to: "" },
        book: "orders",
        reviews: [],
        reviewsLoaded: false,
        statsDays: 30,
        offersDays: 30,
        stats: null,
        prevTheme: null,
        customers: [],
        customersLoaded: false,
        custFilter: { q: "", kind: "all" },
        offer: null,
        promo: null,
        restockRun: null,
        couponEdit: null,
        productLow: false,
        ai: null,
        aiEditing: false,
        importPending: null,
        reward: null
    };

    const CHANNELS = {
        direct: "مباشر",
        instagram: "إنستغرام",
        tiktok: "تيك توك",
        whatsapp: "واتساب",
        google: "جوجل",
        snapchat: "سناب شات",
        facebook: "فيسبوك",
        x: "X (تويتر)",
        offer: "عروض واتساب",
        app: "📱 التطبيق",
        push: "🔔 الإشعارات",
        other: "مواقع أخرى"
    };

    const TABS = [
        ["products", "المنتجات", "box", "إضافة وتعديل المنتجات والصور والأسعار"],
        ["ad", "الإعلان", "megaphone", "صورة أو فيديو أعلى المتجر"],
        ["catalog", "الأقسام والألوان", "grid", "أقسام المتجر وصورها وألوان المنتجات"],
        ["templates", "القوالب", "layout", "قوالب جاهزة بضغطة: شكل كامل للمتجر"],
        ["look", "المظهر", "palette", "الألوان والخطوط والشعار والوضع الداكن"],
        ["texts", "النصوص", "text", "العناوين والجمل ورسائل واتساب"],
        ["order", "الطلب والتوصيل", "truck", "التوصيل والدفع والدول والعملات"],
        ["offers", "العروض والخصومات", "tag", "أكواد الخصم، الأطقم، خصم الكمية، وتقارير العروض"],
        ["sales", "المبيعات", "chart", "المخزون والمفضلة وإعدادات البيع والإثبات الاجتماعي"],
        ["gift", "الهدية", "gift", "شكل البطاقة والألوان والخط والرسالة"],
        ["ads", "تتبع الإعلانات", "chart", "Meta Pixel و TikTok Pixel ونتائج إعلاناتك"],
        ["contact", "التواصل والآراء", "chat", "واتساب والقائمة وآراء العملاء"]
    ];

    const ICONS = {
        box: '<path d="M12 3.2 20 7.6v8.8l-8 4.4-8-4.4V7.6l8-4.4Z"/><path d="M4 7.6 12 12l8-4.4M12 12v8.8"/>',
        megaphone: '<path d="M4 10.5v3a1.5 1.5 0 0 0 1.5 1.5H7l5 4V5L7 9H5.5A1.5 1.5 0 0 0 4 10.5Z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>',
        grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>',
        palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.3 0 1.9-.9 1.6-2-.3-1.3.5-2.3 1.8-2.3h1.9a3.2 3.2 0 0 0 3.2-3.2C20.5 7.2 16.7 3.5 12 3.5Z"/><circle cx="7.8" cy="11" r="1.1"/><circle cx="10.5" cy="7.5" r="1.1"/><circle cx="14.8" cy="7.8" r="1.1"/>',
        text: '<path d="M5 6.5V5h14v1.5M12 5v14M9 19h6"/>',
        truck: '<path d="M3 6.5h11v9H3zM14 9.5h3.6l3 3.2v2.8H14"/><circle cx="7" cy="17" r="1.8"/><circle cx="17" cy="17" r="1.8"/>',
        tag: '<path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.4 1.4 0 0 1 0 2l-6.7 6.7a1.4 1.4 0 0 1-2 0l-8.3-8.3Z"/><circle cx="8.2" cy="8.2" r="1.5"/>',
        chat: '<path d="M4 5.5h16v10H9l-5 4v-14Z"/><path d="M8 9.5h8M8 12.5h5"/>',
        receipt: '<path d="M6 3.5h12v17l-2.5-1.6-2 1.6-1.5-1.6-1.5 1.6-2-1.6L6 20.5v-17Z"/><path d="M9 8h6M9 11.5h6M9 15h4"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        layout: '<rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M3.5 9h17M10 9v11"/>',
        chart: '<path d="M4 19.5h16"/><path d="M7 16v-4M12 16V8M17 16v-6"/><path d="M6 9.5l5-4 3 2.5 5-4"/>',
        sparkle: '<path d="M12 3.5l1.8 5 5 1.8-5 1.8-1.8 5-1.8-5-5-1.8 5-1.8 1.8-5Z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z"/>',
        eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
        back: '<path d="M9.5 6l6 6-6 6"/>',
        dots: '<circle cx="5.5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18.5" cy="12" r="1.4"/>',
        shield: '<path d="M12 3.2 5 6v5.2c0 4.3 2.9 8 7 9.6 4.1-1.6 7-5.3 7-9.6V6l-7-2.8Z"/><path d="m9 12.2 2.1 2.1L15.2 10"/>',
        users: '<circle cx="9" cy="8.5" r="3.3"/><path d="M3 19.5c.8-3.4 3.2-5 6-5s5.2 1.6 6 5"/><circle cx="17" cy="9.5" r="2.6"/><path d="M16 14.6c2.6 0 4.4 1.4 5 4.4"/>',
        gift: '<rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5V20h14v-7.5M12 8.5V20M12 8.5C10 4 6.5 5 7.5 7.2 8.2 8.5 12 8.5 12 8.5ZM12 8.5c2-4.5 5.5-3.5 4.5-1.3-.7 1.3-4.5 1.3-4.5 1.3Z"/>'
    };
    const icon = (key) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[key] || ""}</svg>`;

    // خطوط بسيطة وواضحة ومشهورة تدعم العربي والإنجليزي
    const SIMPLE_FONTS = ["IBM Plex Sans Arabic", "Cairo", "Tajawal", "Almarai", "Rubik", "Alexandria", "Vazirmatn", "Noto Sans Arabic", "Noto Kufi Arabic", "Noto Naskh Arabic", "Readex Pro", "Mada", "Changa", "Zain", "Baloo Bhaijaan 2"];
    const HEAD_FONTS = [...SIMPLE_FONTS, "Reem Kufi", "El Messiri", "Amiri", "Lalezar", "system"];
    const BODY_FONTS = [...SIMPLE_FONTS, "system"];

    const storage = {
        get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
        set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } },
        del(key) { try { localStorage.removeItem(key); } catch { /* ignore */ } }
    };

    const toast = (msg) => ATHR.store.toast(msg);
    const asset = (src) => ATHR.views.asset(src);
    const siteLink = (path) => new URL(path, location.origin).href;
    const cfg = () => A.draft.config;
    const money = (v) => ATHR.money(v, A.draft ? A.draft.config : ATHR.fullConfig({}));

    // =====================================================
    // ROOT / OPEN / CLOSE
    // =====================================================

    function root() {
        let el = $("#adm");
        if (!el) {
            el = document.createElement("div");
            el.id = "adm";
            el.className = "adm";
            el.setAttribute("role", "dialog");
            el.setAttribute("aria-modal", "true");
            el.setAttribute("aria-label", "لوحة التحكم");
            el.setAttribute("dir", "rtl");
            el.setAttribute("lang", "ar");
            document.body.appendChild(el);
            el.addEventListener("click", onClick);
            el.addEventListener("input", onInput);
            el.addEventListener("change", onChange);
            el.addEventListener("submit", onSubmit);
        }
        return el;
    }

    // فتح اللوحة مرة وحدة حتى لو انطلب مرتين ورا بعض (تغيّر الرابط + الرجوع في المتصفح)
    let opening = null;
    function open(name) {
        if (opening && opening.name === name) return opening.p;
        const p = openNow(name).finally(() => { if (opening && opening.p === p) opening = null; });
        opening = { name, p };
        return p;
    }

    async function openNow(name) {
        const el = root();
        el.hidden = false;
        document.body.classList.add("locked");
        A.view = name;
        if (!el.querySelector(".adm-shell, .adm-login")) el.innerHTML = `<div class="adm-loading">جاري تحميل لوحة التحكم...</div>`;

        const { data } = await sb.auth.getSession();
        if (!data || !data.session) {
            renderLogin();
            return;
        }
        if (await mfaNeeded()) { renderMfaPrompt(); return; }
        // التحقق من الصلاحية وتحميل بيانات المتجر في نفس الوقت (أسرع)
        const early = name !== "orders" && !A.server ? loadServer().then(() => null, (e) => e) : null;
        const isAdmin = await verifyAdmin(data.session.user.id);
        if (early) await early;
        if (!isAdmin) {
            A.server = null;
            await sb.auth.signOut();
            renderLogin("هذا الحساب ليس لديه صلاحية إدارة المتجر.");
            return;
        }
        ATHR.store.setAdmin(true);

        if (name === "orders") {
            await openOrders();
        } else {
            await openPanel();
        }
    }

    function close() {
        const el = $("#adm");
        if (el) {
            el.hidden = true;
            el.innerHTML = "";
        }
        document.body.classList.remove("locked");
        A.view = null;
        A.editing = null;
        ATHR.store.closeOwner();
    }

    async function verifyAdmin(userId) {
        const { data, error } = await sb.from("admin_users").select("id").eq("id", userId).maybeSingle();
        return !error && Boolean(data);
    }

    // =====================================================
    // LOGIN
    // =====================================================

    function renderLogin(error = "") {
        const config = ATHR.store.state().config;
        root().innerHTML = `
            <div class="adm-login">
                <form class="adm-card adm-login-card" id="loginForm" novalidate>
                    <div class="adm-login-logo"><img src="${esc(asset(ATHR.logos(config).light || ATHR.logos(config).header))}" alt=""></div>
                    <h1>لوحة التحكم</h1>
                    <p class="adm-muted">ادخل بحساب المتجر لتعديل المتجر ومتابعة الطلبات. الدخول يُحفظ على هذا الجهاز، فلا تحتاج تسجيله مرة ثانية (تجنّب التصفح الخاص).</p>
                    <label class="af"><span>البريد الإلكتروني</span><input class="ai" id="loginEmail" name="username" type="email" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" inputmode="email" dir="ltr" required></label>
                    <label class="af"><span>كلمة المرور</span><input class="ai" id="loginPass" name="password" type="password" autocomplete="current-password" dir="ltr" required></label>
                    <p class="adm-error" id="loginError" role="alert">${esc(error)}</p>
                    <button class="ab ab-primary ab-block" type="submit" id="loginBtn">دخول</button>
                    <button class="ab ab-ghost ab-block" type="button" data-a="close">رجوع للمتجر</button>
                </form>
            </div>`;
        setTimeout(() => $("#loginEmail")?.focus(), 50);
    }

    // ---------- المصادقة الثنائية (رمز من تطبيق المصادقة) ----------
    async function mfaNeeded() {
        try {
            const { data } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
            return Boolean(data && data.nextLevel === "aal2" && data.currentLevel !== "aal2");
        } catch { return false; }
    }
    function renderMfaPrompt(error = "") {
        root().innerHTML = `
            <div class="adm-login">
                <form class="adm-card adm-login-card" id="mfaForm" novalidate>
                    <h1>رمز التحقق</h1>
                    <p class="adm-muted">افتح تطبيق المصادقة (Google Authenticator أو Microsoft Authenticator) واكتب الرمز المكوّن من 6 أرقام.</p>
                    <label class="af"><span>الرمز</span><input class="ai" id="mfaCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" dir="ltr"></label>
                    <p class="adm-error" id="mfaError" role="alert">${esc(error)}</p>
                    <button class="ab ab-primary ab-block" type="submit" id="mfaBtn">تحقق</button>
                    <button class="ab ab-ghost ab-block" type="button" data-a="signout">إلغاء وتسجيل الخروج</button>
                </form>
            </div>`;
        setTimeout(() => $("#mfaCode")?.focus(), 50);
    }
    async function doMfaVerify() {
        const code = ($("#mfaCode").value || "").replace(/\D/g, "");
        const err = $("#mfaError"), btn = $("#mfaBtn");
        if (code.length !== 6) { err.textContent = "اكتب الرمز المكوّن من 6 أرقام."; return; }
        btn.disabled = true;
        const { data: fs } = await sb.auth.mfa.listFactors();
        const f = fs && (fs.totp || []).find((x) => x.status === "verified");
        if (!f) { btn.disabled = false; err.textContent = "لا يوجد عامل تحقق مفعّل لهذا الحساب."; return; }
        const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: f.id, code });
        btn.disabled = false;
        if (error) { err.textContent = "الرمز غير صحيح أو انتهت صلاحيته. جرّب الرمز الحالي."; return; }
        open(A.view || "admin");
    }

    const LOCK_KEY = "athr_login_lock";
    function loginLock() {
        try { return JSON.parse(localStorage.getItem(LOCK_KEY) || "{}") || {}; } catch { return A.loginLockMem || {}; }
    }
    function setLoginLock(value) {
        A.loginLockMem = value;
        try { localStorage.setItem(LOCK_KEY, JSON.stringify(value)); } catch { /* التخزين غير متاح */ }
    }

    async function doLogin() {
        const email = $("#loginEmail").value.trim();
        const password = $("#loginPass").value;
        const err = $("#loginError");
        const btn = $("#loginBtn");
        if (!email || !password) {
            err.textContent = "اكتب البريد الإلكتروني وكلمة المرور.";
            return;
        }
        // حماية من التخمين: بعد 5 محاولات خاطئة نقفل 15 دقيقة، ويبقى القفل لو أعيد تحميل الصفحة (والخادم أيضاً يحدّ المحاولات)
        const now = Date.now();
        const lock = loginLock();
        if (lock.until && now < lock.until) {
            err.textContent = `محاولات كثيرة. حاول بعد ${Math.ceil((lock.until - now) / 60000)} دقيقة.`;
            return;
        }
        btn.disabled = true;
        btn.textContent = "جاري الدخول...";
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        btn.disabled = false;
        btn.textContent = "دخول";
        if (error) {
            const fails = (lock.fails || 0) + 1;
            setLoginLock(fails >= 5 ? { fails: 0, until: Date.now() + 15 * 60000 } : { fails, until: 0 });
            // تسجيل المحاولة الفاشلة في سجل الأمان (بدون البريد أو كلمة المرور)
            sb.rpc("security_login_failed").then(() => {}, () => {});
            err.textContent = /rate|too many/i.test(error.message || "") ? "محاولات كثيرة. انتظر قليلاً ثم حاول." : "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
            return;
        }
        setLoginLock({ fails: 0, until: 0 });
        if (await mfaNeeded()) { renderMfaPrompt(); return; }
        if (!(await verifyAdmin(data.user.id))) {
            await sb.auth.signOut();
            err.textContent = "هذا الحساب ليس لديه صلاحية إدارة المتجر.";
            return;
        }
        // نطلب من المتصفح يحتفظ بالجلسة فلا يطلب الدخول مرة ثانية
        try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch { /* ignore */ }
        open(A.view || "admin");
    }

    // =====================================================
    // SERVER STATE & DRAFT
    // =====================================================

    // طلب واحد للبيانات حتى لو انطلبت من أكثر من مكان في نفس الوقت
    let serverLoading = null;
    function loadServer() {
        if (!serverLoading) serverLoading = loadServerNow().finally(() => { serverLoading = null; });
        return serverLoading;
    }

    async function loadServerNow() {
        const [s, c, p, m] = await Promise.all([
            sb.from("store_settings").select("config,updated_at").eq("id", 1).maybeSingle(),
            sb.from("categories").select("id,name,name_en,slug,sort_order,description,description_en,image_url").order("sort_order", { ascending: true }),
            sb.from("products").select("id,name,name_en,slug,price,old_price,category_id,image_url,is_available,is_visible,is_best_seller,is_new_arrival,description,description_en,color_id,sort_order,video_url,weight_g,stock,created_at,components").order("sort_order", { ascending: true }),
            sb.from("product_media").select("product_id,media_type,media_url,sort_order").order("sort_order", { ascending: true })
        ]);
        const failed = [s, c, p, m].find((r) => r.error);
        if (failed) throw failed.error;

        const media = new Map();
        (m.data || []).forEach((row) => {
            if (!media.has(row.product_id)) media.set(row.product_id, []);
            media.get(row.product_id).push({ type: row.media_type === "video" ? "video" : "image", url: row.media_url });
        });

        A.serverUpdated = Date.parse(s.data?.updated_at || "") || 0;
        if (!A.costsLoaded) loadCosts();
        A.server = {
            config: ATHR.fullConfig(s.data?.config || {}),
            categories: (c.data || []).map((x) => ({ id: x.id, name: x.name, name_en: x.name_en || "", slug: x.slug, description: x.description || "", description_en: x.description_en || "", image_url: x.image_url || "" })),
            products: (p.data || []).map((x) => ({
                id: x.id,
                name: x.name || "",
                name_en: x.name_en || "",
                slug: x.slug || "",
                price: Number(x.price),
                old_price: x.old_price === null ? null : Number(x.old_price),
                category_id: x.category_id,
                image_url: x.image_url || "",
                is_available: x.is_available !== false,
                is_visible: x.is_visible !== false,
                is_best_seller: x.is_best_seller === true,
                is_new_arrival: x.is_new_arrival === true,
                description: x.description || "",
                description_en: x.description_en || "",
                color_id: x.color_id || "",
                video_url: x.video_url || "",
                weight_g: x.weight_g === null || x.weight_g === undefined ? null : Number(x.weight_g),
                stock: x.stock === null || x.stock === undefined ? null : Number(x.stock),
                components: Array.isArray(x.components) && x.components.length ? x.components.map((c) => ({ id: c.id, qty: Math.max(1, Math.floor(Number(c.qty) || 1)) })) : null,
                media: media.get(x.id) || []
            }))
        };
    }

    function restoreDraft() {
        const saved = storage.get(DRAFT_KEY);
        // إن تغيّر المتجر بعد حفظ المسودة (من جهاز آخر)، نفتح آخر نسخة منشورة حتى لا تُرجع المسودة القديمة شيئًا
        if (saved && saved.saved && A.serverUpdated && saved.saved < A.serverUpdated) {
            storage.del(DRAFT_KEY);
            A.draft = ATHR.clone(A.server);
            setTimeout(() => toast("تم تحديث المتجر من مكان آخر، فتحنا لك آخر نسخة منشورة"), 300);
            return;
        }
        if (saved && saved.data && saved.data.config) {
            A.draft = saved.data;
            A.draft.config = ATHR.fullConfig(A.draft.config);
            // مسودة قديمة قبل المخزون: نأخذ الكمية من النسخة المنشورة
            (A.draft.products || []).forEach((p) => {
                if (!("stock" in p)) p.stock = (A.server.products.find((x) => x.id === p.id) || {}).stock ?? null;
            });
        } else {
            A.draft = ATHR.clone(A.server);
        }
    }

    function isDirty() {
        return JSON.stringify(A.draft) !== JSON.stringify(A.server);
    }

    let saveTimer;
    function saveDraft() {
        A.errors = [];
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
            if (isDirty()) storage.set(DRAFT_KEY, { saved: Date.now(), data: A.draft });
            else storage.del(DRAFT_KEY);
            renderStatus();
        }, 250);
        renderStatus();
    }

    function renderStatus() {
        const el = $("#admStatus");
        if (!el) return;
        const dirty = isDirty();
        el.textContent = dirty ? "تعديلات غير منشورة، محفوظة على جوالك" : "كل شيء منشور";
        el.classList.toggle("dirty", dirty);
        const pub = $("#publishBtn");
        const dis = $("#discardBtn");
        if (pub) pub.disabled = !dirty || A.busy;
        if (dis) dis.disabled = !dirty || A.busy;
    }

    // ---------- paths: "config.texts.hero_title" / "products.#<id>.name" ----------

    function resolve(path, create = false) {
        const parts = String(path).split(".");
        let obj = A.draft;
        for (let i = 0; i < parts.length - 1; i++) {
            let key = parts[i];
            if (key.startsWith("#") && Array.isArray(obj)) {
                obj = obj.find((x) => x && x.id === key.slice(1));
            } else {
                if (obj[key] === undefined && create) obj[key] = /^\d+$/.test(parts[i + 1]) ? [] : {};
                obj = obj[key];
            }
            if (obj === undefined || obj === null) return { parent: null, key: null };
        }
        let last = parts[parts.length - 1];
        if (last.startsWith("#") && Array.isArray(obj)) {
            const idx = obj.findIndex((x) => x && x.id === last.slice(1));
            last = idx;
        }
        return { parent: obj, key: last };
    }

    function getPath(path) {
        const { parent, key } = resolve(path);
        return parent ? parent[key] : undefined;
    }

    function setPath(path, value) {
        const { parent, key } = resolve(path, true);
        if (parent) parent[key] = value;
    }

    // =====================================================
    // PANEL
    // =====================================================

    async function openPanel() {
        root().innerHTML = `<div class="adm-loading">جاري تحميل لوحة التحكم...</div>`;
        try {
            if (!A.server) await loadServer();
            if (!A.draft) restoreDraft();
        } catch (error) {
            console.error(error);
            root().innerHTML = `<div class="adm-loading"><p>تعذر تحميل بيانات المتجر. تأكد من الإنترنت.</p><button class="ab ab-primary" data-a="retry">إعادة المحاولة</button> <button class="ab ab-ghost" data-a="close">إغلاق</button></div>`;
            return;
        }
        renderPanel();
    }

    function renderPanel() {
        root().innerHTML = `
            <div class="adm-shell">
                <header class="adm-top">
                    ${A.tab === "home"
                        ? `<h1>لوحة التحكم</h1>`
                        : `<div class="adm-title"><button class="adm-back" type="button" data-tab="home" aria-label="رجوع للرئيسية">${icon("back")}<span>الرئيسية</span></button><h1>${esc(tabLabel(A.tab))}</h1></div>`}
                    <div class="adm-top-actions">
                        <button class="ab ab-light ab-sm" type="button" data-a="preview">معاينة المتجر</button>
                        <button class="adm-icon" type="button" data-a="account" aria-label="الحساب">
                            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c1.2-3.6 3.8-5.5 7-5.5s5.8 1.9 7 5.5"/></svg>
                        </button>
                        <button class="adm-icon" type="button" data-a="close" aria-label="إغلاق">×</button>
                    </div>
                </header>
                ${A.tab === "home" ? "" : `<nav class="adm-tabs adm-chips" role="tablist" aria-label="أقسام اللوحة">
                    ${TABS.map(([id, label, ic]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="${A.tab === id}">${icon(ic)}${label}</button>`).join("")}
                </nav>`}
                <main class="adm-body" id="admBody"></main>
                <footer class="adm-foot">
                    <span class="adm-status" id="admStatus"></span>
                    <div class="adm-foot-actions">
                        <button class="ab ab-ghost" type="button" id="discardBtn" data-a="discard">تجاهل التعديلات</button>
                        <button class="ab ab-primary" type="button" id="publishBtn" data-a="publish">نشر التغييرات</button>
                    </div>
                </footer>
            </div>
            <div class="adm-sheet" id="admSheet" hidden></div>`;
        renderTab();
        renderStatus();
        $(".adm-chips [aria-selected=true]")?.scrollIntoView({ block: "nearest", inline: "center" });
    }

    function renderTab({ keepScroll = false } = {}) {
        const body = $("#admBody");
        if (!body) return;
        const scroll = body.scrollTop;
        $$(".adm-tabs [data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === A.tab)));
        const errors = A.errors.length ? `<div class="adm-errors" role="alert"><strong>لم يتم النشر. صحّح التالي:</strong><ul>${A.errors.map((e) => `<li><button type="button" class="adm-link" data-tab="${e.tab}">${esc(tabLabel(e.tab))}</button>: ${esc(e.msg)}</li>`).join("")}</ul></div>` : "";
        const banner = isDirty() && !A.errors.length ? `<div class="adm-note">لديك تعديلات غير منشورة. لن يراها الزبائن حتى تضغط «نشر التغييرات».</div>` : "";
        const views = { home: tabHome, offers: tabOffers, products: tabProducts, ad: tabAd, catalog: tabCatalog, templates: tabTemplates, look: tabLook, texts: tabTexts, order: tabOrder, sales: tabSales, gift: tabGift, ads: tabAds, contact: tabContact };
        body.innerHTML = errors + banner + views[A.tab]();
        if (keepScroll) body.scrollTop = scroll;
        else body.scrollTop = 0;
        if (A.tab === "home") loadHomeCounts();
    }

    const tabLabel = (id) => (id === "home" ? "الرئيسية" : (TABS.find((t) => t[0] === id) || [id, id])[1]);

    // =====================================================
    // HOME: صفحة رئيسية واضحة بمربعات كبيرة واختصارات سريعة
    // =====================================================

    function tabHome() {
        const products = A.draft.products;
        const hidden = products.filter((p) => !p.is_visible).length;
        const out = products.filter((p) => !p.is_available).length;
        const quick = [
            ["data-a", "add-product", "plus", "إضافة منتج"],
            ["data-tab", "templates", "layout", "قوالب المتجر"],
            ["data-tab", "gift", "gift", "إعدادات الهدية"],
            ["data-a", "preview", "eye", "معاينة المتجر"]
        ];
        return `
            <button class="adm-orders-tile" type="button" data-a="open-orders">
                <span class="aot-ico">${icon("receipt")}</span>
                <span class="aot-txt"><b>الطلبات والتقييمات والأداء</b><small id="homeOrders">دفتر الطلبيات</small></span>
                <span class="aot-go">${icon("back")}</span>
            </button>
            <button class="adm-orders-tile asst-tile" type="button" data-a="asst-open">
                <span class="aot-ico" aria-hidden="true">✨</span>
                <span class="aot-txt"><b>مساعدك الذكي</b><small>اسأل متجرك: كم بعت؟ مين أفضل عملائك؟ ويسوّي لك أكواد الخصم</small></span>
                <span class="aot-go">${icon("back")}</span>
            </button>
            <button class="adm-orders-tile alt wa-tile" type="button" data-a="wa-open">
                <span class="aot-ico" aria-hidden="true">🤖</span>
                <span class="aot-txt"><b>وكيل واتساب</b><small id="homeWa">يرد على زبائنك 24 ساعة ويسجّل طلباتهم</small></span>
                <span class="aot-go">${icon("back")}</span>
            </button>
            <button class="adm-orders-tile alt dash-tile" type="button" data-a="dash-open">
                <span class="aot-ico" aria-hidden="true">📊</span>
                <span class="aot-txt"><b>لوحة المؤشرات</b><small>مبيعاتك وطلباتك ومنتجاتك لأي فترة، مع مقارنة بالفترة السابقة</small></span>
                <span class="aot-go">${icon("back")}</span>
            </button>
            <button class="adm-orders-tile alt fin-tile" type="button" data-a="fin-open">
                <span class="aot-ico" aria-hidden="true">💰</span>
                <span class="aot-txt"><b>المبيعات والمصاريف</b><small>ربحك لكل شهر تلقائياً، وسجّل مصاريفك</small></span>
                <span class="aot-go">${icon("back")}</span>
            </button>
            <button class="adm-orders-tile alt" type="button" data-a="open-customers">
                <span class="aot-ico">${icon("users")}</span>
                <span class="aot-txt"><b>العملاء والعروض</b><small>أسماء وأرقام زبائنك، وأرسل لهم الخصومات</small></span>
                <span class="aot-go">${icon("back")}</span>
            </button>
            <button class="adm-orders-tile alt" type="button" data-a="backup-open">
                <span class="aot-ico">${icon("shield")}</span>
                <span class="aot-txt"><b>النسخ الاحتياطي</b>${backupHint()}</span>
                <span class="aot-go">${icon("back")}</span>
            </button>
            ${lowStockProducts().length ? `<button class="adm-orders-tile warn-tile" type="button" data-a="products-low-open">
                <span class="aot-ico">📦</span>
                <span class="aot-txt"><b>${lowStockProducts().length === 1 ? "منتج واحد قرب يخلص" : `${lowStockProducts().length} منتجات قربت تخلص`}</b><small>${esc(lowStockProducts().slice(0, 3).map((p) => `${p.name} (${ATHR.stockOf(p)})`).join("، "))}</small></span>
                <span class="aot-go">${icon("back")}</span>
            </button>` : ""}
            <div class="adm-quick">${quick.map(([attr, a, ic, label]) => `<button class="aq" type="button" ${attr}="${a}">${icon(ic)}<span>${label}</span></button>`).join("")}</div>
            <h2 class="adm-sec">أقسام المتجر</h2>
            <div class="adm-grid">${TABS.map(([id, label, ic, hint]) => `<button class="ag" type="button" data-tab="${id}">
                <span class="ag-ico">${icon(ic)}</span>
                <b>${label}</b>
                <small>${id === "products" ? `${products.length} منتج${hidden ? ` · ${hidden} مخفي` : ""}${out ? ` · ${out} نفد` : ""}` : hint}</small>
            </button>`).join("")}</div>
            <div class="adm-home-foot">
                <button class="ab-mini" type="button" data-a="account">الحساب وكلمة المرور</button>
                <button class="ab-mini" type="button" data-a="signout">تسجيل الخروج</button>
            </div>`;
    }

    async function loadHomeCounts() {
        loadWaHome();
        try {
            const { data, error } = await sb.from("orders").select("id,status,hidden").eq("status", "new").limit(500);
            const el = $("#homeOrders");
            if (error || !el) return;
            const n = (data || []).filter((o) => !o.hidden).length;
            el.textContent = n ? `${n === 1 ? "طلب جديد واحد" : n === 2 ? "طلبان جديدان" : `${n} طلبات جديدة`} بانتظارك` : "لا توجد طلبات جديدة الآن";
            el.classList.toggle("hot", n > 0);
        } catch {
            /* العدد اختياري */
        }
    }

    // ---------- form helpers ----------

    function text(path, label, { placeholder = "", help = "", type = "text", dir = "", max = "" } = {}) {
        const value = getPath(path);
        return `<label class="af"><span>${label}</span><input class="ai" type="${type}" data-bind="${path}" value="${esc(value ?? "")}"${placeholder ? ` placeholder="${esc(placeholder)}"` : ""}${dir ? ` dir="${dir}"` : ""}${max ? ` maxlength="${max}"` : ""}>${help ? `<small>${help}</small>` : ""}</label>`;
    }

    function number(path, label, { step = "0.001", min = "0", help = "", placeholder = "", rerender = false } = {}) {
        const value = getPath(path);
        return `<label class="af"><span>${label}</span><input class="ai" type="number" inputmode="decimal" step="${step}" min="${min}" data-bind="${path}" data-type="number"${rerender ? " data-rerender" : ""} value="${value === null || value === undefined ? "" : esc(value)}"${placeholder ? ` placeholder="${esc(placeholder)}"` : ""}>${help ? `<small>${help}</small>` : ""}</label>`;
    }

    function area(path, label, { rows = 3, help = "", placeholder = "" } = {}) {
        return `<label class="af"><span>${label}</span><textarea class="ai" rows="${rows}" data-bind="${path}"${placeholder ? ` placeholder="${esc(placeholder)}"` : ""}>${esc(getPath(path) ?? "")}</textarea>${help ? `<small>${help}</small>` : ""}</label>`;
    }

    // off: المفتاح مفعّل لما تكون القيمة المحفوظة false (مثل «يظهر» والحقل اسمه hidden)
    function toggle(path, label, { help = "", rerender = false, off = false } = {}) {
        return `<label class="at"><input type="checkbox" data-bind="${path}" data-type="${off ? "off" : "bool"}"${(off ? getPath(path) !== true : getPath(path)) ? " checked" : ""}${rerender ? " data-rerender" : ""}><span class="at-ui" aria-hidden="true"></span><span class="at-text"><b>${label}</b>${help ? `<small>${help}</small>` : ""}</span></label>`;
    }

    function select(path, label, options, { rerender = false, type = "", help = "" } = {}) {
        const value = String(getPath(path) ?? "");
        return `<label class="af"><span>${label}</span><select class="ai" data-bind="${path}"${type ? ` data-type="${type}"` : ""}${rerender ? " data-rerender" : ""}>${options.map(([v, l]) => `<option value="${esc(v)}"${String(v) === value ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>${help ? `<small>${help}</small>` : ""}</label>`;
    }

    function colorField(path, label) {
        const value = getPath(path) || "#000000";
        return `<label class="af af-color"><span>${label}</span><span class="ac"><input type="color" data-bind="${path}" value="${esc(value)}"><code dir="ltr">${esc(value)}</code></span></label>`;
    }

    function countryChecks(path, label, help = "") {
        const value = getPath(path);
        const list = Array.isArray(value) && value.length ? value : ATHR_COUNTRIES.map((c) => c.code);
        return `<div class="af"><span>${label}</span><div class="cchecks">${ATHR_COUNTRIES.map((c) => `<label class="cchip"><input type="checkbox" data-country-path="${path}" value="${c.code}"${list.includes(c.code) ? " checked" : ""}><span>${c.flag} ${esc(c.name)}</span></label>`).join("")}</div>${help ? `<small>${help}</small>` : ""}</div>`;
    }

    // معاينة الخطين المختارين بدون نشر
    function fontSample() {
        const t = cfg().theme;
        const href = ATHR.fontHref(cfg());
        let link = document.getElementById("admFontPreview");
        if (href) {
            if (!link) {
                link = document.createElement("link");
                link.id = "admFontPreview";
                link.rel = "stylesheet";
                document.head.appendChild(link);
            }
            if (link.getAttribute("href") !== href) link.setAttribute("href", href);
        }
        const fam = (f) => (ATHR.FONT_PARAMS[f] ? `"${f}", system-ui` : "system-ui");
        return `<div class="font-sample">
            <b style="font-family:${esc(fam(t.font_head))}">طقوس القهوة تبدأ من كوبك · Il rito del caffè</b>
            <span style="font-family:${esc(fam(t.font_body))}">كوب ريال مدريد سيراميك، السعر 3.500 ر.ع · Real Madrid Cup 3.500 OMR</span>
        </div>`;
    }

    function card(title, body, help = "") {
        return `<section class="adm-card"><h2>${title}</h2>${help ? `<p class="adm-muted">${help}</p>` : ""}<div class="af-stack">${body}</div></section>`;
    }

    function listControls(path, i, length) {
        return `<div class="row-ctrl">
            <button type="button" class="ab-mini" data-move="${path}" data-i="${i}" data-dir="-1" aria-label="تحريك للأعلى"${i === 0 ? " disabled" : ""}>▲</button>
            <button type="button" class="ab-mini" data-move="${path}" data-i="${i}" data-dir="1" aria-label="تحريك للأسفل"${i === length - 1 ? " disabled" : ""}>▼</button>
            <button type="button" class="ab-mini danger" data-del="${path}" data-i="${i}" aria-label="حذف">حذف</button>
        </div>`;
    }

    function uploadButton(label, attrs, { accept = "image/*", current = "", remove = "" } = {}) {
        return `<div class="up">
            ${current ? `<div class="up-prev">${/\.(mp4|webm|mov)(\?|$)/i.test(current) ? `<video src="${esc(asset(current))}" muted playsinline></video>` : `<img src="${esc(asset(current))}" alt="">`}</div>` : ""}
            <label class="ab ab-soft ab-sm">${label}<input type="file" accept="${accept}" ${attrs} hidden></label>
            ${remove ? `<button type="button" class="ab-mini danger" ${remove}>إزالة</button>` : ""}
        </div>`;
    }

    // =====================================================
    // TAB 1: PRODUCTS
    // =====================================================

    function tabProducts() {
        const products = A.draft.products;
        promoMaybeLoad();
        const q = A.productFilter.trim().toLowerCase();
        const catName = (id) => (A.draft.categories.find((c) => c.id === id) || {}).name || "بدون قسم";
        const lowLimit = Number(cfg().sales.low_stock) || 0;
        const isLow = (p) => ATHR.stockOf(p) !== null && ATHR.stockOf(p) <= lowLimit;
        const lowCount = products.filter((p) => p.is_visible && isLow(p)).length;
        const list = products.map((p, i) => ({ p, i }))
            .filter(({ p }) => !A.productLow || isLow(p))
            .filter(({ p }) => !q || p.name.toLowerCase().includes(q) || catName(p.category_id).toLowerCase().includes(q));
        const noDesc = products.filter((p) => !String(p.description || "").trim()).length;

        return `
            <section class="adm-card">
                <div class="adm-row-between">
                    <h2>المنتجات <small class="adm-muted">(${products.length})</small></h2>
                    <button class="ab ab-primary ab-sm" type="button" data-a="add-product">+ إضافة منتج</button>
                </div>
                <input class="ai" type="search" id="productFilter" placeholder="ابحث باسم المنتج أو القسم" value="${esc(A.productFilter)}">
                ${lowCount || A.productLow ? `<div class="pct-chips"><button type="button" class="ab-mini${A.productLow ? " on" : ""}" data-a="products-low" aria-pressed="${Boolean(A.productLow)}">📦 قربت تخلص (${lowCount})</button></div>` : ""}
                <ul class="plist">
                    ${list.map(({ p, i }) => `
                        <li class="prow${p.is_visible ? "" : " is-hidden"}${A.rowMenu === p.id ? " open" : ""}">
                            <button type="button" class="prow-main" data-edit="${esc(p.id)}">
                                <img src="${esc(ATHR.thumb(p.image_url, "s") || asset("images/brand/roa-placeholder.jpg"))}" alt="" loading="lazy">
                                <span class="prow-info">
                                    <b>${esc(p.name || "منتج بدون اسم")}</b>
                                    <span class="adm-muted">${money(p.price)} · ${esc(catName(p.category_id))}</span>
                                    ${p.is_visible && p.is_available && !pctOf(p) && !promoFavs(p.id) && !promoWaiting(p.id) && ATHR.stockOf(p) === null ? "" : `<span class="prow-tags">${pctOf(p) ? `<span class="tag sale">خصم ${pctOf(p)}%</span>` : ""}${p.is_visible ? "" : `<span class="tag">مخفي</span>`}${p.is_available ? "" : `<span class="tag warn">نفد</span>`}${promoFavs(p.id) ? `<span class="tag fav" title="أضافه زبائن للمفضلة">❤️ ${promoFavs(p.id)}</span>` : ""}${promoWaiting(p.id) ? `<span class="tag bell" title="ينتظرون توفره">🔔 ${promoWaiting(p.id)}</span>` : ""}${ATHR.stockOf(p) !== null ? `<span class="tag stock${ATHR.stockOf(p) === 0 ? " out" : isLow(p) ? " low" : ""}" title="الكمية في المخزون">📦 ${ATHR.stockOf(p)}</span>` : ""}</span>`}
                                </span>
                            </button>
                            <button type="button" class="vis-switch" role="switch" aria-checked="${p.is_visible}" data-toggle-visible="${esc(p.id)}" title="${p.is_visible ? "ظاهر في المتجر — اضغط للإخفاء" : "مخفي — اضغط للإظهار"}" aria-label="ظاهر في المتجر"><span></span></button>
                            <button type="button" class="ab-mini prow-more" data-row-menu="${esc(p.id)}" aria-expanded="${A.rowMenu === p.id}" aria-label="خيارات أخرى">${icon("dots")}</button>
                            ${A.rowMenu === p.id ? `<div class="prow-menu">
                                ${q ? "" : `<button type="button" class="ab-mini" data-move="products" data-i="${i}" data-dir="-1"${i === 0 ? " disabled" : ""}>▲ للأعلى</button>
                                <button type="button" class="ab-mini" data-move="products" data-i="${i}" data-dir="1"${i === products.length - 1 ? " disabled" : ""}>▼ للأسفل</button>`}
                                <button type="button" class="ab-mini" data-copy-product="${esc(p.id)}">نسخ</button>
                                <button type="button" class="ab-mini danger" data-del-product="${esc(p.id)}">حذف</button>
                            </div>` : ""}
                        </li>`).join("") || `<li class="adm-empty">لا توجد منتجات مطابقة.</li>`}
                </ul>
                <p class="adm-muted">اضغط على المنتج لتعديله. المفتاح يُظهر أو يخفي المنتج، و«⋯» للترتيب والنسخ والحذف.</p>
            </section>
            ${bulkCard()}
            ${card("✨ وصف المنتجات بالذكاء الاصطناعي", `
                <p class="adm-sentence">${noDesc ? `${noDesc} منتج بدون وصف خاص (يظهر لها وصف القسم).` : "كل المنتجات لها وصف خاص ✓"}</p>
                ${noDesc ? `<button class="ab ab-primary ab-sm" type="button" data-a="ai-bulk">✨ اكتب وصفاً لـ ${noDesc} منتج</button>` : ""}
                <small class="adm-muted">يكتب وصفاً قصيراً بالعربي من اسم المنتج وقسمه ولونه، ويضعه في المسودة لتراجعه ثم تنشر. يحتاج مفتاح الذكاء الاصطناعي من تبويب «النصوص».</small>`)}
            ${card("📥 Excel: تنزيل ورفع المنتجات", `
                <div class="inline">
                    <button class="ab ab-soft ab-sm" type="button" data-a="xlsx-products">⬇️ تنزيل المنتجات (Excel)</button>
                    <label class="ab ab-ghost ab-sm">⬆️ رفع ملف معدّل<input type="file" accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" data-import-products hidden></label>
                </div>
                <small class="adm-muted">نزّل الملف، وعدّل فيه السعر أو الخصم أو الكمية أو الإظهار من تطبيق Excel أو Google Sheets، ثم ارفعه هنا. نعرض لك التغييرات قبل تطبيقها، وتُحفظ في المسودة حتى تنشر.</small>`)}`;
    }

    function productEditor(id) {
        const p = A.draft.products.find((x) => x.id === id);
        if (!p) return "";
        const base = `products.#${p.id}`;
        const images = p.media.filter((m) => m.type === "image");
        const video = p.media.find((m) => m.type === "video");
        const cats = [["", "بدون قسم"], ...A.draft.categories.map((c) => [c.id, c.name || "قسم بدون اسم"])];
        const colors = [["", "بدون لون"], ...cfg().colors.map((c) => [c.id, c.name || "لون بدون اسم"])];

        return `
            <div class="adm-sheet-head">
                <h2>${esc(p.name || "منتج جديد")}</h2>
                <button class="adm-icon" type="button" data-a="close-sheet" aria-label="إغلاق">×</button>
            </div>
            <div class="af-stack">
                <div class="adm-card flat">
                    <h3>صورة المنتج</h3>
                    ${uploadButton(p.image_url ? "تغيير الصورة" : "اختيار صورة", `data-upload="${base}.image_url" data-kind="product"`, { current: p.image_url })}
                    <small class="adm-muted">يفضّل صورة عمودية بنسبة 4:5 بخلفية نظيفة وإضاءة جيدة.</small>
                </div>
                ${text(`${base}.name`, "اسم المنتج", { max: 120 })}
                <div class="adm-card flat price-box">
                    <div class="two">
                        <label class="af"><span>السعر الأصلي</span><input class="ai" type="number" inputmode="decimal" step="0.001" min="0" data-price-base="${esc(p.id)}" value="${basePrice(p) === null || basePrice(p) === undefined ? "" : esc(basePrice(p))}"></label>
                        <label class="af"><span>الخصم %</span><input class="ai" type="number" inputmode="decimal" step="1" min="0" max="90" data-price-pct="${esc(p.id)}" value="${pctOf(p) || ""}" placeholder="بدون خصم"></label>
                    </div>
                    <div class="pct-chips">${[10, 15, 20, 25, 30, 50].map((n) => `<button type="button" class="ab-mini${pctOf(p) === n ? " on" : ""}" data-price-quick="${n}" data-id="${esc(p.id)}">${n}%</button>`).join("")}${pctOf(p) ? `<button type="button" class="ab-mini danger" data-price-quick="0" data-id="${esc(p.id)}">إزالة الخصم</button>` : ""}</div>
                    <p class="price-note" id="priceNote">${priceNote(p)}</p>
                </div>
                <div class="two">
                    ${select(`${base}.category_id`, "القسم", cats)}
                    ${select(`${base}.color_id`, "لون الكاسة", colors)}
                </div>
                ${area(`${base}.description`, "الوصف", { rows: 3, placeholder: (A.draft.categories.find((c) => c.id === p.category_id) || {}).description ? `إذا تركته فارغاً يظهر وصف القسم: ${(A.draft.categories.find((c) => c.id === p.category_id) || {}).description}` : "" })}
                <button class="ab ab-soft ab-sm ai-btn" type="button" data-ai-desc="${esc(p.id)}">✨ اكتب الوصف بالذكاء الاصطناعي</button>
                ${cfg().order.delivery.some((d) => d.enabled && d.pricing === "per_kg") ? number(`${base}.weight_g`, "الوزن مع التغليف (غرام)", { step: "10", min: "1", help: "يُستخدم لحساب التوصيل بالكيلو." }) : ""}
                ${toggle(`${base}.is_visible`, "ظاهر في المتجر")}
                ${toggle(`${base}.is_best_seller`, "من «الأكثر طلباً»", { help: "يظهر في قسم الأكثر طلباً أعلى الصفحة الرئيسية مع شارة على صورته (يحتاج منتجين على الأقل)." })}
                ${toggle(`${base}.is_new_arrival`, "من «وصل حديثاً»")}
                <div class="adm-card flat stock-box">
                    <label class="af"><span>📦 الكمية في المخزون</span><input class="ai" type="number" inputmode="numeric" step="1" min="0" data-stock="${esc(p.id)}" value="${ATHR.stockOf(p) === null ? "" : ATHR.stockOf(p)}" placeholder="بدون حد (لا أتابع الكمية)">
                        <small>تنقص تلقائياً مع كل طلب، وعند الصفر يصير المنتج «نفد» وحده. اتركها فارغة إذا ما تتابع الكمية.</small></label>
                    ${ATHR.stockOf(p) === null
                        ? `<label class="at"><input type="checkbox" data-sold-out="${esc(p.id)}"${p.is_available ? "" : " checked"}><span class="at-ui" aria-hidden="true"></span><span class="at-text"><b>نفد من المخزون</b><small>يبقى ظاهرًا مع شارة «نفد المخزون» ولا يمكن طلبه.</small></span></label>`
                        : `<p class="stock-state ${ATHR.stockOf(p) > 0 ? (ATHR.stockOf(p) <= (Number(cfg().sales.low_stock) || 0) ? "low" : "ok") : "out"}">${ATHR.stockOf(p) > 0 ? `متوفر: ${ATHR.stockOf(p)} قطعة${ATHR.stockOf(p) <= (Number(cfg().sales.low_stock) || 0) ? " · قربت تخلص" : ""}` : "نفد من المخزون (0)"}</p>`}
                </div>

                ${costBox(p)}
                ${componentsBox(p, base)}
                <div class="adm-card flat">
                    <h3>صور وفيديو إضافية</h3>
                    <ul class="media-list">
                        ${images.map((m, i) => `<li>
                            <img src="${esc(m.url)}" alt="">
                            <div class="row-ctrl">
                                <button type="button" class="ab-mini" data-media-move="${esc(p.id)}" data-i="${i}" data-dir="-1"${i === 0 ? " disabled" : ""} aria-label="تحريك للأعلى">▲</button>
                                <button type="button" class="ab-mini" data-media-move="${esc(p.id)}" data-i="${i}" data-dir="1"${i === images.length - 1 ? " disabled" : ""} aria-label="تحريك للأسفل">▼</button>
                                <button type="button" class="ab-mini danger" data-media-del="${esc(p.id)}" data-i="${i}">حذف</button>
                            </div>
                        </li>`).join("")}
                    </ul>
                    ${images.length < 5 ? uploadButton(`إضافة صور (${images.length} من 5)`, `data-media-add="${esc(p.id)}" multiple`) : `<small class="adm-muted">وصلت للحد الأقصى: 5 صور.</small>`}
                    <hr>
                    <h3>فيديو المنتج</h3>
                    ${video ? `<video class="vid-prev" src="${esc(video.url)}" controls playsinline muted></video>` : ""}
                    <div class="inline">
                        <label class="ab ab-soft ab-sm">${video ? "استبدال الفيديو" : "رفع فيديو"}<input type="file" accept="video/*" data-video-for="${esc(p.id)}" hidden></label>
                        ${video ? `<button type="button" class="ab-mini danger" data-video-del="${esc(p.id)}">إزالة الفيديو</button>` : ""}
                    </div>
                    ${videoQuality("productVideoQuality", "720")}
                    ${text(`${base}.video_url`, "رابط فيديو خارجي (اختياري)", { dir: "ltr", placeholder: "https://", help: "لفيديو طويل ضع رابط يوتيوب أو إنستغرام، فيظهر زر «شاهد فيديو المنتج»." })}
                </div>
                ${productLinkBox(p)}
                <button class="ab ab-primary ab-block" type="button" data-a="close-sheet">تم</button>
            </div>`;
    }

    // باقة من عدة منتجات: التوفر والمخزون من المكونات، والخصم من مخزون كل مكوّن عند الطلب
    function componentsBox(p, base) {
        const comps = Array.isArray(p.components) ? p.components : [];
        const others = [["", "اختر منتجاً"], ...A.draft.products.filter((x) => x.id !== p.id && x.is_visible !== false && !(x.components && x.components.length)).map((x) => [x.id, ATHR.productLabel(x, cfg())])];
        const info = comps.length ? (() => {
            const rows = comps.map((c) => ({ prod: A.draft.products.find((x) => x.id === c.id), qty: Math.max(1, Math.floor(Number(c.qty) || 1)) })).filter((r) => r.prod);
            const sep = rows.reduce((sum, r) => sum + Number(r.prod.price) * r.qty, 0);
            const avails = rows.map((r) => (ATHR.stockOf(r.prod) === null ? null : Math.floor(ATHR.stockOf(r.prod) / r.qty))).filter((x) => x !== null);
            const out = rows.some((r) => r.prod.is_available === false || ATHR.stockOf(r.prod) === 0);
            const save = r3(sep - Number(p.price));
            return `<p class="adm-sentence">المكونات منفصلة: ${money(sep)} · سعر الباقة: ${money(p.price)}${save > 0 ? ` · التوفير الحقيقي ${money(save)}` : save < 0 ? ` · ⚠️ سعر الباقة أعلى من مجموع مكوناتها` : ""}</p>
                <p class="stock-state ${out || avails.some((x) => x <= 0) ? "out" : "ok"}">${out || avails.some((x) => x <= 0) ? "غير متاحة: أحد مكوناتها نفد" : avails.length ? `تكفي مخزون المكونات لـ ${Math.min(...avails)} باقة` : "المكونات بلا تتبع مخزون"}</p>`;
        })() : "";
        return `<div class="adm-card flat comp-box">
            <h3>🧩 باقة من عدة منتجات</h3>
            <small class="adm-muted">اختياري. حدّد المنتجات والكميات داخل الباقة: يرتبط توفرها بمخزون مكوناتها، ولا تُباع إذا نفد أحدها، ويُخصم من مخزون كل مكوّن عند الطلب. مخزون الباقة نفسها يُتجاهل. المكونات يجب أن تكون منتجات ظاهرة في المتجر.</small>
            <ul class="lst">${comps.map((c, i) => `<li class="lst-row">
                ${select(`${base}.components.${i}.id`, "المنتج", others, { rerender: true })}
                <label class="af sm"><span>الكمية</span><input class="ai" type="number" inputmode="numeric" step="1" min="1" data-bind="${base}.components.${i}.qty" data-type="number" data-rerender value="${esc(c.qty ?? 1)}"></label>
                <button type="button" class="ab-mini danger" data-comp-del="${esc(p.id)}" data-i="${i}">حذف</button>
            </li>`).join("")}</ul>
            ${comps.length < 8 ? `<button class="ab ab-ghost ab-sm" type="button" data-comp-add="${esc(p.id)}">+ إضافة منتج للباقة</button>` : ""}
            ${info}
        </div>`;
    }

    // رابط صفحة المنتج للمشاركة في إنستغرام وتيك توك وواتساب
    function productLinkBox(p) {
        const published = A.server && A.server.products.some((x) => x.id === p.id) && p.slug;
        if (!published) return `<p class="adm-muted">بعد النشر يصبح لهذا المنتج رابط خاص تشاركه في إنستغرام وتيك توك وواتساب، ويظهر في جوجل.</p>`;
        const url = siteLink(ATHR.url.product(p));
        return `<div class="adm-card flat">
            <h3>رابط المنتج</h3>
            <code class="adm-link-box" dir="ltr">${esc(decodeURI(url))}</code>
            <div class="inline">
                <button class="ab ab-soft ab-sm" type="button" data-copy-text="${esc(url)}">نسخ الرابط</button>
                <a class="ab ab-ghost ab-sm" href="${esc(url)}" target="_blank" rel="noopener">فتح الصفحة</a>
            </div>
            <small class="adm-muted">للإعلانات: أضف في آخر الرابط <code dir="ltr">?ref=instagram</code> أو <code dir="ltr">?ref=tiktok</code> لتعرف من أين جاءت الطلبات.</small>
        </div>`;
    }

    function videoQuality(id, def) {
        const current = storage.get(id) || def;
        const opts = [["0", "الأصلية (بدون ضغط)"], ["1080", "عالية 1080p"], ["720", "متوسطة 720p"], ["480", "خفيفة 480p"]];
        return `<label class="af"><span>جودة الفيديو</span><select class="ai" data-pref="${id}">${opts.map(([v, l]) => `<option value="${v}"${v === String(current) ? " selected" : ""}>${l}</option>`).join("")}</select><small>الجودة الأخف ترفع أسرع ويفتحها الزبون أسرع.</small></label>`;
    }

    function openSheet(html) {
        const sheet = $("#admSheet");
        sheet.innerHTML = `<div class="adm-sheet-backdrop" data-a="close-sheet"></div><div class="adm-sheet-panel" role="dialog" aria-modal="true">${html}</div>`;
        sheet.hidden = false;
    }

    function refreshSheet() {
        const panel = $("#admSheet .adm-sheet-panel");
        if (!panel || !A.editing) return;
        const scroll = panel.scrollTop;
        panel.innerHTML = productEditor(A.editing);
        panel.scrollTop = scroll;
    }

    function closeSheet() {
        const sheet = $("#admSheet");
        if (!sheet) return;
        sheet.hidden = true;
        sheet.innerHTML = "";
        if (A.editing) {
            A.editing = null;
            renderTab({ keepScroll: true });
        } else if (A.restockRun || A.couponEdit) {
            A.restockRun = null;
            A.couponEdit = null;
            renderTab({ keepScroll: true });
        }
    }

    function editProduct(id) {
        A.editing = id;
        openSheet(productEditor(id));
    }

    function addProduct() {
        const p = newProduct();
        A.draft.products.unshift(p);
        A.productFilter = "";
        saveDraft();
        renderTab();
        editProduct(p.id);
    }

    // ---------- خصم المنتج: تكتب النسبة ويُحسب السعر الجديد تلقائياً ----------
    function pctOf(p) {
        return Number(p.old_price) > Number(p.price) && Number(p.old_price) > 0 ? Math.round((1 - p.price / p.old_price) * 1000) / 10 : 0;
    }

    function basePrice(p) {
        return Number(p.old_price) > Number(p.price) ? Number(p.old_price) : p.price;
    }

    function applyDiscount(p, base, pct) {
        const decimals = Number.isInteger(Number(cfg().order.decimals)) ? Number(cfg().order.decimals) : 3;
        const f = 10 ** decimals;
        if (!(base > 0)) {
            p.price = base > 0 || base === 0 ? base : null;
            p.old_price = null;
            return;
        }
        if (pct > 0 && pct <= 90) {
            p.old_price = Math.round(base * f) / f;
            p.price = Math.round(base * (1 - pct / 100) * f) / f;
        } else {
            p.price = Math.round(base * f) / f;
            p.old_price = null;
        }
    }

    function priceNote(p) {
        const pct = pctOf(p);
        if (!(Number(p.price) > 0)) return "اكتب السعر الأصلي للمنتج.";
        return pct
            ? `<span class="tag sale">خصم ${pct}%</span> الزبون يرى: <b>${money(p.price)}</b> <s>${money(p.old_price)}</s>`
            : "بدون خصم. اكتب نسبة الخصم أو اختر من الأزرار، ويُحسب السعر الجديد تلقائياً.";
    }

    function priceFromSheet(id, pctOverride) {
        const p = A.draft.products.find((x) => x.id === id);
        if (!p) return;
        const baseEl = $(`#admSheet [data-price-base="${id}"]`);
        const pctEl = $(`#admSheet [data-price-pct="${id}"]`);
        const base = baseEl && baseEl.value !== "" ? Number(ATHR.digits(baseEl.value)) : null;
        let pct = pctOverride !== undefined ? pctOverride : pctEl && pctEl.value !== "" ? Number(ATHR.digits(pctEl.value)) : 0;
        if (pct > 90) {
            pct = 90;
            toast("أقصى خصم 90%");
        }
        if (pct < 0 || Number.isNaN(pct)) pct = 0;
        if (pctEl && pctOverride !== undefined) pctEl.value = pct ? String(pct) : "";
        applyDiscount(p, base, pct);
        const note = $("#priceNote");
        if (note) note.innerHTML = priceNote(p);
        $$("#admSheet [data-price-quick]").forEach((b) => b.classList.toggle("on", Number(b.dataset.priceQuick) === pct && pct > 0));
        saveDraft();
    }

    // الكمية في المخزون: فارغ = بدون حد، والرقم يحدد «متوفر/نفد» تلقائياً
    function setStock(id, raw) {
        const p = A.draft.products.find((x) => x.id === id);
        if (!p) return;
        const txt = String(ATHR.digits(raw ?? "")).trim();
        p.stock = txt === "" ? null : Math.max(0, Math.floor(Number(txt) || 0));
        if (p.stock !== null) p.is_available = p.stock > 0;
        saveDraft();
    }

    function newProduct() {
        return {
            id: crypto.randomUUID(),
            name: "",
            price: null,
            old_price: null,
            category_id: A.draft.categories[0]?.id || null,
            image_url: "",
            is_available: true,
            is_visible: true,
            is_best_seller: false,
            is_new_arrival: true,
            slug: "",
            description: "",
            color_id: cfg().colors[0]?.id || "",
            video_url: "",
            weight_g: Number(cfg().order.default_weight_g) || 400,
            stock: null,
            components: null,
            media: []
        };
    }


    // =====================================================
    // TAB: GIFT — تحكم كامل في الهدية وبطاقة الإهداء
    // =====================================================

    const GIFT_FONTS = ["Aref Ruqaa", "Reem Kufi", "Amiri", "El Messiri", "Lalezar", "Rakkas", "Lemonada", "Marhey", "Cairo", "Tajawal", "Changa", "IBM Plex Sans Arabic"];
    const GIFT_SAMPLE = { to: "سارة", from: "مريم", msg: "كل عام وأنت بخير يا أغلى الناس ❤️", occasion: "birthday" };

    function giftFontLink() {
        const param = ATHR.FONT_PARAMS[cfg().gift.font];
        let link = document.getElementById("admGiftFont");
        if (!param) return;
        const href = `https://fonts.googleapis.com/css2?family=${param}&display=swap`;
        if (!link) {
            link = document.createElement("link");
            link.id = "admGiftFont";
            link.rel = "stylesheet";
            document.head.appendChild(link);
        }
        if (link.getAttribute("href") !== href) link.setAttribute("href", href);
    }

    function giftMini(gender = "") {
        const g = cfg().gift;
        return `<div class="gift-mini gift-page" id="giftMini${gender ? `-${gender}` : ""}" style="${esc(ATHR.views.giftStyle({ cfg: cfg() }, gender))}">
            <div class="gm-stage">
                <div class="gm-box"><span class="gm-lid"></span><span class="gm-body"></span></div>
                <b class="gm-title">${esc(ATHR.giftFill(g.title, { to: GIFT_SAMPLE.to, from: GIFT_SAMPLE.from, store: ATHR.storeName(cfg()) }))}</b>
            </div>
            <div class="gm-card">
                <small>${esc("إلى")}</small>
                <b class="gm-name">${esc(GIFT_SAMPLE.to)}</b>
                <span class="gm-msg">${esc(GIFT_SAMPLE.msg)}</span>
                <small>${esc(g.closing)} <b class="gm-from">${esc(GIFT_SAMPLE.from)}</b></small>
            </div>
        </div>`;
    }

    function giftWaSample() {
        return ATHR.withLang("ar", () => ATHR.giftWhatsApp({
            ...GIFT_SAMPLE,
            link: siteLink(`${ATHR.base()}g/aB3dE5fG7h`),
            store: ATHR.storeName(cfg()),
            config: cfg()
        }));
    }

    function refreshGiftPreview() {
        ["", "boy", "girl"].forEach((g) => {
            const mini = document.getElementById(`giftMini${g ? `-${g}` : ""}`);
            if (mini) mini.outerHTML = giftMini(g);
        });
        const wa = $("#giftWaPreview");
        if (wa) wa.textContent = giftWaSample();
    }

    function tabGift() {
        const s = cfg().sales;
        const D = ATHR_DEFAULTS.gift;
        giftFontLink();
        const occ = ATHR.GIFT_OCCASIONS.map((o) => {
            const base = `config.gift.occasions.${o.id}`;
            return `<li class="item-card">
                ${o.id === "other" ? `<b>${o.emoji} ${esc(o.name)} <small class="adm-muted">(يظهر دائماً)</small></b>` : toggle(`${base}.enabled`, `${o.emoji} ${o.name}`)}
                <div class="two">
                    ${text(`${base}.emoji`, "الرمز", { placeholder: o.emoji, max: 8 })}
                    ${text(`${base}.name`, "الاسم في صفحة الطلب", { placeholder: o.name, max: 30 })}
                </div>
                ${text(`${base}.title`, "العنوان في البطاقة", { placeholder: o.title, max: 40 })}
                ${o.id === "other" ? "" : text(`${base}.for`, "سطر المناسبة في رسالة واتساب", { placeholder: o.for, max: 60 })}
                ${area(`${base}.msgs`, "رسائل مقترحة للزبون (كل سطر رسالة)", { rows: 2, placeholder: o.msgs.join("\n") })}
            </li>`;
        }).join("");
        return `
            <section class="adm-card gift-top">
                <div class="adm-row-between">
                    <div><h2>🎁 الهدية وبطاقة الإهداء</h2><p class="adm-muted">غيّر الشكل والألوان والخط والنصوص والرسالة، ثم شاهدها قبل النشر.</p></div>
                </div>
                ${giftMini()}
                <button class="ab ab-primary ab-block" type="button" data-a="gift-preview">👁️ معاينة البطاقة كاملة (قبل النشر)</button>
            </section>
            ${card("التشغيل", `
                ${toggle("config.sales.gift_enabled", "تفعيل «هدية لشخص» في إتمام الطلب", { rerender: true, help: "يختار الزبون «لي» أو «هدية لشخص»، ويكتب رقمه ورقم المُهدى إليه وولايته وعنوانه ورسالة الهدية." })}
                ${s.gift_enabled ? `${toggle("config.sales.gift_card", "بطاقة إهداء رقمية للمُهدى إليه", { help: "صفحة الصندوق والبطاقة التي تتحكم في شكلها هنا. يرسلها صاحب الهدية بعد الطلب، ورابطها يصلك في رسالة الطلب." })}
                ${toggle("config.sales.gift_banner", "بنر «أرسلها هدية» في الصفحة الرئيسية")}
                ${toggle("config.sales.gift_button", "زر «أرسله هدية» في صفحة المنتج والسلة")}
                ${toggle("config.sales.gift_prepaid", "الهدايا بالدفع المسبق فقط", { help: "يُخفي «الدفع عند الاستلام» في طلبات الهدايا حتى لا يُطلب المبلغ من المُهدى إليه." })}` : ""}`)}
            ${card("👦 ولد أو 👧 بنت", `
                ${toggle("config.gift.genders.enabled", "الزبون يختار: الهدية لولد أو لبنت", { rerender: true, help: "خانة إجبارية في طلب الهدية. بطاقة الإهداء والصندوق يتلوّنان حسب الاختيار، ويظهر في رسالة الطلب حتى تغلّف الهدية بنفس اللون." })}
                ${cfg().gift.genders.enabled === false ? "" : ["boy", "girl"].map((id) => {
                    const base = `config.gift.genders.${id}`;
                    const D = ATHR_DEFAULTS.gift.genders[id];
                    return `<div class="item-card gfor-admin ${id}">
                        <b>${D.emoji} ${id === "boy" ? "الولد — أزرق وأبيض" : "البنت — وردي وأبيض"}</b>
                        ${giftMini(id)}
                        <div class="two">
                            ${text(`${base}.label`, "الاسم في صفحة الطلب", { placeholder: D.label, max: 20 })}
                            ${text(`${base}.emoji`, "الرمز", { placeholder: D.emoji, max: 8 })}
                        </div>
                        <div class="two">
                            ${colorField(`${base}.colors.bg`, "خلفية الصفحة")}
                            ${colorField(`${base}.colors.box`, "لون الصندوق")}
                        </div>
                        <div class="two">
                            ${colorField(`${base}.colors.ribbon`, "لون الشريطة")}
                            ${colorField(`${base}.colors.accent`, "لون الاسم")}
                        </div>
                        <div class="inline">
                            <button class="ab ab-ghost ab-sm" type="button" data-a="gift-preview" data-gender="${id}">👁️ معاينة بطاقة ${id === "boy" ? "الولد" : "البنت"}</button>
                            <button class="ab-mini" type="button" data-gfor-reset="${id}">الألوان الأصلية</button>
                        </div>
                    </div>`;
                }).join("")}`, "الولد أزرق مع أبيض، والبنت وردي مع أبيض. تقدر تغيّر أي لون.")}
            ${card("الألوان العامة", `
                <p class="adm-muted" style="margin:0">${cfg().gift.genders.enabled === false ? "ألوان بطاقة الإهداء." : "تُستخدم فقط إذا أطفأت اختيار الولد والبنت."}</p>
                <div class="two">
                    ${colorField("config.gift.colors.bg", "خلفية الصفحة")}
                    ${colorField("config.gift.colors.box", "لون الصندوق")}
                </div>
                <div class="two">
                    ${colorField("config.gift.colors.ribbon", "لون الشريطة والذهبي")}
                    ${colorField("config.gift.colors.paper", "لون ورقة البطاقة")}
                </div>
                <div class="two">
                    ${colorField("config.gift.colors.ink", "لون الكتابة")}
                    ${colorField("config.gift.colors.accent", "لون الاسم")}
                </div>
                <div class="inline">
                    <button class="ab-mini" type="button" data-gift-theme="classic">عنابي وذهبي</button>
                    <button class="ab-mini" type="button" data-gift-theme="night">كحلي وفضي</button>
                    <button class="ab-mini" type="button" data-gift-theme="rose">وردي ناعم</button>
                    <button class="ab-mini" type="button" data-gift-theme="green">أخضر ملكي</button>
                    <button class="ab-mini" type="button" data-gift-theme="black">أسود فاخر</button>
                </div>`, "اختر ألواناً جاهزة أو لوّن كل جزء بنفسك.")}
            ${card("الخط", `
                ${select("config.gift.font", "خط الاسم والعنوان والرسالة", [...GIFT_FONTS.map((f) => [f, f === "Aref Ruqaa" ? "Aref Ruqaa (رقعة مزخرف)" : f]), ["system", "خط الجوال العادي"]], { rerender: true })}`)}
            ${card("المؤثرات", `
                ${toggle("config.gift.stars", "نجوم تلمع في الخلفية")}
                ${toggle("config.gift.confetti", "قصاصات ملونة عند الفتح")}
                ${toggle("config.gift.tag", "بطاقة صغيرة باسم المُهدى إليه على الصندوق")}
                ${toggle("config.gift.vibrate", "اهتزاز خفيف للجوال عند الفتح")}`)}
            ${card("نصوص صفحة البطاقة", `
                ${text("config.gift.kicker", "الجملة الصغيرة فوق العنوان", { placeholder: D.kicker, max: 60 })}
                ${text("config.gift.title", "العنوان", { placeholder: D.title, max: 80 })}
                ${text("config.gift.button", "زر الفتح", { placeholder: D.button, max: 30 })}
                ${text("config.gift.hint", "التلميح تحت الزر", { placeholder: D.hint, max: 60 })}
                ${text("config.gift.closing", "قبل اسم صاحب الهدية", { placeholder: D.closing, max: 40 })}
                ${text("config.gift.empty_msg", "الرسالة إذا لم يكتب الزبون رسالة", { placeholder: D.empty_msg, max: 120 })}
                ${text("config.gift.footer", "السطر الأخير في البطاقة", { placeholder: D.footer, max: 80 })}`,
                "{to} = اسم المُهدى إليه · {from} = اسم صاحب الهدية · {store} = اسم المتجر")}
            ${card("رسالة واتساب للمُهدى إليه", `
                ${area("config.gift.wa", "نص الرسالة", { rows: 12, placeholder: D.wa })}
                <div class="offer-preview"><small class="adm-muted">هكذا تصل (مثال):</small><pre id="giftWaPreview">${esc(giftWaSample())}</pre></div>
                <button class="ab-mini" type="button" data-gift-wa-reset>الرجوع للرسالة الأصلية</button>`,
                "{to} المُهدى إليه · {from} صاحب الهدية · {occasion} سطر المناسبة · {link} رابط البطاقة · {store} المتجر. رسالة صاحب الهدية لا تُكتب في واتساب أبداً حتى تبقى مفاجأة، وتظهر فقط داخل البطاقة. السطر الذي قيمته فارغة يُحذف تلقائياً، والكلام بين *نجمتين* يظهر عريضاً في واتساب.")}
            ${card("المناسبات", `
                ${toggle("config.gift.custom_occasion", "✏️ الزبون يكتب مناسبة أخرى بنفسه", { help: "يظهر زر «مناسبة أخرى» في صفحة الطلب، فيكتب الزبون اسمها (مثل: عيد الأم، ترقية، نجاح). يظهر الاسم في بطاقة الإهداء ورسالة واتساب ورسالة الطلب." })}
                <ul class="items">${occ}</ul>`, "اترك الخانة فارغة لتبقى على النص الأصلي. أطفئ أي مناسبة لا تريدها في صفحة الطلب.")}
            ${card("البنر وزر الهدية", `
                ${text("config.gift.banner_title", "عنوان البنر في الصفحة الرئيسية", { placeholder: D.banner_title, max: 60 })}
                ${text("config.gift.banner_text", "النص تحت العنوان", { placeholder: D.banner_text, max: 120 })}
                ${text("config.gift.banner_button", "زر البنر", { placeholder: D.banner_button, max: 20 })}
                ${text("config.gift.cta_title", "زر الهدية في صفحة المنتج", { placeholder: D.cta_title, max: 30 })}
                ${text("config.gift.cta_sub", "السطر الصغير تحت زر الهدية", { placeholder: D.cta_sub, max: 80 })}`)}`;
    }

    const GIFT_THEMES = {
        classic: { bg: "#4A0A14", box: "#8E1A2C", ribbon: "#F2C964", paper: "#FFF8EC", ink: "#3B2A20", accent: "#8E1A2C" },
        night: { bg: "#0E1B33", box: "#1F3B70", ribbon: "#D9DEE8", paper: "#F7F8FB", ink: "#1F2A3D", accent: "#1F3B70" },
        rose: { bg: "#7A2E4A", box: "#E07A9A", ribbon: "#FFE1A8", paper: "#FFF5F7", ink: "#4A2533", accent: "#C24D74" },
        green: { bg: "#0D3B2E", box: "#16664F", ribbon: "#E8C66A", paper: "#FBF8EE", ink: "#21342C", accent: "#16664F" },
        black: { bg: "#111111", box: "#222222", ribbon: "#D4AF37", paper: "#FFFDF7", ink: "#1E1E1E", accent: "#8C6A12" }
    };

    // =====================================================
    // TAB 2: AD
    // =====================================================

    // الإعلان الأول محفوظ في config.ad نفسه، والإضافية في config.ad.more (نفس الحقول)
    const adPath = (i) => (i === 0 ? "config.ad" : `config.ad.more.${i - 1}`);

    function tabAd() {
        const ad = cfg().ad;
        if (!Array.isArray(ad.more)) ad.more = [];
        const n = 1 + ad.more.length;
        const off = ATHR.adSlides(cfg()).filter((x) => !ATHR.adOn(x)).length;
        let top = toggle("config.ad.show", "إظهار الإعلانات في المتجر");
        if (n > 1) top += toggle("config.ad.auto", "تقليب تلقائي", { help: "يتغيّر الإعلان كل 3 ثواني، ويوقف لما الزبون يلمسه." });
        top += `<p class="adm-muted">${n > 1
            ? `عندك ${n} إعلانات${off ? `، منها ${off} مخفي ما يظهر للزبون` : ""}. الزبون يسحب الإعلان يمين ويسار ويتغيّر، وتحته نقاط توضح كم إعلان.`
            : "تقدر تضيف أكثر من إعلان، والزبون يسحب الشاشة ويتغيّر الإعلان."}</p>`;
        top += `<p class="adm-muted">تقدر تخفي أي إعلان بمفتاح «يظهر في المتجر» داخل بطاقته بدون ما تحذفه، وترجّعه متى ما تبي.</p>`;
        let html = card("الإعلانات", top, "مستطيل يظهر أعلى الصفحة الرئيسية قبل الواجهة.");
        for (let i = 0; i < n; i++) html += adSlideCard(i, n);
        html += `<button class="ab ab-soft ab-block ad-add" type="button" data-a="ad-add">+ إضافة إعلان</button>`;
        if (n > 1) html += `<p class="adm-muted ad-tip">💡 خلّ كل الإعلانات بنفس المقاس (نفس الطول والعرض) عشان يطلع الشريط مرتّب.</p>`;
        return html;
    }

    function adSlideCard(i, n) {
        const base = adPath(i);
        const ad = getPath(base) || {};
        const tools = n > 1 ? `<div class="ad-tools">
                ${i > 0 ? `<button class="ab-mini" type="button" data-a="ad-move" data-i="${i}" data-dir="-1" aria-label="قدّم الإعلان ${i + 1}">⬆️ قبل</button>` : ""}
                ${i < n - 1 ? `<button class="ab-mini" type="button" data-a="ad-move" data-i="${i}" data-dir="1" aria-label="أخّر الإعلان ${i + 1}">⬇️ بعد</button>` : ""}
                <button class="ab-mini danger" type="button" data-a="ad-del" data-i="${i}" aria-label="حذف الإعلان ${i + 1}">🗑️ حذف</button>
            </div>` : "";
        const shown = ATHR.adOn(ad);
        let body = tools + toggle(`${base}.hidden`, "يظهر في المتجر", {
            off: true,
            rerender: true,
            help: shown ? "اقفل المفتاح لإخفاء الإعلان مؤقتاً. يبقى محفوظ بصورته ورابطه ومكانه." : "مخفي الآن ولا يظهر للزبون. شغّل المفتاح لإرجاعه بنفس مكانه."
        }) + select(`${base}.type`, "نوع الإعلان", [["image", "صورة جاهزة (تصميمي الخاص)"], ["video", "فيديو جاهز"], ["text", "تصميم نصي أعدّله هنا"]], { rerender: true });
        if (ad.type === "image") {
            body += `<div class="af"><span>صورة الإعلان</span>${uploadButton(ad.image_url ? "تغيير الصورة" : "اختيار صورة", `data-upload="${base}.image_url" data-kind="ad"`, { current: ad.image_url, remove: ad.image_url ? `data-clear="${base}.image_url"` : "" })}</div>`;
            body += text(`${base}.image_alt`, "وصف قصير للصورة (للقارئات الصوتية)");
        } else if (ad.type === "video") {
            body += `<div class="af"><span>فيديو الإعلان</span>${uploadButton(ad.video_url ? "استبدال الفيديو" : "رفع فيديو", `data-upload="${base}.video_url" data-kind="adVideo"`, { accept: "video/*", current: ad.video_url, remove: ad.video_url ? `data-clear="${base}.video_url"` : "" })}</div>`;
            body += videoQuality("adVideoQuality", "480");
            body += `<small class="adm-muted">الإعلان يظهر أول الصفحة، لذلك الأفضل جودة خفيفة ومدة قصيرة. يعمل تلقائياً بدون صوت وبتكرار.</small>`;
            body += text(`${base}.video_alt`, "وصف قصير للفيديو (للقارئات الصوتية)");
        } else {
            body += text(`${base}.title`, "العنوان", { max: 80 });
            body += area(`${base}.text`, "النص تحت العنوان", { rows: 2 });
            body += text(`${base}.button`, "نص الزر (اختياري)", { max: 30 });
            body += colorField(`${base}.bg`, "لون خلفية الإعلان");
        }
        body += text(`${base}.link`, "رابط عند الضغط على الإعلان (اختياري)", {
            dir: "ltr",
            placeholder: "https://  أو  c/clubs/",
            help: ad.type === "text" ? "إن لم تكتب رابطاً، يفتح الزر قسم المنتجات. لرابط قسم اكتب مثلاً c/clubs/" : "لرابط قسم اكتب مثلاً c/clubs/ ولمنتج انسخ رابطه من صفحة المنتج."
        });
        const title = (n > 1 ? `الإعلان ${i + 1}` : "الإعلان") + (shown ? "" : ` <span class="ad-off-badge">مخفي</span>`);
        const html = card(title, body);
        return shown ? html : html.replace('<section class="adm-card">', '<section class="adm-card ad-off">');
    }

    // نسخ حقول إعلان وكتابتها (عشان التقديم والتأخير والحذف بين الأول والإضافية)
    function adGet(i) {
        const src = getPath(adPath(i)) || {};
        const out = {};
        ATHR.AD_FIELDS.forEach((k) => { out[k] = src[k] ?? ""; });
        return out;
    }
    function adPut(i, slide) {
        const dst = getPath(adPath(i));
        if (dst) ATHR.AD_FIELDS.forEach((k) => { dst[k] = slide[k] ?? ""; });
    }

    // =====================================================
    // TAB 3: CATEGORIES & COLORS
    // =====================================================

    function tabCatalog() {
        const counts = new Map();
        A.draft.products.forEach((p) => counts.set(p.category_id, (counts.get(p.category_id) || 0) + 1));
        const cats = A.draft.categories;
        const colorCounts = new Map();
        A.draft.products.forEach((p) => colorCounts.set(p.color_id, (colorCounts.get(p.color_id) || 0) + 1));
        const colors = cfg().colors;

        return card("الأقسام", `
            <ul class="items">${cats.map((c, i) => `<li class="item-card">
                <div class="lst-row">
                    <input class="ai" data-bind="categories.#${esc(c.id)}.name" value="${esc(c.name)}" placeholder="اسم القسم" aria-label="اسم القسم">
                    <span class="adm-muted nowrap">${counts.get(c.id) || 0} منتج</span>
                </div>
                <div class="af"><span>صورة القسم</span>${uploadButton(c.image_url ? "تغيير الصورة" : "اختيار صورة", `data-upload="categories.#${esc(c.id)}.image_url" data-kind="category"`, { current: c.image_url ? ATHR.thumb(c.image_url, "s") : "", remove: c.image_url ? `data-clear="categories.#${esc(c.id)}.image_url"` : "" })}<small>تظهر في أعلى المتجر وفي القائمة. الأفضل صورة عمودية بنسبة 3:4 بخلفية بيج مثل باقي الأقسام.</small></div>
                <label class="af"><span>وصف القسم (يظهر في صفحته وفي جوجل)</span><textarea class="ai" rows="2" maxlength="300" data-bind="categories.#${esc(c.id)}.description" placeholder="مثال: أكواب سيراميك بشعارات الأندية، هدية مثالية لكل مشجع.">${esc(c.description || "")}</textarea></label>
                ${c.slug ? `<small class="adm-muted" dir="ltr">${esc(decodeURI(siteLink(ATHR.url.category(c))))}</small>` : ""}
                ${listControls("categories", i, cats.length)}
            </li>`).join("")}</ul>
            <button class="ab ab-ghost ab-sm" type="button" data-a="add-category">+ إضافة قسم</button>`, "رتّبها كما تريد ظهورها في المتجر. حذف قسم لا يحذف منتجاته، تصبح بدون قسم. اكتب لكل قسم وصفاً قصيراً بالكلمات التي يبحث بها الناس، فيساعد على الظهور في جوجل.")
        + card("ألوان الكاسات", `
            <ul class="lst">${colors.map((c, i) => `<li class="lst-row">
                <input type="color" data-bind="config.colors.${i}.hex" value="${esc(c.hex || "#ffffff")}" aria-label="درجة اللون">
                <input class="ai" data-bind="config.colors.${i}.name" value="${esc(c.name)}" placeholder="اسم اللون" aria-label="اسم اللون">
                <span class="adm-muted nowrap">${colorCounts.get(c.id) || 0}</span>
                ${listControls("config.colors", i, colors.length)}
            </li>`).join("")}</ul>
            <button class="ab ab-ghost ab-sm" type="button" data-a="add-color">+ إضافة لون</button>`, "يظهر اسم اللون ودائرته على بطاقة المنتج.");
    }

    // =====================================================
    // TEMPLATES: قوالب جاهزة للمتجر (معاينة مصغّرة + تطبيق + تراجع)
    // =====================================================

    const TPL_RADIUS = { sharp: "3px", medium: "8px", round: "15px" };

    function loadTemplateFonts() {
        const families = [...new Set(ATHR.TEMPLATES.flatMap((tp) => [tp.theme.font_head, tp.theme.font_body]))].filter((f) => ATHR.FONT_PARAMS[f]);
        const href = `https://fonts.googleapis.com/css2?${families.map((f) => `family=${ATHR.FONT_PARAMS[f]}`).join("&")}&display=swap`;
        let link = document.getElementById("admTplFonts");
        if (!link) {
            link = document.createElement("link");
            link.id = "admTplFonts";
            link.rel = "stylesheet";
            document.head.appendChild(link);
        }
        if (link.getAttribute("href") !== href) link.setAttribute("href", href);
    }

    function templateMock(tp) {
        const t = tp.theme;
        const c = cfg();
        const logo = c.logo_url || ATHR_DEFAULTS.logo_url;
        const photo = !/logo\.png$|\.svg$/.test(logo);
        const thumb = (url) => ATHR.thumb(url, "s") || asset(url);
        const prods = A.draft.products.filter((p) => p.is_visible && p.image_url);
        const imgs = prods.slice(0, 3).map((p) => thumb(p.image_url));
        while (imgs.length < 3) imgs.push(asset("images/brand/roa-placeholder.jpg"));
        const cats = A.draft.categories.map((cat) => {
            const p = prods.find((x) => x.category_id === cat.id);
            const img = cat.image_url ? thumb(cat.image_url) : p ? thumb(p.image_url) : "";
            return img && cat.name ? { name: cat.name, img } : null;
        }).filter(Boolean).slice(0, 4);
        const vars = `--p:${t.primary};--h:${t.hero};--b:${t.bg};--t:${t.text};--op:${ATHR.onColor(t.primary)};--fh:'${t.font_head}';--fb:'${t.font_body}';--rr:${TPL_RADIUS[t.radius] || "8px"}`;
        const title = (c.texts && c.texts.hero_title) || ATHR_DEFAULTS.texts.hero_title;
        const card = (src) => `<div class="tm-card"><span class="tm-img"><img src="${esc(src)}" alt="" loading="lazy"><i class="tm-plus">+</i></span><span class="tm-info"><span class="tm-name"></span><span class="tm-price">${esc(money(3.5))}</span><span class="tm-add">أضف للسلة</span></span></div>`;
        return `<div class="tm tm-${tp.id}${t.header === "light" ? " tm-light" : ""}" style="${esc(vars)}" aria-hidden="true">
            <div class="tm-top"><i class="tm-ic tm-menu"></i><i class="tm-ic tm-ic1"></i><span class="tm-logo${photo ? " photo" : ""}"><img src="${esc(asset(logo))}" alt=""></span><i class="tm-ic tm-ic2"></i><i class="tm-ic tm-cart"></i><span class="tm-search"></span></div>
            <div class="tm-hero${t.hero_pattern ? " pat" : ""}"><div class="tm-ht"><b>${esc(title)}</b><span class="tm-chips"><i></i><i></i></span><span class="tm-shots">${imgs.map((src) => `<img src="${esc(src)}" alt="" loading="lazy">`).join("")}</span></div></div>
            ${cats.length ? `<div class="tm-tiles">${cats.map((x, i) => `<span class="tm-tile${i === 0 ? " on" : ""}"><img src="${esc(x.img)}" alt="" loading="lazy"><i>${esc(x.name)}</i></span>`).join("")}</div>` : ""}
            <div class="tm-grid">${imgs.map(card).join("")}</div>
        </div>`;
    }

    function tabTemplates() {
        loadTemplateFonts();
        const c = cfg();
        const cur = ATHR.template(c);
        const edited = ATHR.templateEdited(c);
        return `
            ${A.prevTheme
                ? `<div class="adm-note tpl-undo"><span>✓ طبّقت قالب «${esc(cur.name)}»</span><button class="ab-mini" type="button" data-a="tpl-undo">تراجع</button></div>`
                : `<p class="adm-sentence">اختر شكلاً جاهزاً لمتجرك. القالب يغيّر الألوان والخطوط وشكل البطاقات والشريط العلوي، ومنتجاتك وصورك ونصوصك تبقى كما هي.</p>`}
            <div class="tpl-grid">${ATHR.TEMPLATES.map((tp) => {
                const on = tp.id === cur.id;
                const t = tp.theme;
                return `<article class="tpl-card${on ? " on" : ""}">
                    ${templateMock(tp)}
                    <div class="tpl-info">
                        <h3>${esc(tp.name)}${on ? ` <span class="tag ok">${edited ? "الحالي (معدّل)" : "الحالي"}</span>` : ""}</h3>
                        <p>${esc(tp.desc)}</p>
                        <div class="tpl-meta">${[t.primary, t.hero, t.bg].map((x) => `<span class="tpl-dot" style="background:${esc(x)}"></span>`).join("")}<small>${esc(t.font_head === "system" ? "خط الجهاز" : t.font_head)}</small></div>
                        <div class="inline">
                            ${on && !edited
                                ? `<button class="ab ab-soft ab-sm" type="button" disabled>✓ مطبّق</button>`
                                : `<button class="ab ab-primary ab-sm" type="button" data-a="tpl-apply" data-id="${tp.id}">${on ? "إرجاع ألوانه الأصلية" : "تطبيق القالب"}</button>`}
                            <button class="ab ab-ghost ab-sm" type="button" data-a="tpl-preview" data-id="${tp.id}">${icon("eye")} معاينة</button>
                        </div>
                    </div>
                </article>`;
            }).join("")}</div>
            <p class="adm-muted">بعد التطبيق تقدر تغيّر أي لون أو خط من «المظهر». لن يرى الزبائن أي تغيير حتى تضغط «نشر التغييرات».</p>`;
    }

    function templateTheme(id, base) {
        const tp = ATHR.TEMPLATES.find((x) => x.id === id);
        if (!tp) return null;
        return { ...ATHR.clone(base), ...ATHR.clone(tp.theme), template: tp.id };
    }

    function applyTemplate(id) {
        const next = templateTheme(id, cfg().theme);
        if (!next) return;
        if (!A.prevTheme) A.prevTheme = ATHR.clone(cfg().theme);
        cfg().theme = next;
        saveDraft();
        renderTab();
        toast(`طُبّق قالب «${ATHR.template(cfg()).name}» ✓ — اضغط «نشر التغييرات» ليظهر للزبائن`);
    }

    function undoTemplate() {
        if (!A.prevTheme) return;
        cfg().theme = A.prevTheme;
        A.prevTheme = null;
        saveDraft();
        renderTab({ keepScroll: true });
        toast("رجع الشكل السابق");
    }

    function previewTemplate(id) {
        const theme = templateTheme(id, cfg().theme);
        if (!theme) return;
        preview(undefined, { ...cfg(), theme });
    }

    // =====================================================
    // TAB 4: LOOK
    // =====================================================

    function tabLook() {
        const c = cfg();
        const tp = ATHR.template(c);
        return `<button class="adm-orders-tile alt look-tpl" type="button" data-tab="templates">
                <span class="aot-ico">${icon("layout")}</span>
                <span class="aot-txt"><b>القالب: ${esc(tp.name)}${ATHR.templateEdited(c) ? " (معدّل)" : ""}</b><small>غيّر شكل المتجر كاملاً بضغطة من «القوالب»</small></span>
                <span class="aot-go">${icon("back")}</span>
            </button>`
            + card("الألوان", `
                <div class="two">
                    ${colorField("config.theme.primary", "اللون الأساسي")}
                    ${colorField("config.theme.hero", "لون الواجهة الرئيسية (الهيرو)")}
                    ${colorField("config.theme.bg", "لون خلفية الصفحة")}
                    ${colorField("config.theme.text", "لون النصوص")}
                </div>
                ${select("config.theme.mode", "وضع العرض", [["auto", "تلقائي حسب جهاز الزائر"], ["light", "فاتح دائماً"], ["dark", "داكن دائماً"]], { help: "في الوضع الداكن تُستخدم خلفية ونصوص داكنة تلقائياً مع لونك الأساسي." })}
                <button class="ab ab-ghost ab-sm" type="button" data-a="reset-colors">إرجاع ألوان القالب الأصلية</button>`)
            + card("الاسم والشعار", `
                ${text("config.name", "اسم المتجر", { max: 40 })}
                <div class="af"><span>الشعار</span>${uploadButton("تغيير الشعار", `data-upload="config.logo_url" data-kind="logo"`, { current: c.logo_url })}<small>الشعار الحالي أبيض بخلفية شفافة ويظهر على اللون الأساسي.</small>${c.logo_url !== ATHR_DEFAULTS.logo_url ? `<button class="ab-mini" type="button" data-reset-logo>الرجوع للشعار الأصلي</button>` : ""}</div>
                ${toggle("config.logo_wide", "شعار عريض في الرأس", { help: "للشعار اللي فيه الاسم بسطر واحد (مثل ROA | روا). يظهر في منتصف الرأس بدون مربع." })}
                ${toggle("config.show_name", "إظهار اسم المتجر بجانب الشعار", { help: "أوقفه إذا كان الشعار نفسه فيه اسم المتجر. يبقى الاسم في جوجل ورسائل الطلب." })}
                ${select("config.logo_shape", "شكل الشعار", [["rounded", "زوايا مدوّرة"], ["circle", "دائري"], ["square", "مربع"]])}`)
            + card("الشكل العام", `
                ${select("config.theme.header", "الشريط العلوي", [["color", "بلون المتجر الأساسي"], ["light", "أبيض فاتح (الشعار يصير غامقاً)"]])}
                ${select("config.theme.radius", "استدارة الزوايا", [["sharp", "حادة"], ["medium", "متوسطة"], ["round", "مدوّرة كثيراً"]])}
                ${select("config.theme.grid_mobile", "عدد المنتجات في الصف على الجوال", [["2", "منتجان"], ["1", "منتج واحد"]], { type: "number" })}
                ${toggle("config.theme.show_search", "إظهار البحث")}
                ${text("config.texts.search_placeholder", "الكلمة داخل خانة البحث", { placeholder: "ابحث", max: 40 })}
                ${toggle("config.theme.visitor_mode", "زر المظهر للزائر (فاتح / داكن / تلقائي) في قائمة النقاط الثلاث", { help: "الزائر يختار ما يريحه، ويُحفظ اختياره على جهازه. «وضع العرض» أعلاه هو الافتراضي لمن لم يختر." })}
                ${toggle("config.theme.show_sort", "إظهار الترتيب حسب السعر")}
                ${toggle("config.theme.home_filter", "أزرار الأقسام السريعة فوق المنتجات في الرئيسية", { help: "الزائر يضغط على القسم فتظهر منتجاته فوراً بدون ما يتنقل." })}
                ${select("config.theme.page_size", "عدد المنتجات قبل زر «عرض المزيد»", [["8", "8 منتجات"], ["12", "12 منتجاً"], ["16", "16 منتجاً"], ["24", "24 منتجاً"], ["0", "الكل بدون زر (صفحة طويلة)"]], { type: "number", help: "صفحة أخف وأسرع على الجوال. الزائر يضغط «عرض المزيد» ليكمل." })}`)
            + card("الخطوط", `
                ${select("config.theme.font_head", "خط العناوين", HEAD_FONTS.map((f) => [f, f === "system" ? "خط الجهاز" : f]), { rerender: true })}
                ${select("config.theme.font_body", "خط النصوص", BODY_FONTS.map((f) => [f, f === "system" ? "خط الجهاز" : f]), { rerender: true })}
                ${fontSample()}`, "كلها خطوط مجانية من Google تدعم العربي والإنجليزي. الأولى في القائمة هي الأبسط والأوضح للقراءة.")
            + card("الواجهة الرئيسية", `
                ${toggle("config.theme.hero_show", "إظهار الواجهة الرئيسية")}
                ${toggle("config.theme.hero_compact", "واجهة مختصرة وصغيرة", { help: "العنوان وسطر واحد فيه: التوصيل المجاني، الدفع عند الاستلام، والتوصيل للخليج (من إعدادات التوصيل والدفع). أطفئه لترجع للواجهة الكبيرة بالنص والمزايا." })}
                ${toggle("config.theme.hero_pattern", "زخرفة المعيّنات في الخلفية")}
                <div class="af"><span>صورة خلفية للواجهة (اختياري)</span>${uploadButton(c.theme.hero_image ? "تغيير الصورة" : "اختيار صورة", `data-upload="config.theme.hero_image" data-kind="hero"`, { current: c.theme.hero_image, remove: c.theme.hero_image ? `data-clear="config.theme.hero_image"` : "" })}<small>تظهر خلف النص مع طبقة من لون الواجهة حتى يبقى النص واضحاً.</small></div>`);
    }

    // =====================================================
    // TAB 5: TEXTS
    // =====================================================

    function tabTexts() {
        const t = cfg().texts;
        const d = ATHR_DEFAULTS.texts;
        const tip = `<p class="adm-tokens">يمكنك كتابة هذه الرموز فتتحدّث تلقائياً: <code>{free}</code> حد التوصيل المجاني، <code>{ship}</code> سعر التوصيل، <code>{name}</code> اسم المتجر، <code>{phone}</code> رقم الواتساب.</p>`;
        return aiCard() + tip
            + card("شريط الإعلان أعلى الصفحة", `
                ${toggle("config.texts.announce_show", "إظهار شريط الإعلان")}
                ${text("config.texts.announce_text", "نص الإعلان", { placeholder: "مثال: خصم 20% على أكواب الأندية حتى نهاية الأسبوع", max: 140 })}`)
            + card("الواجهة الرئيسية", `
                ${text("config.texts.hero_title", "العنوان الرئيسي", { placeholder: d.hero_title, max: 60 })}
                ${area("config.texts.hero_text", "النص التعريفي", { rows: 3, placeholder: d.hero_text })}
                <div class="af"><span>المزايا الصغيرة تحت النص (حتى 4)</span>
                    <ul class="lst">${t.hero_features.map((f, i) => `<li class="lst-row">
                        <input class="ai" data-bind="config.texts.hero_features.${i}" value="${esc(f)}" aria-label="ميزة ${i + 1}" maxlength="40">
                        ${listControls("config.texts.hero_features", i, t.hero_features.length)}
                    </li>`).join("")}</ul>
                    ${t.hero_features.length < 4 ? `<button class="ab ab-ghost ab-sm" type="button" data-add-item="config.texts.hero_features">+ إضافة ميزة</button>` : ""}
                </div>`)
            + card("المنتجات والبحث", `
                ${text("config.texts.add_to_cart", "نص زر الإضافة للسلة", { placeholder: d.add_to_cart })}
                ${text("config.texts.sold_out", "نص «نفد المخزون»", { placeholder: d.sold_out })}`)
            + card("أسفل الصفحة", `
                ${area("config.texts.about", "نبذة عن المتجر", { rows: 2, placeholder: d.about })}
                ${text("config.texts.footer_delivery_title", "عنوان قسم التوصيل", { placeholder: d.footer_delivery_title })}
                ${area("config.texts.footer_delivery_text", "نص التوصيل والدفع", { rows: 3, help: "كل سطر فقرة مستقلة. اتركه فارغاً ليُكتب تلقائياً من أسعار التوصيل وطرق الدفع." })}
                ${text("config.texts.footer_contact_title", "عنوان قسم التواصل", { placeholder: d.footer_contact_title })}
                <div class="af"><span>روابط التواصل الاجتماعي</span>
                    <ul class="lst">${t.socials.map((s, i) => `<li class="lst-row wrap">
                        <input class="ai sm" data-bind="config.texts.socials.${i}.name" value="${esc(s.name)}" placeholder="الاسم" aria-label="الاسم">
                        <input class="ai" data-bind="config.texts.socials.${i}.url" value="${esc(s.url)}" placeholder="https://" dir="ltr" aria-label="الرابط">
                        ${listControls("config.texts.socials", i, t.socials.length)}
                    </li>`).join("")}</ul>
                    <button class="ab ab-ghost ab-sm" type="button" data-add-item="config.texts.socials">+ إضافة رابط</button>
                </div>`)
            + card("رسالة الطلب", `
                ${area("config.texts.thanks_text", "نص الخطوة الأخيرة بعد إتمام الطلب", { rows: 2, placeholder: d.thanks_text })}
                ${text("config.texts.wa_first_line", "أول سطر في رسالة واتساب", { placeholder: d.wa_first_line })}
                ${area("config.texts.wa_last_line", "آخر سطر في رسالة واتساب (اختياري)", { rows: 2, placeholder: "مثال: شكراً لتسوقكم من متجر روا ✨" })}`)
            ;
    }

    // =====================================================
    // TAB 6: ORDER & DELIVERY
    // =====================================================

    function tabOrder() {
        const o = cfg().order;
        const live = window.ATHR_RATES && window.ATHR_RATES.rates ? window.ATHR_RATES : null;
        const deliveries = o.delivery.map((d, i) => `<li class="item-card${d.enabled ? "" : " off"}">
            ${toggle(`config.order.delivery.${i}.enabled`, d.enabled ? "مفعّلة" : "متوقفة", { rerender: true })}
            ${text(`config.order.delivery.${i}.name`, "الاسم الذي يراه العميل")}
            <div class="two">
                ${select(`config.order.delivery.${i}.type`, "النوع", [["home", "توصيل إلى بيت العميل"], ["office", "استلام من مكتب (مثل مكتب جيناكم)"]])}
                ${select(`config.order.delivery.${i}.pricing`, "طريقة السعر", [["fixed", "سعر ثابت للطلب"], ["per_kg", "لكل كيلو (حسب الوزن)"]], { rerender: true })}
            </div>
            ${number(`config.order.delivery.${i}.price`, d.pricing === "per_kg" ? "السعر لكل كيلو" : "السعر", { help: d.pricing === "per_kg" ? "يُقرَّب الوزن لأعلى كيلو، والحد الأدنى كيلو واحد." : "" })}
            ${countryChecks(`config.order.delivery.${i}.countries`, "متاحة لـ")}
            ${text(`config.order.delivery.${i}.note`, "شرح قصير (اختياري)")}
            <div class="two">
                ${text(`config.order.delivery.${i}.eta`, "مدة التوصيل المتوقعة (تظهر للعميل)", { placeholder: "مثال: 2-4 أيام عمل" })}
                ${number(`config.order.delivery.${i}.eta_days`, "أقصى عدد أيام (لحساب التأخر)", { step: "1", min: "0", help: "اختياري. يُستخدم فقط في تقرير الطلبات المتأخرة." })}
            </div>
            ${listControls("config.order.delivery", i, o.delivery.length)}
        </li>`).join("");

        const payments = o.payments.map((p, i) => {
            const base = `config.order.payments.${i}`;
            let extra = "";
            if (p.type === "bank") {
                extra = `<div class="two">
                    ${text(`${base}.bank.number`, "الرقم المفعّل للتحويل", { dir: "ltr" })}
                    ${text(`${base}.bank.bank`, "اسم البنك")}
                    ${text(`${base}.bank.holder`, "اسم صاحب الحساب")}
                    ${text(`${base}.bank.account`, "رقم الحساب", { dir: "ltr" })}
                    ${text(`${base}.bank.swift`, "رمز SWIFT", { dir: "ltr" })}
                    ${text(`${base}.bank.iban`, "IBAN", { dir: "ltr" })}
                </div><small class="adm-muted">اترك ما لا تريده فارغاً فلا يظهر للعميل.</small>`;
            } else if (p.type === "online") {
                extra = text(`${base}.link`, "رابط الدفع الإلكتروني", { dir: "ltr", placeholder: "https://", help: "لا تُفعّل الطريقة قبل كتابة الرابط." });
            }
            return `<li class="item-card${p.enabled ? "" : " off"}">
                ${toggle(`${base}.enabled`, p.enabled ? "مفعّلة" : "متوقفة", { rerender: true })}
                <div class="two">
                    ${text(`${base}.name`, "الاسم")}
                    ${select(`${base}.type`, "نوع الطريقة", [["cod", "عند الاستلام"], ["bank", "تحويل بنكي"], ["online", "دفع إلكتروني"], ["other", "أخرى"]], { rerender: true })}
                </div>
                ${p.type === "cod" ? number(`${base}.min_total`, "أقل قيمة للطلب للدفع عند الاستلام", { help: "إذا كان مبلغ الطلب أقل منها يظهر للعميل التحويل البنكي فقط. اتركها فارغة لكل الطلبات." }) : ""}
                ${area(`${base}.note`, "الشرح الذي يظهر للعميل", { rows: 2 })}
                ${countryChecks(`${base}.countries`, "متاحة لـ")}
                ${extra}
                ${listControls("config.order.payments", i, o.payments.length)}
            </li>`;
        }).join("");

        return card("واتساب", text("config.order.whatsapp", "رقم واتساب الذي تصلك عليه الطلبات", { dir: "ltr", type: "tel", help: "اكتبه مع رمز الدولة. إن كتبت 8 أرقام فقط يُضاف رمز عُمان 968." }))
            + card("العملة", `<div class="two">
                ${text("config.order.currency", "رمز العملة", { max: 8 })}
                ${select("config.order.decimals", "عدد الخانات العشرية", [["3", "3 خانات (مثل 3.500)"], ["2", "خانتان"], ["1", "خانة واحدة"], ["0", "بدون كسور"]], { type: "number" })}
            </div>`)
            + card("دول الخليج والعملات", `
                ${toggle("config.order.auto_rates", "تحديث أسعار الصرف تلقائياً كل يوم", { rerender: true, help: "تتغير أسعار العملات في المتجر حسب السوق بدون أي تدخل منك. أطفئه إذا تريد تكتب الأسعار بنفسك." })}
                ${o.auto_rates !== false ? `<p class="adm-sentence">${live ? `آخر تحديث للأسعار: <b dir="ltr">${esc(live.date || "")}</b>` : "تُجلب الأسعار مع التحديث القادم للمتجر (خلال ساعة)."}</p>` : ""}
                <ul class="items">${o.countries.map((c, i) => {
                    const base = ATHR_COUNTRIES.find((x) => x.code === c.code) || c;
                    const liveRate = live && live.rates[base.currency];
                    return `<li class="item-card">
                    <b class="ctitle">${c.flag} ${esc(c.name)} <small class="adm-muted">${esc(c.currency_name)} (${esc(c.currency)})</small></b>
                    ${c.code === "OM" ? `<small class="adm-muted">العملة الأساسية للمتجر، والطلبات تُحسب بها.</small>` : `
                    ${toggle(`config.order.countries.${i}.enabled`, "متاحة في المتجر", { rerender: true })}
                    <div class="two">
                        ${text(`config.order.countries.${i}.symbol`, "رمز العملة", { max: 6 })}
                        ${o.auto_rates !== false && liveRate
                            ? `<div class="af"><span>سعر الصرف اليوم (تلقائي)</span><div class="adm-rate" dir="ltr">1 OMR = ${esc(String(liveRate))} ${esc(base.currency)}</div></div>`
                            : number(`config.order.countries.${i}.rate`, `سعر الصرف: 1 ر.ع = ؟ ${esc(c.symbol)}`, { step: "0.0001" })}
                    </div>`}
                </li>`;
                }).join("")}</ul>`, "الزبون يختار دولته من أعلى المتجر فتظهر الأسعار بعملتها تقريباً، وتظهر له طرق التوصيل والدفع المتاحة لدولته فقط.")
            + card("التوصيل", `
                <ul class="items">${deliveries}</ul>
                <button class="ab ab-ghost ab-sm" type="button" data-add-item="config.order.delivery">+ إضافة طريقة توصيل</button>
                <hr>
                ${toggle("config.order.free_enabled", "توصيل مجاني عند حد معيّن", { rerender: true })}
                ${o.free_enabled ? number("config.order.free_min", "حد التوصيل المجاني (قيمة الطلب)")
                    + select("config.order.free_scope", "التوصيل المجاني يشمل", [["office", "الاستلام من المكتب فقط"], ["all", "البيت والمكتب"]], { help: o.free_scope === "office" ? "ونفس الشي لأكواد «توصيل مجاني»." : "يُطبَّق على كل طرق التوصيل في الدول المختارة.", rerender: true })
                    + (o.free_scope === "office" ? number("config.order.free_home_price", "سعر التوصيل للبيت بعد الوصول للحد", { help: "مثال: 1 = التوصيل للبيت بريال بدل سعره. اتركه فاضي ليبقى البيت بسعره العادي." }) : "")
                    + countryChecks("config.order.free_countries", "التوصيل المجاني متاح لـ") : ""}
`)
            + card("نموذج الطلب", `
                ${number("config.order.max_qty", "أقصى كمية من المنتج الواحد", { step: "1", min: "1" })}
                ${toggle("config.order.show_wilaya", "إظهار حقل الولاية", { rerender: true })}
                ${o.show_wilaya ? toggle("config.order.wilaya_required", "جعل الولاية إلزامية على العميل") : ""}
                ${toggle("config.order.show_notes", "إظهار حقل الملاحظات")}`)
            + card("طرق الدفع", `
                <ul class="items">${payments}</ul>
                <button class="ab ab-ghost ab-sm" type="button" data-add-item="config.order.payments">+ إضافة طريقة دفع</button>`);
    }

    // =====================================================
    // صفحة «العروض والخصومات»
    // =====================================================

    // استخدام عرض الطقم: طلبات فيها المنتجان معاً وخصم باقة
    function bundleUse(b) {
        if (!b.a || !b.b || !A.ordersLoaded) return "";
        const list = liveOrders().filter((o) => o.discount_label === "خصم الباقة" && (o.items || []).some((it) => it.id === b.a) && (o.items || []).some((it) => it.id === b.b));
        const sales = list.reduce((x, o) => x + Number(o.total || 0), 0);
        return `<p class="adm-muted">الاستخدام: ${ordersAr(list.length)}${list.length ? ` · مبيعات ${money(sales)}` : ""}</p>`;
    }

    function offersReport(days) {
        if (!A.ordersLoaded) return `<p class="adm-muted">جاري تحميل الطلبات...</p>`;
        const since = days ? muscatDay(Date.now() - (days - 1) * 864e5) : "";
        const all = liveOrders().filter((o) => !since || muscatDay(orderTime(o)) >= since);
        const cp = all.filter((o) => o.coupon);
        const bd = all.filter((o) => Number(o.discount) > 0);
        const none = all.filter((o) => !o.coupon && !(Number(o.discount) > 0));
        const sum = (l, f) => l.reduce((x, o) => x + Number(f(o) || 0), 0);
        const withOffer = all.filter((o) => o.coupon || Number(o.discount) > 0);
        const aov = (l) => (l.length ? money(sum(l, (o) => o.total) / l.length) : NA);
        const disc = sum(all, (o) => Number(o.discount || 0) + Number(o.coupon_discount || 0));
        const cell = (label, val, sub = "") => `<div class="dash-k"><small>${label}</small><b>${val}</b>${sub ? `<small class="dash-d">${sub}</small>` : ""}</div>`;
        return `<div class="seg" role="group" aria-label="الفترة">${[[30, "30 يوماً"], [90, "90 يوماً"], [0, "الكل"]].map(([d, l]) => `<button type="button" data-offers-days="${d}" aria-pressed="${A.offersDays === d}">${l}</button>`).join("")}</div>
            <div class="dash-grid">
                ${cell("إجمالي الخصومات الممنوحة", money(r3(disc)), "أكواد + باقات + كمية")}
                ${cell("طلبات بعروض", String(withOffer.length), `من ${all.length} طلب`)}
                ${cell("طلبات بأكواد", String(cp.length), cp.length ? `مبيعات ${money(sum(cp, (o) => o.total))}` : "")}
                ${cell("طلبات بخصم باقة/كمية", String(bd.length), bd.length ? `مبيعات ${money(sum(bd, (o) => o.total))}` : "")}
                ${cell("متوسط الطلب مع عرض", aov(withOffer))}
                ${cell("متوسط الطلب بدون عرض", aov(none))}
            </div>
            <ul class="dash-list fin"><li><span>ربحية العروض<small>تحتاج تكلفة المنتجات، وهي غير مسجّلة في بيانات المنتجات</small></span><b>${NA}</b></li>
            <li><span>الشحن المجاني<small>لا يُسجَّل كعرض مستقل في الطلبات</small></span><b>${NA}</b></li></ul>`;
    }

    function tabOffers() {
        promoMaybeLoad();
        if (!A.ordersLoaded && !A.ordersLoading) {
            A.ordersLoading = true;
            loadOrders().catch(() => {}).then(() => { A.ordersLoading = false; if (A.view === "admin" && A.tab === "offers") renderTab({ keepScroll: true }); });
        }
        const { volumeCard, bundlesCard, offersCard } = offersEditors();
        return card("📊 تقرير العروض", offersReport(A.offersDays), "الأرقام من طلباتك الفعلية غير المخفية. الربحية لا تُحسب لأن تكلفة المنتجات غير مسجّلة، ولن أعرض رقماً مخترعاً.")
            + card("⚖️ قواعد تطبيق الخصومات", `<ol class="dash-list rules">
                <li><span>1. خصم الباقة وخصم الكمية لا يجتمعان: يُطبَّق الأكبر للزبون.</span></li>
                <li><span>2. كود الخصم يُحسب بعد خصم الباقة أو الكمية، إلا إذا فعّلت «لا يجتمع مع خصم الباقات والكمية» في الكود، فلا يعمل الكود عند وجود خصم باقة أو كمية.</span></li>
                <li><span>3. الكود المنتهي أو المتوقف أو المكتمل أو الذي لم يبدأ بعد لا يُقبل، وتظهر للزبون رسالة بالسبب.</span></li>
                <li><span>4. الأسعار الأصلية تبقى كما هي، والخصم يظهر سطراً مستقلاً في السلة والطلب.</span></li>
                <li><span>5. الخادم يعيد حساب كل خصم عند إرسال الطلب، فلا يمكن التلاعب به. ولا يُباع منتج نفد مخزونه.</span></li>
            </ol>`)
            + couponsCard() + offersCard + bundlesCard + volumeCard
            + card("🚚 التوصيل المجاني", `<p class="adm-sentence">${cfg().order.free_enabled && Number(cfg().order.free_min) > 0 ? `مفعّل للطلبات من ${esc(money(cfg().order.free_min))}.` : "متوقف حالياً."}</p><button class="ab ab-soft ab-sm" type="button" data-tab="order">تعديل من «الطلب والتوصيل»</button>`);
    }

    function offersEditors() {
        const s = cfg().sales;
        const productOptions = [["", "اختر منتجاً"], ...A.draft.products.map((p) => [p.id, ATHR.productLabel(p, cfg()) + (p.is_visible ? "" : " (مخفي)")])];
        const name = (id) => {
            const p = A.draft.products.find((x) => x.id === id);
            return p ? ATHR.productLabel(p, cfg()) : "";
        };
        const bundles = s.bundles.map((b, i) => `<li class="item-card${b.enabled ? "" : " off"}">
            ${toggle(`config.sales.bundles.${i}.enabled`, b.enabled ? "مفعّلة" : "متوقفة", { rerender: true })}
            ${select(`config.sales.bundles.${i}.a`, "المنتج الأول (يشتريه العميل)", productOptions, { rerender: true })}
            ${select(`config.sales.bundles.${i}.b`, "المنتج الثاني (يحصل على الخصم)", productOptions, { rerender: true })}
            ${number(`config.sales.bundles.${i}.pct`, "نسبة الخصم على المنتج الثاني (%)", { step: "1", min: "1" })}
            <div class="two">${text(`config.sales.bundles.${i}.starts`, "يبدأ في (اختياري)", { type: "date" })}${text(`config.sales.bundles.${i}.ends`, "ينتهي في (اختياري)", { type: "date" })}</div>
            ${bundleUse(b)}
            ${b.a && b.b && b.a !== b.b ? `<p class="adm-sentence">اشترِ «${esc(name(b.a))}» واحصل على «${esc(name(b.b))}» بخصم ${esc(b.pct || 0)}%</p>` : ""}
            ${listControls("config.sales.bundles", i, s.bundles.length)}
        </li>`).join("");

        const vol = s.volume || { enabled: false, tiers: [] };
        const tiers = (vol.tiers || []).map((t, i) => `<li class="lst-row">
            <label class="af sm"><span>من عدد قطع</span><input class="ai" type="number" inputmode="numeric" step="1" min="2" data-bind="config.sales.volume.tiers.${i}.min" data-type="number" value="${esc(t.min ?? "")}"></label>
            <label class="af sm"><span>الخصم %</span><input class="ai" type="number" inputmode="numeric" step="1" min="1" max="90" data-bind="config.sales.volume.tiers.${i}.pct" data-type="number" value="${esc(t.pct ?? "")}"></label>
            ${listControls("config.sales.volume.tiers", i, vol.tiers.length)}
        </li>`).join("");
        const volText = ATHR.volumeTiers(cfg()).map((t) => `${ATHR.piecesText(t.min)} خصم ${t.pct}%`).join("، ");
        const volumeCard = ""            + card("خصم الكمية (يرفع قيمة الطلب)", `
                ${toggle("config.sales.volume.enabled", "تفعيل خصم الكمية", { rerender: true })}
                <ul class="lst">${tiers}</ul>
                ${(vol.tiers || []).length < 4 ? `<button class="ab ab-ghost ab-sm" type="button" data-add-item="config.sales.volume.tiers">+ إضافة شريحة</button>` : ""}
                ${vol.enabled && volText ? `<p class="adm-sentence">${esc(volText)} — يُطبَّق تلقائياً في السلة على كل المنتجات.</p>` : ""}`,
                "الخصم على مجموع الطلب حسب عدد القطع. لا يجتمع مع خصم الباقات، ويُطبَّق تلقائياً الأفضل للزبون. يظهر للزبون في صفحة المنتج وفي السلة («أضف قطعة ووفّر 10%»).");
        const bundlesCard = ""            + card("الباقات والخصومات", `
                <ul class="items">${bundles}</ul>
                ${s.bundles.length < 12 ? `<button class="ab ab-ghost ab-sm" type="button" data-add-item="config.sales.bundles">+ إضافة باقة</button>` : ""}`,
                "الخصم يُطبَّق تلقائياً في السلة ويدخل في رسالة واتساب، ويُحسب قبل حد التوصيل المجاني.");
        const offs = s.offers || [];
        const offUse = (o) => {
            if (!A.ordersLoaded || !o.name) return "";
            const list = liveOrders().filter((x) => x.discount_label === o.name);
            return `<p class="adm-muted">الاستخدام: ${ordersAr(list.length)}${list.length ? ` · مبيعات ${money(list.reduce((a, x) => a + Number(x.total || 0), 0))}` : ""}</p>`;
        };
        const catOpts = [["", "كل المنتجات"], ...A.draft.categories.map((x) => [x.id, x.name])];
        const offerSentence = (o) => (o.type === "multi" && o.qty >= 2 && o.price !== "" && o.price !== null ? `اشترِ ${o.qty} قطع بـ ${money(o.price)} فقط (بدل مجموع أسعارها)` : o.type === "spend" && Number(o.min_total) > 0 ? `خصم ${Number(o.pct) || 0}% عند الشراء بـ ${money(o.min_total)} أو أكثر` : "");
        const offersList = offs.map((o, i) => `<li class="item-card${o.enabled ? "" : " off"}">
            ${toggle(`config.sales.offers.${i}.enabled`, o.enabled ? "مفعّل" : "متوقف", { rerender: true })}
            ${text(`config.sales.offers.${i}.name`, "اسم العرض (يظهر للزبون في السلة)", { placeholder: "مثال: 3 أكواب بـ 10 ر.ع", max: "60" })}
            ${select(`config.sales.offers.${i}.type`, "نوع العرض", [["multi", "اشترِ عدداً من القطع بسعر خاص"], ["spend", "خصم عند بلوغ مبلغ معين"]], { rerender: true })}
            ${o.type === "spend"
                ? `<div class="two">${number(`config.sales.offers.${i}.min_total`, "المبلغ المطلوب (ر.ع)", { step: "0.5", min: "0", rerender: true })}${number(`config.sales.offers.${i}.pct`, "نسبة الخصم %", { step: "1", min: "1", rerender: true })}</div>`
                : `<div class="two">${number(`config.sales.offers.${i}.qty`, "عدد القطع", { step: "1", min: "2", rerender: true })}${number(`config.sales.offers.${i}.price`, "السعر الإجمالي للمجموعة (ر.ع)", { step: "0.1", min: "0", rerender: true })}</div>`}
            <label class="af"><span>ينطبق على</span><select class="ai" data-offer-scope="${i}">${catOpts.map(([v, l]) => `<option value="${esc(v)}"${(o.category_ids || [])[0] === v || (!v && !(o.category_ids || []).length) ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
            <div class="two">${text(`config.sales.offers.${i}.starts`, "يبدأ في (اختياري)", { type: "date" })}${text(`config.sales.offers.${i}.ends`, "ينتهي في (اختياري)", { type: "date" })}</div>
            ${offerSentence(o) ? `<p class="adm-sentence">${esc(offerSentence(o))}</p>` : ""}
            ${offUse(o)}
            ${listControls("config.sales.offers", i, offs.length)}
        </li>`).join("");
        const offersCard = card("🏷️ عروض زيادة قيمة الطلب", `
            <ul class="items">${offersList}</ul>
            ${offs.length < 8 ? `<button class="ab ab-ghost ab-sm" type="button" data-add-item="config.sales.offers">+ إضافة عرض</button>` : ""}`,
            "تُطبَّق تلقائياً في السلة. لا تجتمع مع خصم الباقات والكمية: يُطبَّق الأكبر للزبون فقط. الخادم يعيد حسابها عند الطلب. الحفظ يحتاج «نشر التغييرات». في «اشترِ N بسعر خاص» تُجمَّع القطع الأعلى سعراً أولاً.");
        return { volumeCard, bundlesCard, offersCard };
    }

    // =====================================================
    // TAB 7: SALES
    // =====================================================

    function tabSales() {
        const s = cfg().sales;
        const d = ATHR_DEFAULTS.sales;

        promoMaybeLoad();
        return card("🏷️ العروض والخصومات", `<p class="adm-sentence">أكواد الخصم، أطقم المنتجات، خصم الكمية، التوصيل المجاني وتقارير العروض صارت في صفحة مستقلة.</p><button class="ab ab-primary ab-sm" type="button" data-tab="offers">فتح «العروض والخصومات»</button>`) + stockCard() + restockCard() + favCard()
            + card("بعد الإضافة للسلة", `
                ${toggle("config.sales.cart_float", "زر السلة العائم في كل صفحات المتجر", { help: "دائرة السلة مع عدد القطع، وحلقة خضراء تمتلئ كلما اقترب الزبون من الشحن المجاني، ثم «شحن مجاني» عند الوصول. والزبون يقدر يسحبه لأي مكان في الشاشة ويبقى في مكانه." })}
                ${toggle("config.sales.upsell_show", "نافذة «أُضيف إلى سلتك» بعد الضغط على «أضف للسلة»", { help: "مفعّلة: تظهر نافذة فيها اقتراحات وإكمال الطقم وكم بقي للتوصيل المجاني. متوقفة: يُضاف المنتج للسلة بهدوء مع رسالة صغيرة «أُضيف إلى السلة ✓» ونبضة في زر السلة، والزبون يكمل تسوقه بدون مقاطعة." })}`)
            + card("👥 الإثبات الاجتماعي", `
                <p class="adm-sentence">كل الأرقام تُحسب تلقائياً من طلباتك وتقييماتك الحقيقية، ولا يظهر أي رقم قبل أن يوصل للحد الأدنى اللي تحدده هنا.</p>
                ${toggle("config.proof.counts", "«5 عملاء طلبوه» على بطاقة المنتج وفي صفحته", { help: "العميل يُحسب مرة واحدة حتى لو طلب أكثر من لون من نفس التصميم." })}
                ${number("config.proof.min_buyers", "أقل عدد عملاء لإظهار الرقم", { step: "1", min: "1", placeholder: "3" })}
                ${toggle("config.proof.last", "«آخر طلب قبل 3 ساعات» في صفحة المنتج")}
                ${toggle("config.proof.favs", "«أضافه 8 أشخاص للمفضلة» في صفحة المنتج")}
                ${number("config.proof.min_favs", "أقل عدد لإظهار رقم المفضلة", { step: "1", min: "1", placeholder: "5" })}
                ${toggle("config.proof.popup", "إشعار صغير: «أحد العملاء من السيب طلب كوب …»", { help: "من آخر الطلبات الحقيقية فقط: الولاية ووقت الطلب، بدون اسم أو رقم. يظهر 3 مرات كحد أقصى في الزيارة، ولا يظهر في السلة وصفحة إتمام الطلب، والزائر يقدر يقفله." })}
                ${number("config.proof.recent_days", "أقدم طلب يظهر في الإشعار و«آخر طلب» (بالأيام)", { step: "1", min: "1", placeholder: "7" })}
                ${toggle("config.proof.total", `«25 عميلاً طلبوا من ${esc(ATHR.storeName(cfg()) || "روا")}» أعلى الصفحة الرئيسية`)}
                ${number("config.proof.min_total", "أقل عدد عملاء لإظهار هذا السطر", { step: "1", min: "1", placeholder: "20" })}
                ${toggle("config.proof.verified", "شارة «مشتري موثّق» على التقييمات", { help: "تظهر تلقائياً إذا أرسل العميل التقييم من رابط «اطلب تقييم» في بطاقة طلبه (فيه رقم طلبه) وكان المنتج ضمن طلبه." })}`,
                "الطلبات التجريبية: أخفها من دفتر الطلبات حتى لا تدخل في الأرقام. أسرع طريقة تجمع تقييمات: بعد التسليم اضغط «اطلب تقييم» في بطاقة الطلب.")
            + card("👥 العملاء والعروض", `
                ${toggle("config.sales.marketing_default", "خيار «أرسلوا لي العروض والخصومات» مفعّل تلقائياً للزبون", { help: "الأفضل أن يبقى مطفأً: الزبون هو من يختار الموافقة بنفسه، ولا يدخل في إرسال العروض إلا من فعّلها. تُحفظ حالة الموافقة وتاريخها، وكل رسالة تحمل رابط إلغاء." })}
                <button class="ab ab-soft ab-sm" type="button" data-a="open-customers">فتح قائمة العملاء</button>`,
                "كل زبون يطلب يُحفظ اسمه ورقمه تلقائياً في «العملاء»، وتقدر ترسل له العروض والخصومات عبر واتساب.")
            + card("🎁 الهدية", `<button class="ab ab-soft ab-sm" type="button" data-tab="gift">فتح إعدادات الهدية</button>`, "كل إعدادات الهدية (التشغيل، شكل البطاقة، الألوان، الخط، الرسالة، المناسبات) صارت في قسم «الهدية».")
            + card("عناوين أقسام الصفحة الرئيسية", `
                ${text("config.sales.best_title", "عنوان الأكثر طلباً", { placeholder: d.best_title })}
                ${text("config.sales.sets_title", "عنوان الأطقم", { placeholder: d.sets_title })}
                ${text("config.sales.new_title", "عنوان وصل حديثاً", { placeholder: d.new_title })}`,
                "حدّد «الأكثر طلباً» و«وصل حديثاً» من تفاصيل كل منتج. الأطقم تظهر من الباقات المفعّلة.")
            + card("شريط الشحن المجاني", `
                ${toggle("config.sales.free_bar_show", "إظهار شريط الشحن المجاني أعلى المتجر")}
                ${text("config.sales.free_before", "الجملة قبل أن يضيف الزائر شيئاً", { placeholder: d.free_before })}
                ${text("config.sales.free_during", "الجملة أثناء التسوق", { placeholder: d.free_during, help: "{left} المبلغ المتبقي." })}
                ${text("config.sales.free_done", "الجملة عند بلوغ الحد", { placeholder: d.free_done })}`,
                cfg().order.free_enabled ? "" : "التوصيل المجاني متوقف من تبويب «الطلب والتوصيل»، لذلك لن يظهر الشريط.")
            + card("منتجات قد تعجبك", `
                ${toggle("config.sales.related_show", "إظهار قسم «منتجات قد تعجبك»")}
                ${text("config.sales.related_title", "عنوان القسم", { placeholder: d.related_title })}
                ${select("config.sales.related_count", "عدد المنتجات المقترحة", [["2", "2"], ["3", "3"], ["4", "4"], ["6", "6"]], { type: "number" })}`)
            + card("الطلب السريع", `
                ${toggle("config.sales.buy_now", "زر «اشترِ الآن» داخل المنتج")}
                ${toggle("config.sales.wa_quick", "زر «اطلب عبر واتساب» بنقرة واحدة")}
                ${toggle("config.sales.remember_customer", "تذكّر بيانات الزائر على جهازه لتسريع طلبه القادم", { help: "تُحفظ على جهاز الزائر وحده، ولا تصلك ولا تصل لأحد غيره." })}`)
            + card("السلات غير المكتملة", `
                ${toggle("config.sales.abandoned_show", "تذكير الزائر العائد بسلته غير المكتملة")}
                ${text("config.sales.abandoned_text", "نص التذكير", { placeholder: d.abandoned_text, help: "{n} عدد المنتجات في السلة." })}
                ${area("config.sales.reminder_msg", "رسالة تذكير الطلبات في دفتر الطلبيات", { rows: 3, placeholder: d.reminder_msg, help: "{client} اسم العميل، {no} رقم الطلب، {total} المبلغ." })}
                ${area("config.sales.review_request_msg", "رسالة طلب التقييم بعد التسليم", { rows: 3, placeholder: d.review_request_msg, help: "{client} اسم العميل، {link} رابط صفحة التقييم." })}`)
            + card("شارات الثقة", `
                ${toggle("config.sales.pdp_perks", "شريط المزايا تحت صورة المنتج", { help: "«✓ شحن مجاني فوق 20 ر.ع | ✓ الدفع عند الاستلام». يُكتب تلقائياً من إعدادات التوصيل والدفع، ويصير «✓ الشحن مجاناً» للمنتج الذي سعره فوق حد التوصيل المجاني." })}
                ${toggle("config.sales.trust_show", "إظهار شارات الثقة تحت أزرار الشراء")}
                <p class="adm-muted">شارات تلقائية تُبنى من إعداداتك لدولة الزائر: الدفع عند الاستلام، التحويل البنكي، التوصيل لدول الخليج، التواصل عبر واتساب.</p>
                <div class="af"><span>شارات تكتبها بنفسك (حتى 3)</span>
                    <ul class="lst">${s.trust_custom.map((t, i) => `<li class="lst-row">
                        <input class="ai" data-bind="config.sales.trust_custom.${i}" value="${esc(t)}" maxlength="50" aria-label="شارة ${i + 1}">
                        ${listControls("config.sales.trust_custom", i, s.trust_custom.length)}
                    </li>`).join("")}</ul>
                    ${s.trust_custom.length < 3 ? `<button class="ab ab-ghost ab-sm" type="button" data-add-item="config.sales.trust_custom">+ إضافة شارة</button>` : ""}
                </div>`);
    }

    // =====================================================
    // أكواد المؤثرين + المفضلة + «أخبرني عند التوفر»
    // تُحفظ في قاعدة البيانات مباشرة (بدون «نشر»)
    // =====================================================

    const COUPON_KINDS = [["pct", "نسبة %"], ["fixed", "مبلغ ثابت"], ["ship", "توصيل مجاني"]];
    const RESTOCK_KEY = "athr_restock_msg";
    const RESTOCK_MSG = "هلا {name} 👋\n\n🎉 رجع *{product}* في {store}\n💰 السعر: *{price}*\n\nطلبت منّا نخبرك أول ما يتوفر، احجز قطعتك قبل لا يخلص 👇\n{link}";
    const TRANSLIT = { "ا": "A", "أ": "A", "إ": "I", "آ": "A", "ب": "B", "ت": "T", "ث": "TH", "ج": "J", "ح": "H", "خ": "KH", "د": "D", "ذ": "TH", "ر": "R", "ز": "Z", "س": "S", "ش": "SH", "ص": "S", "ض": "D", "ط": "T", "ظ": "Z", "ع": "A", "غ": "GH", "ف": "F", "ق": "Q", "ك": "K", "ل": "L", "م": "M", "ن": "N", "ه": "H", "ة": "A", "و": "W", "ي": "Y", "ى": "A", "ئ": "E", "ؤ": "O" };

    const promoFavs = (id) => (A.promo && A.promo.favs ? A.promo.favs[id] || 0 : 0);
    const promoWaiting = (id) => (A.promo && A.promo.restock ? A.promo.restock.filter((r) => r.product_id === id && !r.notified_at).length : 0);
    const findCoupon = (code) => ((A.promo && A.promo.coupons) || []).find((k) => k.code === code) || null;
    const waitText = (n) => (n === 1 ? "شخص واحد ينتظر" : n === 2 ? "شخصان ينتظران" : `${n} ينتظرون`);
    const couponLink = (code) => `${siteLink(ATHR.base())}?code=${encodeURIComponent(code)}`;

    // نحمّل البيانات عند فتح القسم، ونحدّثها إذا مرّت دقيقة
    function promoMaybeLoad() {
        const st = A.promo;
        if (!st || (!st.loading && Date.now() - (st.at || 0) > 60000)) loadPromo();
    }

    async function loadPromo() {
        A.promo = { ...(A.promo || {}), loading: true };
        try {
            const [k, o, f, r] = await Promise.all([
                sb.from("coupons").select("*").order("created_at", { ascending: false }),
                sb.from("orders").select("coupon,total,coupon_discount,hidden").not("coupon", "is", null).limit(5000),
                sb.from("product_stats").select("product_id,favs").gt("favs", 0),
                sb.from("restock_requests").select("*").order("created_at", { ascending: true }).limit(3000)
            ]);
            const failed = [k, o, f, r].find((x) => x.error);
            if (failed) throw failed.error;
            const uses = {};
            (o.data || []).forEach((x) => {
                if (x.hidden || !x.coupon) return;
                const u = uses[x.coupon] || (uses[x.coupon] = { orders: 0, sales: 0, disc: 0 });
                u.orders++;
                u.sales += Number(x.total || 0);
                u.disc += Number(x.coupon_discount || 0);
            });
            A.promo = {
                at: Date.now(),
                coupons: k.data || [],
                uses,
                favs: Object.fromEntries((f.data || []).map((x) => [x.product_id, Number(x.favs) || 0])),
                restock: r.data || []
            };
        } catch (error) {
            console.warn("Promo data failed:", error);
            A.promo = { ...(A.promo || {}), loading: false, error: true, at: Date.now() };
        }
        refreshPromoTab();
    }

    function refreshPromoTab() {
        if (A.view !== "admin" || !["sales", "products", "offers"].includes(A.tab)) return;
        const active = document.activeElement;
        const keep = active && active.id === "productFilter" ? active.selectionStart : null;
        renderTab({ keepScroll: true });
        if (keep !== null) {
            const input = $("#productFilter");
            if (input) {
                input.focus();
                try { input.setSelectionRange(keep, keep); } catch { /* ignore */ }
            }
        }
    }

    function promoState(empty) {
        const st = A.promo || {};
        if (st.error && !st.coupons) return `<p class="adm-note">تعذر التحميل. تأكد من الإنترنت. <button class="ab-mini" type="button" data-a="promo-reload">إعادة المحاولة</button></p>`;
        if (!st.coupons) return `<p class="adm-muted">جاري التحميل...</p>`;
        return empty;
    }

    // ---------- 🎟️ أكواد الخصم ----------

    function couponState(k) {
        const used = ((A.promo && A.promo.uses) || {})[k.code];
        if (!k.enabled) return ["", "متوقف"];
        if (k.starts_at && new Date(k.starts_at).getTime() > Date.now()) return ["warn", "لم يبدأ"];
        if (k.ends_at && new Date(k.ends_at).getTime() <= Date.now()) return ["warn", "انتهى"];
        if (k.max_uses && used && used.orders >= k.max_uses) return ["warn", "اكتمل العدد"];
        return ["ok", "فعّال"];
    }

    function couponsCard() {
        const st = A.promo || {};
        const list = (st.coupons || []).filter((k) => !k.phone);
        const uses = st.uses || {};
        const sum = list.reduce((a, k) => {
            const u = uses[k.code];
            if (u) { a.orders += u.orders; a.sales += u.sales; }
            return a;
        }, { orders: 0, sales: 0 });
        const rows = list.map((k) => {
            const u = uses[k.code] || { orders: 0, sales: 0, disc: 0 };
            const [cls, label] = couponState(k);
            const bits = [k.owner ? `👤 ${esc(k.owner)}` : "", esc(ATHR.couponText(k, cfg())), Number(k.min_total) > 0 ? `للطلبات من ${money(k.min_total)}` : "", k.starts_at ? `من ${esc(ATHR.muscatParts(k.starts_at).date)}` : "", k.ends_at ? `حتى ${esc(ATHR.muscatParts(k.ends_at).date)}` : "", (k.product_ids || k.category_ids) ? `محصور بـ ${(k.category_ids || []).length + (k.product_ids || []).length} عنصر` : "", k.exclusive ? "لا يجتمع مع الباقات" : "", k.max_uses ? `${u.orders} من ${k.max_uses} استخدام` : ""].filter(Boolean).join(" · ");
            return `<li class="cp-row${k.enabled ? "" : " off"}">
                <div class="cp-top">
                    <div class="cp-main"><span class="cp-code"><b dir="ltr">${esc(k.code)}</b> <span class="tag ${cls}">${label}</span></span><small>${bits}</small></div>
                    <button type="button" class="vis-switch" role="switch" aria-checked="${Boolean(k.enabled)}" data-cp-toggle="${esc(k.code)}" aria-label="تفعيل الكود ${esc(k.code)}"><span></span></button>
                </div>
                <div class="cp-stats"><span><small>طلبات</small><b>${u.orders}</b></span><span><small>مبيعات</small><b>${money(u.sales)}</b></span><span><small>خصومات</small><b>${money(u.disc)}</b></span></div>
                <div class="cp-btns">
                    <button type="button" class="ab-mini" data-cp-link="${esc(k.code)}">🔗 نسخ الرابط</button>
                    <button type="button" class="ab-mini wa" data-cp-msg="${esc(k.code)}">💬 رسالة للمؤثر</button>
                    <button type="button" class="ab-mini" data-cp-edit="${esc(k.code)}">تعديل</button>
                </div>
            </li>`;
        }).join("");
        const off = cfg().sales.coupons === false;
        return card("🎟️ أكواد الخصم والمؤثرين", `
            ${toggle("config.sales.coupons", "خانة «عندك كود خصم؟» في صفحة الطلب", { rerender: true, help: "أوقفها لإخفاء الخانة وإيقاف كل الأكواد عند الزبائن (تحتاج «نشر التغييرات»)." })}
            ${off ? `<p class="adm-note">الخانة متوقفة، فلن تعمل الأكواد عند الزبائن حتى تفعّلها وتنشر.</p>` : ""}
            ${promoState(`${list.length ? `<div class="ob-stats cp-sum"><div><small>طلبات بالأكواد</small><b>${sum.orders}</b></div><div><small>مبيعاتها</small><b>${money(sum.sales)}</b></div></div>
                <ul class="cp-list">${rows}</ul>` : `<p class="adm-muted cp-empty">لا توجد أكواد بعد. أنشئ أول كود لمؤثر، مثل SARA10.</p>`}

                <button class="ab ab-primary ab-sm" type="button" data-a="coupon-new">+ كود جديد</button>`)}`,
            "أعطِ كل مؤثر كوداً باسمه (مثل SARA10) ورابطاً يفعّل الكود تلقائياً، وتعرف كم طلب ومبيعات جاب كل واحد. الخصم يُحسب بعد خصومات المتجر، والخادم يتحقق منه فلا يمكن التلاعب به. الأكواد تُحفظ فوراً بدون «نشر».");
    }

    function suggestCode(owner, kind, value) {
        const raw = String(owner || "").trim().replace(/^@/, "").split(/\s+/)[0] || "";
        const base = (/[a-z]/i.test(raw) ? raw.toUpperCase().replace(/[^A-Z0-9]/g, "") : [...raw].map((ch) => TRANSLIT[ch] || "").join("")).slice(0, 12);
        if (!base) return "";
        const n = Math.round(Number(ATHR.digits(String(value || ""))) || 0);
        return (base + (kind === "ship" ? "FREE" : n > 0 ? String(n) : "")).slice(0, 20);
    }

    function couponSummary(form) {
        const get = (n) => String((form.elements.namedItem(n) || {}).value || "");
        const kind = (form.querySelector("input[name=kind]:checked") || {}).value || "pct";
        const code = ATHR.couponCode(get("code")) || "…";
        const who = get("owner").trim();
        const min = Number(ATHR.digits(get("min_total"))) || 0;
        const ends = get("ends");
        const starts = get("starts");
        const what = ATHR.couponText({ kind, value: Number(ATHR.digits(get("value"))) || 0 }, cfg());
        const nc = form.querySelectorAll("input[name=cat]:checked").length;
        const np = form.querySelectorAll("input[name=prod]:checked").length;
        return `${who ? `متابعو ${who} يكتبون` : "الزبون يكتب"} ${code} ${who ? "فيحصلون" : "فيحصل"} على ${what}${nc || np ? " على المنتجات المحددة" : ""}${min > 0 ? ` للطلبات من ${money(min)}` : ""}${starts ? ` من ${starts.split("-").reverse().join("/")}` : ""}${ends ? ` حتى ${ends.split("-").reverse().join("/")}` : ""}.`;
    }

    function couponSheet(k) {
        const isNew = !k;
        const c = k || { code: "", owner: "", kind: "pct", value: 10, min_total: 0, ends_at: null, starts_at: null, max_uses: null, enabled: true, product_ids: null, category_ids: null, exclusive: false };
        A.couponEdit = { orig: isNew ? null : c.code, auto: isNew };
        const ends = c.ends_at ? toMuscatInputs(c.ends_at).date : "";
        const starts = c.starts_at ? toMuscatInputs(c.starts_at).date : "";
        const pSel = new Set(c.product_ids || []);
        const cSel = new Set(c.category_ids || []);
        const scopeBox = `<details class="cp-scope"${pSel.size || cSel.size ? " open" : ""}>
                    <summary>المنتجات المشمولة: <b id="cpScopeSum"></b></summary>
                    <p class="adm-muted">بدون تحديد = الكود يشمل كل المنتجات. الخصم يُحسب على المنتجات المحددة فقط.</p>
                    <div class="cp-checks"><b>التصنيفات</b>${A.draft.categories.map((x) => `<label><input type="checkbox" name="cat" value="${esc(x.id)}"${cSel.has(x.id) ? " checked" : ""}><span>${esc(x.name)}</span></label>`).join("") || `<small class="adm-muted">لا توجد تصنيفات</small>`}</div>
                    <div class="cp-checks"><b>منتجات محددة</b>${A.draft.products.filter((p) => p.is_visible !== false || pSel.has(p.id)).map((p) => `<label><input type="checkbox" name="prod" value="${esc(p.id)}"${pSel.has(p.id) ? " checked" : ""}><span>${esc(ATHR.productLabel(p, cfg()))}</span></label>`).join("")}</div>
                </details>`;
        openSheet(`
            <div class="adm-sheet-head"><h2>${isNew ? "🎟️ كود خصم جديد" : `تعديل الكود <span dir="ltr">${esc(c.code)}</span>`}</h2><button class="adm-icon" type="button" data-a="close-sheet" aria-label="إغلاق">×</button></div>
            <form class="af-stack" id="couponForm" novalidate>
                <label class="af"><span>اسم المؤثر أو صاحب الكود</span><input class="ai" name="owner" maxlength="80" value="${esc(c.owner || "")}" placeholder="مثال: سارة"><small>لتعرف مبيعات كل مؤثر.</small></label>
                <label class="af"><span>الكود</span><input class="ai cp-input" name="code" dir="ltr" maxlength="20" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${esc(c.code)}" placeholder="SARA10"${isNew ? "" : " readonly"}>
                    <small>${isNew ? "حروف إنجليزية وأرقام فقط (3 إلى 20)، مثل SARA10. الزبون يكتبه في صفحة الطلب، أو يفتح رابط المؤثر فيتفعّل وحده." : "لا يتغيّر الكود بعد إنشائه حتى لا تضيع مبيعاته. لكود مختلف أنشئ كوداً جديداً."}</small></label>
                <div class="af"><span>نوع الخصم</span><div class="cp-kind" role="radiogroup" aria-label="نوع الخصم">${COUPON_KINDS.map(([v, l]) => `<label><input type="radio" name="kind" value="${v}"${c.kind === v ? " checked" : ""}><span>${l}</span></label>`).join("")}</div></div>
                <label class="af" id="cpValueBox"${c.kind === "ship" ? " hidden" : ""}><span id="cpValueLabel">${c.kind === "fixed" ? "المبلغ (ر.ع)" : "النسبة %"}</span><input class="ai" name="value" id="cpValue" type="number" inputmode="decimal" step="${c.kind === "fixed" ? "0.001" : "1"}" min="0" value="${c.kind === "ship" ? "" : esc(c.value ?? "")}"></label>
                <div class="two">
                    <label class="af"><span>أقل مبلغ للطلب</span><input class="ai" name="min_total" type="number" inputmode="decimal" step="0.001" min="0" value="${Number(c.min_total) > 0 ? esc(c.min_total) : ""}" placeholder="بدون حد"></label>
                    <label class="af"><span>عدد مرات الاستخدام</span><input class="ai" name="max_uses" type="number" inputmode="numeric" step="1" min="1" value="${c.max_uses ? esc(c.max_uses) : ""}" placeholder="بلا حد"></label>
                </div>
                <div class="two">
                    <label class="af"><span>يبدأ في (اختياري)</span><input class="ai" name="starts" type="date" value="${esc(starts)}"><small>أول يوم يعمل فيه الكود.</small></label>
                    <label class="af"><span>ينتهي في (اختياري)</span><input class="ai" name="ends" type="date" value="${esc(ends)}"><small>آخر يوم يعمل فيه الكود، بتوقيت مسقط.</small></label>
                </div>
                ${scopeBox}
                <label class="at"><input type="checkbox" name="exclusive"${c.exclusive ? " checked" : ""}><span class="at-ui" aria-hidden="true"></span><span class="at-text"><b>لا يجتمع مع خصم الباقات والكمية</b><small>مفعّل: لو في سلة الزبون خصم باقة أو كمية، لا يعمل الكود. متوقف: يُحسب الكود بعد خصم الباقة أو الكمية.</small></span></label>
                <label class="at"><input type="checkbox" name="enabled"${c.enabled ? " checked" : ""}><span class="at-ui" aria-hidden="true"></span><span class="at-text"><b>الكود مفعّل</b></span></label>
                <p class="adm-sentence" id="cpSum"></p>
                <p class="adm-error" id="cpErr" role="alert"></p>
                <button class="ab ab-primary ab-block" type="submit">${isNew ? "إنشاء الكود" : "حفظ"}</button>
                ${isNew ? "" : `<button class="ab ab-ghost ab-block danger cp-del" type="button" data-a="coupon-delete">حذف الكود</button>`}
            </form>`);
        $("#cpSum").textContent = couponSummary($("#couponForm"));
        scopeSummary();
    }

    function scopeSummary() {
        const form = $("#couponForm");
        const el = $("#cpScopeSum");
        if (!form || !el) return;
        const c = form.querySelectorAll("input[name=cat]:checked").length;
        const p = form.querySelectorAll("input[name=prod]:checked").length;
        el.textContent = c || p ? [c ? `${c} تصنيف` : "", p ? `${p} منتج` : ""].filter(Boolean).join(" و ") : "كل المنتجات";
    }

    function couponFormInput(t) {
        const form = $("#couponForm");
        const ed = A.couponEdit;
        if (!form || !ed) return;
        if (t.name === "cat" || t.name === "prod") { scopeSummary(); $("#cpSum").textContent = couponSummary(form); return; }
        if (t.name === "code") {
            const clean = ATHR.couponCode(ATHR.digits(t.value)).replace(/[^A-Z0-9_-]/g, "");
            if (clean !== t.value) t.value = clean;
            ed.auto = !clean;
        }
        const kind = (form.querySelector("input[name=kind]:checked") || {}).value || "pct";
        const value = form.elements.namedItem("value");
        if (t.name === "kind") {
            $("#cpValueBox").hidden = kind === "ship";
            $("#cpValueLabel").textContent = kind === "fixed" ? "المبلغ (ر.ع)" : "النسبة %";
            value.step = kind === "fixed" ? "0.001" : "1";
            if (kind !== "ship" && !value.value) value.value = kind === "fixed" ? "1" : "10";
        }
        if (ed.auto && !ed.orig && ["owner", "kind", "value"].includes(t.name)) {
            form.elements.namedItem("code").value = suggestCode(form.elements.namedItem("owner").value, kind, value.value);
        }
        $("#cpSum").textContent = couponSummary(form);
    }

    async function saveCoupon(form) {
        const f = Object.fromEntries(new FormData(form).entries());
        const err = $("#cpErr");
        const fail = (msg) => { err.textContent = msg; return false; };
        const ed = A.couponEdit || {};
        const num = (x) => (String(x ?? "").trim() === "" ? null : Number(ATHR.digits(String(x))));
        const code = ed.orig || ATHR.couponCode(ATHR.digits(f.code || ""));
        const kind = COUPON_KINDS.some(([v]) => v === f.kind) ? f.kind : "pct";
        const value = kind === "ship" ? 0 : num(f.value);
        const minTotal = num(f.min_total) || 0;
        const maxUses = num(f.max_uses);
        if (!ATHR.couponValid(code)) return fail("اكتب الكود بالحروف الإنجليزية والأرقام فقط (3 إلى 20)، مثل SARA10.");
        if (kind === "pct" && !(value >= 1 && value <= 90)) return fail("اكتب نسبة الخصم بين 1% و 90%.");
        if (kind === "fixed" && !(value > 0)) return fail("اكتب مبلغ الخصم.");
        if (!(minTotal >= 0)) return fail("أقل مبلغ للطلب غير صحيح.");
        const prodIds = Array.from(form.querySelectorAll("input[name=prod]:checked")).map((x) => x.value);
        const catIds = Array.from(form.querySelectorAll("input[name=cat]:checked")).map((x) => x.value);
        if (f.starts && f.ends && f.starts > f.ends) return fail("تاريخ البداية بعد تاريخ النهاية.");
        if (maxUses !== null && !(Number.isInteger(maxUses) && maxUses > 0)) return fail("عدد مرات الاستخدام رقم صحيح أكبر من صفر.");
        const row = {
            owner: String(f.owner || "").trim().slice(0, 80) || null,
            kind,
            value: Math.round(value * 1000) / 1000,
            min_total: Math.round(minTotal * 1000) / 1000,
            ends_at: /^\d{4}-\d{2}-\d{2}$/.test(f.ends || "") ? `${f.ends}T23:59:59+04:00` : null,
            starts_at: /^\d{4}-\d{2}-\d{2}$/.test(f.starts || "") ? `${f.starts}T00:00:00+04:00` : null,
            product_ids: prodIds.length ? prodIds : null,
            category_ids: catIds.length ? catIds : null,
            exclusive: Boolean(f.exclusive),
            max_uses: maxUses,
            enabled: Boolean(f.enabled)
        };
        err.textContent = "";
        const btn = form.querySelector("button[type=submit]");
        btn.disabled = true;
        const { error } = ed.orig ? await sb.from("coupons").update(row).eq("code", code) : await sb.from("coupons").insert({ code, ...row });
        btn.disabled = false;
        if (error) {
            if (error.code === "23505") return fail("هذا الكود موجود من قبل. اختر كوداً آخر.");
            console.warn("Coupon save failed:", error);
            return fail("تعذر الحفظ. تأكد من الإنترنت وحاول مرة أخرى.");
        }
        A.couponEdit = null;
        closeSheet();
        toast(ed.orig ? "حُفظ الكود ✓" : `أُنشئ الكود ${code} ✓ انسخ رابطه أو رسالته للمؤثر`);
        await loadPromo();
        return true;
    }

    async function toggleCoupon(code) {
        const k = findCoupon(code);
        if (!k) return;
        k.enabled = !k.enabled;
        refreshPromoTab();
        const { error } = await sb.from("coupons").update({ enabled: k.enabled }).eq("code", code);
        if (error) {
            k.enabled = !k.enabled;
            refreshPromoTab();
            toast("تعذر الحفظ. تأكد من الإنترنت.");
        } else toast(k.enabled ? `الكود ${code} مفعّل` : `أُوقف الكود ${code}`);
    }

    async function deleteCoupon() {
        const code = A.couponEdit && A.couponEdit.orig;
        if (!code) return;
        const used = (((A.promo && A.promo.uses) || {})[code] || {}).orders || 0;
        if (!confirm(used ? `حذف الكود ${code}؟ عليه ${used} طلب، وبعد الحذف تختفي أرقامه من هنا. الأفضل «إيقافه» بالمفتاح.` : `حذف الكود ${code}؟`)) return;
        const { error } = await sb.from("coupons").delete().eq("code", code);
        if (error) {
            toast("تعذر الحذف. تأكد من الإنترنت.");
            return;
        }
        A.couponEdit = null;
        closeSheet();
        toast(`حُذف الكود ${code}`);
        await loadPromo();
    }

    // رسالة جاهزة للمؤثر: كوده، ورابطه، ونص للستوري
    function couponMessage(k) {
        const store = ATHR.storeName(cfg());
        const link = couponLink(k.code);
        const what = ATHR.couponText(k, cfg());
        const first = String(k.owner || "").trim().split(/\s+/)[0];
        const cond = [Number(k.min_total) > 0 ? `للطلبات من ${money(k.min_total)}` : "على كل الطلبات", k.ends_at ? `حتى ${ATHR.muscatParts(k.ends_at).date}` : ""].filter(Boolean).join(" ");
        return [
            `هلا${first ? ` ${first}` : ""} 👋`,
            `هذا كود الخصم الخاص فيك من ${store} 🎟️`,
            "",
            `الكود: *${k.code}*`,
            `يعطي متابعينك ${what} ${cond}`,
            "",
            "🔗 رابطك الخاص (الكود يتفعّل تلقائياً عند الطلب):",
            link,
            "",
            "✨ نص جاهز للستوري:",
            `كود خصم لمتابعيني من ${store} 😍`,
            `استخدموا الكود ${k.code} واحصلوا على ${what}`,
            "اطلبوا من هنا 👇",
            link
        ].join("\n");
    }

    // ---------- 🔔 أخبرني عند التوفر ----------

    // المنتج كما هو منشور الآن (لأن الرابط يجب أن يعمل عند الزبون)
    function publishedProduct(id) {
        const visible = (A.server ? A.server.products : []).filter((p) => p.is_visible !== false);
        return ATHR.assignSlugs(visible, cfg()).find((p) => p.id === id) || null;
    }

    function restockGroups() {
        const map = new Map();
        ((A.promo && A.promo.restock) || []).forEach((r) => {
            const g = map.get(r.product_id) || { pid: r.product_id, wait: [], done: 0 };
            if (r.notified_at) g.done++;
            else g.wait.push(r);
            map.set(r.product_id, g);
        });
        return [...map.values()]
            .map((g) => ({ ...g, p: A.draft.products.find((x) => x.id === g.pid), live: publishedProduct(g.pid) }))
            .filter((g) => g.p)
            .sort((a, b) => b.wait.length - a.wait.length);
    }

    function restockCard() {
        const groups = restockGroups();
        const waiting = groups.reduce((n, g) => n + g.wait.length, 0);
        const rows = groups.map((g) => {
            const ready = g.live && g.live.is_available !== false;
            const [cls, label] = ready ? ["ok", "✅ متوفر الآن"] : !g.live ? ["", "مخفي"] : g.p.is_available !== false ? ["warn", "انشر التغييرات ثم أرسل"] : ["", "ما زال نافداً"];
            return `<li class="rs-row">
                <img src="${esc(ATHR.thumb(g.p.image_url, "s") || asset("images/brand/roa-placeholder.jpg"))}" alt="" loading="lazy">
                <span class="op-info"><b>${esc(g.p.name)}</b><small>${g.wait.length ? `🔔 ${waitText(g.wait.length)}` : "لا أحد ينتظر"}${g.done ? ` · أُبلغ ${g.done}` : ""}</small><span><span class="tag ${cls}">${label}</span></span></span>
                <span class="rs-btns">
                    ${ready && g.wait.length ? `<button class="ab ab-primary ab-sm" type="button" data-restock-send="${esc(g.pid)}">أرسل لهم (${g.wait.length})</button>` : ""}
                    ${g.live && g.p.is_available === false && g.wait.length ? `<button class="ab-mini" type="button" data-restock-avail="${esc(g.pid)}">صار متوفراً</button>` : ""}
                    ${g.done ? `<button class="ab-mini" type="button" data-restock-clear="${esc(g.pid)}">مسح من أُبلغوا</button>` : ""}
                </span>
            </li>`;
        }).join("");
        return card(`🔔 أخبرني عند التوفر${waiting ? ` <span class="tag warn">${waitText(waiting)}</span>` : ""}`, `
            ${toggle("config.sales.restock", "زر «أخبرني عند التوفر» على المنتجات النافدة", { help: "الزبون يترك اسمه ورقمه، وأول ما يتوفر المنتج ترسل له رسالة واتساب جاهزة بضغطة." })}
            ${promoState(groups.length ? `<ul class="rs-list">${rows}</ul>` : `<p class="adm-muted">لا أحد ينتظر منتجاً الآن. يظهر هنا كل من يضغط «أخبرني عند التوفر».</p>`)}`,
            "عند توفر المنتج: أطفئ «نفد من المخزون» (أو اضغط «صار متوفراً» هنا) ثم «نشر التغييرات»، وبعدها «أرسل لهم».");
    }

    function restockText(st, r) {
        const first = String((r && r.name) || "").trim().split(/\s+/)[0] || "";
        const p = st.product;
        return fillOffer(st.text, { name: first, store: ATHR.storeName(cfg()), product: p.name, price: money(p.price), link: `${siteLink(ATHR.url.product(p))}?ref=whatsapp`, old: "", pct: "", save: "", ends: "" });
    }

    function openRestock(pid) {
        const g = restockGroups().find((x) => x.pid === pid);
        if (!g || !g.live || !g.wait.length) return;
        A.restockRun = { pid, product: g.live, list: g.wait.slice(), i: 0, sent: 0, step: "compose", text: storage.get(RESTOCK_KEY) || RESTOCK_MSG };
        renderRestock();
    }

    function renderRestock() {
        const st = A.restockRun;
        if (!st) return;
        const p = st.product;
        const head = (title) => `<div class="adm-sheet-head"><h2>${title}</h2><button class="adm-icon" type="button" data-a="close-sheet" aria-label="إغلاق">×</button></div>`;
        if (st.step === "compose") {
            openSheet(`${head("🔔 أخبرهم أنه رجع")}
                <div class="af-stack">
                    <div class="op-chosen"><img src="${esc(ATHR.thumb(p.image_url, "s") || asset(p.image_url))}" alt=""><span class="op-info"><b>${esc(p.name)}</b><small>${waitText(st.list.length)} · ${money(p.price)}</small></span></div>
                    <label class="af"><span>نص الرسالة (تقدر تعدّله)</span><textarea class="ai" id="restockText" rows="8">${esc(st.text)}</textarea><small>{name} اسم الزبون · {product} المنتج · {price} السعر · {link} رابط المنتج.</small></label>
                    <div class="af"><span>👀 هكذا تصل الرسالة</span><div id="restockPreview">${waBubble(restockText(st, st.list[0]), st)}</div></div>
                    <button class="ab ab-primary ab-block" type="button" data-a="restock-start">ابدأ الإرسال (${st.list.length})</button>
                    <p class="adm-muted">تضغط «أرسل» لكل شخص وننقلك للتالي تلقائياً. من تُرسل له يُعلَّم «أُبلغ» حتى لا تكرر عليه.</p>
                </div>`);
            return;
        }
        const r = st.list[st.i];
        if (!r) {
            openSheet(`${head("تم ✅")}
                <div class="af-stack">
                    <div class="offer-done"><span aria-hidden="true">🎉</span><p class="adm-sentence">أبلغت <b>${st.sent}</b> من ${st.list.length} أن «${esc(p.name)}» رجع.</p></div>
                    <button class="ab ab-primary ab-block" type="button" data-a="close-sheet">إغلاق</button>
                </div>`);
            return;
        }
        const first = String(r.name || "").trim().split(/\s+/)[0];
        openSheet(`${head("🔔 إرسال التنبيه")}
            <div class="af-stack offer-run">
                <div class="offer-progress"><span style="width:${Math.round((st.i / st.list.length) * 100)}%"></span></div>
                <p class="adm-muted">الشخص ${st.i + 1} من ${st.list.length} · أُرسل ${st.sent}</p>
                <div class="offer-who"><b>${esc(r.name || "بدون اسم")}</b><span dir="ltr">+${esc(r.phone)}</span></div>
                ${waBubble(restockText(st, r), st)}
                <button class="ab ab-primary ab-block offer-send" type="button" data-a="restock-send">${ATHR.views.waIcon()}أرسل${first ? ` لـ${esc(first)}` : ""} في واتساب</button>
                <div class="inline"><button class="ab-mini" type="button" data-a="restock-skip">تخطي</button><button class="ab-mini" type="button" data-a="restock-stop">إيقاف</button></div>
            </div>`);
    }

    function restockSend() {
        const st = A.restockRun;
        const r = st && st.list[st.i];
        if (!r) return;
        window.open(ATHR.waLink(r.phone, restockText(st, r)), "_blank", "noopener");
        st.sent++;
        st.i++;
        const at = new Date().toISOString();
        r.notified_at = at;
        sb.from("restock_requests").update({ notified_at: at }).eq("product_id", r.product_id).eq("phone", r.phone).then(() => {}, () => {});
        renderRestock();
    }

    async function clearRestock(pid) {
        const g = restockGroups().find((x) => x.pid === pid);
        if (!g || !g.done || !confirm(`مسح ${g.done} ممن أُبلغوا عن «${g.p.name}» من القائمة؟`)) return;
        const { error } = await sb.from("restock_requests").delete().eq("product_id", pid).not("notified_at", "is", null);
        if (error) {
            toast("تعذر المسح. تأكد من الإنترنت.");
            return;
        }
        A.promo.restock = A.promo.restock.filter((r) => r.product_id !== pid || !r.notified_at);
        refreshPromoTab();
        toast("مُسحت القائمة");
    }

    // ---------- ❤️ المفضلة ----------

    function favCard() {
        const favs = (A.promo && A.promo.favs) || {};
        const top = Object.entries(favs)
            .map(([pid, n]) => ({ p: A.draft.products.find((x) => x.id === pid), n }))
            .filter((x) => x.p && x.n > 0)
            .sort((a, b) => b.n - a.n)
            .slice(0, 8);
        const offerIds = new Set(offerProducts().map((p) => p.id));
        const rows = top.map(({ p, n }, i) => `<li class="ft-row">
            <span class="ft-rank">${i + 1}</span>
            <img src="${esc(ATHR.thumb(p.image_url, "s") || asset("images/brand/roa-placeholder.jpg"))}" alt="" loading="lazy">
            <span class="op-info"><b>${esc(p.name)}</b><small>${money(p.price)}${p.is_available === false ? " · نفد" : ""}</small></span>
            <span class="ft-n">❤️ ${n}</span>
            ${offerIds.has(p.id) ? `<button class="ab-mini gift" type="button" data-fav-offer="${esc(p.id)}">📣 عرض</button>` : ""}
        </li>`).join("");
        return card("❤️ المفضلة", `
            ${toggle("config.sales.favorites", "زر القلب ♥ على المنتجات وصفحة «المفضلة»", { help: "الزبون يحفظ التصاميم التي أعجبته ويرجع لها من القائمة أو من الصفحة الرئيسية." })}
            ${promoState(top.length ? `<p class="adm-muted ft-head">الأكثر إعجاباً عند زبائنك:</p><ol class="ft-list">${rows}</ol>` : `<p class="adm-muted">لم يُضف أحد منتجاً للمفضلة بعد.</p>`)}`,
            "نعرض لك عدد الإعجابات فقط، بدون أي بيانات عن الزوار. أرسل عرضاً على التصميم الأكثر إعجاباً، أو استخدمه في إعلانك القادم.");
    }

    // فتح استوديو العروض على منتج من المفضلة مباشرة
    async function offerFor(pid) {
        A.book = "customers";
        location.hash = "#orders";
        await open("orders");
        if (A.view !== "orders") return;
        if (!A.customersLoaded) {
            try {
                await loadCustomers();
                renderCustomers();
            } catch {
                return;
            }
        }
        openOffer();
        offerChoose(pid);
    }

    async function promoClick(d) {
        const st = A.restockRun;
        switch (d.a) {
            case "coupon-new": couponSheet(null); return;
            case "coupon-delete": await deleteCoupon(); return;
            case "promo-reload": loadPromo(); refreshPromoTab(); return;
            case "restock-start": if (st) { st.step = "run"; renderRestock(); } return;
            case "restock-send": restockSend(); return;
            case "restock-skip": if (st) { st.i++; renderRestock(); } return;
            case "restock-stop": if (st) { st.i = st.list.length; renderRestock(); } return;
            default: break;
        }
        if (d.cpToggle) { toggleCoupon(d.cpToggle); return; }
        if (d.cpEdit) { const k = findCoupon(d.cpEdit); if (k) couponSheet(k); return; }
        if (d.cpLink) { ATHR.store.copyText(couponLink(d.cpLink), "نُسخ رابط الكود ✓"); return; }
        if (d.cpMsg) { const k = findCoupon(d.cpMsg); if (k) ATHR.store.copyText(couponMessage(k), "نُسخت رسالة المؤثر ✓ الصقها له في واتساب أو إنستغرام"); return; }
        if (d.restockSend) { openRestock(d.restockSend); return; }
        if (d.restockClear) { clearRestock(d.restockClear); return; }
        if (d.restockAvail) {
            const p = A.draft.products.find((x) => x.id === d.restockAvail);
            if (p && ATHR.stockOf(p) !== null) {
                editProduct(p.id);
                toast("اكتب الكمية الجديدة في «الكمية في المخزون» ثم «نشر التغييرات».");
                return;
            }
            if (p) {
                p.is_available = true;
                afterChange();
                toast("صار متوفراً في المسودة. اضغط «نشر التغييرات» ثم «أرسل لهم».");
            }
            return;
        }
        if (d.favOffer) offerFor(d.favOffer);
    }

    // =====================================================
    // Excel: كتابة وقراءة ملفات xlsx بدون مكتبات خارجية (و CSV)
    // =====================================================

    const XL = (() => {
        const enc = new TextEncoder();
        const dec = new TextDecoder();
        const table = (() => {
            const t = new Uint32Array(256);
            for (let n = 0; n < 256; n++) {
                let c = n;
                for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
                t[n] = c >>> 0;
            }
            return t;
        })();
        const crc32 = (u8) => {
            let c = 0xFFFFFFFF;
            for (let i = 0; i < u8.length; i++) c = table[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
            return (c ^ 0xFFFFFFFF) >>> 0;
        };
        const xesc = (v) => String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
        const colName = (i) => {
            let s = "";
            for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
            return s;
        };
        const colIndex = (letters) => letters.split("").reduce((n, ch) => n * 26 + (ch.charCodeAt(0) - 64), 0) - 1;

        function zip(files) {
            const parts = [];
            const central = [];
            let offset = 0;
            files.forEach((f) => {
                const name = enc.encode(f.name);
                const data = f.data;
                const crc = crc32(data);
                const lh = new DataView(new ArrayBuffer(30));
                lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
                lh.setUint16(10, 0, true); lh.setUint16(12, 0x21, true); lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true);
                lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
                parts.push(new Uint8Array(lh.buffer), name, data);
                const ch = new DataView(new ArrayBuffer(46));
                ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true);
                ch.setUint16(12, 0, true); ch.setUint16(14, 0x21, true); ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true);
                ch.setUint16(28, name.length, true); ch.setUint32(42, offset, true);
                central.push(new Uint8Array(ch.buffer), name);
                offset += 30 + name.length + data.length;
            });
            const size = central.reduce((n, c) => n + c.length, 0);
            const end = new DataView(new ArrayBuffer(22));
            end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
            end.setUint32(12, size, true); end.setUint32(16, offset, true);
            return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
        }

        function sheetXml(rows, widths) {
            const body = rows.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => {
                if (v === null || v === undefined || v === "") return "";
                const ref = colName(ci) + (ri + 1);
                const st = ri === 0 ? ' s="1"' : "";
                if (typeof v === "number" && Number.isFinite(v)) return `<c r="${ref}"${st}><v>${v}</v></c>`;
                return `<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${xesc(v)}</t></is></c>`;
            }).join("")}</row>`).join("");
            const cols = widths && widths.length ? `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>` : "";
            return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0" rightToLeft="1"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${cols}<sheetData>${body}</sheetData></worksheet>`;
        }

        // sheets: [{ name, rows: [[...]], widths: [..] }]
        function workbook(sheets) {
            const files = [];
            const add = (name, text) => files.push({ name, data: enc.encode(text) });
            const safe = (n, i) => String(n || `Sheet${i + 1}`).replace(/[\[\]:*?/\\]/g, " ").slice(0, 31);
            add("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`);
            add("_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
            add("xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${xesc(safe(s.name, i))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`);
            add("xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
            add("xl/styles.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
            sheets.forEach((s, i) => add(`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s.rows, s.widths)));
            return zip(files);
        }

        async function unzip(buf) {
            const u8 = new Uint8Array(buf);
            const dv = new DataView(buf);
            let eocd = -1;
            for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) {
                if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
            }
            if (eocd < 0) throw new Error("not-zip");
            const count = dv.getUint16(eocd + 10, true);
            let p = dv.getUint32(eocd + 16, true);
            const entries = new Map();
            for (let n = 0; n < count && dv.getUint32(p, true) === 0x02014b50; n++) {
                const method = dv.getUint16(p + 10, true);
                const csize = dv.getUint32(p + 20, true);
                const nlen = dv.getUint16(p + 28, true);
                const xlen = dv.getUint16(p + 30, true);
                const clen = dv.getUint16(p + 32, true);
                const off = dv.getUint32(p + 42, true);
                const name = dec.decode(u8.subarray(p + 46, p + 46 + nlen));
                const start = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true);
                entries.set(name, { method, raw: u8.subarray(start, start + csize) });
                p += 46 + nlen + xlen + clen;
            }
            return async (name) => {
                const e = entries.get(name);
                if (!e) return null;
                if (e.method === 0) return dec.decode(e.raw);
                if (e.method !== 8 || typeof DecompressionStream === "undefined") throw new Error("zip-method");
                const out = await new Response(new Blob([e.raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer();
                return dec.decode(out);
            };
        }

        async function readXlsx(buf) {
            const read = await unzip(buf);
            const parse = (t) => new DOMParser().parseFromString(t, "application/xml");
            const shared = [];
            const ss = await read("xl/sharedStrings.xml");
            if (ss) parse(ss).querySelectorAll("si").forEach((si) => shared.push(Array.from(si.querySelectorAll("t")).map((x) => x.textContent).join("")));
            let path = "xl/worksheets/sheet1.xml";
            const wb = await read("xl/workbook.xml");
            const rels = await read("xl/_rels/workbook.xml.rels");
            if (wb && rels) {
                const first = parse(wb).querySelector("sheet");
                const rid = first && (first.getAttribute("r:id") || first.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id"));
                const rel = rid && Array.from(parse(rels).querySelectorAll("Relationship")).find((r) => r.getAttribute("Id") === rid);
                if (rel) {
                    const target = rel.getAttribute("Target") || "";
                    path = target.startsWith("/") ? target.slice(1) : `xl/${target.replace(/^\.\//, "")}`;
                }
            }
            const sx = await read(path);
            if (!sx) throw new Error("no-sheet");
            const rows = [];
            parse(sx).querySelectorAll("sheetData row").forEach((row) => {
                const r = [];
                row.querySelectorAll("c").forEach((c) => {
                    const ref = (c.getAttribute("r") || "").replace(/\d+/g, "");
                    const t = c.getAttribute("t");
                    const v = c.querySelector("v");
                    let val = "";
                    if (t === "s") val = shared[Number(v && v.textContent)] ?? "";
                    else if (t === "inlineStr") val = Array.from(c.querySelectorAll("t")).map((x) => x.textContent).join("");
                    else val = v ? v.textContent : "";
                    r[ref ? colIndex(ref) : r.length] = val;
                });
                const idx = Number(row.getAttribute("r")) - 1;
                rows[idx >= 0 ? idx : rows.length] = Array.from(r, (x) => (x === undefined ? "" : x));
            });
            return Array.from(rows, (x) => x || []);
        }

        function readCsv(text) {
            const src = String(text).replace(/^﻿/, "");
            const first = src.split(/\r?\n/)[0] || "";
            const delim = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ";" : (first.includes("\t") && !first.includes(",") ? "\t" : ",");
            const rows = [];
            let row = [];
            let cur = "";
            let q = false;
            for (let i = 0; i < src.length; i++) {
                const ch = src[i];
                if (q) {
                    if (ch === '"') {
                        if (src[i + 1] === '"') { cur += '"'; i++; } else q = false;
                    } else cur += ch;
                } else if (ch === '"') q = true;
                else if (ch === delim) { row.push(cur); cur = ""; }
                else if (ch === "\n" || ch === "\r") {
                    if (ch === "\r" && src[i + 1] === "\n") i++;
                    row.push(cur); rows.push(row); row = []; cur = "";
                } else cur += ch;
            }
            if (cur || row.length) { row.push(cur); rows.push(row); }
            return rows;
        }

        async function readFile(file) {
            const buf = await file.arrayBuffer();
            const head = new Uint8Array(buf.slice(0, 4));
            if (head[0] === 0x50 && head[1] === 0x4b) return readXlsx(buf);
            return readCsv(new TextDecoder().decode(buf));
        }

        function download(blob, filename) {
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 4000);
        }

        return { workbook, readFile, download };
    })();

    const today = () => new Date(Date.now() + 4 * 36e5).toISOString().slice(0, 10);
    const numOf = (v) => {
        const txt = ATHR.digits(String(v ?? "")).replace(/[٫,]/g, ".").replace(/[^\d.\-]/g, "").trim();
        return txt === "" ? null : Number(txt);
    };
    const yesNo = (v) => {
        const s = String(v ?? "").trim().toLowerCase();
        if (/^(نعم|ايوه|اي|yes|y|true|1|ظاهر)$/.test(s)) return true;
        if (/^(لا|no|n|false|0|مخفي)$/.test(s)) return false;
        return null;
    };

    // ---------- تنزيل ورفع المنتجات ----------
    const PRODUCT_HEAD = ["المعرّف (لا تغيّره)", "الاسم", "القسم", "اللون", "السعر الأصلي", "الخصم %", "السعر بعد الخصم", "الكمية في المخزون (فارغ = بدون حد)", "ظاهر في المتجر (نعم/لا)", "رابط المنتج"];

    function productsWorkbook() {
        const c = cfg();
        const catName = (id) => (A.draft.categories.find((x) => x.id === id) || {}).name || "";
        const colorName = (id) => (c.colors.find((x) => x.id === id) || {}).name || "";
        const live = new Set((A.server ? A.server.products : []).map((p) => p.id));
        const rows = [PRODUCT_HEAD, ...A.draft.products.map((p) => [
            p.id, p.name || "", catName(p.category_id), colorName(p.color_id),
            Number(basePrice(p)) || 0, pctOf(p) || 0, Number(p.price) || 0,
            ATHR.stockOf(p) === null ? "" : ATHR.stockOf(p),
            p.is_visible !== false ? "نعم" : "لا",
            live.has(p.id) && p.slug ? siteLink(ATHR.url.product(p)) : ""
        ])];
        return XL.workbook([{ name: "المنتجات", rows, widths: [38, 30, 18, 10, 13, 10, 15, 24, 18, 60] }]);
    }

    async function importProducts(file) {
        let rows;
        try {
            rows = await XL.readFile(file);
        } catch (error) {
            console.warn("Import failed:", error);
            toast("تعذر قراءة الملف. ارفع ملف Excel (.xlsx) أو CSV.");
            return;
        }
        const head = (rows[0] || []).map((h) => String(h || "").trim());
        const col = (re) => head.findIndex((h) => re.test(h));
        const ix = { id: col(/المعر|^id$/i), name: col(/^الاسم|^name$/i), base: col(/السعر الأصلي|base|original/i), pct: col(/الخصم|discount/i), stock: col(/الكمية|المخزون|stock/i), visible: col(/ظاهر|visible/i) };
        if (ix.id < 0) {
            toast("الملف لا يحتوي عمود «المعرّف». نزّل ملف المنتجات من هنا ثم عدّله.");
            return;
        }
        const changes = [];
        let unknown = 0;
        const fmt = (v) => (v === null || v === undefined ? "بدون حد" : String(v));
        rows.slice(1).forEach((r) => {
            const id = String(r[ix.id] || "").trim();
            if (!id) return;
            const p = A.draft.products.find((x) => x.id === id);
            if (!p) { unknown++; return; }
            const ch = { p, set: {}, text: [] };
            if (ix.name >= 0) {
                const name = String(r[ix.name] || "").trim();
                if (name && name !== p.name) { ch.set.name = name.slice(0, 120); ch.text.push(`الاسم: ${name}`); }
            }
            if (ix.base >= 0 || ix.pct >= 0) {
                const base = ix.base >= 0 ? numOf(r[ix.base]) : Number(basePrice(p));
                const pct = ix.pct >= 0 ? (numOf(r[ix.pct]) || 0) : pctOf(p);
                // نفس القيم التي نزّلناها = لا تغيير (حتى لا تتغير الأسعار بسبب تقريب النسبة)
                const same = base !== null && Math.abs(base - Number(basePrice(p) || 0)) < 0.0005 && Math.abs(pct - (pctOf(p) || 0)) < 0.05;
                if (!same && base !== null && base >= 0 && pct >= 0 && pct <= 90) {
                    const tmp = { ...p };
                    applyDiscount(tmp, base, pct);
                    if (tmp.price !== p.price || (tmp.old_price ?? null) !== (p.old_price ?? null)) {
                        ch.set.price = tmp.price;
                        ch.set.old_price = tmp.old_price;
                        ch.text.push(`السعر: ${money(p.price)} ← ${money(tmp.price)}${pct ? ` (خصم ${pct}%)` : ""}`);
                    }
                }
            }
            if (ix.stock >= 0) {
                const raw = String(r[ix.stock] ?? "").trim();
                const stock = raw === "" ? null : Math.max(0, Math.floor(numOf(raw) || 0));
                if (stock !== ATHR.stockOf(p)) { ch.set.stock = stock; ch.text.push(`الكمية: ${fmt(ATHR.stockOf(p))} ← ${fmt(stock)}`); }
            }
            if (ix.visible >= 0) {
                const vis = yesNo(r[ix.visible]);
                if (vis !== null && vis !== (p.is_visible !== false)) { ch.set.is_visible = vis; ch.text.push(vis ? "يظهر في المتجر" : "يُخفى من المتجر"); }
            }
            if (ch.text.length) changes.push(ch);
        });
        A.importPending = changes;
        openSheet(`
            <div class="adm-sheet-head"><h2>📥 التغييرات من الملف</h2><button class="adm-icon" type="button" data-a="close-sheet" aria-label="إغلاق">×</button></div>
            <div class="af-stack">
                <p class="adm-sentence">${changes.length ? `سيتغيّر ${changes.length} منتج` : "لا توجد تغييرات في الملف"}${unknown ? ` · ${unknown} صف لم نجد منتجه (تُتجاهل)` : ""}</p>
                ${changes.length ? `<ul class="imp-list">${changes.slice(0, 60).map((c) => `<li><b>${esc(c.p.name)}</b><small>${c.text.map(esc).join(" · ")}</small></li>`).join("")}</ul>
                ${changes.length > 60 ? `<p class="adm-muted">و${changes.length - 60} منتج آخر…</p>` : ""}
                <button class="ab ab-primary ab-block" type="button" data-a="import-apply">تطبيق التغييرات (${changes.length})</button>` : ""}
                <p class="adm-muted">تُحفظ التغييرات في المسودة، وتظهر للزبائن بعد «نشر التغييرات».</p>
            </div>`);
    }

    function applyImport() {
        const changes = A.importPending || [];
        changes.forEach(({ p, set }) => {
            Object.assign(p, set);
            if ("stock" in set && set.stock !== null) p.is_available = set.stock > 0;
        });
        A.importPending = null;
        closeSheet();
        afterChange();
        toast(`طُبّقت التغييرات على ${changes.length} منتج ✓ راجعها ثم «نشر التغييرات»`);
    }

    // ---------- تنزيل الطلبات ----------
    function ordersRows(list) {
        const status = { new: "جديد", preparing: "جاري التجهيز", delivered: "تم التسليم" };
        const pay = { bank: "تحويل بنكي", cod: "عند الاستلام", online: "دفع إلكتروني", other: "أخرى" };
        return [
            ["رقم الطلب", "التاريخ", "الوقت", "العميل", "الهاتف", "الدولة", "المحافظة", "الولاية", "المنتجات", "القطع", "المجموع", "الخصم", "كود الخصم", "خصم الكود", "التوصيل", "الإجمالي", "الدفع", "الحالة", "المصدر", "هدية"],
            ...list.map((o) => {
                const when = ATHR.muscatParts(o.ordered_at);
                const items = (o.items || []).map((it) => `${it.label || it.name} × ${it.qty}`).join("، ") || String(o.items_text || "").replace(/\n/g, "، ");
                return [o.order_no, when.date, when.time, o.customer_name || "", o.phone ? `+${ATHR.customerWhatsapp(o.phone, o.country || "OM")}` : "", countryLabel(o.country).replace(/^\S+\s/, ""),
                    o.governorate || "", o.wilaya || "", items, (o.items || []).reduce((n, it) => n + (Number(it.qty) || 0), 0),
                    Number(o.subtotal) || 0, Number(o.discount) || 0, o.coupon || "", Number(o.coupon_discount) || 0, Number(o.delivery_price) || 0, Number(o.total) || 0,
                    pay[o.payment_type] || o.payment_name || "", status[o.status] || o.status || "", o.source === "web" ? (CHANNELS[o.channel] || "المتجر") : o.source === "paste" ? "واتساب" : o.channel === "wa_agent" ? "وكيل واتساب" : "يدوي", o.gift ? "نعم" : ""];
            })
        ];
    }

    function downloadOrders() {
        const list = filteredOrders();
        XL.download(XL.workbook([{ name: "الطلبات", rows: ordersRows(list), widths: [12, 12, 10, 22, 16, 12, 14, 14, 50, 8, 10, 9, 12, 10, 9, 10, 14, 12, 14, 7] }]), `roa-orders-${today()}.xlsx`);
        toast(`نُزّل ملف ${list.length} طلب`);
    }

    // ---------- تقرير المبيعات ----------
    function salesReport(orders) {
        const byProduct = new Map();
        const byCat = new Map();
        const catOf = (id) => {
            const p = A.draft.products.find((x) => x.id === id);
            return (p && (A.draft.categories.find((c) => c.id === p.category_id) || {}).name) || "غير محدد";
        };
        orders.forEach((o) => (o.items || []).forEach((it) => {
            const key = it.label || it.name;
            if (!key) return;
            const qty = Number(it.qty) || 0;
            const total = Number(it.total) || 0;
            const a = byProduct.get(key) || { qty: 0, total: 0, orders: 0 };
            a.qty += qty; a.total += total; a.orders++;
            byProduct.set(key, a);
            const cn = catOf(it.id);
            const b = byCat.get(cn) || { qty: 0, total: 0 };
            b.qty += qty; b.total += total;
            byCat.set(cn, b);
        }));
        return {
            products: Array.from(byProduct.entries()).sort((a, b) => b[1].total - a[1].total),
            cats: Array.from(byCat.entries()).sort((a, b) => b[1].total - a[1].total)
        };
    }

    function monthlySales() {
        const months = [];
        const now = new Date(Date.now() + 4 * 36e5);
        for (let i = 5; i >= 0; i--) {
            const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
            months.push({ key: d.toISOString().slice(0, 7), label: new Intl.DateTimeFormat("ar-OM", { month: "long", timeZone: "UTC" }).format(d), orders: 0, total: 0 });
        }
        A.orders.filter((o) => !o.hidden).forEach((o) => {
            const key = new Date(new Date(o.ordered_at).getTime() + 4 * 36e5).toISOString().slice(0, 7);
            const m = months.find((x) => x.key === key);
            if (m) { m.orders++; m.total += Number(o.total) || 0; }
        });
        return months;
    }

    function downloadReport() {
        const days = A.statsDays;
        const since = new Date(`${new Date(Date.now() - (days - 1) * 864e5 + 4 * 36e5).toISOString().slice(0, 10)}T00:00:00+04:00`).getTime();
        const inRange = A.orders.filter((o) => !o.hidden && new Date(o.ordered_at).getTime() >= since);
        const rep = salesReport(inRange);
        const months = monthlySales();
        XL.download(XL.workbook([
            { name: "المنتجات", rows: [["المنتج", "القطع المباعة", "عدد الطلبات", "المبيعات (ر.ع)"], ...rep.products.map(([n, c]) => [n, c.qty, c.orders, Math.round(c.total * 1000) / 1000])], widths: [36, 14, 12, 16] },
            { name: "الأقسام", rows: [["القسم", "القطع المباعة", "المبيعات (ر.ع)"], ...rep.cats.map(([n, c]) => [n, c.qty, Math.round(c.total * 1000) / 1000])], widths: [26, 14, 16] },
            { name: "الأشهر", rows: [["الشهر", "عدد الطلبات", "المبيعات (ر.ع)"], ...months.map((m) => [`${m.label} ${m.key.slice(0, 4)}`, m.orders, Math.round(m.total * 1000) / 1000])], widths: [20, 12, 16] },
            { name: "الطلبات", rows: ordersRows(inRange), widths: [12, 12, 10, 22, 16, 12, 14, 14, 50, 8, 10, 9, 12, 10, 9, 10, 14, 12, 14, 7] }
        ]), `roa-report-${days}d-${today()}.xlsx`);
        toast("نُزّل تقرير المبيعات");
    }

    function reportSections(inRange) {
        const rep = salesReport(inRange);
        const months = monthlySales();
        const max = Math.max(1, ...months.map((m) => m.total));
        return `
            <section class="adm-card">
                <div class="adm-row-between"><h2>📊 تقرير المبيعات</h2><button class="ab ab-soft ab-sm" type="button" data-a="xlsx-report">⬇️ Excel</button></div>
                <h3 class="rp-h">آخر 6 أشهر</h3>
                <div class="rp-months">${months.map((m) => `<div class="rp-m"><b>${m.total ? money(m.total) : "—"}</b><span class="rp-bar"><i style="height:${Math.round((m.total / max) * 100)}%"></i></span><small>${esc(m.label)}</small><small class="adm-muted">${m.orders} طلب</small></div>`).join("")}</div>
                <h3 class="rp-h">حسب القسم (هذه المدة)</h3>
                ${rep.cats.length ? `<table class="adm-table"><thead><tr><th>القسم</th><th>القطع</th><th>المبيعات</th></tr></thead><tbody>${rep.cats.map(([n, c]) => `<tr><td>${esc(n)}</td><td>${c.qty}</td><td>${money(c.total)}</td></tr>`).join("")}</tbody></table>` : `<p class="adm-muted">لا توجد مبيعات في هذه المدة.</p>`}
                <p class="adm-muted">ملف Excel فيه: مبيعات كل منتج، والأقسام، والأشهر، وكل طلبات المدة.</p>
            </section>`;
    }

    // =====================================================
    // 📦 المخزون: تنبيه الكميات القليلة
    // =====================================================

    function lowStockProducts() {
        const limit = Number(cfg().sales.low_stock) || 0;
        return A.draft.products.filter((p) => p.is_visible !== false && ATHR.stockOf(p) !== null && ATHR.stockOf(p) <= limit);
    }

    function stockCard() {
        const tracked = A.draft.products.filter((p) => ATHR.stockOf(p) !== null).length;
        const low = lowStockProducts();
        return card("📦 المخزون", `
            ${number("config.sales.low_stock", "التنبيه عندما تصير الكمية (أو أقل)", { step: "1", min: "0", help: "يظهر في اللوحة «قربت تخلص»، وللزبون «باقي 3 فقط»." })}
            ${toggle("config.sales.low_stock_show", "إظهار «باقي N فقط» للزبون", { help: "رسالة حقيقية من المخزون تشجّع الزبون يطلب قبل لا يخلص المنتج." })}
            <p class="adm-sentence">${tracked ? `تتابع كمية ${tracked} منتج${low.length ? ` · ⚠️ ${low.length} قربت تخلص` : ""}` : "لا تتابع كمية أي منتج الآن. اكتب الكمية من تعديل المنتج، أو دفعة واحدة من ملف Excel في «المنتجات»."}</p>
            ${low.length ? `<button class="ab ab-soft ab-sm" type="button" data-a="products-low-open">عرض المنتجات التي قربت تخلص</button>` : ""}`,
            "كل طلب يُنقص الكمية تلقائياً من الخادم، ولا يقدر الزبون يطلب أكثر من المتوفر. عند الصفر يصير المنتج «نفد»، ويقدر الزبون يضغط «أخبرني عند التوفر».");
    }

    // =====================================================
    // ⭐ نقاط الولاء
    // =====================================================

    const loyalty = () => cfg().sales.loyalty || {};

    // النقاط المكتسبة من الطلبات المسلّمة لكل رقم (بدون التوصيل)
    function earnedPoints() {
        const map = new Map();
        if (!ATHR.loyaltyOn(cfg())) return map;
        A.orders.forEach((o) => {
            if (o.hidden || o.status !== "delivered" || !o.phone) return;
            const phone = ATHR.customerWhatsapp(o.phone, o.country || "OM");
            map.set(phone, (map.get(phone) || 0) + Math.max(0, Number(o.total || 0) - Number(o.delivery_price || 0)));
        });
        map.forEach((amount, phone) => map.set(phone, ATHR.pointsFor(amount, cfg())));
        return map;
    }

    function custPoints(c, earned) {
        const total = (earned || earnedPoints()).get(c.phone) || 0;
        return Math.max(0, total - (Number(c.points_used) || 0));
    }

    const rewardReady = (c, earned) => ATHR.loyaltyOn(cfg()) && custPoints(c, earned) >= (Number(loyalty().reward_points) || 50);

    function loyaltyCard() {
        const ly = loyalty();
        return card("⭐ نقاط الولاء", `
            ${toggle("config.sales.loyalty.enabled", "تفعيل نقاط الولاء", { rerender: true, help: "الزبون يكسب نقاطاً من كل طلب يُسلَّم له، ويشوف رصيده وكم باقي على الخصم من «نقاطي» في قائمة المتجر (برقم جواله ورقم أحد طلباته)." })}
            ${ly.enabled ? `<div class="two">
                ${number("config.sales.loyalty.per_omr", "نقاط لكل 1 ر.ع", { step: "1", min: "1" })}
                ${number("config.sales.loyalty.reward_points", "النقاط المطلوبة للمكافأة", { step: "1", min: "5" })}
                ${number("config.sales.loyalty.reward_value", "قيمة المكافأة (ر.ع)", { step: "0.5", min: "0.5" })}
                ${number("config.sales.loyalty.reward_days", "صلاحية كود المكافأة (أيام)", { step: "1", min: "1" })}
            </div>
            <p class="adm-sentence">كل 1 ر.ع = ${Number(ly.per_omr) || 1} نقطة، وكل ${Number(ly.reward_points) || 50} نقطة = خصم ${money(Number(ly.reward_value) || 0)}${Number(ly.per_omr) && Number(ly.reward_points) ? ` (تعادل ${Math.round(((Number(ly.reward_value) || 0) / ((Number(ly.reward_points) || 50) / (Number(ly.per_omr) || 1))) * 1000) / 10}% من المشتريات)` : ""}.</p>
            ${area("config.sales.loyalty.msg", "رسالة المكافأة في واتساب", { rows: 6, help: "{name} الاسم · {points} النقاط · {code} الكود · {value} قيمة الخصم · {ends} آخر يوم · {link} رابط المتجر · {store} اسم المتجر." })}
            <button class="ab ab-soft ab-sm" type="button" data-a="open-customers">🎁 فتح العملاء وإرسال المكافآت</button>` : ""}`,
            "النقاط تُحسب من الطلبات «تم التسليم» فقط. عندما يجمع العميل نقاطاً كافية يظهر له زر «🎁 مكافأة» في قائمة العملاء: نجهّز كوداً خاصاً برقمه (لا يعمل لغيره) ونرسله له في واتساب بضغطة.");
    }

    function rewardCode() {
        const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        const rnd = crypto.getRandomValues(new Uint8Array(6));
        return `VIP${Array.from(rnd, (b) => chars[b % chars.length]).join("")}`;
    }

    // تجهيز المكافأة: كود مربوط برقم العميل، ثم رسالة جاهزة للإرسال
    async function prepareReward(phone) {
        const c = A.customers.find((x) => x.phone === phone);
        if (!c) return;
        const ly = loyalty();
        const need = Number(ly.reward_points) || 50;
        if (custPoints(c) < need) { toast("نقاط العميل لا تكفي للمكافأة بعد."); return; }
        const value = Math.max(0.5, Number(ly.reward_value) || 2);
        const days = Math.max(1, Math.round(Number(ly.reward_days) || 30));
        const ends = new Date(Date.now() + days * 864e5);
        const endsDate = new Date(ends.getTime() + 4 * 36e5).toISOString().slice(0, 10);
        let code = "";
        for (let i = 0; i < 4 && !code; i++) {
            const tryCode = rewardCode();
            const { error } = await sb.from("coupons").insert({
                code: tryCode, owner: `⭐ مكافأة ولاء: ${String(c.name || "").slice(0, 50)}`, kind: "fixed", value, min_total: 0,
                ends_at: `${endsDate}T23:59:59+04:00`, max_uses: 1, enabled: true, phone: c.phone
            });
            if (!error) code = tryCode;
            else if (error.code !== "23505") { console.warn("Reward failed:", error); break; }
        }
        if (!code) { toast("تعذر تجهيز المكافأة. تأكد من الإنترنت."); return; }
        const used = (Number(c.points_used) || 0) + need;
        const { error } = await sb.from("customers").update({ points_used: used }).eq("phone", c.phone);
        if (error) console.warn("Points update failed:", error);
        else c.points_used = used;
        const first = String(c.name || "").trim().split(/\s+/)[0] || "";
        const text = fillOffer(ly.msg || ATHR_DEFAULTS.sales.loyalty.msg, {
            name: first, store: ATHR.storeName(cfg()), points: String(need), code, value: money(value),
            ends: `${endsDate.split("-").reverse().join("/")}`, link: `${siteLink(ATHR.base())}?code=${code}`,
            product: "x", price: "x", old: "x", pct: "x", save: "x"
        });
        A.reward = { phone: c.phone, text, code };
        openOrderSheet(`${offerSheetHead("🎁 مكافأة الولاء جاهزة")}
            <div class="af-stack">
                <div class="offer-who"><b>${esc(c.name || "العميل")}</b><span dir="ltr">+${esc(c.phone)}</span></div>
                <p class="adm-sentence">كود <b dir="ltr">${esc(code)}</b> · خصم ${money(value)} · لرقمه فقط · صالح ${days} يوم</p>
                ${waBubble(text, { product: null })}
                <button class="ab ab-primary ab-block offer-send" type="button" data-a="reward-send">${ATHR.views.waIcon()}أرسل له في واتساب</button>
                <p class="adm-muted">خُصمت ${ATHR.pointsText(need)} من رصيده، وبقي له ${ATHR.pointsText(custPoints(c))}.</p>
            </div>`);
        renderCustomers();
    }

    // =====================================================
    // ✨ الذكاء الاصطناعي: وصف المنتجات ورسائل العروض
    // =====================================================

    // نافذة تأكيد داخل الصفحة: confirm() الأصلية تُحجب بصمت في بعض متصفحات الجوال (تطبيق الشاشة الرئيسية، متصفح انستغرام...) فلا يحدث شيء عند الحذف
    function askConfirm(message, okText = "حذف") {
        return new Promise((resolve) => {
            const wrap = document.createElement("div");
            wrap.setAttribute("role", "alertdialog");
            wrap.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;font-family:inherit";
            wrap.innerHTML = `<div style="background:#fff;color:#2b1a1a;border-radius:16px;padding:22px 20px;max-width:340px;width:100%;box-shadow:0 20px 50px rgba(0,0,0,.35)">
                <p style="margin:0 0 18px;font-size:17px;line-height:1.6;font-weight:600"></p>
                <div style="display:flex;gap:10px"><button type="button" data-ok style="flex:1;padding:12px;border:0;border-radius:12px;background:#b3261e;color:#fff;font:inherit;font-weight:700"></button><button type="button" data-no style="flex:1;padding:12px;border:0;border-radius:12px;background:#eee;color:#333;font:inherit;font-weight:700">إلغاء</button></div></div>`;
            wrap.querySelector("p").textContent = message;
            wrap.querySelector("[data-ok]").textContent = okText;
            const done = (v) => { wrap.remove(); resolve(v); };
            wrap.querySelector("[data-ok]").addEventListener("click", () => done(true));
            wrap.querySelector("[data-no]").addEventListener("click", () => done(false));
            wrap.addEventListener("click", (e) => { if (e.target === wrap) done(false); });
            document.body.appendChild(wrap);
        });
    }

    const AI_ERRORS = {
        no_key: "أضف مفتاح الذكاء الاصطناعي أولاً من تبويب «النصوص».",
        bad_key: "مفتاح الذكاء الاصطناعي غير صحيح أو انتهى. غيّره من تبويب «النصوص».",
        rate_limit: "وصلت حد الاستخدام المؤقت. انتظر دقيقة ثم حاول مرة أخرى.",
        not_admin: "انتهت الجلسة. سجّل الدخول مرة أخرى.",
        network: "ما قدرت أوصل للخادم. تأكد من الإنترنت وحدّث الصفحة ثم حاول."
    };
    const aiError = (e) => AI_ERRORS[e && e.code] || `تعذر الاتصال بالذكاء الاصطناعي${e && e.status ? ` (${e.status})` : ""}${e && e.detail ? ` — ${e.detail}` : ""}. حاول مرة أخرى بعد قليل.`;

    async function aiCall(body) {
        const { data } = await sb.auth.getSession();
        const token = data && data.session && data.session.access_token;
        let res;
        try {
            res = await fetch(`${window.ATHR_SUPABASE_URL}/functions/v1/ai-text`, {
                method: "POST",
                headers: { "Content-Type": "application/json", apikey: window.ATHR_SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${token || ""}` },
                body: JSON.stringify({ store: ATHR.storeName(cfg()), ...body })
            });
        } catch (netErr) {
            const error = new Error("network");
            error.code = "network";
            error.detail = String(netErr && netErr.message || "").slice(0, 80);
            throw error;
        }
        let out = {};
        try { out = await res.json(); } catch { /* رد غير متوقع */ }
        if (!res.ok || out.error) {
            const error = new Error(out.error || `http_${res.status}`);
            error.code = out.error;
            error.status = out.status || res.status;
            error.detail = out.detail || "";
            throw error;
        }
        return out;
    }

    async function loadAiStatus() {
        A.ai = { loading: true };
        try {
            const { data, error } = await sb.rpc("ai_key_status");
            A.ai = { status: error ? {} : (data || {}) };
        } catch {
            A.ai = { status: {} };
        }
        if (A.view === "admin" && A.tab === "texts") renderTab({ keepScroll: true });
    }

    function aiCard() {
        if (!A.ai) loadAiStatus();
        const st = (A.ai && A.ai.status) || {};
        const active = st.gemini ? ["Gemini", st.gemini.last4] : st.openai ? ["OpenAI", st.openai.last4] : null;
        return card("✨ الذكاء الاصطناعي", `
            ${A.ai && A.ai.loading ? `<p class="adm-muted">جاري التحقق...</p>` : active
                ? `<p class="adm-sentence">✅ مفعّل · ${esc(active[0])} <span dir="ltr">(…${esc(active[1])})</span></p>
                   <div class="inline"><button class="ab ab-ghost ab-sm" type="button" data-a="ai-change">تغيير المفتاح</button><button class="ab-mini danger" type="button" data-a="ai-remove">حذف المفتاح</button></div>`
                : ""}
            ${!active || A.aiEditing ? `
                <label class="af"><span>الخدمة</span><select class="ai" id="aiProvider"><option value="gemini">Google Gemini (فيه استخدام مجاني محدود)</option><option value="openai">OpenAI (ChatGPT)</option></select></label>
                <label class="af"><span>المفتاح (API Key)</span><input class="ai" id="aiKey" type="password" dir="ltr" autocomplete="off" spellcheck="false" placeholder="الصق المفتاح هنا"><small>يُحفظ في الخادم فقط ولا يظهر لأحد بعد الحفظ، ولا يصل للزوار.</small></label>
                <button class="ab ab-primary ab-sm" type="button" data-a="ai-save">حفظ المفتاح</button>
                <details class="howto"><summary>كيف أحصل على مفتاح Gemini؟ (من الجوال)</summary><ol>
                    <li>افتح <b dir="ltr">aistudio.google.com</b> وسجّل دخول بحساب Google.</li>
                    <li>اضغط <b>Get API key</b> ثم <b>Create API key</b>.</li>
                    <li>انسخ المفتاح (يبدأ بـ <span dir="ltr">AIza</span>) والصقه هنا، ثم «حفظ المفتاح».</li>
                </ol></details>` : ""}
            <ul class="px-events">
                <li>📝 <b>وصف المنتجات</b> <small>زر «✨ اكتب الوصف» داخل كل منتج، أو للكل من «المنتجات»</small></li>
                <li>📣 <b>رسائل العروض</b> <small>زر «✨ اكتب رسالة» في استوديو العروض</small></li>
            </ul>`, "يكتب لك النصوص في ثوانٍ، وتراجعها وتعدّلها قبل النشر أو الإرسال.");
    }

    async function saveAiKey() {
        const provider = ($("#aiProvider") || {}).value || "gemini";
        const key = String(($("#aiKey") || {}).value || "").trim();
        if (key.length < 20 || /\s/.test(key)) { toast("المفتاح غير مكتمل. انسخه كاملاً والصقه."); return; }
        const { error } = await sb.rpc("set_ai_key", { provider, key });
        if (error) { toast("تعذر حفظ المفتاح. تأكد منه وحاول مرة أخرى."); return; }
        A.aiEditing = false;
        toast("حُفظ المفتاح ✓ جرّب «✨ اكتب الوصف» في أي منتج");
        loadAiStatus();
    }

    async function removeAiKey() {
        const st = (A.ai && A.ai.status) || {};
        if (!confirm("حذف مفتاح الذكاء الاصطناعي؟ تتوقف كتابة الوصف والرسائل.")) return;
        for (const provider of Object.keys(st)) await sb.rpc("set_ai_key", { provider, key: "" });
        toast("حُذف المفتاح");
        loadAiStatus();
    }

    const aiItem = (p) => {
        const cat = A.draft.categories.find((c) => c.id === p.category_id) || {};
        const color = cfg().colors.find((c) => c.id === p.color_id) || {};
        return { id: p.id, name: p.name, category: cat.name || "", category_desc: cat.description || "", color: color.name || "" };
    };

    async function aiDescribe(id) {
        const p = A.draft.products.find((x) => x.id === id);
        if (!p || !p.name) { toast("اكتب اسم المنتج أولاً."); return; }
        const btn = $(`[data-ai-desc="${CSS.escape(id)}"]`);
        if (btn) { btn.disabled = true; btn.textContent = "✨ جاري الكتابة..."; }
        try {
            const out = await aiCall({ task: "describe", items: [aiItem(p)] });
            const it = (out.items || [])[0];
            if (it) {
                p.description = it.ar;
                saveDraft();
                refreshSheet();
                toast("كُتب الوصف ✓ راجعه وعدّله إن أردت");
            }
        } catch (error) {
            toast(aiError(error));
            if (btn) { btn.disabled = false; btn.textContent = "✨ اكتب الوصف بالذكاء الاصطناعي"; }
        }
    }

    async function aiBulk() {
        const list = A.draft.products.filter((p) => p.name && !String(p.description || "").trim());
        if (!list.length) return;
        let done = 0;
        await withBusy(`✨ جاري كتابة الوصف 0 من ${list.length}...`, async () => {
            try {
            for (let i = 0; i < list.length; i += 5) {
                const batch = list.slice(i, i + 5);
                let out = null;
                for (let attempt = 0; attempt < 3 && !out; attempt++) {
                    try {
                        out = await aiCall({ task: "describe", items: batch.map(aiItem) });
                    } catch (error) {
                        if (error.code === "rate_limit" && attempt < 2) { busyMessage("⏳ انتظار حد الاستخدام..."); await new Promise((r) => setTimeout(r, 20000)); continue; }
                        throw error;
                    }
                }
                (out.items || []).forEach((it) => {
                    const p = A.draft.products.find((x) => x.id === it.id);
                    if (p && !String(p.description || "").trim()) {
                        p.description = it.ar;
                        done++;
                    }
                });
                saveDraft();
                busyMessage(`✨ جاري كتابة الوصف ${Math.min(i + 5, list.length)} من ${list.length}...`);
            }
            } catch (error) {
                saveDraft();
                throw new Error(done ? `${aiError(error)} (كُتب ${done} قبل التوقف)` : aiError(error));
            }
        });
        renderTab({ keepScroll: true });
        if (done) toast(`كُتب وصف ${done} منتج ✓ راجعه ثم «نشر التغييرات»`);
    }

    async function aiOffer() {
        const st = A.offer;
        if (!st) return;
        const btn = $('[data-a="offer-ai"]');
        if (btn) { btn.disabled = true; btn.textContent = "✨ جاري الكتابة..."; }
        const tpls = st.product ? PRODUCT_OFFERS : OFFER_TEMPLATES;
        try {
            const out = await aiCall({ task: "offer", style: (tpls[st.tpl] || [])[0] || "", product: st.product ? { name: st.product.name, pct: st.product.pct || 0 } : null, ends: Boolean(st.product && st.hours) });
            if (out.text) {
                st.text = out.text;
                renderOffer({ keepScroll: true });
                toast("كُتبت رسالة جديدة ✓ تقدر تعدّلها");
                return;
            }
        } catch (error) {
            toast(aiError(error));
        }
        if (btn) { btn.disabled = false; btn.textContent = "✨ اكتب رسالة بالذكاء الاصطناعي"; }
    }

    // =====================================================
    // v18 — النسخ الاحتياطي
    //  - نسخة كاملة (مع الطلبات والعملاء) تنزل على جوال صاحب المتجر بضغطة
    //  - النسخ اليومية من قاعدة البيانات تظهر هنا تلقائياً لما تكون مفعّلة (backup_list)
    // =====================================================
    const BACKUP_KEY = "athr_backup_last";
    const BACKUP_TABLES = [
        ["categories", "id"], ["products", "id"], ["product_media", "id"], ["store_settings", "id"], ["coupons", "code"],
        ["orders", "id"], ["customers", "phone"], ["reviews", "id"], ["restock_requests", "product_id"], ["product_stats", "product_id"], ["stats_daily", "day"]
    ];
    // جداول إضافية (تسويق/تكاليف/إعلانات): لو فشل جدول منها ما تتعطل النسخة
    const BACKUP_EXTRA = [["product_costs", "product_id"], ["campaigns", "id"], ["campaign_sends", "id"], ["message_templates", "id"], ["abandoned_carts", "id"], ["ad_campaigns", "id"], ["ad_stats_daily", "day"], ["admin_log", "id"]];

    const b64 = (buf) => { let s = ""; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
    const unb64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
    async function sha256Hex(text) {
        const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
        return Array.from(new Uint8Array(h)).map((x) => x.toString(16).padStart(2, "0")).join("");
    }
    async function bkKey(pass, salt) {
        const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
        return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 250000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    }
    async function bkEncrypt(obj, pass) {
        const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await bkKey(pass, salt);
        const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(obj)));
        return { app: "athr", version: 2, encrypted: true, cipher: "AES-256-GCM/PBKDF2-SHA256", salt: b64(salt), iv: b64(iv), data: b64(ct) };
    }
    async function bkDecrypt(file, pass) {
        const key = await bkKey(pass, unb64(file.salt));
        const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(file.iv) }, key, unb64(file.data));
        return JSON.parse(new TextDecoder().decode(pt));
    }
    // فحص استرجاع بدون أي كتابة: يفك التشفير ويطابق البصمة والأعداد
    async function verifyBackupFile(file) {
        try {
            let j = JSON.parse(await file.text());
            if (j.encrypted) {
                const pass = window.prompt("كلمة سر النسخة:");
                if (!pass) return toast("تم الإلغاء");
                try { j = await bkDecrypt(j, pass); } catch { return toast("❌ كلمة السر غلط أو الملف تالف"); }
            }
            if (!j || j.app !== "athr" || !j.tables) return toast("❌ هذا مو ملف نسخة صحيح");
            const sum = await sha256Hex(JSON.stringify(j.tables));
            const okSum = !j.sha256 || j.sha256 === sum;
            const okCnt = Object.entries(j.counts || {}).every(([k, n]) => (j.tables[k] || []).length === n);
            toast(okSum && okCnt ? `✅ النسخة سليمة وقابلة للاسترجاع (${countsLine(j.counts)}) — ما انكتب شي` : "❌ النسخة تالفة: البصمة أو الأعداد ما تطابق");
        } catch { toast("❌ تعذّرت قراءة الملف"); }
    }
    document.addEventListener("change", (e) => {
        const inp = e.target && e.target.matches && e.target.matches("[data-bk-verify]") ? e.target : null;
        if (inp && inp.files && inp.files[0]) { verifyBackupFile(inp.files[0]); inp.value = ""; }
    });
    document.addEventListener("input", (e) => {
        const t = e.target;
        if (!t || !t.dataset || !/^dl-(stage|region|period|q)$/.test(t.dataset.a || "")) return;
        if (t.dataset.a === "dl-q" && e.type === "input") { dlState().q = t.value; renderDelivery(); return; }
    });
    document.addEventListener("change", (e) => {
        const t = e.target;
        if (!t || !t.dataset || !/^dl-(stage|region|period)$/.test(t.dataset.a || "")) return;
        const D = dlState();
        if (t.dataset.a === "dl-stage") D.stage = t.value; else if (t.dataset.a === "dl-region") D.region = t.value; else D.p = t.value;
        renderDelivery();
    });
    const BACKUP_KINDS = { auto: "تلقائية", manual: "يدوية", "pre-restore": "قبل الاسترجاع" };

    function bkDays(iso) {
        const t = new Date(iso).getTime();
        if (!Number.isFinite(t)) return null;
        return Math.floor((Date.now() - t) / 864e5);
    }

    function daysText(n) {
        return n <= 0 ? "اليوم" : n === 1 ? "أمس" : n === 2 ? "قبل يومين" : n <= 10 ? `قبل ${n} أيام` : `قبل ${n} يوم`;
    }

    function backupHint() {
        const last = storage.get(BACKUP_KEY);
        const n = last && last.at ? bkDays(last.at) : null;
        if (n === null) return `<small class="hot">ما نزّلت نسخة كاملة على جوالك للحين</small>`;
        return `<small${n > 7 ? ' class="hot"' : ""}>آخر نسخة على جوالك: ${daysText(n)}</small>`;
    }

    function muscatTime(iso) {
        try {
            return new Intl.DateTimeFormat("ar-OM", { timeZone: "Asia/Muscat", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
        } catch { return String(iso).slice(0, 16).replace("T", " "); }
    }

    async function fetchAllRows(table, order) {
        const rows = [];
        for (let from = 0; from < 200000; from += 1000) {
            const { data, error } = await sb.from(table).select("*").order(order, { ascending: true }).range(from, from + 999);
            if (error) throw error;
            rows.push(...(data || []));
            if (!data || data.length < 1000) break;
        }
        return rows;
    }

    function saveJsonFile(obj, name) {
        const blob = new Blob([JSON.stringify(obj, null, 1)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = name;
        a.rel = "noopener";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 8000);
    }

    const fileStamp = () => new Date(Date.now() + 4 * 36e5).toISOString().slice(0, 16).replace("T", "-").replace(":", "");

    function countsLine(c) {
        if (!c) return "";
        const parts = [];
        if (c.products !== undefined) parts.push(`${c.products} منتج`);
        if (c.categories !== undefined) parts.push(`${c.categories} قسم`);
        if (c.orders !== undefined) parts.push(`${c.orders} طلب`);
        if (c.customers !== undefined) parts.push(`${c.customers} عميل`);
        return parts.join(" · ");
    }

    async function loadServerBackups() {
        const { data, error } = await sb.rpc("backup_list");
        if (error) return null;           // غير مفعّلة في قاعدة البيانات بعد
        return Array.isArray(data) ? data : [];
    }

    async function openBackups() {
        const head = `<div class="adm-sheet-head"><h2>🛡️ النسخ الاحتياطي</h2><button class="adm-icon" type="button" data-a="close-sheet" aria-label="إغلاق">×</button></div>`;
        const last = storage.get(BACKUP_KEY);
        const lastLine = last && last.at
            ? `آخر نسخة كاملة نزّلتها: <b>${esc(daysText(bkDays(last.at)))}</b>${last.counts ? ` (${esc(countsLine(last.counts))})` : ""}`
            : "ما نزّلت نسخة كاملة للحين.";
        const render = (server) => openSheet(`${head}
            <div class="af-stack">
                <div class="bk-box">
                    <p><b>✅ المنتجات والأقسام والإعدادات</b> تنحفظ تلقائياً مع كل تغيير، وكل نسخة سابقة محفوظة.</p>
                    <p><b>📦 النسخة الكاملة</b> فيها كل شي مع الطلبات والعملاء. نزّلها على جوالك واحفظها في «الملفات»، ويفضّل مرة كل أسبوع.</p>
                </div>
                <button class="ab ab-primary ab-block" type="button" data-a="backup-download" id="bkDownload">⬇️ نزّل نسخة كاملة الحين</button>
                <p class="adm-muted" id="bkLast">${lastLine}</p>
                <label class="ab ab-soft ab-block">🔍 افحص ملف نسخة (بدون استرجاع)<input type="file" accept=".json,application/json" data-bk-verify hidden></label>
                ${server === null ? "" : `
                <h3 class="bk-title">نسخ يومية تلقائية (3 الفجر)</h3>
                <button class="ab ab-soft ab-sm" type="button" data-a="backup-now">خذ نسخة الحين</button>
                ${server.length ? `<ul class="bk-list">${server.map((b) => `<li>
                    <span class="bk-info"><b>${esc(muscatTime(b.taken_at))}</b><small>${esc(BACKUP_KINDS[b.kind] || b.kind)}${b.counts ? ` · ${esc(countsLine(b.counts))}` : ""}</small></span>
                    <span class="bk-act"><button class="ab-mini" type="button" data-bk-get="${b.id}">تنزيل</button><button class="ab-mini" type="button" data-bk-restore="${b.id}">استرجاع</button></span>
                </li>`).join("")}</ul>` : `<p class="adm-muted">ما فيه نسخ للحين.</p>`}`}
            </div>`);
        render(A.backups === undefined ? null : A.backups);
        A.backups = await loadServerBackups();
        if ($("#bkDownload")) render(A.backups);
    }

    async function downloadFullBackup(btn) {
        if (btn) { btn.disabled = true; btn.textContent = "جاري تجهيز النسخة…"; }
        try {
            const tables = {};
            for (const [t, order] of BACKUP_TABLES) tables[t] = await fetchAllRows(t, order);
            const skipped = [];
            for (const [t, order] of BACKUP_EXTRA) { try { tables[t] = await fetchAllRows(t, order); } catch { skipped.push(t); } }
            try { const ex = await finCall({ action: "get", doc: "expenses" }); tables.expenses = (ex.data && ex.data.items) || []; } catch { /* المصاريف اختيارية في النسخة */ }
            const counts = Object.fromEntries(Object.entries(tables).map(([k, v]) => [k, v.length]));
            const sha256 = await sha256Hex(JSON.stringify(tables));
            const payload = { app: "athr", version: 2, source: "admin-download", taken_at: new Date().toISOString(), counts, sha256, skipped, tables };
            const pass = window.prompt("اختياري: اكتب كلمة سر لتشفير النسخة (اتركها فاضية لنسخة بدون تشفير). احفظ الكلمة — بدونها ما تنفتح النسخة.");
            if (pass && pass.length < 6) { toast("كلمة السر قصيرة (6 أحرف على الأقل)"); throw new Error("short"); }
            if (pass) saveJsonFile(await bkEncrypt(payload, pass), `roa-backup-${fileStamp()}.enc.json`);
            else saveJsonFile(payload, `roa-backup-${fileStamp()}.json`);
            storage.set(BACKUP_KEY, { at: new Date().toISOString(), counts });
            toast("نزلت النسخة الكاملة ✓ احفظها في الملفات");
            if ($("#bkLast")) $("#bkLast").innerHTML = `آخر نسخة كاملة نزّلتها: <b>اليوم</b> (${esc(countsLine(counts))})`;
            renderHomeHint();
        } catch (error) {
            if (!(error && error.message === "short")) toast("تعذّر تجهيز النسخة، تأكد من الاتصال وحاول مرة ثانية");
        }
        if (btn) { btn.disabled = false; btn.textContent = "⬇️ نزّل نسخة كاملة الحين"; }
    }

    function renderHomeHint() {
        const tile = $('[data-a="backup-open"] .aot-txt');
        if (tile) tile.innerHTML = `<b>النسخ الاحتياطي</b>${backupHint()}`;
    }

    function restoreSheet(id) {
        const b = (A.backups || []).find((x) => String(x.id) === String(id));
        if (!b) return;
        const head = `<div class="adm-sheet-head"><h2>↩️ استرجاع نسخة</h2><button class="adm-icon" type="button" data-a="close-sheet" aria-label="إغلاق">×</button></div>`;
        openSheet(`${head}
            <div class="af-stack">
                <p class="adm-sentence">ترجّع المتجر مثل ما كان <b>${esc(muscatTime(b.taken_at))}</b>.</p>
                <div class="bk-box warn">
                    <p>• المنتجات والأقسام اللي انضافت بعد هذا الوقت <b>بتنحذف</b>، والمعدّلة ترجع مثل ما كانت.</p>
                    <p>• قبل الاسترجاع ناخذ نسخة من الوضع الحالي، فتقدر تتراجع في أي وقت.</p>
                    ${isDirty() ? "<p>• عندك تعديلات غير منشورة في اللوحة <b>بتضيع</b>.</p>" : ""}
                </div>
                <button class="ab ab-primary ab-block" type="button" data-bk-scope="catalog" data-id="${b.id}">استرجع المنتجات والأقسام والإعدادات</button>
                <button class="ab ab-soft ab-block" type="button" data-bk-scope="all" data-id="${b.id}">استرجع الكل + الطلبات والعملاء المحذوفين</button>
                <p class="adm-muted">الطلبات الجديدة ما تنحذف أبداً، الاسترجاع يرجّع المحذوف منها بس.</p>
            </div>`);
    }

    async function runRestore(id, scope, btn) {
        if (btn) { btn.disabled = true; btn.textContent = "جاري الاسترجاع…"; }
        const { error } = await sb.rpc("backup_restore", { backup_id: Number(id), scope });
        if (error) {
            toast("تعذّر الاسترجاع: " + (error.message || "خطأ"));
            if (btn) { btn.disabled = false; btn.textContent = "حاول مرة ثانية"; }
            return;
        }
        storage.del(DRAFT_KEY);
        toast("تم الاسترجاع ✓ نعيد تحميل اللوحة");
        setTimeout(() => location.reload(), 1200);
    }

    async function backupClick(d) {
        if (d.a === "backup-open") { await openBackups(); return true; }
        if (d.a === "backup-download") { await downloadFullBackup($("#bkDownload")); return true; }
        if (d.a === "backup-now") {
            const { error } = await sb.rpc("backup_now", { label: null });
            toast(error ? "تعذّر أخذ النسخة، حاول بعد دقيقة" : "انحفظت نسخة جديدة ✓");
            await openBackups();
            return true;
        }
        if (d.bkGet) {
            const { data, error } = await sb.rpc("backup_get", { backup_id: Number(d.bkGet) });
            if (error || !data) { toast("تعذّر تنزيل النسخة"); return true; }
            const b = (A.backups || []).find((x) => String(x.id) === String(d.bkGet));
            const when = b ? new Date(new Date(b.taken_at).getTime() + 4 * 36e5).toISOString().slice(0, 16).replace("T", "-").replace(":", "") : fileStamp();
            saveJsonFile(data, `roa-backup-${when}.json`);
            return true;
        }
        if (d.bkRestore) { restoreSheet(d.bkRestore); return true; }
        if (d.bkScope) {
            const sure = window.confirm(d.bkScope === "all" ? "متأكد؟ بنرجّع المتجر لهذي النسخة ونرجّع الطلبات والعملاء المحذوفين." : "متأكد؟ بنرجّع المنتجات والأقسام والإعدادات لهذي النسخة.");
            if (sure) await runRestore(d.id, d.bkScope, $(`[data-bk-scope="${d.bkScope}"]`));
            return true;
        }
        return false;
    }

    // =====================================================
    // v19 — «اعرف عملاءك» + «مساعدك الذكي»
    //  - ملف كامل لكل عميل: طلباته، سلوك الشراء، والفرصة الجاية معه
    //  - مساعد تكلّمه: يقرأ أرقام المتجر (محسوبة هنا من بياناتك) ويقترح وينفّذ بعد موافقتك
    // =====================================================
    const r3 = (n) => Math.round(Number(n || 0) * 1000) / 1000;
    const agoDays = (date) => (date ? Math.floor((Date.now() - new Date(date).getTime()) / 864e5) : null);
    const firstName = (name) => String(name || "").trim().split(/\s+/)[0] || "";
    const orderTime = (o) => new Date(o.ordered_at || o.created_at).getTime();
    const liveOrders = () => (A.orders || []).filter((o) => !o.hidden);
    const CH_NAMES = { direct: "مباشر", google: "جوجل", instagram: "إنستغرام", tiktok: "تيك توك", whatsapp: "واتساب", snapchat: "سناب شات", facebook: "فيسبوك", x: "إكس", offer: "روابط العروض", app: "التطبيق", push: "الإشعارات", other: "أخرى" };
    const chName = (k) => CH_NAMES[k] || k || "مباشر";
    // عدّ بالعربي: 1 طلب، 2 طلبين، 3-10 طلبات، 11+ طلب
    const countAr = (n, one, two, few) => (n === 1 ? `1 ${one}` : n === 2 ? two : n >= 3 && n <= 10 ? `${n} ${few}` : `${n} ${one}`);
    const ordersAr = (n) => countAr(Number(n) || 0, "طلب", "طلبين", "طلبات");
    const piecesAr = (n) => countAr(Number(n) || 0, "قطعة", "قطعتين", "قطع");

    async function loadStatsRows() {
        const since = new Date(Date.now() - 60 * 864e5 + 4 * 36e5).toISOString().slice(0, 10);
        const { data } = await sb.from("stats_daily").select("day,key,n").gte("day", since).limit(5000);
        A.statsRows = data || [];
        A.statsAt = Date.now();
    }

    async function ensureInsights() {
        const jobs = [];
        if (!A.ordersLoaded) jobs.push(loadOrders());
        if (!A.customersLoaded) jobs.push(loadCustomers());
        if (!A.statsRows || Date.now() - (A.statsAt || 0) > 300000) jobs.push(loadStatsRows());
        if (!finState().loaded) jobs.push(loadFinance());
        await Promise.all(jobs.map((p) => p.catch(() => null)));
    }

    function themeOf(name) {
        return String(name || "").replace(/\(.*?\)/g, "").replace(/^\s*(كوب|كاس|كأس|مج|محفظة|حقيبة|طقم)\s+/, "").split(/\s+مع\s+|\s*\+\s*/)[0].trim();
    }
    const typeOf = (name) => (String(name || "").trim().match(/^(كوب|كاس|كأس|مج|محفظة|حقيبة|طقم)/) || [""])[0];

    // ---------- الأرقام ----------
    function storeMetrics() {
        const now = Date.now();
        const ord = liveOrders();
        const inDays = (d) => ord.filter((o) => now - orderTime(o) <= d * 864e5);
        const sales = (list) => list.reduce((s, o) => s + Number(o.total || 0), 0);
        const pieces = (list) => list.reduce((s, o) => s + (o.items || []).reduce((a, i) => a + Number(i.qty || 0), 0), 0);
        const period = (list) => ({ orders: list.length, sales: r3(sales(list)), avg: list.length ? r3(sales(list) / list.length) : 0, pieces: pieces(list) });
        const dayKey = (t) => new Date(t + 4 * 36e5).toISOString().slice(0, 10);
        const today = ord.filter((o) => dayKey(orderTime(o)) === dayKey(now));
        const products = (A.draft ? A.draft.products : []).filter((p) => p.is_visible !== false);
        const byId = new Map((A.draft ? A.draft.products : []).map((p) => [p.id, p]));
        const catName = (id) => ((A.draft ? A.draft.categories : []).find((c) => c.id === id) || {}).name || "بدون قسم";
        const sold = new Map();
        inDays(30).forEach((o) => (o.items || []).forEach((i) => {
            const k = i.id || i.label || i.name;
            const row = sold.get(k) || { id: i.id || null, name: (byId.get(i.id) || {}).name || i.label || i.name, qty: 0, sales: 0 };
            row.qty += Number(i.qty || 0);
            row.sales += Number(i.total || Number(i.price || 0) * Number(i.qty || 0));
            sold.set(k, row);
        }));
        const top = [...sold.values()].sort((a, b) => b.qty - a.qty || b.sales - a.sales).slice(0, 8).map((x) => ({ ...x, sales: r3(x.sales) }));
        const soldIds = new Set([...sold.values()].map((x) => x.id).filter(Boolean));
        const lowLimit = Number(cfg().sales.low_stock) || 3;
        const count = (list, key) => {
            const m = new Map();
            list.forEach((x) => { const k = key(x); if (k) m.set(k, (m.get(k) || 0) + 1); });
            return [...m.entries()].sort((a, b) => b[1] - a[1]);
        };
        const cats = new Map();
        inDays(90).forEach((o) => (o.items || []).forEach((i) => {
            const p = byId.get(i.id);
            const k = p ? catName(p.category_id) : "أخرى";
            cats.set(k, (cats.get(k) || 0) + Number(i.qty || 0));
        }));
        const since30 = dayKey(now - 30 * 864e5);
        const st = (A.statsRows || []).filter((r) => r.day >= since30);
        const fsum = (k) => st.filter((r) => r.key === k).reduce((s, r) => s + Number(r.n || 0), 0);
        const sources = {};
        st.filter((r) => r.key.startsWith("visit:")).forEach((r) => { const k = r.key.slice(6); sources[k] = (sources[k] || 0) + Number(r.n || 0); });
        const cs = A.customers || [];
        const d = (x) => { const v = agoDays(x); return v === null ? Infinity : v; };
        return {
            today: period(today), d7: period(inDays(7)), d30: period(inDays(30)), all: period(ord),
            pending: ord.filter((o) => o.status === "new").length,
            top,
            unsold: products.filter((p) => !soldIds.has(p.id) && p.is_available !== false).map((p) => p.name),
            low: products.filter((p) => ATHR.stockOf(p) !== null && ATHR.stockOf(p) <= lowLimit).map((p) => ({ name: p.name, stock: ATHR.stockOf(p) })),
            cats: [...cats.entries()].sort((a, b) => b[1] - a[1]),
            channels: count(inDays(30), (o) => o.channel || "direct"),
            places: count(inDays(90), (o) => o.wilaya || o.governorate || (o.country && o.country !== "OM" ? o.country : "")),
            gifts: inDays(90).filter((o) => o.gift).length,
            funnel: { visits: fsum("visit"), views: fsum("view"), adds: fsum("add"), checkouts: fsum("checkout"), orders: fsum("order") },
            sources: Object.entries(sources).sort((a, b) => b[1] - a[1]),
            cust: {
                total: cs.length,
                repeat: cs.filter((c) => c.orders_count > 1).length,
                vip: cs.filter(isVip).length,
                away: cs.filter((c) => d(c.last_order_at) > 60).length,
                second: cs.filter((c) => c.orders_count === 1 && d(c.last_order_at) >= 14 && d(c.last_order_at) <= 60).length,
                new30: cs.filter((c) => d(c.first_order_at || c.last_order_at) <= 30).length,
                marketing: cs.filter((c) => c.marketing).length
            },
            topCustomers: cs.slice().sort((a, b) => Number(b.total_spent) - Number(a.total_spent)).slice(0, 5)
                .map((c) => ({ name: firstName(c.name) || "عميل", orders: c.orders_count, spent: r3(c.total_spent), last_days: agoDays(c.last_order_at) }))
        };
    }

    // ---------- «اعرف عملاءك» ----------
    function custOrdersOf(c) {
        return liveOrders().filter((o) => o.phone && ATHR.customerWhatsapp(o.phone, o.country || "OM") === c.phone).sort((a, b) => orderTime(b) - orderTime(a));
    }

    function custBehavior(c, orders) {
        const byId = new Map((A.draft ? A.draft.products : []).map((p) => [p.id, p]));
        const catName = (id) => ((A.draft ? A.draft.categories : []).find((x) => x.id === id) || {}).name || "";
        const prods = new Map();
        const cats = new Map();
        orders.forEach((o) => (o.items || []).forEach((i) => {
            const p = byId.get(i.id);
            const name = (p && p.name) || i.label || i.name;
            const row = prods.get(name) || { name, qty: 0, id: i.id };
            row.qty += Number(i.qty || 0);
            prods.set(name, row);
            const cn = p ? catName(p.category_id) : "";
            if (cn) cats.set(cn, (cats.get(cn) || 0) + Number(i.qty || 0));
        }));
        const most = (list, key) => {
            const m = new Map();
            list.forEach((x) => { const k = key(x); if (k) m.set(k, (m.get(k) || 0) + 1); });
            return [...m.entries()].sort((a, b) => b[1] - a[1])[0];
        };
        const spent = orders.reduce((s, o) => s + Number(o.total || 0), 0);
        return {
            products: [...prods.values()].sort((a, b) => b.qty - a.qty),
            cats: [...cats.entries()].sort((a, b) => b[1] - a[1]),
            gifts: orders.filter((o) => o.gift),
            pay: most(orders, (o) => o.payment_name),
            delivery: most(orders, (o) => o.delivery_name),
            place: most(orders, (o) => o.wilaya || o.governorate),
            channel: most(orders, (o) => o.channel),
            avg: orders.length ? r3(spent / orders.length) : 0
        };
    }

    // الفرصة الجاية مع العميل: اقتراحات مبنية على طلباته فقط
    function custOpportunities(c, orders, beh) {
        const out = [];
        const last = agoDays(c.last_order_at);
        const name = firstName(c.name);
        if (last !== null && last > 60) out.push({ icon: "💤", text: `صار له ${last} يوم ما طلب. هذا وقت عرض «وحشتنا» يرجّعه.`, btn: c.marketing ? "offer" : "" });
        else if (c.orders_count === 1 && last !== null && last >= 14) out.push({ icon: "🔁", text: `طلب مرة وحدة قبل ${last} يوم. الطلب الثاني هو اللي يحوّله لعميل دائم.`, btn: c.marketing ? "offer" : "" });
        if (isVip(c)) out.push({ icon: "💎", text: `${name || "هذا العميل"} من أفضل عملائك. رسالة شكر أو كود خاص يخليه يرجع ويجيب غيره.`, btn: c.marketing ? "offer" : "" });
        // منتجات من نفس اهتمامه ما اشتراها
        const bought = new Set(beh.products.map((p) => p.id).filter(Boolean));
        const themes = [...new Set(beh.products.map((p) => themeOf(p.name)).filter((t) => t && t.length >= 3))];
        const pool = (A.draft ? A.draft.products : []).filter((p) => p.is_visible !== false && p.is_available !== false && !bought.has(p.id));
        const boughtTypes = new Set(beh.products.map((p) => typeOf(p.name)));
        const picks = [];
        themes.forEach((t) => pool.forEach((p) => {
            if (picks.length >= 2 || picks.includes(p)) return;
            if (themeOf(p.name) === t && !boughtTypes.has(typeOf(p.name))) picks.push(p);
        }));
        picks.forEach((p) => out.push({ icon: "🛍️", text: `يحب «${themeOf(p.name)}». اقترح عليه «${p.name}» (${money(p.price)}).`, btn: "suggest", pid: p.id }));
        if (beh.gifts.length) out.push({ icon: "🎁", text: `اشترى ${beh.gifts.length === 1 ? "هدية" : `${beh.gifts.length} هدايا`} من قبل. ذكّره قبل المناسبات: العيد، التخرج، أعياد الميلاد.`, btn: "" });
        if (ATHR.loyaltyOn(cfg())) {
            const need = Number(loyalty().reward_points) || 50;
            const pts = custPoints(c);
            if (pts > 0 && pts < need && need - pts <= need * 0.4) out.push({ icon: "⭐", text: `باقي له ${need - pts} نقطة على المكافأة. طلب صغير يوصّله.`, btn: c.marketing ? "offer" : "" });
        }
        return out.slice(0, 4);
    }

    function custInsightsHTML() {
        if (!A.ordersLoaded) {
            loadOrders().then(() => { if (A.view === "orders" && A.book === "customers") renderCustomers(); }).catch(() => {});
            return "";
        }
        const m = storeMetrics();
        if (!m.cust.total) return "";
        const repeatPct = m.cust.total ? Math.round((m.cust.repeat / m.cust.total) * 100) : 0;
        const cell = (label, value) => value ? `<div><small>${label}</small><b>${esc(String(value))}</b></div>` : "";
        const opp = (kind, n, label) => n ? `<button type="button" class="ci-opp" data-cust-kind="${kind}">${label} <b>${n}</b></button>` : "";
        return `<section class="cust-insight">
            <div class="ci-head"><b>🧠 فهم عملائك</b><small class="adm-muted">من طلباتهم الحقيقية</small></div>
            <div class="ci-grid">
                ${cell("متوسط الطلب", m.all.orders ? money(m.all.avg) : "")}
                ${cell("رجعوا للشراء", `${repeatPct}%`)}
                ${cell("أكثر قسم", m.cats[0] ? m.cats[0][0] : "")}
                ${cell("أكثر منطقة", m.places[0] ? m.places[0][0] : "")}
                ${cell("أكثر مصدر", m.channels[0] ? chName(m.channels[0][0]) : "")}
                ${cell("هدايا آخر 3 شهور", m.gifts || "")}
            </div>
            ${m.cust.away || m.cust.second || m.cust.vip ? `<div class="ci-opps"><span class="adm-muted">فرص الحين:</span>
                ${opp("second", m.cust.second, "🔁 جاهزين للطلب الثاني")}
                ${opp("away", m.cust.away, "💤 غائبون")}
                ${opp("vip", m.cust.vip, "💎 مميزون")}
            </div>` : ""}
        </section>`;
    }

    async function openCustomer(phone) {
        const c = (A.customers || []).find((x) => x.phone === phone);
        if (!c) return;
        if (!A.ordersLoaded) { try { await loadOrders(); } catch { /* نعرض الموجود */ } }
        const orders = custOrdersOf(c);
        const beh = custBehavior(c, orders);
        const opps = custOpportunities(c, orders, beh);
        const lyOn = ATHR.loyaltyOn(cfg());
        const flag = (ATHR_COUNTRIES.find((x) => x.code === c.country) || ATHR_COUNTRIES[0]).flag;
        const stat = (label, value) => `<div><small>${label}</small><b>${value}</b></div>`;
        const line = (label, value) => value ? `<li><span>${label}</span><b>${esc(String(value))}</b></li>` : "";
        A.prof = { phone };
        openSheet(`
            <div class="adm-sheet-head"><h2>${c.name ? esc(c.name) : `<span dir="ltr">+${esc(c.phone)}</span>`} <span aria-hidden="true">${flag}</span></h2><button class="adm-icon" type="button" data-a="close-sheet" aria-label="إغلاق">×</button></div>
            <div class="prof">
                <div class="prof-top">
                    <span dir="ltr" class="cust-phone">+${esc(c.phone)}</span>
                    <span class="cust-tags">${custTags(c).map(([k, l]) => `<span class="ctag ${k}">${l}</span>`).join("")}${c.marketing ? "" : `<span class="ctag off">لا يستقبل العروض</span>`}</span>
                </div>
                <div class="ob-stats prof-stats">
                    ${stat("الطلبات", c.orders_count)}
                    ${stat("المشتريات", money(c.total_spent))}
                    ${stat("متوسط الطلب", money(beh.avg || (c.orders_count ? c.total_spent / c.orders_count : 0)))}
                    ${stat("آخر طلب", esc(sinceText(c.last_order_at) || "—"))}
                    ${lyOn ? stat("النقاط", ATHR.pointsText(custPoints(c))) : ""}
                </div>
                ${opps.length ? `<section class="prof-sec prof-opps"><h3>💡 الفرصة الجاية</h3><ul>${opps.map((o) => `<li><span class="po-ico" aria-hidden="true">${o.icon}</span><span class="po-txt">${esc(o.text)}</span>${o.btn === "offer" ? `<button type="button" class="ab-mini gift" data-cust-offer="${esc(c.phone)}">🎁 عرض</button>` : o.btn === "suggest" ? `<button type="button" class="ab-mini wa" data-prof-suggest="${esc(o.pid)}">📩 اقترح</button>` : ""}</li>`).join("")}</ul></section>` : ""}
                <section class="prof-sec"><h3>🔔 الموافقة التسويقية</h3><ul class="prof-lines">
                    ${line("الحالة", consentText(c))}
                    ${line("المصدر", consentSource(c))}
                    ${line("البريد الإلكتروني", "غير متوفر (المتجر لا يجمع البريد)")}
                </ul>${c.unsub_token ? `<button type="button" class="ab-mini" data-a="mk-copy-unsub" data-mk-phone="${esc(c.phone)}">نسخ رابط إلغاء الاشتراك</button>` : ""}</section>
                <section class="prof-sec"><h3>🛒 سلوك الشراء</h3><ul class="prof-lines">
                    ${line("أكثر قسم", beh.cats[0] ? beh.cats[0][0] : "")}
                    ${line("اشترى", beh.products.slice(0, 4).map((p) => `${p.name}${p.qty > 1 ? ` ×${p.qty}` : ""}`).join("، "))}
                    ${line("هدايا", beh.gifts.length ? `${beh.gifts.length} من ${orders.length}` : "")}
                    ${line("يدفع بـ", beh.pay ? beh.pay[0] : "")}
                    ${line("التوصيل", beh.delivery ? beh.delivery[0] : "")}
                    ${line("المنطقة", beh.place ? beh.place[0] : "")}
                    ${line("وصلنا من", beh.channel ? chName(beh.channel[0]) : "")}
                    ${line("أول طلب", c.first_order_at ? sinceText(c.first_order_at) : "")}
                </ul></section>
                <section class="prof-sec"><h3>📦 طلباته (${orders.length})</h3>
                    ${orders.length ? `<ul class="prof-orders">${orders.slice(0, 12).map((o) => `<li>
                        <span><b dir="ltr">${esc(o.order_no || "")}</b><small>${esc(sinceText(o.ordered_at || o.created_at))}${o.gift ? " · 🎁 هدية" : ""}</small></span>
                        <span class="po-items">${esc((o.items || []).map((i) => `${i.label || i.name}${Number(i.qty) > 1 ? ` ×${i.qty}` : ""}`).join("، "))}</span>
                        <span class="po-total"><b>${money(o.total)}</b><small class="ost ${esc(o.status)}">${o.status === "delivered" ? "تم التسليم" : o.status === "preparing" ? "جاري التجهيز" : "جديد"}</small></span>
                    </li>`).join("")}</ul>` : `<p class="adm-muted">ما لقينا طلباته في آخر 1000 طلب.</p>`}
                </section>
                <section class="prof-sec"><h3>📝 ملاحظة عنه</h3>
                    <textarea class="ai" id="profNote" rows="2" maxlength="500" placeholder="مثال: يحب أكواب الهلال، عيد ميلاده في مارس">${esc(c.note || "")}</textarea>
                    <button class="ab ab-ghost ab-sm" type="button" data-a="prof-note">حفظ الملاحظة</button>
                </section>
                <div class="prof-btns">
                    ${c.marketing ? `<button type="button" class="ab ab-primary" data-cust-offer="${esc(c.phone)}">🎁 أرسل له عرض</button>` : ""}
                    <button type="button" class="ab ab-ghost" data-cust-wa="${esc(c.phone)}">واتساب</button>
                </div>
            </div>`);
    }

    async function saveCustNote() {
        const c = A.prof && (A.customers || []).find((x) => x.phone === A.prof.phone);
        if (!c) return;
        const note = String(($("#profNote") || {}).value || "").trim().slice(0, 500) || null;
        const { error } = await sb.from("customers").update({ note }).eq("phone", c.phone);
        if (error) { toast("تعذر حفظ الملاحظة"); return; }
        c.note = note;
        toast("حُفظت الملاحظة ✓");
    }

    function suggestToCustomer(pid) {
        const c = A.prof && (A.customers || []).find((x) => x.phone === A.prof.phone);
        const p = publishedProduct(pid);
        if (!c || !p) { toast("المنتج غير منشور للحين"); return; }
        const link = siteLink(ATHR.url.product(p));
        const text = `هلا ${firstName(c.name) || ""} 👋\nلأنك تحب «${themeOf(p.name)}» حبينا نعرّفك على *${p.name}* ✨\nبسعر *${money(p.price)}*\n${link}`;
        window.open(ATHR.waLink(custWa(c), text), "_blank", "noopener");
    }

    // ---------- «مساعدك الذكي» ----------
    const ASST_CHIPS = [
        ["sales", "📊 ملخص المبيعات"],
        ["top", "🏆 الأكثر مبيعاً"],
        ["customers", "👥 عملائي"],
        ["unsold", "😴 منتجات ما تنباع"],
        ["sources", "📍 من وين الطلبات"],
        ["stock", "📦 المخزون"],
        ["profit", "💰 الأرباح"]
    ];

    function asstState() {
        if (!A.asst) A.asst = { msgs: [], busy: false };
        return A.asst;
    }

    function aiReady() {
        const st = (A.ai && A.ai.status) || {};
        return Boolean(st.gemini || st.openai);
    }

    function asstLocal(kind) {
        const m = storeMetrics();
        const L = [];
        const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : "—");
        if (kind === "sales") {
            if (!m.all.orders) return "ما فيه طلبات مسجلة في المتجر للحين. أول ما توصل طلبات أعطيك ملخصها هنا.";
            L.push(`<b>اليوم:</b> ${m.today.orders ? ordersAr(m.today.orders) : "ما فيه طلبات"}${m.today.orders ? ` · ${money(m.today.sales)}` : ""}`);
            L.push(`<b>آخر 7 أيام:</b> ${ordersAr(m.d7.orders)} · ${money(m.d7.sales)}`);
            L.push(`<b>آخر 30 يوم:</b> ${ordersAr(m.d30.orders)} · ${money(m.d30.sales)} · متوسط الطلب ${money(m.d30.avg)}`);
            if (m.pending) L.push(`⏳ عندك <b>${ordersAr(m.pending)}</b> ${m.pending === 1 ? "جديد ما تسلّم" : "جديدة ما تسلّمت"} للحين.`);
            if (m.funnel.visits) L.push(`👀 الزيارات آخر 30 يوم ${m.funnel.visits}، أضافوا للسلة ${m.funnel.adds}، طلبوا ${m.funnel.orders} (نسبة الشراء ${pct(m.funnel.orders, m.funnel.visits)}).`);
            return L.join("<br>");
        }
        if (kind === "top") {
            if (!m.top.length) return "ما انباع شي في آخر 30 يوم.";
            return `<b>الأكثر مبيعاً آخر 30 يوم:</b><ol>${m.top.slice(0, 6).map((x) => `<li>${esc(x.name)} — ${piecesAr(x.qty)} · ${money(x.sales)}</li>`).join("")}</ol>`;
        }
        if (kind === "customers") {
            const c = m.cust;
            if (!c.total) return "ما فيه عملاء مسجلين للحين. كل من يطلب ينحفظ تلقائياً.";
            L.push(`<b>عملاؤك:</b> ${c.total} · رجعوا للشراء ${c.repeat} (${pct(c.repeat, c.total)}) · مميزون ${c.vip}`);
            L.push(`<b>جدد آخر 30 يوم:</b> ${c.new30} · يقبلون العروض ${c.marketing}`);
            if (c.second) L.push(`🔁 <b>${c.second}</b> طلبوا مرة وحدة قبل 2 إلى 8 أسابيع. هذولا أسهل ناس للطلب الثاني.`);
            if (c.away) L.push(`💤 <b>${c.away}</b> ما طلبوا من أكثر من شهرين.`);
            if (m.topCustomers.length) L.push(`<b>أفضل العملاء:</b> ${m.topCustomers.slice(0, 3).map((x) => `${esc(x.name)} (${money(x.spent)})`).join("، ")}`);
            return L.join("<br>") + `<div class="asst-acts"><button class="ab-mini" type="button" data-a="asst-customers">افتح العملاء</button></div>`;
        }
        if (kind === "unsold") {
            if (!m.unsold.length) return "كل المنتجات انباع منها شي آخر 30 يوم 👏";
            return `<b>${m.unsold.length}</b> منتج ما انباع منه شي آخر 30 يوم، مثل: ${m.unsold.slice(0, 6).map(esc).join("، ")}.<br>💡 جرّب تعرضها في ريل، أو حطها في طقم مع منتج يبيع، أو اعمل لها عرض مؤقت.`;
        }
        if (kind === "sources") {
            if (!m.channels.length && !m.sources.length) return "ما فيه بيانات كافية عن مصادر الزوار والطلبات للحين.";
            if (m.channels.length) L.push(`<b>الطلبات جت من (30 يوم):</b> ${m.channels.slice(0, 5).map(([k, n]) => `${chName(k)} ${n}`).join("، ")}`);
            if (m.sources.length) L.push(`<b>الزيارات من:</b> ${m.sources.slice(0, 5).map(([k, n]) => `${chName(k)} ${n}`).join("، ")}`);
            if (m.places.length) L.push(`<b>أكثر المناطق (3 شهور):</b> ${m.places.slice(0, 4).map(([k, n]) => `${esc(k)} ${n}`).join("، ")}`);
            return L.join("<br>");
        }
        if (kind === "profit") {
            const f = finState();
            const cur = monthSummary(thisMonth());
            const prev = monthSummary(addMonths(thisMonth(), -1));
            const open = `<div class="asst-acts"><button class="ab-mini" type="button" data-a="fin-open">💰 افتح المبيعات والمصاريف</button></div>`;
            if (!f.loaded) return `ما قدرت أقرأ المصاريف الحين. مبيعات ${monthName(cur.m, false)} للحين: <b>${money(cur.sales)}</b>.${open}`;
            L.push(`<b>${monthName(cur.m, false)} للحين:</b> مبيعات ${money(cur.sales)} − مصاريف ${money(cur.expenses)} = <b>${cur.profit < 0 ? "خسارة" : "ربح"} ${money(Math.abs(cur.profit))}</b>${cur.margin !== null ? ` (هامش ${cur.margin}%)` : ""}`);
            if (prev.sales || prev.expenses) L.push(`<b>${monthName(prev.m, false)}:</b> مبيعات ${money(prev.sales)} · مصاريف ${money(prev.expenses)} · ${prev.profit < 0 ? "خسارة" : "ربح"} ${money(Math.abs(prev.profit))}`);
            if (cur.byCat[0]) L.push(`أكبر مصروف هالشهر: ${finCat(cur.byCat[0][0])[1]} ${finCat(cur.byCat[0][0])[2]} (${money(cur.byCat[0][1])})`);
            if (!cur.exps.length) L.push(`⚠️ ما سجلت مصاريف هالشهر، فالربح هنا هو نفس المبيعات. سجّل مصاريفك عشان يطلع الرقم الصحيح.`);
            return L.join("<br>") + open;
        }
        if (kind === "stock") {
            if (!m.low.length) return "ما فيه منتجات قربت تخلص. (المتابعة تشتغل للمنتجات اللي حاط لها كمية في المخزون.)";
            return `<b>قربت تخلص:</b><ul>${m.low.map((x) => `<li>${esc(x.name)} — باقي ${x.stock}</li>`).join("")}</ul>`;
        }
        return "";
    }

    function asstContext() {
        const m = storeMetrics();
        const c = cfg();
        const catName = (id) => ((A.draft ? A.draft.categories : []).find((x) => x.id === id) || {}).name || "";
        const soldQty = new Map(m.top.map((x) => [x.id, x.qty]));
        return {
            date: new Date(Date.now() + 4 * 36e5).toISOString().slice(0, 10),
            currency: "OMR",
            store: {
                free_delivery_from: c.order.free_enabled ? Number(c.order.free_min) || 0 : 0,
                free_delivery_office_only: ATHR.freeOfficeOnly(c),
                home_delivery_after_free: ATHR.freeHomePrice(c),
                delivery: (c.order.delivery || []).filter((d) => d.enabled !== false).map((d) => ({ name: d.name, price: Number(d.price) || 0 })),
                payments: (c.order.payments || []).filter((p) => p.enabled !== false).map((p) => p.name)
            },
            numbers: { today: m.today, last7: m.d7, last30: m.d30, all_time: m.all, pending_orders: m.pending, funnel_30d: m.funnel, gifts_90d: m.gifts },
            best_sellers_30d: m.top.map((x) => ({ name: x.name, qty: x.qty, sales: x.sales })),
            unsold_30d: m.unsold.slice(0, 25),
            low_stock: m.low,
            categories_sold_90d: m.cats.slice(0, 8),
            order_channels_30d: m.channels.map(([k, n]) => [chName(k), n]),
            visit_sources_30d: m.sources.map(([k, n]) => [chName(k), n]),
            top_places_90d: m.places.slice(0, 6),
            customers: m.cust,
            top_customers: m.topCustomers,
            finance: finState().loaded ? [thisMonth(), addMonths(thisMonth(), -1), addMonths(thisMonth(), -2)].map((mm) => {
                const x = monthSummary(mm);
                return { month: mm, sales: x.sales, expenses: x.expenses, profit: x.profit, margin_pct: x.margin, orders: x.orders, expenses_by_type: x.byCat.map(([k, v]) => [finCat(k)[2], v]) };
            }) : "expenses_not_loaded",
            coupons: ((A.promo && A.promo.coupons) || []).slice(0, 15).map((k) => ({ code: k.code, kind: k.kind, value: Number(k.value), enabled: k.enabled, ends_at: k.ends_at })),
            products: (A.draft ? A.draft.products : []).slice(0, 120).map((p) => ({
                id: p.id, name: p.name, category: catName(p.category_id), price: Number(p.price), old_price: p.old_price ? Number(p.old_price) : null,
                visible: p.is_visible !== false, available: p.is_available !== false, stock: ATHR.stockOf(p), sold_30d: soldQty.get(p.id) || 0
            }))
        };
    }

    // نتحقق من كل إجراء يقترحه الذكاء الاصطناعي قبل ما نعرضه
    function asstCheck(a) {
        if (!a || typeof a !== "object") return null;
        if (a.type === "create_coupon") {
            const code = ATHR.couponCode(ATHR.digits(String(a.code || ""))).replace(/[^A-Z0-9_-]/g, "");
            const kind = ["pct", "fixed", "ship"].includes(a.kind) ? a.kind : "pct";
            const value = kind === "ship" ? 0 : Number(a.value);
            if (!ATHR.couponValid(code)) return null;
            if (kind === "pct" && !(value >= 1 && value <= 90)) return null;
            if (kind === "fixed" && !(value > 0 && value <= 100)) return null;
            const days = Number(a.days) > 0 ? Math.min(90, Math.round(Number(a.days))) : 0;
            const maxUses = Number.isInteger(Number(a.max_uses)) && Number(a.max_uses) > 0 ? Number(a.max_uses) : null;
            const min = Number(a.min_total) > 0 ? r3(a.min_total) : 0;
            const what = kind === "ship" ? "توصيل مجاني" : kind === "fixed" ? `خصم ${money(value)}` : `خصم ${value}%`;
            return { type: "create_coupon", code, kind, value: r3(value), min, days, maxUses, owner: String(a.owner || "").slice(0, 80),
                label: `🎟️ إنشاء كود <b dir="ltr">${esc(code)}</b>: ${what}${min ? ` للطلبات من ${money(min)}` : ""}${days ? ` لمدة ${days} يوم` : ""}${maxUses ? ` (${maxUses} مرة)` : ""}` };
        }
        if (a.type === "update_product") {
            const p = (A.draft ? A.draft.products : []).find((x) => x.id === a.id);
            if (!p) return null;
            const ch = {};
            const parts = [];
            if (a.price !== undefined && Number(a.price) > 0 && Number(a.price) <= 500) { ch.price = r3(a.price); parts.push(`السعر ${money(ch.price)}`); }
            if (a.old_price === null) { ch.old_price = null; parts.push("بدون سعر مشطوب"); }
            else if (a.old_price !== undefined && Number(a.old_price) > Number(ch.price ?? p.price)) { ch.old_price = r3(a.old_price); parts.push(`السعر المشطوب ${money(ch.old_price)}`); }
            if (typeof a.is_visible === "boolean") { ch.is_visible = a.is_visible; parts.push(a.is_visible ? "إظهار" : "إخفاء"); }
            if (typeof a.is_available === "boolean") { ch.is_available = a.is_available; parts.push(a.is_available ? "متوفر" : "نفذ"); }
            if (a.stock === null) { ch.stock = null; parts.push("بدون متابعة مخزون"); }
            else if (Number.isInteger(Number(a.stock)) && Number(a.stock) >= 0 && a.stock !== undefined) { ch.stock = Number(a.stock); parts.push(`المخزون ${ch.stock}`); }
            if (!parts.length) return null;
            return { type: "update_product", id: p.id, ch, label: `✏️ «${esc(p.name)}»: ${esc(parts.join("، "))}` };
        }
        if (a.type === "open_customers") {
            const filter = ["away", "new", "vip", "repeat", "second", "marketing"].includes(a.filter) ? a.filter : "all";
            const names = { away: "الغائبين", new: "الجدد", vip: "المميزين", repeat: "اللي رجعوا", second: "الجاهزين للطلب الثاني", marketing: "اللي يقبلون العروض", all: "كل العملاء" };
            return { type: "open_customers", filter, label: `👥 فتح قائمة ${names[filter]}` };
        }
        return null;
    }

    function asstMsgHTML(msg, idx) {
        if (msg.role === "user") return `<div class="am am-user">${esc(msg.text)}</div>`;
        const acts = (msg.actions || []).map((a, j) => `<div class="am-act${a.done ? " done" : ""}">
            <span>${a.label}</span>
            ${a.done ? `<small>${a.done === "no" ? "انلغى" : "تم ✓"}</small>` : `<span class="am-act-btns"><button class="ab-mini ok" type="button" data-asst-act="${idx}:${j}">✅ نفّذ</button><button class="ab-mini" type="button" data-asst-no="${idx}:${j}">لا</button></span>`}
        </div>`).join("");
        return `<div class="am am-bot${msg.err ? " err" : ""}">${msg.html || esc(msg.text).replace(/\n/g, "<br>")}${acts ? `<div class="am-acts">${acts}</div>` : ""}</div>`;
    }

    function renderAsstLog() {
        const log = $("#asstLog");
        if (!log) return;
        const st = asstState();
        log.innerHTML = st.msgs.map(asstMsgHTML).join("") + (st.busy ? `<div class="am am-bot am-typing"><span></span><span></span><span></span></div>` : "");
        log.scrollTop = log.scrollHeight;
    }

    async function openAssistant() {
        const st = asstState();
        if (!A.ai) loadAiStatus();
        if (!st.msgs.length) {
            st.msgs.push({ role: "bot", html: `هلا 👋 أنا مساعد متجرك.<br>اسألني عن <b>مبيعاتك وعملائك ومنتجاتك</b>، أو اطلب مني أسوي <b>كود خصم</b> أو أغيّر <b>سعر منتج</b>، وأنا أجهّزه وإنت توافق.<br>جرّب الأزرار تحت 👇`, text: "مرحبا" });
        }
        openSheet(`
            <div class="adm-sheet-head"><h2>✨ مساعدك الذكي</h2><button class="adm-icon" type="button" data-a="close-sheet" aria-label="إغلاق">×</button></div>
            <div class="asst-log" id="asstLog" aria-live="polite"></div>
            <div class="asst-chips">${ASST_CHIPS.map(([k, l]) => `<button type="button" class="chip-q" data-asst-q="${k}">${l}</button>`).join("")}</div>
            <p class="asst-hint" id="asstHint"${aiReady() || !A.ai || (A.ai && A.ai.loading) ? " hidden" : ""}>للأسئلة الحرة فعّل الذكاء الاصطناعي (فيه استخدام مجاني) <button class="link-mini" type="button" data-a="asst-key">من هنا</button></p>
            <form class="asst-form" id="asstForm" autocomplete="off">
                <input class="ai" id="asstInput" maxlength="600" placeholder="اسأل أي شي… مثال: سوّ كود خصم 10% لأسبوع">
                <button class="ab ab-primary" type="submit" aria-label="إرسال">إرسال</button>
            </form>`);
        const panel = $("#admSheet .adm-sheet-panel");
        if (panel) panel.classList.add("asst-panel");
        $("#asstForm").addEventListener("submit", (e) => {
            e.preventDefault();
            const input = $("#asstInput");
            const q = String(input.value || "").trim();
            if (!q || asstState().busy) return;
            input.value = "";
            asstAsk(q);
        });
        renderAsstLog();
        ensureInsights().catch(() => {});
        if (!A.promo) loadPromo().catch(() => {});
    }

    async function asstQuick(kind) {
        const st = asstState();
        const label = (ASST_CHIPS.find(([k]) => k === kind) || [])[1] || "";
        st.msgs.push({ role: "user", text: label.replace(/^\S+\s/, "") });
        st.busy = true;
        renderAsstLog();
        await ensureInsights();
        st.busy = false;
        const html = asstLocal(kind);
        st.msgs.push({ role: "bot", html, text: html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() });
        renderAsstLog();
    }

    async function asstAsk(q) {
        const st = asstState();
        st.msgs.push({ role: "user", text: q });
        st.busy = true;
        renderAsstLog();
        await ensureInsights();
        if (!aiReady()) await loadAiStatus();
        if (!aiReady()) {
            st.busy = false;
            st.msgs.push({ role: "bot", err: true, html: `للأسئلة الحرة لازم تفعّل الذكاء الاصطناعي أول (Gemini فيه استخدام مجاني). <div class="asst-acts"><button class="ab-mini" type="button" data-a="asst-key">فعّله الحين</button></div>الأزرار تحت تشتغل بدونه 👇` });
            renderAsstLog();
            return;
        }
        try {
            const history = st.msgs.slice(-11, -1).map((x) => ({ role: x.role === "user" ? "user" : "assistant", text: String(x.text || "").slice(0, 800) }));
            const out = await aiCall({ task: "assistant", question: q, history, context: asstContext() });
            const actions = (Array.isArray(out.actions) ? out.actions : []).map(asstCheck).filter(Boolean).slice(0, 3);
            st.msgs.push({ role: "bot", text: String(out.reply || "").slice(0, 2500), actions });
        } catch (error) {
            const msg = error && error.code === "bad_request" ? "المساعد يحتاج تحديث بسيط في الخادم. جرّب الأزرار تحت حالياً." : aiError(error);
            st.msgs.push({ role: "bot", err: true, text: msg });
        }
        st.busy = false;
        renderAsstLog();
    }

    async function asstRun(ref, yes) {
        const [i, j] = String(ref).split(":").map(Number);
        const msg = asstState().msgs[i];
        const a = msg && msg.actions && msg.actions[j];
        if (!a || a.done) return;
        if (!yes) { a.done = "no"; renderAsstLog(); return; }
        if (a.type === "create_coupon") {
            const row = {
                code: a.code, owner: a.owner || null, kind: a.kind, value: a.value, min_total: a.min,
                ends_at: a.days ? new Date(Date.now() + a.days * 864e5).toISOString() : null, max_uses: a.maxUses, enabled: true
            };
            const { error } = await sb.from("coupons").insert(row);
            if (error) { toast(error.code === "23505" ? "هذا الكود موجود من قبل" : "تعذر إنشاء الكود"); return; }
            a.done = "yes";
            asstState().msgs.push({ role: "bot", html: `أنشأت الكود <b dir="ltr">${esc(a.code)}</b> ✓ يشتغل الحين في صفحة الطلب. تلقاه في «العروض والخصومات».`, text: `أنشأت الكود ${a.code}` });
            loadPromo().catch(() => {});
        } else if (a.type === "update_product") {
            const p = A.draft.products.find((x) => x.id === a.id);
            if (!p) return;
            Object.assign(p, a.ch);
            saveDraft();
            a.done = "yes";
            asstState().msgs.push({ role: "bot", html: `جهّزت التعديل ✓ يظهر للزبائن بعد النشر.<div class="asst-acts"><button class="ab-mini ok" type="button" data-a="publish">نشر التغييرات الحين</button></div>`, text: "جهزت تعديل المنتج" });
        } else if (a.type === "open_customers") {
            a.done = "yes";
            A.custFilter.kind = a.filter;
            A.custFilter.q = "";
            closeSheet();
            A.book = "customers";
            location.hash = "#orders";
            open("orders");
            return;
        }
        renderAsstLog();
    }

    async function insightsClick(d) {
        if (d.a === "asst-open") { await openAssistant(); return true; }
        if (d.a === "asst-customers") { closeSheet(); A.book = "customers"; location.hash = "#orders"; open("orders"); return true; }
        if (d.a === "asst-key") { closeSheet(); A.tab = "texts"; if (A.view !== "admin") { location.hash = "#admin"; open("admin"); } else renderPanel(); return true; }
        if (d.a === "prof-note") { await saveCustNote(); return true; }
        if (d.asstQ) { if (!asstState().busy) await asstQuick(d.asstQ); return true; }
        if (d.asstAct) { await asstRun(d.asstAct, true); return true; }
        if (d.asstNo) { await asstRun(d.asstNo, false); return true; }
        if (d.custOpen) { await openCustomer(d.custOpen); return true; }
        if (d.profSuggest) { suggestToCustomer(d.profSuggest); return true; }
        return false;
    }

    // =====================================================
    // v20 — «مبيعات ومصاريف مشروعي»
    //  - المبيعات تنحسب تلقائياً من الطلبات (غير المخفية)
    //  - المصاريف يسجلها المدير، وتنحفظ في مخزن خاص عبر دالة admin-data (ما يشوفها الزوار)
    //  - ملخص شهري تلقائي: المبيعات، المصاريف، الربح، الهامش، الطلبات + رسم آخر 6 شهور + تنزيل Excel
    // =====================================================
    const FIN_CATS = [
        ["stock", "📦", "بضاعة وطباعة"],
        ["pack", "🎀", "تغليف"],
        ["ship", "🚚", "توصيل"],
        ["ads", "📣", "إعلانات"],
        ["subs", "💻", "اشتراكات ورسوم"],
        ["other", "🧾", "أخرى"]
    ];
    const finCat = (k) => FIN_CATS.find((c) => c[0] === k) || FIN_CATS[FIN_CATS.length - 1];
    const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
    const muscatDay = (t = Date.now()) => new Date(Number(t) + 4 * 36e5).toISOString().slice(0, 10);
    const thisMonth = () => muscatDay().slice(0, 7);
    const monthName = (m, year = true) => `${AR_MONTHS[Number(m.slice(5, 7)) - 1]}${year ? ` ${m.slice(0, 4)}` : ""}`;
    function addMonths(m, n) {
        const d = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 + n, 1));
        return d.toISOString().slice(0, 7);
    }
    const orderMonth = (o) => muscatDay(new Date(o.ordered_at || o.created_at).getTime());

    function finState() {
        if (!A.fin) A.fin = { loaded: false, loading: false, err: "", rev: 0, items: [], month: thisMonth(), edit: null };
        return A.fin;
    }

    async function finCall(body) {
        const { data } = await sb.auth.getSession();
        const token = data && data.session && data.session.access_token;
        const res = await fetch(`${window.ATHR_SUPABASE_URL}/functions/v1/admin-data`, {
            method: "POST",
            headers: { "Content-Type": "application/json", apikey: window.ATHR_SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${token || ""}` },
            body: JSON.stringify(body)
        });
        let out = {};
        try { out = await res.json(); } catch { /* رد غير متوقع */ }
        if (!res.ok || out.error) {
            const error = new Error(out.error || `http_${res.status}`);
            error.code = out.error || `http_${res.status}`;
            error.body = out;
            throw error;
        }
        return out;
    }

    async function loadFinance() {
        const f = finState();
        if (f.loading) return f.loading;
        f.loading = (async () => {
            try {
                const out = await finCall({ action: "get", doc: "expenses" });
                f.items = (out.data && Array.isArray(out.data.items)) ? out.data.items : [];
                f.rev = Number(out.rev) || 0;
                f.loaded = true;
                f.err = "";
            } catch (error) {
                f.err = error.code || "net";
            }
            f.loading = false;
        })();
        return f.loading;
    }

    // تعديل المصاريف: نحفظ برقم النسخة، ولو انحفظ شي من جهاز ثاني نعيد التعديل فوق آخر نسخة
    async function finMutate(change) {
        const f = finState();
        const run = () => change(f.items.map((x) => ({ ...x })));
        let out;
        try {
            out = await finCall({ action: "put", doc: "expenses", rev: f.rev, data: { items: run() } });
        } catch (error) {
            if (error.code !== "conflict") throw error;
            f.items = (error.body.data && error.body.data.items) || [];
            f.rev = Number(error.body.rev) || 0;
            out = await finCall({ action: "put", doc: "expenses", rev: f.rev, data: { items: run() } });
        }
        f.items = out.data.items || [];
        f.rev = Number(out.rev) || 0;
    }

    // مصاريف شهر معيّن (مع المصاريف الشهرية المتكررة)
    function expensesIn(m) {
        const f = finState();
        const now = thisMonth();
        return f.items.filter((x) => {
            const start = x.d.slice(0, 7);
            if (!x.m) return start === m;
            return start <= m && m <= now && (!x.u || m <= x.u);
        }).map((x) => ({ ...x, shown: x.m ? `${m}-${x.d.slice(8, 10)}` : x.d }))
            .sort((a, b) => (b.shown > a.shown ? 1 : b.shown < a.shown ? -1 : 0));
    }

    function monthSummary(m) {
        const ord = liveOrders().filter((o) => orderMonth(o).slice(0, 7) === m);
        const sales = r3(ord.reduce((s, o) => s + Number(o.total || 0), 0));
        const delivery = r3(ord.reduce((s, o) => s + Number(o.delivery_price || 0), 0));
        const exps = expensesIn(m);
        const expenses = r3(exps.reduce((s, x) => s + Number(x.a || 0), 0));
        const profit = r3(sales - expenses);
        const byCat = FIN_CATS.map(([k]) => [k, r3(exps.filter((x) => x.c === k).reduce((s, x) => s + Number(x.a), 0))]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]);
        return { m, orders: ord.length, sales, delivery, expenses, profit, margin: sales > 0 ? Math.round((profit / sales) * 100) : null, byCat, exps };
    }

    // الأشهر اللي فيها بيانات (طلبات أو مصاريف)، من الأحدث
    function finMonths() {
        const set = new Set([thisMonth()]);
        liveOrders().forEach((o) => set.add(orderMonth(o).slice(0, 7)));
        finState().items.forEach((x) => {
            set.add(x.d.slice(0, 7));
            if (x.m) for (let m = x.d.slice(0, 7), i = 0; m <= thisMonth() && (!x.u || m <= x.u) && i < 60; m = addMonths(m, 1), i++) set.add(m);
        });
        return [...set].filter((m) => m <= thisMonth()).sort().reverse();
    }

    const signMoney = (n) => (n < 0 ? `− ${money(Math.abs(n))}` : money(n));

    function finChart(sel) {
        const months = Array.from({ length: 6 }, (_, i) => addMonths(sel, i - 5));
        const data = months.map(monthSummary);
        const max = Math.max(1, ...data.map((d) => Math.max(d.sales, d.expenses)));
        const nice = (v) => { const p = 10 ** Math.floor(Math.log10(v)); return Math.ceil(v / p / (v / p > 5 ? 2 : 1)) * p * (v / p > 5 ? 2 : 1); };
        const top = nice(max);
        const W = 340, H = 170, padR = 34, padL = 6, padT = 16, padB = 26;
        const plotW = W - padR - padL, plotH = H - padT - padB;
        const gw = plotW / months.length;
        const bw = Math.min(18, (gw - 14) / 2);
        const y = (v) => padT + plotH - (v / top) * plotH;
        const fmt = (v) => (v >= 1000 ? `${Math.round(v / 100) / 10}K` : String(Math.round(v * 10) / 10));
        const bar = (x, v, cls) => {
            if (v <= 0) return "";
            const h = Math.max(2, (v / top) * plotH), r = Math.min(4, h / 2, bw / 2), b = padT + plotH;
            return `<path class="${cls}" d="M${x},${b} V${b - h + r} Q${x},${b - h} ${x + r},${b - h} H${x + bw - r} Q${x + bw},${b - h} ${x + bw},${b - h + r} V${b} Z"/>`;
        };
        const grid = [0, top / 2, top].map((v) => `<line class="fg" x1="${padL}" x2="${W - padR}" y1="${y(v)}" y2="${y(v)}"/><text class="ft" x="${W - padR + 4}" y="${y(v) + 3.5}">${fmt(v)}</text>`).join("");
        // اتجاه عربي: الأقدم يمين، والأحدث يسار
        const groups = data.map((d, i) => {
            const gx = W - padR - (i + 1) * gw;
            const cx = gx + gw / 2;
            const on = d.m === sel;
            return `<g class="fgrp${on ? " on" : ""}" data-a="fin-pick" data-m="${d.m}" role="button" aria-label="${esc(monthName(d.m))}: المبيعات ${money(d.sales)}، المصاريف ${money(d.expenses)}">
                <rect class="fhit" x="${gx + 2}" y="${padT - 12}" width="${gw - 4}" height="${plotH + 12 + padB}" rx="8"/>
                ${bar(cx + 1, d.sales, "fb-s")}${bar(cx - 1 - bw, d.expenses, "fb-e")}
                <text class="fm" x="${cx}" y="${H - 8}">${AR_MONTHS[Number(d.m.slice(5, 7)) - 1]}</text>
            </g>`;
        }).join("");
        return `<div class="fin-chart">
            <div class="fin-legend"><span><i class="fin-sw s"></i>المبيعات</span><span><i class="fin-sw e"></i>المصاريف</span><small class="adm-muted">اضغط على أي شهر</small></div>
            <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="المبيعات والمصاريف آخر 6 شهور">${grid}${groups}</svg>
        </div>`;
    }

    function finKpis(s, prev) {
        const delta = (a, b) => {
            if (!b) return "";
            const p = Math.round(((a - b) / Math.abs(b)) * 100);
            return p ? `<small class="fk-d">${p > 0 ? "▲" : "▼"} ${Math.abs(p)}% عن ${monthName(prev.m, false)}</small>` : "";
        };
        const row = (label, value, extra = "", cls = "") => `<div class="fk-row${cls ? ` ${cls}` : ""}"><span>${label}</span><b dir="ltr">${value}</b>${extra}</div>`;
        const f = finState();
        const expTxt = f.loaded ? money(s.expenses) : f.err ? "—" : "…";
        return `<div class="fin-kpis">
            ${row("المبيعات", money(s.sales), delta(s.sales, prev.sales))}
            ${row("المصاريف", expTxt, f.loaded ? delta(s.expenses, prev.expenses) : "")}
            ${row(s.profit < 0 && f.loaded ? "الخسارة" : "الربح", f.loaded ? signMoney(s.profit) : "…", f.loaded ? delta(s.profit, prev.profit) : "", s.profit < 0 && f.loaded ? "neg" : "hero")}
            ${row("الهامش", f.loaded && s.margin !== null ? `${s.margin}%` : "—")}
            ${row("الطلبات", String(s.orders))}
        </div>
        ${s.delivery > 0 ? `<p class="adm-muted fin-sub">منها رسوم توصيل دفعها الزبائن: ${money(s.delivery)}</p>` : ""}`;
    }

    function finExpensesHTML(s) {
        const f = finState();
        if (f.err && !f.loaded) {
            return `<div class="bk-box warn"><p>تعذّر تحميل المصاريف. تأكد من الاتصال.</p><button class="ab ab-ghost ab-sm" type="button" data-a="fin-retry">حاول مرة ثانية</button></div>`;
        }
        if (!f.loaded) return `<p class="adm-muted">جاري تحميل المصاريف…</p>`;
        return `${s.byCat.length ? `<div class="fin-cats">${s.byCat.map(([k, v]) => `<span class="fin-cat">${finCat(k)[1]} ${finCat(k)[2]} <b dir="ltr">${money(v)}</b></span>`).join("")}</div>` : ""}
            ${s.exps.length ? `<ul class="fin-list">${s.exps.map((x) => `<li><button type="button" class="fin-item" data-fin-edit="${esc(x.id)}">
                <span class="fi-ico" aria-hidden="true">${finCat(x.c)[1]}</span>
                <span class="fi-txt"><b>${esc(x.n || finCat(x.c)[2])}</b><small>${esc(finCat(x.c)[2])} · ${Number(x.shown.slice(8, 10))} ${AR_MONTHS[Number(x.shown.slice(5, 7)) - 1]}${x.m ? " · 🔁 شهري" : ""}</small></span>
                <span class="fi-amt" dir="ltr">${money(x.a)}</span>
            </button></li>`).join("")}</ul>` : `<p class="adm-muted fin-empty">ما فيه مصاريف مسجلة في ${monthName(s.m, false)}. سجّل مصاريفك (طباعة، تغليف، توصيل، إعلانات…) عشان يطلع ربحك الصحيح.</p>`}`;
    }

    function finTableHTML() {
        const rows = finMonths().slice(0, 12).map(monthSummary);
        const f = finState();
        return `<div class="fin-table-wrap"><table class="fin-table">
            <thead><tr><th>الشهر</th><th>المبيعات</th><th>المصاريف</th><th>الربح</th></tr></thead>
            <tbody>${rows.map((s) => `<tr${s.m === f.month ? ' class="on"' : ""}><td><button type="button" class="link-mini" data-a="fin-pick" data-m="${s.m}">${monthName(s.m)}</button></td><td dir="ltr">${money(s.sales)}</td><td dir="ltr">${f.loaded ? money(s.expenses) : "—"}</td><td dir="ltr" class="${s.profit < 0 && f.loaded ? "neg" : ""}">${f.loaded ? signMoney(s.profit) : "—"}</td></tr>`).join("")}</tbody>
        </table></div>`;
    }

    function finFormHTML() {
        const f = finState();
        const x = f.edit && f.edit.id ? f.items.find((i) => i.id === f.edit.id) : null;
        const day = x ? x.d : (f.month === thisMonth() ? muscatDay() : `${f.month}-01`);
        const cat = x ? x.c : (f.edit && f.edit.c) || "stock";
        return `<form class="fin-form" id="finForm" autocomplete="off">
            <h3>${x ? "تعديل مصروف" : "➕ مصروف جديد"}</h3>
            <label class="af"><span>المبلغ (ر.ع)</span><input class="ai" name="amount" inputmode="decimal" dir="ltr" placeholder="0.000" value="${x ? esc(String(x.a)) : ""}" required></label>
            <div class="af"><span>النوع</span><div class="fin-chips">${FIN_CATS.map(([k, ic, l]) => `<label class="fin-chip"><input type="radio" name="cat" value="${k}"${k === cat ? " checked" : ""}><span>${ic} ${l}</span></label>`).join("")}</div></div>
            <label class="af"><span>التاريخ</span><input class="ai" type="date" name="day" value="${esc(day)}" max="${muscatDay()}" required></label>
            <label class="af"><span>وصف (اختياري)</span><input class="ai" name="note" maxlength="200" placeholder="مثال: طباعة 50 كوب" value="${x ? esc(x.n || "") : ""}"></label>
            <label class="fin-check"><input type="checkbox" name="monthly"${x && x.m ? " checked" : ""}><span>🔁 يتكرر كل شهر <small class="adm-muted">(مثل اشتراك أو إيجار)</small></span></label>
            <p class="af-err" id="finErr" role="alert"></p>
            <div class="fin-form-btns">
                <button class="ab ab-primary" type="submit">${x ? "حفظ التعديل" : "إضافة"}</button>
                <button class="ab ab-ghost" type="button" data-a="fin-cancel">إلغاء</button>
            </div>
            ${x ? `<div class="fin-form-btns del">
                ${x.m && !x.u && f.month > x.d.slice(0, 7) ? `<button class="ab-mini" type="button" data-a="fin-stop">⏹️ أوقف التكرار من ${monthName(f.month, false)}</button>` : ""}
                <button class="ab-mini danger" type="button" data-a="fin-del">🗑️ حذف</button>
            </div>` : ""}
        </form>`;
    }

    function finBody() {
        const f = finState();
        if (f.edit) return finFormHTML();
        const s = monthSummary(f.month);
        const prev = monthSummary(addMonths(f.month, -1));
        const isNow = f.month >= thisMonth();
        return `<div class="fin-month">
                <button class="adm-icon" type="button" data-a="fin-prev" aria-label="الشهر السابق">→</button>
                <b>${monthName(f.month)}</b>
                <button class="adm-icon" type="button" data-a="fin-next" aria-label="الشهر التالي"${isNow ? " disabled" : ""}>←</button>
            </div>
            ${finKpis(s, prev)}
            ${finChart(f.month)}
            <section class="prof-sec">
                <div class="fin-sec-head"><h3>🧾 مصاريف ${monthName(f.month, false)}</h3>${f.loaded ? `<button class="ab ab-soft ab-sm" type="button" data-a="fin-add">➕ أضف مصروف</button>` : ""}</div>
                ${finExpensesHTML(s)}
            </section>
            <section class="prof-sec"><h3>📅 ملخص شهري تلقائي</h3>${finTableHTML()}</section>
            <div class="fin-foot">
                <button class="ab ab-ghost ab-sm" type="button" data-a="fin-xlsx">⬇️ تنزيل Excel</button>
                <small class="adm-muted">المبيعات تنحسب تلقائياً من الطلبات (ما عدا المخفية). المصاريف تنحفظ بشكل خاص، ما يشوفها غيرك.</small>
            </div>`;
    }

    function renderFinance(keepScroll) {
        const box = $("#finBody");
        if (!box) return;
        const panel = $("#admSheet .adm-sheet-panel");
        const top = keepScroll && panel ? panel.scrollTop : 0;
        box.innerHTML = finBody();
        if (panel) panel.scrollTop = keepScroll ? top : 0;
        if (finState().edit) { const a = box.querySelector("input[name=amount]"); if (a && !a.value) a.focus(); }
    }

    async function openFinance() {
        const f = finState();
        f.edit = null;
        openSheet(`
            <div class="adm-sheet-head"><h2>💰 المبيعات والمصاريف</h2><button class="adm-icon" type="button" data-a="close-sheet" aria-label="إغلاق">×</button></div>
            <div class="fin" id="finBody"><p class="adm-muted">جاري التحميل…</p></div>`);
        if (!A.ordersLoaded) { try { await loadOrders(); } catch { /* نعرض الموجود */ } }
        renderFinance();
        if (!f.loaded) { await loadFinance(); renderFinance(true); }
    }

    async function saveExpense(form) {
        const f = finState();
        const err = $("#finErr");
        const v = Object.fromEntries(new FormData(form).entries());
        const amount = r3(Number(ATHR.digits(String(v.amount || "")).replace(/[٫,]/g, ".").replace(/[^\d.]/g, "")));
        if (!(amount > 0 && amount < 100000)) { err.textContent = "اكتب المبلغ بالأرقام، مثال: 12.500"; return; }
        const day = /^\d{4}-\d{2}-\d{2}$/.test(v.day || "") ? v.day : muscatDay();
        if (day > muscatDay()) { err.textContent = "التاريخ ما يكون بعد اليوم."; return; }
        const id = f.edit && f.edit.id;
        const row = { d: day, a: amount, c: finCat(v.cat)[0], n: String(v.note || "").trim().slice(0, 200), m: Boolean(v.monthly) };
        const btn = form.querySelector("button[type=submit]");
        btn.disabled = true;
        try {
            await finMutate((items) => {
                const clean = (x) => { const o = { ...x, ...row }; if (!o.n) delete o.n; if (!o.m) { delete o.m; delete o.u; } return o; };
                if (id) return items.map((x) => (x.id === id ? clean(x) : x));
                return [...items, clean({ id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}` })];
            });
            f.edit = null;
            f.month = day.slice(0, 7);
            toast(id ? "انحفظ التعديل ✓" : "انضاف المصروف ✓");
            renderFinance();
        } catch (error) {
            btn.disabled = false;
            err.textContent = "تعذّر الحفظ. تأكد من الاتصال وحاول مرة ثانية.";
        }
    }

    async function deleteExpense(stopOnly) {
        const f = finState();
        const id = f.edit && f.edit.id;
        const x = f.items.find((i) => i.id === id);
        if (!x) return;
        if (!stopOnly && !confirm(x.m ? "تحذف هذا المصروف الشهري من كل الأشهر؟" : "تحذف هذا المصروف؟")) return;
        try {
            const until = addMonths(f.month, -1);
            await finMutate((items) => (stopOnly ? items.map((i) => (i.id === id ? { ...i, u: until } : i)) : items.filter((i) => i.id !== id)));
            f.edit = null;
            toast(stopOnly ? `وقف التكرار من ${monthName(f.month, false)} ✓` : "انحذف ✓");
            renderFinance();
        } catch {
            toast("تعذّر الحفظ. تأكد من الاتصال وحاول مرة ثانية.");
        }
    }

    function financeWorkbook() {
        const f = finState();
        const months = finMonths().slice().reverse();
        const sum = months.map(monthSummary);
        const head = ["الشهر", "الطلبات", "المبيعات", "منها توصيل", "المصاريف", "الربح", "الهامش %"];
        const rows = [head, ...sum.map((s) => [monthName(s.m), s.orders, s.sales, s.delivery, s.expenses, s.profit, s.margin === null ? "" : s.margin])];
        const tot = sum.reduce((a, s) => ({ orders: a.orders + s.orders, sales: a.sales + s.sales, delivery: a.delivery + s.delivery, expenses: a.expenses + s.expenses }), { orders: 0, sales: 0, delivery: 0, expenses: 0 });
        rows.push(["المجموع", tot.orders, r3(tot.sales), r3(tot.delivery), r3(tot.expenses), r3(tot.sales - tot.expenses), tot.sales > 0 ? Math.round(((tot.sales - tot.expenses) / tot.sales) * 100) : ""]);
        const exps = [["التاريخ", "النوع", "الوصف", "المبلغ", "شهري"]];
        months.forEach((m) => expensesIn(m).slice().reverse().forEach((x) => exps.push([x.shown, finCat(x.c)[2], x.n || "", Number(x.a), x.m ? "نعم" : ""])));
        const sheets = [{ name: "الملخص الشهري", rows, widths: [16, 9, 12, 12, 12, 12, 10] }];
        if (f.loaded) sheets.push({ name: "المصاريف", rows: exps, widths: [12, 16, 36, 11, 7] });
        return XL.workbook(sheets);
    }

    async function financeClick(d) {
        const f = finState();
        if (d.a === "fin-open") { await openFinance(); return true; }
        if (!$("#finBody")) return false;
        if (d.a === "fin-prev") { f.month = addMonths(f.month, -1); renderFinance(true); return true; }
        if (d.a === "fin-next") { if (f.month < thisMonth()) f.month = addMonths(f.month, 1); renderFinance(true); return true; }
        if (d.a === "fin-pick" && /^\d{4}-\d{2}$/.test(d.m || "")) { f.month = d.m; renderFinance(true); return true; }
        if (d.a === "fin-add") { f.edit = { id: null }; renderFinance(); return true; }
        if (d.finEdit) { f.edit = { id: d.finEdit }; renderFinance(); return true; }
        if (d.a === "fin-cancel") { f.edit = null; renderFinance(); return true; }
        if (d.a === "fin-del") { await deleteExpense(false); return true; }
        if (d.a === "fin-stop") { await deleteExpense(true); return true; }
        if (d.a === "fin-retry") { f.err = ""; renderFinance(true); await loadFinance(); renderFinance(true); return true; }
        if (d.a === "fin-xlsx") { XL.download(financeWorkbook(), `roa-finance-${muscatDay()}.xlsx`); toast("نُزّل ملف المبيعات والمصاريف"); return true; }
        return false;
    }

    // أزرار هذه المميزات
    async function v17Click(d) {
        switch (d.a) {
            case "xlsx-products": XL.download(productsWorkbook(), `roa-products-${today()}.xlsx`); toast("نُزّل ملف المنتجات"); return true;
            case "xlsx-orders": downloadOrders(); return true;
            case "xlsx-report": downloadReport(); return true;
            case "import-apply": applyImport(); return true;
            case "products-low": A.productLow = !A.productLow; renderTab({ keepScroll: true }); return true;
            case "products-low-open": A.productLow = true; A.tab = "products"; renderPanel(); return true;
            case "ai-save": await saveAiKey(); return true;
            case "ai-change": A.aiEditing = true; renderTab({ keepScroll: true }); return true;
            case "ai-remove": await removeAiKey(); return true;
            case "ai-bulk": await aiBulk(); return true;
            case "offer-ai": await aiOffer(); return true;
            case "reward-send": {
                const r = A.reward;
                if (r) window.open(ATHR.waLink(r.phone, r.text), "_blank", "noopener");
                closeOrderSheet();
                return true;
            }
            default: break;
        }
        if (d.aiDesc) { await aiDescribe(d.aiDesc); return true; }
        if (d.custReward) { await prepareReward(d.custReward); return true; }
        return false;
    }

    // =====================================================
    // TAB 8: CONTACT & REVIEWS
    // =====================================================

    // =====================================================
    // TAB: تتبع الإعلانات (Meta Pixel + TikTok Pixel + نتائج كل منصة)
    // =====================================================

    const AD_CHANNELS = [["instagram", "إنستغرام", "📸"], ["tiktok", "تيك توك", "🎵"], ["snapchat", "سناب شات", "👻"], ["facebook", "فيسبوك", "📘"]];

    async function loadAdStats() {
        A.adStats = { loading: true };
        try {
            const since = new Date(Date.now() - 30 * 864e5);
            const sinceDay = new Date(since.getTime() + 4 * 36e5).toISOString().slice(0, 10);
            const chs = AD_CHANNELS.map((c) => c[0]);
            const [st, od] = await Promise.all([
                sb.from("stats_daily").select("key,n").in("key", chs.map((c) => `visit:${c}`)).gte("day", sinceDay),
                sb.from("orders").select("channel,total,hidden,ordered_at").in("channel", chs).gte("ordered_at", since.toISOString())
            ]);
            if (st.error || od.error) throw st.error || od.error;
            const sum = (key) => (st.data || []).filter((r) => r.key === key).reduce((n, r) => n + Number(r.n || 0), 0);
            A.adStats = {
                rows: AD_CHANNELS.map(([ch, label, emoji]) => {
                    const orders = (od.data || []).filter((o) => o.channel === ch && !o.hidden);
                    return { ch, label, emoji, visits: sum(`visit:${ch}`), orders: orders.length, sales: orders.reduce((n, o) => n + Number(o.total || 0), 0) };
                })
            };
        } catch (error) {
            console.warn("Ad stats failed:", error);
            A.adStats = { error: true };
        }
        if (A.view === "admin" && A.tab === "ads") renderTab({ keepScroll: true });
    }

    function adResults() {
        const st = A.adStats;
        if (!st || st.loading) return `<section class="adm-card ad-results"><h2>📈 نتائج إعلاناتك <small class="adm-muted">آخر 30 يوم</small></h2><p class="adm-muted">جاري التحميل...</p></section>`;
        if (st.error) return "";
        const rows = st.rows.filter((r) => r.visits || r.orders || r.ch === "instagram" || r.ch === "tiktok");
        return `<section class="adm-card ad-results"><h2>📈 نتائج إعلاناتك <small class="adm-muted">آخر 30 يوم · حسب متجرك</small></h2>
            <div class="ad-rows">${rows.map((r) => `<div class="ad-row">
                <b><span aria-hidden="true">${r.emoji}</span> ${r.label}</b>
                <span><small>زيارات</small><b>${r.visits}</b></span>
                <span><small>طلبات</small><b>${r.orders}</b></span>
                <span><small>مبيعات</small><b>${money(r.sales)}</b></span>
                <span><small>تحويل</small><b>${r.visits ? `${Math.round((r.orders / r.visits) * 1000) / 10}%` : "—"}</b></span>
            </div>`).join("")}</div>
            <p class="adm-muted">تُحسب الزيارة لإنستغرام أو تيك توك تلقائياً عند الفتح من التطبيق أو من الروابط الجاهزة بالأسفل. تفاصيل أكثر في دفتر الطلبيات ← «الأداء».</p>
        </section>`;
    }

    function tabAds() {
        const t = cfg().tracking || {};
        const metaId = ATHR.metaPixelId(t.meta_pixel);
        const ttId = ATHR.tiktokPixelId(t.tiktok_pixel);
        if (!A.adStats) loadAdStats();
        const status = (id, raw) => (id ? `<span class="tag ok">✅ مفعّل</span>` : String(raw || "").trim() ? `<span class="tag warn">الرقم غير صحيح</span>` : `<span class="tag">غير مفعّل</span>`);
        const base = siteLink(ATHR.base());
        const link = (ref, label) => `<div class="ad-link"><span><b>${label}</b><code dir="ltr">${esc(decodeURI(base))}?ref=${ref}</code></span><button class="ab ab-soft ab-sm" type="button" data-copy-text="${esc(`${base}?ref=${ref}`)}">نسخ</button></div>`;
        return `
            <p class="adm-sentence">اربط متجرك بإعلانات إنستغرام وتيك توك: تعرف كم شخص شاف المنتج وأضاف للسلة واشترى من كل إعلان، والمنصة نفسها تتعلم وتوصّل إعلانك لناس أكثر احتمالاً للشراء.</p>
            ${adResults()}
            ${card(`Meta Pixel <small class="adm-muted">(إنستغرام وفيسبوك)</small> ${status(metaId, t.meta_pixel)}`, `
                <label class="af"><span>رقم البكسل (Pixel ID)</span><input class="ai" dir="ltr" data-pixel="meta" value="${esc(t.meta_pixel || "")}" placeholder="1234567890123456" autocomplete="off" spellcheck="false">
                    <small>الصق الرقم وحده، أو الصق الكود كاملاً ونطلع الرقم منه تلقائياً.${metaId ? ` الرقم: <b dir="ltr">${esc(metaId)}</b>` : ""}</small></label>
                <details class="howto"><summary>من أين أحصل على الرقم؟</summary><ol>
                    <li>افتح <b dir="ltr">business.facebook.com</b> بحسابك المرتبط بصفحة إنستغرام.</li>
                    <li>ادخل «مدير الأحداث» (Events Manager) ← «ربط مصادر البيانات» ← «ويب» ← Meta Pixel.</li>
                    <li>سمِّه «${esc(ATHR.storeName(cfg()) || "روا")}»، واختر الإعداد اليدوي، ثم انسخ رقم Pixel ID (15–16 رقماً) والصقه هنا.</li>
                    <li>اضغط «نشر التغييرات». لا تحتاج تضيف أي كود آخر.</li>
                </ol></details>`)}
            ${card(`TikTok Pixel ${status(ttId, t.tiktok_pixel)}`, `
                <label class="af"><span>رقم البكسل (Pixel ID)</span><input class="ai" dir="ltr" data-pixel="tiktok" value="${esc(t.tiktok_pixel || "")}" placeholder="C4ABCD1234EFGH5678IJ" autocomplete="off" autocapitalize="characters" spellcheck="false">
                    <small>الصق الرقم وحده، أو الكود كاملاً.${ttId ? ` الرقم: <b dir="ltr">${esc(ttId)}</b>` : ""}</small></label>
                <details class="howto"><summary>من أين أحصل على الرقم؟</summary><ol>
                    <li>افتح <b dir="ltr">ads.tiktok.com</b>.</li>
                    <li>من «الأدوات» (Tools) اختر «الأحداث» (Events) ← «أحداث الويب» (Web Events).</li>
                    <li>أنشئ بكسل جديد واختر «تثبيت الكود يدوياً» (Manually install pixel code).</li>
                    <li>انسخ رقم البكسل (حروف وأرقام) أو الكود كاملاً والصقه هنا، ثم «نشر التغييرات».</li>
                </ol></details>`)}
            ${card(`Google Analytics 4 / Tag Manager ${status(ATHR.ga4Id(t.ga4_id) || ATHR.gtmId(t.gtm_id), (t.ga4_id || t.gtm_id))}`, `
                <label class="af"><span>رقم GA4 (يبدأ بـ G-)</span><input class="ai" dir="ltr" data-pixel="ga4" value="${esc(t.ga4_id || "")}" placeholder="G-XXXXXXXXXX" autocomplete="off" spellcheck="false"></label>
                <label class="af"><span>رقم Google Tag Manager (يبدأ بـ GTM-) <small class="adm-muted">اختياري</small></span><input class="ai" dir="ltr" data-pixel="gtm" value="${esc(t.gtm_id || "")}" placeholder="GTM-XXXXXXX" autocomplete="off" spellcheck="false"></label>
                <small class="adm-muted">إن أدخلت الاثنين يُحمَّل Tag Manager فقط حتى لا تتكرر الأحداث؛ أضف GA4 داخله. الأحداث: page_view, view_item, add_to_cart, begin_checkout, purchase بالريال العُماني (OMR) ومعها رقم الطلب لمنع العدّ المكرر.</small>
                <details class="howto"><summary>من أين أحصل على الرقم؟</summary><ol>
                    <li>افتح <b dir="ltr">analytics.google.com</b> ← الإدارة ← «تدفقات البيانات» ← أضف تدفق ويب لموقعك.</li>
                    <li>انسخ «معرّف القياس» (Measurement ID) الذي يبدأ بـ G-.</li>
                    <li>الصقه هنا ثم «نشر التغييرات».</li>
                </ol></details>`)}
            ${card("موافقة التتبع والخصوصية", `
                ${toggle("config.tracking.consent_required", "اطلب موافقة الزائر قبل تشغيل أدوات التتبع", { help: "يظهر شريط موافقة أسفل المتجر. لا يُحمَّل أي بكسل ولا يُرسل أي حدث قبل الموافقة. فعّله إن كان جمهورك أو إعلاناتك تحتاج ذلك." })}
                <small class="adm-muted">لا تُرسل أسماء ولا أرقام هواتف العملاء لأي منصة إعلانات.</small>`)}
            ${card("Meta Conversions API (من الخادم)", `
                <p class="adm-muted">يرسل الشراء من خادمك لـ Meta بجانب البكسل ليقل ضياع التحويلات، ويُدمج بالبكسل برقم الطلب فلا يُحسب مرتين. بلا بيانات شخصية.</p>
                <ol class="adm-muted"><li>في Meta Events Manager ← مجموعة البيانات ← الإعدادات ← أنشئ «رمز وصول» (Access Token).</li><li>في Supabase ← Edge Functions ← Secrets أضف سراً باسم <b dir="ltr">META_CAPI_TOKEN</b> بقيمة الرمز.</li><li>لا تضع الرمز في المتجر أو لوحة التحكم أبداً. حالة الربط تظهر في «الإعلانات ← التتبع والتحويلات».</li></ol>`)}
            ${card("ماذا يُرسل للمنصات؟", `
                <ul class="px-events">
                    <li>👀 <b>زيارة صفحة</b> <small dir="ltr">PageView</small></li>
                    <li>🛍️ <b>مشاهدة منتج</b> <small dir="ltr">ViewContent</small></li>
                    <li>🛒 <b>إضافة للسلة</b> <small dir="ltr">AddToCart</small></li>
                    <li>📝 <b>بدء الطلب</b> <small dir="ltr">InitiateCheckout</small></li>
                    <li>✅ <b>الشراء مع قيمته</b> <small dir="ltr">Purchase</small></li>
                    <li>🔍 <b>بحث</b> · 💬 <b>تواصل واتساب</b> <small dir="ltr">Search · Contact</small></li>
                </ul>
                <small class="adm-muted">القيم تُرسل بالدولار (1 ر.ع = 2.60 $) لأن المنصات تدعمه دائماً. لا نرسل أسماء أو أرقام العملاء. وزياراتك أنت من جوالك (المسجّل كصاحب المتجر) لا تُرسل، حتى لا تختلط بنتائج الإعلانات.</small>`)}
            ${card("روابط جاهزة لإعلاناتك", `
                ${link("instagram", "📸 إنستغرام (البايو والإعلانات والستوري)")}
                ${link("tiktok", "🎵 تيك توك")}
                ${link("snapchat", "👻 سناب شات")}
                <small class="adm-muted">لرابط منتج معيّن: انسخ رابطه من «المنتجات» وأضف في آخره <code dir="ltr">?ref=instagram</code> أو <code dir="ltr">?ref=tiktok</code>.</small>`, "استخدمها في البايو والإعلانات، حتى يُعرف من أين جاء كل زائر وكل طلب.")}
            ${card("كيف تتأكد أنه يعمل؟", `
                <ol class="howto-ol">
                    <li>اضغط «نشر التغييرات».</li>
                    <li>افتح المتجر من جوال آخر (ليس جوالك)، وافتح منتجاً وأضفه للسلة.</li>
                    <li>في Meta: مدير الأحداث ← «اختبار الأحداث» (Test events). وفي TikTok: Web Events ← «اختبار الأحداث». تظهر الأحداث خلال دقائق.</li>
                </ol>`)}`;
    }

    // لصق الرقم أو الكود كاملاً: نحفظ الرقم فقط
    function setPixel(input) {
        const kind = input.dataset.pixel;
        const raw = input.value;
        const map = { meta: ["meta_pixel", ATHR.metaPixelId], tiktok: ["tiktok_pixel", ATHR.tiktokPixelId], ga4: ["ga4_id", ATHR.ga4Id], gtm: ["gtm_id", ATHR.gtmId] };
        const [key, norm] = map[kind];
        const id = norm(raw);
        setPath(`config.tracking.${key}`, id || raw.trim());
        saveDraft();
        if (id && id !== raw.trim()) input.value = id;
        renderTab({ keepScroll: true });
        if (raw.trim()) toast(id ? "✅ تم التعرّف على الرقم. اضغط «نشر التغييرات»." : "الرقم غير صحيح. انسخه من جديد.");
    }

    function tabContact() {
        const c = cfg().contact;
        const d = ATHR_DEFAULTS.contact;
        const reviews = c.reviews.map((r, i) => {
            const base = `config.contact.reviews.${i}`;
            const images = r.images || [];
            return `<li class="item-card">
                <div class="two">
                    ${text(`${base}.name`, "اسم العميل (اختياري)")}
                    ${select(`${base}.stars`, "التقييم", [["5", "★★★★★ (5)"], ["4", "★★★★ (4)"], ["3", "★★★ (3)"], ["2", "★★ (2)"], ["1", "★ (1)"]], { type: "number" })}
                </div>
                ${area(`${base}.text`, "نص الرأي", { rows: 2 })}
                <div class="af"><span>صور العميل (اختياري، حتى 3)</span>
                    <div class="thumb-row">${images.map((src, n) => `<span class="thumb"><img src="${esc(src)}" alt=""><button type="button" class="ab-mini danger" data-review-img-del="${i}" data-n="${n}" aria-label="حذف الصورة">×</button></span>`).join("")}</div>
                    ${images.length < 3 ? uploadButton("إضافة صورة", `data-review-img="${i}" multiple`) : ""}
                </div>
                <div class="af"><span>فيديو العميل (اختياري)</span>
                    ${uploadButton(r.video ? "استبدال الفيديو" : "رفع فيديو", `data-upload="${base}.video" data-kind="reviewVideo"`, { accept: "video/*", current: r.video, remove: r.video ? `data-clear="${base}.video"` : "" })}
                </div>
                ${listControls("config.contact.reviews", i, c.reviews.length)}
            </li>`;
        }).join("");

        return card("قائمة النقاط الثلاث (⋮) أعلى المتجر", `
                ${toggle("config.contact.menu_show", "إظهار قائمة النقاط الثلاث")}
                ${toggle("config.contact.menu_home", "زر «الصفحة الرئيسية» في القائمة")}
                ${text("config.contact.share_url", "رابط متجرك", { dir: "ltr", placeholder: "https://", help: "يُستعمل في روابط التقييم والمشاركة. غيّره فقط إذا ربطت دومينك الخاص." })}`)
            + card("الظهور في جوجل", `
                ${text("config.seo.home_title", "عنوان المتجر في نتائج جوجل", { max: 70, placeholder: `${cfg().name} | ${cfg().texts.hero_title}`, help: "أفضل طول 50 إلى 60 حرفاً، وفيه الكلمات التي يبحث بها الناس مثل «أكواب» و«عُمان»." })}
                ${area("config.seo.home_description", "وصف المتجر في نتائج جوجل", { rows: 3, help: "أفضل طول 120 إلى 155 حرفاً. اتركه فارغاً ليُكتب تلقائياً من النبذة وطرق التوصيل والدفع." })}
                ${text("config.seo.google_verification", "رمز التحقق من Google Search Console", { dir: "ltr", placeholder: "الصق الرمز أو وسم meta كاملاً", help: "من Search Console اختر طريقة «علامة HTML» وانسخ الرمز هنا، ثم انشر وانتظر حتى ساعة قبل الضغط على «تحقق»." })}
                <p class="adm-muted">لكل منتج وقسم صفحة خاصة يقرؤها جوجل، تُحدَّث تلقائياً كل ساعة بعد النشر. خريطة الموقع: <code dir="ltr">${esc(siteLink(ATHR.base() + "sitemap.xml"))}</code></p>`,
                "عناوين المنتجات وأوصافها تؤثر على ظهورك في البحث. اكتب وصفاً لكل قسم في «الأقسام والألوان».")
            + seoHealthCard()
            + card("زر واتساب السريع", `
                ${toggle("config.contact.wa_float", "إظهار زر واتساب العائم في كل الصفحة")}
                ${text("config.contact.wa_float_msg", "الرسالة الجاهزة عند ضغط الزائر على الزر", { placeholder: d.wa_float_msg })}`)
            + card("سياسة الشحن والتوصيل", `
                ${toggle("config.contact.policy_show", "إظهار رابط «سياسة الشحن والتوصيل» للعميل")}
                ${text("config.contact.policy_title", "عنوان السياسة", { placeholder: d.policy_title })}
                ${area("config.contact.policy_notes", "ملاحظات إضافية في السياسة", { rows: 3, help: "أسعار التوصيل وطرق الدفع تُسحب تلقائياً من تبويب الطلب والتوصيل. كل سطر فقرة." })}`)
            + card("آراء العملاء", `
                ${text("config.contact.reviews_title", "عنوان قسم الآراء", { placeholder: d.reviews_title })}
                ${toggle("config.contact.reviews_share_btn", "زر «شاركنا رأيك» لإرسال الصور والفيديو عبر واتساب")}
                ${text("config.contact.reviews_share_text", "نص زر المشاركة", { placeholder: d.reviews_share_text })}
                ${text("config.contact.reviews_share_msg", "الرسالة الجاهزة التي يبدأ بها العميل", { placeholder: d.reviews_share_msg })}
                <ul class="items">${reviews}</ul>
                ${c.reviews.length < 12 ? `<button class="ab ab-ghost ab-sm" type="button" data-add-item="config.contact.reviews">+ إضافة رأي</button>` : ""}`,
                "يظهر القسم في المتجر بمجرد إضافة أول رأي، ويختفي إن لم يكن فيه شيء.");
    }

    // =====================================================
    // LIST TEMPLATES
    // =====================================================

    const NEW_ITEM = {
        "config.texts.hero_features": () => "",
        "config.texts.socials": () => ({ name: "", url: "" }),
        "config.order.delivery": () => ({ id: ATHR.uid("d-"), enabled: true, name: "", type: "home", price: 0, note: "" }),
        "config.order.governorates": () => "",
        "config.order.payments": () => ({ id: ATHR.uid("p-"), enabled: false, name: "", type: "other", note: "", bank: { number: "", bank: "", holder: "", account: "", swift: "", iban: "" }, link: "" }),
        "config.sales.bundles": () => ({ id: ATHR.uid("b-"), enabled: true, a: "", b: "", pct: 10 }),
        "config.sales.offers": () => ({ id: ATHR.uid("o-"), enabled: true, type: "multi", name: "", qty: 3, price: "", min_total: "", pct: 10, starts: "", ends: "", product_ids: [], category_ids: [] }),
        "config.sales.trust_custom": () => "",
        "config.sales.volume.tiers": () => ({ min: 4, pct: 15 }),
        "config.contact.reviews": () => ({ id: ATHR.uid("r-"), name: "", text: "", stars: 5, images: [], video: "" })
    };

    // =====================================================
    // UPLOADS
    // =====================================================

    const IMAGE_SIZES = { product: 1600, ad: 1800, hero: 1920, logo: 512, review: 1200, category: 1100 };

    function loadImage(file) {
        return new Promise((resolve, reject) => {
            const url = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () => resolve({ img, url });
            img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("تعذر قراءة الصورة. جرّب صورة JPG أو PNG.")); };
            img.src = url;
        });
    }

    async function prepareImage(file, kind) {
        const max = IMAGE_SIZES[kind] || 1600;
        const keepPng = kind === "logo" && file.type === "image/png";
        const { img, url } = await loadImage(file);
        const ratio = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.round(img.naturalWidth * ratio);
        const h = Math.round(img.naturalHeight * ratio);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!keepPng) {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        const type = keepPng ? "image/png" : "image/jpeg";
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, 0.86));
        if (!blob) throw new Error("تعذر تجهيز الصورة.");
        return { blob, ext: keepPng ? "png" : "jpg", type };
    }

    async function compressVideo(file, maxSide, onProgress) {
        if (!maxSide || !window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return file;
        const url = URL.createObjectURL(file);
        const video = document.createElement("video");
        video.src = url;
        video.muted = true;
        video.playsInline = true;
        video.preload = "auto";
        try {
            await new Promise((resolve, reject) => {
                video.onloadedmetadata = resolve;
                video.onerror = () => reject(new Error("meta"));
                setTimeout(() => reject(new Error("meta timeout")), 15000);
            });
            const short = Math.min(video.videoWidth, video.videoHeight);
            if (!short || short <= maxSide * 1.05) return file;
            const scale = maxSide / short;
            const w = Math.round(video.videoWidth * scale / 2) * 2;
            const h = Math.round(video.videoHeight * scale / 2) * 2;
            const canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext("2d");
            const mime = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t));
            if (!mime) return file;
            const bitrate = maxSide >= 1080 ? 4500000 : maxSide >= 720 ? 2500000 : 1200000;
            const stream = canvas.captureStream(30);
            const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bitrate });
            const chunks = [];
            recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
            const done = new Promise((resolve) => { recorder.onstop = resolve; });
            let running = true;
            const draw = () => {
                if (!running) return;
                ctx.drawImage(video, 0, 0, w, h);
                if (video.duration) onProgress(Math.min(99, Math.round((video.currentTime / video.duration) * 100)));
                requestAnimationFrame(draw);
            };
            recorder.start(1000);
            await video.play();
            draw();
            await new Promise((resolve) => { video.onended = resolve; });
            running = false;
            recorder.stop();
            await done;
            const blob = new Blob(chunks, { type: mime.split(";")[0] });
            return blob.size && blob.size < file.size ? blob : file;
        } catch (error) {
            console.warn("Video compression skipped:", error);
            return file;
        } finally {
            URL.revokeObjectURL(url);
        }
    }

    async function uploadBlob(blob, ext, type) {
        const path = `${Date.now()}-${crypto.randomUUID().replaceAll("-", "").slice(0, 16)}.${ext}`;
        const { error } = await sb.storage.from(BUCKET).upload(path, blob, { cacheControl: "31536000", upsert: false, contentType: type });
        if (error) throw error;
        return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    }

    async function uploadImage(file, kind) {
        const { blob, ext, type } = await prepareImage(file, kind);
        return uploadBlob(blob, ext, type);
    }

    async function uploadVideo(file, qualityPref, label) {
        const maxSide = Number(storage.get(qualityPref) ?? (qualityPref === "adVideoQuality" ? 480 : 720)) || 0;
        let blob = file;
        if (maxSide) {
            blob = await compressVideo(file, maxSide, (pct) => busyMessage(`جاري ضغط ${label} ${pct}%`));
        }
        if (blob.size > 50 * 1024 * 1024) throw new Error("الفيديو أكبر من 50 ميغابايت. اختر جودة أخف أو فيديو أقصر.");
        busyMessage(`جاري رفع ${label}...`);
        const type = blob.type || "video/mp4";
        const ext = type.includes("webm") ? "webm" : type.includes("quicktime") ? "mov" : "mp4";
        return uploadBlob(blob, ext, type);
    }

    function busyMessage(msg) {
        let el = $("#admBusy");
        if (!el) {
            el = document.createElement("div");
            el.id = "admBusy";
            el.className = "adm-busy";
            el.setAttribute("role", "status");
            root().appendChild(el);
        }
        el.textContent = msg;
        el.hidden = !msg;
    }

    async function withBusy(msg, fn) {
        busyMessage(msg);
        try {
            await fn();
        } catch (error) {
            console.error(error);
            toast(error && error.message && /[؀-ۿ]/.test(error.message) ? error.message : "تعذر الرفع. تأكد من الإنترنت وحاول مرة أخرى.");
        } finally {
            busyMessage("");
        }
    }

    function afterChange({ sheet = false } = {}) {
        saveDraft();
        if (sheet || A.editing) refreshSheet();
        renderTab({ keepScroll: true });
    }

    // =====================================================
    // EVENTS (panel + orders)
    // =====================================================

    function onInput(e) {
        const t = e.target;
        if (t.dataset && t.dataset.costFor) return;
        if (bulkInput(t, false)) return;
        if (t.id === "productFilter") {
            A.productFilter = t.value;
            const pos = t.selectionStart;
            renderTab({ keepScroll: true });
            const input = $("#productFilter");
            input.focus();
            try { input.setSelectionRange(pos, pos); } catch { /* ignore */ }
            return;
        }
        if (t.id === "ordersSearch") {
            A.filter.q = t.value;
            renderOrdersList();
            return;
        }
        if (t.id === "custSearch") {
            A.custFilter.q = t.value;
            renderCustomers();
            return;
        }
        if (t.closest && t.closest("#couponForm")) {
            couponFormInput(t);
            return;
        }
        if (t.id === "restockText" && A.restockRun) {
            A.restockRun.text = t.value;
            storage.set(RESTOCK_KEY, t.value);
            const box = $("#restockPreview");
            if (box) box.innerHTML = waBubble(restockText(A.restockRun, A.restockRun.list[0]), A.restockRun);
            return;
        }
        if (t.id === "offerName" && A.offer) { A.offer.name = t.value; return; }
        if (t.id === "offerText" && A.offer) {
            A.offer.text = t.value;
            refreshOfferPreview();
            return;
        }
        if (t.id === "offerProdQ" && A.offer) {
            A.offer.q = t.value;
            const list = $("#opList");
            if (list) list.innerHTML = offerProductItems(A.offer);
            return;
        }
        if (t.dataset.priceBase || t.dataset.pricePct) {
            priceFromSheet(t.dataset.priceBase || t.dataset.pricePct);
            return;
        }
        if (t.dataset.stock) {
            setStock(t.dataset.stock, t.value);
            return;
        }
        if (t.dataset.bind && t.type !== "checkbox" && t.tagName !== "SELECT") {
            bindValue(t);
            if (t.type === "color") {
                const code = t.parentElement.querySelector("code");
                if (code) code.textContent = t.value;
            }
            if (/\.name$/.test(t.dataset.bind) && A.editing) {
                const head = $("#admSheet .adm-sheet-head h2");
                if (head) head.textContent = t.value || "منتج جديد";
            }
        }
    }

    function bindValue(t) {
        let value;
        if (t.dataset.type === "bool") value = t.checked;
        else if (t.dataset.type === "off") value = !t.checked;
        else if (t.dataset.type === "number") value = t.value === "" ? null : Number(ATHR.digits(t.value));
        else value = t.value;
        setPath(t.dataset.bind, value);
        saveDraft();
        if (t.dataset.bind.startsWith("config.gift.")) refreshGiftPreview();
    }

    async function onChange(e) {
        const t = e.target;
        if (t.dataset && t.dataset.costFor) { saveCost(t.dataset.costFor, t.value); return; }
        if (adFormChange(t)) return;
        if (t.id && /^(adFrom|adTo|adLinkCamp|adLinkTarget|adLinkContent)$/.test(t.id)) {
            const D = adState();
            if (t.id === "adFrom") D.from = t.value; else if (t.id === "adTo") D.to = t.value;
            else { const L = D.link || (D.link = { id: "", target: "home", content: "" }); if (t.id === "adLinkCamp") L.id = t.value; else if (t.id === "adLinkTarget") L.target = t.value; else L.content = utmFix(t.value); }
            renderAds();
            return;
        }
        if (t.id && /^an(Product|Cat|Status|Ch|From|To)$/.test(t.id)) {
            const S = anState();
            const k = { anProduct: "product", anCat: "cat", anStatus: "status", anCh: "ch", anFrom: "from", anTo: "to" }[t.id];
            S[k] = t.value;
            renderAnalytics();
            return;
        }
        if (bulkInput(t, true)) return;
        if (t.closest && t.closest("#waBody") && await waChange(t)) return;
        if (t.dataset.pixel) {
            setPixel(t);
            return;
        }
        if (t.closest && t.closest("#couponForm")) {
            couponFormInput(t);
            return;
        }
        if (t.dataset.offerScope !== undefined) {
            const o = (cfg().sales.offers || [])[Number(t.dataset.offerScope)];
            if (o) { o.category_ids = t.value ? [t.value] : []; o.product_ids = []; afterChange(); }
            return;
        }
        if (t.id === "offerSkip" && A.offer) {
            A.offer.skipRecent = t.checked;
            saveOfferPref(A.offer);
            renderOffer({ keepScroll: true });
            return;
        }

        if (t.dataset.pref) {
            storage.set(t.dataset.pref, t.value);
            return;
        }
        if (t.dataset.priceBase || t.dataset.pricePct) {
            priceFromSheet(t.dataset.priceBase || t.dataset.pricePct);
            renderTab({ keepScroll: true });
            return;
        }
        if (t.dataset.bind) {
            bindValue(t);
            if (t.dataset.rerender !== undefined) {
                if (A.editing) refreshSheet();
                renderTab({ keepScroll: true });
            }
            return;
        }
        if (t.dataset.countryPath) {
            const current = getPath(t.dataset.countryPath);
            const list = new Set(Array.isArray(current) && current.length ? current : ATHR_COUNTRIES.map((c) => c.code));
            if (t.checked) list.add(t.value);
            else list.delete(t.value);
            setPath(t.dataset.countryPath, ATHR_COUNTRIES.map((c) => c.code).filter((code) => list.has(code)));
            saveDraft();
            return;
        }
        if (t.dataset.stock) {
            setStock(t.dataset.stock, t.value);
            refreshSheet();
            renderTab({ keepScroll: true });
            return;
        }
        if (t.dataset.soldOut) {
            const p = A.draft.products.find((x) => x.id === t.dataset.soldOut);
            if (p) p.is_available = !t.checked;
            saveDraft();
            return;
        }
        if (t.type === "file" && t.files && t.files.length) {
            const files = Array.from(t.files);
            t.value = "";
            await handleFiles(t, files);
            return;
        }
        if (t.dataset.orderField) {
            updateOrderField(t.dataset.orderId, t.dataset.orderField, t.value);
            return;
        }
        if (t.id === "payFilter") {
            A.filter.pay = t.value;
            renderOrdersList();
            return;
        }
        if (t.id === "ordFrom" || t.id === "ordTo") {
            A.filter[t.id === "ordFrom" ? "from" : "to"] = t.value;
            renderBook();
            return;
        }
        if (t.id === "dashFrom" || t.id === "dashTo") {
            const D = dashState();
            D[t.id === "dashFrom" ? "from" : "to"] = t.value;
            renderDash();
        }
    }

    async function handleFiles(input, files) {
        const d = input.dataset;
        if (d.importProducts !== undefined) {
            await importProducts(files[0]);
            return;
        }

        if (d.upload) {
            const kind = d.kind || "product";
            const isVideo = /video/i.test(kind);
            await withBusy(isVideo ? "جاري تجهيز الفيديو..." : "جاري رفع الصورة...", async () => {
                const url = isVideo
                    ? await uploadVideo(files[0], kind === "adVideo" ? "adVideoQuality" : "productVideoQuality", "الفيديو")
                    : await uploadImage(files[0], kind);
                setPath(d.upload, url);
                afterChange();
                toast(isVideo ? "رُفع الفيديو" : "رُفعت الصورة");
            });
            return;
        }

        if (d.mediaAdd) {
            const p = A.draft.products.find((x) => x.id === d.mediaAdd);
            if (!p) return;
            const room = 5 - p.media.filter((m) => m.type === "image").length;
            const pick = files.slice(0, Math.max(0, room));
            if (files.length > room) toast(`يمكن إضافة ${room} صور فقط (الحد 5).`);
            await withBusy("جاري رفع الصور...", async () => {
                for (let i = 0; i < pick.length; i++) {
                    busyMessage(`جاري رفع الصور ${i + 1} من ${pick.length}...`);
                    const url = await uploadImage(pick[i], "product");
                    const video = p.media.filter((m) => m.type === "video");
                    p.media = [...p.media.filter((m) => m.type === "image"), { type: "image", url }, ...video];
                }
                afterChange({ sheet: true });
            });
            return;
        }

        if (d.videoFor) {
            const p = A.draft.products.find((x) => x.id === d.videoFor);
            if (!p) return;
            await withBusy("جاري تجهيز الفيديو...", async () => {
                const url = await uploadVideo(files[0], "productVideoQuality", "الفيديو");
                p.media = [...p.media.filter((m) => m.type === "image"), { type: "video", url }];
                afterChange({ sheet: true });
                toast("رُفع الفيديو");
            });
            return;
        }

        if (d.reviewImg !== undefined) {
            const r = cfg().contact.reviews[Number(d.reviewImg)];
            if (!r) return;
            r.images = r.images || [];
            const pick = files.slice(0, 3 - r.images.length);
            await withBusy("جاري رفع الصور...", async () => {
                for (const file of pick) r.images.push(await uploadImage(file, "review"));
                afterChange();
            });
        }
    }

    function moveItem(arr, i, dir) {
        const j = i + dir;
        if (j < 0 || j >= arr.length) return;
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }

    async function onClick(e) {
        const t = e.target.closest("button, [data-a], [data-tab]");
        if (!t) return;
        const d = t.dataset;

        if (d.tab) {
            A.tab = d.tab;
            A.rowMenu = null;
            renderPanel();
            return;
        }
        if (d.gforReset && ATHR_DEFAULTS.gift.genders[d.gforReset]) {
            cfg().gift.genders[d.gforReset].colors = { ...ATHR_DEFAULTS.gift.genders[d.gforReset].colors };
            afterChange();
            return;
        }
        if (d.giftTheme && GIFT_THEMES[d.giftTheme]) {
            cfg().gift.colors = { ...GIFT_THEMES[d.giftTheme] };
            afterChange();
            return;
        }
        if (d.giftWaReset !== undefined) {
            cfg().gift.wa = ATHR_DEFAULTS.gift.wa;
            afterChange();
            return;
        }
        if (d.priceQuick !== undefined && d.id) {
            priceFromSheet(d.id, Number(d.priceQuick));
            refreshSheet();
            return;
        }
        if (d.rowMenu) {
            A.rowMenu = A.rowMenu === d.rowMenu ? null : d.rowMenu;
            renderTab({ keepScroll: true });
            return;
        }

        if (d.a && /^an-/.test(d.a) && await anClick(d)) return;
        if (d.a && /^ad-/.test(d.a) && await adClick(d)) return;
        if (d.a && /^sp-/.test(d.a) && await spClick(d)) return;
        if (d.a && /^iv-/.test(d.a) && await ivClick(d)) return;
        if (d.a && /^dl-/.test(d.a) && await dlClick(d)) return;
        if (d.a && /^py-/.test(d.a) && await pyClick(d)) return;
        if (d.a && /^se-/.test(d.a) && await seClick(d)) return;
        if (d.a && /^pd-/.test(d.a) && await pdClick(d)) return;
        if (d.a && /^mk-/.test(d.a) && await mktClick(d)) return;
        if (d.a && /^(offer|cust)-/.test(d.a) && await customersClick(d)) return;
        if (d.custKind) {
            A.custFilter.kind = d.custKind;
            $$("[data-cust-kind]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.custKind === d.custKind)));
            renderCustomers();
            return;
        }
        if (d.custMk) { toggleMarketing(d.custMk); return; }
        if (d.custWa) {
            const c = A.customers.find((x) => x.phone === d.custWa);
            if (c) window.open(ATHR.waLink(custWa(c), ""), "_blank", "noopener");
            return;
        }
        if ((d.custOffer || d.offerProduct || d.offerTpl !== undefined || d.offerEnds !== undefined || d.offerAud || d.offerKind) && offerOptionClick(d)) return;
        if (((d.a && /^fin-/.test(d.a)) || d.finEdit) && await financeClick(d)) return;
        if (((d.a && /^wa-/.test(d.a)) || d.waChat || d.waFilter || d.waCountry || d.waQ || d.waTpl || d.waAud || d.copyWa !== undefined) && await waClick(d)) return;
        if (((d.a && /^(asst|prof)-/.test(d.a)) || d.asstQ || d.asstAct || d.asstNo || d.custOpen || d.profSuggest) && await insightsClick(d)) return;
        if (((d.a && /^backup-/.test(d.a)) || d.bkGet || d.bkRestore || d.bkScope) && await backupClick(d)) return;
        if ((d.a && /^bulk-/.test(d.a)) || d.bpMode || d.bpPct !== undefined) { bulkClick(d); return; }
        if (((d.a && /^(xlsx-|import-|products-low|ai-|offer-ai$|reward-)/.test(d.a)) || d.aiDesc || d.custReward) && await v17Click(d)) return;
        if ((d.a && /^(coupon|restock|promo)-/.test(d.a)) || d.cpToggle || d.cpEdit || d.cpLink || d.cpMsg || d.restockSend || d.restockClear || d.restockAvail || d.favOffer) {
            await promoClick(d);
            return;
        }

        switch (d.a) {
            case "close": close(); return;
            case "mfa-enroll": await mfaEnroll(); return;
            case "mfa-require": await mfaRequire(d.on === "1"); return;
            case "retry": open(A.view); return;
            case "close-sheet": closeSheet(); return;
            case "preview": preview(); return;
            case "tpl-apply": applyTemplate(d.id); return;
            case "tpl-undo": undoTemplate(); return;
            case "tpl-preview": previewTemplate(d.id); return;
            case "gift-preview": preview(`${ATHR.base()}gift/?c=${ATHR.giftCode({ ...GIFT_SAMPLE, gender: d.gender || "" })}`); return;
            case "account": openAccount(); return;
            case "discard": discard(); return;
            case "publish": publish(); return;
            case "add-product": addProduct(); return;
            case "add-category":
                A.draft.categories.push({ id: crypto.randomUUID(), name: "", slug: "", description: "", image_url: "" });
                afterChange();
                setTimeout(() => { const inputs = $$('#admBody .lst input[data-bind^="categories."]'); inputs[inputs.length - 1]?.focus(); }, 30);
                return;
            case "add-color":
                cfg().colors.push({ id: ATHR.uid("c-"), name: "", hex: "#cccccc" });
                afterChange();
                return;
            case "ad-add": {
                const ad = cfg().ad;
                if (!Array.isArray(ad.more)) ad.more = [];
                const blank = {};
                ATHR.AD_FIELDS.forEach((k) => { blank[k] = ""; });
                ad.more.push({ ...blank, type: "image", bg: cfg().theme.primary || "#570418" });
                afterChange();
                setTimeout(() => { const cards = $$("#admBody .adm-card"); const last = cards[cards.length - 1]; if (last) last.scrollIntoView({ behavior: "smooth", block: "start" }); }, 40);
                return;
            }
            case "ad-move": {
                const i = Number(d.i), j = i + Number(d.dir);
                const n = 1 + (cfg().ad.more || []).length;
                if (j < 0 || j >= n) return;
                const a = adGet(i), b = adGet(j);
                adPut(i, b);
                adPut(j, a);
                afterChange();
                return;
            }
            case "ad-del": {
                const i = Number(d.i);
                const ad = cfg().ad;
                const more = Array.isArray(ad.more) ? ad.more : [];
                if (!more.length || !confirm(`تحذف الإعلان ${i + 1}؟`)) return;
                // حذف الأول: الثاني يصير مكانه
                if (i === 0) adPut(0, adGet(1));
                more.splice(i === 0 ? 0 : i - 1, 1);
                afterChange();
                toast("انحذف الإعلان");
                return;
            }
            case "reset-colors":
                ["primary", "hero", "bg", "text"].forEach((k) => { cfg().theme[k] = ATHR.template(cfg()).theme[k] || ATHR_DEFAULTS.theme[k]; });
                afterChange();
                return;
            case "signout":
                await sb.auth.signOut();
                ATHR.store.setAdmin(false);
                A.server = null;
                A.draft = null;
                A.orders = [];
                A.ordersLoaded = false;
                close();
                toast("تم تسجيل الخروج");
                return;
            case "orders-close": close(); return;
            case "orders-paste": openPaste(); return;
            case "orders-manual": openOrderForm(null); return;
            case "orders-sheet-close": closeOrderSheet(); return;
            case "paste-import": importPasted(); return;
            case "open-panel": location.hash = "#admin"; open("admin"); return;
            case "dash-open": A.book = "dash"; location.hash = "#orders"; open("orders"); return;
            case "ord-dates-clear": A.filter.from = ""; A.filter.to = ""; renderBook(); return;
            case "open-orders": A.book = "orders"; location.hash = "#orders"; open("orders"); return;
            case "open-customers": A.book = "customers"; location.hash = "#orders"; open("orders"); return;
            default: break;
        }

        if (d.copyText) { ATHR.store.copyText(d.copyText, "نُسخ الرابط"); return; }
        if (d.book) { A.book = d.book; renderBook(); return; }
        if (d.offersDays !== undefined) { A.offersDays = Number(d.offersDays); renderTab({ keepScroll: true }); return; }
        if (d.adP) { adState().p = d.adP; renderAds(); return; }
        if (d.adPlat) { adState().plat = d.adPlat; renderAds(); return; }
        if (d.anP) { anState().p = d.anP; renderAnalytics(); return; }
        if (d.anG) { anState().gran = d.anG; renderAnalytics(); return; }
        if (d.dashP) { dashState().p = d.dashP; renderDash(); return; }
        if (d.dashM) { dashState().metric = d.dashM; renderDash(); return; }
        if (d.orderPrint) { const o = A.orders.find((x) => x.id === d.orderPrint); if (o) { printOrder(o); logAdmin("طباعة طلب", o.order_no); } return; }
        if (d.days) { A.statsDays = Number(d.days); renderBook(); return; }
        if (d.reviewSet) { setReviewStatus(d.reviewSet, d.value); return; }
        if (d.reviewDel) { deleteReview(d.reviewDel); return; }
        if (d.orderReview) { const o = A.orders.find((x) => x.id === d.orderReview); if (o) window.open(customerWa(o, reviewRequestText(o)), "_blank", "noopener"); return; }
        if (d.edit) { editProduct(d.edit); return; }
        if (d.toggleVisible) {
            const p = A.draft.products.find((x) => x.id === d.toggleVisible);
            if (p) p.is_visible = !p.is_visible;
            afterChange();
            return;
        }
        if (d.copyProduct) {
            const i = A.draft.products.findIndex((x) => x.id === d.copyProduct);
            if (i < 0) return;
            const copy = ATHR.clone(A.draft.products[i]);
            copy.id = crypto.randomUUID();
            copy.slug = "";
            copy.name = `${copy.name} (نسخة)`;
            A.draft.products.splice(i + 1, 0, copy);
            afterChange();
            toast("نُسخ المنتج");
            return;
        }
        if (d.delProduct) {
            const p = A.draft.products.find((x) => x.id === d.delProduct);
            const pid = d.delProduct;
            if (p) {
                askConfirm(`حذف «${p.name || "المنتج"}»؟`).then((ok) => {
                    if (!ok) return;
                    A.draft.products = A.draft.products.filter((x) => x.id !== pid);
                    cfg().sales.bundles.forEach((b) => {
                        if (b.a === pid) b.a = "";
                        if (b.b === pid) b.b = "";
                    });
                    A.rowMenu = null;
                    afterChange();
                    toast("حُذف من المسودة. اضغط «نشر التغييرات» ليختفي من المتجر");
                });
            }
            return;
        }
        if (d.move) {
            const arr = getPath(d.move);
            if (Array.isArray(arr)) moveItem(arr, Number(d.i), Number(d.dir));
            afterChange();
            return;
        }
        if (d.del) {
            const arr = getPath(d.del);
            if (!Array.isArray(arr)) return;
            const item = arr[Number(d.i)];
            const label = d.del === "categories" ? `القسم «${item?.name || ""}»` : "هذا العنصر";
            const idx = Number(d.i), path = d.del;
            askConfirm(`حذف ${label}؟`).then((ok) => {
                if (!ok) return;
                const list = getPath(path);
                if (!Array.isArray(list) || list[idx] !== item) return;
                list.splice(idx, 1);
                if (path === "categories" && item) {
                    A.draft.products.forEach((p) => { if (p.category_id === item.id) p.category_id = null; });
                }
                if (path === "config.colors" && item) {
                    A.draft.products.forEach((p) => { if (p.color_id === item.id) p.color_id = ""; });
                }
                afterChange();
                if (path === "categories") toast("حُذف القسم من المسودة. اضغط «نشر التغييرات» ليختفي من المتجر");
            });
            return;
        }
        if (d.compAdd) {
            const p = A.draft.products.find((x) => x.id === d.compAdd);
            if (p) { if (!Array.isArray(p.components)) p.components = []; p.components.push({ id: "", qty: 1 }); afterChange({ sheet: true }); }
            return;
        }
        if (d.compDel) {
            const p = A.draft.products.find((x) => x.id === d.compDel);
            if (p && Array.isArray(p.components)) { p.components.splice(Number(d.i), 1); if (!p.components.length) p.components = null; afterChange({ sheet: true }); }
            return;
        }
        if (d.addItem) {
            const arr = getPath(d.addItem);
            const make = NEW_ITEM[d.addItem];
            if (Array.isArray(arr) && make) arr.push(make());
            afterChange();
            return;
        }
        if (d.clear) {
            setPath(d.clear, "");
            afterChange();
            return;
        }
        if (d.resetLogo !== undefined) {
            cfg().logo_url = ATHR_DEFAULTS.logo_url;
            afterChange();
            return;
        }
        if (d.mediaMove) {
            const p = A.draft.products.find((x) => x.id === d.mediaMove);
            if (!p) return;
            const images = p.media.filter((m) => m.type === "image");
            moveItem(images, Number(d.i), Number(d.dir));
            p.media = [...images, ...p.media.filter((m) => m.type === "video")];
            afterChange({ sheet: true });
            return;
        }
        if (d.mediaDel) {
            const p = A.draft.products.find((x) => x.id === d.mediaDel);
            if (!p) return;
            const images = p.media.filter((m) => m.type === "image");
            images.splice(Number(d.i), 1);
            p.media = [...images, ...p.media.filter((m) => m.type === "video")];
            afterChange({ sheet: true });
            return;
        }
        if (d.videoDel) {
            const p = A.draft.products.find((x) => x.id === d.videoDel);
            if (p) p.media = p.media.filter((m) => m.type !== "video");
            afterChange({ sheet: true });
            return;
        }
        if (d.reviewImgDel !== undefined) {
            const r = cfg().contact.reviews[Number(d.reviewImgDel)];
            if (r && r.images) r.images.splice(Number(d.n), 1);
            afterChange();
            return;
        }

        // ---------- orders ----------
        if (d.status) { A.filter.status = d.status; renderOrdersList(); return; }
        if (d.orderEdit) { openOrderForm(A.orders.find((o) => o.id === d.orderEdit)); return; }
        if (d.orderWa) { const o = A.orders.find((x) => x.id === d.orderWa); if (o) window.open(customerWa(o, ""), "_blank", "noopener"); return; }
        if (d.orderGiftCard) {
            const o = A.orders.find((x) => x.id === d.orderGiftCard);
            if (o && o.gift_phone) {
                const link = siteLink(ATHR.giftCardPath(o));
                const from = String(o.customer_name || "").trim();
                const text = ATHR.withLang("ar", () => ATHR.giftWhatsApp({ to: o.gift_name, from, msg: o.gift_message, occasion: o.gift_occasion, occasionText: o.gift_occasion_text, link, store: ATHR.storeName(cfg()), config: cfg() }));
                window.open(ATHR.waLink(ATHR.customerWhatsapp(o.gift_phone, o.country || "OM"), text), "_blank", "noopener");
            }
            return;
        }
        if (d.orderWaGift) { const o = A.orders.find((x) => x.id === d.orderWaGift); if (o && o.gift_phone) window.open(ATHR.waLink(ATHR.customerWhatsapp(o.gift_phone, o.country || "OM"), ""), "_blank", "noopener"); return; }
        if (d.orderPrep) {
            const o = A.orders.find((x) => x.id === d.orderPrep);
            if (!o) return;
            await updateOrderField(o.id, "status", "preparing");
            return;
        }
        if (d.orderRemind) { const o = A.orders.find((x) => x.id === d.orderRemind); if (o) window.open(customerWa(o, reminderText(o)), "_blank", "noopener"); return; }
        if (d.orderCopy) { const o = A.orders.find((x) => x.id === d.orderCopy); if (o) ATHR.store.copyText(orderText(o), "نُسخ الطلب"); return; }
        if (d.orderHide) { const o = A.orders.find((x) => x.id === d.orderHide); if (o) updateOrderField(o.id, "hidden", !o.hidden); return; }
        if (d.orderDelete) { await deleteOrder(d.orderDelete); return; }
    }

    function onSubmit(e) {
        e.preventDefault();
        if (waSubmit(e.target)) return;
        if (e.target.id === "loginForm") doLogin();
        if (e.target.id === "mfaForm") doMfaVerify();
        if (e.target.id === "mfaEnrollForm") mfaEnrollVerify();
        if (e.target.id === "passwordForm") changePassword(e.target);
        if (e.target.id === "orderForm") saveOrderForm(e.target);
        if (e.target.id === "couponForm") saveCoupon(e.target);
        if (e.target.id === "finForm") saveExpense(e.target);
    }

    // =====================================================
    // ACTIONS
    // =====================================================

    // =====================================================
    // v27 — سعر موحّد وخصومات: السعر الجديد والقديم لكل المنتجات أو جزء منها دفعة وحدة
    // السعر الجديد = اللي يدفعه الزبون (price) · السعر القديم = المشطوب (old_price)
    // =====================================================
    const BP_MODES = [
        ["set", "🏷️", "سعر جديد وقديم", "تكتب السعرين بنفسك"],
        ["pct", "٪", "خصم بالنسبة", "يحسب السعر الجديد من الأصلي"],
        ["adjust", "↕️", "زيادة أو تخفيض", "بمبلغ أو بنسبة على الكل"],
        ["end", "✖️", "إنهاء الخصم", "يرجع السعر الأصلي ويشيل الشطب"]
    ];
    const BP_PCTS = [10, 15, 20, 25, 30, 40, 50];

    function bpState() {
        if (!A.bulk) A.bulk = { mode: "set", scope: "all", cat: "", eq: "", visibleOnly: false, newPrice: "", oldPrice: "", noOld: false, pct: "", dir: "down", val: "", unit: "pct", round: "0" };
        return A.bulk;
    }
    const bpNum = (v) => (v === "" || v === null || v === undefined ? null : Number(ATHR.digits(String(v))));
    const bpDec = () => (Number.isInteger(Number(cfg().order.decimals)) ? Number(cfg().order.decimals) : 3);
    const bpFix = (v) => { const f = 10 ** bpDec(); return Math.round(v * f) / f; };
    const bpRound = (v, st) => { const step = Number(st.round) || 0; return bpFix(step ? Math.max(step, Math.round(v / step) * step) : v); };

    // المنتجات اللي بيشملها التعديل
    function bpTargets(st = bpState()) {
        const eq = bpNum(st.eq);
        return A.draft.products.filter((p) => {
            if (st.visibleOnly && !p.is_visible) return false;
            if (st.scope === "cat") return Boolean(st.cat) && p.category_id === st.cat;
            if (st.scope === "sale") return pctOf(p) > 0;
            if (st.scope === "nosale") return !pctOf(p);
            if (st.scope === "price") return eq !== null && Math.abs(Number(p.price) - eq) < 0.0005;
            return true;
        });
    }

    // السعر بعد التعديل لمنتج واحد: { price, old } أو null لو ما بيتغيّر
    function bpCompute(p, st = bpState()) {
        const price = Number(p.price) > 0 ? Number(p.price) : null;
        const old = pctOf(p) ? Number(p.old_price) : null;
        let np = price, no = old;
        if (st.mode === "set") {
            const a = bpNum(st.newPrice), b = bpNum(st.oldPrice);
            if (a === null && b === null && !st.noOld) return null;
            if (a !== null) { if (!(a > 0)) return null; np = bpRound(a, st); }
            if (st.noOld) no = null;
            else if (b !== null) no = b > 0 ? bpFix(b) : null;
        } else if (st.mode === "pct") {
            const pct = bpNum(st.pct);
            if (pct === null || !(pct > 0) || pct > 90 || !price) return null;
            const base = old || price;
            no = bpFix(base);
            np = bpRound(base * (1 - pct / 100), st);
        } else if (st.mode === "adjust") {
            const val = bpNum(st.val);
            if (val === null || !(val > 0) || !price) return null;
            const k = st.dir === "up" ? 1 : -1;
            const adj = (x) => (st.unit === "pct" ? x * (1 + (k * val) / 100) : x + k * val);
            np = adj(price);
            if (!(np > 0)) return { skip: true };
            np = bpRound(np, st);
            no = old ? bpRound(adj(old), st) : null;
        } else if (st.mode === "end") {
            if (!old) return null;
            np = bpFix(old);
            no = null;
        }
        if (!(np > 0)) return null;
        const dropped = no !== null && no <= np;   // السعر القديم لازم يكون أكبر من الجديد عشان يبان خصم
        if (dropped) no = null;
        if (np === price && no === old) return dropped ? { same: true, dropped } : null;
        return { price: np, old: no, dropped };
    }

    function bpPlan(st = bpState()) {
        const targets = bpTargets(st);
        const rows = [];
        let skipped = 0, dropped = 0;
        targets.forEach((p) => {
            const r = bpCompute(p, st);
            if (!r) return;
            if (r.skip) { skipped++; return; }
            if (r.dropped) dropped++;
            if (r.same) return;
            rows.push({ p, ...r });
        });
        return { targets, rows, skipped, dropped };
    }

    const bpPriceHTML = (price, old) => price > 0
        ? `<b>${money(price)}</b>${old ? ` <s>${money(old)}</s> <span class="tag sale">خصم ${Math.round((1 - price / old) * 100)}%</span>` : ""}`
        : `<span class="adm-muted">بدون سعر</span>`;

    function bpPreviewHTML() {
        const st = bpState();
        const plan = bpPlan(st);
        const n = plan.rows.length;
        const need = {
            set: "اكتب السعر الجديد أو القديم (أو الاثنين).",
            pct: "اختار نسبة الخصم.",
            adjust: "اكتب قيمة الزيادة أو التخفيض.",
            end: "ما فيه منتجات عليها خصم في اختيارك."
        }[st.mode];
        const head = plan.targets.length
            ? `<p class="bp-count">الاختيار يشمل <b>${plan.targets.length}</b> منتج${n ? ` · بيتغيّر سعر <b>${n}</b>` : ""}</p>`
            : `<p class="bp-count warn">ما فيه منتجات تطابق اختيارك.</p>`;
        const list = n ? `<ul class="bp-prev">${plan.rows.slice(0, 6).map((r) => `<li>
                <span class="bp-name">${esc(r.p.name || "منتج بدون اسم")}</span>
                <span class="bp-was">${bpPriceHTML(Number(r.p.price), pctOf(r.p) ? Number(r.p.old_price) : null)}</span>
                <span class="bp-arrow" aria-hidden="true">←</span>
                <span class="bp-now">${bpPriceHTML(r.price, r.old)}</span>
            </li>`).join("")}</ul>${n > 6 ? `<p class="adm-muted bp-more">و ${n - 6} منتج ثاني بنفس الطريقة.</p>` : ""}` : plan.targets.length ? `<p class="adm-muted">${need}</p>` : "";
        const warns = [
            plan.dropped ? `⚠️ ${plan.dropped} منتج السعر القديم فيه مو أكبر من الجديد، فبيختفي الشطب (بدون خصم).` : "",
            plan.skipped ? `⚠️ ${plan.skipped} منتج بيصير سعره صفر أو أقل، فما بيتغيّر.` : ""
        ].filter(Boolean).map((w) => `<p class="bp-warn">${w}</p>`).join("");
        return `${head}${list}${warns}
            <button class="ab ab-primary ab-block" type="button" data-a="bulk-apply"${n ? "" : " disabled"}>${n ? `تطبيق على ${n} منتج` : "تطبيق"}</button>`;
    }

    function bulkCard() {
        const st = bpState();
        const all = A.draft.products.length;
        const onSale = A.draft.products.filter((p) => pctOf(p) > 0).length;
        const cats = A.draft.categories.map((c) => [c.id, `${c.name || "قسم بدون اسم"} (${A.draft.products.filter((p) => p.category_id === c.id).length})`]);
        const opt = (v, l, cur) => `<option value="${esc(v)}"${String(cur) === String(v) ? " selected" : ""}>${esc(l)}</option>`;
        const numIn = (id, label, value, ph, help = "") => `<label class="af"><span>${label}</span><input class="ai" type="number" inputmode="decimal" step="0.001" min="0" id="${id}" value="${esc(value)}" placeholder="${esc(ph)}">${help ? `<small>${help}</small>` : ""}</label>`;
        let fields = "";
        if (st.mode === "set") {
            fields = `<div class="two">
                    ${numIn("bpNew", "السعر الجديد", st.newPrice, "فاضي = ما يتغيّر", "اللي يدفعه الزبون")}
                    ${st.noOld ? `<label class="af"><span>السعر القديم</span><input class="ai" disabled placeholder="بدون"><small>بدون شطب</small></label>` : numIn("bpOld", "السعر القديم", st.oldPrice, "فاضي = ما يتغيّر", "يظهر مشطوب فوق الجديد")}
                </div>
                <label class="fin-check"><input type="checkbox" id="bpNoOld"${st.noOld ? " checked" : ""}><span>شيل السعر القديم (بدون خصم)</span></label>`;
        } else if (st.mode === "pct") {
            fields = `${numIn("bpPct", "نسبة الخصم %", st.pct, "مثال: 20", "يُحسب من السعر الأصلي: السعر الأصلي يصير هو القديم المشطوب، والجديد بعد الخصم.")}
                <div class="pct-chips">${BP_PCTS.map((n) => `<button type="button" class="ab-mini${Number(st.pct) === n ? " on" : ""}" data-bp-pct="${n}">${n}%</button>`).join("")}</div>`;
        } else if (st.mode === "adjust") {
            fields = `<div class="bp-adj">
                    <label class="af"><span>النوع</span><select class="ai" id="bpDir">${opt("down", "تخفيض ⬇️", st.dir)}${opt("up", "زيادة ⬆️", st.dir)}</select></label>
                    ${numIn("bpVal", "القيمة", st.val, st.unit === "pct" ? "مثال: 10" : "مثال: 0.500")}
                    <label class="af"><span>بـ</span><select class="ai" id="bpUnit">${opt("pct", "نسبة %", st.unit)}${opt("amt", "مبلغ (ر.ع)", st.unit)}</select></label>
                </div>
                <small class="adm-muted">يتغيّر السعر الجديد والقديم مع بعض، فنسبة الخصم تبقى نفسها.</small>`;
        } else {
            fields = `<p class="adm-sentence">يرجع كل منتج عليه خصم لسعره الأصلي، ويختفي السعر المشطوب.</p>`;
        }
        const roundSel = st.mode === "end" ? "" : `<label class="af"><span>تقريب السعر الجديد</span><select class="ai" id="bpRound">${opt("0", "بدون تقريب", st.round)}${opt("0.05", "لأقرب 0.050", st.round)}${opt("0.1", "لأقرب 0.100", st.round)}${opt("0.5", "لأقرب 0.500", st.round)}${opt("1", "لأقرب 1 ر.ع", st.round)}</select></label>`;
        const undo = A.bulkUndo ? `<div class="bp-undo"><span>آخر تعديل: ${esc(A.bulkUndo.label)}</span><button class="ab ab-ghost ab-sm" type="button" data-a="bulk-undo">↩️ تراجع</button></div>` : "";
        return `<section class="adm-card bp" id="bulkBox">
            <h2>💰 سعر موحّد وخصومات</h2>
            <p class="adm-muted">غيّر السعر الجديد والقديم لكل المنتجات أو لقسم معيّن دفعة وحدة. تشوف النتيجة قبل التطبيق، وما يوصل للزبائن إلا بعد «نشر التغييرات».</p>
            <div class="bp-stats"><span><b>${all}</b> منتج</span><span><b>${onSale}</b> عليها خصم</span><span><b>${all - onSale}</b> بدون خصم</span></div>
            ${undo}
            <div class="bp-step"><h3><span>1</span> أي منتجات؟</h3>
                <label class="af"><span>المنتجات</span><select class="ai" id="bpScope">
                    ${opt("all", `كل المنتجات (${all})`, st.scope)}
                    ${cats.length ? opt("cat", "قسم معيّن", st.scope) : ""}
                    ${opt("sale", `اللي عليها خصم (${onSale})`, st.scope)}
                    ${opt("nosale", `اللي بدون خصم (${all - onSale})`, st.scope)}
                    ${opt("price", "اللي سعرها الحالي…", st.scope)}
                </select></label>
                ${st.scope === "cat" ? `<label class="af"><span>القسم</span><select class="ai" id="bpCat">${opt("", "اختار القسم", st.cat)}${cats.map(([v, l]) => opt(v, l, st.cat)).join("")}</select></label>` : ""}
                ${st.scope === "price" ? numIn("bpEq", "السعر الحالي (اللي يدفعه الزبون)", st.eq, "مثال: 3.500", "مثلاً: كل الأكواب اللي بـ 3.500 تصير بسعر ثاني.") : ""}
                <label class="fin-check"><input type="checkbox" id="bpVisible"${st.visibleOnly ? " checked" : ""}><span>الظاهرة في المتجر بس (بدون المخفية)</span></label>
            </div>
            <div class="bp-step"><h3><span>2</span> وش تبي تسوي؟</h3>
                <div class="bp-modes" role="radiogroup" aria-label="نوع التعديل">${BP_MODES.map(([id, ic, l, d]) => `<button type="button" class="bp-mode" role="radio" aria-checked="${st.mode === id}" data-bp-mode="${id}"><i aria-hidden="true">${ic}</i><b>${l}</b><small>${d}</small></button>`).join("")}</div>
                ${fields}
                ${roundSel}
            </div>
            <div class="bp-step"><h3><span>3</span> شوف النتيجة وطبّق</h3>
                <div id="bpPreview">${bpPreviewHTML()}</div>
            </div>
        </section>`;
    }

    // قراءة الحقول: الكتابة تحدّث المعاينة بس، والاختيارات تعيد رسم البطاقة
    function bulkInput(t, changed) {
        if (!t.closest || !t.closest("#bulkBox")) return false;
        const st = bpState();
        const map = { bpScope: "scope", bpCat: "cat", bpEq: "eq", bpNew: "newPrice", bpOld: "oldPrice", bpPct: "pct", bpDir: "dir", bpVal: "val", bpUnit: "unit", bpRound: "round" };
        if (t.id === "bpVisible") st.visibleOnly = t.checked;
        else if (t.id === "bpNoOld") st.noOld = t.checked;
        else if (map[t.id]) st[map[t.id]] = t.value;
        else return true;
        const redraw = t.tagName === "SELECT" || t.type === "checkbox";
        if (redraw) { if (changed) renderTab({ keepScroll: true }); return true; }
        // «change» يجي لما يطلع المؤشر من الخانة (مثلاً عند الضغط على «تطبيق»)، والمعاينة محدّثة من الكتابة أصلاً
        if (changed) return true;
        if (t.id === "bpPct") $$("#bulkBox [data-bp-pct]").forEach((b) => b.classList.toggle("on", Number(b.dataset.bpPct) === Number(t.value)));
        const box = $("#bpPreview");
        if (box) box.innerHTML = bpPreviewHTML();
        return true;
    }

    function bulkClick(d) {
        const st = bpState();
        if (d.bpMode) { st.mode = d.bpMode; renderTab({ keepScroll: true }); return; }
        if (d.bpPct !== undefined) { st.pct = d.bpPct; renderTab({ keepScroll: true }); return; }
        if (d.a === "bulk-undo") {
            const u = A.bulkUndo;
            if (!u) return;
            u.items.forEach(([id, price, old]) => { const p = A.draft.products.find((x) => x.id === id); if (p) { p.price = price; p.old_price = old; } });
            A.bulkUndo = null;
            afterChange();
            toast(`رجعت أسعار ${u.items.length} منتج`);
            return;
        }
        if (d.a === "bulk-apply") {
            const plan = bpPlan(st);
            const n = plan.rows.length;
            if (!n) return;
            const what = {
                set: "تغيير السعر",
                pct: `خصم ${Number(st.pct)}%`,
                adjust: `${st.dir === "up" ? "زيادة" : "تخفيض"} ${st.unit === "pct" ? `${Number(st.val)}%` : money(Number(st.val))}`,
                end: "إنهاء الخصم"
            }[st.mode];
            if (!confirm(`${what} على ${n} منتج؟\nتقدر تتراجع قبل «نشر التغييرات».`)) return;
            A.bulkUndo = { label: `${what} (${n} منتج)`, items: plan.rows.map((r) => [r.p.id, r.p.price, r.p.old_price ?? null]) };
            plan.rows.forEach((r) => { r.p.price = r.price; r.p.old_price = r.old; });
            if (st.mode === "set") { st.newPrice = ""; st.oldPrice = ""; }
            afterChange();
            toast(`✓ ${what} على ${n} منتج. لا تنسى «نشر التغييرات»`);
        }
    }

    function discard() {
        if (!confirm("تجاهل كل التعديلات غير المنشورة والرجوع لآخر نسخة منشورة؟")) return;
        A.draft = ATHR.clone(A.server);
        A.errors = [];
        A.prevTheme = null;
        storage.del(DRAFT_KEY);
        renderTab();
        renderStatus();
        toast("رجعت لآخر نسخة منشورة");
    }

    function preview(path, config) {
        const data = {
            config: config || A.draft.config,
            categories: A.draft.categories.map((c, i) => ({ ...c, sort_order: i + 1 })),
            products: A.draft.products.map((p, i) => ({ ...p, sort_order: i + 1 }))
        };
        const el = $("#adm");
        el.hidden = true;
        el.innerHTML = "";
        document.body.classList.remove("locked");
        A.view = null;
        ATHR.store.preview(data, path);
    }

    function openAccount() {
        openSheet(`
            <div class="adm-sheet-head"><h2>الحساب</h2><button class="adm-icon" type="button" data-a="close-sheet" aria-label="إغلاق">×</button></div>
            <form class="af-stack" id="passwordForm" novalidate>
                <h3>تغيير كلمة المرور</h3>
                <label class="af"><span>كلمة المرور الجديدة</span><input class="ai" id="newPassword" type="password" autocomplete="new-password" dir="ltr"><small>12 خانة على الأقل، حروف إنجليزية وأرقام، ولا تستعملها في أي موقع ثاني.</small></label>
                <label class="af"><span>تأكيد كلمة المرور</span><input class="ai" id="confirmPassword" type="password" autocomplete="new-password" dir="ltr"></label>
                <p class="adm-error" id="passwordMsg" role="alert"></p>
                <button class="ab ab-primary" type="submit" id="savePassword">حفظ كلمة المرور</button>
            </form>
            <hr>
            <div class="af-stack" id="mfaBox"></div>
            <hr>
            <div class="af-stack" id="securityLog"></div>
            <hr>
            <div class="af-stack">
                <button class="ab ab-ghost" type="button" data-a="open-orders">دفتر الطلبيات</button>
                <button class="ab ab-ghost danger" type="button" data-a="signout">تسجيل الخروج</button>
            </div>`);
        renderMfaBox();
        renderSecurityLog();
    }

    // آخر أحداث الأمان المسجلة في الخادم: محاولات دخول فاشلة، وتجاوز حدود المحاولات
    async function renderSecurityLog() {
        const box = $("#securityLog");
        if (!box) return;
        const names = { login_failed: "محاولة دخول فاشلة", rate_limit: "محاولات كثيرة أوقفها الخادم", lookup_locked: "قفل بحث برقم جوال بعد محاولات خاطئة" };
        let list = null;
        try {
            const r = await sb.rpc("security_recent");
            if (r.error) throw r.error;
            list = r.data || [];
        } catch { box.innerHTML = `<h3>🛡️ سجل الأمان</h3><p class="adm-muted">تعذّر تحميل السجل.</p>`; return; }
        const when = (at) => { try { return new Date(at).toLocaleString("ar-OM", { timeZone: "Asia/Muscat", dateStyle: "short", timeStyle: "short" }); } catch { return ""; } };
        box.innerHTML = `<h3>🛡️ سجل الأمان</h3>${list.length
            ? list.slice(0, 20).map((e) => `<p class="adm-muted">${esc(when(e.at))} · ${esc(names[e.kind] || e.kind)}${e.ip ? ` · <span dir="ltr">${esc(e.ip)}</span>` : ""}</p>`).join("")
            : `<p class="adm-muted">لا توجد محاولات مشبوهة مسجلة.</p>`}`;
    }

    async function renderMfaBox() {
        const box = $("#mfaBox");
        if (!box) return;
        box.innerHTML = `<h3>🔐 المصادقة الثنائية</h3><p class="adm-muted">جاري التحقق...</p>`;
        let st = null;
        try {
            const r = await sb.rpc("security_status");
            if (r.error) throw r.error;
            st = r.data;
        } catch { box.innerHTML = `<h3>🔐 المصادقة الثنائية</h3><p class="adm-error">تعذّر قراءة حالة الأمان.</p>`; return; }
        if (!st.has_factor) {
            box.innerHTML = `<h3>🔐 المصادقة الثنائية</h3><p class="adm-muted">حماية إضافية: رمز من تطبيق المصادقة في جوالك مع كلمة المرور. مجانية، ولا تُفعَّل إلا بعد تأكيدك.</p>
                <button class="ab ab-primary" type="button" data-a="mfa-enroll">تفعيل المصادقة الثنائية</button>`;
            return;
        }
        const on = Boolean(st.mfa_required);
        box.innerHTML = `<h3>🔐 المصادقة الثنائية</h3>
            <p class="adm-muted">${on ? "✅ إلزامية: الخادم يرفض أي دخول بدون الرمز." : "✅ عامل التحقق مفعّل، لكن الرمز غير إلزامي بعد."}</p>
            ${st.aal === "aal2"
                ? `<button class="ab ${on ? "ab-ghost" : "ab-primary"}" type="button" data-a="mfa-require" data-on="${on ? "0" : "1"}">${on ? "جعلها اختيارية" : "إلزام الرمز عند كل دخول"}</button>`
                : `<p class="adm-note">لتفعيل الإلزام: سجّل الخروج ثم ادخل وأدخل الرمز، وارجع هنا.</p>`}
            <p class="adm-note">لو ضاع جوالك والرمز إلزامي، تُلغى الحماية من لوحة Supabase (SQL): <code dir="ltr">update admin_users set mfa_required=false;</code></p>`;
    }

    async function mfaEnroll() {
        const box = $("#mfaBox");
        try {
            const { data: cur } = await sb.auth.mfa.listFactors();
            for (const f of ((cur && cur.all) || []).filter((x) => x.status === "unverified")) await sb.auth.mfa.unenroll({ factorId: f.id });
            const { data, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: `ROA ${new Date().toISOString().slice(0, 10)}` });
            if (error) throw error;
            A.mfaFactor = data.id;
            box.innerHTML = `<h3>🔐 تفعيل المصادقة الثنائية</h3>
                <form class="af-stack" id="mfaEnrollForm" novalidate>
                    <p class="adm-muted">1) افتح تطبيق المصادقة وأضف حساباً جديداً. 2) امسح الرمز، أو اكتب المفتاح يدوياً. 3) اكتب الرمز الظاهر في التطبيق.</p>
                    <img src="${esc(data.totp.qr_code)}" alt="رمز QR" style="width:190px;height:190px;background:#fff;padding:6px;border-radius:8px;align-self:center">
                    <p class="adm-note" dir="ltr" style="word-break:break-all">${esc(data.totp.secret)}</p>
                    <label class="af"><span>الرمز (6 أرقام)</span><input class="ai" id="mfaEnrollCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" dir="ltr"></label>
                    <p class="adm-error" id="mfaEnrollMsg" role="alert"></p>
                    <button class="ab ab-primary" type="submit">تأكيد وتفعيل</button>
                </form>`;
        } catch { toast("تعذّر بدء التفعيل. تأكد من الإنترنت وحاول ثانية."); renderMfaBox(); }
    }
    async function mfaEnrollVerify() {
        const code = ($("#mfaEnrollCode").value || "").replace(/\D/g, ""), msg = $("#mfaEnrollMsg");
        if (code.length !== 6) { msg.textContent = "اكتب الرمز المكوّن من 6 أرقام."; return; }
        const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: A.mfaFactor, code });
        if (error) { msg.textContent = "الرمز غير صحيح. اكتب الرمز الحالي من التطبيق."; return; }
        logAdmin("أمان: تفعيل المصادقة الثنائية", "عامل TOTP", "");
        toast("تم تفعيل المصادقة الثنائية ✓");
        renderMfaBox();
    }
    async function mfaRequire(on) {
        const ok = await askConfirm(on ? "سيطلب الخادم الرمز عند كل دخول. تأكد أن تطبيق المصادقة يعمل على جوالك قبل المتابعة." : "ستعود المصادقة اختيارية (أقل أماناً). متأكد؟", on ? "إلزام" : "اختيارية");
        if (!ok) return;
        const { error } = await sb.rpc("security_mfa_set", { p_on: on });
        if (error) { toast(/mfa_session_required/.test(error.message) ? "ادخل بالرمز أولاً ثم أعد المحاولة" : "تعذّر تغيير الإعداد"); return; }
        toast(on ? "أصبحت المصادقة إلزامية ✓" : "أصبحت اختيارية");
        renderMfaBox();
    }

    async function changePassword(form) {
        const pass = $("#newPassword", form).value;
        const confirmPass = $("#confirmPassword", form).value;
        const msg = $("#passwordMsg", form);
        msg.classList.remove("ok");
        if (pass.length < 12 || !/[A-Za-z]/.test(pass) || !/\d/.test(pass)) { msg.textContent = "كلمة المرور يجب أن تكون 12 خانة على الأقل، وفيها حروف إنجليزية وأرقام."; return; }
        if (pass !== confirmPass) { msg.textContent = "كلمتا المرور غير متطابقتين."; return; }
        const btn = $("#savePassword", form);
        btn.disabled = true;
        btn.textContent = "جاري الحفظ...";
        const { error } = await sb.auth.updateUser({ password: pass });
        btn.disabled = false;
        btn.textContent = "حفظ كلمة المرور";
        if (error) {
            msg.textContent = /different/i.test(error.message) ? "اختر كلمة مرور مختلفة عن الحالية." : "تعذر تغيير كلمة المرور. سجّل الخروج وادخل مرة أخرى ثم حاول.";
            return;
        }
        msg.textContent = "تم تغيير كلمة المرور ✅";
        msg.classList.add("ok");
        form.reset();
    }

    // =====================================================
    // VALIDATION & PUBLISH
    // =====================================================

    function validate() {
        const c = cfg();
        const errors = [];
        const add = (tab, msg) => errors.push({ tab, msg });
        const num = (v) => typeof v === "number" && Number.isFinite(v);

        const tr = c.tracking || {};
        if (String(tr.meta_pixel || "").trim() && !ATHR.metaPixelId(tr.meta_pixel)) add("ads", "رقم Meta Pixel غير صحيح: أرقام فقط (15–16 رقماً تقريباً).");
        if (String(tr.tiktok_pixel || "").trim() && !ATHR.tiktokPixelId(tr.tiktok_pixel)) add("ads", "رقم TikTok Pixel غير صحيح: حروف إنجليزية وأرقام فقط.");
        if (String(tr.ga4_id || "").trim() && !ATHR.ga4Id(tr.ga4_id)) add("ads", "رقم GA4 غير صحيح: يبدأ بـ G- ثم حروف وأرقام.");
        if (String(tr.gtm_id || "").trim() && !ATHR.gtmId(tr.gtm_id)) add("ads", "رقم Tag Manager غير صحيح: يبدأ بـ GTM- ثم حروف وأرقام.");
        if (!/[\p{L}]/u.test(String(c.name || ""))) add("look", "اكتب اسم المتجر (يظهر في جوجل ورسائل واتساب). لإخفائه من أعلى المتجر أوقف «إظهار اسم المتجر بجانب الشعار».");
        if (!ATHR.isValidWhatsapp(c.order.whatsapp)) add("order", "رقم واتساب غير صحيح.");
        if (!String(c.order.currency || "").trim()) add("order", "رمز العملة فارغ.");
        if (c.order.free_enabled && !(num(c.order.free_min) && c.order.free_min > 0)) add("order", "حد التوصيل المجاني غير صحيح.");
        if (!(Number.isInteger(c.order.max_qty) && c.order.max_qty >= 1 && c.order.max_qty <= 99)) add("order", "أقصى كمية يجب أن تكون بين 1 و99.");
        const deliveries = c.order.delivery.filter((d) => d.enabled);
        if (!deliveries.length) add("order", "لا توجد طريقة توصيل مفعّلة.");
        deliveries.forEach((d, i) => {
            if (!String(d.name || "").trim()) add("order", `طريقة توصيل مفعّلة بلا اسم (${i + 1}).`);
            if (!(num(d.price) && d.price >= 0)) add("order", `سعر توصيل غير صحيح في «${d.name || i + 1}».`);
        });
        deliveries.forEach((d) => {
            if (d.pricing === "per_kg" && !(num(d.price) && d.price > 0)) add("order", `سعر الكيلو غير صحيح في «${d.name || "طريقة توصيل"}».`);
            if (Array.isArray(d.countries) && !d.countries.length) add("order", `«${d.name || "طريقة توصيل"}» غير متاحة لأي دولة.`);
        });
        ATHR.countries(c).filter((x) => x.enabled).forEach((x) => {
            if (!ATHR.deliveriesFor(c, x.code).length) add("order", `لا توجد طريقة توصيل مفعّلة لـ${x.name}.`);
            if (!ATHR.paymentsFor(c, x.code).length) add("order", `لا توجد طريقة دفع مفعّلة لـ${x.name}.`);
        });
        c.order.countries.forEach((x) => {
            if (x.code !== "OM" && x.enabled !== false && !(Number(x.rate) > 0) && !ATHR.liveRates(c)) add("order", `سعر صرف ${x.name} غير صحيح.`);
        });
        const payments = c.order.payments.filter((p) => p.enabled);
        if (!payments.length) add("order", "لا توجد طريقة دفع مفعّلة.");
        payments.forEach((p, i) => {
            if (!String(p.name || "").trim()) add("order", `طريقة دفع مفعّلة بلا اسم (${i + 1}).`);
            if (p.type === "online" && !ATHR.isUrl(p.link)) add("order", `الدفع الإلكتروني «${p.name || ""}» مفعّل بدون رابط صحيح.`);
        });

        if (c.ad.show) {
            const slides = ATHR.adSlides(c);
            slides.forEach((x, i) => {
                if (!ATHR.adOn(x)) return; // المخفي ما يظهر للزبون، فلا نوقف النشر بسببه
                const who = slides.length > 1 ? `الإعلان ${i + 1}` : "الإعلان";
                if (x.type === "image" && !x.image_url) add("ad", `${who} مفعّل بدون صورة.`);
                if (x.type === "video" && !x.video_url) add("ad", `${who} مفعّل بدون فيديو.`);
                if (x.type === "text" && !String(x.title || x.text || "").trim()) add("ad", `${who} مفعّل بدون نص.`);
                if (i > 0 && x.link && !ATHR.isSafeLink(x.link)) add("ad", `رابط ${who} غير صحيح.`);
            });
        }
        if (c.ad.link && !ATHR.isSafeLink(c.ad.link)) add("ad", "رابط الإعلان غير صحيح.");
        if (c.contact.share_url && !ATHR.isUrl(c.contact.share_url)) add("contact", "رابط المتجر للمشاركة غير صحيح.");
        A.draft.products.forEach((p) => {
            if (p.video_url && !ATHR.isUrl(p.video_url)) add("products", `رابط الفيديو الخارجي غير صحيح في «${p.name || "منتج"}».`);
        });
        c.texts.socials.forEach((s) => {
            if (!String(s.name || "").trim() || !ATHR.isUrl(s.url)) add("texts", `رابط تواصل اجتماعي غير صحيح${s.name ? ` («${s.name}»)` : ""}.`);
        });

        A.draft.products.filter((p) => Array.isArray(p.components) && p.components.length).forEach((p) => {
            const label = p.name || "منتج بدون اسم";
            const ids = p.components.map((x) => x.id);
            if (ids.some((id) => !id)) add("products", `${label}: في الباقة مكوّن بدون منتج.`);
            if (new Set(ids).size !== ids.length) add("products", `${label}: منتج مكرر داخل الباقة.`);
            p.components.forEach((x) => {
                const comp = A.draft.products.find((q) => q.id === x.id);
                if (x.id && !comp) add("products", `${label}: مكوّن محذوف.`);
                else if (comp && x.id === p.id) add("products", `${label}: الباقة لا تحتوي نفسها.`);
                else if (comp && comp.is_visible === false) add("products", `${label}: المكوّن «${comp.name}» مخفي، أظهره أو أزله.`);
                else if (comp && Array.isArray(comp.components) && comp.components.length) add("products", `${label}: المكوّن «${comp.name}» باقة أيضاً، غير مسموح.`);
                if (!(Number(x.qty) >= 1)) add("products", `${label}: كمية مكوّن غير صحيحة.`);
            });
        });
        (c.sales.offers || []).filter((o) => o.enabled).forEach((o, i) => {
            const n = `العرض ${i + 1}`;
            if (o.type === "multi") {
                if (!(Number.isInteger(o.qty) && o.qty >= 2 && o.qty <= 20)) add("offers", `${n}: عدد القطع من 2 إلى 20.`);
                if (!(Number(o.price) >= 0) || o.price === "" || o.price === null) add("offers", `${n}: اكتب السعر الخاص.`);
            } else if (o.type === "spend") {
                if (!(Number(o.min_total) > 0)) add("offers", `${n}: اكتب المبلغ المطلوب.`);
                if (!(Number(o.pct) >= 1 && Number(o.pct) <= 90)) add("offers", `${n}: نسبة الخصم من 1 إلى 90.`);
            } else add("offers", `${n}: اختر نوع العرض.`);
            if (!String(o.name || "").trim()) add("offers", `${n}: اكتب اسماً يظهر للزبون.`);
            if (o.starts && o.ends && o.starts > o.ends) add("offers", `${n}: تاريخ البداية بعد النهاية.`);
        });
        c.sales.bundles.filter((b) => b.enabled).forEach((b, i) => {
            if (!b.a || !b.b) add("offers", `الباقة ${i + 1} ينقصها منتج.`);
            else if (b.a === b.b) add("offers", `الباقة ${i + 1}: المنتجان متطابقان.`);
            else if (!A.draft.products.some((p) => p.id === b.a) || !A.draft.products.some((p) => p.id === b.b)) add("offers", `الباقة ${i + 1} فيها منتج محذوف.`);
            if (!(Number.isInteger(b.pct) && b.pct >= 1 && b.pct <= 90)) add("offers", `نسبة خصم الباقة ${i + 1} يجب أن تكون من 1 إلى 90.`);
            if (b.starts && b.ends && b.starts > b.ends) add("offers", `الباقة ${i + 1}: تاريخ البداية بعد النهاية.`);
        });

        if (c.sales.volume && c.sales.volume.enabled) {
            const tiers = c.sales.volume.tiers || [];
            if (!tiers.length) add("offers", "خصم الكمية مفعّل بدون شرائح.");
            tiers.forEach((t, i) => {
                if (!(Number.isInteger(t.min) && t.min >= 2 && t.min <= 50)) add("offers", `شريحة خصم الكمية ${i + 1}: عدد القطع يجب أن يكون من 2 إلى 50.`);
                if (!(Number.isInteger(t.pct) && t.pct >= 1 && t.pct <= 90)) add("offers", `شريحة خصم الكمية ${i + 1}: النسبة يجب أن تكون من 1 إلى 90.`);
            });
            const mins = tiers.map((t) => t.min);
            if (new Set(mins).size !== mins.length) add("offers", "شرائح خصم الكمية فيها عدد قطع مكرر.");
        }
        if (c.seo && c.seo.google_verification && !/^[A-Za-z0-9_-]{10,100}$/.test(String(c.seo.google_verification).trim().replace(/^.*content=["']?([^"'\s>]+).*$/i, "$1"))) {
            add("contact", "رمز التحقق من جوجل غير صحيح. انسخ الرمز فقط أو وسم meta كاملاً.");
        }
        c.contact.reviews.forEach((r, i) => {
            if (!String(r.text || "").trim()) add("contact", `الرأي ${i + 1} بدون نص.`);
        });
        A.draft.categories.forEach((cat, i) => { if (!String(cat.name || "").trim()) add("catalog", `القسم ${i + 1} بلا اسم.`); });
        c.colors.forEach((col, i) => { if (!String(col.name || "").trim()) add("catalog", `اللون ${i + 1} بلا اسم.`); });

        A.draft.products.forEach((p, i) => {
            const label = p.name ? `«${p.name}»` : `المنتج ${i + 1}`;
            if (!String(p.name || "").trim()) add("products", `${label} بلا اسم.`);
            if (!(num(p.price) && p.price > 0)) add("products", `${label}: السعر يجب أن يزيد على صفر.`);
            if (p.weight_g !== null && p.weight_g !== undefined && !(num(p.weight_g) && p.weight_g > 0 && p.weight_g <= 50000)) add("products", `${label}: الوزن غير صحيح.`);
            if (p.old_price !== null && p.old_price !== undefined && !(num(p.old_price) && p.old_price > (p.price || 0))) {
                add("products", `${label}: راجع الخصم، السعر الأصلي يجب أن يكون أكبر من السعر بعد الخصم.`);
            }
        });
        return errors;
    }

    // دمج ثلاثي: ما غيّرته أنت (المسودة مقابل الأصل) يُطبَّق فوق أحدث نسخة على الخادم
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    function mergeValue(base, mine, theirs) {
        if (same(mine, base)) return ATHR.clone(theirs === undefined ? mine : theirs);
        if (ATHR.isPlainObject(base) && ATHR.isPlainObject(mine) && ATHR.isPlainObject(theirs)) {
            const out = {};
            new Set([...Object.keys(base), ...Object.keys(mine), ...Object.keys(theirs)]).forEach((k) => {
                const v = mergeValue(base[k], mine[k], theirs[k]);
                if (v !== undefined) out[k] = v;
            });
            return out;
        }
        return ATHR.clone(mine);
    }
    function mergeRows(baseRows, mineRows, theirRows) {
        const byId = (rows) => new Map(rows.map((r) => [r.id, r]));
        const b = byId(baseRows);
        const t = byId(theirRows);
        const mineIds = new Set(mineRows.map((r) => r.id));
        const merged = mineRows.map((row) => (b.has(row.id) && t.has(row.id) ? mergeValue(b.get(row.id), row, t.get(row.id)) : row));
        // ما أُضيف من مكان آخر يبقى
        theirRows.forEach((r) => { if (!b.has(r.id) && !mineIds.has(r.id)) merged.push(ATHR.clone(r)); });
        return merged;
    }
    function mergeDraft(base, mine, theirs) {
        return {
            config: ATHR.fullConfig(mergeValue(base.config, mine.config, theirs.config)),
            categories: mergeRows(base.categories, mine.categories, theirs.categories),
            products: mergeRows(base.products, mine.products, theirs.products)
        };
    }

    async function publish() {
        if (A.busy) return;
        A.errors = validate();
        if (A.errors.length) {
            A.tab = A.errors[0].tab;
            renderPanel();
            toast("لم يتم النشر، راجع الأخطاء");
            return;
        }
        A.busy = true;
        renderStatus();
        busyMessage("جاري النشر...");

        // إن تغيّر المتجر من مكان آخر بعد فتح اللوحة: ندمج تعديلاتك فقط فوق النسخة الأحدث
        try {
            const { data: fresh } = await sb.from("store_settings").select("updated_at").eq("id", 1).maybeSingle();
            const freshTime = Date.parse(fresh?.updated_at || "") || 0;
            if (A.serverUpdated && freshTime > A.serverUpdated) {
                const base = A.server;
                await loadServer();
                A.draft = mergeDraft(base, A.draft, A.server);
            }
        } catch (error) {
            console.warn("freshness check skipped", error);
        }

        const draft = A.draft;
        const server = A.server;

        try {
            // 1) الإعدادات
            draft.config.order.whatsapp = ATHR.normalizePhone(draft.config.order.whatsapp);
            const cfgRes = await sb.from("store_settings").update({ config: draft.config }).eq("id", 1).select("id");
            if (cfgRes.error) throw cfgRes.error;
            if (!cfgRes.data || !cfgRes.data.length) throw new Error("no-permission");

            // 2) الأقسام
            const catTaken = new Set([...draft.categories, ...server.categories].map((c) => c.slug).filter(Boolean));
            const catRows = draft.categories.map((c, i) => {
                let slug = c.slug;
                if (!slug) {
                    slug = ATHR.uniqueSlug(ATHR.slugify(c.name) || `cat-${c.id.slice(0, 8)}`, catTaken);
                    catTaken.add(slug);
                }
                return {
                    id: c.id,
                    name: c.name.trim(),
                    name_en: null,
                    description_en: null,
                    slug,
                    image_url: c.image_url || null,
                    description: String(c.description || "").trim() || null,
                    sort_order: i + 1
                };
            });
            draft.categories.forEach((c, i) => { c.slug = catRows[i].slug; });
            if (catRows.length) {
                const r = await sb.from("categories").upsert(catRows, { onConflict: "id" });
                if (r.error) throw r.error;
            }
            const goneCats = server.categories.filter((c) => !draft.categories.some((x) => x.id === c.id)).map((c) => c.id);
            if (goneCats.length) {
                const r = await sb.from("categories").delete().in("id", goneCats);
                if (r.error) throw r.error;
            }

            // 3) المنتجات
            busyMessage("جاري نشر المنتجات...");
            const slugTaken = new Set([...draft.products, ...server.products].map((p) => p.slug).filter(Boolean));
            draft.products.forEach((p) => {
                if (p.slug) return;
                p.slug = ATHR.uniqueSlug(ATHR.productSlugBase(p, draft.config) || `p-${p.id.slice(0, 8)}`, slugTaken);
                slugTaken.add(p.slug);
            });
            // المخزون يتغيّر مع كل طلب: نأخذ آخر كمية من الخادم إلا إذا عدّلتها أنت في المسودة
            let freshStock = new Map();
            try {
                const fr = await sb.from("products").select("id,stock,is_available");
                if (!fr.error) freshStock = new Map((fr.data || []).map((x) => [x.id, x]));
            } catch { /* نكمل بالمسودة */ }
            draft.products.forEach((p) => {
                const before = server.products.find((x) => x.id === p.id);
                const now = freshStock.get(p.id);
                if (!before || !now) return;
                const mineStock = ATHR.stockOf(p);
                if (mineStock === ATHR.stockOf(before)) p.stock = now.stock === null ? null : Number(now.stock);
                if (ATHR.stockOf(p) !== null) p.is_available = ATHR.stockOf(p) > 0;
                else if ((p.is_available !== false) === (before.is_available !== false)) p.is_available = now.is_available !== false;
            });
            const prodRows = draft.products.map((p, i) => ({
                id: p.id,
                name: p.name.trim(),
                name_en: null,
                description_en: null,
                slug: p.slug,
                price: Number(p.price),
                old_price: p.old_price === null || p.old_price === undefined ? null : Number(p.old_price),
                category_id: p.category_id || null,
                image_url: p.image_url || null,
                is_available: p.is_available !== false,
                is_visible: p.is_visible !== false,
                is_best_seller: p.is_best_seller === true,
                is_new_arrival: p.is_new_arrival === true,
                description: p.description || null,
                color_id: p.color_id || null,
                video_url: p.video_url || null,
                weight_g: Number(p.weight_g) > 0 ? Math.round(Number(p.weight_g)) : null,
                stock: ATHR.stockOf(p),
                components: Array.isArray(p.components) && p.components.length ? p.components.filter((c) => c.id).map((c) => ({ id: c.id, qty: Math.max(1, Math.floor(Number(c.qty) || 1)) })) : null,
                sort_order: i + 1
            }));
            for (let i = 0; i < prodRows.length; i += 100) {
                const r = await sb.from("products").upsert(prodRows.slice(i, i + 100), { onConflict: "id" });
                if (r.error) throw r.error;
            }
            const goneProducts = server.products.filter((p) => !draft.products.some((x) => x.id === p.id)).map((p) => p.id);
            if (goneProducts.length) {
                const r = await sb.from("products").delete().in("id", goneProducts);
                if (r.error) throw r.error;
            }

            // 4) الصور والفيديو الإضافية
            busyMessage("جاري نشر الصور...");
            for (const p of draft.products) {
                const before = server.products.find((x) => x.id === p.id);
                if (before && JSON.stringify(before.media) === JSON.stringify(p.media)) continue;
                const del = await sb.from("product_media").delete().eq("product_id", p.id);
                if (del.error) throw del.error;
                if (p.media.length) {
                    const rows = p.media.map((m, i) => ({ product_id: p.id, media_type: m.type, media_url: m.url, sort_order: i }));
                    const ins = await sb.from("product_media").insert(rows);
                    if (ins.error) throw ins.error;
                }
            }

            A.server = ATHR.clone(draft);
            A.errors = [];
            storage.del(DRAFT_KEY);
            busyMessage("");
            logAdmin("نشر تغييرات المتجر");
            toast("نُشرت التغييرات ✅ تظهر للزبائن فوراً، وفي جوجل خلال ساعة");
            ATHR.store.reload().catch(() => {});
        } catch (error) {
            console.error("Publish error:", error);
            busyMessage("");
            const msg = String(error && error.message || "");
            toast(msg === "no-permission" || /row-level security/i.test(msg)
                ? "ليس لديك صلاحية النشر. سجّل الدخول مرة أخرى."
                : "تعذر النشر. تأكد من الإنترنت وحاول مرة أخرى، تعديلاتك محفوظة على جوالك.");
        } finally {
            A.busy = false;
            renderTab({ keepScroll: true });
            renderStatus();
        }
    }

    // =====================================================
    // ORDERS BOOK
    // =====================================================

    const STATUS_AR = { new: "جديد", preparing: "جاري التجهيز", delivered: "تم التسليم" };

    async function openOrders() {
        root().innerHTML = `<div class="adm-loading">جاري تحميل الطلبات...</div>`;
        try {
            if (!A.server) await loadServer();
            if (!A.draft) restoreDraft();
            await loadOrders();
        } catch (error) {
            console.error(error);
            root().innerHTML = `<div class="adm-loading"><p>تعذر تحميل الطلبات. تأكد من الإنترنت.</p><button class="ab ab-primary" data-a="retry">إعادة المحاولة</button> <button class="ab ab-ghost" data-a="close">إغلاق</button></div>`;
            return;
        }
        renderBook();
    }

    async function loadOrders() {
        const { data, error } = await sb.from("orders").select("*").order("ordered_at", { ascending: false }).limit(1000);
        if (error) throw error;
        A.orders = data || [];
        A.ordersLoaded = true;
    }

    // فحص جاهزية SEO من بيانات المتجر الفعلية (بدون أرقام وهمية)
    function seoHealthCard() {
        const prods = (A.draft ? A.draft.products : []).filter((p) => p.is_visible !== false);
        const cats = A.draft ? A.draft.categories : [];
        const clean = (x) => String(x || "").replace(/\s+/g, " ").trim();
        const short = prods.filter((p) => clean(p.description).length < 60);
        const noImg = prods.filter((p) => !p.image_url);
        const catShort = cats.filter((c) => clean(c.description).length < 40);
        const byDesc = new Map();
        prods.forEach((p) => { const k = clean(p.description); if (k.length >= 20) byDesc.set(k, (byDesc.get(k) || []).concat(p)); });
        const sameDesc = Array.from(byDesc.values()).filter((g) => g.length > 1);
        const byName = new Map();
        prods.forEach((p) => { const k = clean(p.name); byName.set(k, (byName.get(k) || []).concat(p)); });
        const sameName = Array.from(byName.values()).filter((g) => g.length > 1);
        const seo = cfg().seo || {};
        const verified = Boolean(String(seo.google_verification || "").trim());
        const row = (ok, label, names) => `<li class="${ok ? "ok" : "warn"}"><span aria-hidden="true">${ok ? "✅" : "⚠️"}</span><span>${label}${!ok && names && names.length ? `<small class="adm-muted"> · ${names.slice(0, 6).map((x) => esc(x)).join("، ")}${names.length > 6 ? `، و${names.length - 6} غيرها` : ""}</small>` : ""}</span></li>`;
        const site = siteLink(ATHR.base());
        return card("فحص جاهزية SEO", `
            <ul class="seo-check">
                ${row(!short.length, short.length ? `${short.length} منتج وصفه أقصر من 60 حرفاً (اكتب وصفاً أصلياً مفيداً من «المنتجات»)` : "كل المنتجات المعروضة لها وصف كافٍ", short.map((p) => p.name))}
                ${row(!sameDesc.length, sameDesc.length ? `${sameDesc.length} مجموعة منتجات تكرر نفس الوصف حرفياً` : "لا توجد أوصاف مكررة", sameDesc.map((g) => g.map((p) => p.name)[0]))}
                ${row(!sameName.length, sameName.length ? `${sameName.length} اسم منتج مكرر (يضعف التمييز في البحث)` : "أسماء المنتجات غير مكررة", sameName.map((g) => g[0].name))}
                ${row(!noImg.length, noImg.length ? `${noImg.length} منتج بلا صورة رئيسية` : "كل المنتجات لها صورة", noImg.map((p) => p.name))}
                ${row(!catShort.length, catShort.length ? `${catShort.length} قسم وصفه أقصر من 40 حرفاً (من «الأقسام والألوان»)` : "كل الأقسام لها وصف تعريفي", catShort.map((c) => c.name))}
                ${row(clean(seo.home_title).length === 0 || (clean(seo.home_title).length >= 30 && clean(seo.home_title).length <= 65), "عنوان الصفحة الرئيسية بطول مناسب (30–65 حرفاً)")}
                ${row(verified, verified ? "رمز Search Console مضاف" : "لم يُضف رمز التحقق من Search Console بعد")}
            </ul>
            <p class="adm-muted">النصوص البديلة للصور (ALT)، العناوين، الوصف، Canonical، خريطة الموقع، وبيانات المنتج المنظمة (بالسعر والتوفر الحقيقيين) تُولَّد تلقائياً لكل صفحة. تقييمات المنتجات تظهر في البيانات المنظمة فقط من تقييمات عملائك الفعلية.</p>
            <div class="adm-note"><b>ربط Search Console (مرة واحدة):</b>
                <ol class="seo-steps">
                    <li>افتح <a href="https://search.google.com/search-console" target="_blank" rel="noopener">Search Console</a> ← إضافة موقع ← «بادئة العنوان» وأدخل <code dir="ltr">${esc(site)}</code></li>
                    <li>اختر «علامة HTML»، انسخ الرمز والصقه أعلاه، ثم انشر وانتظر حتى ساعة.</li>
                    <li>اضغط «تحقق»، ثم من «Sitemaps» أضف <code dir="ltr">sitemap.xml</code>.</li>
                </ol>
                الصفحات المفهرسة وغير المفهرسة، أخطاء الزحف، الكلمات، الظهور، النقرات، ومتوسط الترتيب تُعرض داخل Search Console نفسه (جوجل لا تتيحها لموقع خارجي بدون ربط حسابك برمجياً)، وتبدأ بالظهور بعد أيام من الفهرسة.</div>`);
    }

    function renderBook() {
        const pending = A.reviews.filter((r) => r.status === "pending").length;
        const tabs = [["dash", "📊 المؤشرات"], ["orders", "الطلبات"], ["customers", "العملاء"], ["carts", "🛒 السلات"], ["camp", "📣 الحملات"], ["tpl", "💬 القوالب"], ["mkt", "📈 التسويق"], ["an", "🔍 التحليلات"], ["ads", "📢 الإعلانات"], ["delivery", "🚚 التوصيل"], ["pay", "💳 المدفوعات"], ["season", "🗓️ المواسم"], ["pdx", "🧠 تحليل المنتجات"], ["inventory", "📦 المخزون"], ["support", `🎧 خدمة العملاء${((A.sp && A.sp.rows) || []).filter((x) => x.status === "new").length ? ` (${A.sp.rows.filter((x) => x.status === "new").length})` : ""}`], ["reviews", `التقييمات${pending ? ` (${pending})` : ""}`], ["stats", "الأداء"]];
        root().innerHTML = `
            <div class="adm-shell">
                <header class="adm-top">
                    <h1>دفتر الطلبيات</h1>
                    <div class="adm-top-actions">
                        <button class="ab ab-light ab-sm" type="button" data-a="open-panel">لوحة التحكم</button>
                        <button class="adm-icon" type="button" data-a="close" aria-label="إغلاق">×</button>
                    </div>
                </header>
                <nav class="adm-tabs" role="tablist" aria-label="أقسام الدفتر">
                    ${tabs.map(([id, label]) => `<button type="button" role="tab" data-book="${id}" aria-selected="${A.book === id}">${label}</button>`).join("")}
                </nav>
                ${A.book === "orders" ? `<div class="ob-tools">
                    <input class="ai" type="search" id="ordersSearch" placeholder="ابحث بالاسم أو الرقم أو الولاية أو المحافظة أو العنوان أو المنتج" value="${esc(A.filter.q)}">
                    <div class="ob-dates">
                        <label><span>من</span><input class="ai sm" type="date" id="ordFrom" value="${esc(A.filter.from || "")}"></label>
                        <label><span>إلى</span><input class="ai sm" type="date" id="ordTo" value="${esc(A.filter.to || "")}"></label>
                        ${A.filter.from || A.filter.to ? `<button type="button" class="ab-mini" data-a="ord-dates-clear">مسح التاريخ</button>` : ""}
                    </div>
                    <div class="ob-filters">
                        <div class="seg" role="group" aria-label="الحالة">
                            ${[["all", "الكل"], ["new", "جديد"], ["preparing", "جاري التجهيز"], ["delivered", "تم التسليم"], ["hidden", "مخفي"]].map(([v, l]) => `<button type="button" data-status="${v}" aria-pressed="${A.filter.status === v}"><span class="seg-w">${l}<b class="seg-n"></b></span></button>`).join("")}
                        </div>
                        <select class="ai sm" id="payFilter" aria-label="طريقة الدفع">
                            <option value="all"${A.filter.pay === "all" ? " selected" : ""}>كل طرق الدفع</option>
                            <option value="bank"${A.filter.pay === "bank" ? " selected" : ""}>تحويل بنكي</option>
                            <option value="cod"${A.filter.pay === "cod" ? " selected" : ""}>عند الاستلام</option>
                        </select>
                    </div>
                </div>` : ""}
                ${A.book === "customers" ? `<div class="ob-tools">
                    <input class="ai" type="search" id="custSearch" placeholder="ابحث باسم العميل أو رقمه" value="${esc(A.custFilter.q)}">
                    <div class="seg" role="group" aria-label="تصفية العملاء">
                        ${[["all", "الكل"], ["marketing", "يقبلون العروض"], ["vip", "💎 المميزون"], ["repeat", "رجعوا مرة ثانية"], ["second", "🔁 للطلب الثاني"], ["away", "غائبون +60 يوم"], ["d30", "آخر شراء ≤30 يوم"], ["d90", "31–90 يوم"], ["old90", "+90 يوم"], ["new", "🆕 الجدد"], ["nomk", "لم يوافقوا"], ["unsub", "🔕 أُوقفوا"], ...(ATHR.loyaltyOn(cfg()) ? [["reward", "🎁 مكافأة جاهزة"]] : [])].map(([v, l]) => `<button type="button" data-cust-kind="${v}" aria-pressed="${A.custFilter.kind === v}">${l}</button>`).join("")}
                    </div>
                </div>` : ""}
                <main class="adm-body" id="ordersBody"></main>
                ${A.book === "orders" ? `<footer class="adm-foot ob-foot">
                    <button class="ab ab-ghost" type="button" data-a="orders-paste">لصق رسالة طلب من واتساب</button>
                    <button class="ab ab-primary" type="button" data-a="orders-manual">+ طلب يدوي</button>
                </footer>` : ""}
            </div>
            <div class="adm-sheet" id="admSheet" hidden></div>`;
        if (A.book === "reviews") renderReviews();
        else if (A.book === "stats") renderStats();
        else if (A.book === "dash") renderDash();
        else if (A.book === "an") renderAnalytics();
        else if (A.book === "ads") renderAds();
        else if (A.book === "support") renderSupportBook();
        else if (A.book === "inventory") renderInventory();
        else if (A.book === "delivery") renderDelivery();
        else if (A.book === "pay") renderPayments();
        else if (A.book === "season") renderSeason();
        else if (A.book === "pdx") renderProdAnalysis();
        else if (A.book === "customers") renderCustomers();
        else if (["carts", "camp", "tpl", "mkt"].includes(A.book)) mkRender(A.book);
        else renderOrdersList();
        if (!(A.sp && A.sp.rows) && !(A.sp && A.sp.loading)) spLoad();
        if (!A.reviewsLoaded) loadReviews().then(() => { if (A.view === "orders") { const tab = $('[data-book="reviews"]'); const n = A.reviews.filter((r) => r.status === "pending").length; if (tab) tab.textContent = `التقييمات${n ? ` (${n})` : ""}`; } }).catch(() => {});
    }

    // =====================================================
    // CUSTOMERS: قائمة العملاء + استوديو العروض
    // رسالة جذابة جاهزة، ورابط خاص لكل عميل باسمه مع عدّاد تنازلي لانتهاء العرض
    // =====================================================

    const OFFER_PREF = "athr_offer_pref";
    const OPT_OUT_LINE = "(لإيقاف العروض أرسل: إيقاف)";
    // عروض المنتج: السطر الذي فيه معلومة غير موجودة (الخصم أو المدة) يُحذف تلقائياً
    const PRODUCT_OFFERS = [
        ["🔥 خصم حصري", "هلا {name} 👋\n\n🔥 *عرض خاص لك من {store}*\n\n🛍️ *{product}*\n❌ بدل {old}\n✅ صار بـ *{price}* فقط\n🎉 توفّر {save} (خصم {pct}%)\n\n⏳ العرض ينتهي {ends}\n\n👇 اطلبه الآن من رابطك الخاص:\n{link}"],
        ["⏰ آخر فرصة", "⏰ *آخر فرصة يا {name}!*\n\nخصم {pct}% على *{product}* ينتهي {ends} 😱\n💰 بـ *{price}* بدل {old}\n\nالكمية محدودة، احجز قطعتك قبل لا تخلص 👇\n{link}"],
        ["🎁 هدية مثالية", "🎁 تدوّر هدية تفرّح فيها أحد غالي يا {name}؟\n\n*{product}* هدية أنيقة ومختلفة ✨\n💰 بـ *{price}* فقط\n🎉 خصم {pct}% بدل {old}\n\nنوصلها باسمك مع بطاقة إهداء رقمية 💌\n👇 اطلبها من هنا:\n{link}"],
        ["💎 لعملائنا المميزين", "{name}، أنت من عملائنا المميزين 💎\n\nجهّزنا لك عرضاً خاصاً على *{product}*\n✨ *{price}* بدل {old}\n🎉 خصم {pct}%\n⏳ ينتهي {ends}\n\nرابطك الخاص 👇\n{link}"],
        ["✨ وصل جديد", "هلا {name} 👋\n\n✨ وصل جديد في {store}:\n🛍️ *{product}*\n💰 السعر: *{price}*\n🎉 وبخصم {pct}% لفترة محدودة\n\nشوفه قبل لا يخلص 🔥\n{link}"]
    ];
    // رسائل عامة بدون منتج محدد
    const OFFER_TEMPLATES = [
        ["🎉 خصم عام", "هلا {name} 👋\n\n🎉 *عرض خاص من {store}*\n✨ خصم 10% على كل الكاسات لمدة 3 أيام فقط\n\n🛍️ تسوّق الآن 👇\n{link}"],
        ["✨ تصاميم جديدة", "هلا {name} 👋\n\n🔥 *وصلت تصاميم جديدة في {store}*\nأندية وجامعات وشخصيات… شوفها قبل لا تخلص 👇\n{link}"],
        ["💙 اشتقنا لك", "{name}، اشتقنا لك 💙\n\nمرّ وقت من آخر طلب لك في {store}، وجهّزنا تصاميم جديدة بتعجبك ✨\n\n👇 شوفها من هنا:\n{link}"],
        ["🌙 عرض العيد", "عيدكم مبارك يا {name} 🌙✨\n\nبمناسبة العيد: 🎁 هدية مع كل طلب من {store}\n\nاطلب الآن 👇\n{link}"],
        ["🤍 شكراً لك", "شكراً لك يا {name} على ثقتك في {store} 🤍\n\nإذا عجبك طلبك شاركنا رأيك، ونسعد نخدمك دائماً 👇\n{link}"]
    ];
    const OFFER_ENDS = [[0, "بدون مدة"], [24, "24 ساعة"], [72, "3 أيام"], [168, "أسبوع"]];
    const OFFER_AUDIENCE = [["marketing", "الكل"], ["vip", "💎 المميزون"], ["repeat", "🔁 رجعوا للشراء"], ["away", "💤 الغائبون"], ["new", "🆕 الجدد"]];
    const VIP_SPENT = 15;

    async function loadCustomers() {
        const { data, error } = await sb.from("customers").select("*").order("last_order_at", { ascending: false }).limit(5000);
        if (error) throw error;
        A.customers = data || [];
        A.customersLoaded = true;
    }

    function custWa(c) {
        return ATHR.customerWhatsapp(c.phone, "XX");
    }

    const daysSince = (date) => (date ? (Date.now() - new Date(date).getTime()) / 864e5 : Infinity);
    const isVip = (c) => c.orders_count >= 3 || Number(c.total_spent) >= VIP_SPENT;
    const isAway = (c) => daysSince(c.last_order_at) > 60;
    const isNew = (c) => c.orders_count <= 1 && daysSince(c.first_order_at || c.last_order_at) <= 14;
    const recentOffer = (c) => daysSince(c.last_offer_at) < 3;
    const KIND_TEST = { marketing: (c) => c.marketing, vip: isVip, repeat: (c) => c.orders_count > 1, away: isAway, new: isNew, reward: (c) => rewardReady(c), second: (c) => c.orders_count === 1 && daysSince(c.last_order_at) >= 14 && daysSince(c.last_order_at) <= 60 };

    // شارات العميل: مميز / عاد للشراء / جديد / غائب
    function custTags(c) {
        const tags = [];
        if (isVip(c)) tags.push(["vip", "💎 مميز"]);
        else if (c.orders_count > 1) tags.push(["back", "🔁 عاد للشراء"]);
        else if (isNew(c)) tags.push(["new", "🆕 جديد"]);
        if (isAway(c)) tags.push(["away", "💤 غائب"]);
        return tags;
    }

    function filteredCustomers() {
        const q = (A.custFilter.q || "").trim().toLowerCase();
        const test = KIND_TEST[A.custFilter.kind];
        return A.customers.filter((c) => {
            if (test && !test(c)) return false;
            if (!q) return true;
            return `${c.name || ""} ${c.phone}`.toLowerCase().includes(q);
        });
    }

    function sinceText(date) {
        if (!date) return "";
        const days = Math.floor((Date.now() - new Date(date).getTime()) / 864e5);
        return days <= 0 ? "اليوم" : days === 1 ? "أمس" : days < 30 ? `منذ ${days} يوم` : `منذ ${Math.round(days / 30)} شهر`;
    }

    // نتائج العروض آخر 30 يوم: من وصله عرض، من فتح الرابط، الطلبات والمبيعات
    async function loadOfferVisits() {
        A.offerVisits = 0;
        try {
            const since = new Date(Date.now() - 30 * 864e5 + 4 * 36e5).toISOString().slice(0, 10);
            const { data } = await sb.from("stats_daily").select("n").eq("key", "visit:offer").gte("day", since);
            A.offerVisits = (data || []).reduce((sum, r) => sum + Number(r.n || 0), 0);
        } catch {
            /* اختياري */
        }
        const el = $("#offerVisits");
        if (el) el.textContent = A.offerVisits;
    }

    function offerResults() {
        const since = Date.now() - 30 * 864e5;
        const orders = A.orders.filter((o) => o.channel === "offer" && !o.hidden && new Date(o.ordered_at || o.created_at).getTime() > since);
        const sent = A.customers.filter((c) => c.last_offer_at && new Date(c.last_offer_at).getTime() > since).length;
        if (A.offerVisits === undefined) loadOfferVisits();
        return `<section class="offer-results">
            <div class="or-head"><b>📈 نتائج العروض</b><small class="adm-muted">آخر 30 يوم</small></div>
            <div class="or-grid">
                <div><small>وصلهم عرض</small><b>${sent}</b></div>
                <div><small>فتحوا الرابط</small><b id="offerVisits">${A.offerVisits === undefined ? "…" : A.offerVisits}</b></div>
                <div><small>طلبوا</small><b>${orders.length}</b></div>
                <div><small>المبيعات</small><b>${money(orders.reduce((sum, o) => sum + Number(o.total || 0), 0))}</b></div>
            </div>
        </section>`;
    }

    function renderCustomers() {
        const body = $("#ordersBody");
        if (!body) return;
        if (!A.customersLoaded) {
            body.innerHTML = `<div class="adm-empty">جاري تحميل العملاء...</div>`;
            loadCustomers().then(() => { if (A.view === "orders" && A.book === "customers") renderCustomers(); })
                .catch(() => { body.innerHTML = `<div class="adm-empty">تعذر تحميل العملاء. تأكد من الإنترنت.</div>`; });
            return;
        }
        const all = A.customers;
        const list = filteredCustomers();
        const optedIn = all.filter((c) => c.marketing);
        const earned = earnedPoints();
        const lyOn = ATHR.loyaltyOn(cfg());
        const ready = lyOn ? all.filter((c) => rewardReady(c, earned)).length : 0;
        const flag = (code) => (ATHR_COUNTRIES.find((x) => x.code === code) || ATHR_COUNTRIES[0]).flag;
        body.innerHTML = `
            <div class="ob-stats cust-stats">
                <div><small>العملاء</small><b>${all.length}</b></div>
                <div><small>يقبلون العروض</small><b>${optedIn.length}</b></div>
                <div><small>💎 المميزون</small><b>${all.filter(isVip).length}</b></div>
                <div><small>🔁 رجعوا للشراء</small><b>${all.filter((c) => c.orders_count > 1).length}</b></div>
                ${lyOn ? `<div class="${ready ? "hot" : ""}"><small>🎁 مكافآت جاهزة</small><b>${ready}</b></div>` : ""}
            </div>
            ${custInsightsHTML()}
            ${all.length ? `<div class="offer-hero">
                <div class="oh-txt"><b>📣 استوديو العروض</b><small>اختر منتجاً، ورسالة جذابة جاهزة، ورابط خاص لكل عميل باسمه مع عدّاد لانتهاء العرض.</small></div>
                <button class="ab ab-primary" type="button" data-a="offer-open"${optedIn.length ? "" : " disabled"}>أرسل عرضاً (${optedIn.length})</button>
            </div>
            ${offerResults()}
            <div class="cust-actions">
                <button class="ab-mini" type="button" data-a="cust-copy"${optedIn.length ? "" : " disabled"}>نسخ الأرقام</button>
                <button class="ab-mini" type="button" data-a="cust-csv">تنزيل ملف العملاء</button>
            </div>` : ""}
            ${list.length ? `<ul class="cust-list">${list.map((c) => `<li class="cust${c.marketing ? "" : " off"}">
                <div class="cust-main">
                    <button class="cust-open" type="button" data-cust-open="${esc(c.phone)}"><b${c.name ? "" : ' dir="ltr"'}>${esc(c.name || `+${c.phone}`)}${c.country && c.country !== "OM" ? ` <span aria-hidden="true">${flag(c.country)}</span>` : ""}</b><span class="co-more">الملف ‹</span></button>
                    ${custTags(c).length || (lyOn && custPoints(c, earned)) ? `<span class="cust-tags">${custTags(c).map(([k, l]) => `<span class="ctag ${k}">${l}</span>`).join("")}${lyOn && custPoints(c, earned) ? `<span class="ctag pts">⭐ ${ATHR.pointsText(custPoints(c, earned))}</span>` : ""}</span>` : ""}
                    ${c.name ? `<span dir="ltr" class="cust-phone">+${esc(c.phone)}</span>` : ""}
                    <small class="adm-muted">${c.orders_count} ${c.orders_count === 1 ? "طلب" : c.orders_count === 2 ? "طلبان" : "طلبات"} · ${money(c.total_spent)} · آخر طلب ${esc(sinceText(c.last_order_at))}${c.last_offer_at ? ` · آخر عرض ${esc(sinceText(c.last_offer_at))}` : ""}</small>
                    <small class="adm-muted cust-consent">${esc(consentText(c))}</small>
                </div>
                <div class="cust-ctrl">
                    <button type="button" class="vis-switch" role="switch" aria-checked="${Boolean(c.marketing)}" data-cust-mk="${esc(c.phone)}" aria-label="يستقبل العروض" title="${c.marketing ? "يستقبل العروض" : "لا يستقبل العروض"}"><span></span></button>
                    <small>العروض</small>
                </div>
                <div class="cust-btns">
                    ${lyOn && rewardReady(c, earned) ? `<button type="button" class="ab-mini reward" data-cust-reward="${esc(c.phone)}">⭐ مكافأة</button>` : ""}
                    ${c.marketing ? `<button type="button" class="ab-mini gift" data-cust-offer="${esc(c.phone)}">🎁 عرض</button>` : ""}
                    <button type="button" class="ab-mini wa" data-cust-wa="${esc(c.phone)}">واتساب</button>
                </div>
            </li>`).join("")}</ul>` : `<div class="adm-empty">${all.length ? "لا يوجد عملاء مطابقون." : "يظهر هنا كل زبون يطلب من المتجر: اسمه ورقمه وعدد طلباته، وتقدر ترسل لهم العروض من هنا."}</div>`}
            <p class="adm-muted cust-note">يُحفظ العميل تلقائياً مع أول طلب. 💎 المميز: 3 طلبات أو أكثر أو مشتريات من ${money(VIP_SPENT)}. من يطفئ «أرسلوا لي العروض» في صفحة الطلب، أو تطفئ أنت مفتاح «العروض» عنده، لا يدخل في إرسال العروض.</p>`;
    }

    // ---------- استوديو العروض ----------

    function offerPref() {
        const p = storage.get(OFFER_PREF) || {};
        return { hours: OFFER_ENDS.some(([h]) => h === p.hours) ? p.hours : 72, skip: p.skip !== false, ptpl: Number(p.ptpl) || 0, gtpl: Number(p.gtpl) || 0 };
    }

    function saveOfferPref(st) {
        storage.set(OFFER_PREF, { hours: st.hours, skip: st.skipRecent, ...(st.product ? { ptpl: st.tpl } : { gtpl: st.tpl }), ...(st.product ? { gtpl: offerPref().gtpl } : { ptpl: offerPref().ptpl }) });
    }

    // المنتجات المنشورة فقط (لأن الرابط يجب أن يعمل عند العميل)، والمخفّضة أولاً
    function offerProducts() {
        const visible = (A.server ? A.server.products : []).filter((p) => p.is_visible !== false);
        const list = ATHR.assignSlugs(visible, cfg()).filter((p) => p.is_available !== false && p.image_url);
        const pct = (p) => (Number(p.old_price) > Number(p.price) ? Math.round((1 - p.price / p.old_price) * 100) : 0);
        return list.map((p, i) => ({ p, i, pct: pct(p) })).sort((a, b) => (b.pct > 0) - (a.pct > 0) || (b.p.is_best_seller ? 1 : 0) - (a.p.is_best_seller ? 1 : 0) || a.i - b.i).map((x) => ({ ...x.p, pct: x.pct }));
    }

    function openOffer(single = null) {
        const pref = offerPref();
        A.offer = { name: "", kind: "offer", camp: null, step: "pick", product: null, tpl: 0, text: "", hours: pref.hours, audience: "marketing", skipRecent: pref.skip, single, q: "", i: 0, sent: 0, targets: [], endsAt: 0 };
        renderOffer();
    }

    function offerChoose(productId) {
        const st = A.offer;
        const pref = offerPref();
        st.product = productId ? offerProducts().find((p) => p.id === productId) || null : null;
        st.tpl = st.product ? Math.min(pref.ptpl, PRODUCT_OFFERS.length - 1) : Math.min(pref.gtpl, OFFER_TEMPLATES.length - 1);
        if (!st.product && st.single) {
            const c = A.customers.find((x) => x.phone === st.single);
            if (c && isAway(c)) st.tpl = 2;
        }
        st.text = (st.product ? PRODUCT_OFFERS : OFFER_TEMPLATES)[st.tpl][1];
        st.step = "compose";
        renderOffer();
    }

    function offerTargets(st) {
        if (st.single) return A.customers.filter((c) => c.phone === st.single);
        const test = KIND_TEST[st.audience] || KIND_TEST.marketing;
        return A.customers.filter((c) => c.marketing && test(c) && !(st.skipRecent && recentOffer(c)));
    }

    function endsText(h) {
        return h <= 24 ? "خلال 24 ساعة" : h <= 72 ? "خلال 3 أيام" : "خلال أسبوع";
    }

    function offerUrl(st, first) {
        let u;
        if (!st.product) u = siteLink(`${ATHR.base()}?ref=offer`);
        else {
            const ends = st.hours ? (st.endsAt || Date.now() + st.hours * 36e5) : 0;
            u = siteLink(ATHR.offerLink(st.product, { name: first, ends }));
        }
        return st.camp ? `${u}${u.includes("?") ? "&" : "?"}cmp=${st.camp.code}` : u;
    }

    function offerVars(st, c) {
        const first = String((c && c.name) || "").trim().split(/\s+/)[0] || "";
        const vars = { name: first, store: ATHR.storeName(cfg()), ends: st.product && st.hours ? endsText(st.hours) : "", link: offerUrl(st, first), product: "", price: "", old: "", pct: "", save: "" };
        const p = st.product;
        if (p) {
            vars.product = p.name;
            vars.price = money(p.price);
            if (p.pct) Object.assign(vars, { old: money(p.old_price), pct: String(p.pct), save: money(p.old_price - p.price) });
        }
        return vars;
    }

    // تعبئة الرسالة: الاسم والمنتج والسعر والرابط، وحذف السطر الذي معلومته غير موجودة
    function fillOffer(text, vars) {
        let out = String(text || "")
            .replace(/\s*يا\s*\{name\}/g, vars.name ? ` يا ${vars.name}` : "")
            .replace(/\{name\}،\s*/g, vars.name ? `${vars.name}، ` : "");
        out = out.split("\n").filter((line) => !["old", "pct", "save", "ends", "product", "price"].some((k) => line.includes(`{${k}}`) && !vars[k])).join("\n");
        out = out.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
        return out.replace(/[ \t]+\n/g, "\n").replace(/ {2,}/g, " ").replace(/\n{3,}/g, "\n\n").replace(/^(هلا|مرحبا|أهلاً)\s+👋/m, "$1 👋").trim();
    }

    function offerText(st, c, { broadcast = false } = {}) {
        const text = fillOffer(st.text, offerVars(st, broadcast ? { name: "" } : c));
        return text.includes("إيقاف") ? text : `${text}\n\n${broadcast ? OPT_OUT_LINE : optOutLines(c)}`;
    }

    // معاينة بشكل رسالة واتساب، مع بطاقة الرابط (صورة المنتج) كما تظهر عند العميل
    function waBubble(text, st) {
        const p = st.product;
        const img = p ? (ATHR.thumb(p.image_url, "m") || asset(p.image_url)) : asset("images/brand/roa-placeholder.jpg");
        const html = esc(text)
            .replace(/\*([^*\n]+)\*/g, "<b>$1</b>")
            .replace(/(https?:\/\/[^\s<]+)/g, (u) => {
                let shown = u;
                try { shown = esc(decodeURI(u.replace(/&amp;/g, "&"))); } catch { /* keep */ }
                return `<span class="wa-url" dir="ltr">${shown}</span>`;
            });
        const now = new Date();
        return `<div class="wa-chat"><div class="wa-bubble">
            <div class="wa-card"><img src="${esc(img)}" alt=""><div><b>${esc(p ? p.name : ATHR.storeName(cfg()))}</b><small dir="ltr">${esc(location.host)}</small></div></div>
            <div class="wa-text">${html}</div>
            <span class="wa-time">${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")} ✓✓</span>
        </div></div>`;
    }

    function offerSheetHead(title) {
        return `<div class="adm-sheet-head"><h2>${title}</h2><button class="adm-icon" type="button" data-a="orders-sheet-close" aria-label="إغلاق">×</button></div>`;
    }

    function offerProductItems(st) {
        const q = st.q.trim().toLowerCase();
        const list = offerProducts().filter((p) => !q || p.name.toLowerCase().includes(q));
        return list.map((p) => `<button type="button" class="op-item" data-offer-product="${esc(p.id)}">
            <img src="${esc(ATHR.thumb(p.image_url, "s") || asset(p.image_url))}" alt="" loading="lazy">
            <span class="op-info"><b>${esc(p.name)}</b><small>${money(p.price)}${p.pct ? ` <s>${money(p.old_price)}</s>` : ""}</small></span>
            ${p.pct ? `<span class="tag sale">خصم ${p.pct}%</span>` : p.is_best_seller ? `<span class="tag">🔥 الأكثر طلباً</span>` : ""}
        </button>`).join("") || `<div class="adm-empty">لا توجد منتجات مطابقة.</div>`;
    }

    function renderOffer({ keepScroll = false } = {}) {
        const st = A.offer;
        if (!st) return;
        const prevScroll = keepScroll ? ($("#admSheet .adm-sheet-panel") || {}).scrollTop || 0 : 0;
        const single = st.single ? A.customers.find((c) => c.phone === st.single) : null;
        const who = single ? ` ${single.name ? `لـ${esc(String(single.name).split(" ")[0])}` : "للعميل"}` : "";

        if (st.step === "pick") {
            const discounted = offerProducts().filter((p) => p.pct).length;
            openOrderSheet(`${offerSheetHead(`📣 أرسل عرضاً${who}`)}
                <div class="af-stack">
                    <p class="adm-sentence">اختر المنتج الذي تريد ترويجه، ونجهّز لك رسالة جذابة ورابطاً خاصاً لكل عميل.${discounted ? "" : " 💡 لا يوجد منتج عليه خصم الآن: تقدر تضيف الخصم من لوحة التحكم ← المنتجات ← «الخصم %»."}</p>
                    <button type="button" class="op-general" data-a="offer-general"><span aria-hidden="true">📣</span><span><b>رسالة عامة بدون منتج</b><small>تصاميم جديدة، خصم عام، اشتقنا لك، عرض العيد…</small></span></button>
                    <input class="ai" type="search" id="offerProdQ" placeholder="ابحث عن منتج" value="${esc(st.q)}">
                    <div class="op-list" id="opList">${offerProductItems(st)}</div>
                </div>`);
            return;
        }

        if (st.step === "compose") {
            const p = st.product;
            const targets = offerTargets(st);
            const sample = targets[0] || single || { name: "أحمد" };
            const tpls = p ? PRODUCT_OFFERS : OFFER_TEMPLATES;
            const recentSkipped = st.single ? 0 : A.customers.filter((c) => c.marketing && (KIND_TEST[st.audience] || KIND_TEST.marketing)(c) && recentOffer(c)).length;
            openOrderSheet(`${offerSheetHead(`📣 ${p ? "عرض على منتج" : "رسالة عامة"}${who}`)}
                <div class="af-stack offer-compose">
                    ${p ? `<div class="op-chosen">
                        <img src="${esc(ATHR.thumb(p.image_url, "s") || asset(p.image_url))}" alt="">
                        <span class="op-info"><b>${esc(p.name)}</b><small>${money(p.price)}${p.pct ? ` <s>${money(p.old_price)}</s> <span class="tag sale">خصم ${p.pct}%</span>` : ""}</small></span>
                        <button class="ab-mini" type="button" data-a="offer-back">تغيير</button>
                    </div>
                    ${p.pct ? "" : `<p class="adm-note">💡 هذا المنتج بدون خصم، فتُحذف أسطر الخصم من الرسالة تلقائياً. لإضافة خصم: لوحة التحكم ← المنتجات ← «الخصم %» ثم انشر.</p>`}` : `<button class="ab-mini" type="button" data-a="offer-back">← اختيار منتج بدلاً من ذلك</button>`}
                    <div class="af"><span>أسلوب الرسالة</span><div class="pct-chips">${tpls.map(([label], i) => `<button type="button" class="ab-mini${st.tpl === i ? " on" : ""}" data-offer-tpl="${i}" aria-pressed="${st.tpl === i}">${esc(label)}</button>`).join("")}</div></div>
                    <button class="ab ab-soft ab-sm ai-btn" type="button" data-a="offer-ai">✨ اكتب رسالة بالذكاء الاصطناعي</button>
                    <label class="af"><span>نص الرسالة (تقدر تعدّله)</span><textarea class="ai" id="offerText" rows="9">${esc(st.text)}</textarea>
                        <small>{name} اسم العميل · {product} المنتج · {price} السعر · {old} السعر قبل الخصم · {pct} نسبة الخصم · {save} التوفير · {ends} انتهاء العرض · {link} الرابط الخاص. السطر الذي معلومته غير موجودة يُحذف تلقائياً، ويُضاف سطر «لإيقاف العروض».</small></label>
                    ${p ? `<div class="af"><span>⏳ مدة العرض <small class="adm-muted">(عدّاد تنازلي يظهر للعميل في صفحة المنتج)</small></span><div class="pct-chips">${OFFER_ENDS.map(([h, l]) => `<button type="button" class="ab-mini${st.hours === h ? " on" : ""}" data-offer-ends="${h}" aria-pressed="${st.hours === h}">${l}</button>`).join("")}</div></div>` : ""}
                    ${st.single ? (single && recentOffer(single) ? `<p class="adm-note">وصله عرض ${esc(sinceText(single.last_offer_at))}. لا تكثر عليه حتى لا ينزعج.</p>` : "") : `<div class="af"><span>👥 لمن ترسل؟</span><div class="pct-chips">${OFFER_AUDIENCE.map(([k, l]) => {
                        const n = A.customers.filter((c) => c.marketing && KIND_TEST[k](c) && !(st.skipRecent && recentOffer(c))).length;
                        return `<button type="button" class="ab-mini${st.audience === k ? " on" : ""}" data-offer-aud="${k}" aria-pressed="${st.audience === k}">${l} (${n})</button>`;
                    }).join("")}</div></div>
                    <label class="at"><input type="checkbox" id="offerSkip"${st.skipRecent ? " checked" : ""}><span class="at-ui" aria-hidden="true"></span><span class="at-text"><b>تخطَّ من وصله عرض خلال آخر 3 أيام</b><small>${recentSkipped ? `${recentSkipped} عميل وصلهم عرض قريباً. ` : ""}حتى لا يشعر العميل بالإزعاج ويحظر الرقم.</small></span></label>`}
                    <label class="af"><span>اسم الحملة <small class="adm-muted">(اختياري، يظهر في تبويب الحملات)</small></span><input class="ai" id="offerName" maxlength="80" placeholder="مثال: عرض العيد، عودة الغائبين" value="${esc(st.name || "")}"></label>
                    <div class="af"><span>نوع الحملة</span><div class="pct-chips">${CAMP_KINDS.filter(([k]) => k !== "cart").map(([k, l]) => `<button type="button" class="ab-mini${st.kind === k ? " on" : ""}" data-offer-kind="${k}" aria-pressed="${st.kind === k}">${l}</button>`).join("")}</div></div>
                    <div class="af"><span>👀 هكذا تصل الرسالة ${sample.name ? `لـ${esc(String(sample.name).split(" ")[0])}` : "للعميل"}</span><div id="offerPreview">${waBubble(offerText(st, sample), st)}</div></div>
                    <button class="ab ab-primary ab-block" type="button" data-a="offer-start"${targets.length ? "" : " disabled"}>${targets.length ? `ابدأ الإرسال ${targets.length === 1 ? `${targets[0].name ? `لـ${esc(String(targets[0].name).split(" ")[0])}` : "للعميل"}` : `(${targets.length} عميل)`}` : "لا يوجد عملاء في هذا الاختيار"}</button>
                    <button class="ab ab-ghost ab-block" type="button" data-a="offer-copy">📋 نسخ الرسالة لحالة واتساب أو قائمة البث</button>
                    <p class="adm-muted">واتساب لا يسمح بالإرسال الجماعي التلقائي، لذلك تضغط «أرسل» لكل عميل وننقلك للتالي تلقائياً. كل عميل يصله رابط باسمه يفتح له العرض الخاص.</p>
                </div>`);
            if (prevScroll) $("#admSheet .adm-sheet-panel").scrollTop = prevScroll;
            return;
        }

        const c = st.targets[st.i];
        if (!c) {
            openOrderSheet(`${offerSheetHead("تم ✅")}
                <div class="af-stack">
                    <div class="offer-done"><span aria-hidden="true">🎉</span><p class="adm-sentence">أرسلت العرض لـ <b>${st.sent}</b> عميل من ${st.targets.length}.</p></div>
                    <p class="adm-muted">📈 تابع النتائج في خانة العملاء: كم شخص فتح الرابط، وكم طلب جاء من العروض.</p>
                    <button class="ab ab-primary ab-block" type="button" data-a="orders-sheet-close">إغلاق</button>
                </div>`);
            renderCustomers();
            return;
        }
        openOrderSheet(`${offerSheetHead("📣 إرسال العرض")}
            <div class="af-stack offer-run">
                <div class="offer-progress"><span style="width:${Math.round((st.i / st.targets.length) * 100)}%"></span></div>
                <p class="adm-muted">العميل ${st.i + 1} من ${st.targets.length} · أُرسل ${st.sent}</p>
                <div class="offer-who"><b>${esc(c.name || "بدون اسم")}${custTags(c).map(([k, l]) => ` <span class="ctag ${k}">${l}</span>`).join("")}</b><span dir="ltr">+${esc(c.phone)}</span></div>
                ${waBubble(offerText(st, c), st)}
                <button class="ab ab-primary ab-block offer-send" type="button" data-a="offer-send">${ATHR.views.waIcon()}أرسل ${c.name ? `لـ${esc(String(c.name).split(" ")[0])}` : "للعميل"} في واتساب</button>
                <div class="inline"><button class="ab-mini" type="button" data-a="offer-skip">تخطي</button><button class="ab-mini" type="button" data-a="offer-stop">إيقاف</button></div>
            </div>`);
    }

    function refreshOfferPreview() {
        const st = A.offer;
        const box = $("#offerPreview");
        if (!st || !box) return;
        const targets = offerTargets(st);
        const single = st.single ? A.customers.find((c) => c.phone === st.single) : null;
        box.innerHTML = waBubble(offerText(st, targets[0] || single || { name: "أحمد" }), st);
    }

    async function offerSend() {
        const st = A.offer;
        const c = st && st.targets[st.i];
        if (!c) return;
        window.open(ATHR.waLink(custWa(c), offerText(st, c)), "_blank", "noopener");
        if (st.camp) sb.from("campaign_sends").upsert({ campaign_id: st.camp.id, phone: c.phone }).then(() => {}, () => {});
        st.sent++;
        st.i++;
        const at = new Date().toISOString();
        c.last_offer_at = at;
        sb.from("customers").update({ last_offer_at: at }).eq("phone", c.phone).then(() => {}, () => {});
        renderOffer();
    }

    function customersCsv() {
        const rows = [["الاسم", "الرقم", "الدولة", "عدد الطلبات", "المجموع", "أول طلب", "آخر طلب", "يقبل العروض", "التصنيف"]];
        filteredCustomers().forEach((c) => rows.push([c.name || "", `+${c.phone}`, c.country || "", c.orders_count, Number(c.total_spent).toFixed(3), (c.first_order_at || "").slice(0, 10), (c.last_order_at || "").slice(0, 10), c.marketing ? "نعم" : "لا", custTags(c).map((x) => x[1]).join(" ")]));
        const csv = "﻿" + rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n");
        const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = `roa-customers-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
    }

    async function toggleMarketing(phone) {
        const c = A.customers.find((x) => x.phone === phone);
        if (!c) return;
        const on = !c.marketing;
        if (on && c.unsubscribed_at && !(await askConfirm("هذا العميل أوقف استقبال العروض. لا تفعّلها له إلا إذا طلب ذلك منك. تفعيل؟", "نعم، طلب ذلك"))) return;
        const before = { marketing: c.marketing, marketing_at: c.marketing_at, marketing_source: c.marketing_source, unsubscribed_at: c.unsubscribed_at };
        const now = new Date().toISOString();
        const patch = on ? { marketing: true, marketing_at: now, marketing_source: "admin", unsubscribed_at: null } : { marketing: false, unsubscribed_at: now };
        Object.assign(c, patch);
        renderCustomers();
        const { error } = await sb.from("customers").update(patch).eq("phone", phone);
        if (error) {
            Object.assign(c, before);
            renderCustomers();
            toast("تعذر الحفظ. تأكد من الإنترنت.");
        } else {
            logAdmin(on ? "تفعيل العروض لعميل" : "إيقاف العروض لعميل", phone, "");
            toast(on ? "سيستقبل العروض" : "لن يستقبل العروض");
        }
    }

    // أزرار الاستوديو والاختيارات داخل الورقة
    function offerOptionClick(d) {
        const st = A.offer;
        if (d.custOffer) { openOffer(d.custOffer); return true; }
        if (!st) return false;
        if (d.offerProduct) { offerChoose(d.offerProduct); return true; }
        if (d.offerTpl !== undefined) {
            const tpls = st.product ? PRODUCT_OFFERS : OFFER_TEMPLATES;
            const tpl = tpls[Number(d.offerTpl)];
            if (tpl) {
                st.tpl = Number(d.offerTpl);
                st.text = tpl[1];
                saveOfferPref(st);
                renderOffer({ keepScroll: true });
            }
            return true;
        }
        if (d.offerEnds !== undefined) { st.hours = Number(d.offerEnds); saveOfferPref(st); renderOffer({ keepScroll: true }); return true; }
        if (d.offerAud) { st.audience = d.offerAud; renderOffer({ keepScroll: true }); return true; }
        if (d.offerKind) { st.kind = d.offerKind; renderOffer({ keepScroll: true }); return true; }
        return false;
    }

    async function customersClick(d) {
        const st = A.offer;
        switch (d.a) {
            case "offer-open": openOffer(); return true;
            case "offer-general": offerChoose(null); return true;
            case "offer-back": st.step = "pick"; st.product = null; renderOffer(); return true;
            case "offer-start":
                st.targets = offerTargets(st);
                st.endsAt = st.product && st.hours ? Date.now() + st.hours * 36e5 : 0;
                st.i = 0;
                st.sent = 0;
                st.step = "run";
                saveOfferPref(st);
                try { st.camp = await createCampaign(st); } catch { st.camp = null; toast("تعذر تسجيل الحملة، سيكتمل الإرسال بدون تتبع نتائجها"); }
                renderOffer();
                return true;
            case "offer-copy":
                if (!st) return true;
                st.endsAt = st.endsAt || (st.product && st.hours ? Date.now() + st.hours * 36e5 : 0);
                if (!st.camp) { try { st.camp = await createCampaign({ ...st, name: st.name || `${st.product ? st.product.name : "رسالة عامة"} (نسخ للبث)` }); } catch { /* بدون تتبع */ } }
                ATHR.store.copyText(offerText(st, null, { broadcast: true }), "نُسخت الرسالة ✓ الصقها في حالة واتساب أو قائمة البث");
                return true;
            case "offer-send": await offerSend(); return true;
            case "offer-skip": st.i++; renderOffer(); return true;
            case "offer-stop": st.i = st.targets.length; renderOffer(); return true;
            case "cust-copy": {
                const list = filteredCustomers().filter((c) => c.marketing);
                ATHR.store.copyText(list.map((c) => `+${c.phone}`).join("\n"), `نُسخت ${list.length} أرقام`);
                return true;
            }
            case "cust-csv": customersCsv(); return true;
            default: return false;
        }
    }

    // =====================================================
    // MARKETING: موافقة العملاء، السلات المتروكة، الحملات، القوالب، التقارير
    // لا يوجد مزود رسائل مرتبط بالمتجر: الإرسال يدوي، يُفتح واتساب للعميل ويضغط المدير «إرسال».
    // نسجّل من فُتحت له الرسالة ونتائج الحملة فقط، ولا نُظهر ذلك على أنه تسليم مؤكد.
    // =====================================================

    const TPL_DEFAULTS = {
        order_received: ["تأكيد استلام الطلب", "هلا {name} 👋\nوصلنا طلبك رقم *{order_no}* في {store} ✅\n💰 الإجمالي: *{total}*\nنتواصل معك لتأكيد التوصيل، وشكراً لثقتك 🤍"],
        order_preparing: ["تجهيز الطلب", "{name}، طلبك رقم *{order_no}* صار قيد التجهيز 📦\nنبلغك أول ما يكون جاهزاً للتوصيل."],
        order_shipped: ["شحن الطلب", "{name}، طلبك رقم *{order_no}* في الطريق إليك 🚚\nجهّز رقمك للتواصل مع مندوب التوصيل."],
        order_done: ["اكتمال الطلب", "{name}، تم تسليم طلبك رقم *{order_no}* ✅\nنتمنى أن ينال إعجابك 🤍"],
        cart_reminder: ["تذكير بالسلة المتروكة", "هلا {name} 👋\nلاحظنا أنك تركت في سلتك:\n{items}\n💰 قيمة السلة: *{cart_value}*\nإذا احتجت أي مساعدة نحن بخدمتك، وتقدر تكمل طلبك من هنا 👇\n{link}"],
        special_offer: ["عرض خاص", "هلا {name} 👋\n🎉 *عرض خاص من {store}* لعملائنا\n{offer}\n👇 تسوّق الآن:\n{link}"],
        thanks: ["شكر بعد الشراء", "شكراً لك يا {name} على ثقتك في {store} 🤍\nإذا عجبك طلبك يسعدنا رأيك، ونسعد بخدمتك دائماً."]
    };
    const TPL_ORDER_KEYS = ["order_received", "order_preparing", "order_shipped", "order_done", "thanks"];
    const TPL_MARKETING = new Set(["cart_reminder", "special_offer"]);
    const CAMP_KINDS = [["offer", "عرض"], ["occasion", "مناسبة"], ["winback", "استرجاع عملاء"], ["repeat", "للمتكررين"], ["cart", "سلات"], ["other", "أخرى"]];

    function mk() {
        if (!A.mk) A.mk = { carts: null, cartDays: 30, cartFilter: "abandoned", tpls: null, camps: null, sends: null, days: 30, err: "" };
        return A.mk;
    }
    const dayText = (iso) => (iso ? new Date(iso).toLocaleDateString("ar-OM", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Muscat" }) : "");
    const normPhone = (o) => (o.phone ? ATHR.customerWhatsapp(o.phone, o.country || "OM") : "");

    function consentText(c) {
        if (c.unsubscribed_at) return `🔕 أُوقف استقبال العروض ${dayText(c.unsubscribed_at)}`;
        if (c.marketing && c.marketing_at) return `✅ وافق على العروض ${dayText(c.marketing_at)}`;
        if (c.marketing) return "✅ يقبل العروض (تاريخ الموافقة غير مسجّل)";
        return "لم يوافق على العروض";
    }
    const consentSource = (c) => ({ checkout: "صفحة إتمام الطلب", admin: "فعّلته أنت يدوياً", order: "طلب سابق" }[c.marketing_source] || "");
    const unsubLink = (c) => (c && c.unsub_token ? siteLink(`${ATHR.base()}?unsub=${c.unsub_token}`) : "");
    // سطر إلغاء الاشتراك: يُضاف لكل رسالة تسويقية
    function optOutLines(c) {
        const link = unsubLink(c);
        return `${OPT_OUT_LINE}${link ? `\nلإلغاء الاشتراك من الرابط: ${link}` : ""}`;
    }

    Object.assign(KIND_TEST, {
        d30: (c) => daysSince(c.last_order_at) <= 30,
        d90: (c) => daysSince(c.last_order_at) > 30 && daysSince(c.last_order_at) <= 90,
        old90: (c) => daysSince(c.last_order_at) > 90,
        unsub: (c) => Boolean(c.unsubscribed_at),
        nomk: (c) => !c.marketing && !c.unsubscribed_at
    });

    // ---------- تحميل ----------
    async function mkLoadTemplates() {
        const m = mk();
        const { data, error } = await sb.from("message_templates").select("key,title,body,enabled,updated_at");
        if (error) throw error;
        m.tpls = {};
        Object.entries(TPL_DEFAULTS).forEach(([key, [title, body]]) => { m.tpls[key] = { key, title, body, enabled: true, saved: false }; });
        (data || []).forEach((r) => { m.tpls[r.key] = { ...r, saved: true }; });
    }
    async function mkLoadCarts() {
        const { data, error } = await sb.from("abandoned_carts").select("*").order("updated_at", { ascending: false }).limit(500);
        if (error) throw error;
        mk().carts = data || [];
    }
    async function mkLoadCampaigns() {
        const [c, s] = await Promise.all([
            sb.from("campaigns").select("*").order("created_at", { ascending: false }).limit(200),
            sb.from("campaign_sends").select("campaign_id").limit(20000)
        ]);
        if (c.error) throw c.error;
        const counts = {};
        ((s && s.data) || []).forEach((r) => { counts[r.campaign_id] = (counts[r.campaign_id] || 0) + 1; });
        mk().camps = c.data || [];
        mk().sends = counts;
    }
    async function mkEnsure(book) {
        const jobs = [];
        if (!A.customersLoaded) jobs.push(loadCustomers());
        if (!A.ordersLoaded && ["camp", "mkt"].includes(book)) jobs.push(loadOrders());
        if (book === "carts" && !mk().carts) jobs.push(mkLoadCarts());
        if (book === "carts" && !A.ordersLoaded) jobs.push(loadOrders());
        if (book === "camp" && !mk().camps) jobs.push(mkLoadCampaigns());
        if (book === "mkt") { if (!mk().carts) jobs.push(mkLoadCarts()); }
        if (book === "tpl" && !mk().tpls) jobs.push(mkLoadTemplates());
        if (jobs.length) await Promise.all(jobs);
    }
    function mkRender(book) {
        const body = $("#ordersBody");
        if (!body) return;
        const need = (book === "carts" && (!mk().carts || !A.ordersLoaded)) || (book === "camp" && !mk().camps) || (book === "tpl" && !mk().tpls) || (book === "mkt" && !mk().carts) || !A.customersLoaded || (["camp", "mkt"].includes(book) && !A.ordersLoaded);
        if (need) {
            body.innerHTML = `<div class="adm-empty">جاري التحميل...</div>`;
            mkEnsure(book).then(() => { if (A.view === "orders" && A.book === book) mkRender(book); })
                .catch((e) => { body.innerHTML = `<div class="adm-empty">تعذر التحميل${e && e.message ? `: ${esc(e.message)}` : ""}. تأكد من الإنترنت.</div>`; });
            return;
        }
        ({ carts: renderCarts, camp: renderCampaigns, tpl: renderTemplates, mkt: renderMarketingReport })[book]();
    }

    // ---------- تعبئة القوالب ----------
    function tplText(key, vars) {
        const t = mk().tpls && mk().tpls[key];
        const body = t ? t.body : TPL_DEFAULTS[key][1];
        let out = body.replace(/\{name\}،\s*/g, vars.name ? `${vars.name}، ` : "").replace(/\s*يا\s*\{name\}/g, vars.name ? ` يا ${vars.name}` : "");
        out = out.split("\n").filter((line) => !["order_no", "total", "items", "cart_value", "link", "offer"].some((k) => line.includes(`{${k}}`) && !vars[k])).join("\n");
        out = out.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
        return out.replace(/[ \t]+\n/g, "\n").replace(/ {2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
    }
    const SAMPLE_VARS = { name: "أحمد", order_no: "RO-12345", total: "9.500 ر.ع", store: "روا", items: "• كوب حراري ×1", cart_value: "9.500 ر.ع", link: "https://roa-om.com", offer: "خصم 10% على كل الأكواب" };

    // ---------- السلات المتروكة ----------
    const cartMins = (c) => (Date.now() - new Date(c.updated_at).getTime()) / 6e4;
    const cartKind = (c) => (c.status === "recovered" ? "rec" : c.status === "dismissed" ? "off" : cartMins(c) < 30 ? "live" : "aband");
    function cartCustomer(c) { return c.phone ? A.customers.find((x) => x.phone === c.phone) : null; }
    function cartContactable(c) {
        if (c.status !== "open" || !c.phone || !c.consent) return false;
        const cu = cartCustomer(c);
        return !(cu && (!cu.marketing || cu.unsubscribed_at));
    }
    const cartItemsText = (c) => (c.items || []).map((i) => `• ${i.name}${Number(i.qty) > 1 ? ` ×${i.qty}` : ""}`).join("\n");

    // ---------- لوحة استعادة السلات: أرقام فعلية فقط ----------
    // «استعادة» = اشترى خلال 7 أيام بعد تذكير جهّزته أنت. من اشترى دون تذكير لا يُحسب استعادة.
    // المبيعات المؤكدة = طلبات حالتها «تم التسليم» فقط، والباقي يظهر منفصلاً كـ«بانتظار الاكتمال».
    const REC_WINDOW_MS = 7 * 864e5;
    function cartOrder(c) { return c.recovered_order ? (A.orders || []).find((o) => o.order_no === c.recovered_order) : null; }
    function cartAfterReminder(c) {
        if (c.status !== "recovered" || !c.reminded_at) return null;
        const o = cartOrder(c);
        if (!o) return null;
        const dt = new Date(o.ordered_at || o.created_at).getTime() - new Date(c.reminded_at).getTime();
        return dt >= 0 && dt <= REC_WINDOW_MS ? o : null;
    }
    function cartStats(days) {
        const all = mk().carts || [];
        const since = days ? Date.now() - days * 864e5 : 0;
        const inP = all.filter((c) => new Date(c.updated_at).getTime() >= since);
        const ab = inP.filter((c) => cartKind(c) === "aband");
        const reminded = inP.filter((c) => c.reminded_count > 0 && c.status !== "dismissed");
        const rec = inP.filter((c) => c.status === "recovered");
        const viaReminder = rec.map((c) => ({ c, o: cartAfterReminder(c) })).filter((x) => x.o);
        const confirmed = viaReminder.filter((x) => x.o.status === "delivered");
        const pending = viaReminder.filter((x) => x.o.status !== "delivered");
        const sum = (a, f) => a.reduce((t, x) => t + Number(f(x) || 0), 0);
        const top = new Map();
        ab.forEach((c) => (c.items || []).forEach((i) => { const e = top.get(i.name) || { name: i.name, carts: 0, qty: 0 }; e.carts += 1; e.qty += Number(i.qty) || 1; top.set(i.name, e); }));
        return {
            ab, abValue: sum(ab, (c) => c.total), reminded: reminded.length, rec: rec.length, viaReminder: viaReminder.length,
            noReminder: rec.length - viaReminder.length, confirmedSales: sum(confirmed, (x) => x.o.total), confirmedN: confirmed.length,
            pendingSales: sum(pending, (x) => x.o.total), pendingN: pending.length,
            rate: reminded.length ? Math.round((viaReminder.length / reminded.length) * 100) : null,
            top: [...top.values()].sort((a, b) => b.carts - a.carts || b.qty - a.qty).slice(0, 5)
        };
    }
    function cartDashboard() {
        const days = mk().cartDays;
        const st = cartStats(days);
        const maxTop = st.top.length ? st.top[0].carts : 1;
        return `<div class="seg mk-seg" role="group" aria-label="الفترة">${[[7, "7 أيام"], [30, "30 يوماً"], [0, "الكل"]].map(([v, l]) => `<button type="button" data-a="mk-cart-days" data-mk-v="${v}" aria-pressed="${days === v}">${l}</button>`).join("")}</div>
            <div class="ob-stats">
                <div><small>سلات متروكة</small><b>${st.ab.length}</b></div>
                <div><small>قيمتها</small><b>${money(st.abValue)}</b></div>
                <div><small>استُعيدت بعد تذكير</small><b>${st.viaReminder}</b></div>
                <div><small>نسبة الاستعادة</small><b>${st.rate === null ? "غير متوفر" : st.rate + "%"}</b>${st.rate === null ? "" : `<small>${st.viaReminder} من ${st.reminded} ذُكّروا</small>`}</div>
                <div><small>مبيعات الاستعادة (مكتملة)</small><b>${money(st.confirmedSales)}</b><small>${st.confirmedN} طلب تم تسليمه</small></div>
                <div><small>بانتظار الاكتمال</small><b>${money(st.pendingSales)}</b><small>${st.pendingN} طلب لم يُسلَّم بعد، لا يُحتسب مبيعاً</small></div>
            </div>
            ${st.noReminder ? `<p class="adm-muted">${st.noReminder} سلة اشترى أصحابها ولم تُحسب استعادة (اشتروا دون تذكير منك، أو بعد أكثر من 7 أيام من التذكير).</p>` : ""}
            <section class="mk-top"><h4>أكثر المنتجات في السلات المتروكة</h4>${st.top.length ? st.top.map((x) => `<div class="mk-toprow"><span>${esc(x.name)}</span><b>${x.carts} سلة</b><i style="width:${Math.round((x.carts / maxTop) * 100)}%"></i></div>`).join("") : `<p class="adm-muted">غير متوفر: لا توجد سلات متروكة في هذه الفترة.</p>`}</section>`;
    }
    const remindedRecently = (c) => c.reminded_at && Date.now() - new Date(c.reminded_at).getTime() < 864e5;

    function renderCarts() {
        const body = $("#ordersBody");
        const m = mk();
        const all = m.carts;
        const ab = all.filter((c) => cartKind(c) === "aband");
        const rec = all.filter((c) => c.status === "recovered");
        const flt = m.cartFilter;
        const list = all.filter((c) => (flt === "all" ? true : flt === "contact" ? cartKind(c) === "aband" && cartContactable(c) : flt === "rec" ? c.status === "recovered" : cartKind(c) === "aband"));
        const sum = (a) => a.reduce((s, c) => s + Number(c.total || 0), 0);
        const label = { aband: ["متروكة", "aband"], live: ["نشطة الآن", "live"], rec: ["اشترى ✅", "rec"], off: ["مُتجاهلة", "off"] };
        body.innerHTML = `
            <p class="adm-note">تُسجَّل السلة عندما يضيف الزائر منتجاً، ولا يُحفظ رقمه إلا إذا كتبه في صفحة الطلب مع تفعيل «أرسلوا لي العروض». لا تُرسل أي رسالة تلقائياً: أنت تراجع وتضغط «تذكير» ثم تُرسل من واتساب. السلة المكتملة تُستبعد تلقائياً. القيمة قبل الخصومات والتوصيل.</p>
            ${cartDashboard()}
            <div class="seg mk-seg" role="group" aria-label="تصفية السلات">${[["abandoned", "متروكة"], ["contact", "يمكن التواصل"], ["rec", "مستعادة"], ["all", "الكل"]].map(([v, l]) => `<button type="button" data-a="mk-cart-filter" data-mk-v="${v}" aria-pressed="${flt === v}">${l}</button>`).join("")}</div>
            ${list.length ? list.map((c) => {
                const [kl0, kc] = label[cartKind(c)];
                const kl = kc === "rec" ? (cartAfterReminder(c) ? "اشترى بعد تذكيرك ✅" : "اشترى دون تذكير") : kl0;
                const cu = cartCustomer(c);
                const can = cartContactable(c);
                return `<article class="oc mk-cart ${kc}">
                    <header class="oc-head"><b>${c.phone ? `<span dir="ltr">+${esc(c.phone)}</span>${cu && cu.name ? ` · ${esc(cu.name)}` : ""}` : "زائر بدون رقم"}</b><span class="oc-wait ${kc === "aband" ? "new" : ""}">${kl}</span></header>
                    <ul class="mk-items">${(c.items || []).map((i) => `<li>${esc(i.name)}${Number(i.qty) > 1 ? ` ×${i.qty}` : ""}</li>`).join("")}</ul>
                    <p class="adm-muted">القيمة <b>${money(c.total)}</b> · آخر نشاط ${esc(sinceText(c.updated_at))}${c.reminded_count ? ` · ذُكّر ${c.reminded_count}× (آخرها ${esc(sinceText(c.reminded_at))})` : ""}${c.recovered_order ? ` · الطلب <span dir="ltr">${esc(c.recovered_order)}</span>` : ""}</p>
                    ${c.status === "open" && !can ? `<p class="adm-muted">${c.phone ? (cu && (!cu.marketing || cu.unsubscribed_at) ? "العميل لا يستقبل الرسائل التسويقية." : "لا توجد موافقة على الرسائل.") : "لا يمكن التواصل: لم يكتب رقمه."}</p>` : ""}
                    ${c.status === "open" ? `<p class="adm-muted">الموافقة التسويقية: ${can ? "<b>موافق ✓</b> (كتب رقمه ووافق في صفحة الطلب) · الوسيلة: واتساب" : "<b>لا توجد</b> · لا يمكن التواصل"}</p>` : ""}
                    <div class="oc-actions">
                        ${can ? `<button type="button" class="ab-mini wa" data-a="mk-cart-remind" data-mk-id="${esc(c.id)}">✉️ جهّز تذكير</button>` : ""}
                        ${c.status === "open" ? `<button type="button" class="ab-mini" data-a="mk-cart-dismiss" data-mk-id="${esc(c.id)}">تجاهل</button>` : ""}
                        <button type="button" class="ab-mini danger" data-a="mk-cart-del" data-mk-id="${esc(c.id)}">🗑️ حذف</button>
                    </div>
                </article>`;
            }).join("") : `<div class="adm-empty">${all.length ? "لا توجد سلات في هذا التصنيف." : "لا توجد سلات مسجّلة بعد. تبدأ التسجيل من الآن مع أي زائر يضيف منتجاً للسلة."}</div>`}`;
    }

    async function mkCampaignByCode(code, name, kind) {
        const { data } = await sb.from("campaigns").select("id,code").eq("code", code).maybeSingle();
        if (data) return data;
        const { data: row, error } = await sb.from("campaigns").insert({ code, name, kind, audience: "cart", created_by: await actorEmail() }).select("id,code").single();
        if (error) throw error;
        mk().camps = null;
        return row;
    }
    async function actorEmail() {
        try { const { data } = await sb.auth.getSession(); return (data && data.session && data.session.user && data.session.user.email) || ""; } catch { return ""; }
    }

    function openCartRemind(id) {
        const c = mk().carts.find((x) => x.id === id);
        if (!c) return;
        const cu = cartCustomer(c);
        const vars = { name: firstName(cu && cu.name), store: ATHR.storeName(cfg()), items: cartItemsText(c), cart_value: money(c.total), link: siteLink(`${ATHR.base()}?ref=offer&cmp=cart`), order_no: "", total: "", offer: "" };
        const text = `${tplText("cart_reminder", vars)}\n\n${optOutLines(cu)}`;
        openOrderSheet(`${offerSheetHead("✉️ تذكير بالسلة")}
            <div class="af-stack">
                ${remindedRecently(c) ? `<p class="adm-note">⚠️ ذُكّر هذا العميل خلال آخر 24 ساعة (${esc(sinceText(c.reminded_at))}). تجنّب التكرار.</p>` : ""}
                <p class="adm-sentence">لـ <b dir="ltr">+${esc(c.phone)}</b> · سلة بقيمة <b>${money(c.total)}</b>. عدّل النص إذا تحب، ثم افتح واتساب وأرسلها بنفسك. القالب من تبويب «القوالب».</p>
                <textarea class="ai" id="mkCartText" rows="10">${esc(text)}</textarea>
                <button class="ab ab-primary ab-block" type="button" data-a="mk-cart-send" data-mk-id="${esc(c.id)}">${ATHR.views.waIcon()}افتح واتساب للعميل</button>
                <p class="adm-muted">لا تُرسل الرسالة من المتجر. بعد فتح واتساب نسجّل أنك ذكّرته حتى لا تكرر عليه.</p>
            </div>`);
    }

    async function cartSend(id) {
        const c = mk().carts.find((x) => x.id === id);
        const ta = $("#mkCartText");
        if (!c || !ta) return;
        window.open(ATHR.waLink(ATHR.customerWhatsapp(c.phone, "XX"), ta.value), "_blank", "noopener");
        c.reminded_at = new Date().toISOString();
        c.reminded_count = (c.reminded_count || 0) + 1;
        const { error } = await sb.from("abandoned_carts").update({ reminded_at: c.reminded_at, reminded_count: c.reminded_count }).eq("id", c.id);
        try {
            const camp = await mkCampaignByCode("cart", "تذكير السلات المتروكة", "cart");
            await sb.from("campaign_sends").upsert({ campaign_id: camp.id, phone: c.phone });
        } catch { /* السجل اختياري */ }
        logAdmin("تذكير بسلة متروكة", c.phone, money(c.total));
        if (error) toast("تعذر تسجيل التذكير");
        closeOrderSheet();
        renderCarts();
    }

    // ---------- الحملات ----------
    function newCampCode() {
        return `c${Date.now().toString(36).slice(-4)}${Math.random().toString(36).slice(2, 5)}`;
    }
    async function createCampaign(st) {
        const kindName = CAMP_KINDS.find(([k]) => k === st.kind);
        const name = String(st.name || "").trim().slice(0, 80) || `${st.product ? st.product.name : "رسالة عامة"} · ${dayText(new Date())}`;
        const { data, error } = await sb.from("campaigns").insert({
            code: newCampCode(), name, kind: kindName ? st.kind : "offer", audience: st.single ? "single" : st.audience,
            message: String(st.text || "").slice(0, 2000), product_id: st.product ? st.product.id : null, created_by: await actorEmail()
        }).select("id,code,name").single();
        if (error) throw error;
        mk().camps = null;
        logAdmin("إنشاء حملة", name, `${st.single ? "عميل واحد" : (OFFER_AUDIENCE.find(([k]) => k === st.audience) || [])[1] || ""}`);
        return data;
    }

    function campStats(camp) {
        const orders = (A.orders || []).filter((o) => o.campaign === camp.code && !o.hidden);
        const sent = mk().sends[camp.id] || 0;
        return { sent, orders: orders.length, sales: orders.reduce((s, o) => s + Number(o.total || 0), 0) };
    }

    function renderCampaigns() {
        const body = $("#ordersBody");
        const list = mk().camps;
        const tot = list.reduce((a, c) => { const s = campStats(c); a.sent += s.sent; a.orders += s.orders; a.sales += s.sales; return a; }, { sent: 0, orders: 0, sales: 0 });
        const optedIn = A.customers.filter((c) => c.marketing && !c.unsubscribed_at).length;
        body.innerHTML = `
            <p class="adm-note">الحملة = رسالة تُرسل لعملاء وافقوا على العروض. واتساب لا يسمح بالإرسال التلقائي هنا، فتضغط «أرسل» لكل عميل ونسجّل من فُتحت له الرسالة (وليس تسليماً مؤكداً). الطلبات تُنسب للحملة عندما يطلب العميل من رابطها خلال 7 أيام. كل رسالة فيها رابط إلغاء الاشتراك.</p>
            <div class="offer-hero"><div class="oh-txt"><b>📣 حملة جديدة</b><small>اختر المنتج والرسالة والفئة (متكررون، غائبون، جدد…)، أو رسالة مناسبة.</small></div>
                <button class="ab ab-primary" type="button" data-a="offer-open"${optedIn ? "" : " disabled"}>إنشاء حملة (${optedIn})</button></div>
            <div class="ob-stats">
                <div><small>الحملات</small><b>${list.length}</b></div>
                <div><small>فُتحت لهم رسالة</small><b>${tot.sent}</b></div>
                <div><small>طلبات منها</small><b>${tot.orders}</b></div>
                <div><small>مبيعاتها</small><b>${money(tot.sales)}</b></div>
            </div>
            ${list.length ? list.map((c) => {
                const s = campStats(c);
                const kind = (CAMP_KINDS.find(([k]) => k === c.kind) || [, "عرض"])[1];
                const aud = c.audience === "single" ? "عميل واحد" : c.audience === "cart" ? "سلات" : (OFFER_AUDIENCE.find(([k]) => k === c.audience) || [, ""])[1];
                return `<article class="oc mk-camp">
                    <header class="oc-head"><b>${esc(c.name)}</b><span class="oc-wait">${esc(kind)}</span></header>
                    <p class="adm-muted">${esc(dayText(c.created_at))}${aud ? ` · ${esc(aud)}` : ""} · الرمز <span dir="ltr">${esc(c.code)}</span></p>
                    <div class="or-grid"><div><small>فُتحت لهم</small><b>${s.sent}</b></div><div><small>طلبوا</small><b>${s.orders}</b></div><div><small>المبيعات</small><b>${money(s.sales)}</b></div><div><small>نسبة الطلب</small><b>${s.sent && s.orders <= s.sent ? `${Math.round((s.orders / s.sent) * 100)}%` : "—"}</b></div></div>
                    ${c.message ? `<details class="mk-msg"><summary>نص الرسالة</summary><pre>${esc(c.message)}</pre></details>` : ""}
                </article>`;
            }).join("") : `<div class="adm-empty">لا توجد حملات مسجّلة بعد. أول حملة ترسلها من هنا (أو من استوديو العروض) تظهر نتائجها هنا.</div>`}`;
    }

    // ---------- القوالب ----------
    function renderTemplates() {
        const body = $("#ordersBody");
        const m = mk();
        const keys = Object.keys(TPL_DEFAULTS);
        body.innerHTML = `
            <p class="adm-note">كل قالب قابل للتعديل. المتغيرات: <span dir="ltr">{name} {order_no} {total} {store} {items} {cart_value} {link} {offer}</span>. السطر الذي متغيره فارغ يُحذف تلقائياً. قوالب الطلب تظهر في بطاقة كل طلب (زر «💬 رسالة»)، وقالب السلة في تبويب السلات. القالبان التسويقيان يُضاف لهما رابط إلغاء الاشتراك.</p>
            ${keys.map((k) => {
                const t = m.tpls[k];
                return `<article class="oc mk-tpl" data-tpl="${k}">
                    <header class="oc-head"><b>${esc(t.title)}</b>${TPL_MARKETING.has(k) ? `<span class="oc-wait">تسويقي</span>` : ""}</header>
                    <textarea class="ai" id="tpl-${k}" rows="6" maxlength="1500">${esc(t.body)}</textarea>
                    <div class="mk-prev" id="tplPrev-${k}"></div>
                    <div class="oc-actions">
                        <button type="button" class="ab-mini" data-a="mk-tpl-prev" data-mk-key="${k}">👀 معاينة</button>
                        <button type="button" class="ab-mini prep" data-a="mk-tpl-save" data-mk-key="${k}">حفظ</button>
                        <button type="button" class="ab-mini" data-a="mk-tpl-reset" data-mk-key="${k}">استرجاع الأصلي</button>
                    </div>
                </article>`;
            }).join("")}`;
    }
    async function tplSave(key) {
        const ta = $(`#tpl-${key}`);
        const m = mk();
        if (!ta) return;
        const text = ta.value.trim();
        if (!text) { toast("اكتب نص القالب"); return; }
        const row = { key, title: m.tpls[key].title, body: text.slice(0, 1500), enabled: true, updated_at: new Date().toISOString() };
        const { error } = await sb.from("message_templates").upsert(row);
        if (error) { toast("تعذر حفظ القالب"); return; }
        m.tpls[key] = { ...row, saved: true };
        logAdmin("تعديل قالب رسالة", row.title, "");
        toast("حُفظ القالب ✓");
    }
    function tplPreview(key) {
        const ta = $(`#tpl-${key}`);
        const box = $(`#tplPrev-${key}`);
        if (!ta || !box) return;
        const m = mk();
        const prev = m.tpls[key].body;
        m.tpls[key].body = ta.value;
        const txt = tplText(key, SAMPLE_VARS);
        m.tpls[key].body = prev;
        box.innerHTML = `<div class="wa-chat"><div class="wa-bubble"><div class="wa-text">${esc(txt).replace(/\*([^*\n]+)\*/g, "<b>$1</b>").replace(/\n/g, "<br>")}</div></div></div>`;
    }

    // رسائل الطلب بالقوالب (زر «💬 رسالة» في بطاقة الطلب)
    async function openOrderMessages(id) {
        const o = A.orders.find((x) => x.id === id);
        if (!o || !o.phone) return;
        if (!mk().tpls) { try { await mkLoadTemplates(); } catch { mk().tpls = null; } }
        if (!mk().tpls) { mk().tpls = {}; Object.entries(TPL_DEFAULTS).forEach(([key, [title, body]]) => { mk().tpls[key] = { key, title, body, enabled: true }; }); }
        const vars = { name: firstName(o.customer_name), store: ATHR.storeName(cfg()), order_no: o.order_no || "", total: money(o.total), items: "", cart_value: "", link: "", offer: "" };
        openOrderSheet(`${offerSheetHead("💬 رسالة للعميل")}
            <div class="af-stack">
                <p class="adm-muted">اختر القالب ثم أرسله من واتساب. يمكنك تعديل القوالب من الدفتر ← القوالب.</p>
                ${TPL_ORDER_KEYS.map((k) => `<div class="mk-msgrow"><b>${esc(mk().tpls[k].title)}</b><pre>${esc(tplText(k, vars))}</pre><button type="button" class="ab-mini wa" data-a="mk-order-send" data-mk-id="${esc(o.id)}" data-mk-key="${k}">أرسل في واتساب</button></div>`).join("")}
            </div>`);
    }

    // ---------- تقرير التسويق ----------
    function renderMarketingReport() {
        const body = $("#ordersBody");
        const m = mk();
        const days = m.days;
        const since = days ? Date.now() - days * 864e5 : 0;
        const live = (A.orders || []).filter((o) => !o.hidden).slice().sort((a, b) => new Date(a.ordered_at || a.created_at) - new Date(b.ordered_at || b.created_at));
        const seen = new Set();
        let repeatOrders = 0;
        const repeaters = new Set();
        const inP = [];
        live.forEach((o) => {
            const t = new Date(o.ordered_at || o.created_at).getTime();
            const ph = normPhone(o);
            const isRepeat = ph && seen.has(ph);
            if (ph) seen.add(ph);
            if (t >= since) { inP.push(o); if (isRepeat) { repeatOrders++; repeaters.add(ph); } }
        });
        const cs = A.customers;
        const newCust = cs.filter((c) => c.first_order_at && new Date(c.first_order_at).getTime() >= since).length;
        const repeatCust = cs.filter((c) => c.orders_count > 1).length;
        const carts = m.carts || [];
        const upd = (c) => new Date(c.updated_at).getTime() >= since;
        const ab = carts.filter((c) => cartKind(c) === "aband" && upd(c));
        const rec = carts.filter((c) => c.status === "recovered" && upd(c));
        const sum = (a, f) => a.reduce((s, x) => s + Number(f(x) || 0), 0);
        const campOrders = inP.filter((o) => o.campaign);
        const legacyOffer = inP.filter((o) => o.channel === "offer" && !o.campaign);
        const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : "—");
        const stat = (l, v, s) => `<div><small>${l}</small><b>${v}</b>${s ? `<small class="adm-muted">${s}</small>` : ""}</div>`;
        body.innerHTML = `
            <div class="seg mk-seg" role="group" aria-label="الفترة">${[[7, "7 أيام"], [30, "30 يوم"], [90, "90 يوم"], [0, "كل الفترة"]].map(([v, l]) => `<button type="button" data-a="mk-days" data-mk-v="${v}" aria-pressed="${days === v}">${l}</button>`).join("")}</div>
            <section class="prof-sec"><h3>👥 العملاء</h3><div class="ob-stats">
                ${stat("عملاء جدد", newCust)}
                ${stat("عملاء متكررون (الكل)", repeatCust, `من ${cs.length} عميل`)}
                ${stat("معدل تكرار الشراء", pct(repeatCust, cs.length), "عملاء طلبوا أكثر من مرة")}
                ${stat("طلبات متكررة بالفترة", repeatOrders, `من ${repeaters.size} عميل`)}
            </div></section>
            <section class="prof-sec"><h3>🛒 السلات المتروكة</h3><div class="ob-stats">
                ${stat("متروكة", ab.length, money(sum(ab, (c) => c.total)))}
                ${stat("مستعادة", rec.length, money(sum(rec, (c) => c.total)))}
                ${stat("نسبة الاستعادة", pct(rec.length, rec.length + ab.length))}
            </div>${carts.length ? "" : `<p class="adm-muted">لا توجد سلات مسجّلة بعد: التسجيل بدأ مع هذا التحديث.</p>`}</section>
            <section class="prof-sec"><h3>📣 الحملات</h3><div class="ob-stats">
                ${stat("طلبات من الحملات", campOrders.length)}
                ${stat("مبيعات الحملات", money(sum(campOrders, (o) => o.total)))}
                ${stat("طلبات من روابط عروض قديمة", legacyOffer.length, "قبل نظام الحملات")}
            </div>${campOrders.length ? "" : `<p class="adm-muted">لا توجد طلبات منسوبة لحملات بعد. تظهر هنا عندما يطلب عميل من رابط حملة أرسلتها من تبويب الحملات.</p>`}</section>
            <section class="prof-sec"><h3>🔔 الموافقات</h3><div class="ob-stats">
                ${stat("يقبلون العروض", cs.filter((c) => c.marketing && !c.unsubscribed_at).length)}
                ${stat("لهم تاريخ موافقة", cs.filter((c) => c.marketing && c.marketing_at).length)}
                ${stat("أُوقف استقبالهم", cs.filter((c) => c.unsubscribed_at).length)}
            </div></section>
            <p class="adm-muted">الأرقام محسوبة من ${live.length >= 1000 ? "آخر 1000 طلب" : "كل الطلبات الظاهرة"}، وطلبات الحملات تُنسب من لحظة تفعيل هذا النظام فقط. المبيعات = إجمالي الطلبات شامل التوصيل، وليست ربحاً.</p>`;
    }

    // ---------- النقرات ----------
    async function mktClick(d) {
        const m = mk();
        switch (d.a) {
            case "mk-cart-days": m.cartDays = Number(d.mkV); renderCarts(); return true;
            case "mk-cart-filter": m.cartFilter = d.mkV; renderCarts(); return true;
            case "mk-cart-remind": openCartRemind(d.mkId); return true;
            case "mk-cart-send": await cartSend(d.mkId); return true;
            case "mk-cart-dismiss": {
                const c = m.carts.find((x) => x.id === d.mkId);
                if (!c) return true;
                const { error } = await sb.from("abandoned_carts").update({ status: "dismissed" }).eq("id", c.id);
                if (error) { toast("تعذر الحفظ"); return true; }
                c.status = "dismissed";
                renderCarts();
                return true;
            }
            case "mk-cart-del": {
                if (!(await askConfirm("حذف هذه السلة من السجل؟", "حذف"))) return true;
                const { error } = await sb.from("abandoned_carts").delete().eq("id", d.mkId);
                if (error) { toast("تعذر الحذف"); return true; }
                m.carts = m.carts.filter((x) => x.id !== d.mkId);
                renderCarts();
                return true;
            }
            case "mk-tpl-prev": tplPreview(d.mkKey); return true;
            case "mk-tpl-save": await tplSave(d.mkKey); tplPreview(d.mkKey); return true;
            case "mk-tpl-reset": {
                const def = TPL_DEFAULTS[d.mkKey];
                if (!def || !(await askConfirm("استرجاع النص الأصلي لهذا القالب؟", "استرجاع"))) return true;
                const ta = $(`#tpl-${d.mkKey}`);
                if (ta) ta.value = def[1];
                await tplSave(d.mkKey);
                tplPreview(d.mkKey);
                return true;
            }
            case "mk-days": m.days = Number(d.mkV); renderMarketingReport(); return true;
            case "mk-order-msg": await openOrderMessages(d.mkId); return true;
            case "mk-order-send": {
                const o = A.orders.find((x) => x.id === d.mkId);
                if (!o) return true;
                const vars = { name: firstName(o.customer_name), store: ATHR.storeName(cfg()), order_no: o.order_no || "", total: money(o.total), items: "", cart_value: "", link: "", offer: "" };
                window.open(customerWa(o, tplText(d.mkKey, vars)), "_blank", "noopener");
                return true;
            }
            case "mk-copy-unsub": {
                const c = A.customers.find((x) => x.phone === d.mkPhone);
                if (c) ATHR.store.copyText(unsubLink(c), "نُسخ رابط إلغاء الاشتراك ✓");
                return true;
            }
            default: return false;
        }
    }

    // =====================================================
    // تحليلات المتجر: كل رقم من الطلبات والمنتجات والزيارات المسجّلة فعلاً
    // ما لا يوجد له مصدر في البيانات يظهر «غير متوفر» مع السبب، ولا يُقدَّر.
    // =====================================================

    const AN_PERIODS = [["today", "اليوم"], ["7", "7 أيام"], ["30", "30 يوم"], ["90", "90 يوم"], ["month", "هذا الشهر"], ["prev", "الشهر السابق"], ["custom", "مخصص"]];
    const AN_STATUS = [["all", "كل الحالات"], ["new", "جديد"], ["preparing", "جاري التجهيز"], ["delivered", "تم التسليم"]];
    const ORDER_COLS = "id,order_no,ordered_at,created_at,status,hidden,source,channel,customer_name,phone,country,governorate,wilaya,delivery_name,payment_name,payment_type,items,items_text,subtotal,discount,coupon_discount,delivery_price,total,campaign,gift,coupon,discount_label,utm_source,utm_medium,utm_campaign,utm_content";

    function anState() {
        if (!A.an) A.an = { p: "30", from: "", to: "", product: "", cat: "", status: "all", ch: "all", gran: "day", orders: null, stats: null, loading: false, err: "", truncated: false, costs: {} };
        return A.an;
    }

    async function anPaged(make, pageSize = 1000, maxPages = 12) {
        const out = [];
        for (let i = 0; i < maxPages; i++) {
            const { data, error } = await make().range(i * pageSize, (i + 1) * pageSize - 1);
            if (error) throw error;
            out.push(...(data || []));
            if (!data || data.length < pageSize) return { rows: out, truncated: false };
        }
        return { rows: out, truncated: true };
    }

    async function loadCosts() {
        try {
            const { data, error } = await sb.from("product_costs").select("product_id,cost");
            if (error) throw error;
            const map = {};
            (data || []).forEach((r) => { map[r.product_id] = Number(r.cost); });
            anState().costs = map;
            A.costsLoaded = true;
        } catch { /* اختياري: بدون تكاليف تبقى الأرباح غير متوفرة */ }
    }

    async function anLoad() {
        const S = anState();
        if (S.loading) return;
        S.loading = true;
        S.err = "";
        try {
            const [o, st] = await Promise.all([
                anPaged(() => sb.from("orders").select(ORDER_COLS).order("ordered_at", { ascending: false })),
                anPaged(() => sb.from("stats_daily").select("day,key,n").order("day", { ascending: false }), 1000, 30),
                loadCosts(),
                mkLoadCampaigns().catch(() => {}),
                (finState().loaded ? Promise.resolve() : loadFinance().catch(() => {}))
            ]);
            S.orders = o.rows;
            S.truncated = o.truncated;
            S.stats = st.rows;
        } catch (e) {
            S.err = (e && e.message) || "تعذر التحميل";
        }
        S.loading = false;
        if (A.view === "orders" && A.book === "an") renderAnalytics();
    }

    function anRange() {
        const S = anState();
        const today = muscatDay();
        let from = today, to = today;
        if (S.p === "7") from = dayAdd(today, -6);
        else if (S.p === "30") from = dayAdd(today, -29);
        else if (S.p === "90") from = dayAdd(today, -89);
        else if (S.p === "month") from = `${today.slice(0, 7)}-01`;
        else if (S.p === "prev") {
            const m = addMonths(today.slice(0, 7), -1);
            from = `${m}-01`;
            to = dayAdd(`${addMonths(m, 1)}-01`, -1);
        } else if (S.p === "custom") {
            from = S.from || dayAdd(today, -29);
            to = S.to || today;
            if (from > to) [from, to] = [to, from];
            if (to > today) to = today;
            if (dayDiff(from, to) > 730) from = dayAdd(to, -730);
        }
        const len = dayDiff(from, to) + 1;
        return { from, to, len, pFrom: dayAdd(from, -len), pTo: dayAdd(from, -1) };
    }

    const anProducts = () => (A.draft ? A.draft.products : A.server ? A.server.products : []) || [];
    const anCats = () => (A.draft ? A.draft.categories : A.server ? A.server.categories : []) || [];
    const anCatOf = (id) => {
        const p = anProducts().find((x) => x.id === id);
        return p ? p.category_id || "" : "";
    };
    const anCatName = (id) => (anCats().find((c) => c.id === id) || {}).name || "غير محدد";
    const anDay = (o) => muscatDay(new Date(o.ordered_at || o.created_at).getTime());
    const anPct = (a, b) => (b > 0 ? `${Math.round((a / b) * 1000) / 10}%` : NA);

    // الطلبات المطابقة للفلاتر ضمن فترة. الطلبات المخفية تُستبعد دائماً من كل الأرقام.
    function anOrders(from, to) {
        const S = anState();
        return (S.orders || []).filter((o) => {
            if (o.hidden) return false;
            const d = anDay(o);
            if (d < from || d > to) return false;
            if (S.status !== "all" && o.status !== S.status) return false;
            if (S.ch !== "all" && (o.channel || "direct") !== S.ch) return false;
            if (S.product || S.cat) return (o.items || []).some(anMatch);
            return true;
        });
    }
    const anMatch = (it) => {
        const S = anState();
        if (S.product && it.id !== S.product) return false;
        if (S.cat && anCatOf(it.id) !== S.cat) return false;
        return true;
    };
    const anItemMode = () => Boolean(anState().product || anState().cat);
    const anCost = (id) => {
        const c = anState().costs[id];
        return c === undefined || c === null ? null : Number(c);
    };

    function anAgg(list) {
        const item = anItemMode();
        const a = { n: list.length, sales: 0, delivery: 0, discount: 0, qty: 0, new: 0, preparing: 0, delivered: 0, revCosted: 0, revAll: 0, cost: 0 };
        list.forEach((o) => {
            const its = (o.items || []).filter((it) => !item || anMatch(it));
            a.sales += item ? its.reduce((s, it) => s + Number(it.total || 0), 0) : Number(o.total || 0);
            a.delivery += Number(o.delivery_price || 0);
            a.discount += Number(o.discount || 0) + Number(o.coupon_discount || 0);
            a.qty += its.reduce((s, it) => s + (Number(it.qty) || 0), 0);
            if (a[o.status] !== undefined) a[o.status]++;
            its.forEach((it) => {
                const rev = Number(it.total || 0);
                const c = anCost(it.id);
                a.revAll += rev;
                if (c !== null) { a.revCosted += rev; a.cost += c * (Number(it.qty) || 0); }
            });
        });
        a.sales = r3(a.sales);
        a.delivery = r3(a.delivery);
        a.discount = r3(a.discount);
        a.cost = r3(a.cost);
        a.avg = a.n ? r3(a.sales / a.n) : 0;
        a.perOrderQty = a.n ? Math.round((a.qty / a.n) * 100) / 100 : 0;
        a.net = item ? a.sales : r3(a.sales - a.delivery);
        a.profit = a.revCosted > 0 ? r3(a.revCosted - a.cost) : null;
        a.coverage = a.revAll > 0 ? a.revCosted / a.revAll : 0;
        return a;
    }

    // عملاء جدد/متكررون: من كل الطلبات الظاهرة (لا يتأثر بفلتر المنتج)
    function anCustomers(range) {
        const first = new Map();
        const all = (anState().orders || []).filter((o) => !o.hidden && o.phone).slice().sort((x, y) => new Date(x.ordered_at || x.created_at) - new Date(y.ordered_at || y.created_at));
        let fresh = 0, repeat = 0;
        const seenIn = new Set();
        all.forEach((o) => {
            const ph = ATHR.customerWhatsapp(o.phone, o.country || "OM");
            const d = anDay(o);
            const had = first.has(ph);
            if (!had) first.set(ph, d);
            if (d >= range.from && d <= range.to && !seenIn.has(ph)) {
                seenIn.add(ph);
                if (!had) fresh++; else repeat++;
            }
        });
        return { fresh, repeat, active: seenIn.size };
    }

    function anProductRows(range) {
        const S = anState();
        const list = anOrders(range.from, range.to);
        const prevList = anOrders(range.pFrom, range.pTo);
        const acc = (orders) => {
            const m = new Map();
            orders.forEach((o) => (o.items || []).forEach((it) => {
                if (anItemMode() && !anMatch(it)) return;
                const key = it.id || it.label || it.name;
                if (!key) return;
                const r = m.get(key) || { id: it.id || "", name: it.name || it.label || "", qty: 0, rev: 0, cost: 0, costed: 0 };
                const q = Number(it.qty) || 0;
                r.qty += q;
                r.rev += Number(it.total) || 0;
                const c = anCost(it.id);
                if (c !== null) { r.cost += c * q; r.costed += Number(it.total) || 0; }
                m.set(key, r);
            }));
            return m;
        };
        const cur = acc(list);
        const prev = acc(prevList);
        const total = Array.from(cur.values()).reduce((s, r) => s + r.rev, 0);
        const rows = [];
        const seen = new Set();
        anProducts().forEach((p) => {
            if (S.product && p.id !== S.product) return;
            if (S.cat && p.category_id !== S.cat) return;
            seen.add(p.id);
            const r = cur.get(p.id) || { qty: 0, rev: 0, cost: 0, costed: 0 };
            rows.push({ id: p.id, name: p.name, cat: anCatName(p.category_id), visible: p.is_visible !== false, stock: ATHR.stockOf(p), qty: r.qty, rev: r3(r.rev), unitCost: anCost(p.id), cost: r.costed > 0 ? r3(r.cost) : null, profit: r.costed > 0 ? r3(r.costed - r.cost) : null, partial: r.costed > 0 && r.costed < r.rev - 0.0005, prevQty: (prev.get(p.id) || {}).qty || 0 });
        });
        cur.forEach((r, key) => {
            if (seen.has(key) || seen.has(r.id)) return;
            rows.push({ id: r.id, name: `${r.name} (غير موجود حالياً)`, cat: "—", visible: false, stock: null, qty: r.qty, rev: r3(r.rev), unitCost: null, cost: r.costed > 0 ? r3(r.cost) : null, profit: r.costed > 0 ? r3(r.costed - r.cost) : null, partial: false, prevQty: (prev.get(key) || {}).qty || 0, gone: true });
        });
        const perDay = range.len || 1;
        rows.forEach((r) => {
            r.share = total > 0 ? r.rev / total : null;
            r.turnover = r.stock !== null && r.qty + r.stock > 0 ? r.qty / (r.qty + r.stock) : null;
            r.cover = r.stock !== null && r.qty > 0 ? Math.round((r.stock / (r.qty / perDay)) * 10) / 10 : null;
        });
        return rows.sort((a, b) => b.rev - a.rev || b.qty - a.qty);
    }

    // ---------- رسوم ----------
    function anBars(cur, prev, from, step, kind) {
        const count = cur.length;
        const max = Math.max(1, ...cur, ...prev);
        const W = 340, H = 170, padL = 6, padR = 38, padT = 12, padB = 24;
        const plotW = W - padL - padR, plotH = H - padT - padB;
        const gw = plotW / count;
        const bw = Math.max(2, Math.min(18, gw - 2));
        const y = (v) => padT + plotH - (v / max) * plotH;
        const fmt = (v) => (kind === "sales" ? (v >= 1000 ? `${Math.round(v / 100) / 10}K` : String(Math.round(v * 10) / 10)) : String(Math.round(v)));
        const bars = cur.map((v, i) => {
            const x = W - padR - (i + 1) * gw + (gw - bw) / 2;
            const label = kind === "sales" ? money(v) : ordersAr(v);
            const pv = prev[i] || 0;
            return `<g><title>${dayLabel(dayAdd(from, i * step))}: ${esc(label)}</title>${pv > 0 ? `<rect class="dc-prev" x="${x}" y="${y(pv)}" width="${bw}" height="${padT + plotH - y(pv)}" rx="2"/>` : ""}${v > 0 ? `<rect class="dc-cur" x="${x + bw * 0.15}" y="${y(v)}" width="${bw * 0.7}" height="${padT + plotH - y(v)}" rx="2"/>` : ""}</g>`;
        }).join("");
        const grid = [0, max / 2, max].map((v) => `<line class="dc-g" x1="${padL}" x2="${W - padR}" y1="${y(v)}" y2="${y(v)}"/><text class="dc-t" x="${W - padR + 4}" y="${y(v) + 3.5}">${fmt(v)}</text>`).join("");
        return `<svg viewBox="0 0 ${W} ${H}" class="dash-svg" role="img">${grid}${bars}<text class="dc-t" x="${W - padR}" y="${H - 7}" text-anchor="end">${dayLabel(from)}</text><text class="dc-t" x="${padL}" y="${H - 7}" text-anchor="start">${dayLabel(dayAdd(from, (count - 1) * step))}</text></svg>`;
    }

    function anSeries(list, from, len, step, kind) {
        const count = Math.ceil(len / step);
        const arr = new Array(count).fill(0);
        const item = anItemMode();
        list.forEach((o) => {
            const i = Math.floor(dayDiff(from, anDay(o)) / step);
            if (i < 0 || i >= count) return;
            arr[i] += kind === "sales" ? (item ? (o.items || []).filter(anMatch).reduce((s, it) => s + Number(it.total || 0), 0) : Number(o.total || 0)) : 1;
        });
        return arr;
    }

    function anHBars(items, fmt) {
        const max = Math.max(0.0001, ...items.map((i) => i.v));
        return items.length ? `<div class="hb-list">${items.map((i) => `<div class="hb"><span class="hb-l">${esc(i.l)}</span><span class="hb-t"><i style="width:${Math.max(2, Math.round((i.v / max) * 100))}%"></i></span><b>${fmt(i.v)}</b></div>`).join("")}</div>` : `<p class="adm-muted">لا توجد بيانات في هذه الفترة.</p>`;
    }

    // ---------- الفترات الزمنية ----------
    function anBuckets(list, range, gran) {
        const keyOf = (d) => (gran === "month" ? d.slice(0, 7) : gran === "week" ? dayAdd(d, -new Date(`${d}T00:00:00Z`).getUTCDay()) : d);
        const m = new Map();
        const item = anItemMode();
        list.forEach((o) => {
            const k = keyOf(anDay(o));
            const b = m.get(k) || { k, n: 0, sales: 0, done: 0 };
            b.n++;
            b.sales += item ? (o.items || []).filter(anMatch).reduce((s, it) => s + Number(it.total || 0), 0) : Number(o.total || 0);
            if (o.status === "delivered") b.done++;
            m.set(k, b);
        });
        return Array.from(m.values()).sort((a, b) => (a.k < b.k ? 1 : -1));
    }

    function anRecs(range, cur, prev, rows, traffic, chRows) {
        const recs = [];
        const add = (kind, text) => recs.push({ kind, text });
        rows.forEach((r) => {
            if (r.qty >= 3 && r.prevQty >= 1 && r.qty >= r.prevQty * 1.5) add("up", `ارتفعت مبيعات «${r.name}»: ${piecesAr(r.qty)} مقابل ${piecesAr(r.prevQty)} في الفترة السابقة.`);
            if (r.prevQty >= 3 && r.qty <= r.prevQty * 0.5) add("down", `انخفض الطلب على «${r.name}»: ${piecesAr(r.qty)} مقابل ${piecesAr(r.prevQty)} في الفترة السابقة.`);
            if (r.stock !== null && r.visible) {
                const low = Number(cfg().sales.low_stock) || 0;
                if (r.stock <= 0 && (r.qty > 0 || r.prevQty > 0)) add("stock", `«${r.name}» نفد من المخزون وكان عليه طلب (${piecesAr(r.qty || r.prevQty)}). فكّر في إعادة التخزين.`);
                else if (r.cover !== null && r.cover <= 7) add("stock", `«${r.name}» يكفي نحو ${r.cover} يوم فقط (باقي ${r.stock}) بمعدل بيع الفترة.`);
                else if (r.stock > 0 && r.stock <= low && r.qty > 0) add("stock", `«${r.name}» قرب يخلص: باقي ${r.stock}.`);
            }
        });
        if (cur.n >= 5 && prev.n >= 5 && prev.avg > 0 && cur.avg < prev.avg * 0.85) add("down", `انخفض متوسط قيمة الطلب إلى ${money(cur.avg)} من ${money(prev.avg)} (-${Math.round((1 - cur.avg / prev.avg) * 100)}%). جرّب باقات أو عروض «اشترِ أكثر».`);
        if (cur.n >= 5 && prev.n >= 5 && cur.avg > prev.avg * 1.15) add("up", `ارتفع متوسط قيمة الطلب إلى ${money(cur.avg)} من ${money(prev.avg)}.`);
        if (prev.n >= 5 && cur.n < prev.n * 0.6) add("down", `انخفض عدد الطلبات إلى ${cur.n} من ${prev.n} في الفترة السابقة.`);
        chRows.forEach((c) => {
            if (c.v >= 100 && c.o === 0) add("ad", `المصدر «${chName(c.k)}» جلب ${c.v} زيارة ولم يُسجَّل منه أي طلب في الفترة. راجع الإعلان أو صفحة الهبوط.`);
            else if (c.v >= 100 && traffic.rate > 0 && c.o / c.v < traffic.rate / 3) add("ad", `المصدر «${chName(c.k)}» تحويله ${anPct(c.o, c.v)} وهو أقل بكثير من المعدل العام ${anPct(traffic.web, traffic.visits)}.`);
        });
        if (traffic.checkouts >= 10 && traffic.web / traffic.checkouts < 0.5) add("ad", `من بدأوا الطلب (${traffic.checkouts}) أكمل منهم ${traffic.web} فقط. راجع خطوات الدفع والتوصيل.`);
        const stale = rows.filter((r) => r.visible && r.qty === 0 && r.prevQty === 0);
        if (stale.length && range.len >= 14 && cur.n >= 5) add("down", `${stale.length} منتج معروض بدون أي مبيعات في الفترتين الأخيرتين، مثل «${stale[0].name}». جرّب عرضاً أو أخفِها.`);
        return recs;
    }

    function anTraffic(range) {
        const S = anState();
        const rows = (S.stats || []).filter((r) => r.day >= range.from && r.day <= range.to);
        const sum = (k) => rows.filter((r) => r.key === k).reduce((s, r) => s + Number(r.n || 0), 0);
        const web = anOrders(range.from, range.to).filter((o) => o.source === "web");
        const visits = sum("visit");
        return { visits, views: sum("view"), adds: sum("add"), checkouts: sum("checkout"), web: web.length, rate: visits > 0 ? web.length / visits : 0, has: rows.length > 0, sum, webOrders: web };
    }

    function anChannels(range, traffic) {
        const S = anState();
        const allChannels = new Set(Object.keys(CH_NAMES));
        const orders = anOrders(range.from, range.to).filter((o) => o.source === "web");
        orders.forEach((o) => allChannels.add(o.channel || "direct"));
        return Array.from(allChannels).map((k) => {
            const os = orders.filter((o) => (o.channel || "direct") === k);
            return { k, v: traffic.sum(`visit:${k}`), o: os.length, sales: r3(os.reduce((s, o) => s + Number(o.total || 0), 0)) };
        }).filter((c) => c.v || c.o).sort((a, b) => b.v - a.v || b.o - a.o);
    }

    function anRowsData(model) {
        const { range, cur, prev, rows, traffic, chRows } = model;
        const S = anState();
        const na = "غير متوفر";
        const summary = [
            ["المؤشر", "الفترة الحالية", "الفترة السابقة", "طريقة الحساب"],
            ["إجمالي المبيعات (ر.ع)", cur.sales, prev.sales, anItemMode() ? "مجموع إجمالي سطور المنتجات المطابقة للفلتر" : "مجموع إجمالي الطلبات بعد الخصم وشامل التوصيل"],
            ["عدد الطلبات", cur.n, prev.n, "طلبات غير مخفية مطابقة للفلاتر"],
            ["متوسط قيمة الطلب (ر.ع)", cur.avg, prev.avg, "المبيعات ÷ عدد الطلبات"],
            ["إجمالي الخصومات (ر.ع)", anItemMode() ? na : cur.discount, anItemMode() ? na : prev.discount, "خصم الطلب + خصم الكود"],
            ["رسوم التوصيل (ر.ع)", anItemMode() ? na : cur.delivery, anItemMode() ? na : prev.delivery, "مجموع رسوم التوصيل في الطلبات"],
            ["صافي الإيراد (ر.ع)", cur.net, prev.net, "المبيعات − رسوم التوصيل (لا توجد استرجاعات مسجّلة)"],
            ["الربح التقديري (ر.ع)", cur.profit === null ? na : cur.profit, prev.profit === null ? na : prev.profit, "للمنتجات التي لها تكلفة فقط"],
            ["القطع المباعة", cur.qty, prev.qty, "مجموع كميات المنتجات"]
        ];
        const products = [["المنتج", "القسم", "القطع المباعة", "الإيراد (ر.ع)", "التكلفة (ر.ع)", "الربح التقديري (ر.ع)", "المتبقي", "معدل حركة المخزون %", "أيام التغطية", "نسبة المساهمة %"],
            ...rows.map((r) => [r.name, r.cat, r.qty, r.rev, r.cost === null ? na : r.cost, r.profit === null ? na : r.profit, r.stock === null ? "غير مُتابَع" : r.stock, r.turnover === null ? na : Math.round(r.turnover * 1000) / 10, r.cover === null ? na : r.cover, r.share === null ? na : Math.round(r.share * 1000) / 10])];
        const channels = [["المصدر", "الزيارات", "الطلبات", "المبيعات (ر.ع)", "نسبة التحويل %"], ...chRows.map((c) => [chName(c.k), c.v, c.o, c.sales, c.v ? Math.round((c.o / c.v) * 1000) / 10 : na])];
        return { summary, products, channels };
    }

    function anModel() {
        const range = anRange();
        const list = anOrders(range.from, range.to);
        const prevList = anOrders(range.pFrom, range.pTo);
        const cur = anAgg(list);
        const prev = anAgg(prevList);
        const rows = anProductRows(range);
        const traffic = anTraffic(range);
        const chRows = anChannels(range, traffic);
        const recs = anRecs(range, cur, prev, rows, traffic, chRows);
        return { range, list, prevList, cur, prev, rows, traffic, chRows, recs, cust: anCustomers(range) };
    }

    function renderAnalytics() {
        const body = $("#ordersBody");
        if (!body || A.book !== "an") return;
        const S = anState();
        if (!S.orders) {
            body.innerHTML = S.err ? `<div class="adm-empty">${esc(S.err)} <button class="ab-mini" type="button" data-a="an-reload">إعادة المحاولة</button></div>` : `<div class="adm-empty">جاري تحميل بيانات المتجر...</div>`;
            if (!S.loading && !S.err) anLoad();
            return;
        }
        if (!A.customersLoaded) loadCustomers().catch(() => {});
        const m = anModel();
        const { range, cur, prev, rows, traffic, chRows, recs, cust } = m;
        const item = anItemMode();
        const step = range.len > 62 ? 7 : 1;
        const kpi = (label, val, extra = "", cls = "") => `<div class="dash-k ${cls}"><small>${label}</small><b>${val}</b>${extra}</div>`;
        const delta = (c, p, ok = true) => (ok ? dashDelta(c, p) : "");
        const rangeText = range.len === 1 ? dayLabel(range.from) : `${dayLabel(range.from)} ← ${dayLabel(range.to)}`;
        const exps = dashExpenses(range);
        const adsCost = exps ? r3(exps.filter((x) => x.c === "ads").reduce((s, x) => s + Number(x.a || 0), 0)) : 0;
        const prods = anProducts();
        const sel = (id, opts, val) => `<select class="ai sm" id="${id}">${opts.map(([v, l]) => `<option value="${esc(v)}"${val === v ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
        const chOpts = [["all", "كل المصادر"], ...Object.keys(CH_NAMES).map((k) => [k, chName(k)])];
        const catOpts = [["", "كل التصنيفات"], ...anCats().map((c) => [c.id, c.name])];
        const prodOpts = [["", "كل المنتجات"], ...prods.slice().sort((a, b) => String(a.name).localeCompare(String(b.name), "ar")).map((p) => [p.id, p.name])];
        const top = rows.filter((r) => r.qty > 0).sort((a, b) => b.qty - a.qty || b.rev - a.rev).slice(0, 8);
        const topProfit = rows.filter((r) => r.profit !== null && r.profit > 0).sort((a, b) => b.profit - a.profit).slice(0, 8);
        const bottom = rows.filter((r) => r.qty > 0 && r.visible).sort((a, b) => a.qty - b.qty || a.rev - b.rev).slice(0, 8);
        const none = rows.filter((r) => r.qty === 0 && r.visible);
        const lowLimit = Number(cfg().sales.low_stock) || 0;
        const low = rows.filter((r) => r.stock !== null && r.visible && r.stock <= lowLimit).sort((a, b) => a.stock - b.stock);
        const sBars = anBars(anSeries(m.list, range.from, range.len, step, "sales"), anSeries(m.prevList, range.pFrom, range.len, step, "sales"), range.from, step, "sales");
        const oBars = anBars(anSeries(m.list, range.from, range.len, step, "orders"), anSeries(m.prevList, range.pFrom, range.len, step, "orders"), range.from, step, "orders");
        const catAgg = new Map();
        rows.forEach((r) => catAgg.set(r.cat, (catAgg.get(r.cat) || 0) + r.rev));
        const catItems = Array.from(catAgg.entries()).filter(([, v]) => v > 0).map(([l, v]) => ({ l, v: r3(v) })).sort((a, b) => b.v - a.v);
        const finItems = [{ l: "المبيعات", v: cur.sales }, ...(item ? [] : [{ l: "رسوم التوصيل", v: cur.delivery }, { l: "الخصومات الممنوحة", v: cur.discount }]), ...(cur.profit !== null ? [{ l: "تكلفة المنتجات", v: cur.cost }] : []), ...(adsCost ? [{ l: "مصاريف الإعلانات", v: adsCost }] : [])];
        const camps = (mk().camps || []).map((c) => ({ l: c.name, v: r3(((anState().orders || []).filter((o) => o.campaign === c.code && !o.hidden)).reduce((s, o) => s + Number(o.total || 0), 0)) })).filter((x) => x.v > 0);
        const buckets = anBuckets(m.list, range, S.gran).slice(0, 31);
        const gl = { day: "اليوم", week: "الأسبوع (من الأحد)", month: "الشهر" }[S.gran];
        const tbl = (head, bodyRows) => `<div class="an-scroll"><table class="adm-table an-table"><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${bodyRows}</tbody></table></div>`;
        const hiddenCount = (S.orders || []).filter((o) => o.hidden && anDay(o) >= range.from && anDay(o) <= range.to).length;
        const noCosts = !rows.some((r) => r.unitCost !== null);

        body.innerHTML = `
        <div class="dash an">
            <div class="seg dash-periods" role="group" aria-label="الفترة">${AN_PERIODS.map(([v, l]) => `<button type="button" data-an-p="${v}" aria-pressed="${S.p === v}">${l}</button>`).join("")}</div>
            ${S.p === "custom" ? `<div class="dash-custom"><label class="af"><span>من</span><input class="ai" type="date" id="anFrom" value="${range.from}" max="${muscatDay()}"></label><label class="af"><span>إلى</span><input class="ai" type="date" id="anTo" value="${range.to}" max="${muscatDay()}"></label></div>` : ""}
            <div class="an-filters">
                <label class="af"><span>المنتج</span>${sel("anProduct", prodOpts, S.product)}</label>
                <label class="af"><span>التصنيف</span>${sel("anCat", catOpts, S.cat)}</label>
                <label class="af"><span>حالة الطلب</span>${sel("anStatus", AN_STATUS, S.status)}</label>
                <label class="af"><span>مصدر الزيارة</span>${sel("anCh", chOpts, S.ch)}</label>
            </div>
            <div class="an-export"><button class="ab ab-soft ab-sm" type="button" data-a="an-xlsx">⬇️ Excel</button><button class="ab ab-soft ab-sm" type="button" data-a="an-csv" data-an-k="products">CSV المنتجات</button><button class="ab ab-soft ab-sm" type="button" data-a="an-csv" data-an-k="orders">CSV الطلبات</button><button class="ab ab-soft ab-sm" type="button" data-a="an-csv" data-an-k="summary">CSV الملخص</button><button class="ab ab-soft ab-sm" type="button" data-a="an-pdf">🖨️ PDF</button></div>
            <p class="adm-muted dash-range">الفترة: <b>${rangeText}</b> (${range.len} يوم) · تُقارن بـ ${dayLabel(range.pFrom)} ← ${dayLabel(range.pTo)} · ${ordersAr(cur.n)} مطابقة للفلاتر</p>
            ${S.truncated ? `<p class="adm-note-warn">تنبيه: عدد الطلبات كبير وحُمّل جزء منها فقط، فقد تنقص الأرقام الأقدم.</p>` : ""}
            ${item ? `<p class="adm-note">فلتر المنتج/التصنيف فعّال: المبيعات والأرباح محسوبة من سطور المنتجات المطابقة فقط، أما الخصومات ورسوم التوصيل فهي على مستوى الطلب كامل فتظهر «غير متوفر».</p>` : ""}

            <section class="adm-card"><h2>💰 المبيعات</h2><div class="dash-grid">
                ${kpi("إجمالي المبيعات", money(cur.sales), delta(cur.sales, prev.sales), "main")}
                ${kpi("عدد الطلبات", cur.n, delta(cur.n, prev.n))}
                ${kpi("متوسط قيمة الطلب", cur.n ? money(cur.avg) : NA, cur.n ? delta(cur.avg, prev.avg) : "")}
                ${kpi("عملاء جدد", cust.fresh, `<small class="dash-d">أول طلب لهم في الفترة</small>`)}
                ${kpi("عملاء متكررون", cust.repeat, `<small class="dash-d">من أصل ${cust.active} عميل نشط</small>`)}
                ${kpi("إجمالي الخصومات", item ? NA : money(cur.discount), item ? "" : delta(cur.discount, prev.discount))}
                ${kpi("رسوم التوصيل", item ? NA : money(cur.delivery), item ? "" : delta(cur.delivery, prev.delivery))}
                ${kpi("صافي الإيراد", money(cur.net), `<small class="dash-d">${item ? "من سطور المنتجات" : "المبيعات − التوصيل"} · لا استرجاعات مسجّلة</small>`)}
                ${kpi("الربح التقديري", cur.profit === null ? NA : money(cur.profit), cur.profit === null ? `<small class="dash-d">أدخل «تكلفة المنتج» في تعديل المنتج</small>` : `<small class="dash-d">يغطي ${Math.round(cur.coverage * 100)}% من المبيعات (المنتجات ذات التكلفة)</small>`)}
            </div></section>

            <section class="adm-card"><h2>📈 تطور المبيعات</h2>${sBars}<p class="dash-leg"><i class="dc-cur-k"></i> الحالية${step === 7 ? " (عمود = أسبوع)" : ""} <i class="dc-prev-k"></i> السابقة</p>
                <p class="adm-muted">${money(anAgg(m.list).sales)} مقابل ${money(prev.sales)} في الفترة السابقة.</p></section>
            <section class="adm-card"><h2>🔁 مقارنة الطلبات بين الفترتين</h2>${oBars}<p class="dash-leg"><i class="dc-cur-k"></i> الحالية <i class="dc-prev-k"></i> السابقة</p>
                <p class="adm-muted">${ordersAr(cur.n)} مقابل ${ordersAr(prev.n)}.</p></section>

            <section class="adm-card"><h2>🧾 تحليل الطلبات</h2><div class="dash-grid sm">
                ${kpi("مكتملة (تم التسليم)", cur.delivered)}
                ${kpi("قيد التنفيذ", cur.new + cur.preparing, `<small class="dash-d">جديد ${cur.new} · تجهيز ${cur.preparing}</small>`)}
                ${kpi("ملغاة", NA, `<small class="dash-d">النظام لا يسجّل حالة إلغاء</small>`)}
                ${kpi("مسترجعة", NA, `<small class="dash-d">النظام لا يسجّل الاسترجاع</small>`)}
                ${kpi("معدل الإلغاء", NA)}
                ${kpi("متوسط المنتجات بالطلب", cur.n ? cur.perOrderQty : NA, `<small class="dash-d">قطعة لكل طلب</small>`)}
            </div>
            <p class="adm-muted">الطلبات المخفية في الدفتر (${hiddenCount} في هذه الفترة) تُستبعد من كل الأرقام لأنها غالباً ملغاة أو مكررة.</p>
            <div class="seg" role="group" aria-label="التجميع">${[["day", "يومي"], ["week", "أسبوعي"], ["month", "شهري"]].map(([v, l]) => `<button type="button" data-an-g="${v}" aria-pressed="${S.gran === v}">${l}</button>`).join("")}</div>
            ${buckets.length ? tbl([gl, "الطلبات", "المكتملة", "المبيعات"], buckets.map((b) => `<tr><td>${b.k}</td><td>${b.n}</td><td>${b.done}</td><td>${money(b.sales)}</td></tr>`).join("")) : `<p class="adm-muted">لا توجد طلبات.</p>`}</section>

            <section class="adm-card"><h2>🛍️ تحليل المنتجات</h2>
                ${noCosts ? `<p class="adm-note">لم تُدخل تكلفة أي منتج بعد، فالتكلفة والربح «غير متوفر». أدخلها من تعديل المنتج ← «تكلفة المنتج».</p>` : ""}
                <div class="an-lists">
                    <div><h3 class="dash-h3">الأعلى مبيعاً</h3>${anHBars(top.map((r) => ({ l: r.name, v: r.qty })), (v) => piecesAr(v))}</div>
                    <div><h3 class="dash-h3">الأعلى ربحاً</h3>${topProfit.length ? anHBars(topProfit.map((r) => ({ l: r.name, v: r.profit })), (v) => money(v)) : `<p class="adm-muted">${noCosts ? "غير متوفر: لا توجد تكاليف." : "لا ربح مسجّل لمنتجات ذات تكلفة."}</p>`}</div>
                    <div><h3 class="dash-h3">الأقل مبيعاً</h3>${bottom.length ? anHBars(bottom.map((r) => ({ l: r.name, v: r.qty })), (v) => piecesAr(v)) : `<p class="adm-muted">لا توجد بيانات.</p>`}</div>
                    <div><h3 class="dash-h3">بدون مبيعات (${none.length})</h3>${none.length ? `<ul class="dash-list">${none.slice(0, 12).map((r) => `<li><span>${esc(r.name)}</span><b>0</b></li>`).join("")}</ul>${none.length > 12 ? `<p class="adm-muted">و${none.length - 12} منتج آخر في ملف Excel.</p>` : ""}` : `<p class="adm-muted">كل المنتجات المعروضة لها مبيعات.</p>`}</div>
                    <div><h3 class="dash-h3">مخزون منخفض (${low.length})</h3>${low.length ? `<ul class="dash-list">${low.map((r) => `<li><span>${esc(r.name)}</span><b>${r.stock <= 0 ? "نفد" : `باقي ${r.stock}`}</b></li>`).join("")}</ul>` : `<p class="adm-muted">لا توجد منتجات تحت حد التنبيه (${lowLimit}).</p>`}</div>
                </div>
                <h3 class="dash-h3">تقرير كل المنتجات</h3>
                ${tbl(["المنتج", "قطع", "الإيراد", "التكلفة", "الربح", "المتبقي", "حركة المخزون", "المساهمة"], rows.map((r) => `<tr><td>${esc(r.name)}</td><td>${r.qty}</td><td>${money(r.rev)}</td><td>${r.cost === null ? NA : money(r.cost)}</td><td>${r.profit === null ? NA : `${money(r.profit)}${r.partial ? "*" : ""}`}</td><td>${r.stock === null ? "غير مُتابَع" : r.stock}</td><td>${r.turnover === null ? NA : `${Math.round(r.turnover * 100)}%${r.cover !== null ? `<small> · ${r.cover} يوم</small>` : ""}`}</td><td>${r.share === null ? NA : `${Math.round(r.share * 1000) / 10}%`}</td></tr>`).join(""))}
                <p class="adm-muted">* التكلفة مسجّلة لبعض الطلبات فقط. «غير مُتابَع» = لم تحدد كمية مخزون للمنتج.</p>
            </section>

            <section class="adm-card"><h2>🗂️ المبيعات حسب التصنيف</h2>${anHBars(catItems, (v) => money(v))}</section>
            <section class="adm-card"><h2>⚖️ الإيرادات والتكاليف</h2>${anHBars(finItems, (v) => money(v))}
                <p class="adm-muted">${cur.profit === null ? "تكلفة المنتجات غير متوفرة" : "التكلفة من حقل «تكلفة المنتج»"}${adsCost ? ` · الإعلانات من مصاريفك المسجّلة (${money(adsCost)})` : " · لا توجد مصاريف إعلانات مسجّلة في الفترة"}. المبيعات ليست ربحاً.</p></section>

            <section class="adm-card"><h2>🌐 أداء المتجر والزيارات</h2>
                ${traffic.has ? `<div class="dash-grid sm">
                    ${kpi("زيارات", traffic.visits || NA, `<small class="dash-d">تحميلات الصفحات الأولى لا زوار فريدون</small>`)}
                    ${kpi("أضافوا للسلة", traffic.adds || NA)}
                    ${kpi("بدأوا الطلب", traffic.checkouts || NA)}
                    ${kpi("طلبات من المتجر", traffic.web)}
                    ${kpi("نسبة التحويل", anPct(traffic.web, traffic.visits), `<small class="dash-d">طلبات ÷ زيارات</small>`)}
                    ${kpi("ترك الطلب بعد البدء", traffic.checkouts > 0 ? `${Math.max(0, Math.round((1 - traffic.web / traffic.checkouts) * 100))}%` : NA, `<small class="dash-d">تقريبي: بدأوا ولم يكملوا</small>`)}
                </div>
                ${chRows.length ? tbl(["المصدر", "زيارات", "طلبات", "مبيعات", "تحويل"], chRows.map((c) => `<tr><td>${esc(chName(c.k))}</td><td>${c.v}</td><td>${c.o}</td><td>${money(c.sales)}</td><td>${anPct(c.o, c.v)}</td></tr>`).join("")) : ""}`
                : `<p class="adm-muted">لا توجد زيارات مسجّلة في هذه الفترة، فالتحويل ${NA}.</p>`}
                <div class="an-na"><b>غير متوفر حالياً</b><p class="adm-muted">الزوار الفريدون، الجلسات، نوع الجهاز (هاتف/حاسوب)، والصفحات الأكثر زيارة: المتجر لا يسجّلها. تتوفر بربط أداة تحليلات مثل Google Analytics (GA4)، وتقدر تضيف معرّفها من إعدادات التتبع في اللوحة. المعروض هنا يعتمد على عدّاد الزيارات الداخلي وعلى الطلبات الفعلية.</p></div>
                <h3 class="dash-h3">أداء الحملات (حسب المبيعات)</h3>
                ${camps.length ? anHBars(camps, (v) => money(v)) : `<p class="adm-muted">لا توجد طلبات منسوبة لحملات بعد. تفاصيلها في «الحملات».</p>`}
            </section>

            <section class="adm-card"><h2>💡 توصيات من بياناتك</h2>
                ${recs.length ? `<ul class="an-recs">${recs.slice(0, 14).map((r) => `<li class="${r.kind}"><span aria-hidden="true">${{ up: "📈", down: "📉", stock: "📦", ad: "📣" }[r.kind]}</span><span>${esc(r.text)}</span></li>`).join("")}</ul>` : `<p class="adm-muted">لا توجد تنبيهات مبنية على الأرقام الحالية. تظهر التوصيات عندما تتوفر بيانات كافية للمقارنة (حد أدنى من الطلبات في الفترتين).</p>`}
                <p class="adm-muted">كل توصية قاعدة رياضية على أرقامك الفعلية، وليست توقعاً.</p></section>

            <section class="adm-card"><details><summary><b>كيف تُحسب المؤشرات؟</b></summary><ul class="an-how">
                <li><b>المبيعات:</b> مجموع إجمالي الطلبات (بعد الخصومات، شامل رسوم التوصيل). تُستبعد الطلبات المخفية. المبيعات ليست ربحاً.</li>
                <li><b>صافي الإيراد:</b> المبيعات − رسوم التوصيل. لا توجد استرجاعات مسجّلة في النظام لتُخصم.</li>
                <li><b>الخصومات:</b> خصم الطلب التلقائي + خصم كود الخصم، كما سُجّلا في كل طلب.</li>
                <li><b>الربح التقديري:</b> (إيراد المنتج − تكلفته × الكمية) للمنتجات التي أدخلت لها تكلفة فقط، ويظهر مقدار التغطية. لا يشمل التوصيل ولا الإعلانات.</li>
                <li><b>عملاء جدد:</b> أول طلب للرقم في الفترة. <b>متكررون:</b> طلبوا في الفترة ولهم طلب أسبق.</li>
                <li><b>معدل حركة المخزون:</b> المباع ÷ (المباع + المتبقي). <b>أيام التغطية:</b> المتبقي ÷ متوسط البيع اليومي في الفترة.</li>
                <li><b>نسبة المساهمة:</b> إيراد المنتج ÷ إيراد كل المنتجات المعروضة في التقرير.</li>
                <li><b>نسبة التحويل:</b> الطلبات من المتجر ÷ الزيارات المسجّلة. <b>ترك الطلب:</b> 1 − (الطلبات ÷ من بدأوا الطلب)، تقريبي.</li>
                <li><b>الإلغاء والاسترجاع:</b> غير مسجّلين كحالات في النظام، لذلك لا تُحسب نسبهم.</li>
            </ul></details></section>
        </div>`;
    }

    // ---------- التصدير ----------
    function anFileName(ext) { return `roa-analytics-${anRange().from}_${anRange().to}.${ext}`; }
    function csvText(rows) {
        return `﻿${rows.map((r) => r.map((v) => { const s = String(v === null || v === undefined ? "" : v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(",")).join("\r\n")}`;
    }
    function anDownloadBlob(blob, name) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = name;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
    }
    function anExport(kind) {
        const m = anModel();
        const d = anRowsData(m);
        if (kind === "xlsx") {
            XL.download(XL.workbook([
                { name: "الملخص", rows: d.summary, widths: [26, 16, 16, 60] },
                { name: "المنتجات", rows: d.products, widths: [34, 16, 12, 14, 14, 16, 12, 16, 12, 14] },
                { name: "المصادر", rows: d.channels, widths: [16, 10, 10, 14, 14] },
                { name: "الطلبات", rows: ordersRows(m.list), widths: [12, 12, 10, 22, 16, 12, 14, 14, 50, 8, 10, 9, 12, 10, 9, 10, 14, 12, 14, 7] }
            ]), anFileName("xlsx"));
            logAdmin("تصدير تحليلات", "Excel", `${m.range.from} ← ${m.range.to}`);
            toast("نُزّل ملف Excel");
            return;
        }
        if (kind === "pdf") { anPrint(m, d); return; }
        const rows = kind === "orders" ? ordersRows(m.list) : kind === "products" ? d.products : d.summary;
        anDownloadBlob(new Blob([csvText(rows)], { type: "text/csv;charset=utf-8" }), anFileName("csv").replace("analytics", `analytics-${kind}`));
        logAdmin("تصدير تحليلات", `CSV ${kind}`, `${m.range.from} ← ${m.range.to}`);
        toast("نُزّل ملف CSV");
    }
    function anPrint(m, d) {
        const w = window.open("", "_blank");
        if (!w) { toast("اسمح بالنوافذ المنبثقة ثم أعد المحاولة"); return; }
        const t = (rows, cols) => `<table><thead><tr>${rows[0].slice(0, cols).map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.slice(1).map((r) => `<tr>${r.slice(0, cols).map((v) => `<td>${esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
        w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>تحليلات المتجر ${m.range.from} - ${m.range.to}</title><style>
            body{font-family:system-ui,"Segoe UI",Tahoma,sans-serif;margin:22px;color:#111;font-size:13px}h1{font-size:20px;margin:0 0 4px}h2{font-size:15px;margin:18px 0 6px}
            table{width:100%;border-collapse:collapse;margin:6px 0}th,td{border:1px solid #bbb;padding:5px 7px;text-align:right}th{background:#f1f1f1}small{color:#555}li{margin:3px 0}</style></head><body>
            <h1>تحليلات متجر ${esc(ATHR.storeName(cfg()))}</h1><small>الفترة ${m.range.from} ← ${m.range.to} · مقارنة بـ ${m.range.pFrom} ← ${m.range.pTo}</small>
            <h2>الملخص</h2>${t(d.summary, 4)}<h2>التوصيات</h2><ul>${m.recs.length ? m.recs.map((r) => `<li>${esc(r.text)}</li>`).join("") : "<li>لا توجد تنبيهات.</li>"}</ul>
            <h2>المنتجات</h2>${t(d.products, 8)}<h2>المصادر</h2>${t(d.channels, 5)}
            <p><small>المبيعات ليست أرباحاً. الأرقام من قاعدة بيانات المتجر، وغير المتوفر يعني عدم وجود بيانات.</small></p></body></html>`);
        w.document.close();
        setTimeout(() => w.print(), 400);
    }

    // ---------- تكلفة المنتج (للمدير فقط) ----------
    function costBox(p) {
        const c = anState().costs[p.id];
        return `<div class="adm-card flat cost-box"><label class="af"><span>🏷️ تكلفة المنتج (ر.ع) <small class="adm-muted">للمدير فقط · لا تظهر للزبائن</small></span><input class="ai" type="number" inputmode="decimal" step="0.001" min="0" data-cost-for="${esc(p.id)}" value="${c === undefined ? "" : c}" placeholder="مثال: 1.250"></label>
            <small class="adm-muted">تُستخدم لحساب الربح التقديري في «التحليلات». تُحفظ فوراً، ولا تحتاج «نشر».</small></div>`;
    }
    async function saveCost(id, raw) {
        const v = String(raw).trim();
        if (v === "") {
            const { error } = await sb.from("product_costs").delete().eq("product_id", id);
            if (error) { toast("تعذر الحفظ"); return; }
            delete anState().costs[id];
            toast("حُذفت التكلفة");
            return;
        }
        const n = Number(v);
        if (!Number.isFinite(n) || n < 0 || n >= 100000) { toast("اكتب تكلفة صحيحة"); return; }
        const { error } = await sb.from("product_costs").upsert({ product_id: id, cost: n, updated_at: new Date().toISOString() });
        if (error) { toast("تعذر الحفظ"); return; }
        anState().costs[id] = n;
        logAdmin("تعديل تكلفة منتج", (anProducts().find((x) => x.id === id) || {}).name || id, "");
        toast("حُفظت التكلفة ✓");
    }

    async function anClick(d) {
        const S = anState();
        switch (d.a) {
            case "an-reload": S.err = ""; S.orders = null; renderAnalytics(); return true;
            case "an-xlsx": anExport("xlsx"); return true;
            case "an-csv": anExport(d.anK); return true;
            case "an-pdf": anExport("pdf"); return true;
            default: return false;
        }
    }

    // =====================================================
    // مركز التسويق والإعلانات
    // - الإنفاق والنقرات والميزانية: أرقام تُدخلها أنت يدوياً (لا يوجد ربط API مع المنصات)
    // - الطلبات والمبيعات: من طلبات المتجر الفعلية المنسوبة بروابط UTM
    // - مشاهدات المنتجات والسلة: من أحداث المتجر لروابط الحملات المسجّلة
    // =====================================================

    const AD_PLAT = {
        instagram: { n: "إنستغرام", i: "📸", s: "instagram", m: "paid_social" },
        facebook: { n: "فيسبوك", i: "📘", s: "facebook", m: "paid_social" },
        google: { n: "جوجل", i: "🔎", s: "google", m: "cpc" },
        tiktok: { n: "تيك توك", i: "🎵", s: "tiktok", m: "paid_social" },
        snapchat: { n: "سناب شات", i: "👻", s: "snapchat", m: "paid_social" },
        other: { n: "أخرى", i: "📣", s: "other", m: "campaign" }
    };
    const AD_STATUS = { active: "نشطة", paused: "موقوفة", ended: "منتهية" };
    // حدود التصنيف في تقرير المنتجات (تظهر للمدير في «كيف تُحسب؟»)
    const AD_T = { roasGood: 2, minOrders: 3, minViews: 10, costShare: 0.2 };

    // =====================================================
    //  🎧 خدمة العملاء: تذاكر الدعم (استفسار / مشكلة / استبدال / استرجاع / ملاحظات)
    //  العميل يرسلها من صفحة «الدعم» في المتجر عبر دالة آمنة، وتظهر هنا للإدارة فقط
    // =====================================================
    const SP_TYPES = { inquiry: "استفسار", issue: "مشكلة في الطلب", exchange: "استبدال", return: "استرجاع", feedback: "ملاحظات" };
    const SP_STATUS = { new: "جديدة", in_progress: "قيد المعالجة", resolved: "تمت المعالجة", closed: "مغلقة" };
    const SP_PRIO = { high: "عالية", normal: "عادية", low: "منخفضة" };
    // ردود جاهزة بدون أي وعود بمواعيد أو شروط جديدة؛ عدّل النص قبل الإرسال لو تبي
    const SP_REPLIES = [
        ["استلمنا طلبك", "هلا {name}، وصلنا طلبك رقم {ticket}{order}. نراجعه ونرد عليك بأقرب وقت. شكراً لتواصلك مع {store}."],
        ["حالة الطلب", "هلا {name}، تقدر تتابع حالة طلبك من صفحة «تتبع طلبي» في المتجر برقم الطلب وجوالك. لو عندك أي استفسار نحن حاضرين."],
        ["مشكلة بالمنتج", "نعتذر لك {name} عن الإزعاج. فضلاً أرسل لنا صورة واضحة للمنتج والتغليف{order} وبنراجعها معك."],
        ["استبدال/استرجاع", "هلا {name}، استلمنا طلبك{order}. نراجعه حسب سياسة المتجر المنشورة في صفحة «الاستبدال والاسترجاع» ونتواصل معك."],
        ["عن الهدايا", "هلا {name}، تقدر تختار الإهداء وكتابة رسالة الهدية أثناء إتمام الطلب. لو تبي ترتيب معيّن للهدية اكتب لنا التفاصيل."],
        ["تمت المعالجة", "هلا {name}، تمت معالجة طلبك رقم {ticket}. شكراً لصبرك، وإذا بقي أي شي نحن حاضرين."]
    ];
    function spState() {
        if (!A.sp) A.sp = { rows: null, loading: false, err: "", f: "open", t: "all", q: "" };
        return A.sp;
    }
    async function spLoad() {
        const D = spState();
        if (D.loading) return;
        D.loading = true;
        D.err = "";
        try {
            const { data, error } = await sb.from("support_tickets").select("*").order("created_at", { ascending: false }).limit(1000);
            if (error) throw error;
            D.rows = data || [];
        } catch { D.err = "تعذّر تحميل طلبات الدعم، تأكد من الاتصال."; }
        D.loading = false;
        spTabBadge();
        if (A.view === "orders" && A.book === "support") renderSupportBook();
    }
    function spTabBadge() {
        const D = spState();
        const n = (D.rows || []).filter((r) => r.status === "new").length;
        const tab = $('[data-book="support"]');
        if (tab) tab.textContent = `🎧 خدمة العملاء${n ? ` (${n})` : ""}`;
    }
    const spWhen = (iso) => { try { return muscatTime(iso); } catch { return ""; } };
    function spCard(r) {
        return `<button class="sp-card p-${esc(r.priority)}" type="button" data-a="sp-open" data-sp-id="${esc(r.id)}">
            <span class="sp-top"><b>${esc(r.ticket_no)}</b><span class="sp-badge s-${esc(r.status)}">${esc(SP_STATUS[r.status] || r.status)}</span>${r.priority === "high" ? `<span class="sp-badge hi">أولوية عالية</span>` : ""}</span>
            <span class="sp-mid">${esc(SP_TYPES[r.type] || r.type)}${r.order_no ? ` · ${esc(r.order_no)}${r.verified ? " ✔" : ""}` : ""} · ${esc(r.name || "بدون اسم")}</span>
            <span class="sp-msg">${esc(String(r.message).slice(0, 110))}</span>
            <small>${esc(spWhen(r.created_at))}</small></button>`;
    }
    function renderSupportBook() {
        const body = $("#ordersBody");
        if (!body || A.book !== "support") return;
        const D = spState();
        if (!D.rows) {
            body.innerHTML = D.err ? `<div class="adm-empty">${esc(D.err)} <button class="ab-mini" type="button" data-a="sp-reload">إعادة المحاولة</button></div>` : `<div class="adm-empty">جاري تحميل طلبات الدعم...</div>`;
            if (!D.loading && !D.err) spLoad();
            return;
        }
        const rows = D.rows;
        const open = rows.filter((r) => r.status === "new" || r.status === "in_progress");
        const q = D.q.trim().toLowerCase();
        const prioRank = { high: 0, normal: 1, low: 2 };
        let list = rows.filter((r) => (D.f === "all" ? true : D.f === "open" ? r.status === "new" || r.status === "in_progress" : r.status === D.f) && (D.t === "all" || r.type === D.t)
            && (!q || [r.ticket_no, r.order_no, r.name, r.phone, r.message].some((x) => String(x || "").toLowerCase().includes(q))));
        if (D.f === "open") list = list.slice().sort((a, b) => (a.status === "new" ? 0 : 1) - (b.status === "new" ? 0 : 1) || prioRank[a.priority] - prioRank[b.priority] || new Date(a.created_at) - new Date(b.created_at));
        const byType = Object.entries(SP_TYPES).map(([k, l]) => [l, rows.filter((r) => r.type === k).length]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
        const kpi = (l, v, c = "") => `<div class="dash-k ${c}"><small>${l}</small><b>${v}</b></div>`;
        const chip = (k, l, attr) => `<button class="chip${(attr === "f" ? D.f : D.t) === k ? " on" : ""}" type="button" data-a="sp-filter" data-sp-${attr}="${k}">${l}</button>`;
        body.innerHTML = `<div class="sp">
            <div class="dash-kpis">${kpi("جديدة", rows.filter((r) => r.status === "new").length, "warn")}${kpi("قيد المعالجة", rows.filter((r) => r.status === "in_progress").length)}${kpi("تمت معالجتها", rows.filter((r) => r.status === "resolved" || r.status === "closed").length)}${kpi("الإجمالي", rows.length)}</div>
            <p class="adm-note">العميل يرسل طلبه من صفحة «الدعم» ويتابع حالته من «تتبع طلبي». الردّ الذي تكتبه في خانة «رد يظهر للعميل» يظهر له في صفحة التتبع. التواصل عبر واتساب يتم يدوياً من عندك بزر الرد.</p>
            <input class="ai" id="spQ" type="search" placeholder="بحث: رقم، اسم، جوال، نص" value="${esc(D.q)}">
            <div class="chips">${chip("open", `المفتوحة (${open.length})`, "f")}${chip("new", "جديدة", "f")}${chip("in_progress", "قيد المعالجة", "f")}${chip("resolved", "تمت", "f")}${chip("closed", "مغلقة", "f")}${chip("all", "الكل", "f")}</div>
            <div class="chips">${chip("all", "كل الأنواع", "t")}${Object.entries(SP_TYPES).map(([k, l]) => chip(k, l, "t")).join("")}</div>
            ${list.length ? `<div class="sp-list">${list.slice(0, 150).map(spCard).join("")}</div>` : `<div class="adm-empty">ما فيه طلبات بهذا الفلتر.</div>`}
            <h3 class="bk-title">📊 أكثر ما يتكرر</h3>
            ${byType.length ? `<ul class="sp-rep">${byType.map(([l, n]) => `<li><span>${esc(l)}</span><b>${n}</b></li>`).join("")}</ul>` : `<p class="adm-muted">لا توجد بيانات بعد.</p>`}
        </div>`;
    }
    function openSpSheet(id) {
        const D = spState();
        const r = (D.rows || []).find((x) => x.id === id);
        if (!r) return;
        const log = Array.isArray(r.log) ? r.log : [];
        const first = String(r.name || "").split(" ")[0] || "عميلنا الكريم";
        const store = ATHR.storeName(cfg()) || "روا";
        openOrderSheet(`${offerSheetHead(`🎧 ${r.ticket_no}`)}
            <div class="af-stack" data-sp-sheet="${esc(r.id)}">
                <div class="adm-note"><b>${esc(SP_TYPES[r.type] || r.type)}</b>${r.order_no ? ` · طلب ${esc(r.order_no)} ${r.verified ? "✔ مطابق لجوال الطلب" : ""}` : ""}<br>${esc(r.name || "بدون اسم")} · <span dir="ltr">${esc(r.phone)}</span><br><small>${esc(spWhen(r.created_at))}</small></div>
                <p class="sp-full">${esc(r.message)}</p>
                <div class="two">
                    <label class="af"><span>الحالة</span><select class="ai" id="spStatus">${Object.entries(SP_STATUS).map(([k, l]) => `<option value="${k}"${r.status === k ? " selected" : ""}>${l}</option>`).join("")}</select></label>
                    <label class="af"><span>الأولوية</span><select class="ai" id="spPrio">${Object.entries(SP_PRIO).map(([k, l]) => `<option value="${k}"${r.priority === k ? " selected" : ""}>${l}</option>`).join("")}</select></label>
                </div>
                <label class="af"><span>رد يظهر للعميل في «تتبع طلبي»</span><textarea class="ai" id="spReply" rows="3" maxlength="1000" placeholder="اتركه فاضي لو ما تبي تعرض رد">${esc(r.public_reply || "")}</textarea></label>
                <label class="af"><span>ملاحظة داخلية (للإدارة فقط)</span><textarea class="ai" id="spNote" rows="2" maxlength="500" placeholder="تنحفظ في سجل التذكرة"></textarea></label>
                <div class="af"><span>ردود جاهزة (تُنسخ لحقل الرد أو واتساب)</span><div class="chips">${SP_REPLIES.map((x, i) => `<button class="chip" type="button" data-a="sp-tpl" data-sp-i="${i}">${esc(x[0])}</button>`).join("")}</div></div>
                <button class="ab ab-primary ab-block" type="button" data-a="sp-save" data-sp-id="${esc(r.id)}">حفظ</button>
                <button class="ab ab-soft ab-block" type="button" data-a="sp-wa" data-sp-id="${esc(r.id)}">💬 رد عبر واتساب (يفتح الرسالة جاهزة)</button>
                <h3 class="bk-title">سجل التذكرة</h3>
                <ul class="sp-log">${log.slice().reverse().map((x) => `<li><small>${esc(spWhen(x.at))} · ${x.by === "customer" ? "العميل" : "الإدارة"}</small><span>${esc(x.text)}</span></li>`).join("") || "<li>—</li>"}</ul>
                <span hidden id="spCtx" data-first="${esc(first)}" data-store="${esc(store)}"></span>
            </div>`);
    }
    function spFill(i, r) {
        const first = String(r.name || "").split(" ")[0] || "عميلنا الكريم";
        const store = ATHR.storeName(cfg()) || "روا";
        return SP_REPLIES[i][1].replace("{name}", first).replace("{ticket}", r.ticket_no).replace("{order}", r.order_no ? ` بخصوص الطلب ${r.order_no}` : "").replace("{store}", store);
    }
    async function spClick(d) {
        const D = spState();
        const row = () => (D.rows || []).find((x) => x.id === d.spId);
        switch (d.a) {
            case "sp-reload": D.err = ""; D.rows = null; renderSupportBook(); return true;
            case "sp-filter": if (d.spF) D.f = d.spF; if (d.spT) D.t = d.spT; renderSupportBook(); return true;
            case "sp-open": openSpSheet(d.spId); return true;
            case "sp-tpl": {
                const id = ($("[data-sp-sheet]") || {}).dataset ? $("[data-sp-sheet]").dataset.spSheet : "";
                const r = (D.rows || []).find((x) => x.id === id);
                if (r && $("#spReply")) $("#spReply").value = spFill(Number(d.spI), r);
                return true;
            }
            case "sp-wa": {
                const r = row();
                if (!r) return true;
                const text = ($("#spReply") && $("#spReply").value.trim()) || spFill(0, r);
                window.open(ATHR.waLink(ATHR.customerWhatsapp(r.phone, "OM"), text), "_blank", "noopener");
                return true;
            }
            case "sp-save": {
                const r = row();
                if (!r) return true;
                const status = $("#spStatus").value, priority = $("#spPrio").value;
                const reply = $("#spReply").value.trim() || null;
                const note = $("#spNote").value.trim();
                const log = Array.isArray(r.log) ? r.log.slice() : [];
                const at = new Date().toISOString();
                if (status !== r.status) log.push({ at, by: "admin", text: `تغيير الحالة إلى «${SP_STATUS[status]}»` });
                if (priority !== r.priority) log.push({ at, by: "admin", text: `الأولوية: ${SP_PRIO[priority]}` });
                if (reply !== (r.public_reply || null) && reply) log.push({ at, by: "admin", text: `رد للعميل: ${reply}` });
                if (note) log.push({ at, by: "admin", text: `ملاحظة داخلية: ${note}` });
                const { data, error } = await sb.from("support_tickets").update({ status, priority, public_reply: reply, log, updated_at: at }).eq("id", r.id).select("*").single();
                if (error) { toast("تعذّر الحفظ، حاول مرة ثانية"); return true; }
                Object.assign(r, data);
                logAdmin("تحديث تذكرة دعم", r.ticket_no, `${SP_STATUS[status]}`);
                closeSheet();
                spTabBadge();
                renderSupportBook();
                toast("انحفظ ✓");
                return true;
            }
        }
        return false;
    }

    // =====================================================
    //  🚚 التوصيل والشحنات
    //  الحالة الفعلية للشحنة في جدول shipments (منفصل عن حالة الطلب، ويتزامن معها من قاعدة البيانات).
    //  لا نخترع مدداً ولا شركات ولا أرقام تتبع: كل شي يُدخله المالك، وغير المتوفر يظهر «غير متوفر».
    // =====================================================
    const DL_STAGES = { pending: "قيد التجهيز", ready: "جاهز للشحن", out: "خرج للتوصيل", delivered: "تم التسليم", failed: "تعذّر التسليم" };
    const DL_ERR = { reason_required: "اكتب سبب تعذّر التسليم.", forbidden: "هذه العملية للإدارة فقط.", order_not_found: "رقم الطلب غير موجود.", bad_stage: "حالة غير صحيحة." };
    function dlState() {
        if (!A.dl) A.dl = { sec: "list", map: {}, loaded: false, loading: false, err: "", stage: "all", region: "all", q: "", p: "30" };
        return A.dl;
    }
    async function dlLoad() {
        const D = dlState();
        if (D.loading) return;
        D.loading = true; D.err = "";
        try {
            const { data, error } = await sb.from("shipments").select("*").limit(5000);
            if (error) throw error;
            D.map = {}; (data || []).forEach((r) => { D.map[r.order_no] = r; });
            D.loaded = true;
            if (!anState().orders) await anLoad();
        } catch { D.err = "تعذّر تحميل بيانات الشحنات، تأكد من الاتصال."; }
        D.loading = false;
        if (A.view === "orders" && A.book === "delivery") renderDelivery();
    }
    function dlRegion(o) {
        if ((o.country || "OM") !== "OM") return o.governorate || countryLabel(o.country).replace(/^\S+\s/, "") || "غير محدد";
        const W = ATHR.WILAYAS || {};
        const w = String(o.wilaya || "").trim();
        for (const g of Object.keys(W)) if (g === o.governorate || W[g].includes(w)) return g;
        return o.governorate || (w ? "غير محدد" : "غير محدد");
    }
    const dlStage = (o) => { const s = dlState().map[o.order_no]; return s ? s.stage : o.status === "delivered" ? "delivered" : "pending"; };
    function dlEtaDays(o) {
        const m = ((cfg().order && cfg().order.delivery) || []).find((x) => x.name === o.delivery_name);
        const n = m ? Number(m.eta_days) : NaN;
        return Number.isFinite(n) && n > 0 ? n : null;
    }
    function dlOrders() {
        const D = dlState();
        const q = D.q.trim().toLowerCase();
        const from = D.p === "all" ? 0 : Date.now() - (Number(D.p) || 30) * 864e5;
        return (anState().orders || []).filter((o) => !o.hidden && new Date(o.ordered_at || o.created_at).getTime() >= from)
            .filter((o) => D.stage === "all" || dlStage(o) === D.stage)
            .filter((o) => D.region === "all" || dlRegion(o) === D.region)
            .filter((o) => !q || [o.order_no, o.customer_name, o.phone].some((v) => String(v || "").toLowerCase().includes(q)));
    }
    function dlStats(list) {
        const D = dlState();
        const by = { pending: 0, ready: 0, out: 0, delivered: 0, failed: 0 };
        let late = 0, lateKnown = 0, costSum = 0, costN = 0;
        const reasons = {}, reg = {};
        list.forEach((o) => {
            const st = dlStage(o), sh = D.map[o.order_no], r = dlRegion(o);
            by[st]++;
            const x = reg[r] || (reg[r] = { n: 0, del: 0, fail: 0, days: [] });
            x.n++; if (st === "delivered") x.del++; if (st === "failed") x.fail++;
            const ed = dlEtaDays(o), t0 = new Date(o.ordered_at || o.created_at).getTime();
            if (st === "delivered" && sh && sh.delivered_at) x.days.push((new Date(sh.delivered_at).getTime() - t0) / 864e5);
            if (ed) { lateKnown++; const end = st === "delivered" && sh && sh.delivered_at ? new Date(sh.delivered_at).getTime() : st === "delivered" ? null : Date.now(); if (end !== null && (end - t0) / 864e5 > ed) late++; }
            if (st === "failed") { const k = (sh && sh.fail_reason) || "بدون سبب مسجّل"; reasons[k] = (reasons[k] || 0) + 1; }
            if (sh && sh.carrier_cost !== null && sh.carrier_cost !== undefined) { costSum += Number(sh.carrier_cost); costN++; }
        });
        const done = by.delivered + by.failed;
        return { by, late, lateKnown, costSum: r3(costSum), costN, reasons, reg, rate: done ? Math.round((by.delivered / done) * 100) : null, done };
    }
    const dlAvg = (a) => (a.length ? (a.reduce((s, v) => s + v, 0) / a.length).toFixed(1) : null);
    function dlDatasets(list) {
        const D = dlState(), S = dlStats(list);
        const rows = [["رقم الطلب", "التاريخ", "العميل", "المنطقة", "الولاية", "الحالة", "شركة التوصيل", "رقم التتبع", "سبب التعذّر", "تكلفة الشحن المسجّلة", "رسوم التوصيل على العميل", "تاريخ التسليم"]].concat(list.map((o) => {
            const sh = D.map[o.order_no] || {};
            return [o.order_no, muscatTime(o.ordered_at || o.created_at), o.customer_name || "", dlRegion(o), o.wilaya || "", DL_STAGES[dlStage(o)], sh.carrier || "", sh.tracking_no || "", sh.fail_reason || "", sh.carrier_cost === null || sh.carrier_cost === undefined ? "غير متوفر" : sh.carrier_cost, o.delivery_price === null || o.delivery_price === undefined ? "" : o.delivery_price, sh.delivered_at ? muscatTime(sh.delivered_at) : ""];
        }));
        const rep = [["المنطقة", "عدد الطلبات", "تم التسليم", "تعذّر", "متوسط مدة التسليم (يوم)"]].concat(Object.keys(S.reg).sort().map((k) => { const x = S.reg[k]; return [k, x.n, x.del, x.fail, dlAvg(x.days) || "غير متوفر"]; }));
        const sum = [["البند", "القيمة"], ["إجمالي الطلبات", list.length]].concat(Object.keys(DL_STAGES).map((k) => [DL_STAGES[k], S.by[k]])).concat([["نسبة نجاح التسليم (من المنتهية)", S.rate === null ? "غير متوفر" : S.rate + "%"], ["متأخرة (للطرق المحدد لها مدة بالأيام)", S.lateKnown ? S.late : "غير متوفر"], ["مجموع تكلفة الشحن المسجّلة", S.costN ? S.costSum : "غير متوفر"], ["طلبات بتكلفة شحن مسجّلة", S.costN]]);
        const rs = [["سبب التعذّر", "العدد"]].concat(Object.keys(S.reasons).map((k) => [k, S.reasons[k]]));
        return { rows, rep, sum, rs };
    }
    function dlExport(kind) {
        const d = dlDatasets(dlOrders()), stamp = muscatDay();
        if (kind === "xlsx") {
            XL.download(XL.workbook([{ name: "الملخص", rows: d.sum, widths: [44, 16] }, { name: "المناطق", rows: d.rep, widths: [22, 12, 12, 10, 22] }, { name: "أسباب التعذّر", rows: d.rs, widths: [40, 10] }, { name: "الشحنات", rows: d.rows, widths: [14, 20, 22, 16, 16, 16, 18, 20, 24, 14, 14, 20] }]), `roa-delivery-${stamp}.xlsx`);
            logAdmin("تصدير تقرير توصيل", "Excel", stamp); toast("نُزّل ملف Excel"); return;
        }
        anDownloadBlob(new Blob([csvText(d.rows)], { type: "text/csv;charset=utf-8" }), `roa-delivery-${stamp}.csv`);
        logAdmin("تصدير تقرير توصيل", "CSV", stamp); toast("نُزّل ملف CSV");
    }
    function renderDelivery() {
        const body = $("#ordersBody");
        if (!body || A.book !== "delivery") return;
        const D = dlState();
        if (!D.loaded || !anState().orders) {
            body.innerHTML = D.err ? `<div class="adm-empty">${esc(D.err)} <button class="ab-mini" type="button" data-a="dl-reload">إعادة المحاولة</button></div>` : `<div class="adm-empty">جاري تحميل الشحنات...</div>`;
            if (!D.loading && !D.err) dlLoad();
            return;
        }
        const all = (anState().orders || []).filter((o) => !o.hidden);
        const regions = Array.from(new Set(all.map(dlRegion))).sort();
        const list = dlOrders();
        const S = dlStats(list);
        const nav = `<div class="chips">${[["list", "الطلبات"], ["rep", "التقارير"]].map(([k, l]) => `<button class="chip${D.sec === k ? " on" : ""}" type="button" data-a="dl-sec" data-dl-k="${k}">${l}</button>`).join("")}</div>`;
        const filters = `<div class="dl-filters">
            <select class="ai" data-a="dl-stage">${[["all", "كل الحالات"]].concat(Object.entries(DL_STAGES)).map(([k, l]) => `<option value="${k}"${D.stage === k ? " selected" : ""}>${l}</option>`).join("")}</select>
            <select class="ai" data-a="dl-region"><option value="all">كل المناطق</option>${regions.map((r) => `<option value="${esc(r)}"${D.region === r ? " selected" : ""}>${esc(r)}</option>`).join("")}</select>
            <select class="ai" data-a="dl-period">${[["7", "7 أيام"], ["30", "30 يوم"], ["90", "90 يوم"], ["all", "الكل"]].map(([k, l]) => `<option value="${k}"${D.p === k ? " selected" : ""}>${l}</option>`).join("")}</select>
            <input class="ai" data-a="dl-q" type="search" placeholder="بحث: رقم الطلب/الاسم/الجوال" value="${esc(D.q)}"></div>`;
        const kpi = (l, v) => `<div class="dash-k"><small>${l}</small><b>${v}</b></div>`;
        let inner = "";
        if (D.sec === "list") {
            inner = `<div class="dash-kpis">${Object.keys(DL_STAGES).map((k) => kpi(DL_STAGES[k], S.by[k])).join("")}</div>
                <div class="iv-list">${list.slice(0, 200).map((o) => {
                    const sh = D.map[o.order_no] || {}, st = dlStage(o);
                    return `<div class="iv-row dl-s-${st}"><div class="iv-main"><b>${esc(o.order_no)} · ${esc(o.customer_name || "")}</b><span class="iv-badge dl-b-${st}">${DL_STAGES[st]}</span></div>
                        <div class="iv-sub"><span>${esc(dlRegion(o))}${o.wilaya ? " · " + esc(o.wilaya) : ""}</span><span>${esc(o.delivery_name || "")}</span>${sh.carrier ? `<span>🚚 ${esc(sh.carrier)}</span>` : ""}${sh.tracking_no ? `<span dir="ltr">${esc(sh.tracking_no)}</span>` : ""}</div>
                        ${st === "failed" && sh.fail_reason ? `<small class="hot">السبب: ${esc(sh.fail_reason)}</small>` : ""}
                        <button class="ab-mini" type="button" data-a="dl-edit" data-dl-no="${esc(o.order_no)}">تحديث الشحنة</button></div>`;
                }).join("") || `<div class="adm-empty">لا توجد طلبات بهذه الفلاتر.</div>`}</div>${list.length > 200 ? `<small>يعرض أول 200 من ${list.length}. استخدم البحث أو التصدير.</small>` : ""}`;
        } else {
            const regRows = Object.keys(S.reg).sort().map((k) => { const x = S.reg[k]; const a = dlAvg(x.days); return `<li><b>${esc(k)}</b><span>${x.n} طلب · تسليم ${x.del} · تعذّر ${x.fail}</span><small>متوسط المدة: ${a ? a + " يوم" : NA}</small></li>`; }).join("");
            const rsn = Object.keys(S.reasons).map((k) => `<li><span>${esc(k)}</span><b>${S.reasons[k]}</b></li>`).join("");
            inner = `<div class="dash-kpis">${kpi("نجاح التسليم", S.rate === null ? NA : S.rate + "%")}${kpi("تم التسليم", S.by.delivered)}${kpi("تعذّر", S.by.failed)}${kpi("متأخرة", S.lateKnown ? S.late : NA)}${kpi("تكلفة شحن مسجّلة", S.costN ? money(S.costSum) : NA)}</div>
                <p class="adm-note">النسبة = المسلَّم ÷ (المسلَّم + المتعذّر). «متأخرة» تُحسب فقط للطرق اللي حدّدت لها «مدة بالأيام» في إعدادات التوصيل. تكلفة الشحن تُحسب فقط للطلبات اللي سجّلتها يدوياً (${S.costN} من ${list.length}). الإيراد ≠ الربح.</p>
                <h3>حسب المنطقة</h3><ul class="iv-rank">${regRows || `<li>${NA}</li>`}</ul>
                <h3>أسباب تعذّر التسليم</h3><ul class="iv-rank">${rsn || `<li><span>لا توجد حالات تعذّر</span></li>`}</ul>
                <div class="iv-actions"><button class="ab ab-ghost" type="button" data-a="dl-xlsx">⬇ Excel</button><button class="ab ab-ghost" type="button" data-a="dl-csv">⬇ CSV</button></div>`;
        }
        const keepQ = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.a === "dl-q";
        body.innerHTML = `<div class="iv dl">${nav}${filters}${inner}</div>`;
        if (keepQ) { const el = body.querySelector('[data-a="dl-q"]'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }
    }
    function openDlEdit(no) {
        const o = (anState().orders || []).find((x) => x.order_no === no); if (!o) return;
        const sh = dlState().map[no] || {};
        const st = dlStage(o);
        const w = customerWa(o, "");
        openOrderSheet(`${offerSheetHead("🚚 " + esc(no))}<div class="af-stack">
            <p class="adm-note">${esc(o.customer_name || "")} · ${esc(dlRegion(o))}${o.wilaya ? " · " + esc(o.wilaya) : ""}<br>العميل يشوف الحالة وشركة التوصيل ورقم التتبع والملاحظة العامة فقط بعد حفظها هنا. سبب التعذّر وتكلفة الشحن داخلية.</p>
            <label class="af"><span>الحالة</span><select class="ai" id="dlStage">${Object.entries(DL_STAGES).map(([k, l]) => `<option value="${k}"${st === k ? " selected" : ""}>${l}</option>`).join("")}</select></label>
            <label class="af"><span>شركة التوصيل (اختياري)</span><input class="ai" id="dlCar" maxlength="80" value="${esc(sh.carrier || "")}"></label>
            <label class="af"><span>رقم التتبع (اختياري، إن وُجد فعلاً)</span><input class="ai" id="dlTrk" maxlength="80" dir="ltr" value="${esc(sh.tracking_no || "")}"></label>
            <label class="af"><span>سبب تعذّر التسليم (مطلوب عند «تعذّر التسليم»، داخلي)</span><input class="ai" id="dlWhy" maxlength="200" value="${esc(sh.fail_reason || "")}"></label>
            <label class="af"><span>ملاحظة تظهر للعميل (اختياري)</span><input class="ai" id="dlNote" maxlength="200" value="${esc(sh.public_note || "")}"></label>
            <label class="af"><span>تكلفة الشحن الفعلية عليك (اختياري، داخلية)</span><input class="ai" id="dlCost" type="number" min="0" step="0.001" inputmode="decimal" value="${sh.carrier_cost === null || sh.carrier_cost === undefined ? "" : sh.carrier_cost}"></label>
            <button class="ab ab-primary ab-block" type="button" data-a="dl-save" data-dl-no="${esc(no)}">حفظ</button>
            ${w ? `<small>بعد الحفظ تقدر ترسل تحديثاً للعميل يدوياً (ما يُرسل شي تلقائياً):</small><a class="ab ab-ghost ab-block" id="dlWa" target="_blank" rel="noopener" href="${esc(w)}">💬 إبلاغ العميل عبر واتساب</a>` : ""}</div>`);
    }
    function dlWaText(o, st, sh) {
        const parts = { pending: "طلبك رقم " + o.order_no + " قيد التجهيز.", ready: "طلبك رقم " + o.order_no + " جاهز للشحن.", out: "طلبك رقم " + o.order_no + " خرج للتوصيل.", delivered: "تم تسليم طلبك رقم " + o.order_no + ". شكراً لك.", failed: "تعذّر تسليم طلبك رقم " + o.order_no + ". نتواصل معك لترتيب موعد جديد." };
        return `مرحباً ${o.customer_name || ""}، ${parts[st]}${sh.carrier ? " شركة التوصيل: " + sh.carrier + "." : ""}${sh.tracking_no ? " رقم التتبع: " + sh.tracking_no + "." : ""}`;
    }
    async function dlClick(d) {
        const D = dlState();
        switch (d.a) {
            case "dl-reload": D.err = ""; D.loaded = false; renderDelivery(); return true;
            case "dl-sec": D.sec = d.dlK; renderDelivery(); return true;
            case "dl-xlsx": dlExport("xlsx"); return true;
            case "dl-csv": dlExport("csv"); return true;
            case "dl-edit": openDlEdit(d.dlNo); return true;
            case "dl-save": {
                const no = d.dlNo, o = (anState().orders || []).find((x) => x.order_no === no); if (!o) return true;
                const stage = $("#dlStage").value, why = $("#dlWhy").value.trim();
                if (stage === "failed" && why.length < 3) { toast("اكتب سبب تعذّر التسليم"); return true; }
                const cost = $("#dlCost").value.trim();
                if (cost !== "" && !(Number(cost) >= 0)) { toast("تكلفة الشحن رقم صحيح"); return true; }
                const sh = D.map[no] || {};
                if (stage === "delivered" && sh.stage !== "delivered" && !(await askConfirm(`تأكيد تسليم الطلب ${no}؟ يتحول الطلب إلى «تم التسليم».`, "تأكيد"))) return true;
                const { error } = await sb.rpc("shipment_update", { p_order_no: no, p_stage: stage, p_carrier: $("#dlCar").value.trim() || null, p_tracking: $("#dlTrk").value.trim() || null, p_reason: stage === "failed" ? why : null, p_public_note: $("#dlNote").value.trim() || null, p_cost: cost === "" ? null : Number(cost) });
                if (error) { const m = String(error.message || ""); const k = Object.keys(DL_ERR).find((x) => m.includes(x)); toast(DL_ERR[k] || "تعذّر الحفظ، حاول مرة ثانية"); return true; }
                logAdmin("تحديث شحنة", no, DL_STAGES[stage]);
                toast("انحفظ ✓");
                try {
                    const r = await sb.from("shipments").select("*").eq("order_no", no).maybeSingle();
                    if (r.data) D.map[no] = r.data;
                    const ord = anState().orders.find((x) => x.order_no === no);
                    if (ord) { if (stage === "delivered") ord.status = "delivered"; else if (ord.status === "delivered") ord.status = "preparing"; else if ((stage === "ready" || stage === "out") && ord.status === "new") ord.status = "preparing"; }
                } catch { /* التحديث تم، والقائمة تتجدد عند إعادة التحميل */ }
                const fresh = D.map[no] || {};
                const w = customerWa(o, dlWaText(o, stage, fresh));
                openOrderSheet(`${offerSheetHead("✅ تم تحديث " + esc(no))}<div class="af-stack"><p class="adm-note">الحالة الآن: <b>${DL_STAGES[stage]}</b>. العميل يشوفها في صفحة التتبع.</p>${w ? `<a class="ab ab-primary ab-block" target="_blank" rel="noopener" href="${esc(w)}">💬 إبلاغ العميل عبر واتساب (يدوي)</a>` : ""}<button class="ab ab-ghost ab-block" type="button" data-a="orders-sheet-close">إغلاق</button></div>`);
                renderDelivery();
                return true;
            }
        }
        return false;
    }

    // =====================================================
    //  💳 المدفوعات والفواتير
    //  المتجر ما عنده بوابة دفع إلكترونية (الدفع عند الاستلام + تحويل بنكي بإيصال واتساب)، فحالة الدفع تُسجَّل يدوياً منك بعد التأكد
    //  من استلام المبلغ. الطلبات اللي ما سجّلت لها دفعة تظهر «بانتظار الدفع»، ولا نعدّل أي طلب سابق.
    // =====================================================
    const PY_ST = { pending: "بانتظار الدفع", paid: "مدفوع", failed: "فشل الدفع", cancelled: "ملغي", refunded: "مسترد" };
    const PY_ERR = { amount_required: "اكتب المبلغ المستلم.", reference_used: "رقم المرجع مستخدم في طلب آخر.", already_refunded: "هذا الطلب مسترد بالكامل.", not_paid: "ما فيه دفعة مسجّلة كمدفوعة لهذا الطلب.", exceeds_paid: "مبلغ الاسترداد أكبر من المدفوع.", reason_required: "اكتب سبب الاسترداد.", bad_amount: "المبلغ غير صحيح.", forbidden: "هذه العملية للإدارة فقط.", order_not_found: "رقم الطلب غير موجود." };
    const pyErr = (e) => { const m = String((e && e.message) || ""); const k = Object.keys(PY_ERR).find((x) => m.includes(x)); return PY_ERR[k] || "تعذّرت العملية، حاول مرة ثانية."; };
    function pyState() {
        if (!A.py) A.py = { sec: "list", pay: {}, ref: [], inv: {}, icfg: null, ship: {}, loaded: false, loading: false, err: "", st: "all", q: "", p: "30", gran: "day" };
        return A.py;
    }
    async function pyLoad() {
        const D = pyState();
        if (D.loading) return;
        D.loading = true; D.err = "";
        try {
            const [pa, rf, iv, cf, sh] = await Promise.all([
                sb.from("payments").select("*").limit(10000), sb.from("refunds").select("*").order("created_at", { ascending: false }).limit(10000),
                sb.from("invoices").select("invoice_no,order_no,issued_at").limit(10000), sb.from("invoice_cfg").select("*").eq("id", 1).maybeSingle(),
                sb.from("shipments").select("order_no,carrier_cost").limit(10000)
            ]);
            [pa, rf, iv, cf, sh].forEach((x) => { if (x.error) throw x.error; });
            D.pay = {}; (pa.data || []).forEach((r) => { D.pay[r.order_no] = r; });
            D.ref = rf.data || []; D.inv = {}; (iv.data || []).forEach((r) => { D.inv[r.order_no] = r; });
            D.icfg = cf.data || {}; D.ship = {}; (sh.data || []).forEach((r) => { D.ship[r.order_no] = r; });
            D.loaded = true;
            if (!anState().orders) await anLoad(); else loadCosts();
        } catch { D.err = "تعذّر تحميل بيانات المدفوعات، تأكد من الاتصال."; }
        D.loading = false;
        if (A.view === "orders" && A.book === "pay") renderPayments();
    }
    const pyOf = (o) => { const p = pyState().pay[o.order_no]; return { st: p ? p.status : "pending", p }; };
    const pyRefunded = (no) => r3(pyState().ref.filter((x) => x.order_no === no).reduce((s, x) => s + Number(x.amount), 0));
    const pyDay = (iso, gran) => { const d = new Date(new Date(iso).getTime() + 4 * 36e5).toISOString(); return gran === "month" ? d.slice(0, 7) : d.slice(0, 10); };
    function pyOrders() {
        const D = pyState(), q = D.q.trim().toLowerCase();
        const from = D.p === "all" ? 0 : Date.now() - (Number(D.p) || 30) * 864e5;
        return (anState().orders || []).filter((o) => !o.hidden && new Date(o.ordered_at || o.created_at).getTime() >= from)
            .filter((o) => D.st === "all" || pyOf(o).st === D.st)
            .filter((o) => { if (!q) return true; const p = D.pay[o.order_no]; return [o.order_no, o.customer_name, o.phone, p && p.reference].some((v) => String(v || "").toLowerCase().includes(q)); });
    }
    function pyReport() {
        const D = pyState(), rows = {};
        const slot = (k) => rows[k] || (rows[k] = { sales: 0, n: 0, paid: 0, refunded: 0, pending: 0, ship: 0, shipN: 0, goods: 0, goodsMiss: 0 });
        const from = D.p === "all" ? 0 : Date.now() - (Number(D.p) || 30) * 864e5;
        (anState().orders || []).filter((o) => !o.hidden).forEach((o) => {
            const t = new Date(o.ordered_at || o.created_at).getTime(); if (t < from) return;
            const x = slot(pyDay(o.ordered_at || o.created_at, D.gran)), st = pyOf(o).st;
            if (st !== "cancelled" && st !== "failed") { x.sales += Number(o.total) || 0; x.n++; }
            if (st === "pending") x.pending += Number(o.total) || 0;
            const sh = D.ship[o.order_no]; if (sh && sh.carrier_cost !== null && sh.carrier_cost !== undefined) { x.ship += Number(sh.carrier_cost); x.shipN++; }
            (o.items || []).forEach((it) => { const c = ivCost(it.id); if (c === null) x.goodsMiss++; else x.goods += c * (Number(it.qty) || 0); });
        });
        Object.values(D.pay).filter((p) => p.paid_at && p.amount_paid !== null && (p.status === "paid" || p.status === "refunded")).forEach((p) => { if (new Date(p.paid_at).getTime() >= from) slot(pyDay(p.paid_at, D.gran)).paid += Number(p.amount_paid); });
        D.ref.forEach((r) => { if (new Date(r.created_at).getTime() >= from) slot(pyDay(r.created_at, D.gran)).refunded += Number(r.amount); });
        return rows;
    }
    function pyTotals(rows) {
        const t = { sales: 0, paid: 0, refunded: 0, pending: 0, ship: 0, shipN: 0, goods: 0, goodsMiss: 0, n: 0 };
        Object.values(rows).forEach((x) => Object.keys(t).forEach((k) => { t[k] += x[k]; }));
        return t;
    }
    function pyExport(kind) {
        const D = pyState(), rows = pyReport(), keys = Object.keys(rows).sort().reverse(), stamp = muscatDay();
        const rep = [["الفترة", "إجمالي المبيعات (طلبات غير ملغاة)", "المحصَّل (مدفوع)", "المسترد", "صافي المستلم", "بانتظار الدفع", "تكلفة الشحن المسجّلة", "تكلفة المنتجات (المعروفة)", "عناصر بدون تكلفة", "رسوم بوابة الدفع"]].concat(keys.map((k) => { const x = rows[k]; return [k, r3(x.sales), r3(x.paid), r3(x.refunded), r3(x.paid - x.refunded), r3(x.pending), x.shipN ? r3(x.ship) : "غير متوفر", r3(x.goods), x.goodsMiss, "غير متوفر (لا توجد بوابة)"]; }));
        const ledger = [["رقم الطلب", "العميل", "طريقة الدفع", "الحالة", "المبلغ المستحق", "المستلم", "مرجع الدفع", "تاريخ الاستلام", "المسترد", "رقم الفاتورة"]].concat(pyOrders().map((o) => { const { st, p } = pyOf(o), iv = D.inv[o.order_no]; return [o.order_no, o.customer_name || "", o.payment_name || "", PY_ST[st], o.total, p && p.amount_paid !== null ? p.amount_paid : "", (p && p.reference) || "", p && p.paid_at ? muscatTime(p.paid_at) : "", pyRefunded(o.order_no) || "", iv ? iv.invoice_no : ""]; }));
        const rfd = [["رقم الطلب", "المبلغ", "السبب", "المرجع", "التاريخ", "بواسطة"]].concat(D.ref.map((r) => [r.order_no, r.amount, r.reason, r.reference || "", muscatTime(r.created_at), r.created_by || ""]));
        if (kind === "xlsx") { XL.download(XL.workbook([{ name: "التقرير", rows: rep, widths: [14, 20, 16, 12, 16, 16, 18, 20, 14, 22] }, { name: "سجل المدفوعات", rows: ledger, widths: [14, 22, 22, 16, 14, 14, 22, 20, 12, 20] }, { name: "الاستردادات", rows: rfd, widths: [14, 12, 30, 20, 20, 24] }]), `roa-payments-${stamp}.xlsx`); logAdmin("تصدير تقرير مدفوعات", "Excel", stamp); toast("نُزّل ملف Excel"); return; }
        anDownloadBlob(new Blob([csvText(kind === "ref" ? rfd : kind === "rep" ? rep : ledger)], { type: "text/csv;charset=utf-8" }), `roa-payments-${kind}-${stamp}.csv`);
        logAdmin("تصدير تقرير مدفوعات", `CSV ${kind}`, stamp); toast("نُزّل ملف CSV");
    }
    function renderPayments() {
        const body = $("#ordersBody");
        if (!body || A.book !== "pay") return;
        const D = pyState();
        if (!D.loaded || !anState().orders) {
            body.innerHTML = D.err ? `<div class="adm-empty">${esc(D.err)} <button class="ab-mini" type="button" data-a="py-reload">إعادة المحاولة</button></div>` : `<div class="adm-empty">جاري تحميل المدفوعات...</div>`;
            if (!D.loading && !D.err) pyLoad();
            return;
        }
        const sel = (a, cur, opts) => `<select class="ai" data-a="${a}">${opts.map(([k, l]) => `<option value="${k}"${cur === k ? " selected" : ""}>${l}</option>`).join("")}</select>`;
        const nav = `<div class="chips">${[["list", "السجل"], ["rep", "التقارير"], ["set", "بيانات الفاتورة"]].map(([k, l]) => `<button class="chip${D.sec === k ? " on" : ""}" type="button" data-a="py-sec" data-py-k="${k}">${l}</button>`).join("")}</div>`;
        const per = sel("py-period", D.p, [["7", "7 أيام"], ["30", "30 يوم"], ["90", "90 يوم"], ["365", "سنة"], ["all", "الكل"]]);
        const kpi = (l, v) => `<div class="dash-k"><small>${l}</small><b>${v}</b></div>`;
        let inner = "";
        if (D.sec === "list") {
            const list = pyOrders(), all = pyTotals(pyReport());
            inner = `<div class="dl-filters">${sel("py-status", D.st, [["all", "كل الحالات"]].concat(Object.entries(PY_ST)))}${per}<input class="ai" data-a="py-q" type="search" placeholder="رقم الطلب / مرجع الدفع / الاسم" value="${esc(D.q)}"></div>
                <div class="dash-kpis">${kpi("المحصَّل", money(all.paid))}${kpi("المسترد", money(all.refunded))}${kpi("بانتظار الدفع", money(all.pending))}</div>
                <div class="iv-list">${list.slice(0, 200).map((o) => {
                    const { st, p } = pyOf(o), iv = D.inv[o.order_no], rf = pyRefunded(o.order_no);
                    return `<div class="iv-row dl-s-${st === "paid" ? "delivered" : st === "failed" || st === "refunded" ? "failed" : "pending"}"><div class="iv-main"><b>${esc(o.order_no)} · ${esc(o.customer_name || "")}</b><span class="iv-badge dl-b-${st === "paid" ? "delivered" : st === "failed" || st === "refunded" ? "failed" : "ready"}">${PY_ST[st]}</span></div>
                        <div class="iv-sub"><span>${esc(o.payment_name || "")}</span><span>المستحق: ${money(o.total)}</span>${p && p.amount_paid !== null ? `<span>المستلم: ${money(p.amount_paid)}</span>` : ""}${rf ? `<span class="hot">مسترد: ${money(rf)}</span>` : ""}${p && p.reference ? `<span dir="ltr">${esc(p.reference)}</span>` : ""}${iv ? `<span dir="ltr">${esc(iv.invoice_no)}</span>` : ""}</div>
                        <div class="iv-btns"><button class="ab-mini" type="button" data-a="py-edit" data-py-no="${esc(o.order_no)}">تسجيل/تعديل الدفع</button>${st === "paid" || st === "refunded" ? `<button class="ab-mini" type="button" data-a="py-refund" data-py-no="${esc(o.order_no)}">استرداد</button>` : ""}<button class="ab-mini" type="button" data-a="py-inv" data-py-no="${esc(o.order_no)}">${iv ? "عرض الفاتورة" : "إصدار فاتورة"}</button></div></div>`;
                }).join("") || `<div class="adm-empty">لا توجد طلبات بهذه الفلاتر.</div>`}</div>`;
        } else if (D.sec === "rep") {
            const rows = pyReport(), keys = Object.keys(rows).sort().reverse(), t = pyTotals(rows);
            inner = `<div class="dl-filters">${sel("py-gran", D.gran, [["day", "يومي"], ["month", "شهري"]])}${per}</div>
                <div class="dash-kpis">${kpi("إجمالي المبيعات", money(t.sales))}${kpi("المحصَّل", money(t.paid))}${kpi("المسترد", money(t.refunded))}${kpi("صافي المستلم", money(t.paid - t.refunded))}${kpi("بانتظار الدفع", money(t.pending))}</div>
                <p class="adm-note">إجمالي المبيعات = قيمة الطلبات غير الملغاة (إيراد وليس ربحاً). صافي المستلم = المحصَّل − المسترد، وهو فقط ما سجّلته كمدفوع. رسوم بوابة الدفع: ${NA} (ما فيه بوابة دفع إلكترونية). تكلفة الشحن المسجّلة: ${t.shipN ? money(t.ship) : NA}${t.shipN ? ` (لـ ${t.shipN} طلب)` : ""}. تكلفة المنتجات المعروفة: ${t.goods ? money(t.goods) : NA}${t.goodsMiss ? ` (ما حُسب ${t.goodsMiss} عنصر بدون تكلفة مسجّلة)` : ""}.</p>
                <ul class="iv-rank">${keys.map((k) => { const x = rows[k]; return `<li><b>${k}</b><span>مبيعات ${money(x.sales)} · محصَّل ${money(x.paid)} · مسترد ${money(x.refunded)}</span><small>صافي المستلم ${money(x.paid - x.refunded)} · بانتظار الدفع ${money(x.pending)}</small></li>`; }).join("") || `<li>${NA}</li>`}</ul>
                <div class="iv-actions"><button class="ab ab-ghost" type="button" data-a="py-xlsx">⬇ Excel</button><button class="ab ab-ghost" type="button" data-a="py-csv" data-py-k="rep">CSV التقرير</button><button class="ab ab-ghost" type="button" data-a="py-csv" data-py-k="ledger">CSV السجل</button><button class="ab ab-ghost" type="button" data-a="py-csv" data-py-k="ref">CSV الاستردادات</button></div>`;
        } else {
            const c = D.icfg || {};
            const f = (id, l, v, ex = "") => `<label class="af"><span>${l}</span><input class="ai" id="${id}" maxlength="200" value="${esc(v || "")}" ${ex}></label>`;
            const miss = [["legal_name", "الاسم القانوني"], ["address", "العنوان"], ["cr_no", "رقم السجل التجاري"], ["phone", "الهاتف"]].filter(([k]) => !String(c[k] || "").trim()).map((x) => x[1]);
            if (Number(c.vat_rate) > 0 && !String(c.vat_no || "").trim()) miss.push("الرقم الضريبي (مطلوب لأن نسبة الضريبة مفعّلة)");
            inner = `${miss.length ? `<p class="adm-note">⚠️ بيانات ناقصة قبل إصدار فواتير رسمية: ${esc(miss.join("، "))}. الفاتورة لا تظهر أي بيان فارغ، ولا نضيف أي رقم من عندنا.</p>` : `<p class="adm-note">✅ بيانات الفاتورة مكتملة.</p>`}<p class="adm-note">تظهر هذي البيانات في الفواتير الجديدة فقط (الفاتورة الصادرة تبقى كما صدرت). ما حطيت أي رقم ضريبي أو سجل تجاري: أدخلها من أوراقك الرسمية. إذا تركت نسبة الضريبة فاضية ما تظهر أي ضريبة في الفاتورة.</p><div class="af-stack">
                ${f("icN", "اسم البائع / المتجر القانوني", c.legal_name)}${f("icA", "العنوان", c.address)}${f("icP", "الهاتف", c.phone, 'dir="ltr"')}${f("icE", "البريد", c.email, 'dir="ltr"')}${f("icC", "رقم السجل التجاري", c.cr_no)}${f("icV", "الرقم الضريبي (إن كنت مسجّلاً)", c.vat_no)}
                <label class="af"><span>نسبة ضريبة القيمة المضافة % (فعّلها فقط إذا أسعارك المعروضة شاملة الضريبة فعلاً)</span><input class="ai" id="icR" type="number" min="0" max="100" step="0.01" value="${c.vat_rate === null || c.vat_rate === undefined ? "" : c.vat_rate}"></label>
                ${f("icX", "بادئة رقم الفاتورة", c.prefix || "INV", 'dir="ltr"')}${f("icF", "ملاحظة أسفل الفاتورة", c.footer)}
                <button class="ab ab-primary ab-block" type="button" data-a="py-cfg-save">حفظ</button></div>`;
        }
        const keepQ = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.a === "py-q";
        body.innerHTML = `<div class="iv dl">${nav}${inner}</div>`;
        if (keepQ) { const el = body.querySelector('[data-a="py-q"]'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }
    }
    function openPyEdit(no) {
        const o = (anState().orders || []).find((x) => x.order_no === no); if (!o) return;
        const { st, p } = pyOf(o);
        openOrderSheet(`${offerSheetHead("💳 " + esc(no))}<div class="af-stack">
            <p class="adm-note">المستحق: <b>${money(o.total)}</b> · ${esc(o.payment_name || "")}. سجّل «مدفوع» فقط بعد ما تتأكد من وصول المبلغ (إيصال التحويل أو استلام النقد). ما فيه تحقق تلقائي.</p>
            <label class="af"><span>الحالة</span><select class="ai" id="pyStatus">${["pending", "paid", "failed", "cancelled"].map((k) => `<option value="${k}"${st === k ? " selected" : ""}>${PY_ST[k]}</option>`).join("")}</select></label>
            <label class="af"><span>المبلغ المستلم (عند «مدفوع»)</span><input class="ai" id="pyAmt" type="number" min="0" step="0.001" inputmode="decimal" value="${p && p.amount_paid !== null && p.amount_paid !== undefined ? p.amount_paid : o.total}"></label>
            <label class="af"><span>رقم مرجع التحويل / الإيصال (اختياري)</span><input class="ai" id="pyRef" maxlength="80" dir="ltr" value="${esc((p && p.reference) || "")}"></label>
            <label class="af"><span>ملاحظة داخلية</span><input class="ai" id="pyNote" maxlength="200" value="${esc((p && p.note) || "")}"></label>
            <button class="ab ab-primary ab-block" type="button" data-a="py-save" data-py-no="${esc(no)}">حفظ</button></div>`);
    }
    function openPyRefund(no) {
        const { p } = pyOf((anState().orders || []).find((x) => x.order_no === no) || {});
        const left = p && p.amount_paid !== null ? r3(Number(p.amount_paid) - pyRefunded(no)) : 0;
        openOrderSheet(`${offerSheetHead("↩️ استرداد " + esc(no))}<div class="af-stack">
            <p class="adm-note">المتبقي القابل للاسترداد: <b>${money(left)}</b>. هذا يسجّل الاسترداد فقط، التحويل الفعلي للعميل تسويه أنت.</p>
            <label class="af"><span>مبلغ الاسترداد</span><input class="ai" id="rfAmt" type="number" min="0" step="0.001" inputmode="decimal" value="${left}"></label>
            <label class="af"><span>السبب (مطلوب)</span><input class="ai" id="rfWhy" maxlength="200"></label>
            <label class="af"><span>مرجع التحويل (اختياري)</span><input class="ai" id="rfRef" maxlength="80" dir="ltr"></label>
            <button class="ab ab-primary ab-block" type="button" data-a="py-refund-save" data-py-no="${esc(no)}">تسجيل الاسترداد</button></div>`);
    }
    async function pyClick(d) {
        const D = pyState();
        switch (d.a) {
            case "py-reload": D.err = ""; D.loaded = false; renderPayments(); return true;
            case "py-sec": D.sec = d.pyK; renderPayments(); return true;
            case "py-xlsx": pyExport("xlsx"); return true;
            case "py-csv": pyExport(d.pyK); return true;
            case "py-edit": openPyEdit(d.pyNo); return true;
            case "py-refund": openPyRefund(d.pyNo); return true;
            case "py-save": {
                const st = $("#pyStatus").value, amt = $("#pyAmt").value.trim();
                if (st === "paid" && !(Number(amt) > 0)) { toast("اكتب المبلغ المستلم"); return true; }
                if ((st === "paid" || st === "cancelled") && !(await askConfirm(st === "paid" ? `تأكيد أنك استلمت ${money(Number(amt))} للطلب ${d.pyNo}؟` : `تأكيد إلغاء دفع الطلب ${d.pyNo}؟`, "تأكيد"))) return true;
                const { error } = await sb.rpc("payment_update", { p_order_no: d.pyNo, p_status: st, p_amount: st === "paid" ? Number(amt) : null, p_reference: $("#pyRef").value.trim() || null, p_paid_at: null, p_note: $("#pyNote").value.trim() || null });
                if (error) { toast(pyErr(error)); return true; }
                logAdmin("تسجيل دفع", d.pyNo, PY_ST[st]); closeOrderSheet(); toast("انحفظ ✓");
                D.loaded = false; await pyLoad(); return true;
            }
            case "py-refund-save": {
                const amt = Number($("#rfAmt").value), why = $("#rfWhy").value.trim();
                if (!(amt > 0)) { toast("اكتب مبلغ الاسترداد"); return true; }
                if (why.length < 3) { toast("اكتب سبب الاسترداد"); return true; }
                if (!(await askConfirm(`تأكيد تسجيل استرداد ${money(amt)} للطلب ${d.pyNo}؟`, "تأكيد"))) return true;
                const { error } = await sb.rpc("refund_record", { p_order_no: d.pyNo, p_amount: amt, p_reason: why, p_reference: $("#rfRef").value.trim() || null });
                if (error) { toast(pyErr(error)); return true; }
                logAdmin("تسجيل استرداد", d.pyNo, money(amt)); closeOrderSheet(); toast("انحفظ ✓");
                D.loaded = false; await pyLoad(); return true;
            }
            case "py-inv": {
                const o = (anState().orders || []).find((x) => x.order_no === d.pyNo); if (!o) return true;
                const { data, error } = await sb.rpc("invoice_issue", { p_order_no: d.pyNo });
                if (error || !data) { toast(pyErr(error)); return true; }
                if (!D.inv[d.pyNo]) { logAdmin("إصدار فاتورة", d.pyNo, data.invoice_no); D.inv[d.pyNo] = data; renderPayments(); }
                const w = customerWa(o, `مرحباً ${o.customer_name || ""}، فاتورة طلبك رقم ${o.order_no}: رقم الفاتورة ${data.invoice_no}، الإجمالي ${money(o.total)}. تقدر تعرضها وتحفظها PDF من صفحة تتبع الطلب بإدخال رقم الطلب وجوالك.`);
                document.body.insertAdjacentHTML("beforeend", ATHR.invoiceHtml(data, ATHR.storeName(cfg())).replace('<div class="inv-btns">', `<div class="inv-btns">${w ? `<button type="button" style="background:#25d366;color:#fff" onclick="window.open(${esc(JSON.stringify(w))},'_blank','noopener')">إرسال للعميل عبر واتساب</button>` : ""}`));
                return true;
            }
            case "py-cfg-save": {
                const v = (id) => ($("#" + id).value || "").trim() || null, r = $("#icR").value.trim();
                if (r !== "" && !(Number(r) >= 0 && Number(r) <= 100)) { toast("نسبة الضريبة بين 0 و100"); return true; }
                const row = { id: 1, legal_name: v("icN"), address: v("icA"), phone: v("icP"), email: v("icE"), cr_no: v("icC"), vat_no: v("icV"), vat_rate: r === "" ? null : Number(r), prefix: v("icX") || "INV", footer: v("icF"), updated_at: new Date().toISOString() };
                const { error } = await sb.from("invoice_cfg").upsert(row);
                if (error) { toast("تعذّر الحفظ"); return true; }
                D.icfg = row; logAdmin("تعديل بيانات الفاتورة", "invoice_cfg", ""); toast("انحفظ ✓"); return true;
            }
        }
        return false;
    }
    document.addEventListener("input", (e) => { const t = e.target; if (t && t.dataset && t.dataset.a === "py-q") { pyState().q = t.value; renderPayments(); } });
    document.addEventListener("change", (e) => {
        const t = e.target, a = t && t.dataset && t.dataset.a;
        if (!/^py-(status|period|gran)$/.test(a || "")) return;
        const D = pyState(); if (a === "py-status") D.st = t.value; else if (a === "py-period") D.p = t.value; else D.gran = t.value;
        renderPayments();
    });

    // =====================================================
    //  🗓️ التخطيط الموسمي
    //  تقويم المناسبات والحملات (يديره المالك). ما نخترع مناسبات ولا تواريخ: الاقتراحات الثابتة فقط لها تاريخ معروف،
    //  والمتحركة (الأعياد وبداية الدراسة...) يدخل المالك تاريخها حسب الإعلان الرسمي. لا نطلق عرضاً ولا ننشر شي: هذا تخطيط وقياس فقط.
    //  «الفعلي» (طلبات سُجّلت) مفصول دائماً عن «التقديري» (حسابات خطة).
    // =====================================================
    const SE_ST = { planned: "مخطط", approved: "معتمد", running: "جارٍ", done: "منتهي", cancelled: "ملغي" };
    const SE_KIND = { occasion: "مناسبة", season: "موسم", sale: "حملة تجارية" };
    const SE_CH = ["واتساب", "إنستغرام", "تيك توك", "سناب شات", "إعلانات مدفوعة", "الموقع فقط"];
    const SE_TASKS = ["تجهيز المنتجات والمخزون", "تجهيز الصور والتصاميم", "كتابة النصوص الإعلانية", "تجهيز رابط التتبع", "مراجعة الخطة والتكاليف مع المالك", "الإطلاق (بموافقة المالك فقط)"];
    // مناسبات بتاريخ ثابت معروف. غير ذلك (null) يُدخل المالك تاريخه بنفسه.
    const SE_SUG = [
        { n: "اليوم الوطني العماني", md: "11-18", kind: "occasion", note: "18 نوفمبر" },
        { n: "يوم النهضة", md: "07-23", kind: "occasion", note: "23 يوليو" },
        { n: "عيد الأم", md: "03-21", kind: "occasion", note: "21 مارس (مناسبة عالمية في المنطقة العربية)" },
        { n: "اليوم العالمي للقهوة", md: "10-01", kind: "occasion", note: "1 أكتوبر (مناسب لأدوات القهوة)" },
        { n: "الجمعة البيضاء", md: null, kind: "sale", note: "تاريخها حسب حملات السوق، أدخله أنت", bf: true },
        { n: "عيد الفطر", md: null, kind: "occasion", note: "يحدده الإعلان الرسمي، أدخل التاريخ بعد الإعلان" },
        { n: "عيد الأضحى", md: null, kind: "occasion", note: "يحدده الإعلان الرسمي، أدخل التاريخ بعد الإعلان" },
        { n: "رمضان", md: null, kind: "season", note: "يحدده الإعلان الرسمي، أدخل التاريخ" },
        { n: "العودة للمدارس", md: null, kind: "season", note: "حسب تقويم وزارة التربية، أدخل التاريخ" },
        { n: "موسم التخرج", md: null, kind: "season", note: "حسب جامعاتك المستهدفة، أدخل التاريخ" }
    ];
    function seState() {
        if (!A.se) A.se = { sec: "cal", plans: [], ads: [], prods: [], lvl: {}, loaded: false, loading: false, err: "" };
        return A.se;
    }
    async function seLoad() {
        const D = seState();
        if (D.loading) return;
        D.loading = true; D.err = "";
        try {
            const [pl, ad, pr, cf] = await Promise.all([
                sb.from("season_plans").select("*").order("start_date", { ascending: true, nullsFirst: false }).limit(500),
                sb.from("ad_campaigns").select("id,name,utm_campaign,spend,start_date,end_date").limit(1000),
                sb.from("products").select("id,name,color_id,price,stock,is_available,is_visible").order("sort_order", { ascending: true }).limit(1000),
                sb.from("inventory_cfg").select("product_id,reorder_level")
            ]);
            [pl, ad, pr, cf].forEach((x) => { if (x.error) throw x.error; });
            D.plans = pl.data || []; D.ads = ad.data || []; D.prods = pr.data || [];
            D.lvl = {}; (cf.data || []).forEach((r) => { D.lvl[r.product_id] = r.reorder_level; });
            D.loaded = true;
            await loadCosts();
            if (!anState().orders) await anLoad();
        } catch { D.err = "تعذّر تحميل بيانات المواسم، تأكد من الاتصال."; }
        D.loading = false;
        if (A.view === "orders" && A.book === "season") renderSeason();
    }
    const seProd = (id) => seState().prods.find((p) => p.id === id);
    const seName = (p) => { try { return ATHR.productLabel(p, cfg()); } catch { return p.name; } };
    const seDays = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);
    function seLvl(p) { const v = seState().lvl[p.id]; return v === null || v === undefined ? Number(cfg().sales.low_stock) || 0 : Number(v); }
    function seAvail(p) {
        if (!p) return ["bad", "غير موجود"];
        if (p.is_available === false) return ["bad", "غير متاح"];
        if (p.stock === null || p.stock === undefined) return ["ok", "متاح (بدون متابعة كمية)"];
        if (p.stock <= 0) return ["bad", "نفد"];
        if (p.stock <= seLvl(p)) return ["low", `قربت تخلص (${p.stock})`];
        return ["ok", `متوفر (${p.stock})`];
    }
    // تقدير هامش المنتجات بالأسعار الحالية: يعتمد على التكلفة المسجّلة فقط، والناقص يُذكر ولا يُخمَّن
    function seEstimate(pl) {
        const items = (pl.product_ids || []).map(seProd).filter(Boolean);
        let price = 0, cost = 0, miss = 0;
        items.forEach((p) => { price += Number(p.price) || 0; const c = (anState().costs || {})[p.id]; if (Number.isFinite(c)) cost += c; else miss++; });
        const d = Number(pl.planned_discount) || 0, after = price * (1 - d / 100);
        return { n: items.length, price: r3(price), after: r3(after), cost: r3(cost), miss, margin: miss === 0 && items.length ? r3(after - cost) : null, pct: miss === 0 && items.length && after > 0 ? Math.round(((after - cost) / after) * 100) : null };
    }
    function seResults(pl) {
        if (!pl.start_date || !pl.end_date) return null;
        const orders = (anState().orders || []).filter((o) => !o.hidden && o.status !== "cancelled").filter((o) => { const d = pyDay(o.ordered_at || o.created_at, "day"); return d >= pl.start_date && d <= pl.end_date; });
        const sales = orders.reduce((s, o) => s + (Number(o.total) || 0), 0), disc = orders.reduce((s, o) => s + (Number(o.discount) || 0) + (Number(o.coupon_discount) || 0), 0);
        const top = {}; let cost = 0, miss = 0;
        orders.forEach((o) => (o.items || []).forEach((it) => { top[it.name || it.id] = (top[it.name || it.id] || 0) + (Number(it.qty) || 0); const c = ivCost(it.id); if (c === null) miss++; else cost += c * (Number(it.qty) || 0); }));
        const ads = seState().ads.filter((a) => pl.utm && a.utm_campaign === pl.utm), spend = ads.reduce((s, a) => s + (Number(a.spend) || 0), 0);
        const tracked = pl.utm ? orders.filter((o) => o.utm_campaign === pl.utm).length : null;
        return { n: orders.length, sales: r3(sales), aov: orders.length ? r3(sales / orders.length) : null, disc: r3(disc), top: Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 5), cost: r3(cost), miss, spend: ads.length ? r3(spend) : null, tracked, net: miss === 0 && orders.length ? r3(sales - cost - spend) : null };
    }
    function seLink(pl, ch) {
        const src = { "واتساب": "whatsapp", "إنستغرام": "instagram", "تيك توك": "tiktok", "سناب شات": "snapchat", "إعلانات مدفوعة": "ads" }[ch] || "social";
        return `${location.origin}/?utm_source=${src}&utm_medium=${src === "ads" ? "paid" : "social"}&utm_campaign=${encodeURIComponent(pl.utm)}`;
    }
    function seExportData() {
        const D = seState();
        const head = ["الحملة", "النوع", "الحالة", "بداية", "نهاية", "موعد التجهيز", "طلبات فعلية", "مبيعات فعلية", "متوسط الطلب", "خصومات فعلية", "تكلفة منتجات معروفة", "إنفاق إعلاني مسجّل", "صافي (فعلي)", "الميزانية المخططة (تقديري)", "الخصم المخطط % (تقديري)"];
        return [head].concat(D.plans.map((p) => { const r = seResults(p); return [p.name, SE_KIND[p.kind], SE_ST[p.status], p.start_date || "", p.end_date || "", p.prep_date || "", r ? r.n : "غير متوفر", r ? r.sales : "غير متوفر", r && r.aov !== null ? r.aov : "غير متوفر", r ? r.disc : "غير متوفر", r && r.miss === 0 && r.n ? r.cost : "غير متوفر", r && r.spend !== null ? r.spend : "غير متوفر", r && r.net !== null ? r.net : "غير متوفر", p.budget === null ? "غير محددة" : p.budget, p.planned_discount === null ? "" : p.planned_discount]; }));
    }
    function sePlanCard(p) {
        const today = muscatDay(), est = seEstimate(p);
        const till = p.start_date ? seDays(today, p.start_date) : null, prepIn = p.prep_date ? seDays(today, p.prep_date) : null;
        const chk = p.checklist || [], done = chk.filter((c) => c.done).length;
        const bad = (p.product_ids || []).map(seProd).filter((x) => x && seAvail(x)[0] !== "ok");
        const when = p.status === "done" ? "منتهية" : p.status === "cancelled" ? "ملغاة" : !p.start_date ? "التاريخ غير محدد" : till > 0 ? `يبدأ بعد ${till} يوم` : p.end_date && seDays(today, p.end_date) < 0 ? "انتهت فترتها" : "فترتها قائمة الآن";
        return `<div class="iv-row"><div class="iv-main"><b>${esc(p.name)}</b><span class="iv-badge">${SE_ST[p.status]}</span></div>
            <div class="iv-sub"><span>${SE_KIND[p.kind]}</span><span>${esc(p.start_date || "—")} → ${esc(p.end_date || "—")}</span><span>${when}</span>${prepIn !== null && p.status === "planned" && prepIn <= 7 ? `<span class="hot">موعد التجهيز ${prepIn < 0 ? "فات" : prepIn === 0 ? "اليوم" : "بعد " + prepIn + " يوم"}</span>` : ""}</div>
            ${p.date_note ? `<small>${esc(p.date_note)}</small>` : ""}
            <div class="iv-sub"><span>المهام ${done}/${chk.length}</span><span>منتجات ${(p.product_ids || []).length}</span>${bad.length ? `<span class="hot">${bad.length} غير جاهز للبيع</span>` : ""}${est.pct !== null ? `<span>هامش تقديري ${est.pct}%</span>` : ""}</div>
            <div class="iv-btns"><button class="ab-mini" type="button" data-a="se-open" data-se-id="${esc(p.id)}">فتح الخطة</button></div></div>`;
    }
    function renderSeason() {
        const body = $("#ordersBody");
        if (!body || A.book !== "season") return;
        const D = seState();
        if (!D.loaded || !anState().orders) {
            body.innerHTML = D.err ? `<div class="adm-empty">${esc(D.err)} <button class="ab-mini" type="button" data-a="se-reload">إعادة المحاولة</button></div>` : `<div class="adm-empty">جاري تحميل المواسم...</div>`;
            if (!D.loading && !D.err) seLoad();
            return;
        }
        const nav = `<div class="chips">${[["cal", "التقويم"], ["sug", "مناسبات مقترحة"], ["res", "النتائج"]].map(([k, l]) => `<button class="chip${D.sec === k ? " on" : ""}" type="button" data-a="se-sec" data-se-k="${k}">${l}</button>`).join("")}</div>`;
        let inner = "";
        if (D.sec === "cal") {
            const live = D.plans.filter((p) => p.status !== "cancelled" && p.status !== "done"), old = D.plans.filter((p) => p.status === "done" || p.status === "cancelled");
            inner = `<div class="iv-actions"><button class="ab ab-primary" type="button" data-a="se-new">➕ خطة جديدة</button></div>
                <p class="adm-note">كل ما هنا تخطيط فقط: ما ينشر شي ولا ينشئ عرضاً أو خصماً ولا يغيّر الأسعار أو رسوم التوصيل. العروض الفعلية تنشئها من «العروض» بعد اعتماد الخطة.</p>
                <h3>القادمة والجارية</h3><div class="iv-list">${live.map(sePlanCard).join("") || `<div class="adm-empty">لا توجد خطط. ابدأ من «مناسبات مقترحة» أو خطة جديدة.</div>`}</div>
                ${old.length ? `<h3>المنتهية والملغاة</h3><div class="iv-list">${old.map(sePlanCard).join("")}</div>` : ""}`;
        } else if (D.sec === "sug") {
            const y = Number(muscatDay().slice(0, 4)), today = muscatDay();
            inner = `<p class="adm-note">المناسبات اللي لها تاريخ ثابت معروف تُضاف بتاريخها القادم، وغيرها (الأعياد حسب الإعلان الرسمي وبداية الدراسة والتخرج) تضيفها وتدخل تاريخها أنت. مدة الحملة (7 أيام قبل المناسبة) وموعد التجهيز (21 يوم قبلها) قيم افتراضية تعدلها.</p>
                <div class="iv-list">${SE_SUG.map((s, i) => `<div class="iv-row"><div class="iv-main"><b>${esc(s.n)}</b></div><small>${esc(s.note)}</small>${D.plans.some((p) => p.name.includes(s.n)) ? `<span class="iv-badge s-ok">مضافة</span>` : `<button class="ab-mini" type="button" data-a="se-add-sug" data-se-i="${i}">إضافة للتقويم</button>`}</div>`).join("")}</div>`;
        } else {
            const rows = D.plans.filter((p) => p.start_date && p.end_date && p.start_date <= muscatDay() && p.status !== "cancelled");
            inner = `<p class="adm-note">أرقام <b>فعلية</b> من الطلبات المسجّلة داخل فترة كل حملة، ومفصولة عن أي تقدير. الهامش يُحسب فقط إذا كل منتجات الطلبات لها تكلفة مسجّلة، وإلا «غير متوفر». المبيعات إيراد وليست ربحاً.</p>
                <div class="iv-list">${rows.map((p) => { const r = seResults(p); const cmp = D.plans.find((x) => x.id === p.compare_to), rc = cmp ? seResults(cmp) : null; return `<div class="iv-row"><div class="iv-main"><b>${esc(p.name)}</b><span class="iv-badge">${SE_ST[p.status]}</span></div>
                    <div class="iv-sub"><span>طلبات: ${r.n}</span><span>مبيعات: ${money(r.sales)}</span><span>متوسط الطلب: ${r.aov === null ? NA : money(r.aov)}</span><span>خصومات: ${money(r.disc)}</span></div>
                    <div class="iv-sub"><span>إنفاق إعلاني: ${r.spend === null ? NA : money(r.spend)}</span><span>صافي بعد التكلفة والإعلان: ${r.net === null ? NA : money(r.net)}</span>${r.tracked !== null ? `<span>طلبات برابط الحملة: ${r.tracked}</span>` : ""}</div>
                    <small>الأكثر مبيعاً: ${r.top.map(([n, q]) => `${esc(n)} (${q})`).join("، ") || NA}</small>
                    ${cmp && rc ? `<small>مقارنة بـ«${esc(cmp.name)}»: طلبات ${rc.n} ← ${r.n}، مبيعات ${money(rc.sales)} ← ${money(r.sales)}</small>` : `<small>مقارنة بالموسم السابق: ${NA} (اربط الخطة بخطة سابقة)</small>`}</div>`; }).join("") || `<div class="adm-empty">لا توجد حملات بدأت فترتها بعد.</div>`}</div>
                <div class="iv-actions"><button class="ab ab-ghost" type="button" data-a="se-xlsx">⬇ Excel</button></div>`;
        }
        body.innerHTML = `<div class="iv dl">${nav}${inner}</div>`;
    }
    function openSePlan(id, preset) {
        const D = seState(), p = id ? D.plans.find((x) => x.id === id) : Object.assign({ kind: "occasion", status: "planned", product_ids: [], channels: [], checklist: SE_TASKS.map((t) => ({ t, done: false })) }, preset || {});
        if (!p) return;
        const est = seEstimate(p), res = id ? seResults(p) : null;
        const f = (i, l, v, ty = "text", ex = "") => `<label class="af"><span>${l}</span><input class="ai" id="${i}" type="${ty}" value="${esc(v === null || v === undefined ? "" : v)}" ${ex}></label>`;
        const others = D.plans.filter((x) => x.id !== id);
        openOrderSheet(`${offerSheetHead(id ? "🗓️ " + esc(p.name) : "➕ خطة جديدة")}<div class="af-stack" data-se-form="${esc(id || "")}">
            ${f("seN", "اسم الحملة", p.name, "text", 'maxlength="120"')}
            <label class="af"><span>النوع</span><select class="ai" id="seK">${Object.entries(SE_KIND).map(([k, l]) => `<option value="${k}"${p.kind === k ? " selected" : ""}>${l}</option>`).join("")}</select></label>
            ${f("seS", "بداية الحملة", p.start_date, "date")}${f("seE", "نهاية الحملة", p.end_date, "date")}${f("seP", "موعد تجهيز المنتجات والتصاميم والمحتوى", p.prep_date, "date")}
            ${f("seDN", "ملاحظة عن التاريخ (مثلاً: بعد إعلان الرؤية)", p.date_note, "text", 'maxlength="200"')}
            <div class="af"><span>القنوات</span><div class="chips">${SE_CH.map((c) => `<label class="chip"><input type="checkbox" class="seCh" value="${esc(c)}"${(p.channels || []).includes(c) ? " checked" : ""}> ${c}</label>`).join("")}</div></div>
            ${f("seB", "ميزانية الحملة المخططة ر.ع (تقديرية)", p.budget, "number", 'min="0" step="0.001"')}${f("seD", "خصم مخطط % (للحساب فقط، لا يُطبَّق)", p.planned_discount, "number", 'min="0" max="90" step="0.5"')}
            ${f("seU", "اسم رابط التتبع (إنجليزي بدون مسافات)", p.utm, "text", 'dir="ltr" maxlength="60" placeholder="national-day-2027"')}
            <label class="af"><span>مقارنة بخطة سابقة</span><select class="ai" id="seC"><option value="">—</option>${others.map((x) => `<option value="${esc(x.id)}"${p.compare_to === x.id ? " selected" : ""}>${esc(x.name)} ${esc(x.start_date || "")}</option>`).join("")}</select></label>
            <div class="af"><span>المنتجات (يمكن إضافة المتوفر فقط)</span><input class="ai" id="seQ" type="search" placeholder="ابحث عن منتج" data-a="se-q"><div class="iv-list" id="seList" style="max-height:220px;overflow:auto">${sePickList(p.product_ids || [], "")}</div></div>
            <div class="adm-note" id="seEst">${seEstHtml(est, p)}</div>
            <div class="af"><span>مهام التجهيز</span><div id="seTasks">${(p.checklist || []).map((c, i) => `<label class="af"><span><input type="checkbox" class="seTk" data-i="${i}"${c.done ? " checked" : ""}> <input class="ai seTt" value="${esc(c.t)}" maxlength="120"></span></label>`).join("")}</div><button class="ab-mini" type="button" data-a="se-task-add">+ مهمة</button></div>
            <label class="af"><span>ملاحظات</span><textarea class="ai" id="seNo" rows="2" maxlength="1000">${esc(p.notes || "")}</textarea></label>
            ${id && p.utm ? `<div class="adm-note"><b>روابط التتبع</b><br>${(p.channels || []).filter((c) => c !== "الموقع فقط").map((c) => `${esc(c)}: <span dir="ltr">${esc(seLink(p, c))}</span>`).join("<br>") || "اختر قنوات واحفظ"}</div>` : ""}
            ${res ? `<div class="adm-note"><b>نتائج فعلية حتى الآن:</b> طلبات ${res.n}، مبيعات ${money(res.sales)}</div>` : ""}
            <button class="ab ab-primary ab-block" type="button" data-a="se-save" data-se-id="${esc(id || "")}">حفظ</button>
            ${id ? `<div class="iv-btns">${p.status === "planned" ? `<button class="ab ab-ghost" type="button" data-a="se-st" data-se-id="${esc(id)}" data-se-k="approved">اعتماد الخطة</button>` : ""}${p.status === "approved" ? `<button class="ab ab-ghost" type="button" data-a="se-st" data-se-id="${esc(id)}" data-se-k="running">تحديد «جارٍ»</button>` : ""}${p.status === "running" || p.status === "approved" ? `<button class="ab ab-ghost" type="button" data-a="se-st" data-se-id="${esc(id)}" data-se-k="done">إنهاء</button>` : ""}${p.status !== "cancelled" && p.status !== "done" ? `<button class="ab ab-ghost" type="button" data-a="se-st" data-se-id="${esc(id)}" data-se-k="cancelled">إلغاء الخطة</button>` : ""}</div>` : ""}</div>`);
    }
    function sePickList(sel, q) {
        const D = seState(), qq = q.trim().toLowerCase();
        return D.prods.filter((p) => p.is_visible !== false || sel.includes(p.id)).filter((p) => !qq || seName(p).toLowerCase().includes(qq)).slice(0, 60).map((p) => {
            const [cls, label] = seAvail(p), on = sel.includes(p.id);
            return `<label class="iv-pi"><span><input type="checkbox" class="sePr" value="${esc(p.id)}"${on ? " checked" : ""}${cls === "bad" && !on ? " disabled" : ""}> ${esc(seName(p))}</span><small class="${cls === "ok" ? "" : "hot"}">${esc(label)}</small></label>`;
        }).join("") || `<div class="adm-empty">لا توجد منتجات.</div>`;
    }
    function seEstHtml(est, p) {
        if (!est.n) return "اختر منتجات لتظهر الحسابات التقديرية.";
        return `<b>حساب تقديري (بالأسعار الحالية، وليس نتيجة فعلية):</b> مجموع الأسعار ${money(est.price)}${Number(p.planned_discount) > 0 ? `، بعد خصم ${p.planned_discount}%: ${money(est.after)}` : ""}. تكلفة المنتجات المسجّلة ${est.miss ? `${money(est.cost)} (ناقصة: ${est.miss} منتج بدون تكلفة)` : money(est.cost)}. الهامش ${est.margin === null ? NA : `${money(est.margin)} (${est.pct}%)`}.`;
    }
    function seReadForm() {
        const g = (i) => ($("#" + i).value || "").trim();
        const prev = seState().plans.find((x) => x.id === ($("[data-se-form]").dataset.seForm || ""));
        const tasks = $$(".seTt").map((el, i) => ({ t: el.value.trim(), done: $$(".seTk")[i].checked })).filter((x) => x.t);
        const num = (v) => (v === "" ? null : Number(v));
        return { name: g("seN"), kind: g("seK"), start_date: g("seS") || null, end_date: g("seE") || null, prep_date: g("seP") || null, date_note: g("seDN") || null, channels: $$(".seCh").filter((c) => c.checked).map((c) => c.value),
            budget: num(g("seB")), planned_discount: num(g("seD")), utm: g("seU").toLowerCase() || null, compare_to: g("seC") || null, product_ids: $$(".sePr").filter((c) => c.checked).map((c) => c.value).concat(((prev && prev.product_ids) || []).filter((id) => !$$(".sePr").some((c) => c.value === id))), checklist: tasks, notes: g("seNo") || null };
    }
    async function seClick(d) {
        const D = seState();
        switch (d.a) {
            case "se-reload": D.err = ""; D.loaded = false; renderSeason(); return true;
            case "se-sec": D.sec = d.seK; renderSeason(); return true;
            case "se-new": openSePlan(null); return true;
            case "se-open": openSePlan(d.seId); return true;
            case "se-xlsx": { const stamp = muscatDay(); XL.download(XL.workbook([{ name: "الحملات", rows: seExportData(), widths: [28, 14, 10, 12, 12, 14, 12, 14, 14, 14, 18, 16, 16, 18, 16] }]), `roa-seasons-${stamp}.xlsx`); logAdmin("تصدير تقرير مواسم", "Excel", stamp); toast("نُزّل ملف Excel"); return true; }
            case "se-add-sug": {
                const s = SE_SUG[Number(d.seI)], today = muscatDay();
                let date = null;
                if (s.md) { const y = Number(today.slice(0, 4)); date = `${y}-${s.md}`; if (date < today) date = `${y + 1}-${s.md}`; }
                const preset = { name: s.n + (date ? " " + date.slice(0, 4) : ""), kind: s.kind, date_note: s.note };
                if (date) { preset.end_date = date; preset.start_date = dayAdd(date, -7); preset.prep_date = dayAdd(date, -21); }
                openSePlan(null, preset); return true;
            }
            case "se-task-add": { const box = $("#seTasks"); box.insertAdjacentHTML("beforeend", `<label class="af"><span><input type="checkbox" class="seTk"> <input class="ai seTt" value="" maxlength="120" placeholder="مهمة جديدة"></span></label>`); return true; }
            case "se-save": {
                const row = seReadForm();
                if (row.name.length < 2) { toast("اكتب اسم الحملة"); return true; }
                if (row.start_date && row.end_date && row.end_date < row.start_date) { toast("نهاية الحملة قبل بدايتها"); return true; }
                if (row.utm && !/^[a-z0-9_-]{2,60}$/.test(row.utm)) { toast("اسم رابط التتبع: حروف إنجليزية صغيرة وأرقام وشرطة فقط"); return true; }
                if (row.budget !== null && !(row.budget >= 0)) { toast("الميزانية غير صحيحة"); return true; }
                if (row.planned_discount !== null && !(row.planned_discount >= 0 && row.planned_discount <= 90)) { toast("الخصم بين 0 و90"); return true; }
                row.updated_at = new Date().toISOString();
                const { error } = d.seId ? await sb.from("season_plans").update(row).eq("id", d.seId) : await sb.from("season_plans").insert(row);
                if (error) { toast("تعذّر الحفظ، تأكد من البيانات"); return true; }
                logAdmin("خطة موسمية", row.name, d.seId ? "تعديل" : "جديدة"); closeOrderSheet(); toast("انحفظ ✓");
                D.loaded = false; await seLoad(); return true;
            }
            case "se-st": {
                const p = D.plans.find((x) => x.id === d.seId); if (!p) return true;
                const est = seEstimate(p);
                if (d.seK === "approved") {
                    const unready = (p.product_ids || []).map(seProd).filter((x) => seAvail(x)[0] === "bad");
                    if (unready.length) { toast("في منتجات غير متاحة داخل الخطة: " + unready.map(seName).join("، ")); return true; }
                    if (!(await askConfirm(`اعتماد «${p.name}»؟\nالميزانية المخططة: ${p.budget === null ? "غير محددة" : money(p.budget)}\nمنتجات: ${est.n}${est.pct !== null ? ` · هامش تقديري ${est.pct}%` : ""}\nالاعتماد يسجّل موافقتك فقط ولا ينشر شي ولا ينشئ عرضاً.`, "اعتماد"))) return true;
                } else if (d.seK === "cancelled" && !(await askConfirm(`إلغاء خطة «${p.name}»؟`, "إلغاء"))) return true;
                const upd = { status: d.seK, updated_at: new Date().toISOString() };
                if (d.seK === "approved") { upd.approved_at = new Date().toISOString(); upd.approved_by = (await sb.auth.getUser()).data?.user?.email || "admin"; }
                const { error } = await sb.from("season_plans").update(upd).eq("id", d.seId);
                if (error) { toast("تعذّر التحديث"); return true; }
                logAdmin("حالة خطة موسمية", p.name, SE_ST[d.seK]); closeOrderSheet(); toast("انحفظ ✓");
                D.loaded = false; await seLoad(); return true;
            }
        }
        return false;
    }
    document.addEventListener("input", (e) => {
        const t = e.target;
        if (t && t.dataset && t.dataset.a === "se-q") { const sel = $$(".sePr").filter((c) => c.checked).map((c) => c.value); $("#seList").innerHTML = sePickList(sel, t.value); return; }
        if (t && t.classList && (t.classList.contains("sePr") || t.id === "seD") && $("#seEst")) { const row = seReadForm(); $("#seEst").innerHTML = seEstHtml(seEstimate(row), row); }
    });
    document.addEventListener("change", (e) => { const t = e.target; if (t && t.classList && t.classList.contains("sePr") && $("#seEst")) { const row = seReadForm(); $("#seEst").innerHTML = seEstHtml(seEstimate(row), row); } });

    // =====================================================
    //  🧠 تحليل المنتجات والتوصيات
    //  كل رقم هنا من بيانات المتجر الفعلية فقط. المشاهدات لكل منتج تُسجَّل من بداية تفعيل هذه الميزة (قبلها غير متوفرة).
    //  التوصيات «تقديرية» وكل واحدة تذكر سببها والبيانات اللي بُنيت عليها، ولا شي منها يُطبَّق تلقائياً.
    // =====================================================
    const PD_MIN_VIEWS = 30;
    const PD_MIN_ORDERS = 30;
    function pdState() {
        if (!A.pd) A.pd = { sec: "rank", sort: "units", p: "30", mt: 20, prods: [], cats: [], media: {}, favs: {}, hits: [], lvl: {}, loaded: false, loading: false, err: "", q: "" };
        return A.pd;
    }
    async function pdLoad() {
        const D = pdState();
        if (D.loading) return;
        D.loading = true; D.err = "";
        try {
            const [pr, ct, md, fv, cf] = await Promise.all([
                sb.from("products").select("id,name,color_id,category_id,price,stock,is_available,is_visible,description,created_at").order("sort_order", { ascending: true }).limit(1000),
                sb.from("categories").select("id,name").limit(200), sb.from("product_media").select("product_id").limit(5000),
                sb.from("product_stats").select("product_id,favs").limit(5000), sb.from("inventory_cfg").select("product_id,reorder_level")
            ]);
            [pr, ct, md, fv, cf].forEach((x) => { if (x.error) throw x.error; });
            D.prods = pr.data || []; D.cats = ct.data || [];
            D.media = {}; (md.data || []).forEach((r) => { D.media[r.product_id] = (D.media[r.product_id] || 0) + 1; });
            D.favs = {}; (fv.data || []).forEach((r) => { D.favs[r.product_id] = r.favs; });
            D.lvl = {}; (cf.data || []).forEach((r) => { D.lvl[r.product_id] = r.reorder_level; });
            const h = await anPaged(() => sb.from("product_hits_daily").select("day,product_id,kind,n").order("day", { ascending: false }), 1000, 30);
            D.hits = h.rows;
            await loadCosts();
            if (!anState().orders) await anLoad();
            D.loaded = true;
        } catch { D.err = "تعذّر تحميل بيانات المنتجات، تأكد من الاتصال."; }
        D.loading = false;
        if (A.view === "orders" && A.book === "pdx") renderProdAnalysis();
    }
    function pdRange() {
        const D = pdState(), today = muscatDay();
        if (D.p === "all") return { from: "0000-01-01", to: today, pf: null, pt: null, len: null };
        const len = Number(D.p) || 30, from = dayAdd(today, -(len - 1));
        return { from, to: today, pf: dayAdd(from, -len), pt: dayAdd(from, -1), len };
    }
    function pdCompute() {
        const D = pdState(), R = pdRange(), M = {}, orders = (anState().orders || []).filter((o) => !o.hidden);
        const slot = (id) => M[id] || (M[id] = { u: 0, rev: 0, o: 0, pu: 0, cost: 0, costMiss: false, views: 0, adds: 0 });
        let nOrders = 0;
        orders.forEach((o) => {
            const d = pyDay(o.ordered_at || o.created_at, "day");
            const cur = d >= R.from && d <= R.to, prev = R.pf && d >= R.pf && d <= R.pt;
            if (cur) nOrders++;
            (o.items || []).forEach((it) => {
                if (!it.id) return;
                const x = slot(it.id), q = Number(it.qty) || 0;
                if (cur) { x.u += q; x.rev += Number(it.total) || q * (Number(it.price) || 0); x.o++; const c = ivCost(it.id); if (c === null) x.costMiss = true; else x.cost += c * q; }
                else if (prev) x.pu += q;
            });
        });
        D.hits.forEach((h) => { if (h.day >= R.from && h.day <= R.to) { const x = slot(h.product_id); if (h.kind === "view") x.views += h.n; else x.adds += h.n; } });
        const hitsStart = D.hits.length ? D.hits.reduce((m, h) => (h.day < m ? h.day : m), "9999") : null;
        return { M, nOrders, R, hitsStart, orders };
    }
    const pdName = (p) => { try { return ATHR.productLabel(p, cfg()); } catch { return p.name; } };
    const pdCat = (id) => { const c = pdState().cats.find((x) => x.id === id); return c ? c.name : "بدون تصنيف"; };
    function pdLvl(p) { const v = pdState().lvl[p.id]; return v === null || v === undefined ? Number(cfg().sales.low_stock) || 0 : Number(v); }
    function pdRows(C) {
        const D = pdState();
        return D.prods.filter((p) => p.is_visible !== false).map((p) => {
            const m = C.M[p.id] || { u: 0, rev: 0, o: 0, pu: 0, cost: 0, costMiss: false, views: 0, adds: 0 };
            const cost = ivCost(p.id);
            return { p, name: pdName(p), cat: pdCat(p.category_id), u: m.u, rev: r3(m.rev), o: m.o, pu: m.pu, views: m.views, adds: m.adds, cost, profit: m.u > 0 && !m.costMiss ? r3(m.rev - m.cost) : null, margin: cost !== null && Number(p.price) > 0 ? Math.round(((Number(p.price) - cost) / Number(p.price)) * 100) : null, conv: m.views >= PD_MIN_VIEWS ? Math.round((m.o / m.views) * 1000) / 10 : null };
        });
    }
    function pdPairs(C) {
        const pairs = {}, D = pdState(), R = C.R;
        C.orders.forEach((o) => {
            const d = pyDay(o.ordered_at || o.created_at, "day"); if (d < R.from || d > R.to) return;
            const ids = Array.from(new Set((o.items || []).map((i) => i.id).filter(Boolean))).sort();
            for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const k = ids[i] + "|" + ids[j]; pairs[k] = (pairs[k] || 0) + 1; }
        });
        return Object.entries(pairs).map(([k, n]) => { const [a, b] = k.split("|"); return { a: D.prods.find((p) => p.id === a), b: D.prods.find((p) => p.id === b), n }; })
            .filter((x) => x.a && x.b && x.a.is_visible !== false && x.b.is_visible !== false).sort((x, y) => y.n - x.n);
    }
    function pdRecs(C, rows) {
        const D = pdState(), recs = [], days = C.R.len, sample = C.nOrders;
        const add = (kind, title, who, why, data) => recs.push({ kind, title, who, why, data });
        rows.forEach((r) => {
            const p = r.p, stock = p.stock, tracked = stock !== null && stock !== undefined;
            if ((r.u > 0 || D.favs[p.id] > 0 || r.views >= PD_MIN_VIEWS) && !D.media[p.id]) add("est", "يحتاج صور أفضل", r.name, "له طلب أو اهتمام وما عنده إلا صورة رئيسية واحدة (بدون زوايا إضافية).", `مبيع في الفترة: ${r.u} · مفضلة: ${D.favs[p.id] || 0} · مشاهدات: ${r.views || "غير متوفر"}`);
            if (!String(p.description || "").trim()) add("act", "يحتاج وصفاً", r.name, "ما عنده وصف في المتجر.", `طول الوصف: 0${r.u ? ` · مبيع ${r.u}` : ""}`);
            if (r.u > 0 && tracked && stock <= pdLvl(p)) add("act", "مبيعات جيدة وكميته قربت تخلص", r.name, "بيع في الفترة وكميته الحالية عند حد التنبيه أو أقل.", `مبيع ${r.u} · المتبقي ${stock} · حد التنبيه ${pdLvl(p)}`);
            if (r.u >= 2 && !tracked) add("est", "فعّل متابعة المخزون", r.name, "حقق مبيعات لكن كميته غير متابعة، فما يظهر تنبيه قرب النفاد.", `مبيع ${r.u}`);
            if (r.u > 0 && tracked && days) { const v = r.u / days, left = v > 0 ? Math.floor(stock / v) : null; if (left !== null && left <= 14) add("est", "قد ينفد قريباً (تقدير)", r.name, "تقدير بسيط من متوسط مبيعات الفترة، وليس توقعاً مؤكداً.", `مبيع ${r.u} خلال ${days} يوم · المتبقي ${stock} ≈ ${left} يوم إذا استمر نفس المعدل`); }
            if (r.views >= PD_MIN_VIEWS && r.o === 0) add("est", "زيارات كثيرة ومبيعات صفر", r.name, "عدد المشاهدات يكفي للحكم (30 فأكثر) وما حصل أي طلب.", `مشاهدات ${r.views} · إضافات للسلة ${r.adds} · طلبات 0`);
            else if (r.conv !== null && r.conv < 2) add("est", "زيارات لكن معدل شراء منخفض", r.name, "نسبة الطلبات للمشاهدات أقل من 2% (عتبة إرشادية).", `مشاهدات ${r.views} · طلبات ${r.o} · تحويل ${r.conv}%`);
            if (r.u === 0 && p.is_available !== false && days && new Date(p.created_at).getTime() < Date.now() - days * 864e5) add("act", "بدون مبيعات خلال الفترة", r.name, "موجود في المتجر قبل بداية الفترة وما اتباع منه شي.", `الفترة: ${days} يوم · مفضلة: ${D.favs[p.id] || 0}`);
            if (r.cost === null && (r.u > 0 || r.views >= PD_MIN_VIEWS)) add("act", "سجّل تكلفته", r.name, "له مبيعات أو اهتمام لكن بدون تكلفة، فما ينحسب هامشه.", `مبيع ${r.u}`);
            if (r.margin !== null && r.margin < D.mt) add("est", "راجع تكلفته وهامشه", r.name, `هامشه أقل من ${D.mt}% (العتبة تعدلها من الحقل بالأعلى).`, `السعر ${money(p.price)} · التكلفة ${money(r.cost)} · الهامش ${r.margin}%`);
        });
        pdPairs(C).filter((x) => x.n >= 2).slice(0, 5).forEach((x) => add("est", "مناسبان لباقة مشتركة", `${pdName(x.a)} + ${pdName(x.b)}`, "اشتراهما عملاء معاً في طلب واحد أكثر من مرة.", `عدد الطلبات المشتركة: ${x.n}`));
        const cats = pdCats(C, rows);
        cats.filter((c) => c.n <= 3 && c.u > 0 && sample >= PD_MIN_ORDERS).slice(0, 3).forEach((c) => add("est", "فئة لديها فرصة للنمو", c.name, "مبيعات الفئة بدأت وعدد منتجاتها قليل.", `منتجات ${c.n} · وحدات مباعة ${c.u} · إيراد ${money(c.rev)}`));
        return recs;
    }
    function pdCats(C, rows) {
        const m = {};
        rows.forEach((r) => { const x = m[r.cat] || (m[r.cat] = { name: r.cat, n: 0, u: 0, rev: 0, pu: 0 }); x.n++; x.u += r.u; x.rev += r.rev; x.pu += r.pu; });
        return Object.values(m).sort((a, b) => b.rev - a.rev);
    }
    function pdColors(rows) {
        const m = {};
        rows.forEach((r) => { const c = (cfg().colors || []).find((x) => x.id === r.p.color_id); const k = c ? c.name : "بدون لون"; m[k] = (m[k] || 0) + r.u; });
        return Object.entries(m).sort((a, b) => b[1] - a[1]);
    }
    function pdExport() {
        const C = pdCompute(), rows = pdRows(C), recs = pdRecs(C, rows), stamp = muscatDay();
        const rank = [["المنتج", "التصنيف", "وحدات مباعة", "إيراد", "عدد الطلبات", "وحدات الفترة السابقة", "مشاهدات", "إضافات للسلة", "تحويل %", "تكلفة", "هامش %", "ربح فعلي"]].concat(rows.sort((a, b) => b.u - a.u).map((r) => [r.name, r.cat, r.u, r.rev, r.o, C.R.pf ? r.pu : "غير متوفر", r.views || "غير متوفر", r.adds || "غير متوفر", r.conv === null ? "غير متوفر" : r.conv, r.cost === null ? "غير متوفر" : r.cost, r.margin === null ? "غير متوفر" : r.margin, r.profit === null ? "غير متوفر" : r.profit]));
        const rec = [["التوصية", "المنتج/الفئة", "النوع", "سبب ظهورها", "البيانات"]].concat(recs.map((x) => [x.title, x.who, x.kind === "act" ? "حقيقة من البيانات" : "تقدير", x.why, x.data]));
        const cat = [["الفئة", "عدد المنتجات", "وحدات", "إيراد"]].concat(pdCats(C, rows).map((c) => [c.name, c.n, c.u, r3(c.rev)]));
        const pr = [["المنتج الأول", "المنتج الثاني", "عدد الطلبات المشتركة"]].concat(pdPairs(C).map((x) => [pdName(x.a), pdName(x.b), x.n]));
        XL.download(XL.workbook([{ name: "ترتيب المنتجات", rows: rank, widths: [34, 18, 12, 12, 12, 16, 12, 14, 10, 10, 10, 12] }, { name: "التوصيات", rows: rec, widths: [30, 34, 16, 50, 50] }, { name: "الفئات", rows: cat, widths: [24, 12, 10, 12] }, { name: "أزواج الشراء", rows: pr, widths: [34, 34, 14] }]), `roa-product-analysis-${stamp}.xlsx`);
        logAdmin("تصدير تحليل المنتجات", "Excel", stamp); toast("نُزّل ملف Excel");
    }
    function renderProdAnalysis() {
        const body = $("#ordersBody");
        if (!body || A.book !== "pdx") return;
        const D = pdState();
        if (!D.loaded || !anState().orders) {
            body.innerHTML = D.err ? `<div class="adm-empty">${esc(D.err)} <button class="ab-mini" type="button" data-a="pd-reload">إعادة المحاولة</button></div>` : `<div class="adm-empty">جاري تحميل تحليل المنتجات...</div>`;
            if (!D.loading && !D.err) pdLoad();
            return;
        }
        const C = pdCompute(), rows = pdRows(C), kpi = (l, v) => `<div class="dash-k"><small>${l}</small><b>${v}</b></div>`;
        const nav = `<div class="chips">${[["rank", "الترتيب"], ["rec", "التوصيات"], ["cat", "الفئات والألوان"], ["pair", "أزواج الشراء"]].map(([k, l]) => `<button class="chip${D.sec === k ? " on" : ""}" type="button" data-a="pd-sec" data-pd-k="${k}">${l}</button>`).join("")}</div>`;
        const per = `<select class="ai" data-a="pd-period">${[["7", "7 أيام"], ["30", "30 يوم"], ["90", "90 يوم"], ["365", "سنة"], ["all", "الكل"]].map(([k, l]) => `<option value="${k}"${D.p === k ? " selected" : ""}>${l}</option>`).join("")}</select>`;
        const small = C.nOrders < PD_MIN_ORDERS ? `<p class="adm-note hot">عينة صغيرة: ${C.nOrders} طلب فقط في هذي الفترة (نحتاج ${PD_MIN_ORDERS} فأكثر لاستنتاجات أوثق). اعتبر كل الترتيبات والتوصيات إرشادية.</p>` : "";
        const hitNote = `<p class="adm-note">مشاهدات المنتجات: ${C.hitsStart ? `تُسجَّل من ${esc(C.hitsStart)}` : "بدأ تسجيلها الآن، ولا توجد بيانات بعد"}. قبل هذا التاريخ تظهر «غير متوفر». لا تحسب زياراتك أنت.</p>`;
        let inner = "";
        if (D.sec === "rank") {
            const sorts = [["units", "الأكثر مبيعاً"], ["rev", "الإيراد"], ["profit", "الربح (عند توفر التكلفة)"], ["low", "الأقل مبيعاً"]];
            const sorted = rows.slice().sort((a, b) => D.sort === "rev" ? b.rev - a.rev : D.sort === "profit" ? (b.profit === null) - (a.profit === null) || (b.profit || 0) - (a.profit || 0) : D.sort === "low" ? a.u - b.u : b.u - a.u).filter((r) => !D.q || r.name.toLowerCase().includes(D.q.toLowerCase()));
            const tot = rows.reduce((s, r) => ({ u: s.u + r.u, rev: s.rev + r.rev }), { u: 0, rev: 0 });
            inner = `<div class="dl-filters">${per}<select class="ai" data-a="pd-sort">${sorts.map(([k, l]) => `<option value="${k}"${D.sort === k ? " selected" : ""}>${l}</option>`).join("")}</select><input class="ai" data-a="pd-q" type="search" placeholder="بحث" value="${esc(D.q)}"></div>
                <div class="dash-kpis">${kpi("وحدات مباعة", tot.u)}${kpi("إيراد (وليس ربحاً)", money(r3(tot.rev)))}${kpi("طلبات", C.nOrders)}</div>
                <div class="iv-list">${sorted.slice(0, 150).map((r) => `<div class="iv-row"><div class="iv-main"><b>${esc(r.name)}</b><small>${esc(r.cat)}</small></div>
                    <div class="iv-sub"><span>مباع: <b>${r.u}</b>${C.R.pf ? ` (قبلها ${r.pu})` : ""}</span><span>إيراد: ${money(r.rev)}</span><span>ربح: ${r.profit === null ? NA : money(r.profit)}</span><span>هامش: ${r.margin === null ? NA : r.margin + "%"}</span></div>
                    <div class="iv-sub"><span>مشاهدات: ${r.views || NA}</span><span>إضافة للسلة: ${r.adds || NA}</span><span>تحويل: ${r.conv === null ? NA : r.conv + "%"}</span></div></div>`).join("")}</div>${hitNote}${small}`;
        } else if (D.sec === "rec") {
            const recs = pdRecs(C, rows);
            inner = `<div class="dl-filters">${per}<label class="af"><span>عتبة الهامش المنخفض %</span><input class="ai" data-a="pd-mt" type="number" min="0" max="100" value="${D.mt}"></label></div>${small}
                <p class="adm-note">«حقيقة» = مبنية مباشرة على بيانات سُجّلت. «تقدير» = استنتاج من البيانات يحتاج حكمك. ما فيه توصية تُطبَّق تلقائياً، وأنت تقرر الأسعار والمخزون والمنتجات.</p>
                <div class="iv-list">${recs.slice(0, 200).map((x) => `<div class="iv-row"><div class="iv-main"><b>${esc(x.title)}</b><span class="iv-badge ${x.kind === "act" ? "s-ok" : "s-low"}">${x.kind === "act" ? "حقيقة" : "تقدير"}</span></div><div>${esc(x.who)}</div><small>السبب: ${esc(x.why)}</small><small>البيانات: ${esc(x.data)}</small></div>`).join("") || `<div class="adm-empty">لا توجد توصيات من البيانات الحالية.</div>`}</div>
                <div class="iv-actions"><button class="ab ab-ghost" type="button" data-a="pd-xlsx">⬇ Excel</button></div>${hitNote}`;
        } else if (D.sec === "cat") {
            const cats = pdCats(C, rows), colors = pdColors(rows);
            inner = `<div class="dl-filters">${per}</div>${small}<h3>الفئات</h3><ul class="iv-rank">${cats.map((c) => `<li><b>${esc(c.name)}</b><span>${c.u} وحدة · ${money(r3(c.rev))}</span><small>${c.n} منتج${C.R.pf ? ` · الفترة السابقة: ${c.pu} وحدة` : ""}</small></li>`).join("")}</ul>
                <h3>الطلب على الألوان (وحدات)</h3><ul class="iv-rank">${colors.map(([n, u]) => `<li><b>${esc(n)}</b><span>${u}</span></li>`).join("")}</ul>
                <p class="adm-note">الأحجام والخيارات الأخرى: ${NA} (المتجر يسجّل اللون فقط). اقتراح منتجات جديدة يحتاج عينة أكبر، فما أقترح منتجاً من ${C.nOrders} طلب فقط.</p>`;
        } else {
            const pairs = pdPairs(C);
            inner = `<div class="dl-filters">${per}</div>${small}<p class="adm-note">منتجان في نفس الطلب (من سجل الطلبات الحقيقي، للمنتجات الظاهرة فقط). الاقتراح داخل صفحة المنتج والسلة ما فعّلته لأن العينة صغيرة، لكن عندك أصلاً اقتراح «أكمل الطقم».</p>
                <ul class="iv-rank">${pairs.slice(0, 40).map((x) => `<li><b>${esc(pdName(x.a))} + ${esc(pdName(x.b))}</b><span>${x.n} طلب</span></li>`).join("") || `<li><span>لا توجد طلبات فيها أكثر من منتج في هذي الفترة (${NA})</span></li>`}</ul>`;
        }
        const keepQ = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.a === "pd-q";
        body.innerHTML = `<div class="iv dl">${nav}${inner}</div>`;
        if (keepQ) { const el = body.querySelector('[data-a="pd-q"]'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }
    }
    async function pdClick(d) {
        const D = pdState();
        switch (d.a) {
            case "pd-reload": D.err = ""; D.loaded = false; renderProdAnalysis(); return true;
            case "pd-sec": D.sec = d.pdK; renderProdAnalysis(); return true;
            case "pd-xlsx": pdExport(); return true;
        }
        return false;
    }
    document.addEventListener("input", (e) => { const t = e.target; if (t && t.dataset && t.dataset.a === "pd-q") { pdState().q = t.value; renderProdAnalysis(); } if (t && t.dataset && t.dataset.a === "pd-mt") { const v = Number(t.value); if (v >= 0 && v <= 100) { pdState().mt = v; } } });
    document.addEventListener("change", (e) => {
        const t = e.target, a = t && t.dataset && t.dataset.a;
        if (!/^pd-(period|sort|mt)$/.test(a || "")) return;
        const D = pdState(); if (a === "pd-period") D.p = t.value; else if (a === "pd-sort") D.sort = t.value; else { const v = Number(t.value); if (v >= 0 && v <= 100) D.mt = v; }
        renderProdAnalysis();
    });

    // =====================================================
    //  📦 المخزون والمشتريات
    //  الكمية الفارغة = المنتج بدون متابعة مخزون (ما نخترع كميات). كل تغيير في الكمية يُسجَّل في سجل الحركات من قاعدة البيانات.
    //  حد التنبيه العام هو نفس «التنبيه عندما تصير الكمية» في إعدادات المبيعات، ولكل منتج حد خاص اختياري.
    // =====================================================
    const IV_KINDS = { sale: "بيع", cancel: "إلغاء طلب", return: "إرجاع", purchase: "استلام مشتريات", adjust: "تعديل يدوي", opening: "رصيد افتتاحي" };
    const IV_ERR = {
        reason_required: "اكتب سبباً واضحاً (3 أحرف على الأقل).", bad_qty: "الكمية غير صحيحة.", forbidden: "هذه العملية للإدارة فقط.",
        order_not_found: "رقم الطلب غير موجود.", no_sale_recorded: "ما فيه خصم مخزون مسجّل لهذا الطلب (طلب قبل تفعيل التتبع أو منتجاته بدون متابعة)، فما نرجع شي.",
        nothing_to_restore: "ما فيه كمية تنرجع: إما رُجعت من قبل أو المنتجات بدون متابعة.", already_applied: "هذا الطلب سبق وتطبّق عليه خصم/إرجاع مخزون.",
        nothing_tracked: "منتجات هذا الطلب بدون متابعة كمية، ما فيه شي ينخصم.", not_receivable: "هذي الدفعة مو بانتظار الاستلام.", empty: "الدفعة بدون منتجات."
    };
    const ivErrText = (e) => {
        const m = String((e && e.message) || "");
        if (m.startsWith("untracked|")) return `فعّل متابعة الكمية أولاً (سجّل رصيداً افتتاحياً) للمنتجات: ${m.split("|")[1]}`;
        if (m.startsWith("insufficient|")) { const [, n, q] = m.split("|"); return `الكمية الحالية لـ «${n}» (${q}) أقل من المطلوب.`; }
        const key = Object.keys(IV_ERR).find((k) => m.includes(k));
        return IV_ERR[key] || "تعذّرت العملية، تحقق من البيانات وحاول مرة ثانية.";
    };
    function ivState() {
        if (!A.iv) A.iv = { sec: "over", prods: null, lvl: {}, sup: [], pur: [], items: [], moves: null, loading: false, err: "", f: "all", q: "", p: "30", mq: "", draft: null };
        return A.iv;
    }
    async function ivLoad(force) {
        const D = ivState();
        if (D.loading) return;
        D.loading = true; D.err = "";
        try {
            const [pr, cf, su, pu, pi] = await Promise.all([
                sb.from("products").select("id,name,color_id,stock,is_available,is_visible,category_id").order("sort_order", { ascending: true }).limit(1000),
                sb.from("inventory_cfg").select("product_id,reorder_level"),
                sb.from("suppliers").select("*").order("created_at", { ascending: false }),
                sb.from("purchases").select("*").order("created_at", { ascending: false }).limit(300),
                sb.from("purchase_items").select("*").limit(5000)
            ]);
            [pr, cf, su, pu, pi].forEach((x) => { if (x.error) throw x.error; });
            D.prods = pr.data || []; D.lvl = {}; (cf.data || []).forEach((r) => { D.lvl[r.product_id] = r.reorder_level; });
            D.sup = su.data || []; D.pur = pu.data || []; D.items = pi.data || [];
            await loadCosts();
            if (!anState().orders) anLoad().then(() => { if (A.view === "orders" && A.book === "inventory") renderInventory(); }).catch(() => {});
            if (force) D.moves = null;
        } catch { D.err = "تعذّر تحميل بيانات المخزون، تأكد من الاتصال."; }
        D.loading = false;
        if (A.view === "orders" && A.book === "inventory") renderInventory();
    }
    async function ivLoadMoves() {
        const D = ivState();
        const days = Number(D.p) || 30;
        const from = new Date(Date.now() - days * 864e5).toISOString();
        const { data, error } = await sb.from("stock_movements").select("*").gte("at", from).order("at", { ascending: false }).limit(2000);
        D.moves = error ? [] : data || [];
        if (error) toast("تعذّر تحميل سجل الحركات");
        if (A.view === "orders" && A.book === "inventory") renderInventory();
    }
    const ivName = (p) => { try { return ATHR.productLabel(p, cfg()); } catch { return p.name; } };
    const ivProd = (id) => (ivState().prods || []).find((x) => x.id === id);
    const ivLvl = (p) => { const v = ivState().lvl[p.id]; return v === null || v === undefined ? Number(cfg().sales.low_stock) || 0 : Number(v); };
    const ivCost = (id) => { const c = (anState().costs || {})[id]; return Number.isFinite(c) ? c : null; };
    function ivStatus(p) {
        if (p.stock === null || p.stock === undefined) return p.is_available === false ? ["off", "غير متاح يدوياً"] : ["none", "بدون متابعة"];
        if (p.stock <= 0) return ["out", "نفد"];
        if (p.stock <= ivLvl(p)) return ["low", "قربت تخلص"];
        return ["ok", "متوفر"];
    }
    function ivRows() {
        const D = ivState();
        return (D.prods || []).filter((p) => p.is_visible !== false).map((p) => ({ p, st: ivStatus(p)[0], lvl: ivLvl(p), cost: ivCost(p.id) }));
    }
    function ivValue(rows) {
        let v = 0, missing = 0;
        rows.forEach((r) => { if (r.p.stock > 0) { if (r.cost === null) missing++; else v += r.p.stock * r.cost; } });
        return { v: r3(v), missing };
    }
    function ivSold(range) {
        const orders = (anState().orders || []).filter((o) => !o.hidden && new Date(o.ordered_at || o.created_at).getTime() >= range);
        const m = {};
        orders.forEach((o) => (o.items || []).forEach((it) => { const x = m[it.id] || (m[it.id] = { q: 0, o: 0 }); x.q += Number(it.qty) || 0; x.o += 1; }));
        return m;
    }
    function ivDatasets() {
        const D = ivState(), rows = ivRows();
        const qty = [["المنتج", "الكمية", "الحالة", "حد إعادة الطلب", "تكلفة الوحدة", "قيمة المخزون (بالتكلفة)"]].concat(rows.map((r) => [ivName(r.p), r.p.stock === null ? "بدون متابعة" : r.p.stock, ivStatus(r.p)[1], r.lvl, r.cost === null ? "غير متوفر" : r.cost, r.p.stock > 0 && r.cost !== null ? r3(r.p.stock * r.cost) : r.p.stock > 0 ? "غير متوفر" : 0]));
        const re = [["المنتج", "الكمية", "حد إعادة الطلب", "النقص عن الحد"]].concat(rows.filter((r) => r.st === "low" || r.st === "out").map((r) => [ivName(r.p), r.p.stock, r.lvl, Math.max(0, r.lvl - r.p.stock)]));
        const out = [["المنتج", "الكمية"]].concat(rows.filter((r) => r.st === "out").map((r) => [ivName(r.p), 0]));
        const moves = [["التاريخ", "المنتج", "التغيير", "الكمية بعد", "النوع", "السبب", "رقم الطلب", "المستخدم"]].concat((D.moves || []).map((m) => { const p = ivProd(m.product_id); return [muscatTime(m.at), p ? ivName(p) : m.product_id, m.delta, m.stock_after === null ? "" : m.stock_after, IV_KINDS[m.kind] || m.kind, m.reason || "", m.order_no || "", m.actor || ""]; }));
        const val = ivValue(rows);
        const summary = [["البند", "القيمة"], ["قيمة المخزون بتكلفة الشراء المسجّلة", val.v], ["منتجات بكمية موجودة بدون تكلفة مسجّلة (غير محسوبة)", val.missing], ["قربت تخلص", rows.filter((r) => r.st === "low").length], ["نفدت", rows.filter((r) => r.st === "out").length], ["بدون متابعة كمية", rows.filter((r) => r.st === "none").length]];
        return { summary, qty, re, out, moves };
    }
    function ivExport(kind) {
        const d = ivDatasets();
        const stamp = muscatDay();
        if (kind === "xlsx") {
            XL.download(XL.workbook([{ name: "الملخص", rows: d.summary, widths: [46, 16] }, { name: "الكميات", rows: d.qty, widths: [34, 14, 14, 14, 14, 20] }, { name: "إعادة الطلب", rows: d.re, widths: [34, 10, 14, 14] }, { name: "النافدة", rows: d.out, widths: [34, 10] }, { name: "حركة المخزون", rows: d.moves, widths: [20, 30, 10, 12, 16, 30, 12, 24] }]), `roa-inventory-${stamp}.xlsx`);
            logAdmin("تصدير تقرير مخزون", "Excel", stamp); toast("نُزّل ملف Excel"); return;
        }
        const pick = { qty: d.qty, re: d.re, out: d.out, moves: d.moves }[kind] || d.qty;
        anDownloadBlob(new Blob([csvText(pick)], { type: "text/csv;charset=utf-8" }), `roa-inventory-${kind}-${stamp}.csv`);
        logAdmin("تصدير تقرير مخزون", `CSV ${kind}`, stamp); toast("نُزّل ملف CSV");
    }
    function ivProductRow(r) {
        const [cls, label] = ivStatus(r.p);
        return `<div class="iv-row s-${cls}"><div class="iv-main"><b>${esc(ivName(r.p))}</b><span class="iv-badge s-${cls}">${label}</span></div>
            <div class="iv-sub"><span>الكمية: <b>${r.p.stock === null ? "—" : r.p.stock}</b></span><span>حد التنبيه: ${r.lvl}</span><span>التكلفة: ${r.cost === null ? NA : money(r.cost)}</span></div>
            <button class="ab-mini" type="button" data-a="iv-adj" data-iv-id="${esc(r.p.id)}">تعديل الكمية</button></div>`;
    }
    function renderInventory() {
        const body = $("#ordersBody");
        if (!body || A.book !== "inventory") return;
        const D = ivState();
        if (!D.prods) {
            body.innerHTML = D.err ? `<div class="adm-empty">${esc(D.err)} <button class="ab-mini" type="button" data-a="iv-reload">إعادة المحاولة</button></div>` : `<div class="adm-empty">جاري تحميل المخزون...</div>`;
            if (!D.loading && !D.err) ivLoad();
            return;
        }
        const rows = ivRows();
        const secs = [["over", "نظرة عامة"], ["qty", "الكميات"], ["reorder", "إعادة الطلب"], ["moves", "الحركة"], ["flow", "الأكثر/الأقل حركة"], ["cost", "التكاليف والهامش"], ["buy", "الموردون والمشتريات"]];
        const nav = `<div class="chips">${secs.map(([k, l]) => `<button class="chip${D.sec === k ? " on" : ""}" type="button" data-a="iv-sec" data-iv-k="${k}">${l}</button>`).join("")}</div>`;
        const kpi = (l, v, c = "") => `<div class="dash-k ${c}"><small>${l}</small><b>${v}</b></div>`;
        let inner = "";
        if (D.sec === "over") {
            const val = ivValue(rows);
            const none = rows.filter((r) => r.st === "none").length;
            inner = `<div class="dash-kpis">${kpi("بكمية مسجّلة", rows.filter((r) => r.p.stock !== null).length)}${kpi("قربت تخلص", rows.filter((r) => r.st === "low").length, "warn")}${kpi("نفدت", rows.filter((r) => r.st === "out").length, "warn")}${kpi("قيمة المخزون (بالتكلفة)", val.v ? money(val.v) : NA)}</div>
                ${none ? `<p class="adm-note">${none} منتج بدون متابعة كمية: لا يُحسب لها مخزون ولا تنبيه. سجّل لها رصيداً افتتاحياً من «الكميات» حين تعرف الكمية الفعلية. ما نضيف أي كمية من عندنا.</p>` : ""}
                ${val.missing ? `<p class="adm-note">${val.missing} منتج له كمية ولا توجد تكلفة شراء مسجّلة، فهو غير محسوب في قيمة المخزون. سجّل التكلفة من لوحة الأرباح/المشتريات.</p>` : ""}
                <p class="adm-note">الخصم عند الطلب تلقائي من المتجر، ويمنع الطلب بأكثر من المتوفر. الإلغاء والإرجاع يُسجَّلان يدوياً من هنا حتى لا تتغير حالات الطلبات ولا أرقام المبيعات.</p>
                <div class="iv-actions"><button class="ab ab-soft" type="button" data-a="iv-order" data-iv-k="cancel">↩️ إلغاء طلب وإرجاع كمياته</button><button class="ab ab-soft" type="button" data-a="iv-order" data-iv-k="return">📦 إرجاع منتجات طلب</button><button class="ab ab-soft" type="button" data-a="iv-order" data-iv-k="deduct">➖ خصم كميات طلب يدوي</button></div>
                <div class="iv-actions"><button class="ab ab-primary" type="button" data-a="iv-xlsx">⬇️ تقارير المخزون (Excel)</button></div>`;
        } else if (D.sec === "qty") {
            const q = D.q.trim().toLowerCase();
            const list = rows.filter((r) => (D.f === "all" || r.st === D.f) && (!q || ivName(r.p).toLowerCase().includes(q)));
            const chip = (k, l) => `<button class="chip${D.f === k ? " on" : ""}" type="button" data-a="iv-filter" data-iv-k="${k}">${l}</button>`;
            inner = `<input class="ai" id="ivQ" type="search" placeholder="بحث باسم المنتج" value="${esc(D.q)}"><div class="chips">${chip("all", "الكل")}${chip("ok", "متوفر")}${chip("low", "قربت تخلص")}${chip("out", "نفد")}${chip("none", "بدون متابعة")}</div>
                <div class="iv-list">${list.slice(0, 200).map(ivProductRow).join("") || `<div class="adm-empty">لا توجد منتجات.</div>`}</div>
                <div class="iv-actions"><button class="ab ab-ghost" type="button" data-a="iv-csv" data-iv-k="qty">CSV الكميات</button></div>`;
        } else if (D.sec === "reorder") {
            const low = rows.filter((r) => r.st === "low").sort((a, b) => a.p.stock - b.p.stock), out = rows.filter((r) => r.st === "out");
            inner = `<h3 class="bk-title">🔴 نفدت (${out.length})</h3><div class="iv-list">${out.map(ivProductRow).join("") || `<div class="adm-empty">لا شي نافد.</div>`}</div>
                <h3 class="bk-title">🟠 تحتاج إعادة طلب (${low.length})</h3><div class="iv-list">${low.map((r) => ivProductRow(r)).join("") || `<div class="adm-empty">لا شي قارب على النفاد.</div>`}</div>
                <div class="iv-actions"><button class="ab ab-ghost" type="button" data-a="iv-csv" data-iv-k="re">CSV إعادة الطلب</button><button class="ab ab-ghost" type="button" data-a="iv-csv" data-iv-k="out">CSV النافدة</button></div>`;
        } else if (D.sec === "moves") {
            if (!D.moves) { ivLoadMoves(); inner = `<div class="adm-empty">جاري تحميل الحركات...</div>`; }
            else {
                const q = D.mq.trim().toLowerCase();
                const list = D.moves.filter((m) => { const p = ivProd(m.product_id); return !q || (p && ivName(p).toLowerCase().includes(q)) || String(m.order_no || "").toLowerCase().includes(q); });
                inner = `<div class="chips">${[["7", "7 أيام"], ["30", "30 يوم"], ["90", "90 يوم"], ["365", "سنة"]].map(([k, l]) => `<button class="chip${D.p === k ? " on" : ""}" type="button" data-a="iv-period" data-iv-k="${k}">${l}</button>`).join("")}</div>
                    <input class="ai" id="ivMQ" type="search" placeholder="منتج أو رقم طلب" value="${esc(D.mq)}">
                    <p class="adm-muted">${list.length} حركة${D.moves.length >= 2000 ? " (أحدث 2000)" : ""}. الإضافة بـ + والخصم بـ −.</p>
                    <ul class="iv-moves">${list.slice(0, 300).map((m) => { const p = ivProd(m.product_id); return `<li><b class="${m.delta > 0 ? "pos" : "neg"}">${m.delta > 0 ? "+" : ""}${m.delta}</b><span class="iv-m-main">${esc(p ? ivName(p) : "منتج محذوف")}<small>${esc(IV_KINDS[m.kind] || m.kind)}${m.reason ? ` · ${esc(m.reason)}` : ""}${m.order_no ? ` · ${esc(m.order_no)}` : ""}</small><small>${esc(muscatTime(m.at))} · ${esc(m.actor || "")} · بعدها: ${m.stock_after === null ? "—" : m.stock_after}</small></span></li>`; }).join("") || `<li>لا توجد حركات في الفترة.</li>`}</ul>
                    <div class="iv-actions"><button class="ab ab-ghost" type="button" data-a="iv-csv" data-iv-k="moves">CSV الحركة</button></div>`;
            }
        } else if (D.sec === "flow") {
            if (!anState().orders) inner = `<div class="adm-empty">جاري تحميل الطلبات...</div>`;
            else {
                const days = Number(D.p) || 30, sold = ivSold(Date.now() - days * 864e5);
                const all = rows.map((r) => ({ r, q: (sold[r.p.id] || {}).q || 0, o: (sold[r.p.id] || {}).o || 0 }));
                const top = all.filter((x) => x.q > 0).sort((a, b) => b.q - a.q).slice(0, 10), slow = all.slice().sort((a, b) => a.q - b.q || ivName(a.r.p).localeCompare(ivName(b.r.p))).slice(0, 10);
                const li = (x) => `<li><span>${esc(ivName(x.r.p))}</span><b>${x.q} قطعة</b><small>${x.o} طلب · مخزون: ${x.r.p.stock === null ? "—" : x.r.p.stock}</small></li>`;
                inner = `<div class="chips">${[["7", "7 أيام"], ["30", "30 يوم"], ["90", "90 يوم"], ["365", "سنة"]].map(([k, l]) => `<button class="chip${D.p === k ? " on" : ""}" type="button" data-a="iv-period" data-iv-k="${k}">${l}</button>`).join("")}</div>
                    <p class="adm-muted">من الطلبات الفعلية في المتجر (بدون المخفية).${anState().truncated ? " ⚠️ عدد الطلبات كبير والتحميل جزئي." : ""}</p>
                    <h3 class="bk-title">🔥 الأكثر حركة</h3><ul class="iv-rank">${top.map(li).join("") || "<li>لا توجد مبيعات في الفترة.</li>"}</ul>
                    <h3 class="bk-title">🐢 الأقل حركة (بما فيها اللي ما انباعت)</h3><ul class="iv-rank">${slow.map(li).join("")}</ul>`;
            }
        } else if (D.sec === "cost") {
            inner = ivCostHtml(rows);
        } else {
            inner = ivBuyHtml();
        }
        body.innerHTML = `<div class="iv">${nav}${inner}</div>`;
    }
    const purTotal = (id) => { const it = ivState().items.filter((x) => x.purchase_id === id); const known = it.every((x) => x.unit_cost !== null && x.unit_cost !== undefined); return { qty: it.reduce((s, x) => s + x.qty, 0), val: known && it.length ? r3(it.reduce((s, x) => s + x.qty * Number(x.unit_cost), 0)) : null }; };
    // تكلفة شراء المنتجات: إدخال يدوي، الأكثر مبيعاً أولاً. لا نفترض أي تكلفة، ولا تظهر للعملاء (جدول للإدارة فقط).
    function ivCostHtml(rows) {
        if (!anState().orders) return `<div class="adm-empty">جاري تحميل الطلبات...</div>`;
        const sold = ivSold(0);
        const list = rows.map((r) => ({ r, q: (sold[r.p.id] || {}).q || 0 })).sort((a, b) => b.q - a.q || ivName(a.r.p).localeCompare(ivName(b.r.p)));
        const done = list.filter((x) => x.r.cost !== null).length;
        const only = ivState().costOnly !== false;
        const shown = list.filter((x) => !only || x.r.cost === null);
        return `<p class="adm-note">اكتب تكلفة شراء الوحدة الواحدة لكل منتج من فاتورة المورد. المنتجات الأكثر مبيعاً في الأعلى. المنتج بلا تكلفة يظهر له «غير متوفر» ولا نفترض له أي رقم، والتكلفة لا تظهر للعملاء ولا تغيّر سعر البيع.</p>
            <p class="adm-muted">سُجّلت تكلفة ${done} من ${list.length} منتج.</p>
            <div class="chips"><button class="chip${only ? " on" : ""}" type="button" data-a="iv-cost-f" data-iv-k="1">بدون تكلفة فقط</button><button class="chip${only ? "" : " on"}" type="button" data-a="iv-cost-f" data-iv-k="0">الكل</button></div>
            <div class="iv-list">${shown.slice(0, 120).map((x) => {
                const price = Number(x.r.p.price) || 0, c = x.r.cost;
                const margin = c !== null && price > 0 ? `هامش الوحدة ${money(r3(price - c))} (${Math.round(((price - c) / price) * 1000) / 10}%)` : "الهامش: غير متوفر";
                return `<div class="iv-row"><div class="iv-main"><b>${esc(ivName(x.r.p))}</b><span class="iv-badge">${x.q ? `بيع ${x.q} قطعة` : "لم يُبَع"}</span></div>
                    <div class="iv-sub"><span>سعر البيع: ${money(price)}</span><span>${margin}</span></div>
                    <div class="ai-row" style="display:flex;gap:8px;align-items:center"><input class="ai" id="ivc-${esc(x.r.p.id)}" type="number" inputmode="decimal" min="0" step="0.001" placeholder="تكلفة الوحدة" value="${c === null ? "" : c}"><button class="ab-mini" type="button" data-a="iv-cost-save" data-iv-id="${esc(x.r.p.id)}">حفظ</button></div></div>`;
            }).join("") || `<div class="adm-empty">كل المنتجات الظاهرة لها تكلفة مسجّلة.</div>`}</div>`;
    }
    function ivBuyHtml() {
        const D = ivState();
        const PS = { ordered: "بانتظار الاستلام", received: "تم الاستلام", cancelled: "ملغية" };
        return `<div class="iv-actions"><button class="ab ab-primary" type="button" data-a="iv-pur-new">➕ عملية شراء</button><button class="ab ab-soft" type="button" data-a="iv-sup-new">➕ مورّد</button></div>
            <h3 class="bk-title">🧾 المشتريات (${D.pur.length})</h3>
            <div class="iv-list">${D.pur.map((u) => { const s = D.sup.find((x) => x.id === u.supplier_id); const t = purTotal(u.id); return `<div class="iv-row"><div class="iv-main"><b>${esc(s ? s.name : "بدون مورّد")}${u.ref ? ` · ${esc(u.ref)}` : ""}</b><span class="iv-badge s-${u.status === "received" ? "ok" : u.status === "cancelled" ? "out" : "low"}">${PS[u.status]}</span></div>
                <div class="iv-sub"><span>${esc(u.bought_at)}</span><span>${t.qty} قطعة</span><span>${t.val === null ? "التكلفة غير مكتملة" : money(t.val)}</span></div>
                <span class="iv-btns"><button class="ab-mini" type="button" data-a="iv-pur-open" data-iv-id="${esc(u.id)}">تفاصيل</button>${u.status === "ordered" ? `<button class="ab-mini" type="button" data-a="iv-pur-recv" data-iv-id="${esc(u.id)}">✅ تأكيد الاستلام</button><button class="ab-mini" type="button" data-a="iv-pur-cancel" data-iv-id="${esc(u.id)}">إلغاء</button>` : ""}</span></div>`; }).join("") || `<div class="adm-empty">ما سجّلت عمليات شراء. القسم اختياري.</div>`}</div>
            <h3 class="bk-title">🏭 الموردون (${D.sup.length})</h3>
            <div class="iv-list">${D.sup.map((s) => `<div class="iv-row"><div class="iv-main"><b>${esc(s.name)}</b>${s.active ? "" : `<span class="iv-badge s-out">موقوف</span>`}</div><div class="iv-sub"><span dir="ltr">${esc(s.phone || "")}</span><span>${esc(s.email || "")}</span></div>${s.notes ? `<small>${esc(s.notes)}</small>` : ""}<button class="ab-mini" type="button" data-a="iv-sup-edit" data-iv-id="${esc(s.id)}">تعديل</button></div>`).join("") || `<div class="adm-empty">لا يوجد موردون مسجّلون.</div>`}</div>`;
    }
    function openIvAdj(id) {
        const p = ivProd(id); if (!p) return;
        const lv = ivState().lvl[id];
        const c = ivCost(id);
        openOrderSheet(`${offerSheetHead("📦 " + esc(ivName(p)))}<div class="af-stack">
            <p class="adm-note">الكمية الحالية: <b>${p.stock === null ? "بدون متابعة" : p.stock}</b>. كل تعديل يُسجَّل بتاريخه واسمك وسببه.</p>
            <label class="af"><span>${p.stock === null ? "الرصيد الافتتاحي (الكمية الفعلية الموجودة الآن)" : "الكمية الجديدة بعد التعديل"}</span><input class="ai" id="ivNew" type="number" min="0" step="1" inputmode="numeric" value="${p.stock === null ? "" : p.stock}"></label>
            <label class="af"><span>السبب (مطلوب)</span><input class="ai" id="ivWhy" maxlength="200" placeholder="${p.stock === null ? "رصيد افتتاحي بعد الجرد" : "مثال: جرد، تلف، فرق عدّ"}" value="${p.stock === null ? "رصيد افتتاحي" : ""}"></label>
            <label class="af"><span>حد تنبيه «إعادة الطلب» لهذا المنتج (اختياري، الفارغ = الحد العام ${Number(cfg().sales.low_stock) || 0})</span><input class="ai" id="ivLvl" type="number" min="0" step="1" value="${lv === null || lv === undefined ? "" : lv}"></label>
            <label class="af"><span>تكلفة شراء الوحدة (اختياري)</span><input class="ai" id="ivCost" type="number" min="0" step="0.001" value="${c === null ? "" : c}"></label>
            <button class="ab ab-primary ab-block" type="button" data-a="iv-adj-save" data-iv-id="${esc(id)}">حفظ</button></div>`);
    }
    function ivSupForm(s) {
        openOrderSheet(`${offerSheetHead(s ? "✏️ تعديل مورّد" : "➕ مورّد جديد")}<div class="af-stack">
            <label class="af"><span>الاسم</span><input class="ai" id="svN" maxlength="120" value="${esc(s ? s.name : "")}"></label>
            <label class="af"><span>الجوال / واتساب</span><input class="ai" id="svP" maxlength="40" dir="ltr" value="${esc(s ? s.phone || "" : "")}"></label>
            <label class="af"><span>البريد</span><input class="ai" id="svE" maxlength="120" dir="ltr" value="${esc(s ? s.email || "" : "")}"></label>
            <label class="af"><span>ملاحظات</span><textarea class="ai" id="svT" rows="2" maxlength="1000">${esc(s ? s.notes || "" : "")}</textarea></label>
            <label class="af"><span><input type="checkbox" id="svA"${!s || s.active ? " checked" : ""}> نشط</span></label>
            <button class="ab ab-primary ab-block" type="button" data-a="iv-sup-save" data-iv-id="${s ? esc(s.id) : ""}">حفظ</button></div>`);
    }
    function ivPurForm() {
        const D = ivState();
        D.draft = D.draft || [];
        const prods = (D.prods || []).filter((p) => p.is_visible !== false);
        openOrderSheet(`${offerSheetHead("➕ عملية شراء")}<div class="af-stack">
            <p class="adm-note">تسجيل الشراء لا يغيّر المخزون. تزيد الكمية فقط عند «تأكيد الاستلام». تكلفة الوحدة اختيارية.</p>
            <label class="af"><span>المورّد (اختياري)</span><select class="ai" id="puS"><option value="">—</option>${D.sup.filter((s) => s.active).map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join("")}</select></label>
            <div class="two"><label class="af"><span>تاريخ الشراء</span><input class="ai" id="puD" type="date" value="${muscatDay()}"></label><label class="af"><span>رقم الفاتورة</span><input class="ai" id="puR" maxlength="80"></label></div>
            <label class="af"><span>تكلفة الشحن (اختياري)</span><input class="ai" id="puSh" type="number" min="0" step="0.001"></label>
            <div class="af"><span>المنتجات</span><div id="puRows">${D.draft.map((x, i) => `<div class="iv-pi"><span>${esc(ivName(ivProd(x.product_id) || { name: "؟" }))} × ${x.qty}${x.unit_cost !== null ? ` @ ${x.unit_cost}` : ""}</span><button class="ab-mini" type="button" data-a="iv-pi-del" data-iv-k="${i}">حذف</button></div>`).join("") || `<small>لم تُضف منتجات.</small>`}</div></div>
            <div class="two"><label class="af"><span>منتج</span><select class="ai" id="puP">${prods.map((p) => `<option value="${esc(p.id)}">${esc(ivName(p))}</option>`).join("")}</select></label><label class="af"><span>الكمية</span><input class="ai" id="puQ" type="number" min="1" step="1" inputmode="numeric"></label></div>
            <label class="af"><span>تكلفة الوحدة (اختياري)</span><input class="ai" id="puC" type="number" min="0" step="0.001"></label>
            <button class="ab ab-soft ab-block" type="button" data-a="iv-pi-add">+ أضف للمنتجات</button>
            <label class="af"><span>ملاحظات</span><textarea class="ai" id="puN" rows="2" maxlength="1000"></textarea></label>
            <button class="ab ab-primary ab-block" type="button" data-a="iv-pur-save">حفظ عملية الشراء</button></div>`);
    }
    async function ivClick(d) {
        const D = ivState();
        const refresh = async () => { await ivLoad(true); };
        switch (d.a) {
            case "iv-reload": D.err = ""; D.prods = null; renderInventory(); return true;
            case "iv-sec": D.sec = d.ivK; renderInventory(); return true;
            case "iv-filter": D.f = d.ivK; renderInventory(); return true;
            case "iv-cost-f": D.costOnly = d.ivK === "1"; renderInventory(); return true;
            case "iv-cost-save": {
                const p = ivProd(d.ivId), inp = $("#ivc-" + d.ivId);
                if (!p || !inp) return true;
                const raw = inp.value.trim();
                if (raw === "" || !Number.isFinite(Number(raw)) || Number(raw) < 0) { toast("اكتب رقماً صحيحاً للتكلفة"); return true; }
                const val = Math.round(Number(raw) * 1000) / 1000;
                if (ivCost(p.id) === val) { toast("التكلفة كما هي"); return true; }
                if (!(await askConfirm(`تسجيل تكلفة «${ivName(p)}» بـ ${money(val)}؟ لا يتغير سعر البيع.`, "تسجيل"))) return true;
                const { error } = await sb.from("product_costs").upsert({ product_id: p.id, cost: val, updated_at: new Date().toISOString() });
                if (error) { toast("تعذّر حفظ التكلفة"); return true; }
                logAdmin("تسجيل تكلفة منتج", ivName(p), String(val));
                (anState().costs || (anState().costs = {}))[p.id] = val;
                toast("انحفظت التكلفة ✓");
                renderInventory();
                return true;
            }
            case "iv-period": D.p = d.ivK; D.moves = null; renderInventory(); return true;
            case "iv-xlsx": ivExport("xlsx"); return true;
            case "iv-csv": ivExport(d.ivK); return true;
            case "iv-adj": openIvAdj(d.ivId); return true;
            case "iv-adj-save": {
                const p = ivProd(d.ivId); if (!p) return true;
                const raw = $("#ivNew").value.trim(), why = $("#ivWhy").value.trim();
                const lvRaw = $("#ivLvl").value.trim(), cRaw = $("#ivCost").value.trim();
                if (raw === "" && p.stock === null && lvRaw === "" && cRaw === "") { toast("ما غيّرت شي"); return true; }
                try {
                    if (raw !== "") {
                        const n = Number(raw);
                        if (!Number.isInteger(n) || n < 0) { toast("الكمية رقم صحيح من صفر وأكثر"); return true; }
                        if (n !== p.stock) {
                            const { error } = await sb.rpc("inventory_adjust", { p_product: p.id, p_new: n, p_reason: why, p_kind: p.stock === null ? "opening" : "adjust" });
                            if (error) { toast(ivErrText(error)); return true; }
                        }
                    }
                    const lvl = lvRaw === "" ? null : Math.max(0, Math.floor(Number(lvRaw) || 0));
                    if ((ivState().lvl[p.id] ?? null) !== lvl) {
                        const { error } = lvl === null ? await sb.from("inventory_cfg").delete().eq("product_id", p.id) : await sb.from("inventory_cfg").upsert({ product_id: p.id, reorder_level: lvl, updated_at: new Date().toISOString() });
                        if (error) { toast("تعذّر حفظ حد التنبيه"); return true; }
                    }
                    if (cRaw !== "" && Number(cRaw) >= 0 && ivCost(p.id) !== Number(cRaw)) {
                        const { error } = await sb.from("product_costs").upsert({ product_id: p.id, cost: Number(cRaw), updated_at: new Date().toISOString() });
                        if (error) { toast("تعذّر حفظ التكلفة"); return true; }
                    }
                } catch { toast("تعذّر الحفظ، حاول مرة ثانية"); return true; }
                logAdmin("تعديل مخزون", ivName(p), why || "حدود/تكلفة");
                closeOrderSheet(); toast("انحفظ ✓");
                await refresh();
                // نزامن نسخة المحرر (المنشورة والمسودة) مع الكمية الجديدة حتى لا ترجّع مسودة قديمة كمية عدّلناها
                const fresh = ivProd(p.id);
                if (fresh) [A.server, A.draft].forEach((src) => { const x = src && (src.products || []).find((y) => y.id === p.id); if (x) { x.stock = fresh.stock; x.is_available = fresh.is_available; } });
                return true;
            }
            case "iv-order": {
                const k = d.ivK;
                const title = k === "cancel" ? "↩️ إلغاء طلب وإرجاع كمياته" : k === "return" ? "📦 إرجاع منتجات طلب" : "➖ خصم كميات طلب يدوي";
                openOrderSheet(`${offerSheetHead(title)}<div class="af-stack">
                    <p class="adm-note">${k === "deduct" ? "للطلبات اليدوية/المنسوخة من واتساب فقط، ولا ينخصم طلب سبق تسجيل خصمه." : "ترجع للمخزون الكميات اللي انخصمت فعلاً لهذا الطلب، مرة وحدة فقط. حالة الطلب وأرقام المبيعات ما تتغير."}</p>
                    <label class="af"><span>رقم الطلب</span><input class="ai" id="ivO" dir="ltr" placeholder="RO-12345" maxlength="20"></label>
                    <label class="af"><span>السبب (مطلوب)</span><input class="ai" id="ivOW" maxlength="200" placeholder="${k === "cancel" ? "طلب ملغي" : k === "return" ? "المنتج رجع سليم" : "طلب يدوي"}"></label>
                    <button class="ab ab-primary ab-block" type="button" data-a="iv-order-go" data-iv-k="${k}">تنفيذ</button></div>`);
                return true;
            }
            case "iv-order-go": {
                const no = $("#ivO").value.trim().toUpperCase(), why = $("#ivOW").value.trim();
                if (!no) { toast("اكتب رقم الطلب"); return true; }
                const k = d.ivK;
                if (!(await askConfirm(`${k === "deduct" ? "خصم كميات" : k === "cancel" ? "إلغاء وإرجاع كميات" : "إرجاع كميات"} الطلب ${no}؟`, "تنفيذ"))) return true;
                const { data, error } = k === "deduct" ? await sb.rpc("inventory_order_deduct", { p_order_no: no, p_reason: why }) : await sb.rpc("inventory_order_return", { p_order_no: no, p_kind: k, p_reason: why });
                if (error) { toast(ivErrText(error)); return true; }
                const list = (data.restored || data.deducted || []).map((x) => `${x.product} × ${x.qty}`).join("، ");
                logAdmin(k === "deduct" ? "خصم مخزون طلب" : k === "cancel" ? "إلغاء طلب وإرجاع مخزون" : "إرجاع مخزون طلب", no, list);
                closeOrderSheet(); toast(`تم: ${list}`); D.moves = null; await refresh(); return true;
            }
            case "iv-sup-new": ivSupForm(null); return true;
            case "iv-sup-edit": ivSupForm(D.sup.find((x) => x.id === d.ivId)); return true;
            case "iv-sup-save": {
                const row = { name: $("#svN").value.trim(), phone: $("#svP").value.trim() || null, email: $("#svE").value.trim() || null, notes: $("#svT").value.trim() || null, active: $("#svA").checked };
                if (!row.name) { toast("اكتب اسم المورّد"); return true; }
                const { error } = d.ivId ? await sb.from("suppliers").update(row).eq("id", d.ivId) : await sb.from("suppliers").insert(row);
                if (error) { toast("تعذّر الحفظ"); return true; }
                logAdmin(d.ivId ? "تعديل مورّد" : "إضافة مورّد", row.name, "");
                closeOrderSheet(); await refresh(); return true;
            }
            case "iv-pur-new": D.draft = []; ivPurForm(); return true;
            case "iv-pi-add": {
                const q = Number($("#puQ").value), c = $("#puC").value.trim();
                if (!Number.isInteger(q) || q < 1) { toast("اكتب كمية صحيحة"); return true; }
                D.draft.push({ product_id: $("#puP").value, qty: q, unit_cost: c === "" ? null : Math.max(0, Number(c) || 0) });
                const keep = { s: $("#puS").value, d: $("#puD").value, r: $("#puR").value, sh: $("#puSh").value, n: $("#puN").value };
                ivPurForm(); $("#puS").value = keep.s; $("#puD").value = keep.d; $("#puR").value = keep.r; $("#puSh").value = keep.sh; $("#puN").value = keep.n; return true;
            }
            case "iv-pi-del": {
                const keep = { s: $("#puS").value, d: $("#puD").value, r: $("#puR").value, sh: $("#puSh").value, n: $("#puN").value };
                D.draft.splice(Number(d.ivK), 1); ivPurForm(); $("#puS").value = keep.s; $("#puD").value = keep.d; $("#puR").value = keep.r; $("#puSh").value = keep.sh; $("#puN").value = keep.n; return true;
            }
            case "iv-pur-save": {
                if (!D.draft || !D.draft.length) { toast("أضف منتجاً واحداً على الأقل"); return true; }
                const sh = $("#puSh").value.trim();
                const { data, error } = await sb.from("purchases").insert({ supplier_id: $("#puS").value || null, ref: $("#puR").value.trim() || null, bought_at: $("#puD").value || muscatDay(), shipping_cost: sh === "" ? null : Math.max(0, Number(sh) || 0), notes: $("#puN").value.trim() || null }).select("id").single();
                if (error) { toast("تعذّر الحفظ"); return true; }
                const { error: e2 } = await sb.from("purchase_items").insert(D.draft.map((x) => ({ ...x, purchase_id: data.id })));
                if (e2) { await sb.from("purchases").delete().eq("id", data.id); toast("تعذّر حفظ المنتجات"); return true; }
                logAdmin("تسجيل عملية شراء", $("#puR").value.trim() || data.id, `${D.draft.length} منتج`);
                D.draft = []; closeOrderSheet(); toast("انسجلت. المخزون يزيد عند تأكيد الاستلام"); await refresh(); return true;
            }
            case "iv-pur-open": {
                const u = D.pur.find((x) => x.id === d.ivId); if (!u) return true;
                const it = D.items.filter((x) => x.purchase_id === u.id), s = D.sup.find((x) => x.id === u.supplier_id);
                openOrderSheet(`${offerSheetHead("🧾 " + esc(u.ref || "عملية شراء"))}<div class="af-stack"><p class="adm-note">${esc(s ? s.name : "بدون مورّد")} · ${esc(u.bought_at)}${u.received_at ? ` · استُلمت ${esc(muscatTime(u.received_at))}` : ""}${u.actor ? ` · ${esc(u.actor)}` : ""}${u.shipping_cost !== null && u.shipping_cost !== undefined ? ` · شحن ${money(u.shipping_cost)}` : ""}</p>
                    <ul class="iv-rank">${it.map((x) => `<li><span>${esc(ivName(ivProd(x.product_id) || { name: "؟" }))}</span><b>${x.qty} قطعة</b><small>${x.unit_cost === null || x.unit_cost === undefined ? "تكلفة غير مسجّلة" : `${money(x.unit_cost)} للوحدة`}</small></li>`).join("")}</ul>${u.notes ? `<p>${esc(u.notes)}</p>` : ""}</div>`);
                return true;
            }
            case "iv-pur-recv": {
                const u = D.pur.find((x) => x.id === d.ivId); if (!u) return true;
                if (!(await askConfirm("تأكيد استلام البضاعة؟ ستزيد كميات المخزون ولا يمكن التراجع إلا بتسوية مسجّلة.", "تأكيد الاستلام"))) return true;
                const upd = (D.items.filter((x) => x.purchase_id === u.id).some((x) => x.unit_cost !== null && x.unit_cost !== undefined)) && await askConfirm("تحدّث تكلفة المنتجات في لوحة الأرباح إلى تكلفة هذه الدفعة؟ (يغيّر حساب الربح للمنتجات المذكورة)", "نعم حدّث");
                const { error } = await sb.rpc("purchase_receive", { p_id: u.id, p_update_cost: Boolean(upd) });
                if (error) { toast(ivErrText(error)); return true; }
                logAdmin("استلام مشتريات", u.ref || u.id, upd ? "مع تحديث التكلفة" : "");
                toast("تم الاستلام وزاد المخزون ✓"); D.moves = null; await refresh(); return true;
            }
            case "iv-pur-cancel": {
                const u = D.pur.find((x) => x.id === d.ivId); if (!u) return true;
                if (!(await askConfirm("إلغاء عملية الشراء؟ ما تأثر المخزون.", "إلغاء"))) return true;
                const { error } = await sb.from("purchases").update({ status: "cancelled" }).eq("id", u.id).eq("status", "ordered");
                if (error) { toast("تعذّر الإلغاء"); return true; }
                logAdmin("إلغاء عملية شراء", u.ref || u.id, ""); await refresh(); return true;
            }
        }
        return false;
    }

    function adState() {
        if (!A.ad) A.ad = { p: "30", from: "", to: "", camps: null, stats: null, capi: null, loading: false, err: "", gran: "day", edit: null, link: null, plat: "all", capiStatus: null };
        return A.ad;
    }
    async function adLoad() {
        const D = adState();
        if (D.loading) return;
        D.loading = true;
        D.err = "";
        try {
            const jobs = [];
            if (!anState().orders) jobs.push(anLoad());
            jobs.push((async () => {
                const { data, error } = await sb.from("ad_campaigns").select("*").order("created_at", { ascending: false });
                if (error) throw error;
                D.camps = data || [];
            })());
            jobs.push((async () => {
                const r = await anPaged(() => sb.from("ad_stats_daily").select("day,campaign,product_id,event,n").order("day", { ascending: false }), 1000, 20);
                D.stats = r.rows;
            })());
            jobs.push((async () => {
                const { data } = await sb.from("capi_sent").select("order_no,status,sent_at").order("sent_at", { ascending: false }).limit(500);
                D.capi = data || [];
            })().catch(() => { D.capi = []; }));
            await Promise.all(jobs);
        } catch (e) {
            D.err = (e && e.message) || "تعذر التحميل";
        }
        D.loading = false;
        if (A.view === "orders" && A.book === "ads") renderAds();
    }
    function adRange() {
        const D = adState();
        const saved = anState();
        const keep = { p: saved.p, from: saved.from, to: saved.to };
        saved.p = D.p; saved.from = D.from; saved.to = D.to;
        const r = anRange();
        Object.assign(saved, keep);
        return r;
    }
    const adCode = (o) => String(o.utm_campaign || "").toLowerCase();
    function adSpendIn(c, from, to) {
        const sp = Number(c.spend) || 0;
        if (!sp) return 0;
        const s = c.start_date || muscatDay(new Date(c.created_at).getTime());
        const e = c.end_date && c.end_date >= s ? c.end_date : s;
        const total = dayDiff(s, e) + 1;
        const a = s > from ? s : from, b = e < to ? e : to;
        if (a > b) return 0;
        return sp * ((dayDiff(a, b) + 1) / total);
    }
    function adOrdersOf(code, from, to) {
        return (anState().orders || []).filter((o) => !o.hidden && adCode(o) === code && (!from || (anDay(o) >= from && anDay(o) <= to)));
    }
    const adSum = (list) => r3(list.reduce((s, o) => s + Number(o.total || 0), 0));

    // مجموع فترة: كل الحملات (بعد فلتر المنصة)
    function adPeriod(camps, from, to) {
        const codes = new Set(camps.map((c) => c.utm_campaign));
        const orders = (anState().orders || []).filter((o) => !o.hidden && codes.has(adCode(o)) && anDay(o) >= from && anDay(o) <= to);
        const spend = r3(camps.reduce((s, c) => s + adSpendIn(c, from, to), 0));
        const sales = adSum(orders);
        const visits = (adState().stats || []).filter((r) => r.event === "visit" && !r.product_id && codes.has(r.campaign) && r.day >= from && r.day <= to).reduce((s, r) => s + r.n, 0);
        const clicks = camps.reduce((s, c) => {
            if (c.clicks === null || c.clicks === undefined) return s;
            const sp = Number(c.spend) || 0;
            const share = sp ? adSpendIn(c, from, to) / sp : 0;
            return s + c.clicks * share;
        }, 0);
        return { orders, n: orders.length, spend, sales, visits, clicks: Math.round(clicks), cpa: orders.length ? r3(spend / orders.length) : null, roas: spend > 0 ? Math.round((sales / spend) * 100) / 100 : null, aov: orders.length ? r3(sales / orders.length) : null };
    }

    function adProductRows(camps, range) {
        const codes = new Map(camps.map((c) => [c.utm_campaign, c]));
        const rows = new Map();
        const get = (id, name) => {
            if (!rows.has(id)) rows.set(id, { id, name: name || "", qty: 0, rev: 0, orders: 0, view: 0, add: 0, checkout: 0, spend: 0 });
            return rows.get(id);
        };
        const byCamp = new Map();
        (anState().orders || []).forEach((o) => {
            if (o.hidden || !codes.has(adCode(o)) || anDay(o) < range.from || anDay(o) > range.to) return;
            (o.items || []).forEach((it) => {
                if (!it.id) return;
                const r = get(it.id, it.name);
                r.qty += Number(it.qty) || 0;
                r.rev += Number(it.total) || 0;
                r.orders += 1;
                const m = byCamp.get(adCode(o)) || new Map();
                m.set(it.id, (m.get(it.id) || 0) + (Number(it.total) || 0));
                byCamp.set(adCode(o), m);
            });
        });
        (adState().stats || []).forEach((s) => {
            if (!s.product_id || !codes.has(s.campaign) || s.day < range.from || s.day > range.to) return;
            const p = anProducts().find((x) => x.id === s.product_id);
            if (s.event === "view" || s.event === "add" || s.event === "checkout") get(s.product_id, p ? p.name : "")[s.event] += s.n;
        });
        // توزيع الإنفاق على المنتجات (تقدير): بالتساوي على المنتجات المستهدفة في الحملة، وإلا حسب حصة كل منتج من مبيعات الحملة
        camps.forEach((c) => {
            const sp = adSpendIn(c, range.from, range.to);
            if (!sp) return;
            const targets = (c.product_ids || []).filter(Boolean);
            if (targets.length) { targets.forEach((id) => { const p = anProducts().find((x) => x.id === id); get(id, p ? p.name : "").spend += sp / targets.length; }); return; }
            const m = byCamp.get(c.utm_campaign);
            if (!m) return;
            const tot = Array.from(m.values()).reduce((s, v) => s + v, 0);
            if (tot > 0) m.forEach((v, id) => { get(id).spend += sp * (v / tot); });
        });
        const out = Array.from(rows.values()).map((r) => {
            const p = anProducts().find((x) => x.id === r.id);
            return { ...r, name: p ? p.name : r.name || "—", rev: r3(r.rev), spend: r3(r.spend), roas: r.spend > 0 ? Math.round((r.rev / r.spend) * 100) / 100 : null, stock: p ? ATHR.stockOf(p) : null };
        });
        return out.sort((a, b) => b.rev - a.rev);
    }

    // ---------- الواجهة ----------
    // ===== أداء إعلانات الصفحة الرئيسية (ظهور/نقر/طلبات بعد النقر) من بيانات المتجر الفعلية =====
    const adSlKey = (r) => `${r.from}|${r.to}|${r.pFrom}|${r.pTo}`;
    async function adSlLoad(range) {
        const D = adState();
        const k = adSlKey(range);
        if (D.sl && D.sl.k === k) return;
        D.sl = { k, loading: true };
        try {
            const [a, b] = await Promise.all([sb.rpc("ad_slide_report", { p_from: range.from, p_to: range.to }), sb.rpc("ad_slide_report", { p_from: range.pFrom, p_to: range.pTo })]);
            if (a.error) throw a.error;
            if (b.error) throw b.error;
            D.sl = { k, data: { cur: a.data || {}, prev: b.data || {} } };
        } catch (e) {
            D.sl = { k, err: (e && e.message) || "تعذر التحميل" };
        }
        if (A.view === "orders" && A.book === "ads" && adSlKey(adRange()) === k) renderAds();
    }
    function adSlideSection(range) {
        const D = adState();
        const k = adSlKey(range);
        if (!D.sl || D.sl.k !== k) { adSlLoad(range); }
        const head = `<h2>🖼️ أداء إعلانات الصفحة الرئيسية</h2>`;
        if (!D.sl || D.sl.k !== k || D.sl.loading) return `<section class="adm-card">${head}<p class="adm-muted">جاري التحميل...</p></section>`;
        if (D.sl.err) return `<section class="adm-card">${head}<p class="adm-muted">${esc(D.sl.err)}</p><button class="ab-mini" type="button" data-a="ad-sl-reload">إعادة المحاولة</button></section>`;
        const { cur, prev } = D.sl.data;
        const meta = new Map();
        ATHR.adSlides(cfg()).filter((x) => ATHR.adReady(x)).forEach((x, i) => { const key = ATHR.adKey(x); if (key && !meta.has(key)) meta.set(key, { label: x.image_alt || x.title || key, link: x.link || "", i }); });
        const byKey = (d) => new Map(((d && d.ads) || []).map((x) => [x.key, x]));
        const cm = byKey(cur), pm = byKey(prev);
        const keys = [...new Set([...meta.keys(), ...cm.keys()])];
        const num = (x, f) => (x ? Number(x[f]) || 0 : 0);
        const rows = keys.map((key) => {
            const c = cm.get(key), p = pm.get(key);
            const imps = num(c, "imps"), clicks = num(c, "clicks"), pi = num(p, "imps"), pc = num(p, "clicks");
            return { key, m: meta.get(key), imps, clicks, clickers: num(c, "clickers"), orders: num(c, "orders"), sales: num(c, "sales"), pImps: pi, pClicks: pc, pOrders: num(p, "orders"), pSales: num(p, "sales"), ctr: imps > 0 ? clicks / imps : null, pCtr: pi > 0 ? pc / pi : null };
        }).sort((a, b) => (a.m ? a.m.i : 99) - (b.m ? b.m.i : 99));
        const MIN = 100;
        const ok = rows.filter((r) => r.imps >= MIN && r.ctr !== null);
        const bestCtr = ok.length > 1 ? ok.reduce((a, b) => (b.ctr > a.ctr ? b : a)) : null;
        const withSales = rows.filter((r) => r.sales > 0);
        const bestSales = withSales.length ? withSales.reduce((a, b) => (b.sales > a.sales ? b : a)) : null;
        const pct = (v) => (v === null ? NA : `${(Math.round(v * 1000) / 10).toLocaleString("en-US")}%`);
        const dl = (c, p) => (p > 0 ? `<small class="dash-d ${c >= p ? "up" : "down"}">${c >= p ? "▲" : "▼"} ${Math.abs(Math.round(((c - p) / p) * 100))}%</small>` : "");
        const dctr = (r) => (r.ctr !== null && r.pCtr !== null ? `<small class="dash-d ${r.ctr >= r.pCtr ? "up" : "down"}">${r.ctr >= r.pCtr ? "▲" : "▼"} ${Math.abs(Math.round((r.ctr - r.pCtr) * 1000) / 10)} نقطة</small>` : "");
        const since = cur && cur.since ? cur.since : null;
        const tot = rows.reduce((a, r) => ({ i: a.i + r.imps, c: a.c + r.clicks, o: a.o + r.orders, s: a.s + r.sales }), { i: 0, c: 0, o: 0, s: 0 });
        const m = (label, val, extra = "") => `<div class="adsl-m"><small>${label}</small><b>${val}</b>${extra}</div>`;
        const body = rows.map((r) => `<article class="adsl-card">
            <header><b>${esc(r.m ? r.m.label : "إعلان سابق")}</b><small class="adm-muted" dir="ltr">${esc(r.key)}</small>${r.m ? "" : `<small class="adm-muted">غير ظاهر حالياً في الصفحة</small>`}
                <span>${bestCtr && bestCtr.key === r.key ? `<em class="dash-d up">🏆 الأعلى نقراً</em>` : ""}${bestSales && bestSales.key === r.key ? `<em class="dash-d up">💰 الأعلى مبيعاً</em>` : ""}${r.imps > 0 && r.imps < MIN ? `<em class="adm-muted">عيّنة صغيرة (أقل من ${MIN} ظهور)</em>` : ""}</span></header>
            <div class="adsl-g">
                ${m("الظهور", r.imps.toLocaleString("en-US"), dl(r.imps, r.pImps))}
                ${m("النقرات", r.clicks.toLocaleString("en-US"), dl(r.clicks, r.pClicks))}
                ${m("نسبة النقر", pct(r.ctr), dctr(r))}
                ${m("طلبات بعد النقر", r.orders, dl(r.orders, r.pOrders))}
                ${m("مبيعاتها", r.sales ? money(r.sales) : r.clicks ? money(0) : NA, dl(r.sales, r.pSales))}
            </div></article>`).join("");
        const attributed = tot.o;
        return `<section class="adm-card">${head}
            <div class="dash-grid">
                <div class="dash-k"><small>مرات الظهور</small><b>${tot.i.toLocaleString("en-US")}</b>${dl(tot.i, rows.reduce((s, r) => s + r.pImps, 0))}</div>
                <div class="dash-k"><small>النقرات</small><b>${tot.c.toLocaleString("en-US")}</b>${dl(tot.c, rows.reduce((s, r) => s + r.pClicks, 0))}</div>
                <div class="dash-k"><small>نسبة النقر</small><b>${pct(tot.i > 0 ? tot.c / tot.i : null)}</b></div>
                <div class="dash-k"><small>طلبات بعد النقر 🟢</small><b>${attributed}</b><small class="dash-d">من ${Number(cur.all_orders) || 0} طلب في الفترة</small></div>
                <div class="dash-k"><small>مبيعاتها 🟢</small><b>${money(tot.s)}</b><small class="dash-d">من ${money(Number(cur.all_sales) || 0)} إجمالي الفترة</small></div>
            </div>
            ${since ? (since > range.from ? `<p class="adm-note">⏳ بدأ القياس بتاريخ <b>${esc(dayLabel(since))}</b>، فالأرقام قبل ذلك التاريخ غير متوفرة (وليست صفراً).</p>` : "") : `<p class="adm-note">⏳ لم تُسجَّل أي بيانات بعد. يبدأ القياس عند نشر هذا التحديث، وتظهر الأرقام مع أول زيارات الزبائن.</p>`}
            ${rows.length ? `<div class="adsl-list">${body}</div>` : `<p class="adm-muted">لا توجد إعلانات مفعّلة.</p>`}
            <p class="adm-note"><b>كيف تُحسب الأرقام:</b> الظهور = إعلان ظاهر 60% على الأقل لمدة ثانية، يُحسب مرة لكل زائر في اليوم. النقرات = كل ضغطة فعلية على الإعلان (بدون تكرار الضغط خلال 5 ثوانٍ). الطلب يُنسب لآخر إعلان نقر عليه زائر خلال 7 أيام قبل طلبه من نفس الجهاز، ويُحسب مرة واحدة فقط، من طلبات المتجر على الموقع (غير المخفية). طلبات واتساب أو من جهاز آخر لا يمكن تتبعها. «بعد النقر» لا تعني أن الإعلان وحده سبب الشراء. النسب تُعرض «غير متوفر» عند غياب الظهور. المقارنة بالفترة السابقة المماثلة. القياس لا يشمل جهازك أنت (المالك) ولا المعاينة.</p>
        </section>`;
    }
    function renderAds() {
        const body = $("#ordersBody");
        if (!body || A.book !== "ads") return;
        const D = adState();
        const loadErr = D.err || (!anState().orders && !anState().loading ? anState().err : "");
        if (loadErr && (!D.camps || !D.stats || !anState().orders)) D.err = loadErr;
        if (!D.camps || !D.stats || !anState().orders) {
            body.innerHTML = D.err ? `<div class="adm-empty">${esc(D.err)} <button class="ab-mini" type="button" data-a="ad-reload">إعادة المحاولة</button></div>` : `<div class="adm-empty">جاري تحميل بيانات الإعلانات...</div>`;
            if (!D.loading && !D.err) adLoad();
            return;
        }
        if (!finState().loaded && !finState().loading) loadFinance().then(() => { if (A.book === "ads" && A.view === "orders") renderAds(); }).catch(() => {});
        const range = adRange();
        const camps = D.camps.filter((c) => D.plat === "all" || c.platform === D.plat);
        const cur = adPeriod(camps, range.from, range.to);
        const prev = adPeriod(camps, range.pFrom, range.pTo);
        const rows = adProductRows(camps, range);
        const kpi = (label, val, extra = "", cls = "") => `<div class="dash-k ${cls}"><small>${label}</small><b>${val}</b>${extra}</div>`;
        const dlt = (c, p) => (c === null || p === null ? "" : dashDelta(c, p));
        const rangeText = range.len === 1 ? dayLabel(range.from) : `${dayLabel(range.from)} ← ${dayLabel(range.to)}`;
        const fin = dashExpenses(range) || [];
        const finAds = r3(fin.filter((x) => x.c === "ads").reduce((s, x) => s + Number(x.a || 0), 0));
        const convBase = cur.visits > 0 ? { v: cur.visits, l: "زيارات الحملات المسجّلة في المتجر" } : cur.clicks > 0 ? { v: cur.clicks, l: "نقرات أدخلتها يدوياً" } : null;
        const conv = convBase && cur.n <= convBase.v ? `${Math.round((cur.n / convBase.v) * 1000) / 10}%` : NA;
        const known = new Set(D.camps.map((c) => c.utm_campaign));
        const stray = {};
        (anState().orders || []).forEach((o) => { if (!o.hidden && (o.utm_campaign || o.utm_source) && !known.has(adCode(o)) && anDay(o) >= range.from && anDay(o) <= range.to) { const k = o.utm_campaign || `(${o.utm_source})`; stray[k] = (stray[k] || 0) + 1; } });
        const costOk = cur.orders.length && cur.orders.every((o) => (o.items || []).every((it) => anCost(it.id) !== null));
        let profitAfter = null;
        if (costOk && cur.n) profitAfter = r3(cur.orders.reduce((s, o) => s + (o.items || []).reduce((t2, it) => t2 + (Number(it.total || 0) - anCost(it.id) * (Number(it.qty) || 0)), 0), 0) - cur.spend);
        const platBtn = [["all", "كل المنصات"], ...Object.entries(AD_PLAT).map(([k, v]) => [k, v.n])];
        const tbl = (head, bodyRows) => `<div class="an-scroll"><table class="adm-table an-table"><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${bodyRows}</tbody></table></div>`;

        // رسوم
        const perCamp = camps.map((c) => { const os = adOrdersOf(c.utm_campaign); return { c, n: os.length, sales: adSum(os), spend: Number(c.spend) || 0 }; });
        const spendVsSales = perCamp.filter((x) => x.spend > 0 || x.sales > 0);
        const platAgg = Object.keys(AD_PLAT).map((k) => { const cs = perCamp.filter((x) => x.c.platform === k); const sp = cs.reduce((s, x) => s + x.spend, 0), n = cs.reduce((s, x) => s + x.n, 0); return { k, sp, n, cpa: n && sp ? r3(sp / n) : null }; }).filter((x) => x.cpa !== null);
        const step = range.len > 62 ? 7 : 1;
        const dailyOrders = adOrdersAll(camps, range.from, range.to);
        const cnt = Math.ceil(range.len / step);
        const sArr = new Array(cnt).fill(0);
        dailyOrders.forEach((o) => { const i = Math.floor(dayDiff(range.from, anDay(o)) / step); if (i >= 0 && i < cnt) sArr[i] += Number(o.total || 0); });
        const months = new Map();
        camps.forEach((c) => {
            const s0 = c.start_date || muscatDay(new Date(c.created_at).getTime());
            const e0 = c.end_date && c.end_date >= s0 ? c.end_date : s0;
            for (let m = s0.slice(0, 7); m <= e0.slice(0, 7); m = addMonths(m, 1)) { const x = months.get(m) || { m, spend: 0, sales: 0, n: 0 }; x.spend += adSpendIn(c, `${m}-01`, dayAdd(`${addMonths(m, 1)}-01`, -1)); months.set(m, x); }
        });
        (anState().orders || []).forEach((o) => { if (o.hidden || !known.has(adCode(o)) || !camps.some((c) => c.utm_campaign === adCode(o))) return; const m = anDay(o).slice(0, 7); const x = months.get(m) || { m, spend: 0, sales: 0, n: 0 }; x.sales += Number(o.total || 0); x.n += 1; months.set(m, x); });
        const monthRows = Array.from(months.values()).sort((a, b) => (a.m < b.m ? 1 : -1)).slice(0, 12);
        const best = rows.filter((r) => r.rev > 0).slice(0, 6);
        const top = rows.filter((r) => r.roas !== null && r.orders > 0).sort((a, b) => b.roas - a.roas).slice(0, 6);
        const totalSpend = rows.reduce((s, r) => s + r.spend, 0);
        const costly = rows.filter((r) => r.spend > 0 && totalSpend > 0 && r.spend / totalSpend >= AD_T.costShare && (r.roas === null || r.roas < 1)).sort((a, b) => b.spend - a.spend);
        const noBuy = rows.filter((r) => r.view >= AD_T.minViews && r.orders === 0).sort((a, b) => b.view - a.view);
        const scale = rows.filter((r) => r.roas !== null && r.roas >= AD_T.roasGood && r.orders >= AD_T.minOrders && (r.stock === null || r.stock > 0)).sort((a, b) => b.roas - a.roas);
        const hasEvents = (D.stats || []).some((s) => s.product_id);
        const list = (items, fmt) => items.length ? `<ul class="dash-list">${items.slice(0, 8).map((r) => `<li><span>${esc(r.name)}</span><b>${fmt(r)}</b></li>`).join("")}</ul>` : `<p class="adm-muted">لا توجد منتجات تنطبق.</p>`;

        body.innerHTML = `
        <div class="dash an ads">
            <div class="seg dash-periods" role="group" aria-label="الفترة">${AN_PERIODS.map(([v, l]) => `<button type="button" data-ad-p="${v}" aria-pressed="${D.p === v}">${l}</button>`).join("")}</div>
            ${D.p === "custom" ? `<div class="dash-custom"><label class="af"><span>من</span><input class="ai" type="date" id="adFrom" value="${range.from}" max="${muscatDay()}"></label><label class="af"><span>إلى</span><input class="ai" type="date" id="adTo" value="${range.to}" max="${muscatDay()}"></label></div>` : ""}
            <div class="seg" role="group" aria-label="المنصة">${platBtn.map(([v, l]) => `<button type="button" data-ad-plat="${v}" aria-pressed="${D.plat === v}">${l}</button>`).join("")}</div>
            <div class="an-export"><button class="ab ab-soft ab-sm" type="button" data-a="ad-xlsx">⬇️ Excel</button><button class="ab ab-soft ab-sm" type="button" data-a="ad-csv" data-ad-k="campaigns">CSV الحملات</button><button class="ab ab-soft ab-sm" type="button" data-a="ad-csv" data-ad-k="products">CSV المنتجات</button><button class="ab ab-soft ab-sm" type="button" data-a="ad-pdf">🖨️ PDF</button></div>
            <p class="adm-muted dash-range">الفترة: <b>${rangeText}</b> · تُقارن بـ ${dayLabel(range.pFrom)} ← ${dayLabel(range.pTo)} · ${camps.length} حملة</p>
            <p class="adm-note"><b>مصدر الأرقام:</b> الإنفاق والنقرات والميزانية ✍️ مُدخلة يدوياً (لا يوجد ربط مباشر مع إنستغرام أو جوجل أو تيك توك). الطلبات والمبيعات 🟢 من طلبات المتجر الفعلية المنسوبة عبر روابط UTM. ROAS ليس ربحاً صافياً. الطلبات المخفية (الملغاة) مستبعدة، ولا توجد حالة «مسترجع» في النظام.</p>

            ${adSlideSection(range)}
            <section class="adm-card"><h2>📊 لوحة التسويق</h2><div class="dash-grid">
                ${kpi("الإنفاق الإعلاني ✍️", money(cur.spend), dlt(cur.spend, prev.spend), "main")}
                ${kpi("طلبات الحملات 🟢", cur.n, dlt(cur.n, prev.n))}
                ${kpi("مبيعات الحملات 🟢", money(cur.sales), dlt(cur.sales, prev.sales))}
                ${kpi("تكلفة الطلب CPA", cur.cpa === null ? NA : money(cur.cpa), cur.cpa === null ? "" : dlt(cur.cpa, prev.cpa))}
                ${kpi("العائد ROAS", cur.roas === null ? NA : `${cur.roas}×`, `<small class="dash-d">${cur.roas === null ? "يحتاج إنفاقاً مسجّلاً" : "مبيعات ÷ إنفاق (ليس ربحاً)"}</small>`)}
                ${kpi("معدل التحويل", conv, `<small class="dash-d">${convBase ? `طلبات ÷ ${convBase.l}` : "لا توجد زيارات حملات أو نقرات مسجّلة"}</small>`)}
                ${kpi("متوسط قيمة الطلب", cur.aov === null ? NA : money(cur.aov), cur.aov === null ? "" : dlt(cur.aov, prev.aov))}
                ${kpi("الربح بعد الإعلان", profitAfter === null ? NA : money(profitAfter), `<small class="dash-d">${profitAfter === null ? "يحتاج تكلفة كل منتجات الطلبات" : "مبيعات − تكلفة المنتجات − إنفاق"}</small>`)}
            </div>
            ${finAds ? `<p class="adm-muted">مصاريف «إعلانات» في الدفتر المالي لنفس الفترة: ${money(finAds)} (تُسجَّل هناك بشكل مستقل، ولا تُجمع هنا حتى لا تتكرر).</p>` : ""}
            ${Object.keys(stray).length ? `<p class="adm-note-warn">طلبات بروابط UTM لحملات غير مسجّلة: ${Object.entries(stray).map(([k, n]) => `${esc(k)} (${n})`).join("، ")}. سجّلها كحملة ليُحسب أداؤها.</p>` : ""}</section>

            <section class="adm-card"><div class="adm-card-head"><h2>📣 الحملات</h2><button class="ab ab-primary ab-sm" type="button" data-a="ad-new">+ حملة</button></div>
                ${camps.length ? camps.map((c) => adCampCard(c)).join("") : `<p class="adm-muted">لا توجد حملات. أضف حملتك الأولى وانسخ رابطها لتبدأ تتبّع الطلبات.</p>`}</section>

            <section class="adm-card"><h2>📈 الطلبات والمبيعات اليومية (من الحملات)</h2>
                ${anBars(sArr, new Array(cnt).fill(0), range.from, step, "sales")}<p class="adm-muted">${step === 7 ? "كل عمود أسبوع. " : ""}مبيعات الطلبات المنسوبة للحملات حسب يوم الطلب.</p></section>
            <section class="adm-card"><h2>💸 الإنفاق مقابل المبيعات (كل حملة، كامل عمرها)</h2>
                ${spendVsSales.length ? `<div class="hb-list">${spendVsSales.map((x) => { const mx = Math.max(...spendVsSales.map((y) => Math.max(y.spend, y.sales)), 0.001); return `<div class="pair"><b>${esc(x.c.name)}</b><div class="hb"><span class="hb-l">إنفاق</span><span class="hb-t warn"><i style="width:${Math.max(2, Math.round((x.spend / mx) * 100))}%"></i></span><b>${money(x.spend)}</b></div><div class="hb"><span class="hb-l">مبيعات</span><span class="hb-t"><i style="width:${Math.max(2, Math.round((x.sales / mx) * 100))}%"></i></span><b>${money(x.sales)}</b></div></div>`; }).join("")}</div>` : `<p class="adm-muted">لا توجد بيانات.</p>`}</section>
            <section class="adm-card"><h2>🏷️ تكلفة الطلب بين المنصات</h2>${platAgg.length ? anHBars(platAgg.map((x) => ({ l: AD_PLAT[x.k].n, v: x.cpa })), (v) => money(v)) : `<p class="adm-muted">تظهر عند وجود إنفاق وطلبات منسوبة لمنصة.</p>`}</section>
            <section class="adm-card"><h2>🗓️ الأداء الشهري</h2>${monthRows.length ? tbl(["الشهر", "إنفاق", "مبيعات", "طلبات", "ROAS", "CPA"], monthRows.map((x) => `<tr><td>${x.m}</td><td>${money(r3(x.spend))}</td><td>${money(r3(x.sales))}</td><td>${x.n}</td><td>${x.spend > 0 ? `${Math.round((x.sales / x.spend) * 100) / 100}×` : NA}</td><td>${x.n && x.spend > 0 ? money(r3(x.spend / x.n)) : NA}</td></tr>`).join("")) : `<p class="adm-muted">لا توجد بيانات.</p>`}
                <p class="adm-muted">الإنفاق يُوزَّع بالتساوي على أيام الحملة (تقدير) لأنك تُدخله كمجموع.</p></section>
            <section class="adm-card"><h2>🎯 معدل التحويل لكل حملة</h2>${(() => { const items = camps.map((c) => { const v = (D.stats || []).filter((r) => r.campaign === c.utm_campaign && r.event === "visit" && !r.product_id).reduce((s, r) => s + r.n, 0); const n = adOrdersOf(c.utm_campaign).length; return v > 0 && n <= v ? { l: c.name, v: Math.round((n / v) * 1000) / 10 } : null; }).filter(Boolean); return items.length ? anHBars(items, (v) => `${v}%`) : `<p class="adm-muted">تظهر بعد تسجيل زيارات من روابط الحملات (تُسجَّل ابتداءً من إضافة الحملة).</p>`; })()}</section>

            <section class="adm-card"><h2>🛍️ أداء المنتجات إعلانياً</h2>
                ${hasEvents ? "" : `<p class="adm-note">مشاهدات المنتجات وإضافات السلة من الإعلانات تبدأ بالتسجيل بعد إنشاء حملة واستخدام رابطها. لذلك قوائم «زيارات دون شراء» فارغة حالياً.</p>`}
                <div class="an-lists">
                    <div><h3 class="dash-h3">الأعلى مبيعاً من الإعلانات</h3>${list(best, (r) => money(r.rev))}</div>
                    <div><h3 class="dash-h3">الأعلى عائداً (ROAS)</h3>${list(top, (r) => `${r.roas}×`)}</div>
                    <div><h3 class="dash-h3">تكلفة إعلان مرتفعة وعائد ضعيف</h3>${list(costly, (r) => `${money(r.spend)} · ${r.roas === null ? "بلا مبيعات" : `${r.roas}×`}`)}</div>
                    <div><h3 class="dash-h3">زيارات دون شراء</h3>${list(noBuy, (r) => `${r.view} مشاهدة`)}</div>
                    <div><h3 class="dash-h3">مناسبة لزيادة الميزانية</h3>${list(scale, (r) => `${r.roas}× · ${r.orders} طلب`)}</div>
                </div>
                ${rows.length ? tbl(["المنتج", "طلبات", "قطع", "مبيعات", "إنفاق موزّع", "ROAS", "مشاهدة", "سلة", "بدء طلب"], rows.map((r) => `<tr><td>${esc(r.name)}</td><td>${r.orders}</td><td>${r.qty}</td><td>${money(r.rev)}</td><td>${r.spend ? money(r.spend) : NA}</td><td>${r.roas === null ? NA : `${r.roas}×`}</td><td>${r.view}</td><td>${r.add}</td><td>${r.checkout}</td></tr>`).join("")) : `<p class="adm-muted">لا توجد مبيعات أو أحداث منتجات من حملات في هذه الفترة.</p>`}
                <p class="adm-muted">الإنفاق الموزّع تقدير: بالتساوي على المنتجات المستهدفة في الحملة، وإن لم تحدد منتجات فحسب حصة كل منتج من مبيعاتها. القوائم مؤشرات وليست ضماناً.</p></section>

            <section class="adm-card"><h2>🔗 مولّد روابط الحملات (UTM)</h2>${adLinkBox()}</section>
            <section class="adm-card"><h2>🧪 التتبع والتحويلات</h2>${adTrackingBox(range)}</section>

            <section class="adm-card"><details><summary><b>كيف تُحسب المؤشرات؟</b></summary><ul class="an-how">
                <li><b>الإنفاق:</b> ما أدخلته للحملة. يُوزَّع بالتساوي على أيام الحملة عند حساب فترة معيّنة. حملة بلا تاريخ نهاية تُحتسب كاملةً يوم بدايتها.</li>
                <li><b>الطلبات والمبيعات:</b> طلبات المتجر الفعلية (غير المخفية) التي يطابق <code dir="ltr">utm_campaign</code> فيها حملة مسجّلة. المبيعات = إجمالي الطلب بعد الخصم وشامل التوصيل.</li>
                <li><b>CPA:</b> الإنفاق ÷ الطلبات. <b>ROAS:</b> المبيعات ÷ الإنفاق، وهو ليس ربحاً صافياً.</li>
                <li><b>معدل التحويل:</b> الطلبات ÷ زيارات الحملة المسجّلة في المتجر، وإن لم توجد فمن النقرات التي أدخلتها. تُعرض «غير متوفر» إن لم يوجد أيٌّ منهما.</li>
                <li><b>الربح بعد الإعلان:</b> يظهر فقط إذا كانت تكلفة كل منتجات الطلبات مُدخلة: المبيعات − التكاليف − الإنفاق.</li>
                <li><b>التصنيفات:</b> «مناسب لزيادة الميزانية» = ROAS ≥ ${AD_T.roasGood} و${AD_T.minOrders} طلبات على الأقل والمنتج متوفر. «زيارات دون شراء» = ${AD_T.minViews} مشاهدات فأكثر بلا طلب. «تكلفة مرتفعة» = ≥ ${AD_T.costShare * 100}% من الإنفاق الموزّع وROAS أقل من 1.</li>
            </ul></details></section>
        </div>`;
    }

    function adOrdersAll(camps, from, to) {
        const codes = new Set(camps.map((c) => c.utm_campaign));
        return (anState().orders || []).filter((o) => !o.hidden && codes.has(adCode(o)) && anDay(o) >= from && anDay(o) <= to);
    }

    function adCampCard(c) {
        const os = adOrdersOf(c.utm_campaign);
        const sales = adSum(os);
        const sp = Number(c.spend) || 0;
        const stats = (adState().stats || []).filter((r) => r.campaign === c.utm_campaign);
        const ev = (e) => stats.filter((r) => r.event === e && !r.product_id).reduce((s, r) => s + r.n, 0);
        const pl = AD_PLAT[c.platform] || AD_PLAT.other;
        const used = c.budget > 0 ? Math.min(100, Math.round((sp / c.budget) * 100)) : null;
        const targets = (c.product_ids || []).map((id) => (anProducts().find((p) => p.id === id) || {}).name).filter(Boolean);
        const cpc = c.clicks && sp ? money(r3(sp / c.clicks)) : NA;
        return `<div class="ad-camp">
            <div class="ad-camp-top"><b>${pl.i} ${esc(c.name)}</b><span class="tag ${c.status === "active" ? "ok" : ""}">${AD_STATUS[c.status] || c.status}</span></div>
            <small class="adm-muted">${pl.n} · ${c.start_date ? dayLabel(c.start_date) : "—"} ← ${c.end_date ? dayLabel(c.end_date) : "—"} · <span dir="ltr">${esc(c.utm_campaign)}</span></small>
            <div class="ad-grid">
                <span>ميزانية ✍️<b>${c.budget ? money(c.budget) : NA}</b></span><span>إنفاق فعلي ✍️<b>${money(sp)}</b>${used !== null ? `<i class="ad-bar"><i style="width:${used}%"></i></i>` : ""}</span>
                <span>نقرات ✍️<b>${c.clicks === null || c.clicks === undefined ? NA : c.clicks}</b></span><span>تكلفة النقرة<b>${cpc}</b></span>
                <span>طلبات المتجر 🟢<b>${os.length}</b></span><span>مبيعات 🟢<b>${money(sales)}</b></span>
                <span>تكلفة الحصول على العميل CPA<b>${os.length && sp ? money(r3(sp / os.length)) : NA}</b></span><span>ROAS<b>${sp > 0 ? `${Math.round((sales / sp) * 100) / 100}×` : NA}</b></span>
                <span>زيارات مسجّلة 🟢<b>${ev("visit")}</b></span><span>أضافوا للسلة 🟢<b>${ev("add")}</b></span>
            </div>
            ${c.platform_orders !== null && c.platform_orders !== undefined ? `<small class="adm-muted">تقرير المنصة ✍️ (يدوي): ${c.platform_orders} طلب${c.platform_sales !== null && c.platform_sales !== undefined ? ` · ${money(c.platform_sales)}` : ""} — لا يُستخدم في الحساب، للمقارنة فقط.</small>` : ""}
            ${targets.length ? `<small class="adm-muted">المنتجات المستهدفة: ${esc(targets.slice(0, 5).join("، "))}${targets.length > 5 ? ` و${targets.length - 5}` : ""}</small>` : ""}
            <div class="ad-actions"><button class="ab ab-soft ab-sm" type="button" data-a="ad-link" data-ad-id="${esc(c.id)}">🔗 الرابط</button><button class="ab ab-soft ab-sm" type="button" data-a="ad-edit" data-ad-id="${esc(c.id)}">✏️ تعديل</button><button class="ab ab-ghost ab-sm" type="button" data-a="ad-del" data-ad-id="${esc(c.id)}">حذف</button></div>
        </div>`;
    }

    function adUrl(c, path, content) {
        const u = new URL(path || ATHR.url.home(), location.origin);
        u.searchParams.set("utm_source", c.utm_source || (AD_PLAT[c.platform] || AD_PLAT.other).s);
        u.searchParams.set("utm_medium", c.utm_medium || (AD_PLAT[c.platform] || AD_PLAT.other).m);
        u.searchParams.set("utm_campaign", c.utm_campaign);
        const x = content !== undefined ? content : c.utm_content;
        if (x) u.searchParams.set("utm_content", x);
        return u.href;
    }
    function adLinkBox() {
        const D = adState();
        const camps = D.camps || [];
        if (!camps.length) return `<p class="adm-muted">أضف حملة أولاً ثم ولّد رابطها.</p>`;
        const L = D.link || (D.link = { id: camps[0].id, target: "home", content: "" });
        const c = camps.find((x) => x.id === L.id) || camps[0];
        const path = L.target === "home" ? ATHR.url.home() : L.target.startsWith("p:") ? ATHR.url.product(anProducts().find((p) => p.id === L.target.slice(2)) || {}) : ATHR.url.category(anCats().find((k) => k.id === L.target.slice(2)) || {});
        const url = adUrl(c, path, L.content);
        return `<div class="an-filters">
            <label class="af"><span>الحملة</span><select class="ai sm" id="adLinkCamp">${camps.map((x) => `<option value="${esc(x.id)}"${x.id === c.id ? " selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>
            <label class="af"><span>الوجهة</span><select class="ai sm" id="adLinkTarget"><option value="home">الصفحة الرئيسية</option><optgroup label="الأقسام">${anCats().map((k) => `<option value="c:${esc(k.id)}"${L.target === `c:${k.id}` ? " selected" : ""}>${esc(k.name)}</option>`).join("")}</optgroup><optgroup label="المنتجات">${anProducts().filter((p) => p.is_visible !== false).map((p) => `<option value="p:${esc(p.id)}"${L.target === `p:${p.id}` ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</optgroup></select></label>
            <label class="af"><span>نوع المحتوى (utm_content)</span><input class="ai sm" id="adLinkContent" dir="ltr" value="${esc(L.content)}" placeholder="مثال: reel1 أو story-offer"></label></div>
        <div class="ad-link"><span><b>الرابط</b><code dir="ltr">${esc(url)}</code></span><button class="ab ab-soft ab-sm" type="button" data-copy-text="${esc(url)}">نسخ</button></div>
        <p class="adm-muted">الأجزاء: المصدر <b dir="ltr">${esc(c.utm_source || "-")}</b> · الوسيط <b dir="ltr">${esc(c.utm_medium || "-")}</b> · الحملة <b dir="ltr">${esc(c.utm_campaign)}</b>. المتجر يحفظها 7 أيام ويربطها بأي طلب.</p>`;
    }

    function adTrackingBox(range) {
        const D = adState();
        const t = cfg().tracking || {};
        const st = (ok, on = "مفعّل", off = "غير مفعّل") => `<span class="tag ${ok ? "ok" : ""}">${ok ? `✅ ${on}` : off}</span>`;
        const meta = ATHR.metaPixelId(t.meta_pixel), tt = ATHR.tiktokPixelId(t.tiktok_pixel), ga = ATHR.ga4Id(t.ga4_id), gtm = ATHR.gtmId(t.gtm_id);
        if (D.capiStatus === null) {
            D.capiStatus = "جاري الفحص...";
            fetch(`${window.ATHR_SUPABASE_URL}/functions/v1/meta-capi`, { method: "POST", headers: { "Content-Type": "application/json", apikey: window.ATHR_SUPABASE_PUBLISHABLE_KEY }, body: JSON.stringify({ status: true }) })
                .then((r) => r.json()).then((j) => { D.capiStatus = j && j.configured ? "on" : "off"; }).catch(() => { D.capiStatus = "err"; })
                .finally(() => { if (A.book === "ads" && A.view === "orders") renderAds(); });
        }
        const web = (anState().orders || []).filter((o) => !o.hidden && o.source === "web" && anDay(o) >= range.from && anDay(o) <= range.to);
        const tagged = web.filter((o) => o.utm_campaign || o.utm_source);
        const dup = (() => { const seen = new Set(); let d = 0; (anState().orders || []).forEach((o) => { if (seen.has(o.order_no)) d++; seen.add(o.order_no); }); return d; })();
        const capi = D.capi || [];
        const capiSent = capi.filter((x) => x.status === "sent").length, capiFail = capi.filter((x) => /^failed/.test(x.status)).length;
        return `<ul class="seo-check">
            <li><span aria-hidden="true">${meta ? "✅" : "⚪"}</span><span>Meta Pixel ${st(meta)} ${meta ? `<small class="adm-muted" dir="ltr">${esc(meta)}</small>` : ""}</span></li>
            <li><span aria-hidden="true">${tt ? "✅" : "⚪"}</span><span>TikTok Pixel ${st(tt)}</span></li>
            <li><span aria-hidden="true">${ga || gtm ? "✅" : "⚪"}</span><span>Google Analytics 4 ${st(Boolean(ga), "مفعّل", "غير مفعّل")} · Tag Manager ${st(Boolean(gtm))}${ga && gtm ? ` <small class="adm-muted">يُستعمل GTM فقط حتى لا تتكرر الأحداث؛ أضف GA4 داخله</small>` : ""}</span></li>
            <li><span aria-hidden="true">${D.capiStatus === "on" ? "✅" : "⚪"}</span><span>Meta Conversions API ${D.capiStatus === "on" ? st(true, "جاهز (السر مضاف)") : D.capiStatus === "off" ? `<span class="tag warn">غير مفعّل: أضف السر META_CAPI_TOKEN</span>` : D.capiStatus === "err" ? `<span class="tag warn">تعذر الفحص</span>` : `<small class="adm-muted">${esc(D.capiStatus)}</small>`}</span></li>
            <li><span aria-hidden="true">${t.consent_required ? "✅" : "⚪"}</span><span>موافقة التتبع ${st(Boolean(t.consent_required), "مطلوبة قبل تحميل الأدوات", "غير مطلوبة")}</span></li>
        </ul>
        <div class="an-lists"><div><h3 class="dash-h3">فحص دقة التسجيل (الفترة)</h3><ul class="dash-list">
            <li><span>طلبات المتجر</span><b>${web.length}</b></li><li><span>منها بروابط UTM</span><b>${tagged.length}</b></li>
            <li><span>أرقام طلبات مكررة</span><b>${dup}</b></li>
            <li><span>أُرسلت لـ Meta (CAPI) / فشلت</span><b>${capiSent} / ${capiFail}</b></li></ul></div>
        <div><h3 class="dash-h3">كيف نمنع التكرار؟</h3><p class="adm-muted">الشراء يُرسل مرة واحدة لكل رقم طلب (يُحفظ على جهاز الزائر)، وفقط بعد حفظ الطلب فعلاً، ولا يُرسل عند إعادة تحميل صفحة التأكيد. Meta تستعمل رقم الطلب لدمج حدث المتصفح مع CAPI بدل عدّه مرتين، والخادم يمنع إرسال الطلب مرتين. زياراتك من جهاز المدير لا تُسجَّل.</p></div></div>
        <p class="adm-muted">إعدادات الأرقام (GA4/GTM/البكسل/الموافقة) في لوحة التحكم ← «الإعلانات». مفتاح CAPI السري يُضاف في Supabase ← Edge Functions ← Secrets باسم <code dir="ltr">META_CAPI_TOKEN</code>، ولا يُكتب في المتجر أبداً.</p>`;
    }

    // ---------- نموذج الحملة ----------
    function adSlug(name) {
        const s = String(name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
        return s || `camp-${muscatDay().replace(/-/g, "").slice(2)}-${Math.random().toString(36).slice(2, 5)}`;
    }
    function openAdForm(c) {
        const D = adState();
        const e = D.edit = c ? { ...c, product_ids: [...(c.product_ids || [])] } : { id: "", name: "", platform: "instagram", status: "active", start_date: muscatDay(), end_date: "", budget: "", spend: "", clicks: "", impressions: "", platform_orders: "", platform_sales: "", product_ids: [], utm_source: "instagram", utm_medium: "paid_social", utm_campaign: "", utm_content: "", notes: "" };
        const v = (x) => (x === null || x === undefined ? "" : x);
        openOrderSheet(`${offerSheetHead(c ? "✏️ تعديل الحملة" : "➕ حملة جديدة")}
            <div class="af-stack">
                <p class="adm-note">كل الأرقام هنا ✍️ تُدخلها أنت من لوحة المنصة. الطلبات والمبيعات تُحسب تلقائياً من المتجر عبر رابط الحملة.</p>
                <label class="af"><span>اسم الحملة</span><input class="ai" id="adf-name" maxlength="120" value="${esc(e.name)}" placeholder="مثال: عرض العيد - ريلز"></label>
                <div class="two"><label class="af"><span>المنصة</span><select class="ai" id="adf-platform">${Object.entries(AD_PLAT).map(([k, p]) => `<option value="${k}"${e.platform === k ? " selected" : ""}>${p.i} ${p.n}</option>`).join("")}</select></label>
                <label class="af"><span>الحالة</span><select class="ai" id="adf-status">${Object.entries(AD_STATUS).map(([k, n]) => `<option value="${k}"${e.status === k ? " selected" : ""}>${n}</option>`).join("")}</select></label></div>
                <div class="two"><label class="af"><span>تاريخ البداية</span><input class="ai" type="date" id="adf-start" value="${esc(v(e.start_date))}"></label><label class="af"><span>تاريخ النهاية</span><input class="ai" type="date" id="adf-end" value="${esc(v(e.end_date))}"></label></div>
                <div class="two"><label class="af"><span>الميزانية (ر.ع)</span><input class="ai" type="number" inputmode="decimal" step="0.001" min="0" id="adf-budget" value="${esc(v(e.budget))}"></label><label class="af"><span>الإنفاق الفعلي (ر.ع)</span><input class="ai" type="number" inputmode="decimal" step="0.001" min="0" id="adf-spend" value="${esc(v(e.spend))}"></label></div>
                <div class="two"><label class="af"><span>النقرات</span><input class="ai" type="number" inputmode="numeric" min="0" id="adf-clicks" value="${esc(v(e.clicks))}"></label><label class="af"><span>مرات الظهور</span><input class="ai" type="number" inputmode="numeric" min="0" id="adf-impr" value="${esc(v(e.impressions))}"></label></div>
                <div class="two"><label class="af"><span>طلبات تقرير المنصة (اختياري)</span><input class="ai" type="number" inputmode="numeric" min="0" id="adf-porders" value="${esc(v(e.platform_orders))}"></label><label class="af"><span>مبيعات تقرير المنصة (اختياري)</span><input class="ai" type="number" inputmode="decimal" step="0.001" min="0" id="adf-psales" value="${esc(v(e.platform_sales))}"></label></div>
                <details class="howto" open><summary>رابط التتبع (UTM)</summary>
                    <label class="af"><span>اسم الحملة في الرابط (إنجليزي صغير بلا مسافات)</span><input class="ai" dir="ltr" id="adf-camp" value="${esc(e.utm_campaign)}" placeholder="eid-offer"></label>
                    <div class="two"><label class="af"><span>المصدر</span><input class="ai" dir="ltr" id="adf-source" value="${esc(e.utm_source)}"></label><label class="af"><span>الوسيط</span><input class="ai" dir="ltr" id="adf-medium" value="${esc(e.utm_medium)}"></label></div>
                    <label class="af"><span>نوع المحتوى الإعلاني (اختياري)</span><input class="ai" dir="ltr" id="adf-content" value="${esc(e.utm_content)}" placeholder="reel1"></label></details>
                <div class="af"><span>المنتجات المستهدفة (اختياري)</span><div class="ad-products">${anProducts().filter((p) => p.is_visible !== false).map((p) => `<label class="at-row"><input type="checkbox" data-ad-prod="${esc(p.id)}"${e.product_ids.includes(p.id) ? " checked" : ""}><span>${esc(p.name)}</span></label>`).join("")}</div></div>
                <label class="af"><span>ملاحظات</span><textarea class="ai" id="adf-notes" rows="2" maxlength="500">${esc(v(e.notes))}</textarea></label>
                <button class="ab ab-primary ab-block" type="button" data-a="ad-save">حفظ الحملة</button>
            </div>`);
    }
    function adFormChange(t) {
        const e = adState().edit;
        if (!e) return false;
        if (t.id === "adf-name") { const c = $("#adf-camp"); if (c && !c.value.trim()) c.value = adSlug(t.value); return true; }
        if (t.id === "adf-platform") {
            const p = AD_PLAT[t.value] || AD_PLAT.other, old = AD_PLAT[e.platform] || AD_PLAT.other;
            const s = $("#adf-source"), m = $("#adf-medium");
            if (s && (!s.value.trim() || s.value === old.s)) s.value = p.s;
            if (m && (!m.value.trim() || m.value === old.m)) m.value = p.m;
            e.platform = t.value;
            return true;
        }
        if (t.dataset && t.dataset.adProd) {
            const set = new Set(e.product_ids);
            if (t.checked) set.add(t.dataset.adProd); else set.delete(t.dataset.adProd);
            e.product_ids = Array.from(set);
            return true;
        }
        return false;
    }
    async function adSave() {
        const D = adState(), e = D.edit;
        if (!e) return;
        const g = (id) => ($(`#${id}`) || {}).value || "";
        const num = (id, int) => { const raw = g(id).trim(); if (raw === "") return null; const n = Number(raw); return Number.isFinite(n) && n >= 0 ? (int ? Math.round(n) : n) : NaN; };
        const row = {
            name: g("adf-name").trim(), platform: g("adf-platform"), status: g("adf-status"),
            start_date: g("adf-start") || null, end_date: g("adf-end") || null,
            budget: num("adf-budget"), spend: num("adf-spend"), clicks: num("adf-clicks", true), impressions: num("adf-impr", true),
            platform_orders: num("adf-porders", true), platform_sales: num("adf-psales"),
            utm_campaign: utmFix(g("adf-camp")), utm_source: utmFix(g("adf-source")), utm_medium: utmFix(g("adf-medium")), utm_content: utmFix(g("adf-content")),
            product_ids: e.product_ids, notes: g("adf-notes").trim() || null, data_source: "manual", updated_at: new Date().toISOString()
        };
        const bad = [];
        if (!row.name) bad.push("اكتب اسم الحملة");
        if (!row.utm_campaign) bad.push("اسم الحملة في الرابط مطلوب (حروف إنجليزية وأرقام)");
        ["budget", "spend", "clicks", "impressions", "platform_orders", "platform_sales"].forEach((k) => { if (Number.isNaN(row[k])) bad.push("الأرقام يجب أن تكون صفراً أو أكثر"); });
        if (row.start_date && row.end_date && row.end_date < row.start_date) bad.push("تاريخ النهاية قبل البداية");
        if ((D.camps || []).some((c) => c.id !== e.id && c.utm_campaign === row.utm_campaign)) bad.push("اسم الحملة في الرابط مستخدم لحملة أخرى");
        if (bad.length) { toast(Array.from(new Set(bad))[0]); return; }
        row.budget = row.budget || 0; row.spend = row.spend || 0;
        if (e.id && e.utm_campaign !== row.utm_campaign && adOrdersOf(e.utm_campaign).length && !(await askConfirm("تغيير اسم الحملة في الرابط يفصل الطلبات القديمة عنها. تكمل؟", "تغيير"))) return;
        const q = e.id ? sb.from("ad_campaigns").update(row).eq("id", e.id).select("*").single() : sb.from("ad_campaigns").insert(row).select("*").single();
        const { data, error } = await q;
        if (error) { toast(/duplicate|unique/i.test(error.message || "") ? "اسم الحملة في الرابط مكرر" : "تعذر الحفظ"); return; }
        if (e.id) D.camps = D.camps.map((c) => (c.id === e.id ? data : c)); else D.camps.unshift(data);
        logAdmin(e.id ? "تعديل حملة إعلانية" : "إضافة حملة إعلانية", row.name, `${row.platform} · إنفاق ${row.spend}`);
        D.edit = null;
        closeOrderSheet();
        toast("حُفظت الحملة ✓");
        renderAds();
    }
    const utmFix = (v) => String(v || "").toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9_.-]/g, "").slice(0, 60);

    // ---------- تصدير ----------
    function adDatasets() {
        const D = adState(), range = adRange();
        const camps = D.camps.filter((c) => D.plat === "all" || c.platform === D.plat);
        const cur = adPeriod(camps, range.from, range.to), prev = adPeriod(camps, range.pFrom, range.pTo);
        const na = "غير متوفر", nz = (x) => (x === null || x === undefined ? na : x);
        const summary = [["المؤشر", "الفترة الحالية", "الفترة السابقة", "المصدر"],
            ["الإنفاق الإعلاني (ر.ع)", cur.spend, prev.spend, "يدوي، موزّع على أيام الحملة"], ["طلبات الحملات", cur.n, prev.n, "طلبات المتجر عبر UTM"], ["مبيعات الحملات (ر.ع)", cur.sales, prev.sales, "طلبات المتجر عبر UTM"],
            ["CPA (ر.ع)", nz(cur.cpa), nz(prev.cpa), "إنفاق ÷ طلبات"], ["ROAS", nz(cur.roas), nz(prev.roas), "مبيعات ÷ إنفاق (ليس ربحاً)"], ["متوسط قيمة الطلب (ر.ع)", nz(cur.aov), nz(prev.aov), "مبيعات ÷ طلبات"]];
        const campaigns = [["الحملة", "المنصة", "الحالة", "البداية", "النهاية", "الميزانية", "الإنفاق (يدوي)", "النقرات (يدوي)", "الظهور (يدوي)", "طلبات المتجر", "مبيعات المتجر", "CPA", "ROAS", "utm_source", "utm_medium", "utm_campaign", "utm_content", "مصدر البيانات"],
            ...camps.map((c) => { const os = adOrdersOf(c.utm_campaign), s = adSum(os), sp = Number(c.spend) || 0; return [c.name, (AD_PLAT[c.platform] || AD_PLAT.other).n, AD_STATUS[c.status] || c.status, c.start_date || "", c.end_date || "", Number(c.budget) || 0, sp, nz(c.clicks), nz(c.impressions), os.length, s, os.length && sp ? r3(sp / os.length) : na, sp > 0 ? Math.round((s / sp) * 100) / 100 : na, c.utm_source, c.utm_medium, c.utm_campaign, c.utm_content, "يدوي (إنفاق ونقرات) + طلبات المتجر"]; })];
        const rows = adProductRows(camps, range);
        const products = [["المنتج", "طلبات", "قطع", "مبيعات", "إنفاق موزّع (تقدير)", "ROAS", "مشاهدات", "إضافات للسلة", "بدء طلب"], ...rows.map((r) => [r.name, r.orders, r.qty, r.rev, r.spend || na, nz(r.roas), r.view, r.add, r.checkout])];
        const orders = [["رقم الطلب", "التاريخ", "الإجمالي", "الحملة", "المصدر", "الوسيط", "المحتوى"], ...adOrdersAll(camps, range.from, range.to).map((o) => [o.order_no, anDay(o), o.total, o.utm_campaign, o.utm_source, o.utm_medium, o.utm_content || ""])];
        return { range, summary, campaigns, products, orders, recs: [] };
    }
    function adExport(kind) {
        const d = adDatasets();
        if (kind === "xlsx") {
            XL.download(XL.workbook([{ name: "الملخص", rows: d.summary, widths: [28, 16, 16, 34] }, { name: "الحملات", rows: d.campaigns, widths: [26, 12, 10, 12, 12, 12, 14, 12, 12, 12, 14, 10, 10, 14, 14, 20, 14, 30] }, { name: "المنتجات", rows: d.products, widths: [34, 10, 10, 12, 16, 10, 12, 14, 12] }, { name: "طلبات الحملات", rows: d.orders, widths: [12, 12, 12, 20, 14, 14, 14] }]), `roa-ads-${d.range.from}_${d.range.to}.xlsx`);
            logAdmin("تصدير تقرير إعلانات", "Excel", `${d.range.from} ← ${d.range.to}`); toast("نُزّل ملف Excel"); return;
        }
        if (kind === "pdf") {
            const w = window.open("", "_blank");
            if (!w) { toast("اسمح بالنوافذ المنبثقة ثم أعد المحاولة"); return; }
            const t = (rows) => `<table><thead><tr>${rows[0].map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.slice(1).map((r) => `<tr>${r.map((v) => `<td>${esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
            w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>تقرير الإعلانات ${d.range.from} - ${d.range.to}</title><style>body{font-family:system-ui,Tahoma,sans-serif;margin:22px;color:#111;font-size:12px}h1{font-size:19px}h2{font-size:14px;margin:16px 0 6px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #bbb;padding:4px 6px;text-align:right}th{background:#f1f1f1}</style></head><body><h1>تقرير التسويق والإعلانات — ${esc(ATHR.storeName(cfg()))}</h1><small>الفترة ${d.range.from} ← ${d.range.to}. الإنفاق مُدخل يدوياً، والطلبات من المتجر عبر UTM. ROAS ليس ربحاً.</small><h2>الملخص</h2>${t(d.summary)}<h2>الحملات</h2>${t(d.campaigns.map((r) => r.slice(0, 13)))}<h2>المنتجات</h2>${t(d.products)}</body></html>`);
            w.document.close(); setTimeout(() => w.print(), 400); return;
        }
        anDownloadBlob(new Blob([csvText(kind === "products" ? d.products : d.campaigns)], { type: "text/csv;charset=utf-8" }), `roa-ads-${kind}-${d.range.from}_${d.range.to}.csv`);
        logAdmin("تصدير تقرير إعلانات", `CSV ${kind}`, `${d.range.from} ← ${d.range.to}`); toast("نُزّل ملف CSV");
    }

    async function adClick(d) {
        const D = adState();
        switch (d.a) {
            case "ad-reload": D.err = ""; D.camps = null; renderAds(); return true;
            case "ad-sl-reload": D.sl = null; renderAds(); return true;
            case "ad-new": openAdForm(null); return true;
            case "ad-edit": { const c = (D.camps || []).find((x) => x.id === d.adId); if (c) openAdForm(c); return true; }
            case "ad-save": await adSave(); return true;
            case "ad-link": { D.link = { id: d.adId, target: "home", content: "" }; document.querySelector("#ordersBody .ads")?.scrollIntoView({ block: "start" }); renderAds(); setTimeout(() => $("#adLinkCamp")?.scrollIntoView({ block: "center" }), 50); return true; }
            case "ad-del": {
                const c = (D.camps || []).find((x) => x.id === d.adId);
                if (!c) return true;
                const n = adOrdersOf(c.utm_campaign).length;
                if (!(await askConfirm(`حذف حملة «${c.name}»؟ تُحذف بياناتها المسجّلة فقط${n ? `، أما طلباتها (${n}) فتبقى كما هي بدون ربط بحملة` : ""}.`))) return true;
                const { error } = await sb.from("ad_campaigns").delete().eq("id", c.id);
                if (error) { toast("تعذر الحذف"); return true; }
                D.camps = D.camps.filter((x) => x.id !== c.id);
                logAdmin("حذف حملة إعلانية", c.name, "");
                renderAds();
                return true;
            }
            case "ad-xlsx": adExport("xlsx"); return true;
            case "ad-csv": adExport(d.adK); return true;
            case "ad-pdf": adExport("pdf"); return true;
            default: return false;
        }
    }

    // ---------- reviews ----------

    async function loadReviews() {
        const { data, error } = await sb.from("reviews").select("*").order("created_at", { ascending: false }).limit(500);
        if (error) throw error;
        A.reviews = data || [];
        A.reviewsLoaded = true;
    }

    async function renderReviews() {
        const body = $("#ordersBody");
        if (!body) return;
        if (!A.reviewsLoaded) {
            body.innerHTML = `<div class="adm-loading">جاري تحميل التقييمات...</div>`;
            try { await loadReviews(); } catch { body.innerHTML = `<div class="adm-empty">تعذر تحميل التقييمات. تأكد من الإنترنت.</div>`; return; }
            if (A.book !== "reviews") return;
        }
        const productName = (id) => {
            const p = (A.server ? A.server.products : []).find((x) => x.id === id);
            return p ? ATHR.productLabel(p, cfg()) : "";
        };
        const order = { pending: 0, approved: 1, rejected: 2 };
        const list = A.reviews.slice().sort((a, b) => (order[a.status] - order[b.status]) || String(b.created_at).localeCompare(String(a.created_at)));
        const label = { pending: "بانتظار موافقتك", approved: "ظاهر في المتجر", rejected: "مخفي" };
        body.innerHTML = `<p class="adm-note">التقييمات التي يرسلها الزبائن من صفحة «قيّم تجربتك» تظهر هنا، ولا تظهر في المتجر حتى توافق عليها. أرسل رابط التقييم للزبون من زر «اطلب تقييم» في بطاقة الطلب بعد التسليم.</p>`
            + (list.length ? list.map((r) => `<article class="oc rv ${r.status}">
                <header class="oc-head">
                    <div><b>${esc(r.name)}</b> <span class="stars-txt" aria-label="${r.rating} من 5">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</span></div>
                    <span class="tag">${label[r.status] || r.status}</span>
                </header>
                <p class="rv-text">${esc(r.text)}</p>
                <p class="adm-muted oc-when">${r.verified ? `<b class="rv-ok">✓ مشتري موثّق</b> · ` : ""}${r.product_id ? `${esc(productName(r.product_id) || "منتج محذوف")} · ` : "تقييم عام للمتجر · "}${r.order_no ? `طلب ${esc(r.order_no)} · ` : ""}${esc(ATHR.muscatParts(r.created_at).date)}</p>
                <div class="oc-actions">
                    ${r.status !== "approved" ? `<button type="button" class="ab-mini ok" data-review-set="${esc(r.id)}" data-value="approved">إظهار في المتجر</button>` : ""}
                    ${r.status !== "rejected" ? `<button type="button" class="ab-mini" data-review-set="${esc(r.id)}" data-value="rejected">إخفاء</button>` : ""}
                    <button type="button" class="ab-mini danger" data-review-del="${esc(r.id)}">حذف</button>
                </div>
            </article>`).join("") : `<div class="adm-empty">لا توجد تقييمات بعد.</div>`);
    }

    async function setReviewStatus(id, status) {
        const r = A.reviews.find((x) => x.id === id);
        if (!r) return;
        const { error } = await sb.from("reviews").update({ status }).eq("id", id);
        if (error) { toast("تعذر الحفظ. تأكد من الإنترنت."); return; }
        r.status = status;
        toast(status === "approved" ? "ظهر التقييم في المتجر" : "أُخفي التقييم");
        renderBook();
        ATHR.store.reload().catch(() => {});
    }

    async function deleteReview(id) {
        if (!confirm("حذف هذا التقييم نهائياً؟")) return;
        const { error } = await sb.from("reviews").delete().eq("id", id);
        if (error) { toast("تعذر الحذف."); return; }
        A.reviews = A.reviews.filter((x) => x.id !== id);
        toast("حُذف التقييم");
        renderBook();
        ATHR.store.reload().catch(() => {});
    }

    function reviewRequestText(o) {
        const first = (o.items || []).find((it) => it.id);
        const p = first && A.server ? A.server.products.find((x) => x.id === first.id) : null;
        const query = [`o=${encodeURIComponent(o.order_no)}`, p && p.slug ? `p=${encodeURIComponent(p.slug)}` : ""].filter(Boolean).join("&");
        const link = siteLink(ATHR.url.page("review", query));
        return ATHR.fill(cfg().sales.review_request_msg, cfg(), { client: (o.customer_name || "").split(" ")[0], link });
    }

    // =====================================================
    // لوحة المؤشرات: أرقام حقيقية من الطلبات والمنتجات والمصاريف المسجّلة فقط
    // أي رقم غير موجود في بيانات المتجر يظهر «غير متوفر» بدل التقدير
    // =====================================================

    const DASH_PERIODS = [["today", "اليوم"], ["7", "آخر 7 أيام"], ["30", "آخر 30 يوم"], ["month", "هذا الشهر"], ["prev", "الشهر السابق"], ["custom", "فترة مخصصة"]];
    const NA = `<span class="dash-na">غير متوفر</span>`;
    const dayAdd = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
    const dayDiff = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);
    const dayLabel = (day) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;

    function dashState() {
        if (!A.dash) A.dash = { p: "7", from: "", to: "", metric: "sales", stats: null, log: null };
        return A.dash;
    }

    function dashRange() {
        const D = dashState();
        const today = muscatDay();
        let from = today;
        let to = today;
        if (D.p === "7") from = dayAdd(today, -6);
        else if (D.p === "30") from = dayAdd(today, -29);
        else if (D.p === "month") from = `${today.slice(0, 7)}-01`;
        else if (D.p === "prev") {
            const m = addMonths(today.slice(0, 7), -1);
            from = `${m}-01`;
            to = dayAdd(`${addMonths(m, 1)}-01`, -1);
        } else if (D.p === "custom") {
            from = D.from || dayAdd(today, -29);
            to = D.to || today;
            if (from > to) [from, to] = [to, from];
            if (to > today) to = today;
            if (dayDiff(from, to) > 365) from = dayAdd(to, -365);
        }
        const len = dayDiff(from, to) + 1;
        return { from, to, len, pFrom: dayAdd(from, -len), pTo: dayAdd(from, -1) };
    }

    const orderDay = (o) => muscatDay(orderTime(o));
    const inDays = (from, to) => liveOrders().filter((o) => { const d = orderDay(o); return d >= from && d <= to; });

    function dashAgg(list) {
        const a = { n: list.length, sales: 0, delivery: 0, discount: 0, gifts: 0, new: 0, preparing: 0, delivered: 0 };
        list.forEach((o) => {
            a.sales += Number(o.total || 0);
            a.delivery += Number(o.delivery_price || 0);
            a.discount += Number(o.discount || 0) + Number(o.coupon_discount || 0);
            if (o.gift) a.gifts++;
            if (a[o.status] !== undefined) a[o.status]++;
        });
        a.sales = r3(a.sales);
        a.delivery = r3(a.delivery);
        a.discount = r3(a.discount);
        a.avg = a.n ? r3(a.sales / a.n) : 0;
        return a;
    }

    // نسبة التغير مقابل الفترة السابقة. لو ما فيه رقم سابق نقول ذلك بدل نسبة وهمية.
    function dashDelta(cur, prev) {
        if (!prev) return cur ? `<small class="dash-d">لا توجد فترة سابقة للمقارنة</small>` : "";
        const p = Math.round(((cur - prev) / prev) * 1000) / 10;
        if (p === 0) return `<small class="dash-d">مثل الفترة السابقة</small>`;
        return `<small class="dash-d ${p > 0 ? "up" : "down"}">${p > 0 ? "▲" : "▼"} ${Math.abs(p)}% عن السابقة</small>`;
    }

    function dashSold(list) {
        const map = new Map();
        list.forEach((o) => (o.items || []).forEach((it) => {
            const key = it.id || it.label || it.name;
            if (!key) return;
            const cur = map.get(key) || { id: it.id || "", name: it.label || it.name || "", qty: 0, total: 0 };
            cur.qty += Number(it.qty) || 0;
            cur.total += Number(it.total) || 0;
            map.set(key, cur);
        }));
        return map;
    }

    function dashChart(range, cur, prev, metric) {
        const step = range.len > 62 ? 7 : 1;
        const count = Math.ceil(range.len / step);
        const bucket = (list, from) => {
            const arr = new Array(count).fill(0);
            list.forEach((o) => {
                const i = Math.floor(dayDiff(from, orderDay(o)) / step);
                if (i >= 0 && i < count) arr[i] += metric === "sales" ? Number(o.total || 0) : 1;
            });
            return arr;
        };
        const a = bucket(cur, range.from);
        const b = bucket(prev, range.pFrom);
        const max = Math.max(1, ...a, ...b);
        const W = 340, H = 176, padL = 6, padR = 36, padT = 14, padB = 26;
        const plotW = W - padL - padR, plotH = H - padT - padB;
        const gw = plotW / count;
        const bw = Math.max(2, Math.min(18, gw - 2));
        const y = (v) => padT + plotH - (v / max) * plotH;
        const fmt = (v) => (metric === "sales" ? (v >= 1000 ? `${Math.round(v / 100) / 10}K` : String(Math.round(v * 10) / 10)) : String(Math.round(v)));
        const bars = a.map((v, i) => {
            const x = W - padR - (i + 1) * gw + (gw - bw) / 2; // الأقدم يمين والأحدث يسار
            const day = dayAdd(range.from, i * step);
            const label = metric === "sales" ? money(v) : ordersAr(v);
            const pv = b[i];
            return `<g><title>${dayLabel(day)}: ${esc(label)}</title>
                ${pv > 0 ? `<rect class="dc-prev" x="${x}" y="${y(pv)}" width="${bw}" height="${padT + plotH - y(pv)}" rx="2"/>` : ""}
                ${v > 0 ? `<rect class="dc-cur" x="${x + bw * 0.15}" y="${y(v)}" width="${bw * 0.7}" height="${padT + plotH - y(v)}" rx="2"/>` : ""}</g>`;
        }).join("");
        const grid = [0, max / 2, max].map((v) => `<line class="dc-g" x1="${padL}" x2="${W - padR}" y1="${y(v)}" y2="${y(v)}"/><text class="dc-t" x="${W - padR + 4}" y="${y(v) + 3.5}">${fmt(v)}</text>`).join("");
        const first = `<text class="dc-t" x="${W - padR}" y="${H - 8}" text-anchor="end">${dayLabel(range.from)}</text>`;
        const last = `<text class="dc-t" x="${padL}" y="${H - 8}" text-anchor="start">${dayLabel(range.to)}</text>`;
        const total = (arr) => arr.reduce((s, v) => s + v, 0);
        return { svg: `<svg viewBox="0 0 ${W} ${H}" class="dash-svg" role="img" aria-label="${metric === "sales" ? "المبيعات" : "عدد الطلبات"} ${step === 7 ? "أسبوعياً" : "يومياً"}">${grid}${bars}${first}${last}</svg>`, step, curTotal: total(a), prevTotal: total(b) };
    }

    function dashExpenses(range) {
        const f = finState();
        if (!f.loaded) return null;
        const out = [];
        for (let m = range.from.slice(0, 7); m <= range.to.slice(0, 7); m = addMonths(m, 1)) {
            expensesIn(m).forEach((x) => { if (x.shown >= range.from && x.shown <= range.to) out.push(x); });
        }
        return out;
    }

    function renderDash() {
        const body = $("#ordersBody");
        if (!body || A.book !== "dash") return;
        const D = dashState();
        const range = dashRange();
        const cur = inDays(range.from, range.to);
        const prev = inDays(range.pFrom, range.pTo);
        const a = dashAgg(cur);
        const b = dashAgg(prev);
        const sold = dashSold(cur);
        const prods = (A.draft ? A.draft.products : []).filter((p) => p.is_visible !== false);
        const top = Array.from(sold.values()).sort((x, y2) => y2.qty - x.qty).slice(0, 6);
        const worst = prods.map((p) => ({ name: p.name, qty: sold.has(p.id) ? sold.get(p.id).qty : 0 })).sort((x, y2) => x.qty - y2.qty || String(x.name).localeCompare(String(y2.name), "ar")).slice(0, 6);
        const tracked = prods.filter((p) => ATHR.stockOf(p) !== null);
        const low = lowStockProducts().sort((x, y2) => ATHR.stockOf(x) - ATHR.stockOf(y2));
        const chart = dashChart(range, cur, prev, D.metric);
        const oldest = A.orders.length ? orderDay(A.orders[A.orders.length - 1]) : "";
        const partial = A.orders.length >= 1000 && oldest && range.pFrom < oldest;
        const exps = dashExpenses(range);
        const f = finState();
        if (!f.loaded && !f.loading) loadFinance().then(() => { if (A.book === "dash" && A.view === "orders") renderDash(); }).catch(() => {});
        const catSum = (k) => (exps ? r3(exps.filter((x) => x.c === k).reduce((s, x) => s + Number(x.a || 0), 0)) : 0);
        const expTotal = exps ? r3(exps.reduce((s, x) => s + Number(x.a || 0), 0)) : 0;
        const stockCost = catSum("stock");
        const adsCost = catSum("ads");
        const otherCost = r3(expTotal - stockCost - adsCost);
        const net = exps && expTotal > 0 ? r3(a.sales - expTotal) : null;
        const kpi = (label, val, extra = "", cls = "") => `<div class="dash-k ${cls}"><small>${label}</small><b>${val}</b>${extra}</div>`;
        const rangeText = range.len === 1 ? dayLabel(range.from) : `${dayLabel(range.from)} ← ${dayLabel(range.to)}`;
        const row = (name, qty, extra = "") => `<li><span>${esc(name)}</span><b>${qty}</b>${extra}</li>`;
        const finRow = (label, val, hint = "") => `<li><span>${label}${hint ? `<small>${hint}</small>` : ""}</span><b>${val}</b></li>`;

        body.innerHTML = `
            <div class="dash">
                <div class="seg dash-periods" role="group" aria-label="الفترة">${DASH_PERIODS.map(([v, l]) => `<button type="button" data-dash-p="${v}" aria-pressed="${D.p === v}">${l}</button>`).join("")}</div>
                ${D.p === "custom" ? `<div class="dash-custom"><label class="af"><span>من</span><input class="ai" type="date" id="dashFrom" value="${range.from}" max="${muscatDay()}"></label><label class="af"><span>إلى</span><input class="ai" type="date" id="dashTo" value="${range.to}" max="${muscatDay()}"></label></div>` : ""}
                <p class="adm-muted dash-range">الفترة: <b>${rangeText}</b> (${range.len} ${range.len === 1 ? "يوم" : "يوم"}) · تُقارن بـ ${dayLabel(range.pFrom)} ← ${dayLabel(range.pTo)}</p>
                ${partial ? `<p class="adm-note-warn">تنبيه: الدفتر يحمّل آخر 1000 طلب فقط، فقد لا تشمل مقارنة الفترة السابقة كل الطلبات.</p>` : ""}

                <section class="dash-grid">
                    ${kpi("إجمالي المبيعات", money(a.sales), dashDelta(a.sales, b.sales), "main")}
                    ${kpi("عدد الطلبات", a.n, dashDelta(a.n, b.n))}
                    ${kpi("متوسط قيمة الطلب", a.n ? money(a.avg) : NA, a.n ? dashDelta(a.avg, b.avg) : "")}
                    ${kpi("طلبات جديدة", a.new, `<small class="dash-d">بانتظار التجهيز</small>`, a.new ? "hot" : "")}
                    ${kpi("قيد التجهيز", a.preparing)}
                    ${kpi("مكتملة (تم التسليم)", a.delivered)}
                    ${kpi("ملغية", NA, `<small class="dash-d">النظام لا يسجّل حالة إلغاء</small>`)}
                </section>

                <section class="adm-card">
                    <div class="dash-h"><h2>الرسم البياني</h2>
                        <div class="seg" role="group" aria-label="المقياس">${[["sales", "المبيعات"], ["orders", "الطلبات"]].map(([v, l]) => `<button type="button" data-dash-m="${v}" aria-pressed="${D.metric === v}">${l}</button>`).join("")}</div></div>
                    ${chart.svg}
                    <p class="dash-leg"><i class="dc-cur-k"></i> الفترة الحالية${chart.step === 7 ? " (كل عمود أسبوع)" : ""} <i class="dc-prev-k"></i> الفترة السابقة (بنفس الترتيب)</p>
                    <p class="adm-muted">${D.metric === "sales" ? `${money(chart.curTotal)} مقابل ${money(chart.prevTotal)}` : `${ordersAr(chart.curTotal)} مقابل ${ordersAr(chart.prevTotal)}`} في الفترة السابقة.</p>
                </section>

                <section class="adm-card">
                    <h2>المنتجات</h2>
                    <h3 class="dash-h3">الأكثر مبيعاً</h3>
                    ${top.length ? `<ol class="dash-list">${top.map((t) => row(t.name, `${piecesAr(t.qty)}`, `<small>${money(t.total)}</small>`)).join("")}</ol>` : `<p class="adm-muted">لا توجد مبيعات في هذه الفترة.</p>`}
                    <h3 class="dash-h3">الأقل مبيعاً (المعروضة في المتجر)</h3>
                    ${worst.length ? `<ol class="dash-list">${worst.map((t) => row(t.name, t.qty ? piecesAr(t.qty) : "لم يُبع")).join("")}</ol>` : `<p class="adm-muted">لا توجد منتجات معروضة.</p>`}
                    <h3 class="dash-h3">المخزون</h3>
                    ${tracked.length ? (low.length ? `<ol class="dash-list">${low.slice(0, 8).map((p) => row(p.name, ATHR.stockOf(p) <= 0 ? "نفد" : `باقي ${ATHR.stockOf(p)}`)).join("")}</ol><p class="adm-muted">حد التنبيه: ${Number(cfg().sales.low_stock) || 0} قطع (تتغير من «المبيعات»).</p>` : `<p class="adm-muted">لا يوجد منتج قرب ينفد (${tracked.length} منتج بمخزون مُتابَع).</p>`) : `<p class="adm-muted">لا يوجد منتج مفعّل له تتبع مخزون، لذلك لا تتوفر أرقام مخزون. فعّل «تتبع المخزون» للمنتج من تعديل المنتج.</p>`}
                </section>

                <section class="adm-card" id="dashTraffic"><h2>الزيارات والتحويل</h2><p class="adm-muted">جاري التحميل...</p></section>

                <section class="adm-card dash-fin">
                    <h2>التقرير المالي <small class="adm-muted">منفصل · المبيعات ليست ربحاً</small></h2>
                    <ul class="dash-list fin">
                        ${finRow("إجمالي المبيعات", money(a.sales), "بعد الخصم، شامل رسوم التوصيل")}
                        ${finRow("الخصومات الممنوحة", a.discount ? `- ${money(a.discount)}` : money(0), "مأخوذة من الطلبات")}
                        ${finRow("رسوم التوصيل المحصّلة", money(a.delivery))}
                        ${finRow("المبيعات بدون التوصيل", money(r3(a.sales - a.delivery)))}
                        ${finRow("تكلفة المنتجات", !f.loaded ? (f.loading ? "..." : NA) : stockCost ? money(stockCost) : NA, stockCost ? "من مصاريف «بضاعة وطباعة»" : "لم تُسجَّل تكلفة بضاعة في هذه الفترة")}
                        ${finRow("تكلفة التسويق", !f.loaded ? (f.loading ? "..." : NA) : adsCost ? money(adsCost) : NA, adsCost ? "من مصاريف «إعلانات»" : "لم تُدخل تكلفة إعلانات")}
                        ${finRow("مصاريف أخرى", f.loaded ? money(otherCost) : NA)}
                        ${finRow("<b>الربح الصافي التقديري</b>", net === null ? NA : `<span class="${net < 0 ? "neg" : "pos"}">${signMoney(net)}</span>`, net === null ? "يحتاج مصاريف مسجّلة في هذه الفترة" : "المبيعات − المصاريف المسجّلة")}
                    </ul>
                    <p class="adm-muted">الربح تقديري ويعتمد على المصاريف التي سجّلتها في «المبيعات والمصاريف». ${f.err ? "تعذر تحميل المصاريف الآن." : ""}</p>
                </section>

                <section class="adm-card" id="dashLog"><h2>سجل العمليات</h2><p class="adm-muted">جاري التحميل...</p></section>
            </div>`;
        dashTraffic(range, a);
        dashLoadLog();
    }

    async function dashTraffic(range, a) {
        const el = $("#dashTraffic");
        if (!el) return;
        let rows = [];
        try {
            const { data, error } = await sb.from("stats_daily").select("day,key,n").gte("day", range.from).lte("day", range.to).limit(5000);
            if (error) throw error;
            rows = data || [];
        } catch {
            el.innerHTML = `<h2>الزيارات والتحويل</h2><p class="adm-muted">تعذر تحميل أرقام الزيارات الآن.</p>`;
            return;
        }
        if (A.book !== "dash" || !$("#dashTraffic")) return;
        const sum = (k) => rows.filter((r) => r.key === k).reduce((s, r) => s + Number(r.n || 0), 0);
        const visits = sum("visit");
        const adds = sum("add");
        const checkouts = sum("checkout");
        const web = inDays(range.from, range.to).filter((o) => o.source === "web");
        const pct = (x, y2) => (y2 > 0 ? `${Math.round((x / y2) * 1000) / 10}%` : NA);
        const ch = Object.keys(CH_NAMES).map((k) => ({ k, v: sum(`visit:${k}`), o: web.filter((x) => (x.channel || "direct") === k).length })).filter((c) => c.v || c.o).sort((x, y2) => y2.v - x.v || y2.o - x.o);
        el.innerHTML = `<h2>الزيارات والتحويل</h2>
            ${visits || web.length ? `<div class="dash-grid sm">
                <div class="dash-k"><small>الزيارات</small><b>${visits || NA}</b></div>
                <div class="dash-k"><small>أضافوا للسلة</small><b>${adds || NA}</b></div>
                <div class="dash-k"><small>بدأوا الطلب</small><b>${checkouts || NA}</b></div>
                <div class="dash-k"><small>طلبات من المتجر</small><b>${web.length}</b></div>
                <div class="dash-k"><small>نسبة التحويل</small><b>${pct(web.length, visits)}</b></div>
            </div>
            ${ch.length ? `<table class="adm-table"><thead><tr><th>المصدر</th><th>زيارات</th><th>طلبات</th></tr></thead><tbody>${ch.map((c) => `<tr><td>${esc(chName(c.k))}</td><td>${c.v}</td><td>${c.o}</td></tr>`).join("")}</tbody></table>` : ""}`
        : `<p class="adm-muted">لا توجد زيارات مسجّلة في هذه الفترة، فنسبة التحويل ${NA}.</p>`}`;
    }

    // سجل العمليات: يُحفظ في جدول admin_log (للمدير فقط)
    async function logAdmin(action, target, detail) {
        try {
            const { data } = await sb.auth.getSession();
            const actor = data && data.session && data.session.user ? data.session.user.email : "";
            await sb.from("admin_log").insert({ actor, action, target: target || null, detail: detail || null });
            if (A.dash) A.dash.log = null;
        } catch { /* السجل اختياري ولا يوقف العملية */ }
    }

    async function dashLoadLog() {
        const el = $("#dashLog");
        if (!el) return;
        let rows = [];
        try {
            const { data, error } = await sb.from("admin_log").select("at,actor,action,target,detail").order("at", { ascending: false }).limit(30);
            if (error) throw error;
            rows = data || [];
        } catch {
            el.innerHTML = `<h2>سجل العمليات</h2><p class="adm-muted">تعذر تحميل السجل الآن.</p>`;
            return;
        }
        if (!$("#dashLog")) return;
        el.innerHTML = `<h2>سجل العمليات <small class="adm-muted">آخر ${rows.length || 0}</small></h2>${rows.length ? `<ul class="dash-list log">${rows.map((r) => { const w = ATHR.muscatParts(r.at); return `<li><span>${esc(r.action)}${r.target ? ` · <b dir="ltr">${esc(r.target)}</b>` : ""}${r.detail ? `<small>${esc(r.detail)}</small>` : ""}</span><small>${esc(w.date)} ${esc(w.time)}</small></li>`; }).join("")}</ul>` : `<p class="adm-muted">لا توجد عمليات مسجّلة بعد. تظهر هنا تغييرات الطلبات المهمة من الآن.</p>`}`;
    }

    // طباعة تفاصيل الطلب (بدون ملاحظاتك الخاصة)
    function printOrder(o) {
        const w = window.open("", "_blank");
        if (!w) { toast("اسمح بالنوافذ المنبثقة ثم أعد المحاولة"); return; }
        const when = ATHR.muscatParts(o.ordered_at);
        const items = Array.isArray(o.items) && o.items.length
            ? o.items.map((it) => `<tr><td>${esc(it.label || it.name)}</td><td>${Number(it.qty) || 0}</td><td>${money(it.price)}</td><td>${money(it.total)}</td></tr>`).join("")
            : itemsList(o).map((l) => `<tr><td colspan="4">${esc(l.replace(/^•\s*/, ""))}</td></tr>`).join("");
        const line = (l, v) => (v ? `<tr><th>${l}</th><td colspan="3">${v}</td></tr>` : "");
        const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(o.order_no)}</title><style>
            body{font-family:system-ui,"Segoe UI",Tahoma,sans-serif;margin:24px;color:#111;font-size:15px}
            h1{font-size:20px;margin:0 0 4px}small{color:#555}table{width:100%;border-collapse:collapse;margin:12px 0}
            th,td{border:1px solid #bbb;padding:7px 9px;text-align:right;vertical-align:top}th{background:#f1f1f1;width:28%}
            .items th{width:auto}.tot td{font-weight:700}@media print{button{display:none}}</style></head><body>
            <h1>${esc(ATHR.storeName(cfg()))} — طلب <span dir="ltr">${esc(o.order_no)}</span></h1>
            <small>${esc(when.day)} ${esc(when.date)} — ${esc(when.time)}</small>
            <table>${line("العميل", esc(o.customer_name || ""))}${line("الهاتف", o.phone ? `<span dir="ltr">${esc(ATHR.phoneText(o.phone, o.country))}</span>` : "")}
            ${line("العنوان", esc([o.governorate, o.wilaya].filter(Boolean).join(" — ") + (o.office ? ` — المكتب: ${o.office}` : o.address ? ` — ${o.address}` : "")))}
            ${line("التوصيل", esc(o.delivery_name || ""))}${line("الدفع", esc(o.payment_name || ""))}
            ${o.gift ? line("هدية إلى", esc([o.gift_name, o.gift_phone].filter(Boolean).join(" — "))) + line("رسالة الهدية", esc(o.gift_message || "")) : ""}
            ${line("ملاحظة العميل", esc(o.notes || ""))}</table>
            <table class="items"><thead><tr><th>المنتج</th><th>الكمية</th><th>السعر</th><th>المجموع</th></tr></thead><tbody>${items}</tbody>
            <tfoot>${Number(o.discount) > 0 ? `<tr><td colspan="3">الخصم</td><td>- ${money(o.discount)}</td></tr>` : ""}
            ${Number(o.coupon_discount) > 0 ? `<tr><td colspan="3">كود ${esc(o.coupon || "")}</td><td>- ${money(o.coupon_discount)}</td></tr>` : ""}
            <tr><td colspan="3">رسوم التوصيل</td><td>${Number(o.delivery_price) > 0 ? money(o.delivery_price) : "مجاني"}</td></tr>
            <tr class="tot"><td colspan="3">الإجمالي النهائي</td><td>${money(o.total)}</td></tr></tfoot></table>
            <button onclick="window.print()">طباعة</button></body></html>`;
        w.document.open();
        w.document.write(html);
        w.document.close();
        w.focus();
        setTimeout(() => { try { w.print(); } catch { /* المستخدم يطبع يدوياً */ } }, 350);
    }

    // ---------- performance ----------

    // مقارنة قبل/بعد تحسين التحويل ومتوسط الطلب (بتاريخ نشره). الأرقام فعلية من الجدولين، والفترة القصيرة تُقرأ بحذر.
    const CRO_DATE = "2026-12-17";
    async function cvCompareHTML(pct) {
        try {
            const { data, error } = await sb.from("stats_daily").select("day,key,n").limit(5000);
            if (error) throw error;
            const rows = data || [];
            const period = (test) => {
                const sum = (k) => rows.filter((r) => r.key === k && test(String(r.day))).reduce((a, r) => a + Number(r.n || 0), 0);
                const days = new Set(rows.filter((r) => r.key === "visit" && test(String(r.day))).map((r) => r.day)).size;
                const orders = A.orders.filter((o) => !o.hidden && o.source === "web" && test(muscatDay(new Date(o.ordered_at).getTime())));
                const rev = orders.reduce((a, o) => a + Number(o.total || 0), 0);
                const units = orders.reduce((a, o) => a + (o.items || []).reduce((b, it) => b + (Number(it.qty) || 0), 0), 0);
                const multi = orders.filter((o) => (o.items || []).reduce((b, it) => b + (Number(it.qty) || 0), 0) >= 2).length;
                return { days, visits: sum("visit"), views: sum("view"), adds: sum("add"), checkouts: sum("checkout"), n: orders.length, aov: orders.length ? rev / orders.length : null, upo: orders.length ? units / orders.length : null, multi: orders.length ? multi / orders.length : null };
            };
            const before = period((d) => d < CRO_DATE), after = period((d) => d >= CRO_DATE);
            const f = (x, d = 1) => (x === null || x === undefined ? "غير متوفر" : (Math.round(x * 10 ** d) / 10 ** d).toString());
            const line = (label, b, a) => `<tr><td>${label}</td><td>${b}</td><td>${a}</td></tr>`;
            const note = after.days < 7 ? `<p class="adm-note">فترة «بعد» قصيرة (${after.days} يوم زيارات) وعدد طلباتها ${after.n}. لا تحكم على التحسين قبل ما تتجمع أسبوعين على الأقل وعدد طلبات كافٍ.</p>` : "";
            return `<section class="adm-card">
                <h2>قبل التحسين وبعده</h2>
                <p class="adm-muted">«قبل»: كل المدة السابقة لـ ${CRO_DATE}. «بعد»: من ${CRO_DATE}. أرقام فعلية فقط، والتغيّر قد لا يكون سببه التحسين وحده (إعلانات ومواسم).</p>
                <table class="adm-table"><thead><tr><th>المؤشر</th><th>قبل</th><th>بعد</th></tr></thead><tbody>
                    ${line("أيام فيها زيارات", before.days, after.days)}
                    ${line("زائر ← صفحة منتج", pct(before.views, before.visits), pct(after.views, after.visits))}
                    ${line("منتج ← إضافة للسلة", pct(before.adds, before.views), pct(after.adds, after.views))}
                    ${line("إضافة ← بدء الطلب", pct(before.checkouts, before.adds), pct(after.checkouts, after.adds))}
                    ${line("بدء الطلب ← طلب فعلي", pct(before.n, before.checkouts), pct(after.n, after.checkouts))}
                    ${line("زائر ← طلب (معدل التحويل)", pct(before.n, before.visits), pct(after.n, after.visits))}
                    ${line("الطلبات الفعلية", before.n, after.n)}
                    ${line("متوسط قيمة الطلب", before.aov === null ? "غير متوفر" : money(before.aov), after.aov === null ? "غير متوفر" : money(after.aov))}
                    ${line("متوسط القطع في الطلب", f(before.upo, 2), f(after.upo, 2))}
                    ${line("طلبات فيها قطعتان فأكثر", before.multi === null ? "غير متوفر" : pct(before.multi, 1), after.multi === null ? "غير متوفر" : pct(after.multi, 1))}
                </tbody></table>
                ${note}
                <p class="adm-muted">ملاحظة: عدّاد «طلب» في الإحصاءات يعدّ الجلسات وقد يزيد عن الطلبات الفعلية، لذا نعتمد جدول الطلبات الفعلي في المقارنة.</p>
            </section>`;
        } catch { return ""; }
    }

    async function renderStats() {
        const body = $("#ordersBody");
        if (!body) return;
        const days = A.statsDays;
        const since = new Date(Date.now() - (days - 1) * 864e5 + 4 * 3600e3).toISOString().slice(0, 10);
        body.innerHTML = `<div class="adm-loading">جاري حساب الأداء...</div>`;
        let rows = [];
        try {
            const { data, error } = await sb.from("stats_daily").select("day,key,n").gte("day", since).limit(5000);
            if (error) throw error;
            rows = data || [];
        } catch {
            body.innerHTML = `<div class="adm-empty">تعذر تحميل الأرقام. تأكد من الإنترنت.</div>`;
            return;
        }
        if (A.book !== "stats" || A.statsDays !== days) return;
        const sum = (key) => rows.filter((r) => r.key === key).reduce((s2, r) => s2 + Number(r.n || 0), 0);
        const visits = sum("visit");
        const views = sum("view");
        const adds = sum("add");
        const checkouts = sum("checkout");
        const sinceTime = new Date(`${since}T00:00:00+04:00`).getTime();
        const inRange = A.orders.filter((o) => !o.hidden && new Date(o.ordered_at).getTime() >= sinceTime);
        const web = inRange.filter((o) => o.source === "web");
        const revenue = (list) => list.reduce((s2, o) => s2 + Number(o.total || 0), 0);
        const aov = (list) => (list.length ? revenue(list) / list.length : 0);
        const pct = (a, b) => (b > 0 ? `${Math.round((a / b) * 1000) / 10}%` : "—");
        const step = (label, n, base) => `<div class="fn-row"><span>${label}</span><div class="fn-bar"><i style="width:${base > 0 ? Math.max(2, Math.round((n / base) * 100)) : 0}%"></i></div><b>${n}</b><small>${base > 0 && n !== base ? pct(n, base) : ""}</small></div>`;

        const EXIT_NAMES = { home: "الصفحة الرئيسية", shop: "التصنيفات والبحث", product: "صفحة منتج", cart: "السلة", checkout: "إتمام الطلب", other: "صفحات أخرى" };
        const exitRows = Object.keys(EXIT_NAMES).map((k) => [k, sum(`exit:${k}`)]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]);
        const exitTotal = exitRows.reduce((s2, x) => s2 + x[1], 0);
        const channels = Object.keys(CHANNELS).map((k) => ({
            k,
            visits: sum(`visit:${k}`),
            orders: web.filter((o) => (o.channel || "direct") === k).length,
            revenue: revenue(web.filter((o) => (o.channel || "direct") === k))
        })).filter((c) => c.visits || c.orders).sort((a, b) => b.visits - a.visits || b.orders - a.orders);

        const counts = new Map();
        inRange.forEach((o) => (o.items || []).forEach((it) => {
            const key = it.label || it.name;
            if (!key) return;
            const cur = counts.get(key) || { qty: 0, total: 0 };
            cur.qty += Number(it.qty) || 0;
            cur.total += Number(it.total) || 0;
            counts.set(key, cur);
        }));
        const top = Array.from(counts.entries()).sort((a, b) => b[1].qty - a[1].qty).slice(0, 8);
        const discounts = web.filter((o) => Number(o.discount) > 0).length;
        const gifts = web.filter((o) => o.gift).length;
        const countries = new Map();
        web.forEach((o) => countries.set(o.country || "OM", (countries.get(o.country || "OM") || 0) + 1));

        body.innerHTML = `
            <div class="seg" role="group" aria-label="المدة">${[[7, "7 أيام"], [30, "30 يوماً"], [90, "90 يوماً"]].map(([d, l]) => `<button type="button" data-days="${d}" aria-pressed="${days === d}">${l}</button>`).join("")}</div>
            <div class="ob-stats">
                <div><small>زيارات</small><b>${visits}</b></div>
                <div><small>طلبات من المتجر</small><b>${web.length}</b></div>
                <div><small>نسبة التحويل</small><b>${pct(web.length, visits)}</b></div>
                <div><small>متوسط قيمة الطلب</small><b>${money(aov(web))}</b></div>
                <div><small>مبيعات المتجر</small><b>${money(revenue(web))}</b></div>
                <div><small>كل الطلبات (مع اليدوية)</small><b>${inRange.length} · ${money(revenue(inRange))}</b></div>
            </div>
            <section class="adm-card">
                <h2>رحلة الزبون</h2>
                <p class="adm-muted">كم زائراً وصل لكل خطوة (مرة واحدة لكل زيارة). أكبر نزول بين خطوتين هو أول ما يستحق التحسين.</p>
                <div class="funnel">
                    ${step("دخل المتجر", visits, visits)}
                    ${step("فتح صفحة منتج", views, visits)}
                    ${step("أضاف للسلة", adds, visits)}
                    ${sum("cart") ? step("فتح السلة", sum("cart"), visits) : ""}
                    ${step("بدأ إتمام الطلب", checkouts, visits)}
                    ${sum("cphone") ? step("كتب رقم جوال صحيح", sum("cphone"), visits) : ""}
                    ${sum("csubmit") ? step("ضغط «تأكيد الطلب»", sum("csubmit"), visits) : ""}
                    ${step("أرسل الطلب", web.length, visits)}
                </div>
                ${sum("cerr") ? `<p class="adm-muted">تعذّر إرسال الطلب بسبب حقل ناقص أو خاطئ: ${sum("cerr")} زيارة.</p>` : ""}
                <p class="adm-muted">المراحل الجديدة (السلة، الجوال، التأكيد) تبدأ بالعدّ من تاريخ نشر التحسين، ولهذا لا تظهر لمدد قبله. «أرسل الطلب» هنا من جدول الطلبات الفعلي.</p>
            </section>
            ${exitRows.length ? `<section class="adm-card">
                <h2>أين يغادر الزائر؟</h2>
                <p class="adm-muted">آخر صفحة كان فيها الزائر قبل إغلاق المتجر دون أن يكمل طلباً (مرة لكل زيارة). يشمل من انتهى غرضه، فاقرأه كمؤشر وليس كحكم.</p>
                <table class="adm-table"><thead><tr><th>الصفحة</th><th>زيارات</th><th>النسبة</th></tr></thead><tbody>
                    ${exitRows.map(([k, n]) => `<tr><td>${EXIT_NAMES[k]}</td><td>${n}</td><td>${pct(n, exitTotal)}</td></tr>`).join("")}
                </tbody></table>
            </section>` : ""}
            ${await cvCompareHTML(pct)}
            <section class="adm-card">
                <h2>من أين يأتي الزبائن؟</h2>
                ${channels.length ? `<table class="adm-table"><thead><tr><th>المصدر</th><th>زيارات</th><th>طلبات</th><th>مبيعات</th></tr></thead><tbody>
                    ${channels.map((c) => `<tr><td>${esc(CHANNELS[c.k])}</td><td>${c.visits}</td><td>${c.orders}</td><td>${money(c.revenue)}</td></tr>`).join("")}
                </tbody></table>` : `<p class="adm-muted">لا توجد زيارات مسجّلة في هذه المدة بعد.</p>`}
                <p class="adm-muted">لتعرف تأثير كل منصة بدقة، أضف في آخر رابط المتجر أو المنتج الذي تنشره <code dir="ltr">?ref=instagram</code> أو <code dir="ltr">?ref=tiktok</code>.</p>
            </section>
            ${reportSections(inRange)}
            <section class="adm-card">
                <h2>الأكثر مبيعاً</h2>
                ${top.length ? `<table class="adm-table"><thead><tr><th>المنتج</th><th>القطع</th><th>المبلغ</th></tr></thead><tbody>
                    ${top.map(([name, c]) => `<tr><td>${esc(name)}</td><td>${c.qty}</td><td>${money(c.total)}</td></tr>`).join("")}
                </tbody></table>` : `<p class="adm-muted">لا توجد طلبات في هذه المدة.</p>`}
                ${web.length ? `<p class="adm-muted">طلبات فيها خصم (كمية أو طقم): ${discounts} من ${web.length} · طلبات هدايا: ${gifts}${countries.size > 1 || !countries.has("OM") ? ` · ${Array.from(countries.entries()).map(([c, n]) => `${countryLabel(c)}: ${n}`).join("، ")}` : ""}</p>` : ""}
            </section>
            <p class="adm-muted">لا تُحسب زياراتك أنت من جهازك المسجّل في اللوحة. الأرقام تقريبية ولا تحفظ أي بيانات شخصية للزوار.</p>`;
    }

    function filteredOrders(status = A.filter.status) {
        const f = { ...A.filter, status };
        const q = f.q.trim().toLowerCase();
        return A.orders.filter((o) => {
            if (f.status === "hidden") { if (!o.hidden) return false; }
            else {
                if (o.hidden) return false;
                if (f.status !== "all" && o.status !== f.status) return false;
            }
            if (f.pay !== "all" && o.payment_type !== f.pay) return false;
            if (f.from || f.to) {
                const day = orderDay(o);
                if (f.from && day < f.from) return false;
                if (f.to && day > f.to) return false;
            }
            if (!q) return true;
            const hay = [o.order_no, o.customer_name, o.phone, o.gift_name, o.gift_phone, o.wilaya, o.governorate, o.address, o.office, o.items_text, countryLabel(o.country),
                ...(o.items || []).map((it) => it.label || it.name)].filter(Boolean).join(" ").toLowerCase();
            return hay.includes(q);
        });
    }

    function waiting(o) {
        if (o.status === "delivered") return "تم التسليم";
        if (o.status === "preparing") return "جاري التجهيز";
        const mins = Math.max(0, Math.round((Date.now() - new Date(o.ordered_at).getTime()) / 60000));
        if (mins < 60) return `منذ ${mins} دقيقة`;
        const hours = Math.round(mins / 60);
        if (hours < 48) return `منذ ${hours} ساعة`;
        return `منذ ${Math.round(hours / 24)} يوم`;
    }

    function itemsList(o) {
        if (o.items_text && o.items_text.trim()) return o.items_text.split("\n").filter(Boolean);
        return (o.items || []).map((it) => `${it.label || it.name} × ${it.qty} = ${money(it.total)}`);
    }

    // قائمة منتجات الطلب مع صورة صغيرة لكل منتج (من قائمة المنتجات الحالية)
    function itemsHtml(o) {
        const hasText = o.items_text && o.items_text.trim();
        const prods = A.server ? A.server.products : [];
        if (hasText || !Array.isArray(o.items)) return itemsList(o).map((l) => `<li>${esc(l.replace(/^•\s*/, ""))}</li>`).join("");
        return o.items.map((it) => {
            const p = prods.find((x) => x.id === it.id);
            const src = p && p.image_url ? ATHR.thumb(p.image_url, "s") || p.image_url : "";
            const img = src ? `<img class="oc-th" src="${esc(src)}" alt="" width="40" height="40" loading="lazy" decoding="async">` : `<span class="oc-th empty"></span>`;
            return `<li class="oc-it">${img}<span>${esc(`${it.label || it.name} × ${it.qty} = ${money(it.total)}`)}</span></li>`;
        }).join("");
    }

    function renderOrdersList() {
        const body = $("#ordersBody");
        if (!body) return;
        // رقم فوق كل حالة: بنفس الفلترة اللي تعرضها الحالة (مع البحث والتاريخ وطريقة الدفع)
        $$(".seg [data-status]").forEach((b) => {
            b.setAttribute("aria-pressed", String(b.dataset.status === A.filter.status));
            const n = b.querySelector(".seg-n");
            if (!n) return;
            const count = filteredOrders(b.dataset.status).length;
            n.textContent = count;
            n.classList.toggle("is-zero", !count);
        });
        const list = filteredOrders();
        const sum = (arr) => arr.reduce((s, o) => s + Number(o.total || 0), 0);
        const bank = list.filter((o) => o.payment_type === "bank");
        const cod = list.filter((o) => o.payment_type === "cod");

        const stats = `<div class="ob-stats">
            <div><small>عدد الطلبات</small><b>${list.length}</b></div>
            <div><small>المجموع</small><b>${money(sum(list))}</b></div>
            ${bank.length && cod.length ? `<div><small>تحويل بنكي</small><b>${money(sum(bank))}</b></div><div><small>عند الاستلام</small><b>${money(sum(cod))}</b></div>` : ""}
        </div>`;

        if (!list.length) {
            body.innerHTML = stats + `<div class="adm-empty">${A.orders.length ? "لا توجد طلبات مطابقة." : "لا توجد طلبات بعد. أي طلب يرسله الزبون من المتجر يظهر هنا تلقائياً، ويمكنك أيضاً لصق رسالة طلب من واتساب."}</div>`;
            return;
        }

        body.innerHTML = stats + `<div class="cust-actions"><button class="ab-mini" type="button" data-a="xlsx-orders">⬇️ تنزيل الطلبات Excel (${list.length})</button></div>` + list.map((o) => {
            const when = ATHR.muscatParts(o.ordered_at);
            return `<article class="oc${o.status === "new" ? " is-new" : ""}${o.status === "delivered" ? " delivered" : o.status === "preparing" ? " preparing" : ""}${o.hidden ? " is-hidden" : ""}">
                <header class="oc-head">
                    <div><b dir="ltr">${esc(o.order_no)}</b> <span class="tag${o.channel === "wa_agent" ? " wa" : ""}">${o.source === "web" ? "من المتجر" : o.source === "paste" ? "من واتساب" : o.channel === "wa_agent" ? "🤖 من وكيل واتساب" : "يدوي"}</span>${o.source === "web" && o.channel && o.channel !== "direct" ? ` <span class="tag ch">عبر ${esc(CHANNELS[o.channel] || o.channel)}</span>` : ""}${o.gift ? ` <span class="tag gift">🎁 هدية</span>` : ""}${o.coupon ? ` <span class="tag cp" dir="ltr">🎟️ ${esc(o.coupon)}</span>` : ""}</div>
                    <span class="oc-wait${o.status === "new" ? " new" : o.status === "preparing" ? " preparing" : ""}">${esc(waiting(o))}</span>
                </header>
                <p class="adm-muted oc-when">${esc(when.day)} ${esc(when.date)} — ${esc(when.time)}</p>
                <div class="oc-cust">
                    ${giftTo(o) ? `<small class="adm-muted">صاحب الهدية</small>` : ""}
                    ${o.customer_name ? `<b>${esc(o.customer_name)}</b>` : ""}
                    ${o.phone ? (o.customer_name ? `<span dir="ltr">${esc(ATHR.phoneText(o.phone, o.country))}</span>` : `<b dir="ltr">${esc(ATHR.phoneText(o.phone, o.country))}</b>`) : o.customer_name ? "" : `<b>بدون رقم</b>`}
                    ${giftTo(o) ? `</div><div class="oc-cust oc-gift"><small class="adm-muted">🎁 المُهدى إليه${ATHR.giftFor(o.gift_for, cfg()) ? ` · <span class="gfor-tag ${o.gift_for}">${esc(ATHR.giftFor(o.gift_for, cfg()).emoji)} ${esc(ATHR.giftFor(o.gift_for, cfg()).label)}</span>` : ""}${giftOccTag(o)}${o.gift_hide_price ? " · لا تذكر السعر" : ""}</small>
                    ${o.gift_name ? `<b>${esc(o.gift_name)}</b>` : ""}
                    ${o.gift_phone ? (o.gift_name ? `<span dir="ltr">${esc(ATHR.phoneText(o.gift_phone, o.country))}</span>` : `<b dir="ltr">${esc(ATHR.phoneText(o.gift_phone, o.country))}</b>`) : ""}` : ""}
                    <span>${(o.country || "OM") === "OM" ? "" : `${esc(countryLabel(o.country))} — `}${esc([o.governorate, o.wilaya].filter(Boolean).join(" — "))}</span>
                    ${o.address || o.office ? `<span>${o.office ? `المكتب: ${esc(o.office)}` : esc(o.address)}</span>` : ""}
                </div>
                <ul class="oc-items">${itemsHtml(o)}</ul>
                <div class="oc-sum">
                    ${Number(o.discount) > 0 ? `<span>${esc(o.discount_label || "الخصم")}: -${money(o.discount)}</span>` : ""}
                    ${o.coupon ? `<span>🎟️ كود ${esc(o.coupon)}${Number(o.coupon_discount) > 0 ? `: -${money(o.coupon_discount)}` : Number(o.delivery_price) === 0 ? " (توصيل مجاني)" : ""}</span>` : ""}
                    ${o.delivery_name ? `<span>${esc(o.delivery_name)}: ${Number(o.delivery_price) > 0 ? money(o.delivery_price) : "مجاني"}</span>` : ""}
                    <b>الإجمالي: ${money(o.total)}</b>
                </div>
                ${o.notes ? `<p class="oc-note">ملاحظة العميل: ${esc(o.notes)}</p>` : ""}
                ${o.gift ? `<p class="oc-note">🎁 المُهدي: ${o.customer_name ? esc(o.customer_name) : "مجهول (بدون اسم)"}</p>` : ""}
                ${o.gift && o.gift_message ? `<p class="oc-note">🎁 رسالة الهدية: ${esc(o.gift_message)}</p>` : ""}
                <div class="oc-ctrl">
                    <label><span class="sr">الدفع</span><select class="ai sm" data-order-id="${esc(o.id)}" data-order-field="payment_type">
                        ${[["bank", "تحويل بنكي"], ["cod", "عند الاستلام"], ["online", "دفع إلكتروني"], ["other", "أخرى"]].map(([v, l]) => `<option value="${v}"${o.payment_type === v ? " selected" : ""}>${l}</option>`).join("")}
                    </select></label>
                    <label><span class="sr">الحالة</span><select class="ai sm" data-order-id="${esc(o.id)}" data-order-field="status">
                        <option value="new"${o.status === "new" ? " selected" : ""}>جديد</option>
                        <option value="preparing"${o.status === "preparing" ? " selected" : ""}>جاري التجهيز</option>
                        <option value="delivered"${o.status === "delivered" ? " selected" : ""}>تم التسليم</option>
                    </select></label>
                </div>
                <label class="af"><span>ملاحظتي (لا يراها العميل)</span><textarea class="ai" rows="1" data-order-id="${esc(o.id)}" data-order-field="admin_note">${esc(o.admin_note || "")}</textarea></label>
                <div class="oc-actions">
                    <button type="button" class="ab-mini" data-order-edit="${esc(o.id)}">ملاحظة وتعديل</button>
                    ${o.phone ? `<button type="button" class="ab-mini wa" data-order-wa="${esc(o.id)}">${giftTo(o) ? "واتساب صاحب الهدية" : "واتساب"}</button>` : ""}
                    ${giftTo(o) && o.gift_phone ? `<button type="button" class="ab-mini wa" data-order-wa-gift="${esc(o.id)}">واتساب المُهدى إليه</button>` : ""}
                    ${giftTo(o) && o.gift_phone && cfg().sales.gift_card !== false ? `<button type="button" class="ab-mini wa" data-order-gift-card="${esc(o.id)}">💌 أرسل بطاقة الإهداء</button>` : ""}
                    ${o.status === "new" ? `<button type="button" class="ab-mini prep" data-order-prep="${esc(o.id)}">جاري التجهيز</button>` : ""}
                    ${o.phone ? `<button type="button" class="ab-mini" data-a="mk-order-msg" data-mk-id="${esc(o.id)}">💬 رسالة</button>` : ""}
                    ${o.status === "new" && o.phone ? `<button type="button" class="ab-mini" data-order-remind="${esc(o.id)}">تذكير بالطلب</button>` : ""}
                    ${o.status === "delivered" && o.phone ? `<button type="button" class="ab-mini wa" data-order-review="${esc(o.id)}">اطلب تقييم</button>` : ""}
                    <button type="button" class="ab-mini" data-order-copy="${esc(o.id)}">نسخ</button>
                    <button type="button" class="ab-mini" data-order-print="${esc(o.id)}">🖨️ طباعة</button>
                    <button type="button" class="ab-mini" data-order-hide="${esc(o.id)}">${o.hidden ? "إظهار في الدفتر" : "إخفاء"}</button>
                    <button type="button" class="ab-mini danger" data-order-delete="${esc(o.id)}">🗑️ حذف</button>
                </div>
            </article>`;
        }).join("");
    }

    // حذف الطلب نهائياً (مثل الطلبات التجريبية)، ونصحّح أرقام العميل معه
    async function deleteOrder(id) {
        const o = A.orders.find((x) => x.id === id);
        if (!o) return;
        if (!confirm(`تحذف الطلب ${o.order_no || ""} نهائياً؟\nما تقدر ترجعه بعد الحذف. (لو تبي تشيله من الدفتر بس، اختر «إخفاء»)`)) return;
        const { error } = await sb.from("orders").delete().eq("id", id);
        if (error) { toast("تعذر حذف الطلب. تأكد من الإنترنت."); return; }
        A.orders = A.orders.filter((x) => x.id !== id);
        closeOrderSheet();
        renderOrdersList();
        logAdmin("حذف طلب", o.order_no, `${money(o.total)}`);
        toast("انحذف الطلب ✓");
        // أرقام العميل (عدد الطلبات والمشتريات) تنحسب عند إضافة الطلب، فننقص منها هنا
        try {
            const phone = o.phone ? ATHR.customerWhatsapp(o.phone, o.country || "OM") : "";
            if (!phone) return;
            const { data: c } = await sb.from("customers").select("phone,orders_count,total_spent,last_order_at").eq("phone", phone).maybeSingle();
            if (!c) return;
            const count = Math.max(0, (Number(c.orders_count) || 0) - 1);
            if (!count) {
                await sb.from("customers").delete().eq("phone", phone);
            } else {
                const rest = A.orders.filter((x) => x.phone && ATHR.customerWhatsapp(x.phone, x.country || "OM") === phone);
                const last = rest.reduce((m, x) => { const t = x.ordered_at || x.created_at; return !m || t > m ? t : m; }, null);
                await sb.from("customers").update({
                    orders_count: count,
                    total_spent: Math.max(0, Math.round(((Number(c.total_spent) || 0) - (Number(o.total) || 0)) * 1000) / 1000),
                    ...(last ? { last_order_at: last } : {})
                }).eq("phone", phone);
            }
            A.customersLoaded = false;
        } catch (error) { console.warn("Customer totals not updated:", error); }
    }

    async function updateOrderField(id, field, value) {
        const o = A.orders.find((x) => x.id === id);
        if (!o) return;
        const before = o[field];
        o[field] = field === "admin_note" ? (String(value).trim() || null) : value;
        const { error } = await sb.from("orders").update({ [field]: o[field] }).eq("id", id);
        if (error) {
            o[field] = before;
            toast("تعذر الحفظ. تأكد من الإنترنت.");
        } else if (field !== "admin_note") {
            logAdmin(field === "status" ? "تغيير حالة طلب" : field === "hidden" ? (value ? "إخفاء طلب" : "إظهار طلب") : "تعديل طلب", o.order_no, field === "status" ? `${STATUS_AR[before] || before} ← ${STATUS_AR[value] || value}` : field === "payment_type" ? `الدفع: ${before} ← ${value}` : "");
            toast(field === "hidden" ? (value ? "أُخفي الطلب" : "أُظهر الطلب") : "حُفظ");
        }
        if (field !== "admin_note") renderOrdersList();
    }

    function customerWa(o, text) {
        return ATHR.waLink(ATHR.customerWhatsapp(o.phone, o.country || "OM"), text);
    }

    function giftTo(o) {
        return Boolean(o.gift && (o.gift_name || o.gift_phone));
    }

    // المناسبة في بطاقة الطلب، ومنها ما كتبه الزبون بنفسه (مثل: عيد الأم)
    function giftOccTag(o) {
        if (!o.gift_occasion) return "";
        const occ = ATHR.giftOccasion(o.gift_occasion, cfg(), o.gift_occasion_text);
        if (occ.id === "other") return "";
        return ` · <span class="occ-tag${occ.id === "custom" ? " own" : ""}">${esc(occ.emoji)} ${esc(occ.name)}</span>`;
    }

    function countryLabel(code) {
        const c = ATHR_COUNTRIES.find((x) => x.code === (code || "OM")) || ATHR_COUNTRIES[0];
        return `${c.flag} ${c.name}`;
    }

    function reminderText(o) {
        return ATHR.fill(cfg().sales.reminder_msg, cfg(), {
            client: (o.customer_name || "").split(" ")[0],
            no: o.order_no,
            total: money(o.total)
        });
    }

    function orderText(o) {
        const card = giftTo(o) && cfg().sales.gift_card !== false;
        return ATHR.orderText(o, cfg(), { cardUrl: card ? siteLink(ATHR.giftCardPath(o)) : "" });
    }

    // ---------- order sheet (manual / edit / paste) ----------

    function openOrderSheet(html) {
        const sheet = $("#admSheet");
        sheet.innerHTML = `<div class="adm-sheet-backdrop" data-a="orders-sheet-close"></div><div class="adm-sheet-panel" role="dialog" aria-modal="true">${html}</div>`;
        sheet.hidden = false;
    }

    function closeOrderSheet() {
        const sheet = $("#admSheet");
        if (sheet) {
            sheet.hidden = true;
            sheet.innerHTML = "";
        }
    }

    function toMuscatInputs(iso) {
        const d = new Date(iso || Date.now());
        const shifted = new Date(d.getTime() + 4 * 3600 * 1000);
        return { date: shifted.toISOString().slice(0, 10), time: shifted.toISOString().slice(11, 16) };
    }

    function openOrderForm(o) {
        const isNew = !o;
        const c = cfg();
        const when = toMuscatInputs(o && o.ordered_at);
        const items = o ? itemsList(o).join("\n") : "";
        const deliveries = c.order.delivery.map((d) => d.name).filter(Boolean);
        openOrderSheet(`
            <div class="adm-sheet-head"><h2>${isNew ? "طلب يدوي" : `تعديل ${esc(o.order_no)}`}</h2><button class="adm-icon" type="button" data-a="orders-sheet-close" aria-label="إغلاق">×</button></div>
            <form class="af-stack" id="orderForm" data-id="${esc(o ? o.id : "")}" novalidate>
                <div class="two">
                    <label class="af"><span>التاريخ</span><input class="ai" type="date" name="date" value="${when.date}"></label>
                    <label class="af"><span>الوقت</span><input class="ai" type="time" name="time" value="${when.time}"></label>
                </div>
                <label class="af"><span>اسم العميل</span><input class="ai" name="customer_name" value="${esc(o ? o.customer_name || "" : "")}"></label>
                <div class="two">
                    <label class="af"><span>الدولة</span><select class="ai" name="country">${ATHR_COUNTRIES.map((c) => `<option value="${c.code}"${(o ? o.country || "OM" : "OM") === c.code ? " selected" : ""}>${c.flag} ${esc(c.name)}</option>`).join("")}</select></label>
                    <label class="af"><span>رقم الهاتف</span><input class="ai" name="phone" type="tel" dir="ltr" value="${esc(o ? o.phone || "" : "")}"></label>
                </div>
                <div class="two">
                    <label class="af"><span>المدينة (لطلبات الخليج)</span><input class="ai" name="governorate" value="${esc(o ? o.governorate || "" : "")}"></label>
                    <label class="af"><span>الولاية</span><input class="ai" name="wilaya" value="${esc(o ? o.wilaya || "" : "")}"></label>
                </div>
                <label class="af"><span>العنوان</span><input class="ai" name="address" value="${esc(o ? (o.office ? `المكتب: ${o.office}` : o.address || "") : "")}"></label>
                <label class="af"><span>تفاصيل الطلب</span><textarea class="ai" name="items_text" rows="4" placeholder="كل منتج في سطر">${esc(items)}</textarea></label>
                <div class="two">
                    <label class="af"><span>المبلغ</span><input class="ai" name="total" type="number" inputmode="decimal" step="0.001" min="0" value="${o ? esc(o.total) : ""}"></label>
                    <label class="af"><span>الدفع</span><select class="ai" name="payment_type">
                        ${[["bank", "تحويل بنكي"], ["cod", "عند الاستلام"], ["online", "دفع إلكتروني"], ["other", "أخرى"]].map(([v, l]) => `<option value="${v}"${(o ? o.payment_type : "bank") === v ? " selected" : ""}>${l}</option>`).join("")}
                    </select></label>
                </div>
                <div class="two">
                    <label class="af"><span>طريقة التوصيل</span><input class="ai" name="delivery_name" list="delList" value="${esc(o ? o.delivery_name || "" : "")}"></label>
                    <label class="af"><span>الحالة</span><select class="ai" name="status">
                        <option value="new"${!o || o.status === "new" ? " selected" : ""}>جديد</option>
                        <option value="preparing"${o && o.status === "preparing" ? " selected" : ""}>جاري التجهيز</option>
                        <option value="delivered"${o && o.status === "delivered" ? " selected" : ""}>تم التسليم</option>
                    </select></label>
                </div>
                <datalist id="delList">${deliveries.map((d) => `<option value="${esc(d)}">`).join("")}</datalist>
                <label class="af"><span>ملاحظاتي</span><textarea class="ai" name="admin_note" rows="2">${esc(o ? o.admin_note || "" : "")}</textarea></label>
                <p class="adm-error" id="orderFormErr" role="alert"></p>
                <button class="ab ab-primary" type="submit">${isNew ? "إضافة الطلب" : "حفظ التعديلات"}</button>
                ${isNew ? "" : `<button class="ab ab-ghost danger" type="button" data-order-delete="${esc(o.id)}">حذف الطلب</button>`}
            </form>`);
    }

    async function saveOrderForm(form) {
        const v = Object.fromEntries(new FormData(form).entries());
        const id = form.dataset.id;
        const err = $("#orderFormErr");
        if (!String(v.customer_name || "").trim() && !String(v.items_text || "").trim()) {
            err.textContent = "اكتب اسم العميل أو تفاصيل الطلب على الأقل.";
            return;
        }
        const total = Number(ATHR.digits(v.total || "0"));
        if (!(total >= 0)) {
            err.textContent = "المبلغ غير صحيح.";
            return;
        }
        const isOffice = /^المكتب:\s*/.test(v.address || "");
        const row = {
            ordered_at: new Date(`${v.date || toMuscatInputs().date}T${v.time || "12:00"}:00+04:00`).toISOString(),
            customer_name: String(v.customer_name || "").trim() || null,
            country: v.country || "OM",
            phone: v.phone ? (ATHR.parsePhone(v.phone, v.country || "OM").stored || null) : null,
            governorate: String(v.governorate || "").trim() || null,
            wilaya: String(v.wilaya || "").trim() || null,
            address: isOffice ? null : String(v.address || "").trim() || null,
            office: isOffice ? v.address.replace(/^المكتب:\s*/, "").trim() : null,
            items_text: String(v.items_text || "").trim() || null,
            total,
            payment_type: v.payment_type,
            payment_name: { bank: "تحويل بنكي", cod: "الدفع عند الاستلام", online: "دفع إلكتروني", other: "أخرى" }[v.payment_type],
            delivery_name: String(v.delivery_name || "").trim() || null,
            status: v.status,
            admin_note: String(v.admin_note || "").trim() || null
        };

        let res;
        if (id) {
            res = await sb.from("orders").update(row).eq("id", id).select("*").single();
        } else {
            let attempt = 0;
            do {
                res = await sb.from("orders").insert({ ...row, order_no: ATHR.newOrderNo(), source: "manual" }).select("*").single();
                attempt++;
            } while (res.error && String(res.error.code) === "23505" && attempt < 3);
        }
        if (res.error) {
            console.error(res.error);
            err.textContent = "تعذر الحفظ. تأكد من الإنترنت وحاول مرة أخرى.";
            return;
        }
        if (id) A.orders = A.orders.map((o) => (o.id === id ? res.data : o));
        else A.orders.unshift(res.data);
        A.orders.sort((a, b) => new Date(b.ordered_at) - new Date(a.ordered_at));
        closeOrderSheet();
        renderOrdersList();
        toast(id ? "حُفظت التعديلات" : "أُضيف الطلب");
    }

    // ---------- paste from WhatsApp ----------

    function openPaste() {
        openOrderSheet(`
            <div class="adm-sheet-head"><h2>لصق رسالة طلب من واتساب</h2><button class="adm-icon" type="button" data-a="orders-sheet-close" aria-label="إغلاق">×</button></div>
            <div class="af-stack">
                <p class="adm-muted">انسخ رسالة الطلب من واتساب والصقها هنا. يمكنك لصق عدة طلبات معاً.</p>
                <textarea class="ai" id="pasteBox" rows="10" placeholder="الصق الرسالة هنا"></textarea>
                <p class="adm-error" id="pasteErr" role="alert"></p>
                <button class="ab ab-primary" type="button" data-a="paste-import">إضافة إلى الدفتر</button>
            </div>`);
        setTimeout(() => $("#pasteBox")?.focus(), 50);
    }

    function parseNumber(text) {
        const m = ATHR.digits(String(text || "")).replace(/[,٬]/g, "").match(/-?\d+(?:[.٫]\d+)?/);
        return m ? Number(m[0].replace("٫", ".")) : 0;
    }

    // يقرأ رسالة الطلب بالشكل الجديد (👤 من: … · رقم) والقديم (الاسم: / الهاتف:)
    function parseOrders(raw) {
        const text = ATHR.digits(raw).replace(/\r/g, "");
        const starts = [];
        const re = /رقم الطلب\s*[:：]/g;
        let m;
        while ((m = re.exec(text))) {
            const lineStart = text.lastIndexOf("\n", m.index) + 1;
            starts.push(lineStart);
        }
        if (!starts.length) return [];
        const strip = (l) => l.replace(/^[^؀-ۿA-Za-z0-9•*\-+]+/, "").trim();
        return starts.map((start, i) => {
            const end = i + 1 < starts.length ? starts[i + 1] : text.length;
            const rawLines = text.slice(start, end).split("\n").map((l) => l.trim());
            const block = rawLines.map(strip);
            const get = (label) => {
                const line = block.find((l) => l.startsWith(label));
                return line ? line.slice(label.length).replace(/^\s*[:：]\s*/, "").trim() : "";
            };
            const byIcon = (icon) => {
                const line = rawLines.find((l) => l.startsWith(icon));
                return line ? strip(line) : "";
            };
            const split = (line) => line.split("·").map((x) => x.trim()).filter(Boolean);
            const items = block.filter((l) => /^[•\-*]/.test(l)).map((l) => l.replace(/^[•\-*]\s*/, ""));

            // التاريخ والوقت: «🗓️ الأربعاء 07/10/2026 · 9:29 م» أو «التاريخ:» و«الوقت:»
            const whenLine = block.find((l) => /\d{1,2}\/\d{1,2}\/\d{4}/.test(l) && !/^رقم/.test(l)) || "";
            const date = get("التاريخ") || whenLine;
            const time = get("الوقت") || (whenLine.match(/\d{1,2}:\d{2}\s*(ص|م)?/) || [""])[0];
            let orderedAt = new Date().toISOString();
            const dm = date.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
            if (dm) {
                let hh = 12;
                let mm = 0;
                const tm = time.match(/(\d{1,2}):(\d{2})\s*(ص|م)?/);
                if (tm) {
                    hh = Number(tm[1]) % 12;
                    mm = Number(tm[2]);
                    if (tm[3] === "م") hh += 12;
                    if (!tm[3]) hh = Number(tm[1]);
                }
                const iso = `${dm[3]}-${dm[2].padStart(2, "0")}-${dm[1].padStart(2, "0")}T${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:00+04:00`;
                const d = new Date(iso);
                if (!Number.isNaN(d.getTime())) orderedAt = d.toISOString();
            }

            // الزبون والهدية
            const who = split(byIcon("👤").replace(/^من\s*[:：]\s*/, ""));
            const giftLine = byIcon("🎁");
            const to = /^إلى\s*[:：]/.test(giftLine) ? split(giftLine.replace(/^إلى\s*[:：]\s*/, "")) : [];
            const isGift = Boolean(giftLine) || Boolean(get("صاحب الهدية"));

            // المكان والتوصيل
            const place = byIcon("📍");
            const countryText = get("الدولة") || place;
            const country = (ATHR_COUNTRIES.find((c) => countryText.includes(c.name) || countryText.includes(c.flag)) || ATHR_COUNTRIES[0]).code;
            const placeParts = split(place).filter((x) => !ATHR_COUNTRIES.some((c) => x.includes(c.name)));
            const isOm = country === "OM";
            const phoneOf = (v) => (v ? ATHR.parsePhone(v, country).stored : null);
            // الاسم صار اختياري: السطر ممكن يكون فيه الرقم بس («👤 من: 91234567»)
            const isPhoneText = (x) => /^\+?[\d\s-]{7,}$/.test(String(x || "").trim());
            const name = who.find((x) => !isPhoneText(x)) || get("الاسم") || get("صاحب الهدية") || null;
            const phone = who.find(isPhoneText) || get("الهاتف") || get("رقم صاحب الهدية");

            const payText = get("الدفع");
            const payType = /تحويل|بنك/.test(payText) ? "bank" : /استلام|كاش|نقد/.test(payText) ? "cod" : /إلكتروني|الكتروني|بطاقة/.test(payText) ? "online" : payText ? "other" : "bank";
            const office = get("المكتب");
            const deliveryText = get("التوصيل");
            const noMatch = get("رقم الطلب").match(/[A-Z]{1,4}-[0-9A-Z]{3,10}/i);
            const discountLine = block.find((l) => /^(خصم|الخصم)/.test(l)) || "";
            const giftName = to.find((x) => !isPhoneText(x)) || get("المُهدى إليه") || null;
            const forText = get("الهدية لـ") || get("الهدية ل");
            const giftFor = forText ? (ATHR.GIFT_FOR.find((id) => forText.includes(ATHR.giftFor(id, cfg()).label)) || (/بنت/.test(forText) ? "girl" : /ولد/.test(forText) ? "boy" : null)) : null;
            const giftPhone = to.find(isPhoneText) || get("رقم المُهدى إليه");
            return {
                order_no: noMatch ? noMatch[0].toUpperCase() : null,
                ordered_at: orderedAt,
                source: "paste",
                customer_name: name,
                country,
                phone: phone ? phoneOf(phone) : null,
                governorate: get("المحافظة") || get("المدينة") || (!isOm ? placeParts[0] || null : null),
                wilaya: get("الولاية") || (isOm ? placeParts[0] || null : null),
                address: office ? null : (get("العنوان") || null),
                office: office || null,
                notes: get("الملاحظات") || get("ملاحظة") || null,
                delivery_name: get("طريقة التوصيل") || byIcon("🚚") || null,
                delivery_price: /مجاني/.test(deliveryText) ? 0 : parseNumber(deliveryText),
                discount: Math.abs(parseNumber(discountLine.replace(/^[^:：]*[:：]/, ""))),
                discount_label: (discountLine.split(/[:：]/)[0] || "").trim().slice(0, 80) || null,
                total: parseNumber(get("الإجمالي")),
                payment_name: payText || null,
                payment_type: payType,
                items_text: items.join("\n") || null,
                gift: isGift,
                gift_name: isGift ? giftName : null,
                gift_phone: isGift && giftPhone ? phoneOf(giftPhone) : null,
                gift_message: isGift ? (get("رسالة الهدية") || null) : null,
                gift_hide_price: isGift && block.some((l) => l.includes("لا تذكر السعر")),
                gift_for: isGift ? giftFor : null,
                status: "new"
            };
        });
    }

    async function importPasted() {
        const raw = $("#pasteBox").value;
        const err = $("#pasteErr");
        const parsed = parseOrders(raw);
        if (!parsed.length) {
            err.textContent = "لم أجد طلباً في النص. تأكد أن الرسالة فيها سطر «رقم الطلب:».";
            return;
        }
        const existing = new Set(A.orders.map((o) => o.order_no));
        let added = 0;
        let skipped = 0;
        for (const row of parsed) {
            if (row.order_no && existing.has(row.order_no)) { skipped++; continue; }
            let res;
            let attempt = 0;
            const base = { ...row };
            do {
                const no = attempt === 0 && base.order_no ? base.order_no : ATHR.newOrderNo();
                res = await sb.from("orders").insert({ ...base, order_no: no }).select("*").single();
                attempt++;
            } while (res.error && String(res.error.code) === "23505" && attempt < 4);
            if (res.error) {
                console.error(res.error);
                continue;
            }
            A.orders.push(res.data);
            existing.add(res.data.order_no);
            added++;
        }
        A.orders.sort((a, b) => new Date(b.ordered_at) - new Date(a.ordered_at));
        closeOrderSheet();
        renderOrdersList();
        toast(`أُضيف ${added} طلب${skipped ? `، و${skipped} موجود مسبقاً` : ""}`);
    }

    // =====================================================
    // v32 — وكيل واتساب بالذكاء الاصطناعي
    // الإعدادات في wa_settings (ما تنشر مع المتجر)، والمحادثات في wa_chats و wa_messages
    // والإرسال والتجربة والقوالب عبر دالة الخادم wa-agent (المفاتيح ما توصل للمتصفح أبداً)
    // =====================================================
    const WA_DEF = {
        enabled: false, phone_number_id: "", waba_id: "", agent_name: "", tone: "gulf", extra: "",
        handoff_text: "أبشر، حوّلت محادثتك لصاحب المتجر ويرد عليك بأقرب وقت 🙏",
        pause_hours: 12, handoff_hours: 24, take_orders: true, track_orders: true, send_photos: true, voice: true
    };
    const WA_COUNTRIES = [["OM", "🇴🇲 عُمان"], ["AE", "🇦🇪 الإمارات"], ["SA", "🇸🇦 السعودية"]];
    const WA_CHIPS = ["السلام عليكم، عندكم كوب الهلال؟", "عطني صورة أكواب الأندية", "أبي اطلب كوبين للبيت", "وين طلبي؟", "أبي أكلم صاحب المحل"];

    function waState() {
        if (!A.wa) A.wa = { screen: "home", status: null, conn: null, cfg: { ...WA_DEF }, loaded: false, chats: [], filter: "all", chat: null, msgs: [], tryMsgs: [], tryBusy: false, tryCountry: "OM", tpls: null, tplSel: null, sending: null, err: "" };
        return A.wa;
    }

    async function waCall(body) {
        const { data } = await sb.auth.getSession();
        const token = data && data.session && data.session.access_token;
        const res = await fetch(`${window.ATHR_SUPABASE_URL}/functions/v1/wa-agent`, {
            method: "POST",
            headers: { "Content-Type": "application/json", apikey: window.ATHR_SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${token || ""}` },
            body: JSON.stringify(body)
        });
        let out = {};
        try { out = await res.json(); } catch { /* رد غير متوقع */ }
        if (!res.ok && !out.error) out.error = `http_${res.status}`;
        return out;
    }

    function waErr(out) {
        const e = out && out.error;
        const map = {
            no_token: "احفظ رمز الوصول (Access Token) أول.",
            no_phone_id: "اكتب معرّف رقم الهاتف (Phone number ID).",
            no_waba: "اكتب معرّف حساب واتساب للأعمال (WABA ID).",
            window: "مرّت 24 ساعة على آخر رسالة من الزبون. واتساب يسمح بالرد الحر خلال 24 ساعة فقط؛ رد عليه من تطبيق واتساب أو أرسل له عرض بقالب.",
            no_key: "الوكيل يحتاج مفتاح Gemini (فيه استخدام مجاني).",
            bad_key: "مفتاح Gemini غير صالح. غيّره من «النصوص».",
            rate_limit: "انتهى حد الاستخدام المجاني للذكاء الاصطناعي مؤقتاً. جرّب بعد شوي.",
            not_admin: "سجّل دخولك من جديد.",
            send: "ما انرسلت الرسالة",
            graph: "رد Meta"
        };
        const base = map[e] || "صار خطأ. تأكد من الاتصال وحاول مرة ثانية.";
        return out && out.detail ? `${base}: ${out.detail}` : base;
    }

    async function waLoad({ chats = true } = {}) {
        const w = waState();
        const jobs = [
            sb.from("wa_settings").select("config").eq("id", 1).maybeSingle().then(({ data }) => { w.cfg = { ...WA_DEF, ...((data && data.config) || {}) }; }),
            sb.rpc("wa_status").then(({ data }) => { w.status = data || {}; })
        ];
        if (chats) jobs.push(waLoadChats());
        await Promise.allSettled(jobs);
        w.loaded = true;
    }

    async function waLoadChats() {
        const w = waState();
        const { data, error } = await sb.from("wa_chats").select("*").order("last_at", { ascending: false }).limit(200);
        if (!error) w.chats = data || [];
    }

    async function waSaveCfg(patch) {
        const w = waState();
        const next = { ...w.cfg, ...patch };
        const { error } = await sb.from("wa_settings").update({ config: next, updated_at: new Date().toISOString() }).eq("id", 1);
        if (error) throw error;
        w.cfg = next;
    }

    const waPaused = (c) => Boolean(c && c.paused_until && new Date(c.paused_until).getTime() > Date.now());
    const waConnected = () => { const w = waState(); return Boolean(w.status && w.status.token && w.cfg.phone_number_id); };
    const waPhone = (p) => (p ? `+${String(p).replace(/^(\d{3})(\d+)$/, "$1 $2")}` : "");
    function waTime(iso) {
        if (!iso) return "";
        const d = new Date(iso);
        const opts = { timeZone: "Asia/Muscat" };
        const day = (x) => x.toLocaleDateString("en-CA", opts);
        if (day(d) === day(new Date())) return d.toLocaleTimeString("ar-OM-u-nu-latn", { ...opts, hour: "numeric", minute: "2-digit" });
        return d.toLocaleDateString("ar-OM-u-nu-latn", { ...opts, day: "numeric", month: "short" });
    }
    const waWithin24h = (c) => Boolean(c && c.last_in_at && Date.now() - new Date(c.last_in_at).getTime() < 24 * 3600e3 - 60e3);
    const waFmt = (s) => esc(String(s || "")).replace(/\*([^*\n]+)\*/g, "<b>$1</b>").replace(/\n/g, "<br>");

    // ---------- الهيكل ----------
    async function openWa() {
        const w = waState();
        w.screen = "home";
        openSheet(`<div class="wa" id="waBody"><p class="adm-muted">جاري التحميل…</p></div>`);
        const panel = $("#admSheet .adm-sheet-panel");
        if (panel) panel.classList.add("wa-panel");
        await waLoad();
        renderWa();
        waTimer();
        if (!A.ai) loadAiStatus();
    }

    function waTimer() {
        clearInterval(waTimer.id);
        waTimer.id = setInterval(async () => {
            const w = waState();
            if (!$("#waBody")) { clearInterval(waTimer.id); return; }
            if (document.hidden || w.busy) return;
            if (w.screen === "home") { await waLoadChats(); if (w.screen === "home" && $("#waChats")) $("#waChats").outerHTML = waChatsList(); }
            if (w.screen === "chat" && w.chat) await waRefreshChat(true);
        }, 12000);
    }

    function waHead(title, back = true) {
        return `<div class="adm-sheet-head wa-head">
            ${back ? `<button class="wa-back" type="button" data-a="wa-home" aria-label="رجوع">${icon("back")}</button>` : ""}
            <h2>${title}</h2>
            <button class="adm-icon" type="button" data-a="close-sheet" aria-label="إغلاق">×</button>
        </div>`;
    }

    function renderWa(keepScroll) {
        const box = $("#waBody");
        if (!box) return;
        const w = waState();
        const panel = $("#admSheet .adm-sheet-panel");
        const top = keepScroll && panel ? panel.scrollTop : 0;
        const screens = { home: waHome, chat: waChatView, try: waTryView, settings: waSettingsView, setup: waSetupView, offers: waOffersView };
        box.innerHTML = (screens[w.screen] || waHome)();
        if (panel) panel.classList.toggle("wa-chatmode", w.screen === "chat" || w.screen === "try");
        if (panel && !(w.screen === "chat" || w.screen === "try")) panel.scrollTop = keepScroll ? top : 0;
        if (w.screen === "chat" || w.screen === "try") { const log = $("#waLog"); if (log) log.scrollTop = log.scrollHeight; }
    }

    // ---------- الرئيسية ----------
    function waHome() {
        const w = waState();
        const st = w.status || {};
        const connected = waConnected();
        const needs = w.chats.filter((c) => c.needs_owner).length;
        const statusLine = connected
            ? `<span class="wa-dot ok"></span> مربوط${w.cfg.display_phone ? ` بالرقم <b dir="ltr">${esc(w.cfg.display_phone)}</b>` : ""}`
            : `<span class="wa-dot"></span> غير مربوط بواتساب بعد`;
        const rows = [
            ["wa-try", "🧪", "جرّب الوكيل", "كلّمه كأنك زبون، بدون ما يوصل شي لأحد", "t1"],
            ["wa-settings", "⚙️", "إعدادات الوكيل", "الأسلوب، معلومات إضافية، الطلبات والصور", "t2"],
            ["wa-offers", "📣", "إرسال عرض للعملاء", "قوالب واتساب المعتمدة وإرسالها دفعة وحدة", "t3"],
            ["wa-setup", "🔗", "الربط مع واتساب", connected ? "مربوط ✓ — تقدر تختبر الاتصال" : "خطوات الربط مع Meta (مرة وحدة)", "t4"]
        ];
        return `${waHead("🤖 وكيل واتساب", false)}
            <section class="wa-hero">
                <div class="wa-hero-top">
                    <div><b>${connected ? "وكيلك جاهز" : "وكيل يرد على زبائنك 24 ساعة"}</b><small>${statusLine}</small></div>
                    <label class="at wa-master"><input type="checkbox" id="waEnabled"${w.cfg.enabled ? " checked" : ""}><span class="at-ui" aria-hidden="true"></span><span class="sr">الوكيل يرد</span></label>
                </div>
                <p class="wa-hero-note">${w.cfg.enabled ? (connected ? "شغّال: يرد على رسائل الزبائن، يرسل الصور، يسجّل الطلبات، ويحوّل لك اللي يحتاجك." : "مفعّل، لكن يبدأ يرد بعد ما تربطه بواتساب.") : "موقّف: الرسائل تنحفظ هنا، لكنه ما يرد على أحد."}</p>
                ${st.ai === false ? `<p class="wa-warn">يحتاج مفتاح Gemini حتى يرد (فيه استخدام مجاني). <button class="link-mini" type="button" data-a="asst-key">فعّله من هنا</button></p>` : ""}
                ${!connected ? `<button class="ab ab-primary ab-block" type="button" data-a="wa-setup">🔗 اربطه بواتساب</button>` : ""}
            </section>
            <div class="wa-menu">${rows.map(([a, ic, t, s, c]) => `<button type="button" class="wa-row" data-a="${a}"><span class="wa-ico ${c}">${ic}</span><span class="wa-row-t"><b>${t}</b><small>${s}</small></span>${icon("back")}</button>`).join("")}</div>
            <div class="wa-sec"><h3>المحادثات${needs ? ` <span class="wa-badge red">${needs} تحتاجك</span>` : ""}</h3>
                <div class="wa-seg" role="group" aria-label="تصفية المحادثات">
                    <button type="button" data-wa-filter="all" aria-pressed="${w.filter === "all"}">الكل</button>
                    <button type="button" data-wa-filter="needs" aria-pressed="${w.filter === "needs"}">تحتاجك</button>
                    <button type="button" data-wa-filter="owner" aria-pressed="${w.filter === "owner"}">أنت ترد</button>
                </div>
            </div>
            ${waChatsList()}`;
    }

    function waChatsList() {
        const w = waState();
        let list = w.chats;
        if (w.filter === "needs") list = list.filter((c) => c.needs_owner);
        if (w.filter === "owner") list = list.filter((c) => waPaused(c));
        if (!list.length) {
            return `<div id="waChats" class="wa-empty">${w.chats.length ? "ما فيه محادثات هنا." : "لما يراسلك زبون على واتساب تظهر محادثته هنا، وتشوف رد الوكيل عليه."}</div>`;
        }
        return `<div id="waChats" class="wa-chats">${list.slice(0, 80).map((c) => {
            const name = c.name || waPhone(c.phone);
            const who = c.last_by === "customer" ? "" : c.last_by === "ai" ? "🤖 " : c.last_by === "offer" ? "📣 " : c.last_by === "system" ? "" : "أنت: ";
            return `<button type="button" class="wa-chat" data-wa-chat="${esc(c.phone)}">
                <span class="wa-av">${esc((c.name || "؟").trim().charAt(0) || "؟")}</span>
                <span class="wa-chat-t"><b>${esc(name)}</b><small>${esc(who)}${esc(c.last_text || "")}</small></span>
                <span class="wa-chat-m"><small>${esc(waTime(c.last_at))}</small>
                    ${c.needs_owner ? `<span class="wa-badge red">يحتاجك</span>` : waPaused(c) ? `<span class="wa-badge">أنت ترد</span>` : c.unread ? `<span class="wa-badge green">${c.unread}</span>` : ""}</span>
            </button>`;
        }).join("")}</div>`;
    }

    // ---------- محادثة ----------
    async function waOpenChat(phone) {
        const w = waState();
        w.chat = phone;
        w.msgs = [];
        w.screen = "chat";
        renderWa();
        await waRefreshChat(false);
        const c = w.chats.find((x) => x.phone === phone);
        if (c && c.unread) {
            c.unread = 0;
            sb.from("wa_chats").update({ unread: 0 }).eq("phone", phone).then(() => {}, () => {});
        }
    }

    async function waRefreshChat(quiet) {
        const w = waState();
        const phone = w.chat;
        const [m, c] = await Promise.all([
            sb.from("wa_messages").select("id,dir,by,kind,body,status,meta,created_at").eq("phone", phone).order("id", { ascending: false }).limit(120),
            sb.from("wa_chats").select("*").eq("phone", phone).maybeSingle()
        ]);
        if (w.chat !== phone || w.screen !== "chat") return;
        const before = w.msgs.length ? w.msgs[w.msgs.length - 1].id : null;
        if (!m.error) w.msgs = (m.data || []).reverse();
        if (!c.error && c.data) {
            const i = w.chats.findIndex((x) => x.phone === phone);
            if (i >= 0) w.chats[i] = c.data; else w.chats.unshift(c.data);
        }
        const after = w.msgs.length ? w.msgs[w.msgs.length - 1].id : null;
        if (!quiet || before !== after) {
            const draft = $("#waReply") ? $("#waReply").value : "";
            renderWa();
            if (draft && $("#waReply")) $("#waReply").value = draft;
        }
    }

    function waMsgHTML(m) {
        const label = { ai: "🤖 الوكيل", owner: "أنت (من التطبيق)", panel: "أنت", offer: "📣 عرض", system: "رد تلقائي" }[m.by] || "";
        const img = m.meta && m.meta.image ? `<span class="wa-img">🖼️ صورة منتج</span>` : "";
        const failed = m.status === "failed" ? `<em class="wa-fail">ما انرسلت${m.meta && m.meta.error ? `: ${esc(String(m.meta.error).slice(0, 120))}` : ""}</em>` : "";
        const ticks = m.dir === "out" && m.status ? (m.status === "read" ? "✓✓" : m.status === "delivered" ? "✓✓" : m.status === "sent" ? "✓" : "") : "";
        return `<div class="am ${m.dir === "in" ? "wa-in" : "wa-out"}${m.by === "ai" ? " by-ai" : ""}">
            ${m.dir === "out" && label ? `<small class="wa-by">${label}</small>` : ""}${img}<div>${waFmt(m.body)}</div>${failed}
            <small class="wa-meta">${esc(waTime(m.created_at))}${ticks ? ` <span class="${m.status === "read" ? "rd" : ""}">${ticks}</span>` : ""}</small>
        </div>`;
    }

    function waChatView() {
        const w = waState();
        const c = w.chats.find((x) => x.phone === w.chat) || { phone: w.chat };
        const paused = waPaused(c);
        const open = waWithin24h(c);
        const until = paused ? new Date(c.paused_until).toLocaleString("ar-OM-u-nu-latn", { timeZone: "Asia/Muscat", weekday: "short", hour: "numeric", minute: "2-digit" }) : "";
        return `${waHead(esc(c.name || waPhone(c.phone)))}
            <div class="wa-chat-bar">
                <a class="ab ab-ghost ab-sm" href="https://wa.me/${esc(c.phone)}" target="_blank" rel="noopener"><span dir="ltr">${esc(waPhone(c.phone))}</span> ↗</a>
                ${paused || c.needs_owner
                    ? `<button class="ab ab-soft ab-sm" type="button" data-a="wa-resume">🤖 رجّعها للوكيل</button>`
                    : `<button class="ab ab-ghost ab-sm" type="button" data-a="wa-pause">✋ أوقف الوكيل هنا</button>`}
            </div>
            ${c.needs_owner ? `<p class="wa-flag">يحتاجك: ${esc(c.note || "الزبون يحتاج صاحب المتجر")}</p>` : paused ? `<p class="wa-flag soft">الوكيل ساكت في هذي المحادثة لين ${esc(until)} لأنك ترد بنفسك.</p>` : ""}
            <div class="asst-log wa-log" id="waLog" aria-live="polite">${w.msgs.length ? w.msgs.map(waMsgHTML).join("") : `<p class="adm-muted" style="text-align:center">جاري التحميل…</p>`}</div>
            ${open
                ? `<form class="asst-form" id="waSendForm" autocomplete="off"><textarea class="ai" id="waReply" rows="1" maxlength="3500" placeholder="اكتب ردك… (يوقف الوكيل هنا ${esc(String(w.cfg.pause_hours || 12))} ساعة)"></textarea><button class="ab ab-primary" type="submit">إرسال</button></form>`
                : `<p class="wa-closed">مرّت 24 ساعة على آخر رسالة من الزبون، فواتساب ما يسمح بالرد الحر من هنا. رد عليه من تطبيق واتساب، أو أرسل له عرض بقالب.</p>`}`;
    }

    async function waSendReply(form) {
        const w = waState();
        const input = $("#waReply");
        const text = String(input.value || "").trim();
        if (!text) return;
        const btn = form.querySelector("button[type=submit]");
        btn.disabled = true;
        const out = await waCall({ task: "send", phone: w.chat, text });
        btn.disabled = false;
        if (out.error) { toast(waErr(out)); return; }
        input.value = "";
        toast("انرسل ✓ والوكيل ساكت في هذي المحادثة");
        await waRefreshChat(false);
    }

    async function waSetPause(on) {
        const w = waState();
        const until = on ? new Date(Date.now() + 7 * 864e5).toISOString() : null;
        const { error } = await sb.from("wa_chats").update({ paused_until: until, needs_owner: false, note: null }).eq("phone", w.chat);
        if (error) { toast("تعذّر الحفظ. حاول مرة ثانية."); return; }
        toast(on ? "وقف الوكيل في هذي المحادثة (7 أيام أو لين ترجعها)" : "رجعت للوكيل ✓ يرد على رسالة الزبون الجاية");
        await waRefreshChat(false);
    }

    // ---------- تجربة الوكيل ----------
    function waTryView() {
        const w = waState();
        const msgs = w.tryMsgs.map((m) => {
            if (m.role === "user") return `<div class="am wa-in">${waFmt(m.text)}</div>`;
            const photos = (m.photos || []).map((p) => `<figure class="wa-photo"><img src="${esc(p.url)}" alt="" loading="lazy"><figcaption>${waFmt(p.caption)}</figcaption></figure>`).join("");
            const after = (m.after || []).map((t) => `<div class="am wa-out by-ai">${waFmt(t)}</div>`).join("");
            return `${photos}${m.text ? `<div class="am wa-out by-ai${m.err ? " err" : ""}">${waFmt(m.text)}${m.actions && m.actions.length ? `<small class="wa-acts">${m.actions.map((a) => `⚙︎ ${esc(a)}`).join("<br>")}</small>` : ""}</div>` : ""}${after}`;
        }).join("") + (w.tryBusy ? `<div class="am am-bot am-typing"><span></span><span></span><span></span></div>` : "");
        return `${waHead("🧪 جرّب الوكيل")}
            <div class="wa-try-bar">
                <div class="wa-seg" role="group" aria-label="دولة الزبون">${WA_COUNTRIES.map(([c, l]) => `<button type="button" data-wa-country="${c}" aria-pressed="${w.tryCountry === c}">${l}</button>`).join("")}</div>
                <button class="ab-mini" type="button" data-a="wa-try-reset">محادثة جديدة</button>
            </div>
            <div class="asst-log wa-log" id="waLog" aria-live="polite">${msgs || `<p class="wa-try-note">كلّم الوكيل كأنك زبون. التجربة ما ترسل شي لأحد ولا تسجّل طلبات حقيقية، وتستخدم إعداداتك الحالية.</p>`}</div>
            <div class="asst-chips">${WA_CHIPS.map((q) => `<button type="button" class="chip-q" data-wa-q="${esc(q)}">${esc(q)}</button>`).join("")}</div>
            <form class="asst-form" id="waTryForm" autocomplete="off"><input class="ai" id="waTryInput" maxlength="600" placeholder="اكتب رسالة زبون…"><button class="ab ab-primary" type="submit">إرسال</button></form>`;
    }

    async function waTryAsk(text) {
        const w = waState();
        if (w.tryBusy || !text) return;
        const history = w.tryMsgs.filter((m) => !m.err).slice(-16).map((m) => ({ role: m.role === "user" ? "user" : "bot", text: m.text || (m.photos || []).map((p) => p.caption).join("\n"), quote: m.quote || null }));
        w.tryMsgs.push({ role: "user", text });
        w.tryBusy = true;
        renderWa();
        const out = await waCall({ task: "simulate", text, history, country: w.tryCountry });
        w.tryBusy = false;
        if (out.error) w.tryMsgs.push({ role: "bot", err: true, text: waErr(out) });
        else w.tryMsgs.push({ role: "bot", text: out.reply || "", photos: out.photos || [], after: out.after || [], actions: out.actions || [], quote: out.quote || null });
        if (w.screen === "try") renderWa();
    }

    // ---------- الإعدادات ----------
    function waSettingsView() {
        const c = waState().cfg;
        const tg = (k, label, help) => `<label class="at"><input type="checkbox" name="${k}"${c[k] !== false ? " checked" : ""}><span class="at-ui" aria-hidden="true"></span><span class="at-text"><b>${label}</b><small>${help}</small></span></label>`;
        return `${waHead("⚙️ إعدادات الوكيل")}
            <form id="waSetForm" class="af-stack wa-form" autocomplete="off">
                <section class="adm-card"><h2>الأسلوب</h2><div class="af-stack">
                    <label class="af"><span>اسم الوكيل (اختياري)</span><input class="ai" name="agent_name" maxlength="30" value="${esc(c.agent_name || "")}" placeholder="مثال: مساعد ${esc(ATHR.storeName(cfg()) || "روا")}"><small>يعرّف نفسه به إذا انسأل.</small></label>
                    <label class="af"><span>طريقة الكلام</span><select class="ai" name="tone"><option value="gulf"${c.tone !== "formal" ? " selected" : ""}>خليجي ودود (هلا، أبشر، حياك)</option><option value="formal"${c.tone === "formal" ? " selected" : ""}>فصحى سهلة ورسمية</option></select></label>
                </div></section>
                <section class="adm-card"><h2>معلومات يعرفها الوكيل</h2><p class="adm-muted">المنتجات والأسعار والتوصيل والدفع ياخذها من المتجر تلقائياً. اكتب هنا أي شي ثاني تبيه يعرفه.</p><div class="af-stack">
                    <label class="af"><textarea class="ai" name="extra" rows="5" maxlength="3000" placeholder="مثال:&#10;- البيع أونلاين فقط، ما عندنا محل.&#10;- نجهّز الطلب خلال يوم أو يومين.&#10;- التغليف للهدايا مجاني.">${esc(c.extra || "")}</textarea></label>
                </div></section>
                <section class="adm-card"><h2>وش يسوي الوكيل</h2><div class="af-stack">
                    ${tg("take_orders", "يسجّل الطلبات", "يجمع الطلب، يعرض الإجمالي من نظام المتجر، ويسجله بعد موافقة الزبون")}
                    ${tg("track_orders", "يرد على «وين طلبي؟»", "يشوف طلبات الزبون برقمه ويقول له حالتها")}
                    ${tg("send_photos", "يرسل صور المنتجات", "مع الاسم والسعر والرابط")}
                    ${tg("voice", "يفهم الرسائل الصوتية", "يحوّل الفويس لنص ويرد عليه")}
                </div></section>
                <section class="adm-card"><h2>التحويل لك</h2><p class="adm-muted">يحوّل لك المحادثة إذا الزبون طلب يكلم شخص، أو عنده شكوى أو استرجاع، أو طلب خاص، أو سؤال ما يعرف جوابه.</p><div class="af-stack">
                    <label class="af"><span>رسالته للزبون عند التحويل</span><input class="ai" name="handoff_text" maxlength="200" value="${esc(c.handoff_text || WA_DEF.handoff_text)}"></label>
                    <div class="wa-2">
                        <label class="af"><span>يسكت بعد ردك (ساعات)</span><input class="ai" name="pause_hours" type="number" inputmode="numeric" min="1" max="72" value="${esc(String(c.pause_hours || 12))}"><small>لما ترد بنفسك من التطبيق أو من هنا.</small></label>
                        <label class="af"><span>يسكت بعد التحويل (ساعات)</span><input class="ai" name="handoff_hours" type="number" inputmode="numeric" min="1" max="168" value="${esc(String(c.handoff_hours || 24))}"><small>أو لين ترجعها له.</small></label>
                    </div>
                </div></section>
                <p class="adm-errors-inline" id="waSetErr"></p>
                <button class="ab ab-primary ab-block" type="submit">حفظ الإعدادات</button>
            </form>`;
    }

    async function waSaveSettings(form) {
        const f = new FormData(form);
        const num = (k, min, max, def) => { const v = Math.round(Number(ATHR.digits(String(f.get(k) || "")))); return v >= min && v <= max ? v : def; };
        const patch = {
            agent_name: String(f.get("agent_name") || "").trim().slice(0, 30),
            tone: f.get("tone") === "formal" ? "formal" : "gulf",
            extra: String(f.get("extra") || "").trim().slice(0, 3000),
            handoff_text: String(f.get("handoff_text") || "").trim().slice(0, 200) || WA_DEF.handoff_text,
            pause_hours: num("pause_hours", 1, 72, 12),
            handoff_hours: num("handoff_hours", 1, 168, 24),
            take_orders: f.get("take_orders") === "on",
            track_orders: f.get("track_orders") === "on",
            send_photos: f.get("send_photos") === "on",
            voice: f.get("voice") === "on"
        };
        const btn = form.querySelector("button[type=submit]");
        btn.disabled = true;
        try {
            await waSaveCfg(patch);
            toast("انحفظت إعدادات الوكيل ✓");
            waState().screen = "home";
            renderWa();
        } catch {
            btn.disabled = false;
            $("#waSetErr").textContent = "تعذّر الحفظ. تأكد من الاتصال وحاول مرة ثانية.";
        }
    }

    // ---------- الربط مع Meta ----------
    function waSetupView() {
        const w = waState();
        const st = w.status || {};
        const hook = `${window.ATHR_SUPABASE_URL}/functions/v1/wa-agent`;
        const conn = w.conn;
        const copyRow = (label, value) => `<div class="wa-copy"><small>${label}</small><code dir="ltr">${esc(value || "…")}</code><button class="ab-mini" type="button" data-copy-wa="${esc(value || "")}">نسخ</button></div>`;
        return `${waHead("🔗 الربط مع واتساب")}
            ${conn ? `<section class="wa-result ${conn.connected ? "ok" : "bad"}">${conn.connected
                ? `<b>✅ مربوط: ${esc(conn.info.verified_name || "")} <span dir="ltr">${esc(conn.info.display_phone || "")}</span></b><small>${conn.subscribed ? "الرسائل توصل للوكيل ✓" : `⚠️ ما قدرت أشترك برسائل الحساب${conn.subscribe_error ? `: ${esc(conn.subscribe_error)}` : ""} — تأكد من WABA ID وصلاحيات الرمز.`}${conn.info.quality ? ` · الجودة: ${esc(conn.info.quality)}` : ""}</small>`
                : `<b>❌ ما اكتمل الربط</b><small>${esc(waErr(conn))}</small>`}</section>` : ""}
            <section class="adm-card"><h2>قبل ما تبدأ: أي رقم؟</h2>
                <ul class="wa-steps">
                    <li><b>للتجربة الحين:</b> Meta تعطيك رقم تجريبي مجاني، يراسل لين 5 أرقام تحددها أنت (مثل رقمك).</li>
                    <li><b>للزبائن:</b> رقم جديد ما عليه واتساب (شريحة أو eSIM). رقمك الحالي يبقى في تطبيقك مثل ما هو، وترد على محادثات الوكيل من هنا.</li>
                    <li><b>نفس رقمك الحالي مع التطبيق والوكيل مع بعض:</b> Meta تسمح فيه فقط عن طريق شركة وسيطة معتمدة (اشتراك شهري).</li>
                </ul>
            </section>
            <section class="adm-card"><h2>الخطوة 1: سوّ التطبيق في Meta</h2>
                <p class="adm-muted">من سفاري في الآيفون: اضغط <b>aA</b> بجانب الرابط ← «طلب موقع سطح المكتب»، لأن صفحات Meta للمطورين تشتغل أحسن كذا.</p>
                <ol class="wa-steps">
                    <li>افتح <b dir="ltr">developers.facebook.com</b> وسجّل دخول بفيسبوك ← <b>My Apps ← Create App</b> ← اختر <b>Business</b> وسمّه مثلاً <span dir="ltr">ROA Agent</span>.</li>
                    <li>في صفحة التطبيق اضغط <b>WhatsApp ← Set up</b> واختر حسابك التجاري (أو سوّ واحد جديد).</li>
                    <li>من <b>WhatsApp ← API Setup</b>: تلقى الرقم التجريبي. في خانة <b>To</b> أضف رقمك وأكّده بالكود. وللرقم الحقيقي اضغط <b>Add phone number</b> واكتب اسم العرض «${esc(ATHR.storeName(cfg()) || "روا")}» والرقم الجديد.</li>
                    <li>من نفس الصفحة انسخ <b>Phone number ID</b> و <b>WhatsApp Business Account ID</b>.</li>
                </ol>
            </section>
            <section class="adm-card"><h2>رمز دائم (Token) و App secret</h2>
                <ol class="wa-steps">
                    <li>افتح <b dir="ltr">business.facebook.com/settings</b> ← <b>Users ← System users ← Add</b>، الاسم <span dir="ltr">agent</span> والدور <b>Admin</b>.</li>
                    <li><b>Assign assets</b>: اختر تطبيقك (Full control) وحساب واتساب (Full control).</li>
                    <li><b>Generate new token</b> ← اختر التطبيق ← المدة <b>Never</b> ← فعّل <code>whatsapp_business_messaging</code> و <code>whatsapp_business_management</code> ← انسخ الرمز.</li>
                    <li>في صفحة التطبيق: <b>App settings ← Basic</b> ← <b>App secret ← Show</b> وانسخه، وفي نفس الصفحة الصق رابط سياسة الخصوصية (تحت) في خانة <b>Privacy Policy URL</b>.</li>
                </ol>
                ${copyRow("رابط سياسة الخصوصية", `${ATHR.siteUrl(cfg())}privacy/`)}
            </section>
            <section class="adm-card"><h2>الخطوة 2: الصق هنا</h2>
                <form id="waConnForm" class="af-stack" autocomplete="off">
                    <label class="af"><span>Phone number ID</span><input class="ai" name="phone_number_id" dir="ltr" inputmode="numeric" maxlength="30" value="${esc(w.cfg.phone_number_id || "")}" placeholder="123456789012345"></label>
                    <label class="af"><span>WhatsApp Business Account ID</span><input class="ai" name="waba_id" dir="ltr" inputmode="numeric" maxlength="30" value="${esc(w.cfg.waba_id || "")}" placeholder="123456789012345"></label>
                    <label class="af"><span>Access Token</span><input class="ai" name="token" type="password" dir="ltr" autocomplete="off" maxlength="400" placeholder="${st.token ? `محفوظ ••••${esc(st.token.last4)} — اتركه فاضي إذا ما تبي تغيّره` : "EAAG…"}"></label>
                    <label class="af"><span>App secret</span><input class="ai" name="app_secret" type="password" dir="ltr" autocomplete="off" maxlength="64" placeholder="${st.app_secret ? "محفوظ ✓ — اتركه فاضي إذا ما تبي تغيّره" : "32 حرف ورقم"}"></label>
                    <small class="adm-muted">الرمز والسر ينحفظون في الخادم فقط، وما ينعرضون مرة ثانية.</small>
                    <p class="adm-errors-inline" id="waConnErr"></p>
                    <button class="ab ab-primary ab-block" type="submit">حفظ واختبار الربط</button>
                </form>
            </section>
            <section class="adm-card"><h2>الخطوة 3: Webhook في Meta</h2>
                <p class="adm-muted">في <b>WhatsApp ← Configuration ← Webhook ← Edit</b> الصق القيمتين واضغط <b>Verify and save</b>، ثم من <b>Webhook fields</b> اشترك في <b dir="ltr">messages</b>.</p>
                ${copyRow("Callback URL", hook)}
                ${copyRow("Verify token", st.verify)}
            </section>
            <section class="adm-card"><h2>الخطوة 4: التشغيل للزبائن</h2>
                <ol class="wa-steps">
                    <li>فوق في صفحة التطبيق حوّل <b>App Mode</b> من Development إلى <b>Live</b> (يحتاج رابط سياسة الخصوصية اللي فوق).</li>
                    <li>في <b>WhatsApp Manager ← Payment methods</b> أضف بطاقة: أول 1,000 رد بالشهر مجانية، ورسائل العروض لها رسوم.</li>
                    <li>إذا ربطت رقم جديد، غيّر رقم واتساب المتجر من «الطلب والتوصيل» عشان الزبائن يراسلون الوكيل.</li>
                    <li>ارجع فوق وشغّل مفتاح «الوكيل يرد».</li>
                </ol>
            </section>`;
    }

    async function waSaveConn(form) {
        const w = waState();
        const f = new FormData(form);
        const err = $("#waConnErr");
        const pid = ATHR.digits(String(f.get("phone_number_id") || "")).replace(/\D/g, "");
        const waba = ATHR.digits(String(f.get("waba_id") || "")).replace(/\D/g, "");
        const token = String(f.get("token") || "").trim();
        const secret = String(f.get("app_secret") || "").trim();
        if (pid && pid.length < 8) { err.textContent = "Phone number ID أرقام فقط (عادة 15 رقم)."; return; }
        if (waba && waba.length < 8) { err.textContent = "WABA ID أرقام فقط (عادة 15 رقم)."; return; }
        if (token && (token.length < 40 || /\s/.test(token))) { err.textContent = "الرمز قصير أو فيه مسافات. انسخه كامل."; return; }
        if (secret && !/^[A-Za-z0-9]{16,64}$/.test(secret)) { err.textContent = "App secret حروف إنجليزية وأرقام فقط (عادة 32)."; return; }
        const btn = form.querySelector("button[type=submit]");
        btn.disabled = true;
        btn.textContent = "جاري الاختبار…";
        err.textContent = "";
        try {
            await waSaveCfg({ phone_number_id: pid, waba_id: waba });
            if (token) { const { error } = await sb.rpc("set_wa_secret", { k: "token", v: token }); if (error) throw new Error("token"); }
            if (secret) { const { error } = await sb.rpc("set_wa_secret", { k: "app_secret", v: secret }); if (error) throw new Error("secret"); }
            await waLoad({ chats: false });
            w.conn = await waCall({ task: "connect" });
            if (w.conn.connected) await waLoad({ chats: false });
            renderWa();
        } catch (e) {
            btn.disabled = false;
            btn.textContent = "حفظ واختبار الربط";
            err.textContent = e && e.message === "token" ? "الرمز ما انحفظ. تأكد إنه كامل." : e && e.message === "secret" ? "السر ما انحفظ. تأكد إنه كامل." : "تعذّر الحفظ. تأكد من الاتصال وحاول مرة ثانية.";
        }
    }

    // ---------- العروض بقوالب واتساب ----------
    function waOffersView() {
        const w = waState();
        const connected = waConnected();
        const tpls = w.tpls;
        const sel = w.tplSel && tpls ? tpls.find((t) => t.name === w.tplSel) : null;
        const statusChip = (s) => s === "APPROVED" ? `<span class="wa-badge green">معتمد</span>` : s === "REJECTED" ? `<span class="wa-badge red">مرفوض</span>` : `<span class="wa-badge">قيد المراجعة</span>`;
        const marketing = A.customers.filter((c) => c.marketing);
        const audience = waAudience();
        return `${waHead("📣 إرسال عرض")}
            <p class="wa-note">واتساب يسمح برسائل العروض فقط عن طريق <b>قوالب</b> توافق عليها Meta (عادةً خلال دقائق)، وكل رسالة عرض عليها رسوم من Meta حسب دولة الزبون. الرسائل توصل فقط للعملاء اللي وافقوا على العروض.</p>
            ${!connected ? `<p class="wa-warn">اربط الوكيل بواتساب أول. <button class="link-mini" type="button" data-a="wa-setup">الربط</button></p>` : ""}
            <section class="adm-card"><h2>1) اكتب قالب جديد</h2>
                <form id="waTplForm" class="af-stack" autocomplete="off">
                    <label class="af"><span>نص الرسالة</span><textarea class="ai" name="body" id="waTplBody" rows="5" maxlength="1000" placeholder="هلا {name} 🎉&#10;وصلت تصاميم جديدة لأكواب الأندية، وعليها *خصم 15%* لين نهاية الأسبوع."></textarea><small>اكتب <code>{name}</code> مكان اسم العميل. بدون أرقام هواتف.</small></label>
                    <div class="asst-acts"><button class="ab-mini" type="button" data-a="wa-tpl-name">+ اسم العميل</button><button class="ab-mini" type="button" data-a="wa-tpl-ai">✨ اقترح لي نص</button></div>
                    <div class="wa-2">
                        <label class="af"><span>نص الزر</span><input class="ai" name="button_text" maxlength="25" value="تسوّق الآن"></label>
                        <label class="af"><span>رابط الزر</span><input class="ai" name="button_url" dir="ltr" maxlength="400" value="${esc(siteLink(ATHR.base()))}"></label>
                    </div>
                    <label class="af"><span>تذييل (اختياري)</span><input class="ai" name="footer" maxlength="60" value="${esc(ATHR.storeName(cfg()) || "روا")}"></label>
                    <button class="ab ab-soft ab-block" type="submit"${connected ? "" : " disabled"}>أرسل القالب لمراجعة Meta</button>
                </form>
            </section>
            <section class="adm-card"><h2>2) اختر قالب معتمد</h2>
                ${tpls === null ? `<p class="adm-muted">${connected ? "جاري تحميل القوالب…" : "تظهر القوالب بعد الربط."}</p>`
                    : tpls.error ? `<p class="wa-warn">${esc(tpls.error)}</p>`
                    : !tpls.length ? `<p class="adm-muted">ما فيه قوالب بعد. اكتب أول قالب فوق.</p>`
                    : `<div class="wa-tpls">${tpls.map((t) => `<button type="button" class="wa-tpl${t.name === w.tplSel ? " on" : ""}" data-wa-tpl="${esc(t.name)}"${t.status !== "APPROVED" ? " disabled" : ""}><span>${statusChip(t.status)} <small dir="ltr">${esc(t.name)}</small></span><span class="wa-tpl-b">${waFmt(t.body).replace(/\{\{\s*(\d+)\s*\}\}/g, '<span class="wa-var">$1</span>')}</span></button>`).join("")}</div>`}
                ${connected ? `<button class="ab-mini" type="button" data-a="wa-tpl-reload">تحديث القوالب</button>` : ""}
            </section>
            ${sel ? `<section class="adm-card"><h2>3) أرسل</h2><div class="af-stack">
                ${Array.from({ length: sel.body_params }, (_, i) => `<label class="af"><span>المتغير {{${i + 1}}}</span><input class="ai" data-wa-var="${i}" maxlength="200" value="${esc((w.sending && w.sending.vars && w.sending.vars[i]) ?? (i === 0 ? "{name}" : ""))}"><small>${i === 0 ? "<code>{name}</code> = الاسم الأول للعميل (أو «عميلنا»)" : "النص اللي يظهر مكانه"}</small></label>`).join("")}
                ${sel.header && sel.header.format === "IMAGE" ? `<label class="af"><span>رابط صورة الرأس</span><input class="ai" data-wa-headimg dir="ltr" value="${esc((w.sending && w.sending.headerImage) || "")}" placeholder="https://…jpg"></label>` : ""}
                ${sel.buttons.some((b) => b.dynamic) || (sel.header && ["VIDEO", "DOCUMENT"].includes(sel.header.format)) ? `<p class="wa-warn">هذا القالب فيه أجزاء ما تنرسل من هنا (فيديو أو ملف أو رابط متغير). اختر قالب ثاني.</p>` : ""}
                <div class="wa-seg" role="group" aria-label="من يوصله العرض">
                    <button type="button" data-wa-aud="all" aria-pressed="${waAudKind() === "all"}">كل الموافقين (${marketing.length})</button>
                    <button type="button" data-wa-aud="fresh" aria-pressed="${waAudKind() === "fresh"}">ما وصلهم عرض من أسبوع</button>
                </div>
                <p class="adm-muted">بيوصل لـ <b>${audience.length}</b> عميل.${A.customersLoaded ? "" : " (جاري تحميل العملاء…)"}</p>
                ${w.sending && w.sending.progress ? `<p class="wa-progress">${esc(w.sending.progress)}</p>` : ""}
                <button class="ab ab-primary ab-block" type="button" data-a="wa-broadcast"${audience.length && !(w.sending && w.sending.busy) ? "" : " disabled"}>إرسال العرض لـ ${audience.length} عميل</button>
            </div></section>` : ""}`;
    }

    const waAudKind = () => (waState().sending && waState().sending.aud) || "all";
    function waAudience() {
        const fresh = waAudKind() === "fresh";
        return A.customers.filter((c) => c.marketing && /^[0-9]{8,15}$/.test(String(c.phone || "")) && (!fresh || daysSince(c.last_offer_at) >= 7));
    }

    async function waLoadTpls() {
        const w = waState();
        const out = await waCall({ task: "templates" });
        w.tpls = out.error ? { error: waErr(out) } : out.templates || [];
        if (Array.isArray(w.tpls)) w.tpls.sort((a, b) => (a.status === "APPROVED" ? 0 : 1) - (b.status === "APPROVED" ? 0 : 1));
        if (w.screen === "offers") renderWa(true);
    }

    async function waCreateTpl(form) {
        const f = new FormData(form);
        const body = String(f.get("body") || "").trim();
        if (body.length < 10) { toast("اكتب نص القالب (10 أحرف على الأقل)."); return; }
        if (/(\+?968|\b9\d{7}\b|\b7\d{7}\b)/.test(ATHR.digits(body))) { toast("شيل أرقام الهواتف من نص القالب."); return; }
        const btn = form.querySelector("button[type=submit]");
        btn.disabled = true;
        const out = await waCall({ task: "create_template", body, footer: f.get("footer"), button_text: f.get("button_text"), button_url: f.get("button_url") });
        btn.disabled = false;
        if (out.error) { toast(waErr(out)); return; }
        toast("انرسل القالب للمراجعة ✓ يظهر «معتمد» عادة خلال دقائق");
        form.reset();
        await waLoadTpls();
    }

    async function waAiTpl() {
        const box = $("#waTplBody");
        if (!box) return;
        try {
            const out = await aiCall({ task: "offer", note: "رسالة عرض عامة للعملاء", style: "عرض خاص" });
            box.value = String(out.text || "").replace(/\{link\}/g, "").replace(/\{(product|price|old|pct|ends)\}/g, "").replace(/\n{3,}/g, "\n\n").trim();
        } catch (e) {
            toast(e && e.code === "no_key" ? "فعّل مفتاح Gemini أول من «النصوص»." : "تعذّر الاقتراح الآن.");
        }
    }

    async function waBroadcast() {
        const w = waState();
        const sel = (w.tpls || []).find((t) => t.name === w.tplSel);
        if (!sel) return;
        const s = w.sending || (w.sending = {});
        s.vars = $$("[data-wa-var]").map((i) => i.value.trim());
        s.headerImage = $("[data-wa-headimg]") ? $("[data-wa-headimg]").value.trim() : "";
        if (s.vars.some((v) => !v)) { toast("عبّ كل المتغيرات."); return; }
        if (sel.header && sel.header.format === "IMAGE" && !/^https:\/\//.test(s.headerImage)) { toast("الصق رابط صورة الرأس (يبدأ بـ https)."); return; }
        const list = waAudience();
        if (!list.length) return;
        if (!confirm(`بترسل العرض لـ ${list.length} عميل على واتساب.\nMeta تحسب رسوم على كل رسالة عرض.\nمتأكد؟`)) return;
        s.busy = true;
        let sent = 0;
        const failed = [];
        for (let i = 0; i < list.length; i += 25) {
            s.progress = `جاري الإرسال… ${Math.min(i, list.length)} من ${list.length}`;
            renderWa(true);
            const batch = list.slice(i, i + 25).map((c) => ({ phone: c.phone, name: c.name || "" }));
            const out = await waCall({ task: "broadcast", template: { name: sel.name, language: sel.language, body: sel.body }, vars: s.vars, header_image: s.headerImage, recipients: batch });
            if (out.error) { failed.push(...batch.map((b) => ({ phone: b.phone, error: waErr(out) }))); break; }
            sent += out.sent || 0;
            failed.push(...(out.failed || []));
            batch.forEach((b) => { const c = A.customers.find((x) => x.phone === b.phone); if (c && !(out.failed || []).some((f) => f.phone === b.phone)) c.last_offer_at = new Date().toISOString(); });
        }
        s.busy = false;
        s.progress = `✅ انرسل لـ ${sent} عميل${failed.length ? ` · ما وصل لـ ${failed.length}${failed[0] && failed[0].error ? ` (${failed[0].error.slice(0, 80)})` : ""}` : ""}`;
        renderWa(true);
        toast(`انرسل العرض لـ ${sent} عميل`);
    }

    // ---------- الأحداث ----------
    async function waClick(d) {
        const w = waState();
        if (d.a === "wa-open") { await openWa(); return true; }
        if (!$("#waBody")) return false;
        if (d.a === "wa-home") { w.screen = "home"; w.chat = null; renderWa(); waLoadChats().then(() => { if (w.screen === "home") renderWa(true); }); return true; }
        if (d.a === "wa-try") { w.screen = "try"; renderWa(); setTimeout(() => $("#waTryInput")?.focus(), 50); return true; }
        if (d.a === "wa-settings") { w.screen = "settings"; renderWa(); return true; }
        if (d.a === "wa-setup") { w.screen = "setup"; w.conn = null; renderWa(); if (waConnected()) { w.conn = await waCall({ task: "status" }); if (w.screen === "setup") renderWa(true); } return true; }
        if (d.a === "wa-offers") {
            w.screen = "offers";
            renderWa();
            if (!A.customersLoaded) loadCustomers().then(() => { if (w.screen === "offers") renderWa(true); }).catch(() => {});
            if (waConnected() && !Array.isArray(w.tpls)) await waLoadTpls();
            return true;
        }
        if (d.a === "wa-tpl-reload") { w.tpls = null; renderWa(true); await waLoadTpls(); return true; }
        if (d.a === "wa-tpl-name") { const b = $("#waTplBody"); if (b) { const p = b.selectionStart ?? b.value.length; b.value = b.value.slice(0, p) + "{name}" + b.value.slice(p); b.focus(); } return true; }
        if (d.a === "wa-tpl-ai") { await waAiTpl(); return true; }
        if (d.a === "wa-broadcast") { await waBroadcast(); return true; }
        if (d.a === "wa-resume") { await waSetPause(false); return true; }
        if (d.a === "wa-pause") { await waSetPause(true); return true; }
        if (d.a === "wa-try-reset") { w.tryMsgs = []; renderWa(); return true; }
        if (d.waChat) { await waOpenChat(d.waChat); return true; }
        if (d.waFilter) { w.filter = d.waFilter; renderWa(true); return true; }
        if (d.waCountry) { w.tryCountry = d.waCountry; w.tryMsgs = []; renderWa(); return true; }
        if (d.waQ) { await waTryAsk(d.waQ); return true; }
        if (d.waTpl) { w.tplSel = d.waTpl; w.sending = { aud: waAudKind() }; renderWa(true); return true; }
        if (d.waAud) { w.sending = { ...(w.sending || {}), aud: d.waAud, vars: $$("[data-wa-var]").map((i) => i.value) }; renderWa(true); return true; }
        if (d.copyWa !== undefined) {
            try { await navigator.clipboard.writeText(d.copyWa); toast("انسخ ✓"); } catch { toast(d.copyWa); }
            return true;
        }
        return false;
    }

    async function waChange(t) {
        if (t.id === "waEnabled") {
            const on = t.checked;
            try {
                await waSaveCfg({ enabled: on });
                toast(on ? (waConnected() ? "الوكيل شغّال ✓ يرد على زبائنك" : "تفعّل ✓ يبدأ يرد بعد الربط") : "وقف الوكيل. الرسائل تنحفظ بدون رد.");
                renderWa(true);
            } catch {
                t.checked = !on;
                toast("تعذّر الحفظ. حاول مرة ثانية.");
            }
            return true;
        }
        return false;
    }

    function waSubmit(form) {
        if (form.id === "waSendForm") { waSendReply(form); return true; }
        if (form.id === "waTryForm") { const i = $("#waTryInput"); const v = String(i.value || "").trim(); i.value = ""; waTryAsk(v); return true; }
        if (form.id === "waSetForm") { waSaveSettings(form); return true; }
        if (form.id === "waConnForm") { waSaveConn(form); return true; }
        if (form.id === "waTplForm") { waCreateTpl(form); return true; }
        return false;
    }

    async function loadWaHome() {
        try {
            const el = $("#homeWa");
            if (!el) return;
            const [{ data: s }, { data: needs }] = await Promise.all([
                sb.from("wa_settings").select("config").eq("id", 1).maybeSingle(),
                sb.from("wa_chats").select("phone").eq("needs_owner", true).limit(100)
            ]);
            const c = (s && s.config) || {};
            const count = (needs || []).length;
            if (count) { el.textContent = count === 1 ? "محادثة وحدة تحتاجك" : `${count} محادثات تحتاجك`; el.classList.add("hot"); }
            else el.textContent = c.enabled && c.phone_number_id ? "شغّال: يرد على زبائنك الحين" : c.phone_number_id ? "موقّف — شغّله بضغطة" : "يرد على زبائنك 24 ساعة ويسجّل طلباتهم";
        } catch {
            /* اختياري */
        }
    }

    window.ATHR_ADMIN = { open, close };
})();
