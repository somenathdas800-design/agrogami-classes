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
    return String(s == null ? "" : s).replace(/[\u09e6-\u09ef]/g, function (d) { return String(d.charCodeAt(0) - 0x09e6); });
  }
  function bnToEnDigits(s) {
    return UTIL.bnToEnDigits ? UTIL.bnToEnDigits(s) : String(s == null ? "" : s).replace(/[\u09e6-\u09ef]/g, function (d) { return String(d.charCodeAt(0) - 0x09e6); });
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

  function toDisplayDigits(s) {
    return isBn() ? toBnDigits(s) : bnToEnDigits(s);
  }

  function cleanDescText(raw, isNotebook) {
    let d = String(raw || "").trim();
    if (!d) return "";
    d = d
      .replace(/\b100%\s*Pure\s*HTML\s*[·•\-|]?\s*/gi, "")
      .replace(/\bPure\s*HTML\s*math\s*notebook\b/gi, isBn() ? "ধাপে ধাপে সমাধান গাইড" : "Step-by-step solved guide")
      .replace(/\bPure\s*HTML\b/gi, "")
      .replace(/\s*[·•\-|]?\s*Phone\s*\/?\s*Tablet\s*\/?\s*TV\s*Ready\b/gi, "")
      .replace(/\s*[·•\-|]?\s*Multi[- ]?Device\s*Ready\b/gi, "")
      .replace(/\s*[·•\-|]?\s*Bengali\s*(?:tips|explanations)\b/gi, "")
      .replace(/\bKBC\s*Quiz\b/gi, isBn() ? "ইন্টারেক্টিভ কুইজ" : "Interactive Quiz")
      .replace(/\bKBC\s*Finale\b/gi, isBn() ? "ফাইনাল কুইজ" : "Finale Quiz")
      .replace(/\bAct\s*(\d)/g, "Activity $1")
      .replace(/^(?:Class\s*\d+\s*[^·•]+|Lesson\s*\d+)\s*[·•]\s*/i, "")
      .replace(/\s*[·•]\s*[·•]\s*/g, " · ")
      .replace(/^[·•\-|:\s]+|[·•\-|:\s]+$/g, "")
      .trim();
    if (isNotebook && !d) {
      return isBn() ? "ধাপে ধাপে সমাধান ও সহজ বাংলা ব্যাখ্যা" : "Step-by-step solved answers with Bengali notes";
    }
    return d;
  }

  function extractResourceMeta(item, chNum) {
    const rawTitle = String(item.title || "").trim();
    const rawDesc = String(item.description || "").trim();
    const titleEn = bnToEnDigits(rawTitle);
    const chEn = bnToEnDigits(String(item.chapter || ""));
    const exEn = bnToEnDigits(String(item.exercise || ""));
    const isNotebook = item.kind === "notebook";
    const isPdf = item.kind === "pdf";
    const isVid = item.kind === "video";
    const chips = [];

    // Extract slide count from description if present
    const slMatch = bnToEnDigits(rawDesc).match(/(\d+)\s*(?:animated\s*)?slides?/i);
    if (slMatch) {
      chips.push({ icon: "fa-regular fa-images", text: isBn() ? (toBnDigits(slMatch[1]) + "টি স্লাইড") : (slMatch[1] + " Slides") });
    }

    // Extract page range or Activities range from title parentheses
    let pageTag = "";
    const parenMatch = rawTitle.match(/\(([^)]{2,40})\)\s*[:：\-]?/);
    if (parenMatch) {
      const inner = parenMatch[1];
      const pgM = inner.match(/(?:পৃ\.|পৃষ্ঠা|pp?\.?)\s*([0-9\u09e6-\u09ef]+\s*[–—\-]\s*[0-9\u09e6-\u09ef]+)/i);
      const actM = inner.match(/Activities?\s*([0-9\u09e6-\u09ef]+\s*[–—\-]\s*[0-9\u09e6-\u09ef]+)/i);
      if (pgM) {
        pageTag = (isBn() ? "পৃ. " : "pp. ") + toDisplayDigits(pgM[1].replace(/\s*-\s*/, "–"));
      } else if (actM) {
        pageTag = (isBn() ? "অ্যাক্টিভিটি " : "Activities ") + toDisplayDigits(actM[1].replace(/\s*-\s*/, "–"));
      }
    }
    if (pageTag) {
      chips.push({ icon: "fa-regular fa-bookmark", text: pageTag });
    }

    if (/Bengali\s*tips/i.test(rawDesc)) {
      chips.push({ icon: "fa-solid fa-language", text: isBn() ? "বাংলা ব্যাখ্যাসহ" : "With Bengali Notes" });
    }

    // Check PYQ
    if ((isPdf || isNotebook) && /pyq|previous|বিগত/i.test(titleEn + " " + chEn)) {
      return {
        code: "PYQ",
        order: 99,
        label: isBn() ? "বিগত বছরের প্রশ্ন ও সমাধান (2015–2026)" : "Previous Year Questions & Solutions (2015–2026)",
        desc: cleanDescText(rawDesc, isNotebook) || (isBn() ? "মাধ্যমিক পরীক্ষার গুরুত্বপূর্ণ প্রশ্নাবলি ও পূর্ণাঙ্গ সমাধান।" : "Board exam questions from 2015–2026 with detailed solutions."),
        chips: chips
      };
    }

    // Match Exercise e.g. কষে দেখি 1.2 / Ex 6.1 / একক 1.2
    const exMatch = (titleEn + " " + chEn + " " + exEn).match(/(?:কষে\s*দেখি|ex(?:ercise)?\.?|একক)\s*(\d+(?:\.\d+)?[a-z]?)/i);
    if (exMatch) {
      const codeNum = exMatch[1];
      const numVal = parseFloat(codeNum) || 0;
      const cleanTitle = rawTitle
        .replace(/\(WBBSE[^)]*\)/gi, "")
        .replace(/^কষে দেখি\s*[0-9\u09e6-\u09ef.]+\s*[:：\-]?\s*/i, "")
        .replace(/^পর্ব\s*[0-9\u09e6-\u09ef]+\s*(?:\([^)]*\))?\s*[:：\-]?\s*/i, "")
        .replace(/^\([^)]{2,40}\)\s*[:：\-]?\s*/, "")
        .trim();
      return {
        code: (isBn() ? "অনু. " : "Ex ") + toDisplayDigits(codeNum),
        order: numVal || 10,
        label: cleanTitle || rawTitle,
        desc: cleanDescText(rawDesc, isNotebook),
        chips: chips
      };
    }

    // Match পর্ব 1 / Part 1
    const partMatch = titleEn.match(/(?:পর্ব|part)\s*(\d+)/i);
    if (partMatch) {
      const pNum = Number(partMatch[1]);
      const pPad = pNum < 10 ? "0" + pNum : String(pNum);
      const cleanTitle = rawTitle
        .replace(/^(?:পর্ব|Part)\s*[0-9\u09e6-\u09ef]+\s*(?:\([^)]*\))?\s*[:：\-]?\s*/i, "")
        .replace(/^\([^)]{2,40}\)\s*[:：\-]?\s*/, "")
        .trim();
      return {
        code: isBn() ? ("পর্ব " + toBnDigits(pPad)) : ("DECK " + pPad),
        order: pNum,
        label: cleanTitle || rawTitle,
        desc: cleanDescText(rawDesc, isNotebook),
        chips: chips
      };
    }

    // Video lesson fallback
    if (isVid) {
      return {
        code: item.exercise ? String(item.exercise).slice(0, 10) : (isBn() ? "লেকচার" : "VIDEO"),
        order: 95,
        label: rawTitle || (isBn() ? "কনসেপ্ট ভিডিও লেকচার" : "Concept Video Lecture"),
        desc: cleanDescText(rawDesc, false),
        chips: chips
      };
    }

    // Clean Study Guide / General Note title
    const cleanGuideTitle = rawTitle
      .replace(/Complete\s*Solved\s*Workbook/i, isBn() ? "পূর্ণাঙ্গ সমাধান গাইড" : "Complete Solved Study Guide")
      .replace(/\s*\(Activities?\s*([^,)]+),\s*([^)]+)\)/i, function (_m, act, rest) {
        const chipTxt = (isBn() ? "অ্যাক্টিভিটি " : "Activities ") + toDisplayDigits(act);
        if (!chips.some(function (c) { return c.text === chipTxt; })) {
          chips.unshift({ icon: "fa-solid fa-list-check", text: chipTxt });
        }
        return " — " + rest.trim();
      })
      .trim();

    return {
      code: isNotebook ? (isBn() ? "সম্পূর্ণ গাইড" : "FULL GUIDE") : (chNum > 0 ? ((isBn() ? "অধ্যায় " : "Ch ") + toDisplayDigits(chNum)) : "NOTE"),
      order: isNotebook ? 1 : 50,
      label: cleanGuideTitle || rawTitle || item.chapter || "Study Resource",
      desc: cleanDescText(rawDesc, isNotebook),
      chips: chips
    };
  }

  function cleanChapterTitle(rawCh) {
    return String(rawCh || "General Topic")
      .replace(/^Ch\s*\d+\s*(\([^)]*\))?\s*[:：\-]?\s*/i, "")
      .trim() || String(rawCh || "General Topic");
  }

  const PREF_KEY = "ttl_notes_pref_v1";

  function loadInitialPref() {
    const qs = new URLSearchParams(window.location.search);
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(PREF_KEY) || "{}") || {}; } catch {}
    const cls = qs.get("class") || saved.class || "10";
    const brd = (qs.get("board") || saved.board || "WBBSE").toUpperCase();
    const subj = qs.get("subject") || saved.subject || "Mathematics";
    const ch = qs.get("ch") || saved.ch || "1";
    return {
      selectedClass: ALL_CLASSES.indexOf(String(cls)) !== -1 ? String(cls) : "10",
      selectedBoard: ALL_BOARDS.indexOf(brd) !== -1 ? brd : "WBBSE",
      selectedSubject: subj,
      openChapters: new Set([String(ch).startsWith("ch-") ? String(ch) : ("ch-" + ch), String(ch).replace(/^ch-/, "")])
    };
  }

  const initPref = loadInitialPref();
  const state = {
    selectedClass: initPref.selectedClass,
    selectedBoard: initPref.selectedBoard,
    selectedSubject: initPref.selectedSubject,
    uploadedOnly: false,
    accessFilter: "",
    search: "",
    openChapters: initPref.openChapters,
    items: [],
    isTeacher: false,
    feedbackStats: {},
    activeHtml: ""
  };

  function persistSelection(chOverride) {
    try {
      const firstOpen = chOverride || Array.from(state.openChapters)[0] || "ch-1";
      const chClean = String(firstOpen).replace(/^ch-/, "");
      localStorage.setItem(PREF_KEY, JSON.stringify({
        class: state.selectedClass,
        board: state.selectedBoard,
        subject: state.selectedSubject,
        ch: chClean
      }));
      const p = new URLSearchParams(window.location.search);
      p.set("class", state.selectedClass);
      p.set("board", state.selectedBoard);
      p.set("subject", state.selectedSubject);
      if (chClean) p.set("ch", chClean);
      window.history.replaceState(null, "", window.location.pathname + "?" + p.toString());
    } catch {}
  }

  function readerHref(it) {
    const p = new URLSearchParams({ id: it.raw_id || String(it.id || "").replace(/^cc-/, "") });
    p.set("class", state.selectedClass);
    p.set("board", state.selectedBoard);
    p.set("subject", state.selectedSubject);
    if (it.chapter_num) p.set("ch", String(Math.floor(Number(it.chapter_num))));
    return "./view/?" + p.toString();
  }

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

  function categorizeResources(items, chNum) {
    const guides = [];
    const slides = [];
    const pdfs = [];
    const videos = [];

    items.forEach(function (it) {
      const meta = extractResourceMeta(it, chNum);
      const entry = { item: it, meta: meta };
      if (it.kind === "notebook") guides.push(entry);
      else if (it.kind === "ppt") slides.push(entry);
      else if (it.kind === "pdf") pdfs.push(entry);
      else if (it.kind === "video") videos.push(entry);
      else guides.push(entry);
    });

    const sorter = function (a, b) {
      if (a.meta.order !== b.meta.order) return a.meta.order - b.meta.order;
      return String(a.meta.label).localeCompare(String(b.meta.label));
    };
    guides.sort(sorter);
    slides.sort(sorter);
    pdfs.sort(sorter);
    videos.sort(sorter);
    return { guides: guides, slides: slides, pdfs: pdfs, videos: videos };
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
      state.feedbackStats = (window.TTL_FEEDBACK && window.TTL_FEEDBACK.fetchAllStatsMap)
        ? await window.TTL_FEEDBACK.fetchAllStatsMap()
        : {};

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
        ? (isBn() ? (toBnDigits(cnt) + " রিসোর্স") : (cnt + " ready"))
        : (bookCnt > 0 ? (isBn() ? (toBnDigits(bookCnt) + "টি বই") : (bookCnt + " books")) : (isBn() ? "শীঘ্রই" : "Soon"));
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
        : (bookCnt > 0 ? (isBn() ? (toBnDigits(bookCnt) + "টি বই") : (bookCnt + " books")) : (isBn() ? "0" : "0"));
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
    const meta = getBookMeta(state.selectedClass, state.selectedBoard, state.selectedSubject);
    const total = rawChapters.length;
    const done = rawChapters.filter(function (c) { return c.items.length > 0; }).length;
    const nextCh = rawChapters.find(function (c) { return c.items.length === 0; }) || null;
    const bookName = meta ? (isBn() ? meta.bookBn : meta.bookEn) : subjLabel(state.selectedSubject);
    const statTxt = isBn()
      ? (toBnDigits(done) + " / " + toBnDigits(total) + "টি অধ্যায় প্রস্তুত")
      : (done + " of " + total + " chapters ready");

    const teacherAction = (state.isTeacher && nextCh)
      ? '<a class="nl-slim-upload" href="' + esc(buildAdminUploadUrl(nextCh, "vault")) + '"><i class="fa-solid fa-upload"></i> ' + (isBn() ? ("অধ্যায় " + toBnDigits(nextCh.chNum) + " আপলোড") : ("Upload Ch " + nextCh.chNum)) + '</a>'
      : "";

    mount.innerHTML =
      '<div class="nl-book-slim">' +
        '<div class="nl-book-slim-l">' +
          '<i class="fa-solid fa-book-open"></i>' +
          '<strong>' + esc(bookName) + '</strong>' +
          '<span class="nl-book-slim-stat">' + esc(statTxt) + '</span>' +
        '</div>' +
        teacherAction +
      '</div>';
  }

  function renderSimpleAction(it) {
    if (it.isLocked) {
      return '<a class="nl-row-btn is-lock" href="' + esc(readerHref(it)) + '"><i class="fa-solid fa-lock"></i> ' + (isBn() ? "আনলক" : "Unlock") + '</a>';
    }
    if (it.kind === "ppt" && (it.has_html || it.html_content)) {
      return '<a class="nl-row-btn is-slide" href="' + esc(readerHref(it)) + '">' + (isBn() ? "স্লাইড" : "Slides") + ' <i class="fa-solid fa-arrow-right"></i></a>';
    }
    if (it.kind === "notebook" && (it.has_html || it.html_content)) {
      return '<a class="nl-row-btn is-guide" href="' + esc(readerHref(it)) + '">' + (isBn() ? "পড়ুন" : "Read") + ' <i class="fa-solid fa-arrow-right"></i></a>';
    }
    if (it.kind === "pdf" && it.file_url) {
      return '<button type="button" class="nl-row-btn is-pdf" data-open-pdf="' + esc(it.id) + '">' + (isBn() ? "পড়ুন" : "Read") + ' <i class="fa-solid fa-arrow-right"></i></button>';
    }
    if (it.kind === "video" && it.file_url) {
      return '<a class="nl-row-btn is-vid" href="' + esc(it.file_url) + '" target="_blank" rel="noopener">' + (isBn() ? "দেখুন" : "Watch") + ' <i class="fa-solid fa-arrow-right"></i></a>';
    }
    return "";
  }

  function renderSimpleItemRow(entry, variant) {
    const it = entry.item;
    const meta = entry.meta;
    const icoMap = {
      guide: "fa-solid fa-book-open-reader",
      slide: "fa-solid fa-circle-play",
      pdf: "fa-solid fa-file-lines",
      vid: "fa-solid fa-video"
    };
    const subParts = [];
    if (meta.code && variant === "slide") subParts.push(meta.code);
    (meta.chips || []).slice(0, 2).forEach(function (c) { subParts.push(c.text); });
    const subLine = subParts.join(" · ");
    const href = (it.kind === "pdf" || it.kind === "video") ? null : readerHref(it);
    const titleHtml = href
      ? '<a class="nl-srow-title" href="' + esc(href) + '">' + esc(meta.label) + '</a>'
      : '<span class="nl-srow-title">' + esc(meta.label) + '</span>';

    const fbStat = (it.raw_id && state.feedbackStats) ? state.feedbackStats[String(it.raw_id)] : null;
    const fbMini = fbStat && (Number(fbStat.likes_count) > 0 || Number(fbStat.rating_count) > 0)
      ? '<span class="nl-fb-mini">' +
          (Number(fbStat.rating_count) > 0 ? '<span><i class="fa-solid fa-star"></i> ' + Number(fbStat.avg_rating).toFixed(1) + '</span>' : '') +
          (Number(fbStat.likes_count) > 0 ? '<span><i class="fa-solid fa-heart"></i> ' + fbStat.likes_count + '</span>' : '') +
        '</span>'
      : '';
    const admControls = (state.isTeacher && it.raw_id)
      ? '<div class="nl-row-admin">' +
          '<button type="button" class="nl-adm-ico" data-adm-edit="' + esc(it.raw_id) + '" title="' + (isBn() ? "এডিট" : "Edit") + '" aria-label="Edit"><i class="fa-solid fa-pen"></i></button>' +
          '<button type="button" class="nl-adm-ico is-del" data-adm-del="' + esc(it.raw_id) + '" data-adm-del-title="' + esc(it.title || "") + '" title="' + (isBn() ? "মুছুন" : "Delete") + '" aria-label="Delete"><i class="fa-solid fa-trash-can"></i></button>' +
        '</div>'
      : '';

    return (
      '<div class="nl-srow nl-srow-' + variant + (it.isLocked ? ' is-locked' : '') + '">' +
        '<span class="nl-srow-ico"><i class="' + (icoMap[variant] || "fa-solid fa-book") + '"></i></span>' +
        '<div class="nl-srow-main">' +
          titleHtml +
          ((subLine || fbMini) ? '<small>' + esc(subLine) + fbMini + '</small>' : '') +
        '</div>' +
        admControls +
        renderSimpleAction(it) +
      '</div>'
    );
  }

  function renderSimpleGroup(label, entries, variant) {
    if (!entries.length) return "";
    return (
      '<div class="nl-sgroup">' +
        '<div class="nl-sgroup-h">' + esc(label) + '</div>' +
        entries.map(function (e) { return renderSimpleItemRow(e, variant); }).join("") +
      '</div>'
    );
  }

  function renderChapters() {
    const summaryEl = document.getElementById("nl-summary-mount");
    const mountEl = document.getElementById("nl-chapters-mount");
    if (!mountEl || !summaryEl) return;

    const subjects = getSubjectsFor(state.selectedClass, state.selectedBoard);
    if (!subjects.length) {
      renderBookCard([]);
      const waText = encodeURIComponent("Hello Time Tale Learning, please share notes & PYQs for Class " + state.selectedClass + " (" + state.selectedBoard + ").");
      summaryEl.innerHTML = '<span><strong>' + (isBn() ? ("ক্লাস " + toBnDigits(state.selectedClass)) : ("Class " + state.selectedClass)) + ' · ' + state.selectedBoard + '</strong> — ' + (isBn() ? "নোটস শীঘ্রই আসছে" : "Coming Soon") + '</span>';
      mountEl.innerHTML =
        '<div class="nl-empty-card">' +
          '<div class="nl-empty-ico"><i class="fa-solid fa-layer-group"></i></div>' +
          '<h3>' + (isBn() ? ("ক্লাস " + toBnDigits(state.selectedClass) + " (" + state.selectedBoard + ") — নোটস শীঘ্রই আসছে") : ("Class " + state.selectedClass + " (" + state.selectedBoard + ") — Notes Coming Soon")) + '</h3>' +
          '<p>' + (isBn() ? "আপাতত Class 1–10 WBBSE-এর প্রস্তুত অধ্যায়গুলি দেখুন অথবা WhatsApp-এ নোটস চান।" : "Browse ready WBBSE chapters or request priority notes on WhatsApp.") + '</p>' +
          '<div class="nl-empty-actions">' +
            '<a class="ttl-btn-mint" href="https://wa.me/918620083601?text=' + waText + '" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> ' + (isBn() ? "নোটস চান" : "Request Notes") + '</a>' +
            '<button type="button" class="ttl-btn-outline" data-nl-jump-c10><i class="fa-solid fa-book-open"></i> ' + (isBn() ? "Class 10 WBBSE" : "Class 10 WBBSE") + '</button>' +
          '</div>' +
        '</div>';
      return;
    }

    const rawChapters = buildChapters(state.selectedClass, state.selectedBoard, state.selectedSubject);
    renderBookCard(rawChapters);
    const q = state.search.trim().toLowerCase();

    const filteredChapters = rawChapters.map(function (ch) {
      let items = ch.items.slice();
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
      return {
        key: ch.key,
        chNum: ch.chNum,
        titleBn: ch.titleBn,
        titleEn: ch.titleEn,
        items: items
      };
    }).filter(Boolean);

    const readyChapters = filteredChapters.filter(function (c) { return c.items.length > 0; });
    const emptyChapters = filteredChapters.filter(function (c) { return c.items.length === 0; });

    summaryEl.innerHTML =
      '<div class="nl-summary-left">' +
        '<span class="nl-summary-main">' +
          (readyChapters.length
            ? (isBn()
              ? ('<strong>' + toBnDigits(readyChapters.length) + 'টি অধ্যায় প্রস্তুত</strong> — নিচে যেকোনো অধ্যায়ে ট্যাপ করে পড়া শুরু করুন')
              : ('<strong>' + readyChapters.length + ' ready chapters</strong> — tap any chapter to open full screen'))
            : (isBn() ? 'এই বিষয়ে এখনও কোনো নোটস আপলোড হয়নি' : 'No chapters uploaded for this subject yet')) +
        '</span>' +
      '</div>' +
      '<div class="nl-summary-actions" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
        (state.isTeacher
          ? '<button type="button" class="nl-admin-upload-btn" data-adm-upload-any><i class="fa-solid fa-cloud-arrow-up"></i> ' + (isBn() ? "নতুন নোট / HTML আপলোড" : "+ Upload Lesson") + '</button>'
          : '') +
        (readyChapters.length > 1
          ? '<button type="button" class="nl-link-btn" id="nl-expand-all">' + (isBn() ? "সব খুলুন" : "Open All") + '</button>' +
            '<button type="button" class="nl-link-btn" id="nl-collapse-all">' + (isBn() ? "বন্ধ" : "Close") + '</button>'
          : '') +
      '</div>';

    function renderReadyChapter(ch, idx) {
      const isOpen = Boolean(q) ||
        state.openChapters.has(ch.key) ||
        (ch.chNum === 1 && state.openChapters.has("1")) ||
        (readyChapters.length === 1 && idx === 0);
      const anyLocked = ch.items.some(function (x) { return x.isLocked; });
      const accessTag = anyLocked
        ? '<span class="nl-pill nl-pill-premium"><i class="fa-solid fa-crown"></i> ' + (isBn() ? "প্রিমিয়াম" : "Premium") + '</span>'
        : '<span class="nl-pill nl-pill-free">' + (isBn() ? "ফ্রি" : "Free") + '</span>';
      const cntTxt = isBn() ? (toBnDigits(ch.items.length) + "টি") : (ch.items.length + " items");
      const numBadge = ch.chNum > 0
        ? (isBn() ? ("অধ্যায় " + toBnDigits(ch.chNum)) : ("Ch " + ch.chNum))
        : (isBn() ? "টপিক" : "Topic");

      let bodyHtml = "";
      if (isOpen) {
        const g = categorizeResources(ch.items, ch.chNum);
        const chAddBtn = state.isTeacher
          ? '<div style="display:flex;justify-content:flex-end;margin-bottom:8px;"><button type="button" class="nl-admin-ch-add" data-adm-upload-ch="' + esc(ch.chNum) + '" data-adm-upload-name="' + esc(ch.titleBn || ch.titleEn || ("Ch " + ch.chNum)) + '"><i class="fa-solid fa-plus"></i> ' + (isBn() ? ("অধ্যায় " + ch.chNum + "-এ আপলোড") : ("Add to Ch " + ch.chNum)) + '</button></div>'
          : '';
        bodyHtml =
          '<div class="nl-sbody">' +
            chAddBtn +
            renderSimpleGroup(isBn() ? "সমাধান গাইড" : "Study Guides", g.guides, "guide") +
            renderSimpleGroup(isBn() ? "ইন্টারেক্টিভ স্লাইড" : "Interactive Slides", g.slides, "slide") +
            renderSimpleGroup(isBn() ? "নোটস ও PYQ" : "Notes & PYQ", g.pdfs, "pdf") +
            renderSimpleGroup(isBn() ? "ভিডিও লেকচার" : "Videos", g.videos, "vid") +
          '</div>';
      }

      return (
        '<article class="nl-chapter is-ready' + (isOpen ? ' is-open' : '') + '">' +
          '<button type="button" class="nl-ch-head" data-nl-ch="' + esc(ch.key) + '" aria-expanded="' + isOpen + '">' +
            '<div class="nl-ch-left">' +
              '<span class="nl-ch-num">' + esc(numBadge) + '</span>' +
              '<div class="nl-ch-titles">' +
                '<h3>' + esc(ch.titleBn) + '</h3>' +
              '</div>' +
            '</div>' +
            '<div class="nl-ch-right">' +
              '<span class="nl-ch-cnt">' + esc(cntTxt) + '</span>' +
              accessTag +
              '<span class="nl-chevron" aria-hidden="true"><i class="fa-solid fa-chevron-down"></i></span>' +
            '</div>' +
          '</button>' +
          bodyHtml +
        '</article>'
      );
    }

    const readyHtml = readyChapters.map(renderReadyChapter).join("");

    const upcomingHtml = emptyChapters.length ? (
      '<details class="nl-upcoming"' + (readyChapters.length === 0 ? ' open' : '') + '>' +
        '<summary>' +
          '<span><i class="fa-regular fa-clock"></i> ' +
          (isBn()
            ? ('পরবর্তী অধ্যায়গুলো — শীঘ্রই আসছে (' + toBnDigits(emptyChapters.length) + 'টি)')
            : ('Upcoming chapters — coming soon (' + emptyChapters.length + ')')) +
          '</span>' +
          '<i class="fa-solid fa-chevron-down"></i>' +
        '</summary>' +
        '<div class="nl-upcoming-list">' +
          emptyChapters.map(function (ch) {
            const numBadge = ch.chNum > 0
              ? (isBn() ? ("অধ্যায় " + toBnDigits(ch.chNum)) : ("Ch " + ch.chNum))
              : (isBn() ? "টপিক" : "Topic");
            const waReq = "https://wa.me/918620083601?text=" + encodeURIComponent("Hello Time Tale Learning, please upload Class " + state.selectedClass + " " + state.selectedBoard + " " + state.selectedSubject + " - Ch " + ch.chNum + ": " + ch.titleBn);
            const act = state.isTeacher
              ? '<button type="button" class="nl-row-btn is-guide" data-adm-upload-ch="' + esc(ch.chNum) + '" data-adm-upload-name="' + esc(ch.titleBn || ch.titleEn || ("Ch " + ch.chNum)) + '"><i class="fa-solid fa-upload"></i> ' + (isBn() ? "আপলোড" : "Upload") + '</button>'
              : '<a class="nl-row-btn is-ghost" href="' + waReq + '" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> ' + (isBn() ? "চান" : "Request") + '</a>';
            return (
              '<div class="nl-up-row">' +
                '<span class="nl-up-num">' + esc(numBadge) + '</span>' +
                '<span class="nl-up-title">' + esc(ch.titleBn) + '</span>' +
                act +
              '</div>'
            );
          }).join("") +
        '</div>' +
      '</details>'
    ) : "";

    mountEl.innerHTML = readyHtml + upcomingHtml;

    const expBtn = document.getElementById("nl-expand-all");
    const colBtn = document.getElementById("nl-collapse-all");
    if (expBtn) {
      expBtn.addEventListener("click", function () {
        readyChapters.forEach(function (c) { state.openChapters.add(c.key); });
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
        persistSelection("ch-1");
        renderAll();
        return;
      }
      const brdBtn = ev.target.closest("[data-nl-board]");
      if (brdBtn) {
        state.selectedBoard = brdBtn.getAttribute("data-nl-board");
        state.openChapters = new Set(["ch-1", "1"]);
        ensureValidSelection();
        persistSelection("ch-1");
        renderAll();
        return;
      }
      const subjBtn = ev.target.closest("[data-nl-subj]");
      if (subjBtn) {
        state.selectedSubject = subjBtn.getAttribute("data-nl-subj");
        state.openChapters = new Set(["ch-1", "1"]);
        persistSelection("ch-1");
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
          persistSelection(key);
        }
        renderChapters();
        return;
      }
      const upAny = ev.target.closest("[data-adm-upload-any]");
      if (upAny && window.TTL_ADMIN_INLINE) {
        window.TTL_ADMIN_INLINE.open({
          defaults: {
            class_level: Number(state.selectedClass || 10),
            board: state.selectedBoard || "WBBSE",
            subject: state.selectedSubject || "Mathematics",
            chapter_num: 1,
            is_free_demo: true
          },
          onSaved: loadAllResources
        });
        return;
      }
      const upCh = ev.target.closest("[data-adm-upload-ch]");
      if (upCh && window.TTL_ADMIN_INLINE) {
        const cn = Number(upCh.getAttribute("data-adm-upload-ch") || 1);
        const cname = upCh.getAttribute("data-adm-upload-name") || ("Chapter " + cn);
        window.TTL_ADMIN_INLINE.open({
          defaults: {
            class_level: Number(state.selectedClass || 10),
            board: state.selectedBoard || "WBBSE",
            subject: state.selectedSubject || "Mathematics",
            chapter_num: cn,
            chapter_name: cname,
            is_free_demo: cn <= 1
          },
          onSaved: loadAllResources
        });
        return;
      }
      const edBtn = ev.target.closest("[data-adm-edit]");
      if (edBtn && window.TTL_ADMIN_INLINE) {
        window.TTL_ADMIN_INLINE.open({
          id: edBtn.getAttribute("data-adm-edit"),
          onSaved: loadAllResources
        });
        return;
      }
      const delBtn = ev.target.closest("[data-adm-del]");
      if (delBtn && window.TTL_ADMIN_INLINE) {
        window.TTL_ADMIN_INLINE.remove(
          delBtn.getAttribute("data-adm-del"),
          delBtn.getAttribute("data-adm-del-title") || "",
          loadAllResources
        );
        return;
      }
      if (ev.target.closest("[data-nl-jump-c10]")) {
        state.selectedClass = "10";
        state.selectedBoard = "WBBSE";
        state.selectedSubject = "Mathematics";
        state.openChapters = new Set(["ch-1"]);
        persistSelection("ch-1");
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
