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
    reviews: [],
    careers: [],
    teacherProfile: null
  };

  function setActiveTab(name) {
    document.querySelectorAll("[data-ta-tab]").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-ta-tab") === name);
    });
    document.querySelectorAll("[data-ta-pane]").forEach(function (p) {
      p.hidden = p.getAttribute("data-ta-pane") !== name;
    });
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
  }

  async function loadAllData() {
    try {
      const results = await Promise.all([
        sbRest("/rest/v1/profiles?select=id,full_name,email,phone,role,student_code,class_level,board,batch_mode,status,monthly_fee,online_access_until,online_fee_status&order=created_at.desc"),
        sbRest("/rest/v1/fee_payments?select=id,student_id,billing_month,amount,status,paid_at&order=billing_month.desc"),
        sbRest("/rest/v1/demo_bookings?select=id,tracking_code,student_name,guardian_name,class_level,board,phone,mode,status,created_at&order=created_at.desc"),
        sbRest("/rest/v1/chapter_contents?select=id,class_level,board,subject,chapter_num,chapter_name,title,description,is_free_demo,teacher_only,html_content,created_at&order=class_level.asc,chapter_num.asc,created_at.desc"),
        sbRest("/rest/v1/offline_batches?select=id,batch_name,class_level,board,class_days,class_time,max_students,is_active&order=class_level.asc"),
        sbRest("/rest/v1/notices?select=id,notice_type,title,message,is_active,created_at&order=created_at.desc"),
        sbRest("/rest/v1/study_materials?select=id,title,class_level,board,subject,chapter,file_url,is_public_free,created_at&order=class_level.asc,created_at.desc"),
        sbRest("/rest/v1/parent_reviews?select=id,parent_name,student_class,board,rating,review_text,is_featured,created_at&order=created_at.desc"),
        sbRest("/rest/v1/teacher_applications?select=id,ref_code,full_name,phone,email,city,preferred_mode,qualification,subjects,classes_range,boards,experience,cv_storage_path,cv_link,note,status,created_at&order=created_at.desc").catch(function () { return []; })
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
      renderAll();
    } catch (err) {
      showToast("Error loading data: " + (err && err.message || err), true);
    }
  }

  function renderAll() {
    renderKPIs();
    renderAdmissions();
    renderStudents();
    renderVault();
    renderBatches();
    renderNotices();
    renderPdfs();
    renderReviews();
    renderCareers();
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
    const cards = [
      ["fa-solid fa-users", students.length, "Total Students"],
      ["fa-solid fa-circle-check", paidThisMonth, "Fee Paid (" + state.month + ")"],
      ["fa-solid fa-user-clock", pendingLeads, "Pending Demo Leads"],
      ["fa-solid fa-seedling", newCareers, "New Teacher CVs"],
      ["fa-solid fa-code", state.vault.length, "HTML Chapter Notes"],
      ["fa-solid fa-file-pdf", state.pdfs.length, "PDF Notes & PYQs"],
      ["fa-solid fa-school", state.batches.filter(function (b) { return b.is_active; }).length, "Active Batches"],
      ["fa-solid fa-bullhorn", state.notices.filter(function (n) { return n.is_active; }).length, "Active Notices"],
      ["fa-solid fa-star", state.reviews.length, "Parent Reviews"]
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
      return '<tr>' +
        '<td><strong>' + esc(s.full_name || "Unnamed") + '</strong><br><small>' + esc(s.student_code || s.role) + '</small></td>' +
        '<td>' + esc(s.batch_mode || "offline") + ' · Class ' + esc(s.class_level || "—") + ' (' + esc(s.board || "—") + ')</td>' +
        '<td>' + esc(s.phone || "—") + '<br><small>' + esc(s.email || "") + '</small></td>' +
        '<td><span class="ta-pill ' + (isPaid ? 'ta-pill-ok' : 'ta-pill-warn') + '">' + (isPaid ? 'Paid' : 'Pending') + '</span></td>' +
        '<td>' + esc(access) + '</td>' +
        '<td><div class="ta-row-actions">' +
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

        // Extend online access +30 days
        const ext = ev.target.closest("[data-extend-online]");
        if (ext) {
          const d = new Date();
          d.setDate(d.getDate() + 30);
          await sbRest("/rest/v1/profiles?id=eq." + encodeURIComponent(ext.dataset.extendOnline), {
            method: "PATCH",
            headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
            body: JSON.stringify({ online_access_until: d.toISOString(), online_fee_status: "Paid" })
          });
          showToast("Online access extended +30 days!");
          return await loadAllData();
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
          ["data-rev-del", "parent_reviews", "Review deleted"]
        ];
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

    // HTML file picker -> auto-read into textarea
    const vFile = document.getElementById("v-file");
    if (vFile) {
      vFile.addEventListener("change", function () {
        const f = vFile.files && vFile.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = function () { document.getElementById("v-html").value = String(reader.result || ""); };
        reader.readAsText(f);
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
