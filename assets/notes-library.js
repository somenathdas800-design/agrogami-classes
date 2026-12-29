/* ==========================================================================
   Time Tale Learning × Agragami Classes — Structured Notes & PYQ Engine
   Always displays Class 1–10 & WBBSE / CBSE / ICSE.
   Groups HTML Notes/PPTs, PDFs/PYQs, and Videos into:
     Class -> Board -> Subject -> Chapter (Ch 1, Ch 2...) -> Sub-parts
   with inline [PPT/Note] [PDF/PYQ] [Video] buttons on a single clean row.
   ========================================================================== */
(function () {
  "use strict";

  const ALL_CLASSES = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"];
  const ALL_BOARDS = ["WBBSE", "CBSE", "ICSE"];
  const UTIL = window.TTL_SYLLABUS_UTIL || {};

  const SUBJECT_ICON = {
    "Mathematics": "fa-solid fa-square-root-variable",
    "Physical Science": "fa-solid fa-atom",
    "Life Science": "fa-solid fa-dna",
    "Science": "fa-solid fa-flask",
    "Physics": "fa-solid fa-bolt",
    "Chemistry": "fa-solid fa-vial",
    "Biology": "fa-solid fa-seedling",
    "English": "fa-solid fa-book-open",
    "Wings (English)": "fa-solid fa-dove",
    "Bengali": "fa-solid fa-feather",
    "Bhasha Path": "fa-solid fa-pen-nib",
    "Amar Boi": "fa-solid fa-book-open",
    "Sahaj Path": "fa-solid fa-feather",
    "Amader Paribesh": "fa-solid fa-leaf",
    "Swasthya O Sharirsiksha": "fa-solid fa-heart-pulse",
    "Jagatbari": "fa-solid fa-house-chimney-window",
    "Srijani Kalabidya": "fa-solid fa-palette",
    "Fragrance": "fa-solid fa-feather-pointed",
    "Pratibhar Unmesh": "fa-solid fa-palette",
    "History": "fa-solid fa-landmark",
    "Geography": "fa-solid fa-earth-asia"
  };

  const SUBJECT_BN = {
    "Mathematics": "গণিত",
    "Physical Science": "ভৌত বিজ্ঞান",
    "Life Science": "জীবন বিজ্ঞান",
    "Science": "বিজ্ঞান",
    "Physics": "পদার্থবিদ্যা",
    "Chemistry": "রসায়ন",
    "Biology": "জীববিদ্যা",
    "English": "ইংরেজি",
    "Wings (English)": "উইংস (ইংরেজি)",
    "Fragrance": "ফ্রেগ্র্যান্স (ইংরেজি)",
    "Bengali": "বাংলা",
    "Bhasha Path": "ভাষা পাঠ",
    "Amar Boi": "নবপল্লব / নবদিগন্ত",
    "Sahaj Path": "সহজ পাঠ",
    "Amader Paribesh": "আমাদের পরিবেশ",
    "Swasthya O Sharirsiksha": "স্বাস্থ্য ও শারীরশিক্ষা",
    "Jagatbari": "জগৎবাড়ি",
    "Srijani Kalabidya": "সৃজনী কলাবিদ্যা ও কর্মশিক্ষা",
    "Pratibhar Unmesh": "প্রতিভার উন্মেষ কলাবিদ্যা",
    "History": "ইতিহাস",
    "Geography": "ভূগোল"
  };

  function esc(v) { return window.TTL.esc(v); }
  function isBn() {
    if (window.TTL_I18N && typeof window.TTL_I18N.getLang === "function") {
      return window.TTL_I18N.getLang() === "bn";
    }
    return document.body.classList.contains("lang-bn");
  }
  function subjLabel(s) {
    return isBn() ? (SUBJECT_BN[s] || s) : s;
  }
  function toBnDigits(s) {
    return UTIL.toBnDigits ? UTIL.toBnDigits(s) : String(s).replace(/[0-9]/g, function (d) { return "০১২৩৪৫৬৭৮৯"[d]; });
  }
  function bnToEnDigits(s) {
    return UTIL.bnToEnDigits ? UTIL.bnToEnDigits(s) : String(s).replace(/[০-৯]/g, function (d) { return String("০১২৩৪৫৬৭৮৯".indexOf(d)); });
  }

  function normalizeSubject(s, cls) {
    if (UTIL.normalizeSubject) return UTIL.normalizeSubject(s, cls);
    return String(s || "General").trim();
  }

  function normalizeBoard(b) {
    const raw = String(b || "WBBSE").trim().toUpperCase();
    if (ALL_BOARDS.indexOf(raw) !== -1) return raw;
    return raw || "WBBSE";
  }

  function extractChapterNum(chStr, titleStr, fallbackNum) {
    if (UTIL.extractChapterNum) return UTIL.extractChapterNum(chStr, titleStr, fallbackNum);
    if (fallbackNum && Number.isFinite(Number(fallbackNum)) && Number(fallbackNum) > 0) {
      return Math.floor(Number(fallbackNum));
    }
    const hay = bnToEnDigits(String(chStr || "") + " " + String(titleStr || ""));
    const m = hay.match(/(?:ch(?:apter)?\.?\s*|অধ্যায়\s*)(\d+)/i);
    if (m) return Number(m[1]);
    return 0;
  }

  function parseSubPart(item, chNum) {
    const titleEn = bnToEnDigits(String(item.title || ""));
    const chEn = bnToEnDigits(String(item.chapter || ""));
    const exEn = bnToEnDigits(String(item.exercise || ""));

    if (item.kind === "pdf" && /pyq|previous|বিগত/i.test(titleEn + " " + chEn)) {
      return {
        key: "pyq",
        code: "PYQ",
        order: 99,
        label: isBn() ? "বিগত বছরের প্রশ্ন ও সমাধান (২০১৫–২০২৬)" : "Previous Year Questions & Solutions (2015–2026)"
      };
    }

    // Match Exercise e.g. কষে দেখি 1.2 / Ex 6.1 / একক ১.২
    const exMatch = (titleEn + " " + chEn + " " + exEn).match(/(?:কষে\s*দেখি|ex(?:ercise)?\.?|একক)\s*(\d+(?:\.\d+)?[a-z]?)/i);
    if (exMatch) {
      const codeNum = exMatch[1];
      const numVal = parseFloat(codeNum) || 0;
      const cleanTitle = String(item.title || "")
        .replace(/\(WBBSE[^)]*\)/gi, "")
        .replace(/^কষে দেখি\s*[0-9০-৯.]+\s*[:：\-]?\s*/i, "")
        .replace(/^পর্ব\s*[0-9০-৯]+\s*\([^)]*\)\s*[:：\-]?\s*/i, "")
        .trim();
      return {
        key: "sub-" + codeNum.toLowerCase(),
        code: (chNum > 0 ? "Ch " : "Ex ") + codeNum,
        order: numVal || 10,
        label: cleanTitle || item.title
      };
    }

    // Match পর্ব ১ / Part 1
    const partMatch = titleEn.match(/(?:পর্ব|part)\s*(\d+)/i);
    if (partMatch) {
      const pNum = Number(partMatch[1]);
      const cleanTitle = String(item.title || "")
        .replace(/^পর্ব\s*[0-9০-৯]+\s*[:：\-]?\s*/i, "")
        .replace(/^Part\s*\d+\s*[:：\-]?\s*/i, "")
        .trim();
      return {
        key: "part-" + pNum,
        code: chNum > 0 ? (chNum + "." + pNum) : ("Part " + pNum),
        order: pNum,
        label: cleanTitle || item.title
      };
    }

    // Video lesson fallback
    if (item.kind === "video") {
      return {
        key: "vid-" + item.id,
        code: item.exercise ? String(item.exercise).slice(0, 10) : "VIDEO",
        order: 95,
        label: item.title || "Concept Video"
      };
    }

    return {
      key: "item-" + item.id,
      code: chNum > 0 ? ("Ch " + chNum) : "NOTE",
      order: 50,
      label: item.title || item.chapter || "Study Resource"
    };
  }

  function cleanChapterTitle(rawCh) {
    return String(rawCh || "General Topic")
      .replace(/^Ch\s*\d+\s*(\([^)]*\))?\s*[:：\-]?\s*/i, "")
      .trim() || String(rawCh || "General Topic");
  }

  const state = {
    selectedClass: "10",
    selectedBoard: "WBBSE",
    selectedSubject: "Mathematics",
    uploadedOnly: false,
    accessFilter: "",
    search: "",
    openChapters: new Set(["1"]),
    items: [],
    isTeacher: false,
    activeHtml: ""
  };

  function classCount(cls) {
    return state.items.filter(function (it) { return it.class_level === cls; }).length;
  }

  function boardCount(cls, board) {
    return state.items.filter(function (it) { return it.class_level === cls && it.board === board; }).length;
  }

  function getWbbseSubjects(cls) {
    const cd = (window.TTL_WBBSE_SYLLABUS || {})[String(cls || "")];
    return cd && Array.isArray(cd.subjects) ? cd.subjects : [];
  }

  function getBookMeta(cls, board, subjId) {
    if (board !== "WBBSE") return null;
    const list = getWbbseSubjects(cls);
    return list.find(function (b) { return b.id === subjId; }) || null;
  }

  function getSubjectsFor(cls, board) {
    const set = new Set();
    if (board === "WBBSE") {
      getWbbseSubjects(cls).forEach(function (b) { set.add(b.id); });
    }
    state.items.forEach(function (it) {
      if (it.class_level === cls && it.board === board) set.add(it.subject);
    });
    return Array.from(set);
  }

  function buildChapters(cls, board, subject) {
    const map = new Map();
    const book = getBookMeta(cls, board, subject);
    const sylList = book && Array.isArray(book.chapters) ? book.chapters : [];

    sylList.forEach(function (entry) {
      const num = entry[0];
      map.set("ch-" + num, {
        key: "ch-" + num,
        chNum: num,
        titleBn: entry[1],
        titleEn: entry[2],
        items: []
      });
    });

    state.items.forEach(function (it) {
      if (it.class_level !== cls || it.board !== board || it.subject !== subject) return;
      const chNum = it.chapter_num;
      const key = chNum > 0 ? ("ch-" + chNum) : ("topic-" + it.chapter.toLowerCase());
      if (!map.has(key)) {
        map.set(key, {
          key: key,
          chNum: chNum,
          titleBn: cleanChapterTitle(it.chapter),
          titleEn: chNum === 0 ? (it.subject + " Concept") : "",
          items: []
        });
      }
      map.get(key).items.push(it);
    });

    const list = Array.from(map.values());
    list.sort(function (a, b) {
      if (a.chNum > 0 && b.chNum > 0) return a.chNum - b.chNum;
      if (a.chNum > 0) return -1;
      if (b.chNum > 0) return 1;
      return a.titleBn.localeCompare(b.titleBn);
    });
    return list;
  }

  function groupParts(items, chNum) {
    const map = new Map();
    items.forEach(function (it) {
      const p = parseSubPart(it, chNum);
      if (!map.has(p.key)) {
        map.set(p.key, {
          key: p.key,
          code: p.code,
          order: p.order,
          label: p.label,
          description: it.description || "",
          resources: []
        });
      }
      const grp = map.get(p.key);
      if (!grp.description && it.description) grp.description = it.description;
      grp.resources.push(it);
    });
    return Array.from(map.values()).sort(function (a, b) { return a.order - b.order; });
  }

  async function loadAllResources() {
    const countEl = document.getElementById("nl-summary-mount");
    const listEl = document.getElementById("nl-chapters-mount");
    if (countEl) {
      countEl.innerHTML = '<span><i class="fa-solid fa-spinner fa-spin"></i> ' + (isBn() ? "সিলেবাস ও নোটস লোড হচ্ছে..." : "Loading syllabus & study resources...") + '</span>';
    }
    try {
      const results = await Promise.all([
        window.TTL.sbRpc("get_chapter_vault_index", { p_class_level: null, p_board: null }),
        window.TTL.sbRest("/rest/v1/study_materials?select=id,title,material_type,class_level,board,subject,chapter,file_url,is_public_free,created_at&order=class_level.asc,created_at.desc"),
        window.TTL.sbRest("/rest/v1/lessons?select=id,title,description,class_level,board,subject,chapter,exercise,video_source,video_url,is_free_demo,sort_order&order=class_level.asc,sort_order.asc").catch(function () { return []; })
      ]);

      const vault = Array.isArray(results[0]) ? results[0] : [];
      const mats = Array.isArray(results[1]) ? results[1] : [];
      const lessons = Array.isArray(results[2]) ? results[2] : [];
      const session = window.TTL.readSession();
      const hasSession = Boolean(session && session.access_token);

      state.isTeacher = hasSession ? await window.TTL.verifyTeacherRole().catch(function () { return false; }) : false;

      const normalized = [];
      const htmlNotebookChapters = new Set();

      vault.forEach(function (v) {
        const chNum = extractChapterNum(v.chapter_name, v.title, v.chapter_num);
        const subj = normalizeSubject(v.subject, v.class_level);
        const brd = normalizeBoard(v.board);
        const ctype = String(v.content_type || "ppt").toLowerCase();
        const isNotebook = ctype === "notes";
        if (isNotebook) {
          const tKey = bnToEnDigits(String(v.title || "")).toLowerCase();
          const exM = tKey.match(/(?:কষে\s*দেখি|ex(?:ercise)?\.?)\s*(\d+(?:\.\d+)?)/i);
          const isPyq = /pyq|বিগত/i.test(tKey + " " + String(v.chapter_name || ""));
          if (isPyq) htmlNotebookChapters.add(String(v.class_level) + "|" + brd + "|" + subj + "|" + chNum + "|pyq");
          else if (exM) htmlNotebookChapters.add(String(v.class_level) + "|" + brd + "|" + subj + "|" + chNum + "|ex-" + exM[1]);
        }
        normalized.push({
          id: "cc-" + v.id,
          raw_id: v.id,
          kind: isNotebook ? "notebook" : "ppt",
          content_type: ctype,
          class_level: String(v.class_level || ""),
          board: brd,
          subject: subj,
          chapter: String(v.chapter_name || ("Ch " + chNum)),
          chapter_num: chNum,
          exercise: "",
          title: v.title || (isNotebook ? "Handwritten Solution Notebook" : "Interactive Chapter Slides"),
          description: v.description || "",
          isLocked: Boolean(v.locked),
          isFree: chNum <= 1 || Boolean(v.is_free_demo),
          has_html: Boolean(v.has_html),
          html_content: "",
          file_url: v.file_url || ""
        });
      });

      mats.forEach(function (m) {
        const chNum = extractChapterNum(m.chapter, m.title, null);
        const subj = normalizeSubject(m.subject, m.class_level);
        const brd = normalizeBoard(m.board);
        const tKey = bnToEnDigits(String(m.title || "")).toLowerCase();
        const exM = tKey.match(/(?:কষে\s*দেখি|ex(?:ercise)?\.?)\s*(\d+(?:\.\d+)?)/i);
        const isPyq = /pyq|বিগত/i.test(tKey + " " + String(m.chapter || ""));
        const dupKey = isPyq
          ? (String(m.class_level) + "|" + brd + "|" + subj + "|" + chNum + "|pyq")
          : (exM ? (String(m.class_level) + "|" + brd + "|" + subj + "|" + chNum + "|ex-" + exM[1]) : "");
        if (dupKey && htmlNotebookChapters.has(dupKey)) return; // Replaced by fast Handwritten HTML Notebook!
        normalized.push({
          id: "sm-" + m.id,
          raw_id: m.id,
          kind: "pdf",
          class_level: String(m.class_level || ""),
          board: brd,
          subject: subj,
          chapter: String(m.chapter || ("Ch " + chNum)),
          chapter_num: chNum,
          exercise: "",
          title: m.title || "Study Material PDF",
          description: "",
          isLocked: false,
          isFree: Boolean(m.is_public_free) || chNum <= 1,
          has_html: false,
          html_content: "",
          file_url: m.file_url || ""
        });
      });

      lessons.forEach(function (l) {
        const chNum = extractChapterNum(l.chapter, l.title, null);
        const isFree = Boolean(l.is_free_demo) || (chNum === 1);
        normalized.push({
          id: "ls-" + l.id,
          kind: "video",
          class_level: String(l.class_level || ""),
          board: normalizeBoard(l.board),
          subject: normalizeSubject(l.subject, l.class_level),
          chapter: String(l.chapter || "Visual Concepts"),
          chapter_num: chNum,
          exercise: l.exercise || "",
          title: l.title || "Concept Video",
          description: l.description || "",
          isLocked: !isFree && !hasSession,
          isFree: isFree,
          html_content: "",
          file_url: l.video_url || ""
        });
      });

      state.items = normalized;
      ensureValidSelection();
      renderAll();
    } catch (err) {
      renderAll();
      if (countEl) {
        countEl.innerHTML = '<span style="color:#991b1b;"><i class="fa-solid fa-wifi"></i> ' +
          (isBn() ? "লাইভ ডেটা লোড করা যায়নি — সিলেবাস সূচি দেখানো হচ্ছে।" : "Could not reach live notes server — showing syllabus index.") +
          '</span> <button type="button" class="nl-link-btn" id="nl-retry-btn">' + (isBn() ? "আবার চেষ্টা" : "Retry") + '</button>';
        const rb = document.getElementById("nl-retry-btn");
        if (rb) rb.addEventListener("click", loadAllResources);
      }
    }
  }

  function ensureValidSelection() {
    const subjects = getSubjectsFor(state.selectedClass, state.selectedBoard);
    if (subjects.length && subjects.indexOf(state.selectedSubject) === -1) {
      state.selectedSubject = subjects[0];
      state.openChapters = new Set(["ch-1"]);
    }
  }

  function renderClassBar() {
    const el = document.getElementById("nl-class-bar");
    if (!el) return;
    el.innerHTML = ALL_CLASSES.map(function (c) {
      const cnt = classCount(c);
      const bookCnt = getWbbseSubjects(c).length;
      const cls = "nl-class-btn" + (state.selectedClass === c ? " is-active" : "") + (cnt > 0 ? " has-data" : "");
      const label = isBn() ? ("ক্লাস " + toBnDigits(c)) : ("Class " + c);
      const sub = cnt > 0
        ? (isBn() ? (toBnDigits(cnt) + " ফাইল") : (cnt + " items"))
        : (bookCnt > 0 ? (isBn() ? (toBnDigits(bookCnt) + "টি বই") : (bookCnt + " books")) : (isBn() ? "শীঘ্রই" : "Ready"));
      return '<button type="button" class="' + cls + '" data-nl-class="' + c + '" aria-pressed="' + (state.selectedClass === c) + '"><strong>' + label + '</strong><span>' + sub + '</span></button>';
    }).join("");
  }

  function renderBoardBar() {
    const el = document.getElementById("nl-boards-bar");
    if (!el) return;
    el.innerHTML = ALL_BOARDS.map(function (b) {
      const cnt = boardCount(state.selectedClass, b);
      const active = state.selectedBoard === b;
      const bookCnt = b === "WBBSE" ? getWbbseSubjects(state.selectedClass).length : 0;
      const badge = cnt > 0
        ? (isBn() ? toBnDigits(cnt) : String(cnt))
        : (bookCnt > 0 ? (isBn() ? (toBnDigits(bookCnt) + "টি বই") : (bookCnt + " books")) : (isBn() ? "০" : "0"));
      return '<button type="button" class="nl-board-btn' + (active ? ' is-active' : '') + '" data-nl-board="' + b + '" aria-pressed="' + active + '">' + b + ' <small>' + badge + '</small></button>';
    }).join("");
  }

  function renderSubjectsBar() {
    const el = document.getElementById("nl-subjects-bar");
    if (!el) return;
    const subjects = getSubjectsFor(state.selectedClass, state.selectedBoard);
    if (!subjects.length) {
      el.innerHTML = "";
      return;
    }
    el.innerHTML = subjects.map(function (s) {
      const meta = getBookMeta(state.selectedClass, state.selectedBoard, s);
      const ico = (meta && meta.icon) || SUBJECT_ICON[s] || "fa-solid fa-book";
      const active = state.selectedSubject === s;
      const chList = buildChapters(state.selectedClass, state.selectedBoard, s);
      const doneCnt = chList.filter(function (c) { return c.items.length > 0; }).length;
      const badge = doneCnt > 0
        ? (isBn() ? (toBnDigits(doneCnt) + "/" + toBnDigits(chList.length)) : (doneCnt + "/" + chList.length))
        : (isBn() ? (toBnDigits(chList.length) + " অধ্যায়") : (chList.length + " ch"));
      return '<button type="button" class="nl-subj-btn' + (active ? ' is-active' : '') + '" data-nl-subj="' + esc(s) + '" aria-pressed="' + active + '"><i class="' + ico + '"></i><span>' + esc(subjLabel(s)) + '</span><span class="nl-subj-count">' + badge + '</span></button>';
    }).join("");
  }

  function buildAdminUploadUrl(ch, tab) {
    const t = tab || "vault";
    const qs = new URLSearchParams({
      tab: t,
      class: state.selectedClass,
      board: state.selectedBoard,
      subject: state.selectedSubject,
      ch: String(ch.chNum > 0 ? ch.chNum : 1),
      chname: ch.titleBn || ch.titleEn || ""
    });
    return "../teacher-admin/?" + qs.toString();
  }

  function renderBookCard(rawChapters) {
    const mount = document.getElementById("nl-book-card-mount");
    if (!mount) return;
    if (!rawChapters || !rawChapters.length) {
      mount.innerHTML = "";
      return;
    }
    const cd = (window.TTL_WBBSE_SYLLABUS || {})[state.selectedClass];
    const meta = getBookMeta(state.selectedClass, state.selectedBoard, state.selectedSubject);
    const total = rawChapters.length;
    const done = rawChapters.filter(function (c) { return c.items.length > 0; }).length;
    const remaining = Math.max(0, total - done);
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const nextCh = rawChapters.find(function (c) { return c.items.length === 0; }) || null;
    const ico = (meta && meta.icon) || SUBJECT_ICON[state.selectedSubject] || "fa-solid fa-book";
    const kicker = (cd && state.selectedBoard === "WBBSE")
      ? (isBn() ? ("WBBSE/WBBPE · ক্লাস " + toBnDigits(state.selectedClass)) : cd.boardLabel)
      : (state.selectedBoard + " · " + (isBn() ? ("ক্লাস " + toBnDigits(state.selectedClass)) : ("Class " + state.selectedClass)));
    const bookBn = meta ? (isBn() ? meta.bookBn : meta.bookEn) : subjLabel(state.selectedSubject);
    const bookEn = meta ? (isBn() ? meta.bookEn : meta.bookBn) : (isBn() ? "অধ্যায়ভিত্তিক নোটস ও PYQ সূচি" : "Chapter-wise Notes, PPTs & PYQs");

    const progressText = isBn()
      ? (toBnDigits(done) + " / " + toBnDigits(total) + "টি অধ্যায় সম্পন্ন · বাকি " + toBnDigits(remaining))
      : (done + " / " + total + " Chapters Done · " + remaining + " left");

    const nextHtml = nextCh
      ? (
        '<div class="nl-next-chip">' +
          '<span class="nl-next-label"><i class="fa-solid fa-arrow-right"></i> ' + (isBn() ? "পরবর্তী টপিক" : "Next Topic") + '</span>' +
          '<strong>' + (nextCh.chNum > 0 ? (isBn() ? ("অধ্যায় " + toBnDigits(nextCh.chNum) + ": ") : ("Ch " + nextCh.chNum + ": ")) : "") + esc(nextCh.titleBn) + '</strong>' +
          (nextCh.titleEn ? '<span style="color:#a9c7bc;">(' + esc(nextCh.titleEn) + ')</span>' : '') +
        '</div>' +
        (state.isTeacher
          ? '<a class="nl-act nl-act-upload" href="' + esc(buildAdminUploadUrl(nextCh, "vault")) + '"><i class="fa-solid fa-upload"></i> ' + (isBn() ? "পরবর্তীটি আপলোড" : "+ Upload Next") + '</a>'
          : '<a class="nl-act nl-act-upload" href="https://wa.me/918620083601?text=' + encodeURIComponent("Hello Time Tale Learning, please upload Class " + state.selectedClass + " " + state.selectedBoard + " " + state.selectedSubject + " - Ch " + nextCh.chNum + ": " + nextCh.titleBn) + '" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> ' + (isBn() ? "রিকোয়েস্ট" : "Request Next") + '</a>')
      )
      : (
        '<div class="nl-next-chip is-done">' +
          '<span class="nl-next-label"><i class="fa-solid fa-circle-check"></i> ' + (isBn() ? "সম্পূর্ণ" : "Complete") + '</span>' +
          '<strong>' + (isBn() ? "এই বইয়ের সব অধ্যায়ে নোটস আপলোড হয়ে গেছে!" : "All chapters in this textbook have live materials!") + '</strong>' +
        '</div>'
      );

    mount.innerHTML =
      '<div class="nl-book-card">' +
        '<div class="nl-book-head">' +
          '<div class="nl-book-left">' +
            '<span class="nl-book-ico"><i class="' + ico + '"></i></span>' +
            '<div class="nl-book-meta">' +
              '<span class="nl-book-kicker"><i class="fa-solid fa-book-bookmark"></i> ' + esc(kicker) + '</span>' +
              '<h3>' + esc(bookBn) + '</h3>' +
              '<p>' + esc(bookEn) + '</p>' +
            '</div>' +
          '</div>' +
          '<div class="nl-book-pct">' +
            '<strong>' + (isBn() ? toBnDigits(pct) : pct) + '%</strong>' +
            '<span>' + progressText + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="nl-progress-bar" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100">' +
          '<div class="nl-progress-fill" style="width:' + pct + '%;"></div>' +
        '</div>' +
        '<div class="nl-next-row">' + nextHtml + '</div>' +
      '</div>';
  }

  function renderActionButtons(it) {
    if (it.isLocked) {
      return (
        '<button type="button" class="nl-act nl-act-lock" data-open-lead data-lead-mode="Online"><i class="fa-solid fa-lock"></i> ' + (isBn() ? "আনলক" : "Unlock") + '</button>' +
        '<button type="button" class="nl-act nl-act-ghost" data-open-login>' + (isBn() ? "লগইন" : "Login") + '</button>'
      );
    }
    if (it.kind === "ppt" && (it.has_html || it.html_content)) {
      return '<button type="button" class="nl-act nl-act-ppt" data-open-slide="' + esc(it.id) + '"><i class="fa-solid fa-chalkboard"></i> ' + (isBn() ? "নোট / PPT" : "Note / PPT") + '</button>';
    }
    if (it.kind === "notebook" && (it.has_html || it.html_content)) {
      return '<button type="button" class="nl-act nl-act-ppt" data-open-slide="' + esc(it.id) + '"><i class="fa-solid fa-book-open-reader"></i> ' + (isBn() ? "সমাধান খাতা" : "Notebook HTML") + '</button>';
    }
    if (it.kind === "pdf" && it.file_url) {
      return '<button type="button" class="nl-act nl-act-pdf" data-open-pdf="' + esc(it.id) + '"><i class="fa-solid fa-shield-halved"></i> ' + (isBn() ? "নোটস স্লাইড" : "Read Slides") + '</button>';
    }
    if (it.kind === "video" && it.file_url) {
      return '<a class="nl-act nl-act-vid" href="' + esc(it.file_url) + '" target="_blank" rel="noopener"><i class="fa-solid fa-circle-play"></i> ' + (isBn() ? "ভিডিও" : "Video") + '</a>';
    }
    return "";
  }

  function renderChapters() {
    const summaryEl = document.getElementById("nl-summary-mount");
    const mountEl = document.getElementById("nl-chapters-mount");
    if (!mountEl || !summaryEl) return;

    const subjects = getSubjectsFor(state.selectedClass, state.selectedBoard);
    if (!subjects.length) {
      renderBookCard([]);
      const waText = encodeURIComponent("Hello Time Tale Learning, please share notes & PYQs for Class " + state.selectedClass + " (" + state.selectedBoard + ").");
      summaryEl.innerHTML = '<span><strong>Class ' + state.selectedClass + ' · ' + state.selectedBoard + '</strong> — ' + (isBn() ? "নোটস শীঘ্রই আপলোড হচ্ছে" : "Library organizing in progress") + '</span>';
      mountEl.innerHTML =
        '<div class="nl-empty-card">' +
          '<div class="nl-empty-ico"><i class="fa-solid fa-layer-group"></i></div>' +
          '<h3>' + (isBn() ? ("ক্লাস " + toBnDigits(state.selectedClass) + " (" + state.selectedBoard + ") — নোটস শীঘ্রই আসছে") : ("Class " + state.selectedClass + " (" + state.selectedBoard + ") — Notes Coming Soon")) + '</h3>' +
          '<p>' + (isBn() ? "এই শ্রেণি ও বোর্ডের অধ্যায়ভিত্তিক নোটস, PPT এবং PYQ সাজানো হচ্ছে। আপনার প্রয়োজন হলে WhatsApp-এ অগ্রাধিকার অনুরোধ করুন অথবা Class 1–10 WBBSE-এর সম্পূর্ণ বইয়ের সূচি দেখুন।" : "Chapter-wise notes, interactive PPTs, and PYQs for this class and board are being organized. Request priority notes on WhatsApp or switch to WBBSE for the complete Class 1–10 textbook & chapter tracker.") + '</p>' +
          '<div class="nl-empty-actions">' +
            '<a class="ttl-btn-mint" href="https://wa.me/918620083601?text=' + waText + '" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> ' + (isBn() ? "নোটস রিকোয়েস্ট করুন" : "Request Notes") + '</a>' +
            '<button type="button" class="ttl-btn-outline" data-nl-jump-c10><i class="fa-solid fa-book-open"></i> ' + (isBn() ? "Class 10 WBBSE দেখুন" : "Browse Class 10 WBBSE") + '</button>' +
            (state.isTeacher ? '<a class="ttl-btn-outline" href="../teacher-admin/?tab=tracker"><i class="fa-solid fa-list-check"></i> Open Syllabus Tracker</a>' : '') +
          '</div>' +
        '</div>';
      return;
    }

    const rawChapters = buildChapters(state.selectedClass, state.selectedBoard, state.selectedSubject);
    renderBookCard(rawChapters);
    const q = state.search.trim().toLowerCase();

    const filteredChapters = rawChapters.map(function (ch) {
      let items = ch.items.filter(function (it) {
        if (state.accessFilter === "free" && it.isLocked) return false;
        if (state.accessFilter === "locked" && !it.isLocked) return false;
        return true;
      });
      if (q) {
        const chHay = (ch.titleBn + " " + ch.titleEn + " ch " + ch.chNum).toLowerCase();
        const chMatches = chHay.indexOf(q) !== -1;
        if (!chMatches) {
          items = items.filter(function (it) {
            return (it.title + " " + it.chapter + " " + it.description + " " + it.exercise).toLowerCase().indexOf(q) !== -1;
          });
        }
        if (!chMatches && !items.length) return null;
      }
      if (state.uploadedOnly && !items.length) return null;
      return {
        key: ch.key,
        chNum: ch.chNum,
        titleBn: ch.titleBn,
        titleEn: ch.titleEn,
        items: items
      };
    }).filter(Boolean);

    const totalItems = filteredChapters.reduce(function (acc, c) { return acc + c.items.length; }, 0);
    const uploadedChCount = filteredChapters.filter(function (c) { return c.items.length > 0; }).length;

    const clsTxt = isBn() ? ("ক্লাস " + toBnDigits(state.selectedClass)) : ("Class " + state.selectedClass);
    summaryEl.innerHTML =
      '<span><strong>' + clsTxt + ' · ' + state.selectedBoard + ' · ' + esc(subjLabel(state.selectedSubject)) + '</strong> — ' +
      (isBn()
        ? (toBnDigits(filteredChapters.length) + "টি অধ্যায় (" + toBnDigits(uploadedChCount) + "টিতে নোটস আছে · মোট " + toBnDigits(totalItems) + "টি রিসোর্স)")
        : (filteredChapters.length + " Chapters (" + uploadedChCount + " with live notes · " + totalItems + " resources)")) +
      '</span>' +
      '<div class="nl-summary-actions">' +
        '<button type="button" class="nl-link-btn" id="nl-expand-all">' + (isBn() ? "সব খুলুন" : "Expand All") + '</button>' +
        '<button type="button" class="nl-link-btn" id="nl-collapse-all">' + (isBn() ? "সব বন্ধ করুন" : "Collapse All") + '</button>' +
      '</div>';

    if (!filteredChapters.length) {
      mountEl.innerHTML = '<div class="nl-empty-card"><div class="nl-empty-ico"><i class="fa-solid fa-magnifying-glass"></i></div><h3>' +
        (isBn() ? "কোনো মিল পাওয়া যায়নি" : "No matching chapters found") + '</h3><p>' +
        (isBn() ? "সার্চ বা ফিল্টার পরিবর্তন করে আবার চেষ্টা করুন।" : "Try clearing your search or turning off the Uploaded Only filter.") + '</p></div>';
      return;
    }

    mountEl.innerHTML = filteredChapters.map(function (ch) {
      const hasItems = ch.items.length > 0;
      const isOpen = hasItems && (Boolean(q) || state.openChapters.has(ch.key) || (ch.chNum === 1 && state.openChapters.has("1")));

      const pptCnt = ch.items.filter(function (x) { return x.kind === "ppt"; }).length;
      const nbCnt = ch.items.filter(function (x) { return x.kind === "notebook"; }).length;
      const pdfCnt = ch.items.filter(function (x) { return x.kind === "pdf"; }).length;
      const vidCnt = ch.items.filter(function (x) { return x.kind === "video"; }).length;
      const anyLocked = ch.items.some(function (x) { return x.isLocked; });
      const allFree = hasItems && !anyLocked;

      const pills = [];
      if (pptCnt) pills.push('<span class="nl-pill nl-pill-ppt"><i class="fa-solid fa-chalkboard"></i> ' + (isBn() ? (toBnDigits(pptCnt) + " PPT") : (pptCnt + " PPT")) + '</span>');
      if (nbCnt) pills.push('<span class="nl-pill nl-pill-ppt"><i class="fa-solid fa-book-open-reader"></i> ' + (isBn() ? (toBnDigits(nbCnt) + " খাতা HTML") : (nbCnt + " HTML")) + '</span>');
      if (pdfCnt) pills.push('<span class="nl-pill nl-pill-pdf"><i class="fa-regular fa-file-pdf"></i> ' + (isBn() ? (toBnDigits(pdfCnt) + " PDF") : (pdfCnt + " PDF")) + '</span>');
      if (vidCnt) pills.push('<span class="nl-pill nl-pill-vid"><i class="fa-solid fa-circle-play"></i> ' + (isBn() ? (toBnDigits(vidCnt) + " ভিডিও") : (vidCnt + " Video")) + '</span>');
      if (!hasItems) {
        pills.push('<span class="nl-pill nl-pill-soon">' + (isBn() ? "শীঘ্রই আসছে" : "Coming Soon") + '</span>');
      } else if (anyLocked) {
        pills.push('<span class="nl-pill nl-pill-lock"><i class="fa-solid fa-lock"></i> ' + (isBn() ? "লকড" : "Paid / Offline") + '</span>');
      } else if (allFree && ch.chNum <= 1) {
        pills.push('<span class="nl-pill nl-pill-free"><i class="fa-solid fa-unlock"></i> ' + (isBn() ? "ফ্রি" : "Free") + '</span>');
      }

      const numBadge = ch.chNum > 0
        ? (isBn() ? ("অধ্যায় " + toBnDigits(ch.chNum)) : ("Ch " + ch.chNum))
        : (isBn() ? "টপিক" : "Topic");

      const partsHtml = hasItems && isOpen ? (
        '<div class="nl-ch-body">' +
          groupParts(ch.items, ch.chNum).map(function (part) {
            const buttons = part.resources.map(renderActionButtons).join("");
            const metaTags = [];
            if (part.resources.some(function (r) { return r.isLocked; })) {
              metaTags.push('<span class="nl-pill nl-pill-lock"><i class="fa-solid fa-lock"></i> ' + (isBn() ? "Ch 2+ লকড" : "Locked") + '</span>');
            } else if (part.resources.some(function (r) { return r.isFree; })) {
              metaTags.push('<span class="nl-pill nl-pill-free">' + (isBn() ? "ফ্রি" : "Free") + '</span>');
            }
            return (
              '<div class="nl-part-row">' +
                '<div class="nl-part-main">' +
                  '<div class="nl-part-tag-line">' +
                    '<span class="nl-part-code">' + esc(part.code) + '</span>' +
                    metaTags.join("") +
                  '</div>' +
                  '<h4>' + esc(part.label) + '</h4>' +
                  (part.description ? '<p>' + esc(part.description) + '</p>' : '') +
                '</div>' +
                '<div class="nl-part-actions">' + buttons + '</div>' +
              '</div>'
            );
          }).join("") +
        '</div>'
      ) : "";

      const waReq = !hasItems
        ? "https://wa.me/918620083601?text=" + encodeURIComponent("Hello Time Tale Learning, please upload notes for Class " + state.selectedClass + " " + state.selectedBoard + " " + state.selectedSubject + " - Ch " + ch.chNum + ": " + ch.titleBn)
        : "";

      const emptyAction = state.isTeacher
        ? '<a class="nl-act nl-act-upload-light" href="' + esc(buildAdminUploadUrl(ch, "vault")) + '"><i class="fa-solid fa-upload"></i> ' + (isBn() ? "আপলোড" : "+ Upload") + '</a>'
        : '<a class="nl-act nl-act-ghost" style="padding:5px 11px;font-size:11.5px;" href="' + waReq + '" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> ' + (isBn() ? "রিকোয়েস্ট" : "Request") + '</a>';

      const headInner =
        '<div class="nl-ch-left">' +
          '<span class="nl-ch-num">' + esc(numBadge) + '</span>' +
          '<div class="nl-ch-titles">' +
            '<h3>' + esc(ch.titleBn) + '</h3>' +
            (ch.titleEn ? '<span>' + esc(ch.titleEn) + '</span>' : '') +
          '</div>' +
        '</div>' +
        '<div class="nl-ch-right">' +
          pills.join("") +
          (hasItems
            ? '<span class="nl-chevron" aria-hidden="true"><i class="fa-solid fa-chevron-down"></i></span>'
            : emptyAction) +
        '</div>';

      return (
        '<article class="nl-chapter' + (isOpen ? ' is-open' : '') + (!hasItems ? ' is-empty' : '') + '">' +
          (hasItems
            ? '<button type="button" class="nl-ch-head" data-nl-ch="' + esc(ch.key) + '" aria-expanded="' + isOpen + '">' + headInner + '</button>'
            : '<div class="nl-ch-head is-static">' + headInner + '</div>') +
          partsHtml +
        '</article>'
      );
    }).join("");

    const expBtn = document.getElementById("nl-expand-all");
    const colBtn = document.getElementById("nl-collapse-all");
    if (expBtn) {
      expBtn.addEventListener("click", function () {
        filteredChapters.forEach(function (c) { if (c.items.length) state.openChapters.add(c.key); });
        renderChapters();
      });
    }
    if (colBtn) {
      colBtn.addEventListener("click", function () {
        state.openChapters.clear();
        renderChapters();
      });
    }
  }

  function renderAll() {
    renderClassBar();
    renderBoardBar();
    renderSubjectsBar();
    renderChapters();
  }

  document.addEventListener("DOMContentLoaded", function () {
    const searchEl = document.getElementById("nl-search");
    const accessEl = document.getElementById("nl-access");
    const uploadedBtn = document.getElementById("nl-uploaded-only");

    if (searchEl) {
      searchEl.addEventListener("input", function () {
        state.search = searchEl.value || "";
        renderChapters();
      });
    }
    if (accessEl) {
      accessEl.addEventListener("change", function () {
        state.accessFilter = accessEl.value || "";
        renderChapters();
      });
    }
    if (uploadedBtn) {
      uploadedBtn.addEventListener("click", function () {
        state.uploadedOnly = !state.uploadedOnly;
        uploadedBtn.classList.toggle("is-active", state.uploadedOnly);
        uploadedBtn.setAttribute("aria-pressed", String(state.uploadedOnly));
        renderChapters();
      });
    }

    document.addEventListener("click", function (ev) {
      const clsBtn = ev.target.closest("[data-nl-class]");
      if (clsBtn) {
        state.selectedClass = clsBtn.getAttribute("data-nl-class");
        state.openChapters = new Set(["ch-1", "1"]);
        ensureValidSelection();
        renderAll();
        return;
      }
      const brdBtn = ev.target.closest("[data-nl-board]");
      if (brdBtn) {
        state.selectedBoard = brdBtn.getAttribute("data-nl-board");
        state.openChapters = new Set(["ch-1", "1"]);
        ensureValidSelection();
        renderAll();
        return;
      }
      const subjBtn = ev.target.closest("[data-nl-subj]");
      if (subjBtn) {
        state.selectedSubject = subjBtn.getAttribute("data-nl-subj");
        state.openChapters = new Set(["ch-1", "1"]);
        renderSubjectsBar();
        renderChapters();
        return;
      }
      const chBtn = ev.target.closest("[data-nl-ch]");
      if (chBtn) {
        const key = chBtn.getAttribute("data-nl-ch");
        if (state.openChapters.has(key) || (key === "ch-1" && state.openChapters.has("1"))) {
          state.openChapters.delete(key);
          state.openChapters.delete("1");
        } else {
          state.openChapters.add(key);
        }
        renderChapters();
        return;
      }
      if (ev.target.closest("[data-nl-jump-c10]")) {
        state.selectedClass = "10";
        state.selectedBoard = "WBBSE";
        state.selectedSubject = "Mathematics";
        state.openChapters = new Set(["ch-1"]);
        renderAll();
      }
    });

    window.addEventListener("ttl:langchange", renderAll);
    window.addEventListener("ttl:authchange", loadAllResources);

    // Expose hook so notes/index.html viewer & login modal can look up items
    window.TTL_NOTES_LIB = {
      reload: loadAllResources,
      isTeacher: function () { return Boolean(state.isTeacher); },
      findById: function (id) {
        return state.items.find(function (x) { return x.id === id; }) || null;
      }
    };

    renderAll();
    loadAllResources();
  });
})();
