/* ==========================================================================
   Time Tale Learning × Agragami Classes
   Reusable Student Lesson Feedback Widget (Like · 5-Star Rating · Comments)
   Backed by privacy-safe Supabase RPCs with strict RLS.
   ========================================================================== */
(function () {
  "use strict";

  function esc(v) {
    return window.TTL && window.TTL.esc
      ? window.TTL.esc(v)
      : String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
          return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
  }

  function isBn() {
    return window.TTL_I18N && window.TTL_I18N.getLang() === "bn";
  }

  function basePath() {
    return document.body.getAttribute("data-base") || "./";
  }

  function fmtDate(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    } catch {
      return "";
    }
  }

  function renderStarsText(n) {
    const num = Math.max(0, Math.min(5, Number(n || 0)));
    return "★".repeat(num) + "☆".repeat(5 - num);
  }

  function promptLogin(onFallback) {
    const authBtn = document.querySelector("[data-open-auth='login']");
    if (authBtn) {
      authBtn.click();
      return;
    }
    const nrLogin = document.getElementById("nr-login-modal");
    if (nrLogin) {
      nrLogin.hidden = false;
      return;
    }
    if (typeof onFallback === "function") onFallback();
  }

  function getMyIdentity() {
    const s = window.TTL && window.TTL.readSession ? window.TTL.readSession() : null;
    if (!s || !s.user) return null;
    const meta = s.user.user_metadata || {};
    const name = (meta.full_name && String(meta.full_name).trim()) ||
      (s.user.email ? s.user.email.split("@")[0] : "Student");
    let gender = meta.gender === "male" || meta.gender === "female" ? meta.gender : "";
    if (!gender) {
      try {
        const uid = s.user.id || s.user.email || "me";
        const loc = localStorage.getItem("ttl_profile_gender_v1_" + uid);
        if (loc === "male" || loc === "female") gender = loc;
      } catch {}
    }
    return { name: name, gender: gender, isTeacher: Boolean(s.isTeacher) };
  }

  async function mount(container, lessonKey, opts) {
    if (!container || !lessonKey || !window.TTL) return null;
    const options = opts || {};
    const isDark = Boolean(options.dark);
    const onStats = typeof options.onStats === "function" ? options.onStats : null;
    const base = basePath();

    let state = {
      likes_count: 0,
      rating_count: 0,
      avg_rating: 0,
      comment_count: 0,
      my_liked: false,
      my_rating: null,
      my_comment: "",
      comments: []
    };
    let hoverStar = 0;

    function applyData(d) {
      if (!d || typeof d !== "object") return;
      state = Object.assign({}, state, d);
      if (onStats) onStats(state);
      render();
    }

    function render() {
      const bn = isBn();
      const me = getMyIdentity();
      const activeStar = hoverStar || Number(state.my_rating || 0);
      const starsHtml = [1, 2, 3, 4, 5].map(function (n) {
        return '<button type="button" class="ttl-fb-star' + (n <= activeStar ? " is-on" : "") + '" data-fb-star="' + n + '" aria-label="' + n + ' star">★</button>';
      }).join("");

      const commentsHtml = (state.comments || []).length
        ? state.comments.map(function (cm) {
            const avSrc = cm.author_gender === "male"
              ? base + "images/avatar-male.jpg"
              : cm.author_gender === "female"
                ? base + "images/avatar-female.jpg"
                : "";
            const avHtml = avSrc
              ? '<img src="' + esc(avSrc) + '" alt="">'
              : '<i class="fa-solid fa-circle-user"></i>';
            const delHtml = cm.can_delete
              ? '<button type="button" class="ttl-fb-del" data-fb-del="' + esc(cm.id) + '" title="' + (bn ? "মুছুন" : "Delete") + '"><i class="fa-solid fa-trash-can"></i></button>'
              : "";
            return (
              '<div class="ttl-fb-item">' +
                '<div class="ttl-fb-av">' + avHtml + '</div>' +
                '<div class="ttl-fb-item-body">' +
                  '<div class="ttl-fb-item-head">' +
                    '<strong>' + esc(cm.author_name || "Student") + '</strong>' +
                    (cm.rating ? '<span class="ttl-fb-item-stars" aria-label="' + cm.rating + ' out of 5">' + renderStarsText(cm.rating) + '</span>' : '') +
                    '<span class="ttl-fb-item-date">' + esc(fmtDate(cm.created_at)) + '</span>' +
                  '</div>' +
                  '<p class="ttl-fb-item-txt">' + esc(cm.comment) + '</p>' +
                '</div>' +
                delHtml +
              '</div>'
            );
          }).join("")
        : '<div class="ttl-fb-empty">' + (bn ? "এখনও কোনো মন্তব্য নেই — প্রথম রিভিউটি আপনিই দিন!" : "No comments yet — be the first student to share your review!") + '</div>';

      const avgTxt = Number(state.rating_count || 0) > 0
        ? Number(state.avg_rating || 0).toFixed(1) + ' <small>(' + state.rating_count + (bn ? ' রিভিউ)' : ' reviews)') + '</small>'
        : '0.0 <small>' + (bn ? '(এখনও রেটিং নেই)' : '(no ratings yet)') + '</small>';

      container.innerHTML =
        '<div class="ttl-fb-card' + (isDark ? " is-dark" : "") + '">' +
          '<div class="ttl-fb-top">' +
            '<div class="ttl-fb-summary">' +
              '<span class="ttl-fb-avg"><i class="fa-solid fa-star"></i> ' + avgTxt + '</span>' +
              '<span class="ttl-fb-avg"><i class="fa-solid fa-comment-dots" style="color:#0d9488;"></i> ' + Number(state.comment_count || 0) + ' <small>' + (bn ? "মন্তব্য" : "Comments") + '</small></span>' +
            '</div>' +
            '<button type="button" class="ttl-fb-like-btn' + (state.my_liked ? " is-liked" : "") + '" data-fb-like>' +
              '<i class="' + (state.my_liked ? "fa-solid" : "fa-regular") + ' fa-heart"></i> ' +
              '<span>' + (state.my_liked ? (bn ? "পছন্দ হয়েছে" : "Liked") : (bn ? "লাইক" : "Like")) + ' · ' + Number(state.likes_count || 0) + '</span>' +
            '</button>' +
          '</div>' +
          '<div class="ttl-fb-rate-row">' +
            '<span class="ttl-fb-rate-lbl">' + (bn ? "এই অধ্যায়টি কেমন লাগল?" : "Rate this lesson:") + '</span>' +
            '<div class="ttl-fb-stars" role="group" aria-label="5-star rating">' + starsHtml + '</div>' +
            (state.my_rating ? '<span class="ttl-fb-my-rating">' + (bn ? "আপনার রেটিং: " : "Your rating: ") + state.my_rating + '/5</span>' : '') +
          '</div>' +
          '<form class="ttl-fb-form" data-fb-form>' +
            '<textarea class="ttl-fb-textarea" name="comment" maxlength="800" placeholder="' + (me ? (bn ? "এই অধ্যায় নিয়ে আপনার মতামত বা প্রশ্ন লিখুন..." : "Write your comment, doubt, or review for this lesson...") : (bn ? "মন্তব্য করতে আগে লগইন করুন..." : "Sign in to like, rate, or post a comment...")) + '">' + esc(state.my_comment || "") + '</textarea>' +
            '<div class="ttl-fb-form-foot">' +
              '<span class="ttl-fb-msg" data-fb-msg></span>' +
              '<button type="submit" class="ttl-fb-submit"><i class="fa-solid fa-paper-plane"></i> ' + (me ? (state.my_comment ? (bn ? "মন্তব্য আপডেট করুন" : "Update Comment") : (bn ? "মন্তব্য পাঠান" : "Post Comment")) : (bn ? "লগইন করে লিখুন" : "Sign In to Post")) + '</button>' +
            '</div>' +
          '</form>' +
          '<div class="ttl-fb-list">' + commentsHtml + '</div>' +
        '</div>';

      wire();
    }

    function setMsg(txt, isErr) {
      const el = container.querySelector("[data-fb-msg]");
      if (!el) return;
      el.textContent = txt || "";
      el.classList.toggle("is-err", Boolean(isErr));
    }

    async function save(payload, okText) {
      const me = getMyIdentity();
      if (!me) {
        promptLogin(function () {
          setMsg(isBn() ? "লাইক, রেটিং বা মন্তব্য করতে লগইন করুন।" : "Please sign in to like, rate, or comment.", true);
        });
        return;
      }
      try {
        const res = await window.TTL.sbRpc("save_lesson_feedback", Object.assign({
          p_lesson_key: lessonKey,
          p_liked: null,
          p_rating: null,
          p_comment: null,
          p_author_name: me.name,
          p_author_gender: me.gender
        }, payload));
        applyData(res);
        if (okText) setMsg(okText, false);
      } catch (err) {
        setMsg((err && err.message) || (isBn() ? "সেভ করা যায়নি।" : "Could not save right now."), true);
      }
    }

    function wire() {
      const likeBtn = container.querySelector("[data-fb-like]");
      if (likeBtn) {
        likeBtn.addEventListener("click", function () {
          save({ p_liked: !state.my_liked }, !state.my_liked ? (isBn() ? "লাইক দেওয়া হয়েছে!" : "Liked!") : "");
        });
      }
      container.querySelectorAll("[data-fb-star]").forEach(function (starBtn) {
        const n = Number(starBtn.getAttribute("data-fb-star"));
        starBtn.addEventListener("mouseenter", function () { hoverStar = n; syncHover(); });
        starBtn.addEventListener("mouseleave", function () { hoverStar = 0; syncHover(); });
        starBtn.addEventListener("click", function () {
          save({ p_rating: n }, (isBn() ? "রেটিং সেভ হয়েছে: " : "Rated ") + n + "/5!");
        });
      });
      const form = container.querySelector("[data-fb-form]");
      if (form) {
        form.addEventListener("submit", async function (ev) {
          ev.preventDefault();
          const me = getMyIdentity();
          if (!me) {
            promptLogin();
            return;
          }
          const txt = String(form.comment.value || "").trim();
          if (txt.length < 2) {
            setMsg(isBn() ? "কমপক্ষে 2 অক্ষরের মন্তব্য লিখুন।" : "Please write a short comment.", true);
            return;
          }
          const btn = form.querySelector("button[type='submit']");
          if (btn) btn.disabled = true;
          await save({ p_comment: txt }, isBn() ? "✓ আপনার মন্তব্য প্রকাশিত হয়েছে!" : "✓ Review posted!");
          if (btn) btn.disabled = false;
        });
      }
      container.querySelectorAll("[data-fb-del]").forEach(function (delBtn) {
        delBtn.addEventListener("click", async function () {
          const id = delBtn.getAttribute("data-fb-del");
          if (!window.confirm(isBn() ? "এই মন্তব্যটি মুছে ফেলবেন?" : "Delete this comment?")) return;
          try {
            await window.TTL.sbRpc("delete_lesson_comment", { p_id: id });
            await load();
          } catch (err) {
            setMsg((err && err.message) || "Delete failed.", true);
          }
        });
      });
    }

    function syncHover() {
      const target = hoverStar || Number(state.my_rating || 0);
      container.querySelectorAll("[data-fb-star]").forEach(function (b) {
        const n = Number(b.getAttribute("data-fb-star"));
        b.classList.toggle("is-on", n <= target);
      });
    }

    async function load() {
      try {
        await window.TTL.ensureFreshSession();
        const data = await window.TTL.sbRpc("get_lesson_feedback", { p_lesson_key: lessonKey });
        applyData(data);
      } catch {
        render();
      }
    }

    render();
    await load();
    window.addEventListener("ttl:langchange", render);
    window.addEventListener("ttl:authchange", load);

    return { reload: load, setKey: async function (newKey) { lessonKey = newKey; await load(); } };
  }

  async function fetchAllStatsMap() {
    try {
      const rows = await window.TTL.sbRpc("get_all_lesson_feedback_stats", {});
      const map = {};
      if (Array.isArray(rows)) {
        rows.forEach(function (r) { map[String(r.lesson_key)] = r; });
      }
      return map;
    } catch {
      return {};
    }
  }

  window.TTL_FEEDBACK = { mount: mount, fetchAllStatsMap: fetchAllStatsMap };
})();
