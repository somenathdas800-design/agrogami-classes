/* ==========================================================================
   Time Tale Learning × Agragami Classes
   Verified Teacher / Admin Inline Content Manager
   - School Chapter Notes: Upload · Edit · Delete (chapter_contents)
   - Special Courses: Create · Edit · Delete (courses)
   - Course Notes / HTML Lessons: Upload · Edit · Delete (course_lessons)
   Strictly gated by private.is_teacher() RLS inside Supabase.
   ========================================================================== */
(function () {
  "use strict";

  let modalEl = null;
  let formEl = null;
  let msgEl = null;
  let fileInfoEl = null;
  let titleHeadEl = null;
  let pendingHtml = "";
  let editingId = "";
  let onSavedCb = null;

  let courseModalEl = null;
  let courseFormEl = null;
  let courseMsgEl = null;
  let courseTitleHeadEl = null;
  let editingCourseId = "";
  let editingCourseSlug = "";
  let slugManuallyEdited = false;
  let onCourseSavedCb = null;

  let clModalEl = null;
  let clFormEl = null;
  let clMsgEl = null;
  let clFileInfoEl = null;
  let clTitleHeadEl = null;
  let clCourseSelectEl = null;
  let clPendingHtml = "";
  let editingClId = "";
  let onClSavedCb = null;

  function isBn() {
    return window.TTL_I18N && window.TTL_I18N.getLang() === "bn";
  }

  function showBanner(el, txt, isErr) {
    if (!el) return;
    el.hidden = !txt;
    el.textContent = txt || "";
    el.className = "ttl-adm-msg " + (isErr ? "err" : "ok");
  }

  function slugify(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  async function ensureTeacher() {
    if (!window.TTL || !window.TTL.verifyTeacherRole) return false;
    return await window.TTL.verifyTeacherRole().catch(function () { return false; });
  }

  /* ------------------------------------------------------------------------
     0. Smart Auto Title & Description Extractor (100% Client-Side, Instant)
     Reads .html / .htm / .txt / .md files or pasted HTML and generates a
     clean, professional Title, Description, Content Type & Chapter hint.
     ------------------------------------------------------------------------ */
  function toEnDigits(s) {
    return String(s == null ? "" : s).replace(/[\u09e6-\u09ef]/g, function (d) {
      return String(d.charCodeAt(0) - 0x09e6);
    });
  }

  function cleanMetaText(s) {
    return toEnDigits(String(s || ""))
      .replace(/somenath\s*das|সোমনাথ\s*দাস/gi, "")
      .replace(/[\r\n\t]+/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  function stripBrandNoise(title) {
    return cleanMetaText(title)
      .replace(/\s*[|•·—–-]\s*(?:time\s*tale\s*(?:learning|india)|agragami(?:\s*classes)?|interactive\s*(?:ppt|slides?|deck|html)).*$/i, "")
      .replace(/^(?:time\s*tale\s*(?:learning|india)|agragami(?:\s*classes)?)\s*[×x|—–:\-]\s*/i, "")
      .replace(/\s*×\s*agragami.*$/i, "")
      .replace(/\.(?:html?|txt|md|pdf)$/i, "")
      .replace(/\s{2,}/g, " ")
      .replace(/^[|\-:·,\s]+|[|\-:·,\s]+$/g, "")
      .trim();
  }

  function cleanFilename(name) {
    const base = String(name || "")
      .replace(/\.(?:html?|txt|md|pdf)$/i, "")
      .replace(/^agragami[-_]+/i, "")
      .replace(/\(\d+\)$/, "")
      .replace(/[_-]+/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim();
    if (!base) return "";
    return toEnDigits(base).replace(/\b([a-z])/g, function (m) { return m.toUpperCase(); })
      .replace(/\bCh\s*(\d+)/gi, "Ch $1")
      .replace(/\bPpt\b/gi, "")
      .replace(/\bHtml\b/gi, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  function clipWords(text, maxLen) {
    const s = cleanMetaText(text);
    if (s.length <= maxLen) return s;
    const cut = s.slice(0, maxLen - 1);
    const sp = cut.lastIndexOf(" ");
    return (sp > maxLen * 0.6 ? cut.slice(0, sp) : cut).replace(/[.,;:\-\s]+$/, "") + "…";
  }

  function sanitizePublicDesc(desc) {
    return cleanMetaText(desc)
      .replace(/\b(?:works on|ready for)\s+(?:tv|phone|tablet|mobile|desktop)[^.।]*/gi, "")
      .replace(/\b\d+\s+(?:animated\s+)?slides?\b/gi, "")
      .replace(/\s*\(\s*\)\s*/g, " ")
      .replace(/\s*[·•,;:\-]+\s*(?=[.।]|$)/g, "")
      .replace(/\.{2,}/g, ".")
      .replace(/\s{2,}/g, " ")
      .replace(/^[|\-:·,.\s]+/, "")
      .replace(/[\s·•,;:\-]+$/, "")
      .trim();
  }

  function extractMetadata(rawContent, filename) {
    const raw = String(rawContent || "").trim();
    const fname = String(filename || "").trim();
    const isHtml = /<(?:!doctype|html|head|body|title|h[1-3]|p|div|section|meta)\b/i.test(raw) || /\.html?$/i.test(fname);

    let title = "";
    let desc = "";
    let detectedType = /ppt|slide|deck/i.test(fname) ? "ppt" : (/pdf/i.test(fname) ? "pdf" : "notes");
    let chapterNum = null;
    let partLabel = "";
    const topics = [];

    if (isHtml && raw && typeof DOMParser !== "undefined") {
      try {
        const doc = new DOMParser().parseFromString(raw, "text/html");
        // Check if slide deck
        const slideCount = doc.querySelectorAll(".slide, [data-slide], .ppt-slide, .deck-slide, section.slide").length;
        if (slideCount >= 2) detectedType = "ppt";

        const metaTitle = doc.querySelector('meta[property="og:title"]');
        const metaDesc = doc.querySelector('meta[name="description"], meta[property="og:description"]');

        // Clean body clone for safe text extraction (no scripts/styles/svgs)
        const bodyClone = doc.body ? doc.body.cloneNode(true) : null;
        if (bodyClone) {
          bodyClone.querySelectorAll("script,style,noscript,svg,iframe,nav,button").forEach(function (n) { n.remove(); });
        }

        const rawDocTitle = doc.title ? stripBrandNoise(doc.title) : "";
        const h1El = bodyClone ? bodyClone.querySelector("h1, .hero-title, .slide-title, .title") : null;
        const h1Text = h1El ? stripBrandNoise(h1El.textContent) : "";
        const ogTitle = metaTitle ? stripBrandNoise(metaTitle.getAttribute("content")) : "";

        // Pick sharpest, most descriptive title
        const titleCandidates = [h1Text, rawDocTitle, ogTitle, cleanFilename(fname)].filter(function (t) {
          return t && t.length >= 4 && !/^(?:document|untitled|index|page|slides?)$/i.test(t);
        });
        title = titleCandidates[0] || cleanFilename(fname) || "Study Lesson";

        // Collect unique section headings (h2 / h3) for summarizing decks/guides
        if (bodyClone) {
          const seen = new Set([title.toLowerCase()]);
          bodyClone.querySelectorAll("h2, h3").forEach(function (el) {
            if (topics.length >= 5) return;
            const txt = stripBrandNoise(el.textContent);
            if (!txt || txt.length < 4 || txt.length > 70) return;
            const key = txt.toLowerCase();
            if (seen.has(key)) return;
            if (/^(?:menu|contents?|table of|answer|solution|quiz|summary|note|tip)$/i.test(txt)) return;
            seen.add(key);
            topics.push(txt);
          });
        }

        // Description priority: clean meta desc -> lead/sub paragraph -> summarized topics
        const rawMetaDesc = metaDesc ? sanitizePublicDesc(metaDesc.getAttribute("content")) : "";
        if (rawMetaDesc && rawMetaDesc.length >= 25) {
          desc = rawMetaDesc;
        } else if (bodyClone) {
          const leadEl = bodyClone.querySelector(".lead, .subtitle, .sub, .hero p, header p");
          const leadTxt = leadEl ? sanitizePublicDesc(leadEl.textContent) : "";
          if (leadTxt && leadTxt.length >= 25) {
            desc = leadTxt;
          } else {
            const pList = bodyClone.querySelectorAll("p");
            for (let i = 0; i < pList.length; i++) {
              const pTxt = sanitizePublicDesc(pList[i].textContent);
              if (pTxt && pTxt.length >= 30 && pTxt.toLowerCase() !== title.toLowerCase()) {
                desc = pTxt;
                break;
              }
            }
          }
        }
      } catch {}
    } else if (raw) {
      // Plain text / Markdown support
      const lines = raw.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
      const mdH1 = lines.find(function (l) { return /^#\s+/.test(l); });
      title = stripBrandNoise(mdH1 ? mdH1.replace(/^#+\s*/, "") : (lines[0] || cleanFilename(fname)));
      lines.forEach(function (l) {
        if (/^##\s+/.test(l) && topics.length < 4) topics.push(stripBrandNoise(l.replace(/^#+\s*/, "")));
      });
      const firstPara = lines.find(function (l) {
        return !/^#/.test(l) && l.length >= 30;
      });
      if (firstPara) desc = sanitizePublicDesc(firstPara);
    }

    if (!title) title = cleanFilename(fname) || "Study Lesson";
    title = clipWords(title, 110);

    if (!desc || desc.length < 22) {
      if (topics.length >= 2) {
        const list = topics.slice(0, 4).join(", ");
        desc = "Covers " + list + " with clear concept explanations and guided practice.";
      } else if (topics.length === 1) {
        desc = "Clear visual study lesson covering " + topics[0] + " with examples and practice.";
      } else {
        desc = "Structured, step-by-step study resource covering " + title + " with clear examples and revision support.";
      }
    }
    desc = clipWords(desc, 165);

    // Hint chapter number & part label from filename + title
    const hintSrc = toEnDigits(fname + " " + title);
    const chM = hintSrc.match(/(?:chapter|ch|lesson|অধ্যায়)[_\s.\-]*(\d+)/i);
    if (chM) chapterNum = Number(chM[1]);
    const partLetterM = hintSrc.match(/(?:^|[^a-z0-9])part[_\s\-]*([a-d])(?:[^a-z0-9]|$)/i);
    const partNumM = hintSrc.match(/(?:^|[^a-z0-9])(?:part|পর্ব)[_\s\-]*(\d+)(?:[^a-z0-9]|$)/i);
    if (partLetterM) partLabel = "Part " + partLetterM[1].toUpperCase();
    else if (partNumM) partLabel = "Part " + partNumM[1];

    return {
      title: title,
      description: desc,
      content_type: detectedType,
      chapter_num: chapterNum,
      part_label: partLabel,
      topics: topics
    };
  }

  /* ------------------------------------------------------------------------
     1. School Chapter Notes Modal (chapter_contents)
     ------------------------------------------------------------------------ */
  function ensureModal() {
    if (modalEl) return modalEl;
    const wrap = document.createElement("div");
    wrap.innerHTML =
      '<div class="ttl-adm-bg" id="ttl-adm-modal" hidden role="dialog" aria-modal="true" aria-labelledby="ttl-adm-title">' +
        '<div class="ttl-adm-dialog">' +
          '<div class="ttl-adm-head">' +
            '<h3 id="ttl-adm-title">Upload Note / Lesson</h3>' +
            '<button type="button" class="ttl-adm-close" id="ttl-adm-close" aria-label="Close">&times;</button>' +
          '</div>' +
          '<form id="ttl-adm-form">' +
            '<div class="ttl-adm-grid">' +
              '<div class="ttl-adm-field"><label>Class *</label><select name="class_level" required>' +
                [1,2,3,4,5,6,7,8,9,10].map(function (c) { return '<option value="' + c + '">Class ' + c + '</option>'; }).join("") +
              '</select></div>' +
              '<div class="ttl-adm-field"><label>Board *</label><select name="board" required>' +
                '<option value="WBBSE">WBBSE</option><option value="CBSE">CBSE</option><option value="ICSE">ICSE</option>' +
              '</select></div>' +
            '</div>' +
            '<div class="ttl-adm-grid">' +
              '<div class="ttl-adm-field"><label>Subject *</label><input name="subject" required placeholder="e.g. Mathematics"></div>' +
              '<div class="ttl-adm-field"><label>Type *</label><select name="content_type" required>' +
                '<option value="notes">Study Guide (notes)</option>' +
                '<option value="ppt">Visual Slide Deck (ppt)</option>' +
                '<option value="video">Video Lecture</option>' +
                '<option value="pdf">Document Link</option>' +
              '</select></div>' +
            '</div>' +
            '<div class="ttl-adm-grid">' +
              '<div class="ttl-adm-field"><label>Chapter No *</label><input name="chapter_num" type="number" step="0.1" min="0" required placeholder="1"></div>' +
              '<div class="ttl-adm-field"><label>Chapter Name *</label><input name="chapter_name" required placeholder="e.g. Ch 1: Number Line"></div>' +
            '</div>' +
            '<div class="ttl-adm-field"><label>Lesson Title *</label><input name="title" required placeholder="e.g. Part 1: Concept &amp; Examples"></div>' +
            '<div class="ttl-adm-field"><label>Short Description (optional)</label><input name="description" placeholder="Brief summary for students &amp; SEO"></div>' +
            '<div class="ttl-adm-field"><label>Upload .html / .txt / .md File (auto-fills Title &amp; Description)</label><input type="file" id="ttl-adm-file" accept=".html,.htm,.txt,.md,text/html,text/plain"><div class="ttl-adm-file-row"><span class="ttl-adm-file-info" id="ttl-adm-file-info"></span><button type="button" class="ttl-adm-gen-btn" id="ttl-adm-autogen"><i class="fa-solid fa-wand-magic-sparkles"></i> Auto-Generate</button></div></div>' +
            '<div class="ttl-adm-field"><label>Or Paste HTML Code (optional when editing)</label><textarea name="html_content" rows="4" placeholder="Paste full HTML here..."></textarea></div>' +
            '<div class="ttl-adm-grid">' +
              '<div class="ttl-adm-field"><label>External Video URL (optional)</label><input name="video_url" type="url" placeholder="https://youtube.com/..."></div>' +
              '<div class="ttl-adm-field"><label>Document URL (optional)</label><input name="file_url" type="url" placeholder="https://..."></div>' +
            '</div>' +
            '<div class="ttl-adm-checks">' +
              '<label><input type="checkbox" name="is_free_demo"> Free Preview (Chapter 1 / Demo)</label>' +
              '<label><input type="checkbox" name="teacher_only"> Teacher Only (Draft)</label>' +
            '</div>' +
            '<div class="ttl-adm-msg" id="ttl-adm-msg" hidden></div>' +
            '<div class="ttl-adm-actions">' +
              '<button type="button" class="ttl-adm-btn-cancel" id="ttl-adm-cancel">Cancel</button>' +
              '<button type="submit" class="ttl-adm-btn-save" id="ttl-adm-save"><i class="fa-solid fa-floppy-disk"></i> Save Lesson</button>' +
            '</div>' +
          '</form>' +
        '</div>' +
      '</div>';

    document.body.appendChild(wrap.firstElementChild);
    modalEl = document.getElementById("ttl-adm-modal");
    formEl = document.getElementById("ttl-adm-form");
    msgEl = document.getElementById("ttl-adm-msg");
    fileInfoEl = document.getElementById("ttl-adm-file-info");
    titleHeadEl = document.getElementById("ttl-adm-title");

    document.getElementById("ttl-adm-close").addEventListener("click", close);
    document.getElementById("ttl-adm-cancel").addEventListener("click", close);
    modalEl.addEventListener("click", function (ev) { if (ev.target === modalEl) close(); });

    const fileInput = document.getElementById("ttl-adm-file");
    function applySchoolAutoMeta(raw, fname) {
      const meta = extractMetadata(raw, fname);
      formEl.title.value = meta.title;
      formEl.description.value = meta.description;
      if (meta.content_type === "ppt" || meta.content_type === "notes") {
        formEl.content_type.value = meta.content_type;
      }
      if (!editingId && meta.chapter_num != null && (!formEl.chapter_num.value || formEl.chapter_num.value === "1")) {
        formEl.chapter_num.value = String(meta.chapter_num);
      }
      fileInfoEl.textContent = "✨ Auto-filled Title & Description" + (fname ? (" from " + fname) : "") + " — edit anytime!";
    }
    fileInput.addEventListener("change", function () {
      const f = fileInput.files && fileInput.files[0];
      if (!f) { pendingHtml = ""; fileInfoEl.textContent = ""; return; }
      const reader = new FileReader();
      reader.onload = function () {
        pendingHtml = String(reader.result || "");
        applySchoolAutoMeta(pendingHtml, f.name);
      };
      reader.readAsText(f, "utf-8");
    });
    document.getElementById("ttl-adm-autogen").addEventListener("click", function () {
      const raw = pendingHtml || String(formEl.html_content.value || "");
      const fname = (fileInput.files && fileInput.files[0]) ? fileInput.files[0].name : "";
      if (!raw.trim() && !fname) {
        showBanner(msgEl, "Upload a file or paste HTML first.", true);
        return;
      }
      showBanner(msgEl, "", false);
      applySchoolAutoMeta(raw, fname);
    });

    formEl.addEventListener("submit", handleSave);
    return modalEl;
  }

  function close() {
    if (!modalEl) return;
    modalEl.hidden = true;
    document.body.style.overflow = "";
    pendingHtml = "";
    editingId = "";
  }

  async function open(opts) {
    const o = opts || {};
    ensureModal();
    if (!(await ensureTeacher())) return;

    editingId = o.id || "";
    pendingHtml = "";
    onSavedCb = typeof o.onSaved === "function" ? o.onSaved : null;
    formEl.reset();
    fileInfoEl.textContent = "";
    showBanner(msgEl, "", false);

    let data = o.defaults || {};
    if (editingId) {
      titleHeadEl.textContent = isBn() ? "নোট / লেসন এডিট করুন" : "Edit Note / Lesson";
      try {
        const rows = await window.TTL.sbRest("/rest/v1/chapter_contents?id=eq." + encodeURIComponent(editingId) + "&select=id,class_level,board,subject,chapter_num,chapter_name,content_type,title,description,file_url,video_url,is_free_demo,teacher_only&limit=1");
        if (Array.isArray(rows) && rows[0]) data = Object.assign({}, data, rows[0]);
      } catch {}
    } else {
      titleHeadEl.textContent = isBn() ? "নতুন নোট / লেসন আপলোড" : "Upload New Note / Lesson";
    }

    formEl.class_level.value = String(data.class_level || 10);
    formEl.board.value = data.board || "WBBSE";
    formEl.subject.value = data.subject || "Mathematics";
    formEl.content_type.value = data.content_type || "notes";
    formEl.chapter_num.value = data.chapter_num != null ? String(Math.floor(Number(data.chapter_num)) || data.chapter_num) : "1";
    formEl.chapter_name.value = data.chapter_name || "";
    formEl.title.value = data.title || "";
    formEl.description.value = data.description || "";
    formEl.video_url.value = data.video_url || "";
    formEl.file_url.value = data.file_url || "";
    formEl.is_free_demo.checked = Boolean(data.is_free_demo != null ? data.is_free_demo : Number(formEl.chapter_num.value) === 1);
    formEl.teacher_only.checked = Boolean(data.teacher_only);
    formEl.html_content.value = "";
    if (editingId) {
      fileInfoEl.textContent = isBn()
        ? "নতুন ফাইল আপলোড বা HTML পেস্ট না করলে আগের কনটেন্ট অপরিবর্তিত থাকবে।"
        : "Leave file/HTML empty to keep the existing content unchanged.";
    }

    modalEl.hidden = false;
    document.body.style.overflow = "hidden";
  }

  async function handleSave(ev) {
    ev.preventDefault();
    const saveBtn = document.getElementById("ttl-adm-save");
    const pasted = String(formEl.html_content.value || "").trim();
    const newHtml = pendingHtml || pasted;

    const payload = {
      class_level: Number(formEl.class_level.value || 10),
      board: String(formEl.board.value || "WBBSE").trim(),
      subject: String(formEl.subject.value || "").trim(),
      chapter_num: Number(formEl.chapter_num.value || 1),
      chapter_name: String(formEl.chapter_name.value || "").trim(),
      content_type: String(formEl.content_type.value || "notes").trim(),
      title: String(formEl.title.value || "").trim(),
      description: String(formEl.description.value || "").trim() || null,
      video_url: String(formEl.video_url.value || "").trim() || null,
      file_url: String(formEl.file_url.value || "").trim() || null,
      is_free_demo: Boolean(formEl.is_free_demo.checked),
      teacher_only: Boolean(formEl.teacher_only.checked)
    };
    if (newHtml) payload.html_content = newHtml;

    if (!payload.subject || !payload.chapter_name || !payload.title) {
      showBanner(msgEl, "Please fill Subject, Chapter Name, and Title.", true);
      return;
    }

    saveBtn.disabled = true;
    showBanner(msgEl, "Saving...", false);
    try {
      if (editingId) {
        await window.TTL.sbRest("/rest/v1/chapter_contents?id=eq." + encodeURIComponent(editingId), {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
          body: JSON.stringify(payload)
        });
        showBanner(msgEl, "✓ Updated successfully!", false);
      } else {
        await window.TTL.sbRest("/rest/v1/chapter_contents", {
          method: "POST",
          headers: { "Content-Type": "application/json", Prefer: "return=representation" },
          body: JSON.stringify(payload)
        });
        showBanner(msgEl, "✓ Uploaded successfully!", false);
      }
      if (onSavedCb) await onSavedCb();
      setTimeout(close, 500);
    } catch (err) {
      showBanner(msgEl, (err && err.message) || "Save failed. Verify Teacher login.", true);
    } finally {
      saveBtn.disabled = false;
    }
  }

  async function remove(id, title, onDeleted) {
    if (!(await ensureTeacher())) return false;
    const msg = (isBn() ? "এই কনটেন্টটি স্থায়ীভাবে মুছে ফেলবেন?\n" : "Permanently delete this lesson?\n") + (title || "");
    if (!window.confirm(msg)) return false;
    try {
      await window.TTL.sbRest("/rest/v1/chapter_contents?id=eq." + encodeURIComponent(id), {
        method: "DELETE"
      });
      if (typeof onDeleted === "function") await onDeleted();
      return true;
    } catch (err) {
      window.alert((err && err.message) || "Delete failed.");
      return false;
    }
  }

  /* ------------------------------------------------------------------------
     2. Create / Edit Course Modal (public.courses)
     ------------------------------------------------------------------------ */
  function ensureCourseModal() {
    if (courseModalEl) return courseModalEl;
    const wrap = document.createElement("div");
    wrap.innerHTML =
      '<div class="ttl-adm-bg" id="ttl-course-modal" hidden role="dialog" aria-modal="true" aria-labelledby="ttl-course-modal-title">' +
        '<div class="ttl-adm-dialog">' +
          '<div class="ttl-adm-head">' +
            '<h3 id="ttl-course-modal-title">Add New Course</h3>' +
            '<button type="button" class="ttl-adm-close" id="ttl-course-close" aria-label="Close">&times;</button>' +
          '</div>' +
          '<form id="ttl-course-form">' +
            '<div class="ttl-adm-grid">' +
              '<div class="ttl-adm-field"><label>Course Title (English) *</label><input name="title" required placeholder="e.g. Geometry Foundation (Class 6–8)"></div>' +
              '<div class="ttl-adm-field"><label>Course Slug (URL) *</label><input name="slug" required placeholder="e.g. geometry-foundation"></div>' +
            '</div>' +
            '<div class="ttl-adm-field"><label>Bengali Title (optional)</label><input name="title_bn" placeholder="যেমন: জ্যামিতি ফাউন্ডেশন কোর্স (ক্লাস 6–8)"></div>' +
            '<div class="ttl-adm-grid">' +
              '<div class="ttl-adm-field"><label>Class Range *</label><input name="class_range" required placeholder="Class 6–8"></div>' +
              '<div class="ttl-adm-field"><label>Board *</label><input name="board" required placeholder="WBBSE · CBSE · ICSE"></div>' +
            '</div>' +
            '<div class="ttl-adm-grid">' +
              '<div class="ttl-adm-field"><label>Price Label *</label><input name="price_label" required placeholder="Free Chapter 1 / ₹49/mo"></div>' +
              '<div class="ttl-adm-field"><label>Badge Text (optional)</label><input name="badge" placeholder="Special Track · Class 6–8"></div>' +
            '</div>' +
            '<div class="ttl-adm-grid">' +
              '<div class="ttl-adm-field"><label>Short Icon / Label (e.g. x+y or fa-compass)</label><input name="icon_label" placeholder="fa-compass-drafting"></div>' +
              '<div class="ttl-adm-field"><label>Sort Order</label><input name="sort_order" type="number" min="0" value="10"></div>' +
            '</div>' +
            '<div class="ttl-adm-field"><label>Short Summary *</label><textarea name="short_desc" rows="2" required placeholder="Clear 1–2 line overview shown on cards..."></textarea></div>' +
            '<div class="ttl-adm-field"><label>Full Description (optional)</label><textarea name="full_desc" rows="3" placeholder="Detailed overview shown at the top of the course page..."></textarea></div>' +
            '<div class="ttl-adm-checks">' +
              '<label><input type="checkbox" name="is_free_preview" checked> Chapter 1 Free Preview</label>' +
              '<label><input type="checkbox" name="is_published" checked> Published (Visible to Students)</label>' +
            '</div>' +
            '<div class="ttl-adm-msg" id="ttl-course-msg" hidden></div>' +
            '<div class="ttl-adm-actions">' +
              '<button type="button" class="ttl-adm-btn-cancel" id="ttl-course-cancel">Cancel</button>' +
              '<button type="submit" class="ttl-adm-btn-save" id="ttl-course-save"><i class="fa-solid fa-floppy-disk"></i> Save Course</button>' +
            '</div>' +
          '</form>' +
        '</div>' +
      '</div>';

    document.body.appendChild(wrap.firstElementChild);
    courseModalEl = document.getElementById("ttl-course-modal");
    courseFormEl = document.getElementById("ttl-course-form");
    courseMsgEl = document.getElementById("ttl-course-msg");
    courseTitleHeadEl = document.getElementById("ttl-course-modal-title");

    document.getElementById("ttl-course-close").addEventListener("click", closeCourse);
    document.getElementById("ttl-course-cancel").addEventListener("click", closeCourse);
    courseModalEl.addEventListener("click", function (ev) { if (ev.target === courseModalEl) closeCourse(); });

    courseFormEl.title.addEventListener("input", function () {
      if (!editingCourseId && !slugManuallyEdited) {
        courseFormEl.slug.value = slugify(courseFormEl.title.value);
      }
    });
    courseFormEl.slug.addEventListener("input", function () {
      slugManuallyEdited = true;
    });

    courseFormEl.addEventListener("submit", handleSaveCourse);
    return courseModalEl;
  }

  function closeCourse() {
    if (!courseModalEl) return;
    courseModalEl.hidden = true;
    document.body.style.overflow = "";
    editingCourseId = "";
    editingCourseSlug = "";
  }

  async function openCourse(opts) {
    const o = opts || {};
    ensureCourseModal();
    if (!(await ensureTeacher())) return;

    editingCourseId = o.id || "";
    editingCourseSlug = o.slug || "";
    slugManuallyEdited = Boolean(editingCourseId || editingCourseSlug);
    onCourseSavedCb = typeof o.onSaved === "function" ? o.onSaved : null;
    courseFormEl.reset();
    showBanner(courseMsgEl, "", false);

    let data = o.defaults || {};
    if (editingCourseId || editingCourseSlug) {
      courseTitleHeadEl.textContent = isBn() ? "কোর্স এডিট করুন" : "Edit Course";
      try {
        const filter = editingCourseId
          ? "id=eq." + encodeURIComponent(editingCourseId)
          : "slug=eq." + encodeURIComponent(editingCourseSlug);
        const rows = await window.TTL.sbRest("/rest/v1/courses?" + filter + "&select=*&limit=1");
        if (Array.isArray(rows) && rows[0]) {
          data = Object.assign({}, data, rows[0]);
          editingCourseId = rows[0].id;
          editingCourseSlug = rows[0].slug;
        }
      } catch {}
    } else {
      courseTitleHeadEl.textContent = isBn() ? "নতুন কোর্স তৈরি করুন" : "Add New Course";
    }

    courseFormEl.title.value = data.title || "";
    courseFormEl.slug.value = data.slug || "";
    courseFormEl.slug.readOnly = Boolean(editingCourseId && editingCourseSlug === "algebra-foundation");
    courseFormEl.title_bn.value = data.title_bn || "";
    courseFormEl.class_range.value = data.class_range || "Class 5–8";
    courseFormEl.board.value = data.board || "WBBSE · CBSE · ICSE";
    courseFormEl.price_label.value = data.price_label || "Free Chapter 1";
    courseFormEl.badge.value = data.badge || "";
    courseFormEl.icon_label.value = data.icon_label || "fa-graduation-cap";
    courseFormEl.sort_order.value = String(data.sort_order != null ? data.sort_order : 10);
    courseFormEl.short_desc.value = data.short_desc || "";
    courseFormEl.full_desc.value = data.full_desc || "";
    courseFormEl.is_free_preview.checked = data.is_free_preview != null ? Boolean(data.is_free_preview) : true;
    courseFormEl.is_published.checked = data.is_published != null ? Boolean(data.is_published) : true;

    courseModalEl.hidden = false;
    document.body.style.overflow = "hidden";
  }

  async function handleSaveCourse(ev) {
    ev.preventDefault();
    const saveBtn = document.getElementById("ttl-course-save");
    const slug = slugify(courseFormEl.slug.value || courseFormEl.title.value);
    if (!slug) {
      showBanner(courseMsgEl, "Please enter a valid English slug (e.g. geometry-basics).", true);
      return;
    }

    const payload = {
      slug: slug,
      title: String(courseFormEl.title.value || "").trim(),
      title_bn: String(courseFormEl.title_bn.value || "").trim() || null,
      class_range: String(courseFormEl.class_range.value || "Class 5–8").trim(),
      board: String(courseFormEl.board.value || "WBBSE · CBSE · ICSE").trim(),
      price_label: String(courseFormEl.price_label.value || "Free Chapter 1").trim(),
      badge: String(courseFormEl.badge.value || "").trim() || null,
      icon_label: String(courseFormEl.icon_label.value || "fa-graduation-cap").trim(),
      sort_order: Number(courseFormEl.sort_order.value || 10),
      short_desc: String(courseFormEl.short_desc.value || "").trim(),
      full_desc: String(courseFormEl.full_desc.value || "").trim() || null,
      is_free_preview: Boolean(courseFormEl.is_free_preview.checked),
      is_published: Boolean(courseFormEl.is_published.checked)
    };

    if (!payload.title || !payload.short_desc) {
      showBanner(courseMsgEl, "Please fill Course Title and Short Summary.", true);
      return;
    }

    saveBtn.disabled = true;
    showBanner(courseMsgEl, "Saving course...", false);
    try {
      let savedCourse = null;
      if (editingCourseId) {
        const res = await window.TTL.sbRest("/rest/v1/courses?id=eq." + encodeURIComponent(editingCourseId), {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Prefer: "return=representation" },
          body: JSON.stringify(payload)
        });
        savedCourse = Array.isArray(res) && res[0] ? res[0] : payload;
        showBanner(courseMsgEl, "✓ Course updated!", false);
      } else {
        const res = await window.TTL.sbRest("/rest/v1/courses", {
          method: "POST",
          headers: { "Content-Type": "application/json", Prefer: "return=representation" },
          body: JSON.stringify(payload)
        });
        savedCourse = Array.isArray(res) && res[0] ? res[0] : payload;
        showBanner(courseMsgEl, "✓ Course created!", false);
      }
      window.dispatchEvent(new CustomEvent("ttl:courseschange", { detail: savedCourse }));
      if (onCourseSavedCb) await onCourseSavedCb(savedCourse);
      setTimeout(closeCourse, 500);
    } catch (err) {
      showBanner(courseMsgEl, (err && err.message) || "Could not save course. Check slug uniqueness & Teacher login.", true);
    } finally {
      saveBtn.disabled = false;
    }
  }

  async function removeCourse(slug, title, onDeleted) {
    if (!(await ensureTeacher())) return false;
    if (slug === "algebra-foundation") {
      window.alert(isBn() ? "মূল Algebra Foundation কোর্সটি মুছে ফেলা যাবে না।" : "The flagship Algebra Foundation course cannot be deleted.");
      return false;
    }
    const msg = (isBn() ? "এই কোর্স এবং এর ভেতরের সব নোট মুছে ফেলবেন?\n" : "Permanently delete this course and all its lessons?\n") + (title || slug);
    if (!window.confirm(msg)) return false;
    try {
      await window.TTL.sbRest("/rest/v1/courses?slug=eq." + encodeURIComponent(slug), { method: "DELETE" });
      window.dispatchEvent(new CustomEvent("ttl:courseschange", { detail: { deletedSlug: slug } }));
      if (typeof onDeleted === "function") await onDeleted();
      return true;
    } catch (err) {
      window.alert((err && err.message) || "Delete failed.");
      return false;
    }
  }

  /* ------------------------------------------------------------------------
     3. Course Note / HTML Lesson Modal (public.course_lessons)
     ------------------------------------------------------------------------ */
  function ensureCourseLessonModal() {
    if (clModalEl) return clModalEl;
    const wrap = document.createElement("div");
    wrap.innerHTML =
      '<div class="ttl-adm-bg" id="ttl-cl-modal" hidden role="dialog" aria-modal="true" aria-labelledby="ttl-cl-title">' +
        '<div class="ttl-adm-dialog">' +
          '<div class="ttl-adm-head">' +
            '<h3 id="ttl-cl-title">Upload Course Note / Lesson</h3>' +
            '<button type="button" class="ttl-adm-close" id="ttl-cl-close" aria-label="Close">&times;</button>' +
          '</div>' +
          '<form id="ttl-cl-form">' +
            '<div class="ttl-adm-grid">' +
              '<div class="ttl-adm-field"><label>Course *</label><select name="course_slug" id="ttl-cl-course" required></select></div>' +
              '<div class="ttl-adm-field"><label>Content Type *</label><select name="content_type" required>' +
                '<option value="notes">Study Guide (notes)</option>' +
                '<option value="ppt">Visual Slide Deck (ppt)</option>' +
                '<option value="video">Video Lecture</option>' +
                '<option value="pdf">Document Link</option>' +
              '</select></div>' +
            '</div>' +
            '<div class="ttl-adm-grid">' +
              '<div class="ttl-adm-field"><label>Chapter No *</label><input name="chapter_num" type="number" step="0.1" min="0" required value="1"></div>' +
              '<div class="ttl-adm-field"><label>Chapter Name *</label><input name="chapter_name" required placeholder="e.g. Ch 1: Basics &amp; Sign Rules"></div>' +
            '</div>' +
            '<div class="ttl-adm-grid">' +
              '<div class="ttl-adm-field"><label>Part / Label (optional)</label><input name="part_label" placeholder="e.g. Part A / Notes / Ch 2.2"></div>' +
              '<div class="ttl-adm-field"><label>Sort Order</label><input name="sort_order" type="number" min="0" value="10"></div>' +
            '</div>' +
            '<div class="ttl-adm-field"><label>Lesson Title *</label><input name="title" required placeholder="e.g. Plus-Minus Sign Rules Complete Guide"></div>' +
            '<div class="ttl-adm-field"><label>Short Description (optional)</label><input name="description" placeholder="Brief summary shown under the title"></div>' +
            '<div class="ttl-adm-field"><label>Upload .html / .txt / .md File (auto-fills Title &amp; Description)</label><input type="file" id="ttl-cl-file" accept=".html,.htm,.txt,.md,text/html,text/plain"><div class="ttl-adm-file-row"><span class="ttl-adm-file-info" id="ttl-cl-file-info"></span><button type="button" class="ttl-adm-gen-btn" id="ttl-cl-autogen"><i class="fa-solid fa-wand-magic-sparkles"></i> Auto-Generate</button></div></div>' +
            '<div class="ttl-adm-field"><label>Or Paste HTML Code (optional when editing)</label><textarea name="html_content" rows="4" placeholder="Paste full HTML here..."></textarea></div>' +
            '<div class="ttl-adm-grid">' +
              '<div class="ttl-adm-field"><label>External Video URL (optional)</label><input name="video_url" type="url" placeholder="https://youtube.com/..."></div>' +
              '<div class="ttl-adm-field"><label>Document URL (optional)</label><input name="file_url" type="url" placeholder="https://..."></div>' +
            '</div>' +
            '<div class="ttl-adm-checks">' +
              '<label><input type="checkbox" name="is_free_demo"> Free Preview (Chapter 1 / Demo)</label>' +
              '<label><input type="checkbox" name="teacher_only"> Teacher Only (Draft)</label>' +
            '</div>' +
            '<div class="ttl-adm-msg" id="ttl-cl-msg" hidden></div>' +
            '<div class="ttl-adm-actions">' +
              '<button type="button" class="ttl-adm-btn-cancel" id="ttl-cl-cancel">Cancel</button>' +
              '<button type="submit" class="ttl-adm-btn-save" id="ttl-cl-save"><i class="fa-solid fa-floppy-disk"></i> Save Course Lesson</button>' +
            '</div>' +
          '</form>' +
        '</div>' +
      '</div>';

    document.body.appendChild(wrap.firstElementChild);
    clModalEl = document.getElementById("ttl-cl-modal");
    clFormEl = document.getElementById("ttl-cl-form");
    clMsgEl = document.getElementById("ttl-cl-msg");
    clFileInfoEl = document.getElementById("ttl-cl-file-info");
    clTitleHeadEl = document.getElementById("ttl-cl-title");
    clCourseSelectEl = document.getElementById("ttl-cl-course");

    document.getElementById("ttl-cl-close").addEventListener("click", closeCourseLesson);
    document.getElementById("ttl-cl-cancel").addEventListener("click", closeCourseLesson);
    clModalEl.addEventListener("click", function (ev) { if (ev.target === clModalEl) closeCourseLesson(); });

    const fileInput = document.getElementById("ttl-cl-file");
    function applyCourseAutoMeta(raw, fname) {
      const meta = extractMetadata(raw, fname);
      clFormEl.title.value = meta.title;
      clFormEl.description.value = meta.description;
      if (meta.content_type === "ppt" || meta.content_type === "notes") {
        clFormEl.content_type.value = meta.content_type;
      }
      if (!editingClId && meta.chapter_num != null && (!clFormEl.chapter_num.value || clFormEl.chapter_num.value === "1")) {
        clFormEl.chapter_num.value = String(meta.chapter_num);
      }
      if (meta.part_label && !clFormEl.part_label.value.trim()) {
        clFormEl.part_label.value = meta.part_label;
      }
      clFileInfoEl.textContent = "✨ Auto-filled Title & Description" + (fname ? (" from " + fname) : "") + " — edit anytime!";
    }
    fileInput.addEventListener("change", function () {
      const f = fileInput.files && fileInput.files[0];
      if (!f) { clPendingHtml = ""; clFileInfoEl.textContent = ""; return; }
      const reader = new FileReader();
      reader.onload = function () {
        clPendingHtml = String(reader.result || "");
        applyCourseAutoMeta(clPendingHtml, f.name);
      };
      reader.readAsText(f, "utf-8");
    });
    document.getElementById("ttl-cl-autogen").addEventListener("click", function () {
      const raw = clPendingHtml || String(clFormEl.html_content.value || "");
      const fname = (fileInput.files && fileInput.files[0]) ? fileInput.files[0].name : "";
      if (!raw.trim() && !fname) {
        showBanner(clMsgEl, "Upload a file or paste HTML first.", true);
        return;
      }
      showBanner(clMsgEl, "", false);
      applyCourseAutoMeta(raw, fname);
    });

    clFormEl.addEventListener("submit", handleSaveCourseLesson);
    return clModalEl;
  }

  function closeCourseLesson() {
    if (!clModalEl) return;
    clModalEl.hidden = true;
    document.body.style.overflow = "";
    clPendingHtml = "";
    editingClId = "";
  }

  async function populateCourseSelect(selectedSlug) {
    let courses = [];
    try {
      const res = await window.TTL.sbRest("/rest/v1/rpc/get_courses_catalog", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      if (Array.isArray(res)) courses = res;
    } catch {}
    if (!courses.length) {
      courses = [{ slug: selectedSlug || "algebra-foundation", title: selectedSlug || "Algebra Foundation Course" }];
    }
    clCourseSelectEl.innerHTML = courses.map(function (c) {
      const sel = c.slug === selectedSlug ? " selected" : "";
      return '<option value="' + window.TTL.esc(c.slug) + '"' + sel + '>' + window.TTL.esc(c.title) + '</option>';
    }).join("");
    if (selectedSlug) clCourseSelectEl.value = selectedSlug;
  }

  async function openCourseLesson(opts) {
    const o = opts || {};
    ensureCourseLessonModal();
    if (!(await ensureTeacher())) return;

    editingClId = o.id || "";
    clPendingHtml = "";
    onClSavedCb = typeof o.onSaved === "function" ? o.onSaved : null;
    clFormEl.reset();
    clFileInfoEl.textContent = "";
    showBanner(clMsgEl, "", false);

    let data = o.defaults || {};
    if (editingClId) {
      clTitleHeadEl.textContent = isBn() ? "কোর্স নোট / লেসন এডিট করুন" : "Edit Course Note / Lesson";
      try {
        const rows = await window.TTL.sbRest("/rest/v1/course_lessons?id=eq." + encodeURIComponent(editingClId) + "&select=id,course_slug,chapter_num,chapter_name,part_label,content_type,title,description,video_url,file_url,is_free_demo,teacher_only,sort_order&limit=1");
        if (Array.isArray(rows) && rows[0]) data = Object.assign({}, data, rows[0]);
      } catch {}
    } else {
      clTitleHeadEl.textContent = isBn() ? "কোর্সে নতুন নোট / লেসন আপলোড" : "Upload Course Note / Lesson";
    }

    await populateCourseSelect(data.course_slug || o.courseSlug || "algebra-foundation");
    clFormEl.content_type.value = data.content_type || "notes";
    clFormEl.chapter_num.value = data.chapter_num != null ? String(data.chapter_num) : "1";
    clFormEl.chapter_name.value = data.chapter_name || "";
    clFormEl.part_label.value = data.part_label || "";
    clFormEl.sort_order.value = String(data.sort_order != null ? data.sort_order : 10);
    clFormEl.title.value = data.title || "";
    clFormEl.description.value = data.description || "";
    clFormEl.video_url.value = data.video_url || "";
    clFormEl.file_url.value = data.file_url || "";
    clFormEl.is_free_demo.checked = Boolean(data.is_free_demo != null ? data.is_free_demo : Number(clFormEl.chapter_num.value) <= 1);
    clFormEl.teacher_only.checked = Boolean(data.teacher_only);
    clFormEl.html_content.value = "";
    if (editingClId) {
      clFileInfoEl.textContent = isBn()
        ? "নতুন ফাইল বা HTML না দিলে আগের কনটেন্ট অপরিবর্তিত থাকবে।"
        : "Leave file/HTML empty to keep the existing content unchanged.";
    }

    clModalEl.hidden = false;
    document.body.style.overflow = "hidden";
  }

  async function handleSaveCourseLesson(ev) {
    ev.preventDefault();
    const saveBtn = document.getElementById("ttl-cl-save");
    const pasted = String(clFormEl.html_content.value || "").trim();
    const newHtml = clPendingHtml || pasted;

    const payload = {
      course_slug: String(clFormEl.course_slug.value || "").trim(),
      content_type: String(clFormEl.content_type.value || "notes").trim(),
      chapter_num: Number(clFormEl.chapter_num.value || 1),
      chapter_name: String(clFormEl.chapter_name.value || "").trim(),
      part_label: String(clFormEl.part_label.value || "").trim() || null,
      sort_order: Number(clFormEl.sort_order.value || 10),
      title: String(clFormEl.title.value || "").trim(),
      description: String(clFormEl.description.value || "").trim() || null,
      video_url: String(clFormEl.video_url.value || "").trim() || null,
      file_url: String(clFormEl.file_url.value || "").trim() || null,
      is_free_demo: Boolean(clFormEl.is_free_demo.checked),
      teacher_only: Boolean(clFormEl.teacher_only.checked)
    };
    if (newHtml) payload.html_content = newHtml;

    if (!payload.course_slug || !payload.chapter_name || !payload.title) {
      showBanner(clMsgEl, "Please fill Course, Chapter Name, and Title.", true);
      return;
    }

    saveBtn.disabled = true;
    showBanner(clMsgEl, "Saving course lesson...", false);
    try {
      if (editingClId) {
        await window.TTL.sbRest("/rest/v1/course_lessons?id=eq." + encodeURIComponent(editingClId), {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
          body: JSON.stringify(payload)
        });
        showBanner(clMsgEl, "✓ Course lesson updated!", false);
      } else {
        await window.TTL.sbRest("/rest/v1/course_lessons", {
          method: "POST",
          headers: { "Content-Type": "application/json", Prefer: "return=representation" },
          body: JSON.stringify(payload)
        });
        showBanner(clMsgEl, "✓ Course lesson uploaded!", false);
      }
      window.dispatchEvent(new CustomEvent("ttl:courselessonschange", { detail: { course_slug: payload.course_slug } }));
      if (onClSavedCb) await onClSavedCb();
      setTimeout(closeCourseLesson, 500);
    } catch (err) {
      showBanner(clMsgEl, (err && err.message) || "Save failed. Verify Teacher login.", true);
    } finally {
      saveBtn.disabled = false;
    }
  }

  async function removeCourseLesson(id, title, onDeleted) {
    if (!(await ensureTeacher())) return false;
    const msg = (isBn() ? "এই কোর্স নোটটি স্থায়ীভাবে মুছে ফেলবেন?\n" : "Permanently delete this course lesson?\n") + (title || "");
    if (!window.confirm(msg)) return false;
    try {
      await window.TTL.sbRest("/rest/v1/course_lessons?id=eq." + encodeURIComponent(id), { method: "DELETE" });
      window.dispatchEvent(new CustomEvent("ttl:courselessonschange"));
      if (typeof onDeleted === "function") await onDeleted();
      return true;
    } catch (err) {
      window.alert((err && err.message) || "Delete failed.");
      return false;
    }
  }

  window.TTL_ADMIN_INLINE = {
    extractMetadata: extractMetadata,
    open: open,
    remove: remove,
    close: close,
    openCourse: openCourse,
    removeCourse: removeCourse,
    closeCourse: closeCourse,
    openCourseLesson: openCourseLesson,
    removeCourseLesson: removeCourseLesson,
    closeCourseLesson: closeCourseLesson
  };
})();
