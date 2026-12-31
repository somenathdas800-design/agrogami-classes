/* ==========================================================================
   Time Tale Learning × Agragami Classes — Teacher Admin Panel Controller
   Strictly gated by Supabase Auth + profiles.role = 'teacher' (enforced
   server-side by Supabase RLS / private.is_teacher()).
   ========================================================================== */
(function () {
  "use strict";

  function esc(v) { return window.TTL.esc(v); }
  function sbRest(path, opts) { return window.TTL.sbRest(path, opts); }

  function currentMonthIST() {
    try {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit"
      }).formatToParts(new Date());
      const y = parts.find(function (p) { return p.type === "year"; }).value;
      const m = parts.find(function (p) { return p.type === "month"; }).value;
      return y + "-" + m;
    } catch {
      const d = new Date();
      return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
    }
  }

  function showToast(msg, isErr) {
    const el = document.getElementById("ta-global-msg");
    if (!el) return;
    el.hidden = false;
    el.className = "ta-toast " + (isErr ? "err" : "ok");
    el.textContent = msg;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { el.hidden = true; }, 4000);
  }

  const state = {
    month: currentMonthIST(),
    profiles: [],
    fees: [],
    admissions: [],
    vault: [],
    batches: [],
    notices: [],
    pdfs: [],
    lessons: [],
    reviews: [],
    careers: [],
    teacherProfile: null,
    trackerClass: "",
    trackerStatus: "",
    trackerSearch: "",
    urlParamsApplied: false
  };

  const TAB_GROUPS = {
    overview: "home",
    students: "students",
    admissions: "students",
    courses: "content",
    tracker: "content",
    vault: "content",
    pdfs: "content",
    videos: "content",
    batches: "academy",
    notices: "academy",
    reviews: "more",
    careers: "more"
  };

  const GROUP_DEFAULT = {
    home: "overview",
    students: "students",
    content: "courses",
    academy: "batches",
    more: "reviews"
  };

  function setActiveTab(name) {
    const grp = TAB_GROUPS[name] || "home";
    document.querySelectorAll("[data-ta-group]").forEach(function (g) {
      g.classList.toggle("is-active", g.getAttribute("data-ta-group") === grp);
    });
    const subWrap = document.getElementById("ta-subtabs");
    if (subWrap) {
      subWrap.hidden = grp === "home";
    }
    document.querySelectorAll("[data-ta-tab]").forEach(function (b) {
      const bGrp = b.getAttribute("data-group");
      if (bGrp) b.hidden = bGrp !== grp;
      b.classList.toggle("is-active", b.getAttribute("data-ta-tab") === name);
    });
    document.querySelectorAll("[data-ta-pane]").forEach(function (p) {
      p.hidden = p.getAttribute("data-ta-pane") !== name;
    });
  }

  function prefillUpload(targetTab, info) {
    const cls = String(info.cls || "10");
    const board = String(info.board || "WBBSE").toUpperCase();
    const subject = String(info.subject || "");
    const chNum = String(info.chNum || "1");
    const chName = String(info.chName || "");
    const chLabel = chName ? ("Ch " + chNum + ": " + chName) : ("Ch " + chNum);

    if (targetTab === "vault") {
      if (document.getElementById("v-class")) document.getElementById("v-class").value = cls;
      if (document.getElementById("v-board")) document.getElementById("v-board").value = board;
      if (document.getElementById("v-subject")) document.getElementById("v-subject").value = subject;
      if (document.getElementById("v-chnum")) document.getElementById("v-chnum").value = chNum;
      if (document.getElementById("v-chname")) document.getElementById("v-chname").value = chName;
      if (document.getElementById("v-free")) document.getElementById("v-free").checked = (Number(chNum) === 1);
      setActiveTab("vault");
      showToast("Pre-filled HTML/PPT upload for Class " + cls + " " + subject + " (" + chLabel + ")");
    } else if (targetTab === "pdfs") {
      if (document.getElementById("p-class")) document.getElementById("p-class").value = cls;
      if (document.getElementById("p-board")) document.getElementById("p-board").value = board;
      if (document.getElementById("p-subj")) document.getElementById("p-subj").value = subject;
      if (document.getElementById("p-ch")) document.getElementById("p-ch").value = chLabel;
      setActiveTab("pdfs");
      showToast("Pre-filled PDF upload for Class " + cls + " " + subject + " (" + chLabel + ")");
    } else if (targetTab === "videos") {
      if (document.getElementById("vid-class")) document.getElementById("vid-class").value = cls;
      if (document.getElementById("vid-board")) document.getElementById("vid-board").value = board;
      if (document.getElementById("vid-subj")) document.getElementById("vid-subj").value = subject;
      if (document.getElementById("vid-ch")) document.getElementById("vid-ch").value = chLabel;
      if (document.getElementById("vid-free")) document.getElementById("vid-free").checked = (Number(chNum) === 1);
      setActiveTab("videos");
      showToast("Pre-filled Video link for Class " + cls + " " + subject + " (" + chLabel + ")");
    } else if (targetTab) {
      setActiveTab(targetTab);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function applyUrlParamsOnce() {
    if (state.urlParamsApplied) return;
    state.urlParamsApplied = true;
    const qs = new URLSearchParams(window.location.search || "");
    const tab = qs.get("tab");
    if (!tab) return;
    if (qs.get("class") || qs.get("subject") || qs.get("ch")) {
      prefillUpload(tab, {
        cls: qs.get("class") || "10",
        board: qs.get("board") || "WBBSE",
        subject: qs.get("subject") || "",
        chNum: qs.get("ch") || "1",
        chName: qs.get("chname") || ""
      });
    } else {
      setActiveTab(tab);
    }
  }

  async function verifyAndLoad() {
    const gate = document.getElementById("ta-gate");
    const gateTitle = document.getElementById("ta-gate-title");
    const gateDesc = document.getElementById("ta-gate-desc");
    const app = document.getElementById("ta-app");

    const session = window.TTL.readSession();
    if (!session || !session.access_token || !session.user) {
      gate.hidden = false;
      app.hidden = true;
      gateTitle.textContent = "Teacher Login Required";
      gateDesc.textContent = "Sign in with your Teacher account to verify access and open the Admin Panel.";
      return;
    }

    const isTeacher = await window.TTL.verifyTeacherRole();
    if (!isTeacher) {
      gate.hidden = false;
      app.hidden = true;
      gateTitle.textContent = "Teacher Account Only";
      gateDesc.textContent = "Signed in as " + (session.user.email || "student") + ", which does not have Teacher Admin privileges.";
      return;
    }

    gate.hidden = true;
    app.hidden = false;
    const emailEl = document.getElementById("ta-teacher-email");
    if (emailEl) {
      emailEl.textContent = "Signed in as " + (session.user.email || "Teacher") + " · Live Supabase database connected.";
    }
    const monthPill = document.getElementById("ta-month-pill");
    if (monthPill) monthPill.textContent = "Billing Month: " + state.month;

    await loadAllData();
    applyUrlParamsOnce();
  }

  async function loadAllData() {
    try {
      const results = await Promise.all([
        sbRest("/rest/v1/profiles?select=id,full_name,email,phone,role,student_code,class_level,board,batch_mode,student_category,school_name,guardian_name,address,status,monthly_fee,online_access_until,online_fee_status&order=created_at.desc"),
        sbRest("/rest/v1/fee_payments?select=id,student_id,billing_month,amount,status,paid_at&order=billing_month.desc"),
        sbRest("/rest/v1/demo_bookings?select=id,tracking_code,student_name,guardian_name,class_level,board,phone,mode,status,created_at&order=created_at.desc"),
        sbRest("/rest/v1/chapter_contents?select=id,class_level,board,subject,chapter_num,chapter_name,title,description,is_free_demo,teacher_only,html_content,created_at&order=class_level.asc,chapter_num.asc,created_at.desc"),
        sbRest("/rest/v1/offline_batches?select=id,batch_name,class_level,board,class_days,class_time,max_students,is_active&order=class_level.asc"),
        sbRest("/rest/v1/notices?select=id,notice_type,title,message,is_active,created_at&order=created_at.desc"),
        sbRest("/rest/v1/study_materials?select=id,title,class_level,board,subject,chapter,file_url,is_public_free,created_at&order=class_level.asc,created_at.desc"),
        sbRest("/rest/v1/parent_reviews?select=id,parent_name,student_class,board,rating,review_text,is_featured,created_at&order=created_at.desc"),
        sbRest("/rest/v1/teacher_applications?select=id,ref_code,full_name,phone,email,city,preferred_mode,qualification,subjects,classes_range,boards,experience,cv_storage_path,cv_link,note,status,created_at&order=created_at.desc").catch(function () { return []; }),
        sbRest("/rest/v1/lessons?select=id,title,description,class_level,board,subject,chapter,exercise,video_source,video_url,is_free_demo,sort_order,created_at&order=class_level.asc,sort_order.asc,created_at.desc").catch(function () { return []; })
      ]);
      state.profiles = results[0] || [];
      state.fees = results[1] || [];
      state.admissions = results[2] || [];
      state.vault = results[3] || [];
      state.batches = results[4] || [];
      state.notices = results[5] || [];
      state.pdfs = results[6] || [];
      state.reviews = results[7] || [];
      state.careers = results[8] || [];
      state.lessons = results[9] || [];
      renderAll();
    } catch (err) {
      showToast("Error loading data: " + (err && err.message || err), true);
    }
  }

  function renderAll() {
    renderKPIs();
    renderTracker();
    renderAdmissions();
    renderStudents();
    renderVault();
    renderBatches();
    renderNotices();
    renderPdfs();
    renderVideos();
    renderReviews();
    renderCareers();
  }

  function computeWbbseProgress() {
    const syl = window.TTL_WBBSE_SYLLABUS || {};
    const util = window.TTL_SYLLABUS_UTIL || {};
    const normSubj = util.normalizeSubject || function (s) { return String(s || "").trim(); };
    const extCh = util.extractChapterNum || function () { return 0; };

    const covered = new Set();
    const mark = function (cls, board, subj, chStr, titleStr, chNumFallback) {
      if (String(board || "").toUpperCase() !== "WBBSE") return;
      const c = String(cls || "");
      const s = normSubj(subj, c);
      const n = extCh(chStr, titleStr, chNumFallback);
      if (c && s && n > 0) covered.add(c + "|" + s + "|" + n);
    };

    state.vault.forEach(function (v) { mark(v.class_level, v.board, v.subject, v.chapter_name, v.title, v.chapter_num); });
    state.pdfs.forEach(function (p) { mark(p.class_level, p.board, p.subject, p.chapter, p.title, null); });
    state.lessons.forEach(function (l) { mark(l.class_level, l.board, l.subject, l.chapter, l.title, null); });

    const rows = [];
    let totalChapters = 0;
    let doneChapters = 0;
    let booksStarted = 0;

    Object.keys(syl).sort(function (a, b) { return Number(a) - Number(b); }).forEach(function (cls) {
      const cd = syl[cls];
      (cd.subjects || []).forEach(function (book) {
        const chs = book.chapters || [];
        let done = 0;
        let nextCh = null;
        chs.forEach(function (entry) {
          const isDone = covered.has(cls + "|" + book.id + "|" + entry[0]);
          if (isDone) done++;
          else if (!nextCh) nextCh = entry;
        });
        totalChapters += chs.length;
        doneChapters += done;
        if (done > 0) booksStarted++;
        rows.push({
          cls: cls,
          boardLabel: cd.boardLabel,
          book: book,
          total: chs.length,
          done: done,
          pct: chs.length ? Math.round((done / chs.length) * 100) : 0,
          nextCh: nextCh
        });
      });
    });

    return {
      rows: rows,
      totalBooks: rows.length,
      booksStarted: booksStarted,
      totalChapters: totalChapters,
      doneChapters: doneChapters,
      remaining: Math.max(0, totalChapters - doneChapters),
      pct: totalChapters ? Math.round((doneChapters / totalChapters) * 100) : 0
    };
  }

  function renderKPIs() {
    const students = state.profiles.filter(function (p) { return p.role !== "teacher"; });
    const paidThisMonth = students.filter(function (s) {
      return state.fees.some(function (f) {
        return f.student_id === s.id && f.billing_month === state.month && String(f.status || "").toLowerCase() === "paid";
      });
    }).length;
    const pendingLeads = state.admissions.filter(function (a) {
      return /pending|new/i.test(String(a.status || "pending"));
    }).length;
    const newCareers = state.careers.filter(function (c) {
      return String(c.status || "new").toLowerCase() === "new";
    }).length;
    const prog = computeWbbseProgress();
    const cards = [
      ["fa-solid fa-list-check", prog.doneChapters + "/" + prog.totalChapters, "WBBSE Chapters Done"],
      ["fa-solid fa-code", state.vault.length, "HTML Chapter Notes"],
      ["fa-solid fa-file-pdf", state.pdfs.length, "PDF Notes & PYQs"],
      ["fa-solid fa-circle-play", state.lessons.length, "Video Lessons"],
      ["fa-solid fa-users", students.length, "Total Students"],
      ["fa-solid fa-circle-check", paidThisMonth, "Fee Paid (" + state.month + ")"],
      ["fa-solid fa-user-clock", pendingLeads, "Pending Demo Leads"],
      ["fa-solid fa-seedling", newCareers, "New Teacher CVs"],
      ["fa-solid fa-school", state.batches.filter(function (b) { return b.is_active; }).length, "Active Batches"]
    ];
    document.getElementById("ta-kpis").innerHTML = cards.map(function (c) {
      return '<div class="ta-kpi"><div class="ta-kpi-ico"><i class="' + c[0] + '"></i></div><div><strong>' + c[1] + '</strong><span>' + esc(c[2]) + '</span></div></div>';
    }).join("");
  }

  function renderAdmissions() {
    const body = document.getElementById("ta-admissions-body");
    if (!state.admissions.length) {
      body.innerHTML = '<tr><td colspan="7">No demo/admission requests yet.</td></tr>';
      return;
    }
    body.innerHTML = state.admissions.map(function (a) {
      const st = String(a.status || "Pending");
      const cls = /join|approv|confirm/i.test(st) ? "ta-pill-ok" : (/contact/i.test(st) ? "ta-pill-muted" : "ta-pill-warn");
      const wa = "https://wa.me/91" + String(a.phone || "").replace(/\D/g, "").slice(-10) +
        "?text=" + encodeURIComponent("Hello " + (a.student_name || "") + ", regarding your demo request (" + (a.tracking_code || "") + ") at Time Tale Learning.");
      return '<tr>' +
        '<td><code>' + esc(a.tracking_code || "-") + '</code></td>' +
        '<td><strong>' + esc(a.student_name) + '</strong>' + (a.guardian_name ? '<br><small>' + esc(a.guardian_name) + '</small>' : '') + '</td>' +
        '<td>Class ' + esc(a.class_level) + ' · ' + esc(a.board) + '</td>' +
        '<td>' + esc(a.mode || "Offline") + '</td>' +
        '<td>' + esc(a.phone) + '</td>' +
        '<td><span class="ta-pill ' + cls + '">' + esc(st) + '</span></td>' +
        '<td><div class="ta-row-actions">' +
          '<button type="button" class="ta-mini-btn is-mint" data-adm-status="' + esc(a.id) + '" data-next="Enrolled">Enroll</button>' +
          '<button type="button" class="ta-mini-btn" data-adm-status="' + esc(a.id) + '" data-next="Contacted">Contacted</button>' +
          '<a class="ta-mini-btn" href="' + wa + '" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i></a>' +
        '</div></td></tr>';
    }).join("");
  }

  function renderStudents() {
    const body = document.getElementById("ta-students-body");
    const students = state.profiles.filter(function (p) { return p.role !== "teacher"; });
    if (!students.length) {
      body.innerHTML = '<tr><td colspan="6">No student profiles yet.</td></tr>';
      return;
    }
    body.innerHTML = students.map(function (s) {
      const fee = state.fees.find(function (f) { return f.student_id === s.id && f.billing_month === state.month; });
      const isPaid = fee && String(fee.status || "").toLowerCase() === "paid";
      const access = s.online_access_until ? String(s.online_access_until).slice(0, 10) : "—";
      const modeLbl = s.batch_mode || s.student_category || "Offline";
      return '<tr>' +
        '<td><strong>' + esc(s.full_name || "Unnamed") + '</strong><br><small>' + esc(s.student_code || s.role) + (s.status && s.status !== "Active" ? ' · ' + esc(s.status) : '') + '</small></td>' +
        '<td>' + esc(modeLbl) + ' · Class ' + esc(s.class_level || "—") + ' (' + esc(s.board || "—") + ')</td>' +
        '<td>' + esc(s.phone || "—") + '<br><small>' + esc(s.email || "") + '</small></td>' +
        '<td><span class="ta-pill ' + (isPaid ? 'ta-pill-ok' : 'ta-pill-warn') + '">' + (isPaid ? 'Paid' : 'Pending') + '</span></td>' +
        '<td>' + esc(access) + '</td>' +
        '<td><div class="ta-row-actions">' +
          '<button type="button" class="ta-mini-btn" data-stu-edit="' + esc(s.id) + '"><i class="fa-solid fa-pen"></i> Edit</button>' +
          '<button type="button" class="ta-mini-btn ' + (isPaid ? '' : 'is-mint') + '" data-fee-toggle="' + esc(s.id) + '" data-fee-id="' + esc(fee ? fee.id : "") + '" data-paid="' + (isPaid ? "1" : "0") + '" data-amt="' + esc(s.monthly_fee || 1000) + '">' + (isPaid ? "Mark Pending" : "Mark Paid") + '</button>' +
          '<button type="button" class="ta-mini-btn" data-extend-online="' + esc(s.id) + '">+30d Online</button>' +
        '</div></td></tr>';
    }).join("");
  }

  function renderVault() {
    const body = document.getElementById("ta-vault-body");
    if (!state.vault.length) {
      body.innerHTML = '<tr><td colspan="5">No HTML chapter notes uploaded yet.</td></tr>';
      return;
    }
    body.innerHTML = state.vault.map(function (v) {
      const badge = v.teacher_only ? '<span class="ta-pill ta-pill-red">Teacher Only</span>'
        : (v.is_free_demo ? '<span class="ta-pill ta-pill-ok">Free Demo</span>' : '<span class="ta-pill ta-pill-warn">Paid / Offline Paid</span>');
      return '<tr>' +
        '<td>Class ' + esc(v.class_level) + ' · ' + esc(v.board) + '</td>' +
        '<td>' + esc(v.subject) + '<br><small>Ch ' + esc(v.chapter_num) + ': ' + esc(v.chapter_name) + '</small></td>' +
        '<td><strong>' + esc(v.title) + '</strong></td>' +
        '<td>' + badge + '</td>' +
        '<td><div class="ta-row-actions">' +
          '<button type="button" class="ta-mini-btn is-mint" data-vault-preview="' + esc(v.id) + '">Preview</button>' +
          '<button type="button" class="ta-mini-btn" data-vault-edit="' + esc(v.id) + '"><i class="fa-solid fa-pen"></i> Edit</button>' +
          '<button type="button" class="ta-mini-btn" data-vault-free="' + esc(v.id) + '" data-val="' + (v.is_free_demo ? "1" : "0") + '">' + (v.is_free_demo ? "Lock" : "Make Free") + '</button>' +
          '<button type="button" class="ta-mini-btn is-danger" data-vault-del="' + esc(v.id) + '"><i class="fa-solid fa-trash"></i></button>' +
        '</div></td></tr>';
    }).join("");
  }

  function renderBatches() {
    const body = document.getElementById("ta-batches-body");
    body.innerHTML = state.batches.map(function (b) {
      return '<tr>' +
        '<td><strong>' + esc(b.batch_name) + '</strong></td>' +
        '<td>Class ' + esc(b.class_level) + ' · ' + esc(b.board) + '</td>' +
        '<td>' + esc(b.class_days) + '<br><small>' + esc(b.class_time) + '</small></td>' +
        '<td><span class="ta-pill ' + (b.is_active ? 'ta-pill-ok' : 'ta-pill-muted') + '">' + (b.is_active ? 'Active' : 'Hidden') + '</span></td>' +
        '<td><div class="ta-row-actions">' +
          '<button type="button" class="ta-mini-btn" data-batch-toggle="' + esc(b.id) + '" data-val="' + (b.is_active ? "1" : "0") + '">' + (b.is_active ? 'Hide' : 'Show') + '</button>' +
          '<button type="button" class="ta-mini-btn is-danger" data-batch-del="' + esc(b.id) + '"><i class="fa-solid fa-trash"></i></button>' +
        '</div></td></tr>';
    }).join("");
  }

  function renderNotices() {
    const body = document.getElementById("ta-notices-body");
    body.innerHTML = state.notices.map(function (n) {
      return '<tr>' +
        '<td><strong>' + esc(n.title) + '</strong></td>' +
        '<td>' + esc(n.notice_type) + '</td>' +
        '<td>' + esc(n.message) + '</td>' +
        '<td><span class="ta-pill ' + (n.is_active ? 'ta-pill-ok' : 'ta-pill-muted') + '">' + (n.is_active ? 'Live' : 'Hidden') + '</span></td>' +
        '<td><div class="ta-row-actions">' +
          '<button type="button" class="ta-mini-btn" data-notice-toggle="' + esc(n.id) + '" data-val="' + (n.is_active ? "1" : "0") + '">' + (n.is_active ? 'Hide' : 'Publish') + '</button>' +
          '<button type="button" class="ta-mini-btn is-danger" data-notice-del="' + esc(n.id) + '"><i class="fa-solid fa-trash"></i></button>' +
        '</div></td></tr>';
    }).join("");
  }

  function renderTracker() {
    const sumEl = document.getElementById("ta-tracker-summary");
    const gridEl = document.getElementById("ta-tracker-grid");
    if (!sumEl || !gridEl) return;

    const prog = computeWbbseProgress();
    sumEl.innerHTML = [
      ["fa-solid fa-layer-group", prog.doneChapters + " / " + prog.totalChapters, "Completed Chapters"],
      ["fa-solid fa-chart-line", prog.pct + "%", "Overall Progress"],
      ["fa-solid fa-hourglass-half", prog.remaining, "Chapters Remaining"],
      ["fa-solid fa-book-bookmark", prog.booksStarted + " / " + prog.totalBooks, "Textbooks Started"]
    ].map(function (c) {
      return '<div class="ta-kpi"><div class="ta-kpi-ico"><i class="' + c[0] + '"></i></div><div><strong>' + c[1] + '</strong><span>' + esc(c[2]) + '</span></div></div>';
    }).join("");

    const clsFilter = state.trackerClass;
    const stFilter = state.trackerStatus;
    const q = state.trackerSearch.trim().toLowerCase();

    const filtered = prog.rows.filter(function (row) {
      if (clsFilter && row.cls !== clsFilter) return false;
      if (stFilter === "started" && row.done === 0) return false;
      if (stFilter === "pending" && row.done > 0) return false;
      if (q) {
        const hay = (
          "class " + row.cls + " " + row.book.id + " " + row.book.bookBn + " " + row.book.bookEn + " " +
          (row.nextCh ? (row.nextCh[1] + " " + row.nextCh[2]) : "")
        ).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    if (!filtered.length) {
      gridEl.innerHTML = '<div style="grid-column:1/-1;text-align:center;color:#9ec0b3;padding:28px;">No matching textbooks found. Clear your filters to see all Class 1–10 books.</div>';
      return;
    }

    gridEl.innerHTML = filtered.map(function (row) {
      const next = row.nextCh;
      const chNum = next ? next[0] : 1;
      const chName = next ? next[1] : "";
      const nextText = next
        ? ('<strong>Next Topic:</strong> Ch ' + next[0] + ' — ' + esc(next[1]) + (next[2] ? ' <span style="color:#9ec0b3;">(' + esc(next[2]) + ')</span>' : ''))
        : '<strong style="color:#86efac;"><i class="fa-solid fa-circle-check"></i> All chapters have uploaded materials!</strong>';
      const dataAttrs =
        ' data-tr-cls="' + esc(row.cls) + '"' +
        ' data-tr-board="WBBSE"' +
        ' data-tr-subj="' + esc(row.book.id) + '"' +
        ' data-tr-ch="' + esc(chNum) + '"' +
        ' data-tr-chname="' + esc(chName) + '"';

      return (
        '<div class="ta-book-card' + (row.done > 0 ? ' has-progress' : '') + '">' +
          '<div class="ta-book-top">' +
            '<div class="ta-book-info">' +
              '<span class="ta-book-kicker"><i class="' + esc(row.book.icon || "fa-solid fa-book") + '"></i> ' + esc(row.boardLabel) + '</span>' +
              '<h3>' + esc(row.book.bookBn) + '</h3>' +
              '<p>' + esc(row.book.bookEn) + '</p>' +
            '</div>' +
            '<div class="ta-book-stat">' +
              '<strong>' + row.pct + '%</strong>' +
              '<span>' + row.done + '/' + row.total + ' ch</span>' +
            '</div>' +
          '</div>' +
          '<div class="ta-book-bar"><div class="ta-book-bar-fill" style="width:' + row.pct + '%;"></div></div>' +
          '<div class="ta-book-next">' + nextText + '</div>' +
          '<div class="ta-book-actions">' +
            '<button type="button" class="ta-mini-btn is-mint" data-tr-upload="vault"' + dataAttrs + '><i class="fa-solid fa-code"></i> + HTML/PPT</button>' +
            '<button type="button" class="ta-mini-btn" data-tr-upload="pdfs"' + dataAttrs + '><i class="fa-solid fa-file-pdf"></i> + PDF</button>' +
            '<button type="button" class="ta-mini-btn" data-tr-upload="videos"' + dataAttrs + '><i class="fa-solid fa-circle-play"></i> + Video</button>' +
          '</div>' +
        '</div>'
      );
    }).join("");
  }

  function renderVideos() {
    const body = document.getElementById("ta-videos-body");
    if (!body) return;
    if (!state.lessons.length) {
      body.innerHTML = '<tr><td colspan="6">No video lessons added yet. Paste a YouTube link above!</td></tr>';
      return;
    }
    body.innerHTML = state.lessons.map(function (l) {
      return '<tr>' +
        '<td><strong>' + esc(l.title) + '</strong>' + (l.description ? '<br><small style="color:#9ec0b3;">' + esc(l.description) + '</small>' : '') + '</td>' +
        '<td>Class ' + esc(l.class_level) + ' · ' + esc(l.board) + '</td>' +
        '<td>' + esc(l.subject) + '<br><small>' + esc(l.chapter) + (l.exercise ? ' · ' + esc(l.exercise) : '') + '</small></td>' +
        '<td><span class="ta-pill ta-pill-muted">' + esc(l.video_source || "youtube") + '</span></td>' +
        '<td><span class="ta-pill ' + (l.is_free_demo ? 'ta-pill-ok' : 'ta-pill-warn') + '">' + (l.is_free_demo ? 'Free Demo' : 'Locked') + '</span></td>' +
        '<td><div class="ta-row-actions">' +
          '<a class="ta-mini-btn is-mint" href="' + esc(l.video_url) + '" target="_blank" rel="noopener"><i class="fa-solid fa-play"></i> Watch</a>' +
          '<button type="button" class="ta-mini-btn is-danger" data-vid-del="' + esc(l.id) + '"><i class="fa-solid fa-trash"></i></button>' +
        '</div></td></tr>';
    }).join("");
  }

  function renderPdfs() {
    const body = document.getElementById("ta-pdfs-body");
    body.innerHTML = state.pdfs.map(function (p) {
      return '<tr>' +
        '<td><strong>' + esc(p.title) + '</strong></td>' +
        '<td>Class ' + esc(p.class_level) + ' · ' + esc(p.board) + '</td>' +
        '<td>' + esc(p.subject) + '<br><small>' + esc(p.chapter || "") + '</small></td>' +
        '<td><span class="ta-pill ' + (p.is_public_free ? 'ta-pill-ok' : 'ta-pill-warn') + '">' + (p.is_public_free ? 'Free' : 'Locked') + '</span></td>' +
        '<td><div class="ta-row-actions">' +
          '<a class="ta-mini-btn is-mint" href="' + esc(p.file_url) + '" target="_blank" rel="noopener">Open</a>' +
          '<button type="button" class="ta-mini-btn is-danger" data-pdf-del="' + esc(p.id) + '"><i class="fa-solid fa-trash"></i></button>' +
        '</div></td></tr>';
    }).join("");
  }

  function renderReviews() {
    const body = document.getElementById("ta-reviews-body");
    body.innerHTML = state.reviews.map(function (r) {
      return '<tr>' +
        '<td><strong>' + esc(r.parent_name) + '</strong></td>' +
        '<td>' + esc(r.student_class) + ' · ' + esc(r.board) + '</td>' +
        '<td>' + esc(r.review_text) + '</td>' +
        '<td><span class="ta-pill ' + (r.is_featured ? 'ta-pill-ok' : 'ta-pill-muted') + '">' + (r.is_featured ? 'Featured' : 'Hidden') + '</span></td>' +
        '<td><div class="ta-row-actions">' +
          '<button type="button" class="ta-mini-btn" data-rev-toggle="' + esc(r.id) + '" data-val="' + (r.is_featured ? "1" : "0") + '">' + (r.is_featured ? 'Hide' : 'Feature') + '</button>' +
          '<button type="button" class="ta-mini-btn is-danger" data-rev-del="' + esc(r.id) + '"><i class="fa-solid fa-trash"></i></button>' +
        '</div></td></tr>';
    }).join("");
  }

  function renderCareers() {
    const body = document.getElementById("ta-careers-body");
    if (!body) return;
    if (!state.careers.length) {
      body.innerHTML = '<tr><td colspan="7" class="ta-empty">No teacher applications submitted yet. Share /careers/ to start receiving CVs.</td></tr>';
      return;
    }
    const statusLabel = {
      new: "New",
      shortlisted: "Shortlisted",
      exam_invited: "Exam Sent",
      interview: "Interview",
      hired: "Hired",
      archived: "Archived"
    };
    const statusClass = {
      new: "ta-pill-warn",
      shortlisted: "ta-pill-ok",
      exam_invited: "ta-pill-ok",
      interview: "ta-pill-ok",
      hired: "ta-pill-ok",
      archived: "ta-pill-muted"
    };
    body.innerHTML = state.careers.map(function (c) {
      const digits = String(c.phone || "").replace(/\D/g, "").slice(-10);
      const waHref = digits.length === 10
        ? "https://wa.me/91" + digits + "?text=" + encodeURIComponent("Hello " + (c.full_name || "") + ", regarding your Grow With Us educator application (" + (c.ref_code || "") + ") at Time Tale Learning × Agragami Classes:")
        : "";
      const cvBits = [];
      if (c.cv_storage_path) {
        cvBits.push('<button type="button" class="ta-mini-btn" data-car-dl="' + esc(c.cv_storage_path) + '"><i class="fa-solid fa-download"></i> CV File</button>');
      }
      if (c.cv_link && /^https?:\/\//i.test(c.cv_link)) {
        cvBits.push('<a class="ta-mini-btn" href="' + esc(c.cv_link) + '" target="_blank" rel="noopener"><i class="fa-solid fa-link"></i> Link</a>');
      }
      const st = String(c.status || "new");
      return '<tr>' +
        '<td><strong>' + esc(c.ref_code) + '</strong></td>' +
        '<td><strong>' + esc(c.full_name) + '</strong><br><small style="color:#9cb5ab">' + esc(c.qualification) + ' · ' + esc(c.experience || "Fresher") + '<br>' + esc(c.phone) + ' · ' + esc(c.email) + '</small></td>' +
        '<td>' + esc(c.city) + '<br><span class="ta-pill ta-pill-muted">' + esc(c.preferred_mode) + '</span></td>' +
        '<td>' + esc(c.subjects) + '<br><small style="color:#9cb5ab">' + esc(c.classes_range) + ' · ' + esc(c.boards || "") + '</small></td>' +
        '<td><div class="ta-row-actions">' + (cvBits.join("") || '<span class="ta-pill ta-pill-muted">None</span>') + '</div></td>' +
        '<td><span class="ta-pill ' + (statusClass[st] || "ta-pill-muted") + '">' + esc(statusLabel[st] || st) + '</span></td>' +
        '<td><div class="ta-row-actions">' +
          '<button type="button" class="ta-mini-btn" data-car-status="' + esc(c.id) + '" data-next="shortlisted">Shortlist</button>' +
          '<button type="button" class="ta-mini-btn" data-car-status="' + esc(c.id) + '" data-next="exam_invited">Exam</button>' +
          '<button type="button" class="ta-mini-btn" data-car-status="' + esc(c.id) + '" data-next="interview">Interview</button>' +
          '<button type="button" class="ta-mini-btn" data-car-status="' + esc(c.id) + '" data-next="hired">Hire</button>' +
          (waHref ? '<a class="ta-mini-btn" href="' + waHref + '" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i></a>' : '') +
          '<button type="button" class="ta-mini-btn is-danger" data-car-del="' + esc(c.id) + '" title="Delete application"><i class="fa-solid fa-trash"></i></button>' +
        '</div></td></tr>';
    }).join("");
  }

  // ==================== WIRE EVENTS ====================
  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-ta-group]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const g = btn.getAttribute("data-ta-group");
        setActiveTab(GROUP_DEFAULT[g] || "overview");
      });
    });
    document.querySelectorAll("[data-ta-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () { setActiveTab(btn.getAttribute("data-ta-tab")); });
    });
    document.addEventListener("click", async function (ev) {
      const jump = ev.target.closest("[data-jump-tab]");
      if (jump) { setActiveTab(jump.getAttribute("data-jump-tab")); return; }

      try {
        // Career application: private CV download
        const carDl = ev.target.closest("[data-car-dl]");
        if (carDl) {
          const path = carDl.dataset.carDl;
          const session = window.TTL.readSession();
          const CFG = window.TTL_CONFIG || {};
          if (!session || !session.access_token) throw new Error("Please sign in again.");
          const r = await fetch(CFG.SUPABASE_URL + "/storage/v1/object/authenticated/teacher-cvs/" + path, {
            headers: { apikey: CFG.SUPABASE_PUBLISHABLE_KEY, Authorization: "Bearer " + session.access_token }
          });
          if (!r.ok) throw new Error("Could not download CV (" + r.status + ").");
          const blob = await r.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = path.split("/").pop() || "candidate-cv.pdf";
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
          return;
        }

        // Career application status update
        const carSt = ev.target.closest("[data-car-status]");
        if (carSt) {
          await sbRest("/rest/v1/teacher_applications?id=eq." + encodeURIComponent(carSt.dataset.carStatus), {
            method: "PATCH",
            headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
            body: JSON.stringify({ status: carSt.dataset.next })
          });
          showToast("Application updated to " + carSt.dataset.next.replace("_", " "));
          return await loadAllData();
        }

        // Career application delete
        const carDel = ev.target.closest("[data-car-del]");
        if (carDel) {
          if (!window.confirm("Delete this educator application permanently?")) return;
          await sbRest("/rest/v1/teacher_applications?id=eq." + encodeURIComponent(carDel.dataset.carDel), {
            method: "DELETE",
            headers: { Prefer: "return=minimal" }
          });
          showToast("Application deleted.");
          return await loadAllData();
        }

        // Admissions status update
        const adm = ev.target.closest("[data-adm-status]");
        if (adm) {
          await sbRest("/rest/v1/demo_bookings?id=eq." + encodeURIComponent(adm.dataset.admStatus), {
            method: "PATCH",
            headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
            body: JSON.stringify({ status: adm.dataset.next })
          });
          showToast("Lead updated to " + adm.dataset.next);
          return await loadAllData();
        }

        // Toggle offline fee Paid / Pending
        const feeBtn = ev.target.closest("[data-fee-toggle]");
        if (feeBtn) {
          const sid = feeBtn.dataset.feeToggle;
          const fid = feeBtn.dataset.feeId;
          const currentlyPaid = feeBtn.dataset.paid === "1";
          const nextStatus = currentlyPaid ? "Pending" : "Paid";
          if (fid) {
            await sbRest("/rest/v1/fee_payments?id=eq." + encodeURIComponent(fid), {
              method: "PATCH",
              headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
              body: JSON.stringify({ status: nextStatus, paid_at: nextStatus === "Paid" ? new Date().toISOString() : null })
            });
          } else {
            await sbRest("/rest/v1/fee_payments", {
              method: "POST",
              headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
              body: JSON.stringify({
                student_id: sid,
                billing_month: state.month,
                amount: Number(feeBtn.dataset.amt) || 1000,
                payment_method: "Cash",
                status: "Paid",
                paid_at: new Date().toISOString()
              })
            });
          }
          showToast("Fee marked " + nextStatus + " for " + state.month);
          return await loadAllData();
        }

        // Edit student profile details modal
        const stuEdit = ev.target.closest("[data-stu-edit]");
        if (stuEdit) {
          const st = state.profiles.find(function (p) { return String(p.id) === stuEdit.dataset.stuEdit; });
          const modal = document.getElementById("ta-student-modal");
          if (st && modal) {
            document.getElementById("ta-stu-id").value = st.id;
            document.getElementById("ta-stu-name").value = st.full_name || "";
            document.getElementById("ta-stu-phone").value = st.phone || "";
            document.getElementById("ta-stu-class").value = String(st.class_level || 9);
            document.getElementById("ta-stu-board").value = st.board || "WBBSE";
            const modeVal = String(st.batch_mode || st.student_category || "Offline").toLowerCase() === "online" ? "Online" : "Offline";
            document.getElementById("ta-stu-mode").value = modeVal;
            document.getElementById("ta-stu-fee").value = String(st.monthly_fee != null ? st.monthly_fee : (modeVal === "Online" ? 49 : 1000));
            document.getElementById("ta-stu-until").value = st.online_access_until ? String(st.online_access_until).slice(0, 10) : "";
            document.getElementById("ta-stu-status").value = st.status || "Active";
            document.getElementById("ta-stu-school").value = st.school_name || "";
            document.getElementById("ta-stu-guardian").value = st.guardian_name || "";
            document.getElementById("ta-stu-address").value = st.address || "";
            const msgEl = document.getElementById("ta-stu-msg");
            if (msgEl) msgEl.hidden = true;
            modal.hidden = false;
            document.body.style.overflow = "hidden";
          }
          return;
        }

        // Extend online access +30 days (stacks onto remaining paid days!)
        const ext = ev.target.closest("[data-extend-online]");
        if (ext) {
          const sid = ext.dataset.extendOnline;
          const st = state.profiles.find(function (p) { return String(p.id) === sid; });
          const existingMs = st && st.online_access_until ? Date.parse(st.online_access_until) : 0;
          const baseMs = Math.max(Date.now(), Number.isFinite(existingMs) ? existingMs : 0);
          const d = new Date(baseMs);
          d.setDate(d.getDate() + 30);
          await sbRest("/rest/v1/profiles?id=eq." + encodeURIComponent(sid), {
            method: "PATCH",
            headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
            body: JSON.stringify({ online_access_until: d.toISOString(), online_fee_status: "Paid" })
          });
          showToast("Online access extended +30 days (until " + d.toISOString().slice(0, 10) + ")!");
          return await loadAllData();
        }

        // Edit HTML vault item using unified inline modal
        const vEdit = ev.target.closest("[data-vault-edit]");
        if (vEdit && window.TTL_ADMIN_INLINE) {
          window.TTL_ADMIN_INLINE.open({ id: vEdit.dataset.vaultEdit, onSaved: loadAllData });
          return;
        }

        // Preview HTML vault item
        const prev = ev.target.closest("[data-vault-preview]");
        if (prev) {
          const item = state.vault.find(function (v) { return String(v.id) === prev.dataset.vaultPreview; });
          if (item) {
            document.getElementById("ta-preview-title").textContent = item.title;
            document.getElementById("ta-preview-frame").srcdoc = item.html_content || "<p style='padding:20px;font-family:sans-serif'>No HTML content.</p>";
            document.getElementById("ta-preview-modal").hidden = false;
            document.body.style.overflow = "hidden";
          }
          return;
        }

        // Toggle free demo on HTML vault
        const vf = ev.target.closest("[data-vault-free]");
        if (vf) {
          const makeFree = vf.dataset.val !== "1";
          await sbRest("/rest/v1/chapter_contents?id=eq." + encodeURIComponent(vf.dataset.vaultFree), {
            method: "PATCH",
            headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
            body: JSON.stringify({ is_free_demo: makeFree })
          });
          showToast(makeFree ? "Marked Free Demo" : "Locked for paid/offline-paid students");
          return await loadAllData();
        }

        // Deletes & toggles
        const delMap = [
          ["data-vault-del", "chapter_contents", "Chapter deleted"],
          ["data-batch-del", "offline_batches", "Batch deleted"],
          ["data-notice-del", "notices", "Notice deleted"],
          ["data-pdf-del", "study_materials", "PDF deleted"],
          ["data-vid-del", "lessons", "Video lesson deleted"],
          ["data-rev-del", "parent_reviews", "Review deleted"]
        ];
        const trUp = ev.target.closest("[data-tr-upload]");
        if (trUp) {
          prefillUpload(trUp.dataset.trUpload, {
            cls: trUp.dataset.trCls,
            board: trUp.dataset.trBoard,
            subject: trUp.dataset.trSubj,
            chNum: trUp.dataset.trCh,
            chName: trUp.dataset.trChname
          });
          return;
        }
        for (let i = 0; i < delMap.length; i++) {
          const btn = ev.target.closest("[" + delMap[i][0] + "]");
          if (btn) {
            if (!confirm("Delete this item?")) return;
            const id = btn.getAttribute(delMap[i][0]);
            await sbRest("/rest/v1/" + delMap[i][1] + "?id=eq." + encodeURIComponent(id), { method: "DELETE" });
            showToast(delMap[i][2]);
            return await loadAllData();
          }
        }

        const bt = ev.target.closest("[data-batch-toggle]");
        if (bt) {
          await sbRest("/rest/v1/offline_batches?id=eq." + encodeURIComponent(bt.dataset.batchToggle), {
            method: "PATCH", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ is_active: bt.dataset.val !== "1" })
          });
          showToast("Batch visibility updated");
          return await loadAllData();
        }

        const nt = ev.target.closest("[data-notice-toggle]");
        if (nt) {
          await sbRest("/rest/v1/notices?id=eq." + encodeURIComponent(nt.dataset.noticeToggle), {
            method: "PATCH", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ is_active: nt.dataset.val !== "1" })
          });
          showToast("Notice visibility updated");
          return await loadAllData();
        }

        const rt = ev.target.closest("[data-rev-toggle]");
        if (rt) {
          await sbRest("/rest/v1/parent_reviews?id=eq." + encodeURIComponent(rt.dataset.revToggle), {
            method: "PATCH", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ is_featured: rt.dataset.val !== "1" })
          });
          showToast("Review featured status updated");
          return await loadAllData();
        }
      } catch (err) {
        showToast("Action failed: " + (err && err.message || err), true);
      }
    });

    // Tracker filters
    const trCls = document.getElementById("tr-class-filter");
    const trSt = document.getElementById("tr-status-filter");
    const trSearch = document.getElementById("tr-search");
    if (trCls) trCls.addEventListener("change", function () { state.trackerClass = trCls.value || ""; renderTracker(); });
    if (trSt) trSt.addEventListener("change", function () { state.trackerStatus = trSt.value || ""; renderTracker(); });
    if (trSearch) trSearch.addEventListener("input", function () { state.trackerSearch = trSearch.value || ""; renderTracker(); });

    // HTML file picker -> auto-read into textarea & auto-generate professional Title + Description
    const vFile = document.getElementById("v-file");
    const vFileInfo = document.getElementById("v-file-info");
    const vAutoGenBtn = document.getElementById("v-auto-gen");
    function applyVaultAutoMeta(raw, fname, forceOverwrite) {
      if (!window.TTL_ADMIN_INLINE || !window.TTL_ADMIN_INLINE.extractMetadata) return;
      const meta = window.TTL_ADMIN_INLINE.extractMetadata(raw, fname);
      const tEl = document.getElementById("v-title");
      const dEl = document.getElementById("v-desc");
      const cEl = document.getElementById("v-ctype");
      const chEl = document.getElementById("v-chnum");
      if (tEl && (forceOverwrite || !tEl.value.trim())) tEl.value = meta.title;
      if (dEl && (forceOverwrite || !dEl.value.trim())) dEl.value = meta.description;
      if (cEl && (meta.content_type === "ppt" || meta.content_type === "notes")) cEl.value = meta.content_type;
      if (chEl && meta.chapter_num != null && (!chEl.value || chEl.value === "1" || forceOverwrite)) {
        chEl.value = String(meta.chapter_num);
      }
      if (vFileInfo) {
        vFileInfo.textContent = "✨ Auto-filled Title & Description" + (fname ? (" from " + fname) : "") + " — edit anytime!";
      }
      showToast("✨ Auto-generated Title & Description!");
    }
    if (vFile) {
      vFile.addEventListener("change", function () {
        const f = vFile.files && vFile.files[0];
        if (!f) { if (vFileInfo) vFileInfo.textContent = ""; return; }
        const reader = new FileReader();
        reader.onload = function () {
          const raw = String(reader.result || "");
          document.getElementById("v-html").value = raw;
          applyVaultAutoMeta(raw, f.name, true);
        };
        reader.readAsText(f, "utf-8");
      });
    }
    if (vAutoGenBtn) {
      vAutoGenBtn.addEventListener("click", function () {
        const raw = document.getElementById("v-html").value;
        const fname = (vFile && vFile.files && vFile.files[0]) ? vFile.files[0].name : "";
        if (!raw.trim() && !fname) {
          showToast("Upload a file or paste HTML first.", true);
          return;
        }
        applyVaultAutoMeta(raw, fname, true);
      });
    }

    // Upload HTML chapter
    document.getElementById("ta-vault-form").addEventListener("submit", async function (ev) {
      ev.preventDefault();
      try {
        await sbRest("/rest/v1/chapter_contents", {
          method: "POST",
          headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
          body: JSON.stringify({
            class_level: Number(document.getElementById("v-class").value),
            board: document.getElementById("v-board").value,
            subject: document.getElementById("v-subject").value.trim(),
            chapter_num: Number(document.getElementById("v-chnum").value),
            chapter_name: document.getElementById("v-chname").value.trim(),
            content_type: (document.getElementById("v-ctype") && document.getElementById("v-ctype").value) || "ppt",
            title: document.getElementById("v-title").value.trim(),
            description: document.getElementById("v-desc").value.trim() || null,
            html_content: document.getElementById("v-html").value,
            is_free_demo: document.getElementById("v-free").checked,
            teacher_only: document.getElementById("v-teacher").checked
          })
        });
        ev.target.reset();
        showToast("HTML chapter uploaded to Supabase!");
        await loadAllData();
      } catch (err) { showToast("Upload failed: " + err.message, true); }
    });

    // Add Batch
    document.getElementById("ta-batch-form").addEventListener("submit", async function (ev) {
      ev.preventDefault();
      try {
        await sbRest("/rest/v1/offline_batches", {
          method: "POST",
          headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
          body: JSON.stringify({
            batch_name: document.getElementById("b-name").value.trim(),
            class_level: Number(document.getElementById("b-class").value),
            board: document.getElementById("b-board").value,
            class_days: document.getElementById("b-days").value.trim(),
            class_time: document.getElementById("b-time").value.trim(),
            max_students: Number(document.getElementById("b-max").value) || 12,
            is_active: true,
            batch_mode: "offline"
          })
        });
        ev.target.reset();
        showToast("Batch added!");
        await loadAllData();
      } catch (err) { showToast("Failed: " + err.message, true); }
    });

    // Publish Notice
    document.getElementById("ta-notice-form").addEventListener("submit", async function (ev) {
      ev.preventDefault();
      try {
        await sbRest("/rest/v1/notices", {
          method: "POST",
          headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
          body: JSON.stringify({
            title: document.getElementById("n-title").value.trim(),
            notice_type: document.getElementById("n-type").value,
            message: document.getElementById("n-msg").value.trim(),
            is_active: true
          })
        });
        ev.target.reset();
        showToast("Notice published!");
        await loadAllData();
      } catch (err) { showToast("Failed: " + err.message, true); }
    });

    // Add PDF
    document.getElementById("ta-pdf-form").addEventListener("submit", async function (ev) {
      ev.preventDefault();
      try {
        await sbRest("/rest/v1/study_materials", {
          method: "POST",
          headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
          body: JSON.stringify({
            title: document.getElementById("p-title").value.trim(),
            material_type: (document.getElementById("p-type") && document.getElementById("p-type").value) || "notes",
            class_level: Number(document.getElementById("p-class").value) || 10,
            board: document.getElementById("p-board").value,
            subject: document.getElementById("p-subj").value.trim(),
            chapter: document.getElementById("p-ch").value.trim(),
            file_url: document.getElementById("p-url").value.trim(),
            is_public_free: document.getElementById("p-free").checked
          })
        });
        ev.target.reset();
        showToast("PDF added to library!");
        await loadAllData();
      } catch (err) { showToast("Failed: " + err.message, true); }
    });

    // Add Video Lesson (YouTube / Instagram / Cloudinary -> public.lessons)
    const vidForm = document.getElementById("ta-video-form");
    if (vidForm) {
      vidForm.addEventListener("submit", async function (ev) {
        ev.preventDefault();
        try {
          await sbRest("/rest/v1/lessons", {
            method: "POST",
            headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
            body: JSON.stringify({
              title: document.getElementById("vid-title").value.trim(),
              description: document.getElementById("vid-desc").value.trim() || null,
              class_level: Number(document.getElementById("vid-class").value) || 10,
              board: document.getElementById("vid-board").value,
              subject: document.getElementById("vid-subj").value.trim(),
              chapter: document.getElementById("vid-ch").value.trim(),
              exercise: document.getElementById("vid-ex").value.trim() || "Concept Visualization",
              video_source: document.getElementById("vid-source").value || "youtube",
              video_url: document.getElementById("vid-url").value.trim(),
              is_free_demo: document.getElementById("vid-free").checked
            })
          });
          ev.target.reset();
          showToast("Video lesson saved to Supabase!");
          await loadAllData();
        } catch (err) { showToast("Failed: " + err.message, true); }
      });
    }

    // Add Review
    document.getElementById("ta-review-form").addEventListener("submit", async function (ev) {
      ev.preventDefault();
      try {
        await sbRest("/rest/v1/parent_reviews", {
          method: "POST",
          headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
          body: JSON.stringify({
            parent_name: document.getElementById("r-name").value.trim(),
            student_class: document.getElementById("r-class").value.trim(),
            board: document.getElementById("r-board").value,
            rating: 5,
            review_text: document.getElementById("r-text").value.trim(),
            is_featured: document.getElementById("r-feat").checked
          })
        });
        ev.target.reset();
        showToast("Review saved!");
        await loadAllData();
      } catch (err) { showToast("Failed: " + err.message, true); }
    });

    // Student Profile Edit modal wiring
    const stuModal = document.getElementById("ta-student-modal");
    const stuForm = document.getElementById("ta-stu-form");
    function closeStuModal() {
      if (!stuModal) return;
      stuModal.hidden = true;
      document.body.style.overflow = "";
    }
    if (document.getElementById("ta-stu-close")) document.getElementById("ta-stu-close").addEventListener("click", closeStuModal);
    if (document.getElementById("ta-stu-cancel")) document.getElementById("ta-stu-cancel").addEventListener("click", closeStuModal);
    if (stuModal) stuModal.addEventListener("click", function (ev) { if (ev.target === stuModal) closeStuModal(); });
    if (stuForm) {
      stuForm.addEventListener("submit", async function (ev) {
        ev.preventDefault();
        const sid = document.getElementById("ta-stu-id").value;
        const msgEl = document.getElementById("ta-stu-msg");
        const saveBtn = document.getElementById("ta-stu-save");
        const modeVal = document.getElementById("ta-stu-mode").value === "Online" ? "Online" : "Offline";
        const untilVal = document.getElementById("ta-stu-until").value;
        const rawPhone = String(document.getElementById("ta-stu-phone").value || "").replace(/\D/g, "");
        const cleanPhone = rawPhone.length === 12 && rawPhone.startsWith("91") ? rawPhone.slice(2) : (rawPhone.length === 11 && rawPhone.startsWith("0") ? rawPhone.slice(1) : rawPhone);
        if (cleanPhone && cleanPhone.length !== 10) {
          msgEl.hidden = false; msgEl.className = "ttl-adm-msg err"; msgEl.textContent = "Phone must be 10 digits.";
          return;
        }
        saveBtn.disabled = true;
        msgEl.hidden = true;
        try {
          await sbRest("/rest/v1/profiles?id=eq." + encodeURIComponent(sid), {
            method: "PATCH",
            headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
            body: JSON.stringify({
              full_name: document.getElementById("ta-stu-name").value.trim(),
              phone: cleanPhone || null,
              class_level: Number(document.getElementById("ta-stu-class").value) || 9,
              board: document.getElementById("ta-stu-board").value,
              batch_mode: modeVal,
              student_category: modeVal.toLowerCase(),
              monthly_fee: Number(document.getElementById("ta-stu-fee").value) || 0,
              online_access_until: untilVal ? (untilVal + "T23:59:59Z") : null,
              status: document.getElementById("ta-stu-status").value || "Active",
              school_name: document.getElementById("ta-stu-school").value.trim() || null,
              guardian_name: document.getElementById("ta-stu-guardian").value.trim() || null,
              address: document.getElementById("ta-stu-address").value.trim() || null
            })
          });
          showToast("Student profile updated!");
          closeStuModal();
          await loadAllData();
        } catch (err) {
          msgEl.hidden = false;
          msgEl.className = "ttl-adm-msg err";
          msgEl.textContent = (err && err.message) || "Failed to save student.";
        } finally {
          saveBtn.disabled = false;
        }
      });
    }

    document.getElementById("ta-refresh-btn").addEventListener("click", loadAllData);
    document.getElementById("ta-preview-close").addEventListener("click", function () {
      document.getElementById("ta-preview-modal").hidden = true;
      document.getElementById("ta-preview-frame").srcdoc = "";
      document.body.style.overflow = "";
    });

    window.addEventListener("ttl:authchange", verifyAndLoad);
    verifyAndLoad();
  });
})();
