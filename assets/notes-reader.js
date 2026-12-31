/* ==========================================================================
   Time Tale Learning × Agragami Classes — Dedicated Full-Page Study Reader
   Replaces cramped modal popups with a real URL (/notes/view/?id=...),
   live A-/A+ font zoom, persistent login, quick chapter drawer, and
   seamless Previous / Next Topic & Chapter navigation.
   ========================================================================== */
(function () {
  "use strict";

  const ZOOM_KEY = "ttl_reader_zoom_pct_v1";
  const MIN_ZOOM = 90;
  const MAX_ZOOM = 150;
  const ZOOM_STEP = 10;

  const qs = new URLSearchParams(window.location.search);
  let activeId = qs.get("id") || "";
  const courseLessonId = qs.get("course_lesson") || "";
  const courseSlug = qs.get("course") || "";
  const isCourseMode = Boolean(courseLessonId);
  let playlist = [];
  let activeItem = null;
  let activeRawHtml = "";
  let zoomPct = Number(localStorage.getItem(ZOOM_KEY) || 100);
  if (!Number.isFinite(zoomPct) || zoomPct < MIN_ZOOM || zoomPct > MAX_ZOOM) zoomPct = 100;

  const elTitle = document.getElementById("nr-title");
  const elType = document.getElementById("nr-type-pill");
  const elBack = document.getElementById("nr-back-link");
  const elErrBack = document.getElementById("nr-err-back");
  const elZoomVal = document.getElementById("nr-zoom-val");
  const elLoading = document.getElementById("nr-loading");
  const elLocked = document.getElementById("nr-locked");
  const elError = document.getElementById("nr-error");
  const elErrMsg = document.getElementById("nr-error-msg");
  const elIframe = document.getElementById("nr-iframe");
  const elPrev = document.getElementById("nr-prev");
  const elNext = document.getElementById("nr-next");
  const elPrevLbl = document.getElementById("nr-prev-lbl");
  const elNextLbl = document.getElementById("nr-next-lbl");
  const elPos = document.getElementById("nr-pos");
  const elDrawer = document.getElementById("nr-drawer");
  const elDrawerBg = document.getElementById("nr-drawer-backdrop");
  const elDrawerBtn = document.getElementById("nr-drawer-btn");
  const elDrawerList = document.getElementById("nr-drawer-list");
  const elDrawerMeta = document.getElementById("nr-drawer-meta");
  const elDrawerTitle = document.getElementById("nr-drawer-title");
  const elLoginModal = document.getElementById("nr-login-modal");

  function esc(v) {
    return window.TTL && window.TTL.esc ? window.TTL.esc(v) : String(v || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function bnToEnDigits(s) {
    return String(s == null ? "" : s).replace(/[\u09e6-\u09ef]/g, function (d) { return String(d.charCodeAt(0) - 0x09e6); });
  }

  function toBnDigits(s) {
    return bnToEnDigits(s);
  }

  function normalizeSubj(s, cls) {
    const u = window.TTL_SYLLABUS_UTIL;
    return u && u.normalizeSubject ? u.normalizeSubject(s, cls) : String(s || "").trim();
  }

  function sortRank(it) {
    const ctype = String(it.content_type || "ppt").toLowerCase();
    const tEn = bnToEnDigits(String(it.title || ""));
    if (/pyq|previous|বিগত/i.test(tEn + " " + String(it.chapter_name || ""))) return 90;
    const exM = tEn.match(/(?:কষে\s*দেখি|ex(?:ercise)?\.?)\s*(\d+(?:\.\d+)?)/i);
    if (exM) return (ctype === "notes" ? 10 : 50) + (parseFloat(exM[1]) || 0);
    const pM = tEn.match(/(?:পর্ব|part)\s*(\d+)/i);
    if (pM) return (ctype === "notes" ? 10 : 30) + Number(pM[1]);
    return ctype === "notes" ? 1 : 40;
  }

  function cleanShortTitle(raw) {
    return String(raw || "")
      .replace(/\(WBBSE[^)]*\)/gi, "")
      .replace(/Complete\s*Solved\s*(?:Workbook|Study\s*Guide)/i, "সমাধান গাইড")
      .replace(/^(?:পর্ব|Part)\s*[0-9\u09e6-\u09ef]+\s*(?:\([^)]*\))?\s*[:：\-]?\s*/i, "")
      .replace(/^\([^)]{2,40}\)\s*[:：\-]?\s*/, "")
      .trim() || String(raw || "Study Item");
  }

  function backUrlFor(it) {
    if (isCourseMode) {
      const slug = (it && it.course_slug) || courseSlug || "";
      if (slug === "algebra-foundation") return "../../algebra-foundation/";
      return slug ? ("../../courses/?slug=" + encodeURIComponent(slug)) : "../../courses/";
    }
    const p = new URLSearchParams();
    const cls = (it && it.class_level) || qs.get("class") || "";
    const brd = (it && it.board) || qs.get("board") || "";
    const subj = (it && it.subject) ? normalizeSubj(it.subject, it.class_level) : (qs.get("subject") || "");
    const ch = (it && it.chapter_num) || qs.get("ch") || "";
    if (cls) p.set("class", cls);
    if (brd) p.set("board", brd);
    if (subj) p.set("subject", subj);
    if (ch) p.set("ch", String(Math.floor(Number(ch))));
    const s = p.toString();
    return "../" + (s ? ("?" + s) : "");
  }

  function readerUrlFor(it) {
    if (isCourseMode) {
      const slug = it.course_slug || courseSlug || "";
      return "./?course_lesson=" + encodeURIComponent(it.id) + (slug ? ("&course=" + encodeURIComponent(slug)) : "");
    }
    const p = new URLSearchParams({ id: it.id });
    if (it.class_level) p.set("class", String(it.class_level));
    if (it.board) p.set("board", String(it.board));
    if (it.subject) p.set("subject", normalizeSubj(it.subject, it.class_level));
    if (it.chapter_num) p.set("ch", String(Math.floor(Number(it.chapter_num))));
    return "./?" + p.toString();
  }

  function showOnly(mode) {
    elLoading.hidden = mode !== "loading";
    elLocked.hidden = mode !== "locked";
    elError.hidden = mode !== "error";
    elIframe.hidden = mode !== "frame";
  }

  function buildInjectedHtml(rawHtml) {
    const baseTag = '<base href="' + window.location.origin + '/">';
    const zoomStyle =
      '<style id="ttl-reader-zoom">' +
      ':root{--ttl-zoom:' + (zoomPct / 100) + ';}' +
      (zoomPct !== 100 ? ('html{font-size:' + (16 * zoomPct / 100) + 'px !important;}') : '') +
      '</style>';
    let out = rawHtml;
    if (/<head[^>]*>/i.test(out)) {
      out = out.replace(/<head[^>]*>/i, function (m) { return m + baseTag + zoomStyle; });
    } else {
      out = baseTag + zoomStyle + out;
    }
    return out;
  }

  function applyZoomToLiveIframe() {
    elZoomVal.textContent = zoomPct + "%";
    try {
      const doc = elIframe.contentDocument;
      if (!doc || !doc.head) return;
      let st = doc.getElementById("ttl-reader-zoom");
      if (!st) {
        st = doc.createElement("style");
        st.id = "ttl-reader-zoom";
        doc.head.appendChild(st);
      }
      st.textContent = zoomPct === 100
        ? ""
        : ("html{font-size:" + zoomPct + "% !important;}");
    } catch {
      if (activeRawHtml) elIframe.srcdoc = buildInjectedHtml(activeRawHtml);
    }
  }

  function updateNavAndDrawer() {
    if (!activeItem || !playlist.length) return;
    const idx = playlist.findIndex(function (x) { return String(x.id) === String(activeItem.id); });
    const prev = idx > 0 ? playlist[idx - 1] : null;
    const next = idx >= 0 && idx < playlist.length - 1 ? playlist[idx + 1] : null;

    if (prev) {
      elPrev.setAttribute("href", readerUrlFor(prev));
      elPrev.removeAttribute("aria-disabled");
      elPrevLbl.textContent = "Ch " + Math.floor(Number(prev.chapter_num || 0)) + " · " + cleanShortTitle(prev.title);
    } else {
      elPrev.removeAttribute("href");
      elPrev.setAttribute("aria-disabled", "true");
      elPrevLbl.textContent = "শুরু";
    }

    if (next) {
      elNext.setAttribute("href", readerUrlFor(next));
      elNext.removeAttribute("aria-disabled");
      elNextLbl.textContent = "Ch " + Math.floor(Number(next.chapter_num || 0)) + " · " + cleanShortTitle(next.title);
    } else {
      elNext.removeAttribute("href");
      elNext.setAttribute("aria-disabled", "true");
      elNextLbl.textContent = "শেষ";
    }

    const chNum = Math.floor(Number(activeItem.chapter_num || 0));
    elPos.textContent = "Ch " + chNum + " · " + (idx + 1) + "/" + playlist.length;

    if (isCourseMode) {
      elDrawerMeta.textContent = "SPECIAL COURSE";
      elDrawerTitle.textContent = String((activeItem.course_slug || courseSlug || "Course").replace(/-/g, " ")).toUpperCase();
    } else {
      elDrawerMeta.textContent = (activeItem.board || "WBBSE") + " · Class " + (activeItem.class_level || "");
      elDrawerTitle.textContent = normalizeSubj(activeItem.subject, activeItem.class_level);
    }

    const groups = [];
    playlist.forEach(function (it) {
      const chKey = Math.floor(Number(it.chapter_num || 0));
      let g = groups.find(function (x) { return x.ch === chKey; });
      if (!g) {
        g = { ch: chKey, name: String(it.chapter_name || ("Chapter " + chKey)), items: [] };
        groups.push(g);
      }
      g.items.push(it);
    });

    elDrawerList.innerHTML = groups.map(function (g) {
      return (
        '<div class="nr-d-group">' +
          '<div class="nr-d-ch">Ch ' + g.ch + ' — ' + esc(g.name.replace(/^Lesson\s*\d+:\s*/i, "").trim()) + '</div>' +
          g.items.map(function (it) {
            const isAct = String(it.id) === String(activeItem.id);
            const isSlide = String(it.content_type || "").toLowerCase() === "ppt";
            const isLock = Boolean(it.locked || it.is_locked);
            const ico = isLock
              ? "fa-solid fa-crown"
              : (isSlide ? "fa-solid fa-circle-play" : "fa-solid fa-book-open-reader");
            const cls = "nr-d-item" + (isAct ? " is-active" : "") + (isSlide ? " is-slide" : "") + (isLock ? " is-lock" : "");
            return (
              '<a class="' + cls + '" href="' + esc(readerUrlFor(it)) + '">' +
                '<i class="' + ico + '"></i>' +
                '<span>' + esc(cleanShortTitle(it.title)) + '</span>' +
              '</a>'
            );
          }).join("") +
        '</div>'
      );
    }).join("");
  }


  let fbHandle = null;
  function setFbDrawer(open) {
    const d = document.getElementById("nr-fb-drawer");
    const bg = document.getElementById("nr-fb-drawer-bg");
    const btn = document.getElementById("nr-fb-btn");
    if (!d || !bg || !btn) return;
    d.hidden = !open;
    bg.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
  }

  async function syncReaderAdminAndFeedback() {
    const edBtn = document.getElementById("nr-adm-edit");
    const delBtn = document.getElementById("nr-adm-del");
    const hasSession = Boolean(window.TTL && window.TTL.readSession());
    const isTeacher = hasSession ? await window.TTL.verifyTeacherRole().catch(function () { return false; }) : false;
    if (edBtn) edBtn.hidden = !isTeacher;
    if (delBtn) delBtn.hidden = !isTeacher;

    const fbMount = document.getElementById("nr-fb-mount");
    const likeEl = document.getElementById("nr-fb-like");
    const starEl = document.getElementById("nr-fb-star");
    const fbKey = isCourseMode ? ("course_lesson:" + courseLessonId) : activeId;
    if (fbMount && window.TTL_FEEDBACK && fbKey) {
      fbHandle = await window.TTL_FEEDBACK.mount(fbMount, fbKey, {
        dark: true,
        onStats: function (st) {
          if (likeEl) likeEl.textContent = String(Number(st.likes_count || 0));
          if (starEl) starEl.textContent = Number(st.rating_count || 0) > 0 ? Number(st.avg_rating || 0).toFixed(1) : "0.0";
        }
      });
    }
  }

  function buildMediaFallbackHtml(item) {
    const vid = String(item.video_url || "").trim();
    const doc = String(item.file_url || "").trim();
    const title = esc(item.title || "Course Resource");
    const desc = esc(item.description || "");
    const parts = [];
    if (vid) {
      const yt = vid.match(/(?:youtu\.be\/|v=|embed\/)([A-Za-z0-9_-]{6,})/);
      if (yt) {
        parts.push('<div style="aspect-ratio:16/9;width:100%;max-width:900px;margin:0 auto 18px;border-radius:16px;overflow:hidden;border:1px solid rgba(8,223,156,0.3);"><iframe src="https://www.youtube.com/embed/' + yt[1] + '" style="width:100%;height:100%;border:0;" allowfullscreen></iframe></div>');
      } else {
        parts.push('<a href="' + esc(vid) + '" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:8px;padding:12px 22px;border-radius:999px;background:#08df9c;color:#010704;font-weight:800;text-decoration:none;margin:6px;">Open Video Lecture →</a>');
      }
    }
    if (doc) {
      parts.push('<a href="' + esc(doc) + '" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:8px;padding:12px 22px;border-radius:999px;background:rgba(255,255,255,0.12);color:#ffffff;border:1px solid rgba(8,223,156,0.45);font-weight:700;text-decoration:none;margin:6px;">Open Document →</a>');
    }
    return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#04160f;color:#eef8f4;font-family:system-ui,sans-serif;padding:24px;text-align:center;}h1{font-size:clamp(1.4rem,3vw,2rem);margin:0 0 10px;}p{color:#a8cdc0;max-width:60ch;margin:0 auto 20px;line-height:1.6;}</style></head><body><div style="width:100%;max-width:940px;"><h1>' + title + '</h1>' + (desc ? '<p>' + desc + '</p>' : '') + parts.join("") + '</div></body></html>';
  }

  function setDrawer(open) {
    elDrawer.hidden = !open;
    elDrawerBg.hidden = !open;
    elDrawerBtn.setAttribute("aria-expanded", String(open));
  }

  async function loadPage() {
    if (isCourseMode) {
      showOnly("loading");
      try {
        await window.TTL.ensureFreshSession();
        const itemRes = await window.TTL.sbRpc("get_course_lesson_item", { p_id: courseLessonId });
        if (!itemRes || itemRes.error === "not_found") {
          throw new Error("এই কোর্স লেসনটি পাওয়া যায়নি।");
        }
        const slug = itemRes.course_slug || courseSlug;
        const indexRows = slug
          ? await window.TTL.sbRpc("get_course_lessons_index", { p_course_slug: slug }).catch(function () { return []; })
          : [];

        activeId = courseLessonId;
        activeItem = Object.assign({}, itemRes, { id: courseLessonId, course_slug: slug });

        const backHref = backUrlFor(activeItem);
        elBack.href = backHref;
        elErrBack.href = backHref;

        const isSlide = String(activeItem.content_type || "").toLowerCase() === "ppt";
        elType.textContent = isSlide ? "স্লাইড ডেক" : (activeItem.content_type === "video" ? "ভিডিও" : "কোর্স গাইড");
        elType.className = "nr-type-pill" + (isSlide ? " is-slide" : "");
        const niceTitle = activeItem.title || "Course Lesson";
        elTitle.textContent = niceTitle;
        document.title = niceTitle + " | Time Tale Learning × Agragami Classes";

        playlist = Array.isArray(indexRows) ? indexRows : [];
        updateNavAndDrawer();

        if (itemRes.is_locked) {
          showOnly("locked");
          return;
        }
        if (itemRes.html_content) {
          activeRawHtml = itemRes.html_content;
          elIframe.srcdoc = buildInjectedHtml(activeRawHtml);
        } else if (itemRes.video_url || itemRes.file_url) {
          activeRawHtml = buildMediaFallbackHtml(itemRes);
          elIframe.srcdoc = activeRawHtml;
        } else {
          throw new Error("এই কোর্স লেসনটি এখনও প্রস্তুত নয়।");
        }
        showOnly("frame");
        elIframe.onload = applyZoomToLiveIframe;
        syncReaderAdminAndFeedback();
      } catch (err) {
        elErrMsg.textContent = (err && err.message) || "ইন্টারনেট সংযোগ যাচাই করে আবার চেষ্টা করুন।";
        showOnly("error");
      }
      return;
    }

    if (!activeId) {
      elErrMsg.textContent = "কোনো নোট বা স্লাইড নির্বাচন করা হয়নি।";
      showOnly("error");
      return;
    }
    showOnly("loading");
    try {
      await window.TTL.ensureFreshSession();
      const [indexRows, itemRes] = await Promise.all([
        window.TTL.sbRpc("get_chapter_vault_index", { p_class_level: null, p_board: null }).catch(function () { return []; }),
        window.TTL.sbRpc("get_chapter_vault_item", { p_id: activeId })
      ]);

      const idxArr = Array.isArray(indexRows) ? indexRows : [];
      const metaRow = idxArr.find(function (x) { return String(x.id) === String(activeId); }) || null;
      activeItem = Object.assign({}, metaRow || {}, { id: activeId });

      const backHref = backUrlFor(activeItem);
      elBack.href = backHref;
      elErrBack.href = backHref;

      const isSlide = String(activeItem.content_type || "").toLowerCase() !== "notes";
      elType.textContent = isSlide ? "স্লাইড ডেক" : "সমাধান গাইড";
      elType.className = "nr-type-pill" + (isSlide ? " is-slide" : "");
      const niceTitle = cleanShortTitle((itemRes && itemRes.title) || activeItem.title || "Study Reader");
      elTitle.textContent = niceTitle;
      document.title = niceTitle + " | Time Tale Learning × Agragami Classes";

      if (metaRow) {
        const subjKey = normalizeSubj(metaRow.subject, metaRow.class_level);
        playlist = idxArr
          .filter(function (x) {
            return String(x.class_level) === String(metaRow.class_level) &&
              String(x.board || "").toUpperCase() === String(metaRow.board || "").toUpperCase() &&
              normalizeSubj(x.subject, x.class_level) === subjKey;
          })
          .sort(function (a, b) {
            const ca = Number(a.chapter_num || 0), cb = Number(b.chapter_num || 0);
            if (ca !== cb) return ca - cb;
            const ra = sortRank(a), rb = sortRank(b);
            if (ra !== rb) return ra - rb;
            return String(a.title || "").localeCompare(String(b.title || ""));
          });
      }
      updateNavAndDrawer();

      if (itemRes && itemRes.locked) {
        showOnly("locked");
        return;
      }
      if (!itemRes || !itemRes.html_content) {
        throw new Error("এই রিসোর্সটি এখনও প্রস্তুত নয়।");
      }

      activeRawHtml = itemRes.html_content;
      elIframe.srcdoc = buildInjectedHtml(activeRawHtml);
      showOnly("frame");
      elIframe.onload = applyZoomToLiveIframe;
      syncReaderAdminAndFeedback();
    } catch (err) {
      elErrMsg.textContent = (err && err.message) || "ইন্টারনেট সংযোগ যাচাই করে আবার চেষ্টা করুন।";
      showOnly("error");
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    elZoomVal.textContent = zoomPct + "%";

    document.getElementById("nr-font-down").addEventListener("click", function () {
      zoomPct = Math.max(MIN_ZOOM, zoomPct - ZOOM_STEP);
      try { localStorage.setItem(ZOOM_KEY, String(zoomPct)); } catch {}
      applyZoomToLiveIframe();
    });
    document.getElementById("nr-font-up").addEventListener("click", function () {
      zoomPct = Math.min(MAX_ZOOM, zoomPct + ZOOM_STEP);
      try { localStorage.setItem(ZOOM_KEY, String(zoomPct)); } catch {}
      applyZoomToLiveIframe();
    });

    elDrawerBtn.addEventListener("click", function () { setDrawer(elDrawer.hidden); });
    document.getElementById("nr-drawer-close").addEventListener("click", function () { setDrawer(false); });
    elDrawerBg.addEventListener("click", function () { setDrawer(false); });

    document.getElementById("nr-fs-btn").addEventListener("click", function () {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(function () {});
      } else {
        document.exitFullscreen && document.exitFullscreen().catch(function () {});
      }
    });

    document.getElementById("nr-retry-btn").addEventListener("click", loadPage);

    document.getElementById("nr-login-open").addEventListener("click", function () {
      elLoginModal.hidden = false;
    });
    document.getElementById("nr-login-close").addEventListener("click", function () {
      elLoginModal.hidden = true;
    });
    elLoginModal.addEventListener("click", function (ev) {
      if (ev.target === elLoginModal) elLoginModal.hidden = true;
    });

    document.getElementById("nr-login-form").addEventListener("submit", async function (ev) {
      ev.preventDefault();
      const btn = document.getElementById("nr-login-submit");
      const msg = document.getElementById("nr-login-msg");
      btn.disabled = true;
      msg.hidden = true;
      try {
        await window.TTL.sbSignIn(
          document.getElementById("nr-login-email").value.trim(),
          document.getElementById("nr-login-pass").value
        );
        elLoginModal.hidden = true;
        loadPage();
      } catch (err) {
        msg.hidden = false;
        msg.textContent = (err && err.message) || "লগইন ব্যর্থ হয়েছে।";
      } finally {
        btn.disabled = false;
      }
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        setDrawer(false);
        setFbDrawer(false);
        elLoginModal.hidden = true;
      }
    });

    const fbBtn = document.getElementById("nr-fb-btn");
    const fbClose = document.getElementById("nr-fb-close");
    const fbBg = document.getElementById("nr-fb-drawer-bg");
    if (fbBtn) fbBtn.addEventListener("click", function () {
      const d = document.getElementById("nr-fb-drawer");
      setFbDrawer(d && d.hidden);
    });
    if (fbClose) fbClose.addEventListener("click", function () { setFbDrawer(false); });
    if (fbBg) fbBg.addEventListener("click", function () { setFbDrawer(false); });

    const admEdit = document.getElementById("nr-adm-edit");
    const admDel = document.getElementById("nr-adm-del");
    if (admEdit) admEdit.addEventListener("click", function () {
      if (!window.TTL_ADMIN_INLINE) return;
      if (isCourseMode && courseLessonId) {
        window.TTL_ADMIN_INLINE.openCourseLesson({ id: courseLessonId, courseSlug: (activeItem && activeItem.course_slug) || courseSlug, onSaved: loadPage });
      } else if (activeId) {
        window.TTL_ADMIN_INLINE.open({ id: activeId, onSaved: loadPage });
      }
    });
    if (admDel) admDel.addEventListener("click", function () {
      if (!window.TTL_ADMIN_INLINE) return;
      if (isCourseMode && courseLessonId) {
        window.TTL_ADMIN_INLINE.removeCourseLesson(courseLessonId, elTitle.textContent || "", function () {
          window.location.href = elBack.href || "../../courses/";
        });
      } else if (activeId) {
        window.TTL_ADMIN_INLINE.remove(activeId, elTitle.textContent || "", function () {
          window.location.href = elBack.href || "../";
        });
      }
    });

    window.addEventListener("ttl:authchange", syncReaderAdminAndFeedback);

    syncReaderAdminAndFeedback();
    loadPage();
  });
})();
