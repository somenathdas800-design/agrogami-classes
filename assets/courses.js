/* ==========================================================================
   Time Tale Learning × Agragami Classes
   Dynamic Courses Hub, Course Detail Page, Extra Course Notes Renderer,
   and Inline Teacher/Admin Hooks (Create/Edit/Delete Courses & Notes)
   ========================================================================== */
(function () {
  "use strict";

  function esc(v) {
    return window.TTL && window.TTL.esc
      ? window.TTL.esc(v)
      : String(v || "").replace(/[&<>"']/g, function (c) {
          return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
  }

  function isBn() {
    return window.TTL_I18N && window.TTL_I18N.getLang() === "bn";
  }

  function basePath() {
    return (document.body && document.body.getAttribute("data-base")) || "./";
  }

  function renderIcon(iconLabel) {
    const raw = String(iconLabel || "").trim();
    if (!raw) return '<i class="fa-solid fa-graduation-cap"></i>';
    if (/^fa-[a-z0-9-]+$/i.test(raw)) {
      return '<i class="fa-solid ' + esc(raw) + '"></i>';
    }
    return esc(raw.slice(0, 6));
  }

  function courseHref(course, base) {
    const b = base != null ? base : basePath();
    if (course.external_url) {
      const u = String(course.external_url);
      if (/^https?:\/\//i.test(u)) return u;
      return b + u.replace(/^\.?\//, "");
    }
    return b + "courses/?slug=" + encodeURIComponent(course.slug);
  }

  async function fetchCourses() {
    const res = await window.TTL.sbRest("/rest/v1/rpc/get_courses_catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}"
    });
    return Array.isArray(res) ? res : [];
  }

  async function fetchCourseLessons(slug) {
    const res = await window.TTL.sbRest("/rest/v1/rpc/get_course_lessons_index", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ p_course_slug: slug })
    });
    return Array.isArray(res) ? res : [];
  }

  async function checkIsTeacher() {
    if (!window.TTL || !window.TTL.readSession || !window.TTL.readSession()) return false;
    return await window.TTL.verifyTeacherRole().catch(function () { return false; });
  }

  function typeMeta(ctype) {
    const t = String(ctype || "notes").toLowerCase();
    if (t === "ppt") return { ico: "fa-chalkboard-user", cls: "is-ppt", label: isBn() ? "স্লাইড ডেক" : "Slide Deck" };
    if (t === "video") return { ico: "fa-circle-play", cls: "is-video", label: isBn() ? "ভিডিও" : "Video" };
    if (t === "pdf") return { ico: "fa-file-lines", cls: "is-pdf", label: isBn() ? "ডকুমেন্ট" : "Document" };
    return { ico: "fa-book-open", cls: "", label: isBn() ? "স্টাডি গাইড" : "Study Guide" };
  }

  function lessonReaderUrl(item, slug, base) {
    const b = base != null ? base : basePath();
    return b + "notes/view/?course_lesson=" + encodeURIComponent(item.id) + "&course=" + encodeURIComponent(slug);
  }

  /* ------------------------------------------------------------------------
     Shared Renderer: Grouped Course Notes / HTML Lessons (with Teacher CRUD)
     ------------------------------------------------------------------------ */
  function renderLessonsHtml(lessons, courseSlug, isTeacher, base) {
    if (!lessons.length) {
      return (
        '<div class="crs-empty">' +
          '<i class="fa-solid fa-folder-open" style="font-size:24px;color:#0e6f4f;margin-bottom:8px;"></i>' +
          '<p style="margin:0 0 10px;font-weight:700;">' +
            (isBn() ? "এই কোর্সে এখনো কোনো অতিরিক্ত নোট আপলোড করা হয়নি।" : "No course notes have been uploaded here yet.") +
          '</p>' +
          (isTeacher
            ? '<button type="button" class="crs-adm-btn is-mint" data-cl-upload="' + esc(courseSlug) + '"><i class="fa-solid fa-cloud-arrow-up"></i> ' + (isBn() ? "প্রথম নোট আপলোড করুন" : "Upload First Course Note") + '</button>'
            : '') +
        '</div>'
      );
    }

    const groups = new Map();
    lessons.forEach(function (l) {
      const key = String(l.chapter_num);
      if (!groups.has(key)) {
        groups.set(key, { num: l.chapter_num, name: l.chapter_name || ("Chapter " + l.chapter_num), items: [] });
      }
      groups.get(key).items.push(l);
    });

    const ordered = Array.from(groups.values()).sort(function (a, b) {
      return Number(a.num) - Number(b.num);
    });

    return '<div class="crs-chapters">' + ordered.map(function (g) {
      const rowsHtml = g.items.map(function (it) {
        const meta = typeMeta(it.content_type);
        const locked = Boolean(it.is_locked) && !isTeacher;
        const readerUrl = lessonReaderUrl(it, courseSlug, base);

        let actionHtml = "";
        if (locked) {
          actionHtml = '<a class="crs-open-btn is-lock" href="' + esc(base + "notes/#account") + '"><i class="fa-solid fa-lock"></i> ' + (isBn() ? "লগইন / আনলক" : "Unlock") + '</a>';
        } else if (it.has_html) {
          actionHtml = '<a class="crs-open-btn" href="' + esc(readerUrl) + '"><i class="fa-solid fa-book-open-reader"></i> ' + (isBn() ? "খুলুন" : "Open") + ' →</a>';
        } else if (it.has_video || it.has_file) {
          actionHtml = '<a class="crs-open-btn" href="' + esc(readerUrl) + '"><i class="fa-solid fa-arrow-up-right-from-square"></i> ' + (isBn() ? "দেখুন" : "View") + ' →</a>';
        }

        const adminHtml = isTeacher
          ? '<span class="nl-row-admin">' +
              '<button type="button" class="nl-adm-ico" title="Edit course lesson" data-cl-edit="' + esc(it.id) + '" data-cl-slug="' + esc(courseSlug) + '"><i class="fa-solid fa-pen"></i></button>' +
              '<button type="button" class="nl-adm-ico is-del" title="Delete course lesson" data-cl-del="' + esc(it.id) + '" data-cl-title="' + esc(it.title) + '"><i class="fa-solid fa-trash-can"></i></button>' +
            '</span>'
          : "";

        return (
          '<div class="crs-lesson-row">' +
            '<div class="crs-lesson-info">' +
              '<div class="crs-lesson-ico ' + meta.cls + '"><i class="fa-solid ' + meta.ico + '"></i></div>' +
              '<div style="min-width:0;">' +
                '<h4 class="crs-lesson-title">' + esc(it.title) + '</h4>' +
                (it.description ? '<p class="crs-lesson-desc">' + esc(it.description) + '</p>' : '') +
                '<div class="crs-lesson-tags">' +
                  '<span class="crs-tag">' + esc(meta.label) + '</span>' +
                  (it.part_label ? '<span class="crs-tag">' + esc(it.part_label) + '</span>' : '') +
                  (it.is_free_demo || Number(it.chapter_num) <= 1 ? '<span class="crs-tag">Free</span>' : '') +
                  (locked ? '<span class="crs-tag is-lock"><i class="fa-solid fa-lock"></i> Locked</span>' : '') +
                  (it.teacher_only ? '<span class="crs-tag is-draft">Draft</span>' : '') +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="crs-lesson-actions">' + actionHtml + adminHtml + '</div>' +
          '</div>'
        );
      }).join("");

      const addInCh = isTeacher
        ? '<button type="button" class="nl-admin-ch-add" data-cl-upload="' + esc(courseSlug) + '" data-cl-ch="' + esc(g.num) + '" data-cl-chname="' + esc(g.name) + '"><i class="fa-solid fa-plus"></i> ' + (isBn() ? "নোট যোগ করুন" : "Add Note") + '</button>'
        : "";

      return (
        '<section class="crs-ch-card">' +
          '<div class="crs-ch-head">' +
            '<div class="crs-ch-title-group">' +
              '<span class="crs-ch-badge"><small>CH</small>' + esc(g.num) + '</span>' +
              '<h3>' + esc(g.name) + '</h3>' +
            '</div>' +
            addInCh +
          '</div>' +
          '<div class="crs-ch-lessons">' + rowsHtml + '</div>' +
        '</section>'
      );
    }).join("") + '</div>';
  }

  function wireCourseLessonClicks(reloadFn) {
    document.addEventListener("click", function (ev) {
      const upBtn = ev.target.closest("[data-cl-upload]");
      if (upBtn && window.TTL_ADMIN_INLINE) {
        window.TTL_ADMIN_INLINE.openCourseLesson({
          courseSlug: upBtn.getAttribute("data-cl-upload"),
          defaults: {
            chapter_num: upBtn.getAttribute("data-cl-ch") || 1,
            chapter_name: upBtn.getAttribute("data-cl-chname") || ""
          },
          onSaved: reloadFn
        });
        return;
      }

      const edBtn = ev.target.closest("[data-cl-edit]");
      if (edBtn && window.TTL_ADMIN_INLINE) {
        window.TTL_ADMIN_INLINE.openCourseLesson({
          id: edBtn.getAttribute("data-cl-edit"),
          courseSlug: edBtn.getAttribute("data-cl-slug"),
          onSaved: reloadFn
        });
        return;
      }

      const delBtn = ev.target.closest("[data-cl-del]");
      if (delBtn && window.TTL_ADMIN_INLINE) {
        window.TTL_ADMIN_INLINE.removeCourseLesson(
          delBtn.getAttribute("data-cl-del"),
          delBtn.getAttribute("data-cl-title"),
          reloadFn
        );
        return;
      }

      const newCourseBtn = ev.target.closest("[data-course-new]");
      if (newCourseBtn && window.TTL_ADMIN_INLINE) {
        window.TTL_ADMIN_INLINE.openCourse({ onSaved: reloadFn });
        return;
      }

      const editCourseBtn = ev.target.closest("[data-course-edit]");
      if (editCourseBtn && window.TTL_ADMIN_INLINE) {
        window.TTL_ADMIN_INLINE.openCourse({
          slug: editCourseBtn.getAttribute("data-course-edit"),
          onSaved: reloadFn
        });
        return;
      }

      const delCourseBtn = ev.target.closest("[data-course-del]");
      if (delCourseBtn && window.TTL_ADMIN_INLINE) {
        const slug = delCourseBtn.getAttribute("data-course-del");
        const title = delCourseBtn.getAttribute("data-course-title");
        window.TTL_ADMIN_INLINE.removeCourse(slug, title, function () {
          if (new URLSearchParams(window.location.search).get("slug") === slug) {
            window.location.href = basePath() + "courses/";
          } else {
            reloadFn();
          }
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     1. /courses/ Page (Hub Mode OR Single Course Detail Mode)
     ------------------------------------------------------------------------ */
  async function initCoursesPage() {
    const mount = document.getElementById("crs-page-mount");
    if (!mount) return;
    const qs = new URLSearchParams(window.location.search);
    const slug = (qs.get("slug") || "").trim();
    const base = basePath();

    async function render() {
      const isTeacher = await checkIsTeacher();
      const courses = await fetchCourses().catch(function () { return []; });

      if (slug) {
        const course = courses.find(function (c) { return c.slug === slug; });
        if (!course) {
          mount.innerHTML =
            '<div class="crs-wrap"><div class="crs-empty">' +
              '<h2 style="margin:0 0 8px;">Course not found</h2>' +
              '<p>This course may be unpublished or removed.</p>' +
              '<a class="crs-open-btn" href="./">← All Courses</a>' +
            '</div></div>';
          return;
        }
        document.title = course.title + " | Time Tale Learning × Agragami Classes";
        const lessons = await fetchCourseLessons(course.slug).catch(function () { return []; });

        const adminBar = isTeacher
          ? '<div class="crs-admin-bar">' +
              '<span class="crs-admin-label"><i class="fa-solid fa-shield-halved"></i> Teacher / Admin Controls</span>' +
              '<div class="crs-admin-btns">' +
                '<button type="button" class="crs-adm-btn is-mint" data-cl-upload="' + esc(course.slug) + '"><i class="fa-solid fa-cloud-arrow-up"></i> Upload Course Note / HTML</button>' +
                '<button type="button" class="crs-adm-btn" data-course-edit="' + esc(course.slug) + '"><i class="fa-solid fa-pen"></i> Edit Course</button>' +
                (course.slug !== "algebra-foundation"
                  ? '<button type="button" class="crs-adm-btn is-del" data-course-del="' + esc(course.slug) + '" data-course-title="' + esc(course.title) + '"><i class="fa-solid fa-trash-can"></i> Delete</button>'
                  : '') +
              '</div>' +
            '</div>'
          : "";

        mount.innerHTML =
          '<section class="crs-hero" data-nav-tone="dark"><div class="crs-hero-inner">' +
            '<nav class="crs-crumb" aria-label="Breadcrumb"><a href="../index.html">Home</a> <span>/</span> <a href="./">Courses</a> <span>/</span> <span>' + esc(course.title) + '</span></nav>' +
            '<div class="crs-badges">' +
              (course.badge ? '<span class="crs-pill">' + esc(course.badge) + '</span>' : '') +
              '<span class="crs-pill is-soft">' + esc(course.class_range) + '</span>' +
              '<span class="crs-pill is-soft">' + esc(course.board) + '</span>' +
              '<span class="crs-pill">' + esc(course.price_label) + '</span>' +
              (!course.is_published ? '<span class="crs-draft-pill">Draft</span>' : '') +
            '</div>' +
            '<h1 class="crs-title">' + esc(isBn() && course.title_bn ? course.title_bn : course.title) + '</h1>' +
            '<p class="crs-sub">' + esc(course.full_desc || course.short_desc) + '</p>' +
            '<div class="crs-hero-actions">' +
              '<a class="alg-btn-mint" href="#course-lessons"><i class="fa-solid fa-book-open"></i> Browse Course Notes (' + lessons.length + ')</a>' +
              '<button type="button" class="alg-btn-glass" data-open-lead data-lead-mode="Offline"><i class="fa-solid fa-paper-plane"></i> Book Free Demo</button>' +
              '<a class="alg-btn-glass" href="./"><i class="fa-solid fa-grid-2"></i> All Courses</a>' +
            '</div>' +
          '</div></section>' +
          '<section class="crs-wrap" id="course-lessons">' +
            adminBar +
            '<div style="margin-bottom:16px;">' +
              '<span class="alg-kicker"><i class="fa-solid fa-layer-group"></i> Course Lessons &amp; Notes</span>' +
              '<h2 class="alg-h2" style="margin:4px 0 0;">Chapters, Study Guides &amp; Slides</h2>' +
            '</div>' +
            renderLessonsHtml(lessons, course.slug, isTeacher, base) +
            '<div style="margin-top:34px;">' +
              '<span class="alg-kicker"><i class="fa-solid fa-star" style="color:#d97706;"></i> Student Feedback</span>' +
              '<h2 class="alg-h2" style="margin:4px 0 14px;">Like, Rate &amp; Share Your Review</h2>' +
              '<div id="crs-feedback-mount"></div>' +
            '</div>' +
          '</section>';

        if (window.TTL_FEEDBACK) {
          window.TTL_FEEDBACK.mount(document.getElementById("crs-feedback-mount"), "course:" + course.slug, { dark: false });
        }
        return;
      }

      // Courses Hub Mode (/courses/)
      const adminBarHub = isTeacher
        ? '<div class="crs-admin-bar">' +
            '<span class="crs-admin-label"><i class="fa-solid fa-shield-halved"></i> Teacher / Admin Course Controls</span>' +
            '<div class="crs-admin-btns">' +
              '<button type="button" class="crs-adm-btn is-mint" data-course-new><i class="fa-solid fa-plus"></i> Add New Course</button>' +
              '<button type="button" class="crs-adm-btn" data-cl-upload="algebra-foundation"><i class="fa-solid fa-cloud-arrow-up"></i> Upload Course Note</button>' +
            '</div>' +
          '</div>'
        : "";

      const cardsHtml = courses.length
        ? '<div class="crs-grid">' + courses.map(function (c) {
            const href = courseHref(c, base);
            const adm = isTeacher
              ? '<span class="nl-row-admin">' +
                  '<button type="button" class="nl-adm-ico" title="Upload note to course" data-cl-upload="' + esc(c.slug) + '"><i class="fa-solid fa-cloud-arrow-up"></i></button>' +
                  '<button type="button" class="nl-adm-ico" title="Edit course" data-course-edit="' + esc(c.slug) + '"><i class="fa-solid fa-pen"></i></button>' +
                  (c.slug !== "algebra-foundation"
                    ? '<button type="button" class="nl-adm-ico is-del" title="Delete course" data-course-del="' + esc(c.slug) + '" data-course-title="' + esc(c.title) + '"><i class="fa-solid fa-trash-can"></i></button>'
                    : '') +
                '</span>'
              : "";
            return (
              '<article class="crs-card">' +
                '<div class="crs-card-top">' +
                  '<div class="crs-icon-box">' + renderIcon(c.icon_label) + '</div>' +
                  '<span class="crs-card-price">' + esc(c.price_label) + '</span>' +
                '</div>' +
                '<div class="crs-card-meta">' + esc(c.class_range) + ' · ' + esc(c.board) + (!c.is_published ? ' <span class="crs-draft-pill">Draft</span>' : '') + '</div>' +
                '<h3>' + esc(isBn() && c.title_bn ? c.title_bn : c.title) + '</h3>' +
                '<p>' + esc(c.short_desc) + '</p>' +
                '<div class="crs-card-foot">' +
                  '<a class="crs-open-btn" href="' + esc(href) + '">' + (isBn() ? "কোর্স খুলুন" : "Explore Course") + ' →</a>' +
                  adm +
                '</div>' +
              '</article>'
            );
          }).join("") + '</div>'
        : '<div class="crs-empty"><p style="margin:0;">No special courses published yet.</p></div>';

      mount.innerHTML =
        '<section class="crs-hero" data-nav-tone="dark"><div class="crs-hero-inner">' +
          '<nav class="crs-crumb" aria-label="Breadcrumb"><a href="../index.html">Home</a> <span>/</span> <span>Special Courses</span></nav>' +
          '<div class="crs-badges"><span class="crs-pill">SPECIAL TRACKS · CLASS 1–10</span><span class="crs-pill is-soft">WBBSE · CBSE · ICSE</span></div>' +
          '<h1 class="crs-title">' + (isBn() ? "স্পেশাল ফাউন্ডেশন ও মাস্টারি কোর্স" : "Special Foundation &amp; Mastery Courses") + '</h1>' +
          '<p class="crs-sub">' + (isBn() ? "বিষয়ভিত্তিক ভিজ্যুয়াল কোর্স, সহজ নোট, প্র্যাকটিস ও কুইজ — নিজের গতিতে শিখুন।" : "Structured skill-building courses with clear study guides, visual lessons, and practice quizzes.") + '</p>' +
        '</div></section>' +
        '<section class="crs-wrap">' + adminBarHub + cardsHtml + '</section>';
    }

    wireCourseLessonClicks(render);
    window.addEventListener("ttl:authchange", render);
    window.addEventListener("ttl:langchange", render);
    window.addEventListener("ttl:courseschange", render);
    window.addEventListener("ttl:courselessonschange", render);
    await render();
  }

  /* ------------------------------------------------------------------------
     2. Mount Course Notes & Admin Controls on Custom Course Pages (e.g. Algebra)
     ------------------------------------------------------------------------ */
  async function mountCourseExtras(mountEl, slug) {
    if (!mountEl || !slug) return;
    const base = basePath();

    async function render() {
      const isTeacher = await checkIsTeacher();
      const lessons = await fetchCourseLessons(slug).catch(function () { return []; });
      if (!lessons.length && !isTeacher) {
        mountEl.innerHTML = "";
        return;
      }

      const headerBar = isTeacher
        ? '<div class="crs-admin-bar">' +
            '<span class="crs-admin-label"><i class="fa-solid fa-shield-halved"></i> Admin Course Controls</span>' +
            '<div class="crs-admin-btns">' +
              '<button type="button" class="crs-adm-btn is-mint" data-cl-upload="' + esc(slug) + '"><i class="fa-solid fa-cloud-arrow-up"></i> Upload Course Note / HTML</button>' +
              '<button type="button" class="crs-adm-btn" data-course-edit="' + esc(slug) + '"><i class="fa-solid fa-pen"></i> Edit Course Info</button>' +
              '<button type="button" class="crs-adm-btn" data-course-new><i class="fa-solid fa-plus"></i> Add New Course</button>' +
            '</div>' +
          '</div>'
        : "";

      const sectionHead = lessons.length || isTeacher
        ? '<div style="margin-bottom:14px;">' +
            '<span class="alg-kicker"><i class="fa-solid fa-file-code"></i> ' + (isBn() ? "কোর্স নোট ও অতিরিক্ত লেসন" : "Course Notes &amp; Additional Lessons") + '</span>' +
            '<h2 class="alg-h2" style="margin:4px 0 0;">' + (isBn() ? "আপলোড করা স্টাডি গাইড ও স্লাইড" : "Study Guides, Slides &amp; Practice Notes") + '</h2>' +
          '</div>'
        : "";

      mountEl.innerHTML = headerBar + sectionHead + (lessons.length || isTeacher ? renderLessonsHtml(lessons, slug, isTeacher, base) : "");
    }

    if (!window.__ttlClWired) {
      window.__ttlClWired = true;
      wireCourseLessonClicks(render);
    }
    window.addEventListener("ttl:authchange", render);
    window.addEventListener("ttl:langchange", render);
    window.addEventListener("ttl:courselessonschange", render);
    await render();
  }

  /* ------------------------------------------------------------------------
     3. Mount Dynamic Extra Courses + Teacher Controls on Homepage & /notes/
     ------------------------------------------------------------------------ */
  async function mountDynamicCoursesStrip(mountEl, opts) {
    if (!mountEl) return;
    const o = opts || {};
    const base = basePath();

    async function render() {
      const isTeacher = await checkIsTeacher();
      const courses = await fetchCourses().catch(function () { return []; });
      const extraCourses = o.includeAll ? courses : courses.filter(function (c) { return c.slug !== "algebra-foundation"; });

      const adminStrip = isTeacher
        ? '<div class="crs-admin-bar" style="margin-top:16px;margin-bottom:0;">' +
            '<span class="crs-admin-label"><i class="fa-solid fa-shield-halved"></i> Course Admin Controls</span>' +
            '<div class="crs-admin-btns">' +
              '<button type="button" class="crs-adm-btn is-mint" data-course-new><i class="fa-solid fa-plus"></i> Add New Course</button>' +
              '<button type="button" class="crs-adm-btn" data-cl-upload="algebra-foundation"><i class="fa-solid fa-cloud-arrow-up"></i> Upload Course Note</button>' +
              '<a class="crs-adm-btn" href="' + esc(base + "courses/") + '" style="text-decoration:none;"><i class="fa-solid fa-layer-group"></i> Manage All Courses</a>' +
            '</div>' +
          '</div>'
        : "";

      const extraHtml = extraCourses.length
        ? '<div class="crs-home-extra">' + extraCourses.map(function (c) {
            const href = courseHref(c, base);
            const adm = isTeacher
              ? '<span class="nl-row-admin">' +
                  '<button type="button" class="nl-adm-ico" title="Upload note" data-cl-upload="' + esc(c.slug) + '"><i class="fa-solid fa-cloud-arrow-up"></i></button>' +
                  '<button type="button" class="nl-adm-ico" title="Edit course" data-course-edit="' + esc(c.slug) + '"><i class="fa-solid fa-pen"></i></button>' +
                  '<button type="button" class="nl-adm-ico is-del" title="Delete course" data-course-del="' + esc(c.slug) + '" data-course-title="' + esc(c.title) + '"><i class="fa-solid fa-trash-can"></i></button>' +
                '</span>'
              : "";
            return (
              '<article class="crs-card">' +
                '<div class="crs-card-top">' +
                  '<div class="crs-icon-box">' + renderIcon(c.icon_label) + '</div>' +
                  '<span class="crs-card-price">' + esc(c.price_label) + '</span>' +
                '</div>' +
                '<div class="crs-card-meta">' + esc(c.class_range) + ' · ' + esc(c.board) + (!c.is_published ? ' <span class="crs-draft-pill">Draft</span>' : '') + '</div>' +
                '<h3>' + esc(isBn() && c.title_bn ? c.title_bn : c.title) + '</h3>' +
                '<p>' + esc(c.short_desc) + '</p>' +
                '<div class="crs-card-foot">' +
                  '<a class="crs-open-btn" href="' + esc(href) + '">' + (isBn() ? "কোর্স দেখুন" : "Explore Course") + ' →</a>' +
                  adm +
                '</div>' +
              '</article>'
            );
          }).join("") + '</div>'
        : "";

      mountEl.innerHTML = extraHtml + adminStrip;
    }

    if (!window.__ttlClWired) {
      window.__ttlClWired = true;
      wireCourseLessonClicks(render);
    }
    window.addEventListener("ttl:authchange", render);
    window.addEventListener("ttl:langchange", render);
    window.addEventListener("ttl:courseschange", render);
    await render();
  }

  /* ------------------------------------------------------------------------
     4. Teacher Admin Panel Courses Tab Manager
     ------------------------------------------------------------------------ */
  async function mountAdminManager(mountEl) {
    if (!mountEl) return;
    const base = basePath();

    async function render() {
      const isTeacher = await checkIsTeacher();
      if (!isTeacher) {
        mountEl.innerHTML = '<p style="color:#a9c4ba;">Sign in with your verified Teacher account to manage courses.</p>';
        return;
      }
      const courses = await fetchCourses().catch(function () { return []; });
      let rows = "";
      for (let i = 0; i < courses.length; i++) {
        const c = courses[i];
        const href = courseHref(c, base);
        rows +=
          '<tr>' +
            '<td><strong>' + esc(c.title) + '</strong><br><small style="color:#8cb3a4;">/' + esc(c.slug) + '/ · ' + esc(c.class_range) + '</small></td>' +
            '<td>' + esc(c.board) + '</td>' +
            '<td>' + esc(c.price_label) + '</td>' +
            '<td><strong>' + Number(c.lesson_count || 0) + '</strong> lessons</td>' +
            '<td>' + (c.is_published ? '<span class="ta-pill ta-pill-ok">Live</span>' : '<span class="ta-pill">Draft</span>') + '</td>' +
            '<td><div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<button type="button" class="ta-mini-btn is-mint" data-cl-upload="' + esc(c.slug) + '"><i class="fa-solid fa-cloud-arrow-up"></i> Upload Note</button>' +
              '<button type="button" class="ta-mini-btn" data-course-edit="' + esc(c.slug) + '"><i class="fa-solid fa-pen"></i> Edit</button>' +
              '<a class="ta-mini-btn" href="' + esc(href) + '" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i> Open</a>' +
              (c.slug !== "algebra-foundation"
                ? '<button type="button" class="ta-mini-btn" style="color:#fca5a5;border-color:rgba(248,113,113,0.45);" data-course-del="' + esc(c.slug) + '" data-course-title="' + esc(c.title) + '"><i class="fa-solid fa-trash-can"></i></button>'
                : '') +
            '</div></td>' +
          '</tr>';
      }

      const selectedSlug = (mountEl.getAttribute("data-lessons-slug") || (courses[0] && courses[0].slug) || "algebra-foundation");
      const lessons = await fetchCourseLessons(selectedSlug).catch(function () { return []; });
      const slugOptions = courses.map(function (c) {
        return '<option value="' + esc(c.slug) + '"' + (c.slug === selectedSlug ? " selected" : "") + '>' + esc(c.title) + '</option>';
      }).join("");
      const lessonRows = lessons.map(function (l) {
        return (
          '<tr>' +
            '<td><strong>Ch ' + esc(l.chapter_num) + '</strong><br><small style="color:#8cb3a4;">' + esc(l.chapter_name) + '</small></td>' +
            '<td><strong>' + esc(l.title) + '</strong>' + (l.part_label ? ' <small style="color:#6df5c8;">(' + esc(l.part_label) + ')</small>' : '') + '</td>' +
            '<td>' + esc(l.content_type) + '</td>' +
            '<td>' + (l.teacher_only ? '<span class="ta-pill">Draft</span>' : (l.is_free_demo || Number(l.chapter_num) <= 1 ? '<span class="ta-pill ta-pill-ok">Free</span>' : '<span class="ta-pill">Paid</span>')) + '</td>' +
            '<td><div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<a class="ta-mini-btn" href="' + esc(lessonReaderUrl(l, selectedSlug, base)) + '" target="_blank" rel="noopener"><i class="fa-solid fa-eye"></i> Open</a>' +
              '<button type="button" class="ta-mini-btn" data-cl-edit="' + esc(l.id) + '" data-cl-slug="' + esc(selectedSlug) + '"><i class="fa-solid fa-pen"></i> Edit</button>' +
              '<button type="button" class="ta-mini-btn" style="color:#fca5a5;border-color:rgba(248,113,113,0.45);" data-cl-del="' + esc(l.id) + '" data-cl-title="' + esc(l.title) + '"><i class="fa-solid fa-trash-can"></i></button>' +
            '</div></td>' +
          '</tr>'
        );
      }).join("");

      mountEl.innerHTML =
        '<div class="ta-panel">' +
          '<div class="ta-panel-head">' +
            '<div><h2>Special Courses Manager</h2><p class="ta-sub" style="margin-top:3px;">Create new courses, edit details, and upload HTML notes, slides, or video lessons directly.</p></div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
              '<button type="button" class="ttl-btn-mint" data-course-new><i class="fa-solid fa-plus"></i> Add New Course</button>' +
              '<button type="button" class="ttl-btn-glass" data-cl-upload="' + esc(selectedSlug) + '"><i class="fa-solid fa-cloud-arrow-up"></i> Upload Course Note</button>' +
            '</div>' +
          '</div>' +
          '<div class="ta-table-wrap"><table class="ta-table"><thead><tr><th>Course</th><th>Board</th><th>Fee</th><th>Notes</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
            (rows || '<tr><td colspan="6" style="color:#9cbdb0;">No courses yet.</td></tr>') +
          '</tbody></table></div>' +
        '</div>' +
        '<div class="ta-panel">' +
          '<div class="ta-panel-head">' +
            '<h2>Uploaded Course Notes &amp; Lessons</h2>' +
            '<select id="ta-crs-filter" style="padding:8px 12px;border-radius:10px;background:#092118;color:#eef8f4;border:1px solid rgba(161,184,178,0.34);font-weight:600;">' + slugOptions + '</select>' +
          '</div>' +
          '<div class="ta-table-wrap"><table class="ta-table"><thead><tr><th>Chapter</th><th>Title</th><th>Type</th><th>Access</th><th>Actions</th></tr></thead><tbody>' +
            (lessonRows || '<tr><td colspan="5" style="color:#9cbdb0;">No notes uploaded in this course yet. Click "Upload Course Note" above to add one.</td></tr>') +
          '</tbody></table></div>' +
        '</div>';

      const sel = document.getElementById("ta-crs-filter");
      if (sel) {
        sel.addEventListener("change", function () {
          mountEl.setAttribute("data-lessons-slug", sel.value);
          render();
        });
      }
    }

    if (!window.__ttlClWired) {
      window.__ttlClWired = true;
      wireCourseLessonClicks(render);
    }
    window.addEventListener("ttl:authchange", render);
    window.addEventListener("ttl:courseschange", render);
    window.addEventListener("ttl:courselessonschange", render);
    await render();
  }

  window.TTL_COURSES = {
    fetchCourses: fetchCourses,
    fetchCourseLessons: fetchCourseLessons,
    mountCourseExtras: mountCourseExtras,
    mountDynamicCoursesStrip: mountDynamicCoursesStrip,
    mountAdminManager: mountAdminManager
  };

  document.addEventListener("DOMContentLoaded", initCoursesPage);
})();
