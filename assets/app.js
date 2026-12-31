/* Time Tale Learning × Agragami Classes — Shared Client Logic */
(function () {
  const CFG = window.TTL_CONFIG;
  if (!CFG) return;

  const SESSION_KEY = "ttl_supabase_session_v1";

  let refreshPromise = null;

  function readRawSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function isSessionExpired(s, skewSec) {
    if (!s || !s.expires_at) return false;
    return Date.now() / 1000 > s.expires_at - (skewSec || 30);
  }

  function readSession() {
    const s = readRawSession();
    if (!s) return null;
    // Keep session alive across refresh if refresh_token exists so ensureFreshSession() can renew it silently
    if (isSessionExpired(s, 30) && !s.refresh_token) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return s;
  }

  function saveSession(data) {
    try {
      if (!data) localStorage.removeItem(SESSION_KEY);
      else localStorage.setItem(SESSION_KEY, JSON.stringify(data));
    } catch {}
  }

  async function refreshSession() {
    if (refreshPromise) return refreshPromise;
    const s = readRawSession();
    if (!s || !s.refresh_token) return null;
    refreshPromise = (async function () {
      try {
        const res = await fetch(CFG.SUPABASE_URL + "/auth/v1/token?grant_type=refresh_token", {
          method: "POST",
          headers: {
            apikey: CFG.SUPABASE_PUBLISHABLE_KEY,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ refresh_token: s.refresh_token })
        });
        if (!res.ok) {
          // Only clear session if Supabase explicitly rejects the refresh token
          if (res.status === 400 || res.status === 401 || res.status === 403) {
            saveSession(null);
            emitAuthChange();
          }
          return null;
        }
        const data = await res.json();
        if (!data || !data.access_token) return null;
        const expires_at = data.expires_at || (Math.floor(Date.now() / 1000) + (data.expires_in || 3600));
        const next = {
          access_token: data.access_token,
          refresh_token: data.refresh_token || s.refresh_token,
          user: data.user || s.user,
          isTeacher: Boolean(s.isTeacher),
          expires_at: expires_at
        };
        saveSession(next);
        syncAuthButtons();
        return next;
      } catch {
        // Network blip: keep existing session in storage so user isn't kicked out offline
        return readRawSession();
      } finally {
        refreshPromise = null;
      }
    })();
    return refreshPromise;
  }

  async function ensureFreshSession() {
    const s = readRawSession();
    if (!s) return null;
    if (isSessionExpired(s, 60) && s.refresh_token) {
      return refreshSession();
    }
    if (isSessionExpired(s, 30) && !s.refresh_token) {
      saveSession(null);
      return null;
    }
    return s;
  }

  function authHeaders(extra, sessionObj) {
    const h = Object.assign({ apikey: CFG.SUPABASE_PUBLISHABLE_KEY }, extra || {});
    const s = sessionObj !== undefined ? sessionObj : readRawSession();
    if (s && s.access_token && !isSessionExpired(s, 10)) {
      h.Authorization = "Bearer " + s.access_token;
    }
    return h;
  }

  async function sbRest(path, opts, _retried) {
    const s = await ensureFreshSession();
    const res = await fetch(CFG.SUPABASE_URL + path, Object.assign({}, opts, {
      headers: authHeaders((opts && opts.headers) || {}, s)
    }));
    if (res.status === 401 && !_retried && s && s.refresh_token) {
      const renewed = await refreshSession();
      if (renewed && renewed.access_token) {
        return sbRest(path, opts, true);
      }
    }
    const text = await res.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch { json = text; }
    if (!res.ok) {
      const msg = (json && (json.message || json.error_description || json.error)) || ("Request failed (" + res.status + ")");
      throw new Error(msg);
    }
    return json;
  }

  async function sbRpc(name, body) {
    return sbRest("/rest/v1/rpc/" + name, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body || {})
    });
  }

  async function sbSignIn(email, password) {
    const res = await fetch(CFG.SUPABASE_URL + "/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: {
        apikey: CFG.SUPABASE_PUBLISHABLE_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok || !data.access_token) {
      throw new Error(data.error_description || data.msg || data.message || "Invalid email or password.");
    }
    const expires_at = data.expires_at || (Math.floor(Date.now() / 1000) + (data.expires_in || 3600));
    saveSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token || "",
      user: data.user || { email },
      expires_at
    });
    await verifyTeacherRole();
    emitAuthChange();
    return readSession();
  }

  function emitAuthChange() {
    syncAuthButtons();
    try {
      window.dispatchEvent(new CustomEvent("ttl:authchange", { detail: { session: readSession() } }));
    } catch {}
  }

  async function sbSignUp(email, password, fullName, gender) {
    const meta = {};
    if (fullName) meta.full_name = fullName;
    if (gender === "male" || gender === "female") meta.gender = gender;
    const res = await fetch(CFG.SUPABASE_URL + "/auth/v1/signup", {
      method: "POST",
      headers: {
        apikey: CFG.SUPABASE_PUBLISHABLE_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email: email,
        password: password,
        data: meta
      })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.msg || data.error_description || data.message || "Could not create account.");
    }
    if (data.access_token) {
      const expires_at = data.expires_at || (Math.floor(Date.now() / 1000) + (data.expires_in || 3600));
      saveSession({
        access_token: data.access_token,
        refresh_token: data.refresh_token || "",
        user: data.user || { email: email, user_metadata: { full_name: fullName } },
        expires_at: expires_at
      });
      emitAuthChange();
      return { needsConfirm: false, session: readSession() };
    }
    return { needsConfirm: true, user: data.user || data };
  }

  function sbSignOut() {
    const s = readRawSession();
    if (s && s.access_token) {
      try {
        fetch(CFG.SUPABASE_URL + "/auth/v1/logout", {
          method: "POST",
          headers: authHeaders({}, s)
        }).catch(function () {});
      } catch {}
    }
    verifyPromise = null;
    saveSession(null);
    emitAuthChange();
  }

  let verifyPromise = null;

  async function verifyTeacherRole(forceFresh) {
    if (verifyPromise && !forceFresh) return verifyPromise;
    verifyPromise = (async function () {
      const s = await ensureFreshSession();
      if (!s || !s.access_token || !s.user) return false;
      const prevTeacher = Boolean(s.isTeacher);
      const prevName = (s.user.user_metadata && s.user.user_metadata.full_name) || "";
      try {
        const metaRole = s.user.app_metadata && s.user.app_metadata.role;
        const uid = s.user.id;
        let isTeacher = metaRole === "teacher";
        let profName = "";
        if (uid) {
          const rows = await sbRest("/rest/v1/profiles?or=(id.eq." + encodeURIComponent(uid) + ",auth_user_id.eq." + encodeURIComponent(uid) + ")&select=role,full_name&limit=1");
          if (Array.isArray(rows) && rows.length > 0) {
            isTeacher = isTeacher || rows[0].role === "teacher";
            if (rows[0].full_name) profName = String(rows[0].full_name).trim();
          } else if (metaRole !== "teacher") {
            isTeacher = false;
          }
        }
        s.isTeacher = isTeacher;
        if (profName) {
          s.user.user_metadata = Object.assign({}, s.user.user_metadata || {}, { full_name: profName });
        }
        saveSession(s);
        if (prevTeacher !== isTeacher || (profName && profName !== prevName)) {
          emitAuthChange();
        }
        return isTeacher;
      } catch {
        return Boolean(s.isTeacher);
      } finally {
        verifyPromise = null;
      }
    })();
    return verifyPromise;
  }

  async function loadOwnProfile() {
    const s = await ensureFreshSession();
    if (!s || !s.access_token || !s.user || !s.user.id) return null;
    const uid = s.user.id;
    const rows = await sbRest(
      "/rest/v1/profiles?or=(id.eq." + encodeURIComponent(uid) + ",auth_user_id.eq." + encodeURIComponent(uid) + ")" +
      "&select=id,full_name,email,phone,role,student_code,class_level,board,batch_mode,student_category,monthly_fee,online_access_until,online_fee_status,school_name,guardian_name,address,status&limit=1"
    );
    return Array.isArray(rows) && rows[0] ? rows[0] : null;
  }

  async function saveOwnProfile(fields) {
    const s = await ensureFreshSession();
    if (!s || !s.access_token || !s.user || !s.user.id) {
      throw new Error("Please sign in first.");
    }
    const cleanName = String(fields.full_name || "").trim();
    const rawDigits = String(fields.phone || "").replace(/\D/g, "");
    const cleanDigits = (rawDigits.length === 12 && rawDigits.startsWith("91"))
      ? rawDigits.slice(2)
      : (rawDigits.length === 11 && rawDigits.startsWith("0") ? rawDigits.slice(1) : rawDigits);
    if (cleanName.length < 2) throw new Error("Please enter your full name.");
    if (cleanDigits && cleanDigits.length !== 10) throw new Error("Phone number must be 10 digits.");

    const existing = await loadOwnProfile();
    const payload = {
      full_name: cleanName,
      phone: cleanDigits || null,
      school_name: String(fields.school_name || "").trim() || null,
      guardian_name: String(fields.guardian_name || "").trim() || null,
      address: String(fields.address || "").trim() || null
    };
    const clsNum = Number(fields.class_level);
    if (clsNum >= 1 && clsNum <= 10) payload.class_level = clsNum;
    const brd = String(fields.board || "").toUpperCase().trim();
    if (brd === "WBBSE" || brd === "CBSE" || brd === "ICSE") payload.board = brd;

    let saved = null;
    if (existing && existing.id) {
      const res = await sbRest("/rest/v1/profiles?id=eq." + encodeURIComponent(existing.id), {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Prefer: "return=representation" },
        body: JSON.stringify(payload)
      });
      saved = Array.isArray(res) && res[0] ? res[0] : Object.assign({}, existing, payload);
    } else {
      const insertBody = Object.assign({
        id: s.user.id,
        auth_user_id: s.user.id,
        email: s.user.email || null,
        role: "student",
        class_level: payload.class_level || 9,
        board: payload.board || "WBBSE"
      }, payload);
      const res = await sbRest("/rest/v1/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json", Prefer: "return=representation" },
        body: JSON.stringify(insertBody)
      });
      saved = Array.isArray(res) && res[0] ? res[0] : insertBody;
    }

    // Sync full_name back into auth user_metadata and local session
    s.user.user_metadata = Object.assign({}, s.user.user_metadata || {}, { full_name: cleanName });
    saveSession(s);
    try {
      await fetch(CFG.SUPABASE_URL + "/auth/v1/user", {
        method: "PUT",
        headers: authHeaders({ "Content-Type": "application/json" }, s),
        body: JSON.stringify({ data: { full_name: cleanName } })
      });
    } catch {}
    emitAuthChange();
    return saved;
  }

  const GENDER_KEY_PREFIX = "ttl_profile_gender_v1_";

  function getUserGender(s) {
    const sess = s !== undefined ? s : readSession();
    if (!sess || !sess.user) return "";
    const metaG = sess.user.user_metadata && sess.user.user_metadata.gender;
    if (metaG === "male" || metaG === "female") return metaG;
    try {
      const uid = sess.user.id || sess.user.email || "me";
      const local = localStorage.getItem(GENDER_KEY_PREFIX + uid);
      if (local === "male" || local === "female") return local;
    } catch {}
    return "";
  }

  function getUserDisplayName(s) {
    const sess = s !== undefined ? s : readSession();
    if (!sess || !sess.user) return "";
    const metaName = sess.user.user_metadata && sess.user.user_metadata.full_name;
    if (metaName && String(metaName).trim()) return String(metaName).trim();
    if (sess.user.email) return sess.user.email.split("@")[0];
    return "Student";
  }

  function avatarImgSrc(gender, base) {
    if (gender === "male") return base + "images/avatar-male.jpg";
    if (gender === "female") return base + "images/avatar-female.jpg";
    return "";
  }

  async function saveUserGender(gender) {
    const g = (gender === "male" || gender === "female") ? gender : "";
    const s = readRawSession();
    if (!s || !s.user) return g;
    const uid = s.user.id || s.user.email || "me";
    try {
      if (g) localStorage.setItem(GENDER_KEY_PREFIX + uid, g);
      else localStorage.removeItem(GENDER_KEY_PREFIX + uid);
    } catch {}
    s.user.user_metadata = Object.assign({}, s.user.user_metadata || {}, { gender: g });
    saveSession(s);
    syncAuthButtons();
    try {
      const fresh = await ensureFreshSession();
      if (fresh && fresh.access_token) {
        await fetch(CFG.SUPABASE_URL + "/auth/v1/user", {
          method: "PUT",
          headers: authHeaders({ "Content-Type": "application/json" }, fresh),
          body: JSON.stringify({ data: { gender: g } })
        });
      }
    } catch {}
    return g;
  }

  function syncAuthButtons() {
    const s = readSession();
    const signedIn = Boolean(s && s.user);
    const isBn = window.TTL_I18N && window.TTL_I18N.getLang() === "bn";
    const isTeacher = Boolean(s && s.isTeacher);
    const base = basePath();
    const gender = signedIn ? getUserGender(s) : "";
    const avSrc = avatarImgSrc(gender, base);
    const dispName = signedIn ? getUserDisplayName(s) : "";
    const shortLabel = signedIn
      ? (isTeacher ? (isBn ? "অ্যাডমিন" : "Admin") : dispName.slice(0, 12))
      : (isBn ? "লগইন" : "Login");

    document.querySelectorAll("[data-auth-nav-btn]").forEach(function (btn) {
      if (signedIn) {
        const iconHtml = avSrc
          ? '<img class="ttl-nav-mini-avatar" src="' + esc(avSrc) + '" alt="">'
          : (isTeacher ? '<i class="fa-solid fa-shield-halved"></i>' : '<i class="fa-solid fa-circle-user"></i>');
        btn.innerHTML = iconHtml + ' <span>' + esc(shortLabel) + '</span>';
      } else {
        btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> <span data-i18n="nav.login">' + esc(shortLabel) + '</span>';
      }
      btn.classList.toggle("is-signed-in", signedIn);
      btn.classList.toggle("is-teacher", isTeacher);
    });

    // Strictly hide Login/Sign Up rows & guest-only links when signed in
    document.querySelectorAll(".ttl-mobile-auth-row, [data-guest-only]").forEach(function (el) {
      el.hidden = signedIn;
    });
    document.querySelectorAll(".ttl-mobile-profile-card, [data-auth-only]").forEach(function (el) {
      el.hidden = !signedIn;
    });
    document.querySelectorAll("[data-teacher-only]").forEach(function (el) {
      el.hidden = !isTeacher;
    });

    // Sync mobile profile card content
    const mpCard = document.getElementById("ttl-mobile-profile-card");
    if (mpCard && signedIn) {
      const mpAv = mpCard.querySelector("[data-mp-avatar]");
      const mpName = mpCard.querySelector("[data-mp-name]");
      const mpRole = mpCard.querySelector("[data-mp-role]");
      const mpProfTxt = mpCard.querySelector("[data-mp-profile-txt]");
      const mpOutTxt = mpCard.querySelector("[data-mp-logout-txt]");
      if (mpAv) {
        mpAv.innerHTML = avSrc
          ? '<img src="' + esc(avSrc) + '" alt="' + esc(dispName) + '">'
          : '<i class="fa-solid fa-circle-user"></i>';
      }
      if (mpName) mpName.textContent = dispName;
      if (mpRole) mpRole.textContent = isTeacher ? (isBn ? "✓ ভেরিফায়েড টিচার / অ্যাডমিন" : "✓ Verified Teacher · Admin") : (isBn ? "স্টুডেন্ট অ্যাকাউন্ট" : "Student Account");
      if (mpProfTxt) mpProfTxt.textContent = isBn ? "আমার প্রোফাইল" : "My Profile";
      if (mpOutTxt) mpOutTxt.textContent = isBn ? "লগ আউট" : "Log Out";
    }

    // Sync homepage hero & 3-door portal CTA labels when signed in
    document.querySelectorAll("[data-portal-cta]").forEach(function (btn) {
      btn.innerHTML = signedIn
        ? '<i class="fa-solid fa-circle-user"></i> <span>' + (isBn ? "আমার প্রোফাইল" : "My Profile") + '</span>'
        : '<i class="fa-solid fa-right-to-bracket"></i> <span data-i18n="hero.ctaPortal">' + (isBn ? "স্টুডেন্ট পোর্টাল" : "Student Portal") + '</span>';
    });
    document.querySelectorAll("[data-portal-door-cta]").forEach(function (el) {
      el.textContent = signedIn
        ? (isBn ? "প্রোফাইল খুলুন" : "Open Profile")
        : (isBn ? "লগইন" : "Sign In");
    });
  }

  function waUrl(message) {
    return "https://wa.me/" + CFG.PHONE_RAW + "?text=" + encodeURIComponent(message || "Hello, I want to know about Offline Batches / Online Classes at Time Tale Learning.");
  }

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function copyText(text, btn, okLabel) {
    const done = function () {
      if (!btn) return;
      const prev = btn.innerHTML;
      btn.innerHTML = '<i class="fa-solid fa-check"></i> ' + (okLabel || "Copied!");
      setTimeout(function () { btn.innerHTML = prev; }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else {
      fallback();
    }
    function fallback() {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch {}
      ta.remove();
      done();
    }
  }

  function shareLocation(btn) {
    const shareText = CFG.BRAND + " (" + CFG.SUB_BRAND + ")\nAddress: " + CFG.ADDRESS + "\nGoogle Maps: " + CFG.MAP_SHARE_URL;
    if (navigator.share) {
      navigator.share({ title: CFG.BRAND + " — Naihati Center Location", text: shareText, url: CFG.MAP_SHARE_URL }).catch(function () {});
    } else {
      window.open(waUrl(shareText), "_blank", "noopener,noreferrer");
      if (btn) copyText(CFG.MAP_SHARE_URL, btn, "Link Shared");
    }
  }

  /* ---------- Build shared Header & Footer ---------- */
  function basePath() {
    return document.body.getAttribute("data-base") || "./";
  }

  function activePage() {
    return document.body.getAttribute("data-page") || "home";
  }

  function injectChrome() {
    const base = basePath();
    const page = activePage();
    const navItems = [
      { id: "home", key: "nav.home", label: "Home", href: base + "index.html" },
      { id: "offline", key: "nav.batches", label: "Batches", href: base + "offline-batches/" },
      { id: "notes", key: "nav.notes", label: "Notes & PYQ", href: base + "notes/" },
      { id: "fees", key: "nav.fees", label: "Fees", href: base + "fees/" },
      { id: "location", key: "nav.location", label: "Location", href: base + "location/" }
    ];

    const headerMount = document.getElementById("site-header-mount");
    if (headerMount) {
      const linksHtml = navItems.map(function (it) {
        return '<a href="' + it.href + '"' + (it.id === page ? ' aria-current="page"' : '') + ' data-i18n="' + it.key + '">' + esc(it.label) + '</a>';
      }).join("");

      const langToggleHtml =
        '<div class="ttl-lang-toggle" role="group" aria-label="Language">' +
          '<button type="button" class="ttl-lang-btn is-active" data-lang="en" aria-pressed="true">EN</button>' +
          '<button type="button" class="ttl-lang-btn" data-lang="bn" aria-pressed="false">বাংলা</button>' +
        '</div>';

      headerMount.innerHTML =
        '<div class="topbar"><div class="wrap">' +
          '<span><i class="fa-solid fa-location-dot"></i> ' + esc(CFG.ADDRESS_SHORT) + '</span>' +
          '<div class="topbar-links">' +
            '<a href="tel:+' + CFG.PHONE_RAW + '"><i class="fa-solid fa-phone"></i> ' + esc(CFG.PHONE_DISPLAY) + '</a>' +
            '<a href="' + CFG.MAP_SHARE_URL + '" target="_blank" rel="noopener"><i class="fa-solid fa-map-location-dot"></i> Google Map</a>' +
          '</div>' +
        '</div></div>' +
        '<header class="site-header"><div class="wrap nav-inner">' +
          '<a class="brand" href="' + base + 'index.html">' +
            '<span class="brand-mark"><img src="' + base + 'images/logo.png" alt="Time Tale Learning × Agragami Classes logo"></span>' +
            '<span class="brand-text"><b>' + esc(CFG.BRAND) + '</b><small>' + esc(CFG.SUB_BRAND) + '</small></span>' +
          '</a>' +
          '<nav class="nav-links" aria-label="Primary navigation">' + linksHtml + '</nav>' +
          '<div class="nav-actions">' +
            langToggleHtml +
            '<button type="button" class="btn-app-nav ttl-login-btn" data-open-auth="login" data-auth-nav-btn><i class="fa-solid fa-right-to-bracket"></i> <span data-i18n="nav.login">Login</span></button>' +
            '<button type="button" class="btn-app-nav" data-open-app><i class="fa-solid fa-mobile-screen-button"></i> <span data-i18n="nav.app">App</span></button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-open-lead><i class="fa-solid fa-paper-plane"></i> <span data-i18n="nav.bookDemo">Book Free Demo</span></button>' +
            '<button type="button" class="nav-toggle" id="nav-toggle-btn" aria-label="Toggle menu" aria-expanded="false"><i class="fa-solid fa-bars"></i></button>' +
          '</div>' +
        '</div>' +
        '<nav class="mobile-nav" id="mobile-nav" aria-label="Mobile navigation">' +
          '<div class="ttl-mobile-lang">' + langToggleHtml + '</div>' +
          linksHtml +
          '<div class="ttl-mobile-auth-row" data-guest-only>' +
            '<button type="button" class="btn btn-outline btn-sm" data-open-auth="login"><i class="fa-solid fa-right-to-bracket"></i> <span data-i18n="nav.login">Login</span></button>' +
            '<button type="button" class="btn btn-brand btn-sm" data-open-auth="signup"><i class="fa-solid fa-user-plus"></i> <span data-i18n="nav.signup">Sign Up</span></button>' +
          '</div>' +
          '<div class="ttl-mobile-profile-card" id="ttl-mobile-profile-card" hidden>' +
            '<div class="ttl-mp-head">' +
              '<div class="ttl-mp-avatar" data-mp-avatar><i class="fa-solid fa-circle-user"></i></div>' +
              '<div class="ttl-mp-info"><strong data-mp-name>Account</strong><small data-mp-role>Student Account</small></div>' +
            '</div>' +
            '<div class="ttl-mp-actions">' +
              '<button type="button" class="btn btn-outline btn-sm" data-open-auth="profile"><i class="fa-solid fa-id-badge"></i> <span data-mp-profile-txt>My Profile</span></button>' +
              '<button type="button" class="btn btn-brand btn-sm" data-quick-logout><i class="fa-solid fa-right-from-bracket"></i> <span data-mp-logout-txt>Log Out</span></button>' +
            '</div>' +
          '</div>' +
          '<a class="btn btn-primary btn-block" href="' + base + 'teacher-admin/" data-teacher-only hidden style="margin-top:8px;"><i class="fa-solid fa-shield-halved"></i> Teacher Admin Panel</a>' +
          '<button type="button" class="btn btn-outline btn-block mobile-cta" data-open-app><i class="fa-solid fa-download"></i> <span data-i18n="nav.downloadApp">Download App</span></button>' +
          '<button type="button" class="btn btn-primary btn-block" style="margin-top:8px;" data-open-lead><i class="fa-solid fa-paper-plane"></i> <span data-i18n="nav.bookDemo">Book Free Demo</span></button>' +
        '</nav></header>' +
        '<div class="ticker-strip" aria-label="Highlights"><div class="ticker-track">' +
          '<span class="ticker-item"><i class="fa-solid fa-circle-check"></i> Class 1–10 · WBBSE · CBSE · ICSE</span>' +
          '<span class="ticker-item"><i class="fa-solid fa-unlock"></i> All Classes Chapter 1 Free</span>' +
          '<span class="ticker-item"><i class="fa-solid fa-school"></i> Offline Fee Paid = All Online Access Free</span>' +
          '<span class="ticker-item"><i class="fa-solid fa-indian-rupee-sign"></i> Fixed Fees: ₹800 · ₹1,000 · ₹1,500 · Online ₹49/mo</span>' +
          '<span class="ticker-item"><i class="fa-solid fa-users"></i> Max 10 Students / Batch · Naihati Center</span>' +
          '<span class="ticker-item"><i class="fa-solid fa-calendar-star"></i> Weekly Class Tests &amp; Monthly Exams</span>' +
          '<span class="ticker-item" aria-hidden="true"><i class="fa-solid fa-circle-check"></i> Class 1–10 · WBBSE · CBSE · ICSE</span>' +
          '<span class="ticker-item" aria-hidden="true"><i class="fa-solid fa-unlock"></i> All Classes Chapter 1 Free</span>' +
          '<span class="ticker-item" aria-hidden="true"><i class="fa-solid fa-school"></i> Offline Fee Paid = All Online Access Free</span>' +
          '<span class="ticker-item" aria-hidden="true"><i class="fa-solid fa-indian-rupee-sign"></i> Fixed Fees: ₹800 · ₹1,000 · ₹1,500 · Online ₹49/mo</span>' +
          '<span class="ticker-item" aria-hidden="true"><i class="fa-solid fa-users"></i> Max 10 Students / Batch · Naihati Center</span>' +
          '<span class="ticker-item" aria-hidden="true"><i class="fa-solid fa-calendar-star"></i> Weekly Class Tests &amp; Monthly Exams</span>' +
        '</div></div>';

      const headerEl = headerMount.querySelector(".site-header");
      if (headerEl) {
        const onScroll = function () { headerEl.classList.toggle("scrolled", window.scrollY > 12); };
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
      }

      const toggle = document.getElementById("nav-toggle-btn");
      const mnav = document.getElementById("mobile-nav");
      if (toggle && mnav) {
        toggle.addEventListener("click", function () {
          const open = mnav.classList.toggle("open");
          if (headerEl) headerEl.classList.toggle("menu-open", open);
          toggle.setAttribute("aria-expanded", String(open));
        });
      }
    }

    const footerMount = document.getElementById("site-footer-mount");
    if (footerMount) {
      footerMount.innerHTML =
        '<footer class="site-footer"><div class="wrap">' +
          '<div class="footer-grid">' +
            '<div>' +
              '<h4>' + esc(CFG.BRAND) + ' × Agragami Classes</h4>' +
              '<p style="font-size:14px;line-height:1.65;max-width:340px;" data-i18n="footer.desc">Time Tale Learning × Agragami Classes — concept-first Math &amp; Science academy and unified Student Portal for Class 1–10 (WBBSE · CBSE · ICSE), Naihati.</p>' +
              '<p style="font-size:13.5px;margin-top:12px;"><i class="fa-solid fa-location-dot" style="color:#0d7a55;margin-right:6px;"></i>' + esc(CFG.ADDRESS) + '</p>' +
            '</div>' +
            '<div><h4 data-i18n="footer.pages">Pages</h4><ul>' +
              '<li><a href="' + base + 'index.html" data-i18n="nav.home">Home</a></li>' +
              '<li><a href="' + base + 'offline-batches/" data-i18n="nav.batches">Offline Batches</a></li>' +
              '<li><a href="' + base + 'notes/" data-i18n="funnel.chip.notes">Important Notes &amp; PYQ</a></li>' +
              '<li><a href="' + base + 'courses/">Special Courses</a></li>' +
              '<li><a href="' + base + 'algebra-foundation/">Algebra Foundation (Class 5–8)</a></li>' +
              '<li><a href="' + base + 'classes/">Class 1–10 Syllabus</a></li>' +
              '<li><a href="' + base + 'fees/" data-i18n="nav.fees">Fixed Fees</a></li>' +
              '<li><a href="' + base + 'location/" data-i18n="nav.location">Location &amp; Map</a></li>' +
              '<li><a href="' + base + 'reviews/" data-i18n="funnel.chip.reviews">Reviews &amp; Gallery</a></li>' +
              '<li><a href="' + base + 'careers/" data-i18n="nav.careers">Grow With Us (Careers)</a></li>' +
              '<li><a href="' + base + 'contact/" data-i18n="funnel.chip.contact">Contact &amp; Status</a></li>' +
            '</ul></div>' +
            '<div><h4 data-i18n="footer.connect">Connect</h4><ul>' +
              '<li><a href="tel:+' + CFG.PHONE_RAW + '">' + esc(CFG.PHONE_DISPLAY) + '</a></li>' +
              '<li><a href="' + waUrl() + '" target="_blank" rel="noopener">WhatsApp Chat</a></li>' +
              '<li><a href="' + CFG.MAP_SHARE_URL + '" target="_blank" rel="noopener">Open Google Maps</a></li>' +
              '<li><a href="' + CFG.YOUTUBE_URL + '" target="_blank" rel="noopener">YouTube Channel</a></li>' +
              '<li><a href="' + CFG.INSTAGRAM_URL + '" target="_blank" rel="noopener">Instagram</a></li>' +
              '<li><a href="' + CFG.APP_URL + '" target="_blank" rel="noopener">Download App / Portal</a></li>' +
            '</ul></div>' +
            '<div><h4 data-i18n="footer.policies">Policies &amp; Portal</h4><ul>' +
              '<li><a href="' + base + 'teacher-admin/">Teacher Admin Panel</a></li>' +
              '<li><a href="' + base + 'notes/#account">Student / Teacher Login</a></li>' +
              '<li><a href="' + base + 'privacy-policy/">Privacy Policy</a></li>' +
              '<li><a href="' + base + 'terms-and-conditions/">Terms &amp; Conditions</a></li>' +
              '<li><a href="' + base + 'refund-policy/">Refund Policy</a></li>' +
            '</ul></div>' +
          '</div>' +
          '<div class="footer-bottom">' +
            '<span>© ' + new Date().getFullYear() + ' ' + esc(CFG.BRAND) + ' × Agragami Classes · Naihati</span>' +
            '<span>All Classes Ch 1 Free · Offline Fee Paid = Full Access Free</span>' +
          '</div>' +
        '</div></footer>' +
        '<a class="wa-float" href="' + waUrl() + '" target="_blank" rel="noopener" aria-label="Message on WhatsApp"><i class="fa-brands fa-whatsapp"></i></a>';
    }
  }

  /* ---------- Lead Form Markup & Submit Handler ---------- */
  function buildLeadFormHtml(prefix) {
    return (
      '<form class="form-grid" id="' + prefix + '-form" novalidate>' +
        '<div class="field">' +
          '<label data-i18n="modal.modeLabel">Choose Learning Mode</label>' +
          '<div class="mode-toggle" data-mode-group>' +
            '<label class="mode-opt selected"><input type="radio" name="mode" value="Offline" checked><i class="fa-solid fa-school"></i> <span data-i18n="modal.modeOff">Offline (Naihati)</span></label>' +
            '<label class="mode-opt"><input type="radio" name="mode" value="Online"><i class="fa-solid fa-laptop"></i> <span data-i18n="modal.modeOn">Online Class</span></label>' +
          '</div>' +
        '</div>' +
        '<div class="form-row">' +
          '<div class="field"><label for="' + prefix + '-name" data-i18n="modal.nameLabel">Student Name *</label><input id="' + prefix + '-name" name="student_name" required placeholder="e.g. Riya Das"></div>' +
          '<div class="field"><label for="' + prefix + '-phone" data-i18n="modal.phoneLabel">Phone / WhatsApp *</label><input id="' + prefix + '-phone" name="phone" type="tel" required inputmode="tel" placeholder="10-digit mobile number"></div>' +
        '</div>' +
        '<div class="form-row">' +
          '<div class="field"><label for="' + prefix + '-class" data-i18n="modal.classLabel">Class *</label><select id="' + prefix + '-class" name="class_level" required>' +
            [1,2,3,4,5,6,7,8,9,10].map(function (c) { return '<option value="' + c + '"' + (c === 10 ? ' selected' : '') + '>Class ' + c + '</option>'; }).join("") +
          '</select></div>' +
          '<div class="field"><label for="' + prefix + '-board" data-i18n="modal.boardLabel">Board *</label><select id="' + prefix + '-board" name="board" required>' +
            '<option value="WBBSE">WBBSE</option><option value="CBSE">CBSE</option><option value="ICSE">ICSE</option>' +
          '</select></div>' +
        '</div>' +
        '<div class="field"><label for="' + prefix + '-guardian" data-i18n="modal.guardianLabel">Parent Name (optional)</label><input id="' + prefix + '-guardian" name="guardian_name" placeholder="Guardian / parent name"></div>' +
        '<div id="' + prefix + '-msg" class="form-msg" hidden></div>' +
        '<button type="submit" class="btn btn-primary btn-lg btn-block" id="' + prefix + '-submit"><i class="fa-solid fa-paper-plane"></i> <span data-i18n="modal.submit">Submit Free Demo Request</span></button>' +
      '</form>'
    );
  }

  function wireLeadForm(formEl, msgEl, submitBtn, defaultMode) {
    if (!formEl) return;

    function syncModeUi(mode) {
      formEl.querySelectorAll(".mode-opt").forEach(function (lbl) {
        const inp = lbl.querySelector("input");
        const active = inp && inp.value === mode;
        if (inp) inp.checked = active;
        lbl.classList.toggle("selected", active);
      });
    }

    if (defaultMode) syncModeUi(defaultMode);

    formEl.querySelectorAll(".mode-opt").forEach(function (lbl) {
      lbl.addEventListener("click", function () {
        const inp = lbl.querySelector("input");
        if (inp) syncModeUi(inp.value);
      });
    });

    formEl.addEventListener("submit", async function (ev) {
      ev.preventDefault();
      const fd = new FormData(formEl);
      const student_name = String(fd.get("student_name") || "").trim();
      const phone = String(fd.get("phone") || "").replace(/\D/g, "");
      const class_level = Number(fd.get("class_level") || 10);
      const board = String(fd.get("board") || "WBBSE");
      const mode = String(fd.get("mode") || "Offline");
      const guardian_name = String(fd.get("guardian_name") || "").trim();

      if (student_name.length < 2 || phone.length < 10) {
        msgEl.hidden = false;
        msgEl.className = "form-msg err";
        msgEl.textContent = "Please enter the student's name and a valid 10-digit phone number.";
        return;
      }

      const prevHtml = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...';
      msgEl.hidden = true;

      try {
        const data = await sbRpc("submit_admission_request", {
          p_student_name: student_name,
          p_guardian_name: guardian_name || null,
          p_phone: phone,
          p_class_level: class_level,
          p_board: board,
          p_mode: mode
        });
        const code = (data && (data.tracking_code || data.student_code)) || "RECEIVED";
        const dup = data && data.duplicate;
        const waMsg = "Hello, I submitted a " + mode + " demo request.\nName: " + student_name + "\nClass: " + class_level + " (" + board + ")\nPhone: " + phone + "\nRef ID: " + code;
        msgEl.hidden = false;
        msgEl.className = "form-msg ok";
        msgEl.innerHTML =
          (dup ? "We already have your request! " : "Request submitted! ") +
          "Your Tracking ID: <strong>" + esc(code) + "</strong>. " +
          '<a href="' + waUrl(waMsg) + '" target="_blank" rel="noopener" style="text-decoration:underline;font-weight:800;margin-left:4px;">Send on WhatsApp →</a>';
        if (!dup) formEl.reset();
        syncModeUi(mode);
      } catch (err) {
        msgEl.hidden = false;
        msgEl.className = "form-msg err";
        msgEl.textContent = (err && err.message) || "Could not submit right now. Please message us on WhatsApp.";
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = prevHtml;
      }
    });
  }

  /* ---------- Popup Modal ---------- */
  function injectLeadModal() {
    if (document.getElementById("lead-modal")) return;
    const div = document.createElement("div");
    div.innerHTML =
      '<div class="modal-backdrop" id="lead-modal" hidden role="dialog" aria-modal="true" aria-labelledby="lead-modal-title">' +
        '<div class="modal-dialog">' +
          '<div class="modal-head">' +
            '<div><h3 id="lead-modal-title">Book a Free Demo Class</h3><p style="font-size:13.5px;color:var(--ink-muted);margin-top:2px;">Offline Naihati Batch or Online Portal — we will call you back.</p></div>' +
            '<button type="button" class="modal-close" id="lead-modal-close" aria-label="Close popup">&times;</button>' +
          '</div>' +
          buildLeadFormHtml("popup-lead") +
        '</div>' +
      '</div>';
    document.body.appendChild(div.firstElementChild);

    const modal = document.getElementById("lead-modal");
    const closeBtn = document.getElementById("lead-modal-close");
    const form = document.getElementById("popup-lead-form");
    wireLeadForm(form, document.getElementById("popup-lead-msg"), document.getElementById("popup-lead-submit"), "Offline");

    function openModal(mode) {
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      if (mode) {
        form.querySelectorAll(".mode-opt").forEach(function (lbl) {
          const inp = lbl.querySelector("input");
          const active = inp && inp.value === mode;
          if (inp) inp.checked = active;
          lbl.classList.toggle("selected", active);
        });
      }
      const firstInput = document.getElementById("popup-lead-name");
      if (firstInput) setTimeout(function () { firstInput.focus(); }, 60);
    }

    function closeModal() {
      modal.hidden = true;
      document.body.style.overflow = "";
    }

    closeBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", function (ev) {
      if (ev.target === modal) closeModal();
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !modal.hidden) closeModal();
    });
    document.addEventListener("click", function (ev) {
      const btn = ev.target.closest("[data-open-lead]");
      if (btn) {
        ev.preventDefault();
        openModal(btn.getAttribute("data-lead-mode") || "Offline");
      }
      const copyBtn = ev.target.closest("[data-copy-address]");
      if (copyBtn) {
        copyText(CFG.ADDRESS + "\nGoogle Maps: " + CFG.MAP_SHARE_URL, copyBtn, "Address Copied!");
      }
      const shareBtn = ev.target.closest("[data-share-location]");
      if (shareBtn) {
        shareLocation(shareBtn);
      }
    });

    window.TTL = window.TTL || {};
    window.TTL.openLeadModal = openModal;
  }

  /* ---------- Public Data Helpers ---------- */
  async function loadActiveBatches() {
    return sbRest("/rest/v1/offline_batches?select=class_level,board,batch_name,class_days,class_time,max_students&is_active=eq.true&order=class_level.asc");
  }

  async function loadReviews() {
    return sbRest("/rest/v1/parent_reviews?select=parent_name,student_class,board,rating,review_text&is_featured=eq.true&order=created_at.desc&limit=6");
  }

  function renderBatchCards(container, rows) {
    if (!container) return;
    if (!rows || !rows.length) {
      container.innerHTML = '<div class="empty-state"><b>Offline Batches Open for Class 1–10</b>Call or WhatsApp us for the latest slot timing at our Naihati center.</div>';
      return;
    }
    container.innerHTML = rows.map(function (b) {
      return (
        '<article class="batch-card">' +
          '<div class="batch-card-top">' +
            '<span class="batch-class">Class ' + esc(b.class_level) + '</span>' +
            '<span class="badge badge-brand">' + esc(b.board) + '</span>' +
          '</div>' +
          '<div class="batch-details">' +
            '<span><i class="fa-solid fa-users"></i> ' + esc(b.batch_name || "Batch") + ' · Max ' + esc(b.max_students || 15) + ' students</span>' +
            '<span><i class="fa-regular fa-calendar"></i> ' + esc(b.class_days || "Mon, Wed, Fri") + '</span>' +
            '<span><i class="fa-regular fa-clock"></i> ' + esc(b.class_time || "Evening Slot") + '</span>' +
          '</div>' +
          '<button type="button" class="btn btn-outline btn-sm btn-block" data-open-lead data-lead-mode="Offline">Reserve Demo Seat</button>' +
        '</article>'
      );
    }).join("");
  }

  function renderReviewCards(container, rows) {
    if (!container || !rows || !rows.length) return;
    container.innerHTML = rows.slice(0, 3).map(function (r) {
      const stars = "★".repeat(Math.min(5, Math.max(1, Number(r.rating) || 5)));
      return (
        '<article class="review-card">' +
          '<div class="stars" aria-label="' + stars.length + ' out of 5 stars">' + stars + '</div>' +
          '<p class="review-text">“' + esc(r.review_text) + '”</p>' +
          '<div class="review-author"><b>' + esc(r.parent_name) + '</b><small>' + esc(r.student_class) + ' · ' + esc(r.board) + '</small></div>' +
        '</article>'
      );
    }).join("");
  }

  /* ---------- PWA Install / Download App Modal ---------- */
  let deferredInstallPrompt = null;
  window.addEventListener("beforeinstallprompt", function (ev) {
    ev.preventDefault();
    deferredInstallPrompt = ev;
    document.querySelectorAll("[data-install-status]").forEach(function (el) {
      el.textContent = "Ready to install directly on this device";
    });
  });
  window.addEventListener("appinstalled", function () {
    deferredInstallPrompt = null;
    document.querySelectorAll("[data-install-status]").forEach(function (el) {
      el.textContent = "App installed!";
    });
  });

  function registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register(basePath() + "sw.js").catch(function () {});
    }
  }

  function injectAppModal() {
    if (document.getElementById("app-modal")) return;
    const div = document.createElement("div");
    div.innerHTML =
      '<div class="modal-backdrop" id="app-modal" hidden role="dialog" aria-modal="true" aria-labelledby="app-modal-title">' +
        '<div class="modal-dialog">' +
          '<div class="modal-head">' +
            '<div><h3 id="app-modal-title">Download Time Tale Learning App</h3><p style="font-size:13.5px;color:var(--ink-muted);margin-top:2px;">Install on Android, iPhone, or PC in seconds — zero Play Store wait.</p></div>' +
            '<button type="button" class="modal-close" id="app-modal-close" aria-label="Close app popup">&times;</button>' +
          '</div>' +
          '<div class="install-steps">' +
            '<div><i class="fa-brands fa-android"></i><span><strong>Android (Chrome):</strong> Tap <strong>Install App Now</strong> below, or Menu (⋮) → <em>Install app / Add to Home screen</em>.</span></div>' +
            '<div><i class="fa-brands fa-apple"></i><span><strong>iPhone (Safari):</strong> Tap <strong>Share</strong> → <em>Add to Home Screen</em>.</span></div>' +
            '<div><i class="fa-solid fa-desktop"></i><span><strong>Windows / Mac PC:</strong> Click the install icon in the browser address bar.</span></div>' +
          '</div>' +
          '<div style="display:grid;gap:10px;">' +
            '<button type="button" class="btn btn-primary btn-block" id="app-install-now-btn"><i class="fa-solid fa-download"></i> Install App Now</button>' +
            '<a class="btn btn-brand btn-block" href="' + esc(CFG.APP_URL) + '" target="_blank" rel="noopener"><i class="fa-solid fa-up-right-from-square"></i> Open Official Portal App</a>' +
            '<a class="btn btn-wa btn-block" href="' + waUrl("Hello, please send me the Time Tale Learning App link.") + '" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> Get App Link on WhatsApp</a>' +
          '</div>' +
          '<p id="app-install-feedback" style="font-size:13px;color:var(--ink-muted);text-align:center;margin-top:12px;" data-install-status></p>' +
        '</div>' +
      '</div>';
    document.body.appendChild(div.firstElementChild);

    const modal = document.getElementById("app-modal");
    const closeBtn = document.getElementById("app-modal-close");
    const installBtn = document.getElementById("app-install-now-btn");
    const feedback = document.getElementById("app-install-feedback");

    function openAppModal() {
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      if (feedback) {
        feedback.textContent = deferredInstallPrompt
          ? "1-tap install is ready on your browser!"
          : "Follow the quick steps above or open the Official Portal App.";
      }
    }
    function closeAppModal() {
      modal.hidden = true;
      document.body.style.overflow = "";
    }

    closeBtn.addEventListener("click", closeAppModal);
    modal.addEventListener("click", function (ev) { if (ev.target === modal) closeAppModal(); });
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && !modal.hidden) closeAppModal(); });

    installBtn.addEventListener("click", async function () {
      if (deferredInstallPrompt) {
        try {
          deferredInstallPrompt.prompt();
          const res = await deferredInstallPrompt.userChoice;
          feedback.textContent = res && res.outcome === "accepted"
            ? "Installing Time Tale Learning on your home screen!"
            : "Install canceled — you can tap Install App Now anytime.";
          deferredInstallPrompt = null;
        } catch {
          feedback.textContent = "Use browser Menu → Add to Home screen to install.";
        }
      } else {
        feedback.textContent = "Use Chrome Menu (⋮) → Install app, or Safari Share → Add to Home Screen.";
      }
    });

    document.addEventListener("click", function (ev) {
      const trigger = ev.target.closest("[data-open-app]");
      if (trigger) {
        ev.preventDefault();
        openAppModal();
      }
    });
  }

  /* ---------- Local dotLottie Animation Hydrator ---------- */
  let dlPromise = null;
  function loadDotLottie(base) {
    if (dlPromise) return dlPromise;
    dlPromise = import(new URL(base + "vendor/dotlottie/index.js", window.location.href).href)
      .then(function (m) {
        if (m && m.DotLottie && m.DotLottie.setWasmUrl) {
          m.DotLottie.setWasmUrl(new URL(base + "vendor/dotlottie/dotlottie-player.wasm", window.location.href).href);
        }
        return m && m.DotLottie;
      })
      .catch(function () { return null; });
    return dlPromise;
  }

  async function hydrateLottie() {
    const els = Array.prototype.slice.call(document.querySelectorAll("canvas[data-lottie]:not([data-ready])"));
    if (!els.length) return;
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const base = basePath();
    const DL = await loadDotLottie(base);
    if (!DL) return;
    els.forEach(function (c) {
      if (!c.isConnected || c.dataset.ready) return;
      c.dataset.ready = "1";
      const name = c.getAttribute("data-lottie");
      const src = new URL(base + "animations/" + name + ".json", window.location.href).href;
      try {
        new DL({
          canvas: c,
          src: src,
          autoplay: !reduce,
          loop: !reduce,
          renderConfig: { autoResize: true }
        });
      } catch {}
    });
  }

  /* ---------- Smooth Scroll Reveal ---------- */
  function initScrollReveal() {
    const targets = document.querySelectorAll(".reveal");
    if (!targets.length) return;
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) {
      targets.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -30px 0px" });
    targets.forEach(function (el) { io.observe(el); });
    // Safety fallback so nothing ever stays hidden
    setTimeout(function () {
      targets.forEach(function (el) { el.classList.add("is-visible"); });
    }, 1400);
  }

  /* ---------- Universal Login / Sign Up / Account Modal ---------- */
  function injectAuthModal() {
    if (document.getElementById("auth-modal")) return;
    const base = basePath();
    const div = document.createElement("div");
    div.innerHTML =
      '<div class="modal-backdrop" id="auth-modal" hidden role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">' +
        '<div class="modal-dialog ttl-auth-dialog">' +
          '<div class="modal-head">' +
            '<div><h3 id="auth-modal-title" data-i18n="auth.title">Student &amp; Teacher Portal</h3><p id="auth-modal-sub" data-i18n="auth.sub">Sign in or create an account to unlock your notes &amp; chapters.</p></div>' +
            '<button type="button" class="modal-close" id="auth-modal-close" aria-label="Close login popup">&times;</button>' +
          '</div>' +
          '<div id="auth-guest-view">' +
            '<div class="ttl-auth-tabs" role="tablist">' +
              '<button type="button" class="ttl-auth-tab is-active" data-auth-tab="login" role="tab" aria-selected="true" data-i18n="nav.login">Login</button>' +
              '<button type="button" class="ttl-auth-tab" data-auth-tab="signup" role="tab" aria-selected="false" data-i18n="nav.signup">Sign Up</button>' +
            '</div>' +
            '<form class="form-grid" id="auth-login-form" novalidate>' +
              '<div class="field"><label for="auth-login-email" data-i18n="auth.emailLabel">Email *</label><input id="auth-login-email" type="email" required placeholder="student@example.com"></div>' +
              '<div class="field"><label for="auth-login-pass" data-i18n="auth.passLabel">Password *</label><input id="auth-login-pass" type="password" required placeholder="Enter password"></div>' +
              '<div id="auth-login-msg" class="form-msg" hidden></div>' +
              '<button type="submit" class="btn btn-primary btn-block" id="auth-login-submit"><i class="fa-solid fa-right-to-bracket"></i> <span data-i18n="auth.loginBtn">Sign In</span></button>' +
            '</form>' +
            '<form class="form-grid" id="auth-signup-form" hidden novalidate>' +
              '<div class="field"><label for="auth-signup-name" data-i18n="auth.nameLabel">Full Name *</label><input id="auth-signup-name" type="text" required placeholder="e.g. Riya Das"></div>' +
              '<div class="field"><label for="auth-signup-email" data-i18n="auth.emailLabel">Email *</label><input id="auth-signup-email" type="email" required placeholder="student@example.com"></div>' +
              '<div class="field"><label for="auth-signup-pass" data-i18n="auth.passMinLabel">Password (min 6 chars) *</label><input id="auth-signup-pass" type="password" required minlength="6" placeholder="Create password"></div>' +
              '<div class="ttl-gender-block">' +
                '<span class="ttl-gender-lbl" id="auth-signup-gender-lbl">Choose Avatar / Gender (optional)</span>' +
                '<div class="ttl-gender-grid">' +
                  '<button type="button" class="ttl-gender-btn" data-signup-gender="male"><img src="' + base + 'images/avatar-male.jpg" alt=""> <span>Male / ছেলে</span></button>' +
                  '<button type="button" class="ttl-gender-btn" data-signup-gender="female"><img src="' + base + 'images/avatar-female.jpg" alt=""> <span>Female / মেয়ে</span></button>' +
                '</div>' +
              '</div>' +
              '<div id="auth-signup-msg" class="form-msg" hidden></div>' +
              '<button type="submit" class="btn btn-primary btn-block" id="auth-signup-submit"><i class="fa-solid fa-user-plus"></i> <span data-i18n="auth.signupBtn">Create Free Account</span></button>' +
            '</form>' +
          '</div>' +
          '<div id="auth-user-view" hidden>' +
            '<div class="ttl-profile-hero">' +
              '<div class="ttl-avatar-stage">' +
                '<div class="ttl-avatar-ring" aria-hidden="true"></div>' +
                '<div class="ttl-avatar-core" id="auth-avatar-core"><i class="fa-solid fa-circle-user"></i></div>' +
                '<span class="ttl-avatar-spark s1" aria-hidden="true"></span>' +
                '<span class="ttl-avatar-spark s2" aria-hidden="true"></span>' +
                '<span class="ttl-avatar-spark s3" aria-hidden="true"></span>' +
              '</div>' +
              '<h4 class="ttl-profile-name" id="auth-user-name">Account</h4>' +
              '<p class="ttl-profile-email" id="auth-user-email">student@example.com</p>' +
              '<span class="ttl-profile-role" id="auth-user-role">Student Account</span>' +
              '<div class="ttl-profile-meta" id="auth-profile-meta"></div>' +
            '</div>' +
            '<div class="ttl-gender-block">' +
              '<span class="ttl-gender-lbl" id="auth-profile-gender-lbl">Choose Profile Avatar (Male / Female)</span>' +
              '<div class="ttl-gender-grid">' +
                '<button type="button" class="ttl-gender-btn" data-profile-gender="male" aria-pressed="false"><img src="' + base + 'images/avatar-male.jpg" alt=""> <span>Male / ছেলে</span></button>' +
                '<button type="button" class="ttl-gender-btn" data-profile-gender="female" aria-pressed="false"><img src="' + base + 'images/avatar-female.jpg" alt=""> <span>Female / মেয়ে</span></button>' +
              '</div>' +
              '<div class="ttl-gender-msg" id="auth-gender-msg"></div>' +
            '</div>' +
            '<button type="button" class="ttl-prof-toggle" id="auth-prof-toggle" aria-expanded="false"><i class="fa-solid fa-user-pen"></i> <span id="auth-prof-toggle-lbl">Edit Profile Details</span></button>' +
            '<form class="ttl-prof-form" id="auth-prof-form" hidden>' +
              '<div class="ttl-prof-grid">' +
                '<div class="field"><label for="pf-name">Full Name *</label><input id="pf-name" type="text" required placeholder="Your full name"></div>' +
                '<div class="field"><label for="pf-phone">Phone (10 digits)</label><input id="pf-phone" type="tel" maxlength="14" placeholder="8620083601"></div>' +
              '</div>' +
              '<div class="ttl-prof-grid" id="pf-student-row">' +
                '<div class="field"><label for="pf-class">Class</label><select id="pf-class">' +
                  [1,2,3,4,5,6,7,8,9,10].map(function (c) { return '<option value="' + c + '">Class ' + c + '</option>'; }).join("") +
                '</select></div>' +
                '<div class="field"><label for="pf-board">Board</label><select id="pf-board"><option value="WBBSE">WBBSE</option><option value="CBSE">CBSE</option><option value="ICSE">ICSE</option></select></div>' +
              '</div>' +
              '<div class="ttl-prof-grid">' +
                '<div class="field"><label for="pf-school">School / Center</label><input id="pf-school" type="text" placeholder="School name"></div>' +
                '<div class="field"><label for="pf-guardian">Guardian / Alt Contact</label><input id="pf-guardian" type="text" placeholder="Parent / guardian name"></div>' +
              '</div>' +
              '<div class="field"><label for="pf-address">Address / City</label><input id="pf-address" type="text" placeholder="Naihati, West Bengal"></div>' +
              '<p class="ttl-prof-note" id="pf-readonly-note"></p>' +
              '<div id="auth-prof-msg" class="form-msg" hidden></div>' +
              '<button type="submit" class="ttl-btn-mint" id="auth-prof-save" style="width:100%;justify-content:center;"><i class="fa-solid fa-floppy-disk"></i> <span id="auth-prof-save-lbl">Save Profile</span></button>' +
            '</form>' +
            '<div class="ttl-account-actions">' +
              '<a class="ttl-btn-mint" href="' + base + 'teacher-admin/" data-teacher-only hidden><i class="fa-solid fa-shield-halved"></i> <span>Open Teacher Admin Panel</span></a>' +
              '<a class="ttl-btn-glass" href="' + base + 'notes/"><i class="fa-solid fa-book-open"></i> <span data-i18n="funnel.chip.notes">Important Notes &amp; PYQ</span></a>' +
              '<button type="button" class="ttl-btn-glass" id="auth-logout-btn"><i class="fa-solid fa-right-from-bracket"></i> <span data-i18n="auth.logoutBtn">Log Out</span></button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(div.firstElementChild);

    const modal = document.getElementById("auth-modal");
    const closeBtn = document.getElementById("auth-modal-close");
    const guestView = document.getElementById("auth-guest-view");
    const userView = document.getElementById("auth-user-view");
    const userEmailEl = document.getElementById("auth-user-email");
    const tabs = modal.querySelectorAll("[data-auth-tab]");
    const loginForm = document.getElementById("auth-login-form");
    const signupForm = document.getElementById("auth-signup-form");
    const loginMsg = document.getElementById("auth-login-msg");
    const signupMsg = document.getElementById("auth-signup-msg");

    function setTab(mode) {
      tabs.forEach(function (t) {
        const active = t.getAttribute("data-auth-tab") === mode;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });
      loginForm.hidden = mode !== "login";
      signupForm.hidden = mode !== "signup";
      loginMsg.hidden = true;
      signupMsg.hidden = true;
    }

    let signupGender = "";
    const userNameEl = document.getElementById("auth-user-name");
    const userRoleEl = document.getElementById("auth-user-role");
    const profileMetaEl = document.getElementById("auth-profile-meta");
    const avatarCoreEl = document.getElementById("auth-avatar-core");
    const genderMsgEl = document.getElementById("auth-gender-msg");
    const modalTitleEl = document.getElementById("auth-modal-title");
    const modalSubEl = document.getElementById("auth-modal-sub");
    const profToggleBtn = document.getElementById("auth-prof-toggle");
    const profToggleLbl = document.getElementById("auth-prof-toggle-lbl");
    const profForm = document.getElementById("auth-prof-form");
    const profMsg = document.getElementById("auth-prof-msg");
    const pfReadonlyNote = document.getElementById("pf-readonly-note");
    const pfStudentRow = document.getElementById("pf-student-row");

    async function hydrateProfileDetails(s) {
      const isBn = window.TTL_I18N && window.TTL_I18N.getLang() === "bn";
      try {
        const prof = await loadOwnProfile();
        if (!prof) {
          document.getElementById("pf-name").value = getUserDisplayName(s);
          return;
        }
        if (prof.full_name && userNameEl) userNameEl.textContent = prof.full_name;
        const chips = [];
        if (prof.role === "teacher") {
          chips.push('<span class="ttl-profile-chip is-mint"><i class="fa-solid fa-shield-check"></i> Full Admin Access</span>');
        } else {
          if (prof.student_code) chips.push('<span class="ttl-profile-chip is-mint">' + esc(prof.student_code) + '</span>');
          if (prof.class_level) chips.push('<span class="ttl-profile-chip">Class ' + esc(prof.class_level) + (prof.board ? ' · ' + esc(prof.board) : '') + '</span>');
          if (prof.batch_mode) chips.push('<span class="ttl-profile-chip">' + esc(prof.batch_mode) + '</span>');
          if (prof.online_access_until) chips.push('<span class="ttl-profile-chip is-mint">Access till ' + esc(String(prof.online_access_until).slice(0, 10)) + '</span>');
        }
        if (profileMetaEl) profileMetaEl.innerHTML = chips.join("");
        document.getElementById("pf-name").value = prof.full_name || getUserDisplayName(s);
        document.getElementById("pf-phone").value = prof.phone || "";
        document.getElementById("pf-class").value = String(prof.class_level || 9);
        document.getElementById("pf-board").value = prof.board || "WBBSE";
        document.getElementById("pf-school").value = prof.school_name || "";
        document.getElementById("pf-guardian").value = prof.guardian_name || "";
        document.getElementById("pf-address").value = prof.address || "";
        if (pfStudentRow) pfStudentRow.hidden = prof.role === "teacher";
        if (pfReadonlyNote) {
          pfReadonlyNote.textContent = prof.role === "teacher"
            ? (isBn ? "টিচার/অ্যাডমিন অ্যাকাউন্ট — আপনার সব কন্টেন্ট ও কোর্স ম্যানেজমেন্ট অ্যাক্সেস চালু আছে।" : "Teacher / Admin account — full course & content management enabled.")
            : (isBn ? "নিরাপত্তার জন্য ফি, রোল, ব্যাচ মোড ও ভ্যালিডিটি কেবল অ্যাডমিন পরিবর্তন করতে পারবেন।" : "Fee status, role, batch mode & access validity can only be updated by Teacher/Admin.");
        }
      } catch {
        document.getElementById("pf-name").value = getUserDisplayName(s);
      }
    }

    function renderProfileView(s, animatePop) {
      const isBn = window.TTL_I18N && window.TTL_I18N.getLang() === "bn";
      const gender = getUserGender(s);
      const dispName = getUserDisplayName(s);
      const src = avatarImgSrc(gender, base);
      if (modalTitleEl) modalTitleEl.textContent = isBn ? "আমার প্রোফাইল" : "My Profile";
      if (modalSubEl) modalSubEl.textContent = isBn ? "আপনার অবতার, প্রোফাইল তথ্য ও দ্রুত অ্যাক্সেস ম্যানেজ করুন।" : "Manage your avatar, profile details & quick access.";
      if (userNameEl) userNameEl.textContent = dispName;
      if (userEmailEl) userEmailEl.textContent = (s.user && s.user.email) || "";
      if (userRoleEl) userRoleEl.textContent = s.isTeacher ? (isBn ? "✓ ভেরিফায়েড টিচার / অ্যাডমিন" : "✓ Verified Teacher · Admin") : (isBn ? "স্টুডেন্ট অ্যাকাউন্ট" : "Student Account");
      if (profToggleLbl) profToggleLbl.textContent = isBn ? "প্রোফাইল তথ্য এডিট করুন" : "Edit Profile Details";
      const saveLbl = document.getElementById("auth-prof-save-lbl");
      if (saveLbl) saveLbl.textContent = isBn ? "তথ্য সেভ করুন" : "Save Profile";
      if (avatarCoreEl) {
        avatarCoreEl.innerHTML = src
          ? '<img src="' + esc(src) + '" alt="' + esc(dispName) + '">'
          : '<i class="fa-solid fa-circle-user"></i>';
        if (animatePop) {
          avatarCoreEl.classList.remove("is-pop");
          void avatarCoreEl.offsetWidth;
          avatarCoreEl.classList.add("is-pop");
        }
      }
      modal.querySelectorAll("[data-profile-gender]").forEach(function (btn) {
        const active = btn.getAttribute("data-profile-gender") === gender;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      const lbl = document.getElementById("auth-profile-gender-lbl");
      if (lbl) lbl.textContent = isBn ? "প্রোফাইল অবতার নির্বাচন করুন (Male / Female)" : "Choose Profile Avatar (Male / Female)";
    }

    function openAuthModal(mode) {
      const s = readSession();
      const isBn = window.TTL_I18N && window.TTL_I18N.getLang() === "bn";
      if (genderMsgEl) genderMsgEl.textContent = "";
      if (profMsg) profMsg.hidden = true;
      if (s && s.user) {
        guestView.hidden = true;
        userView.hidden = false;
        const showForm = mode === "edit";
        if (profForm) profForm.hidden = !showForm;
        if (profToggleBtn) profToggleBtn.setAttribute("aria-expanded", String(showForm));
        renderProfileView(s, false);
        hydrateProfileDetails(s);
      } else {
        if (modalTitleEl) modalTitleEl.textContent = isBn ? "স্টুডেন্ট ও টিচার পোর্টাল" : "Student & Teacher Portal";
        if (modalSubEl) modalSubEl.textContent = isBn ? "নোটস ও অধ্যায় আনলক করতে লগইন বা অ্যাকাউন্ট খুলুন।" : "Sign in or create a free account to access your notes & chapters.";
        guestView.hidden = false;
        userView.hidden = true;
        setTab(mode === "signup" ? "signup" : "login");
      }
      modal.hidden = false;
      document.body.style.overflow = "hidden";
    }

    if (profToggleBtn && profForm) {
      profToggleBtn.addEventListener("click", function () {
        const willOpen = profForm.hidden;
        profForm.hidden = !willOpen;
        profToggleBtn.setAttribute("aria-expanded", String(willOpen));
        if (willOpen && profMsg) profMsg.hidden = true;
      });
      profForm.addEventListener("submit", async function (ev) {
        ev.preventDefault();
        const isBn = window.TTL_I18N && window.TTL_I18N.getLang() === "bn";
        const btn = document.getElementById("auth-prof-save");
        btn.disabled = true;
        profMsg.hidden = true;
        try {
          await saveOwnProfile({
            full_name: document.getElementById("pf-name").value,
            phone: document.getElementById("pf-phone").value,
            class_level: document.getElementById("pf-class").value,
            board: document.getElementById("pf-board").value,
            school_name: document.getElementById("pf-school").value,
            guardian_name: document.getElementById("pf-guardian").value,
            address: document.getElementById("pf-address").value
          });
          profMsg.hidden = false;
          profMsg.className = "form-msg ok";
          profMsg.textContent = isBn ? "✓ প্রোফাইল তথ্য সফলভাবে আপডেট হয়েছে!" : "✓ Profile details updated!";
          const cur = readSession();
          if (cur && cur.user) {
            renderProfileView(cur, false);
            hydrateProfileDetails(cur);
          }
        } catch (err) {
          profMsg.hidden = false;
          profMsg.className = "form-msg err";
          profMsg.textContent = (err && err.message) || (isBn ? "আপডেট করা যায়নি।" : "Could not update profile.");
        } finally {
          btn.disabled = false;
        }
      });
    }

    modal.querySelectorAll("[data-signup-gender]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const g = btn.getAttribute("data-signup-gender");
        signupGender = signupGender === g ? "" : g;
        modal.querySelectorAll("[data-signup-gender]").forEach(function (b) {
          b.classList.toggle("is-active", b.getAttribute("data-signup-gender") === signupGender);
        });
      });
    });

    modal.querySelectorAll("[data-profile-gender]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        const g = btn.getAttribute("data-profile-gender");
        const isBn = window.TTL_I18N && window.TTL_I18N.getLang() === "bn";
        await saveUserGender(g);
        const cur = readSession();
        if (cur && cur.user) renderProfileView(cur, true);
        if (genderMsgEl) genderMsgEl.textContent = isBn ? "✓ অবতার আপডেট হয়েছে!" : "✓ Avatar updated!";
      });
    });

    function closeAuthModal() {
      modal.hidden = true;
      document.body.style.overflow = "";
    }

    tabs.forEach(function (t) {
      t.addEventListener("click", function () { setTab(t.getAttribute("data-auth-tab")); });
    });
    closeBtn.addEventListener("click", closeAuthModal);
    modal.addEventListener("click", function (ev) { if (ev.target === modal) closeAuthModal(); });
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && !modal.hidden) closeAuthModal(); });

    loginForm.addEventListener("submit", async function (ev) {
      ev.preventDefault();
      const email = document.getElementById("auth-login-email").value.trim();
      const pass = document.getElementById("auth-login-pass").value;
      const btn = document.getElementById("auth-login-submit");
      const isBn = window.TTL_I18N && window.TTL_I18N.getLang() === "bn";
      if (!email || !pass) {
        loginMsg.hidden = false;
        loginMsg.className = "form-msg err";
        loginMsg.textContent = isBn ? "ইমেইল ও পাসওয়ার্ড লিখুন।" : "Please enter your email and password.";
        return;
      }
      btn.disabled = true;
      loginMsg.hidden = true;
      try {
        await sbSignIn(email, pass);
        loginMsg.hidden = false;
        loginMsg.className = "form-msg ok";
        loginMsg.textContent = isBn ? "লগইন সফল হয়েছে!" : "Signed in successfully!";
        setTimeout(function () { openAuthModal(); }, 450);
      } catch (err) {
        loginMsg.hidden = false;
        loginMsg.className = "form-msg err";
        loginMsg.textContent = (err && err.message) || (isBn ? "লগইন ব্যর্থ হয়েছে।" : "Invalid email or password.");
      } finally {
        btn.disabled = false;
      }
    });

    signupForm.addEventListener("submit", async function (ev) {
      ev.preventDefault();
      const name = document.getElementById("auth-signup-name").value.trim();
      const email = document.getElementById("auth-signup-email").value.trim();
      const pass = document.getElementById("auth-signup-pass").value;
      const btn = document.getElementById("auth-signup-submit");
      const isBn = window.TTL_I18N && window.TTL_I18N.getLang() === "bn";
      if (name.length < 2 || !email || pass.length < 6) {
        signupMsg.hidden = false;
        signupMsg.className = "form-msg err";
        signupMsg.textContent = isBn
          ? "নাম, সঠিক ইমেইল ও কমপক্ষে 6 অক্ষরের পাসওয়ার্ড দিন।"
          : "Enter your name, a valid email, and a password of at least 6 characters.";
        return;
      }
      btn.disabled = true;
      signupMsg.hidden = true;
      try {
        const res = await sbSignUp(email, pass, name, signupGender);
        signupMsg.hidden = false;
        signupMsg.className = "form-msg ok";
        if (res.needsConfirm) {
          signupMsg.textContent = isBn
            ? "অ্যাকাউন্ট তৈরি হয়েছে! ইমেইল ইনবক্স (বা স্প্যাম) চেক করে কনফার্মেশন লিংকে ক্লিক করুন, তারপর লগইন করুন।"
            : "Account created! Check your email inbox (or spam) and click the confirmation link, then sign in.";
        } else {
          signupMsg.textContent = isBn ? "অ্যাকাউন্ট তৈরি ও লগইন সফল!" : "Account created and signed in!";
          setTimeout(function () { openAuthModal(); }, 450);
        }
        signupForm.reset();
      } catch (err) {
        signupMsg.hidden = false;
        signupMsg.className = "form-msg err";
        signupMsg.textContent = (err && err.message) || (isBn ? "অ্যাকাউন্ট তৈরি করা যায়নি।" : "Could not create account.");
      } finally {
        btn.disabled = false;
      }
    });

    document.getElementById("auth-logout-btn").addEventListener("click", function () {
      sbSignOut();
      openAuthModal("login");
    });

    document.addEventListener("click", function (ev) {
      const qOut = ev.target.closest("[data-quick-logout]");
      if (qOut) {
        ev.preventDefault();
        sbSignOut();
        return;
      }
      const trigger = ev.target.closest("[data-open-auth]");
      if (trigger) {
        ev.preventDefault();
        openAuthModal(trigger.getAttribute("data-open-auth"));
      }
    });

    window.addEventListener("ttl:langchange", function () {
      syncAuthButtons();
      const s = readSession();
      if (!modal.hidden && s && s.user) renderProfileView(s, false);
    });
  }

  window.TTL = {
    config: CFG,
    esc: esc,
    waUrl: waUrl,
    sbRest: sbRest,
    sbRpc: sbRpc,
    sbSignIn: sbSignIn,
    sbSignUp: sbSignUp,
    sbSignOut: sbSignOut,
    verifyTeacherRole: verifyTeacherRole,
    loadOwnProfile: loadOwnProfile,
    saveOwnProfile: saveOwnProfile,
    readSession: readSession,
    ensureFreshSession: ensureFreshSession,
    refreshSession: refreshSession,
    buildLeadFormHtml: buildLeadFormHtml,
    wireLeadForm: wireLeadForm,
    loadActiveBatches: loadActiveBatches,
    loadReviews: loadReviews,
    renderBatchCards: renderBatchCards,
    renderReviewCards: renderReviewCards
  };

  document.addEventListener("DOMContentLoaded", function () {
    injectChrome();
    injectLeadModal();
    injectAppModal();
    injectAuthModal();
    syncAuthButtons();
    if (readSession()) {
      ensureFreshSession().then(function (s) {
        if (s) return verifyTeacherRole();
        return false;
      }).then(syncAuthButtons);
    }
    if (window.TTL_I18N && window.TTL_I18N.applyLang) {
      window.TTL_I18N.applyLang(window.TTL_I18N.getLang());
    }
    registerServiceWorker();
    initScrollReveal();
    hydrateLottie();
  });
})();
