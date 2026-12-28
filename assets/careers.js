/* ==========================================================================
   Time Tale Learning × Agragami Classes — Grow With Us CV Submission
   Uploads CVs to private Supabase Storage (`teacher-cvs`) and records
   applications via `submit_teacher_application` RPC.
   ========================================================================== */
(function () {
  "use strict";

  const CFG = window.TTL_CONFIG || {};
  const MAX_BYTES = 5 * 1024 * 1024;
  const ALLOWED_EXT = [".pdf", ".doc", ".docx"];

  function init() {
    const form = document.getElementById("career-apply-form");
    if (!form) return;

    const subjectsGroup = document.getElementById("car-subjects-group");
    const boardsGroup = document.getElementById("car-boards-group");
    const dropzone = document.getElementById("car-dropzone");
    const fileInput = document.getElementById("car-cv-file");
    const filePreview = document.getElementById("car-file-preview");
    const linkInput = document.getElementById("car-cv-link");
    const submitBtn = document.getElementById("car-submit-btn");
    const msgEl = document.getElementById("career-form-msg");
    const okCard = document.getElementById("career-success-card");

    let pickedFile = null;

    function showErr(text) {
      msgEl.className = "ttl-car-msg is-err";
      msgEl.textContent = text;
    }

    function clearMsg() {
      msgEl.className = "ttl-car-msg";
      msgEl.textContent = "";
    }

    function formatSize(bytes) {
      if (bytes < 1024) return bytes + " B";
      if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
      return (bytes / (1024 * 1024)).toFixed(2) + " MB";
    }

    function renderFilePreview() {
      if (!pickedFile) {
        filePreview.style.display = "none";
        filePreview.innerHTML = "";
        return;
      }
      filePreview.style.display = "block";
      filePreview.innerHTML = "";
      const pill = document.createElement("span");
      pill.className = "ttl-car-file-picked";
      const ico = document.createElement("i");
      ico.className = "fa-solid fa-file-check";
      const txt = document.createElement("span");
      txt.textContent = pickedFile.name + " (" + formatSize(pickedFile.size) + ")";
      const rm = document.createElement("button");
      rm.type = "button";
      rm.setAttribute("aria-label", "Remove CV file");
      rm.style.cssText = "background:none;border:0;color:#8c1d1d;cursor:pointer;font-weight:700;padding:0 2px;";
      rm.textContent = "×";
      rm.addEventListener("click", function () {
        pickedFile = null;
        fileInput.value = "";
        renderFilePreview();
      });
      pill.appendChild(ico);
      pill.appendChild(txt);
      pill.appendChild(rm);
      filePreview.appendChild(pill);
    }

    function handleFile(file) {
      if (!file) return;
      clearMsg();
      const lower = (file.name || "").toLowerCase();
      const okExt = ALLOWED_EXT.some(function (ext) { return lower.endsWith(ext); });
      if (!okExt) {
        pickedFile = null;
        fileInput.value = "";
        renderFilePreview();
        showErr("Please upload a PDF, DOC, or DOCX resume file.");
        return;
      }
      if (file.size > MAX_BYTES) {
        pickedFile = null;
        fileInput.value = "";
        renderFilePreview();
        showErr("Your CV file must be 5 MB or smaller.");
        return;
      }
      pickedFile = file;
      renderFilePreview();
    }

    if (subjectsGroup) {
      subjectsGroup.addEventListener("click", function (ev) {
        const btn = ev.target.closest(".ttl-car-chip-btn");
        if (!btn) return;
        btn.classList.toggle("is-active");
      });
    }

    if (boardsGroup) {
      boardsGroup.addEventListener("click", function (ev) {
        const btn = ev.target.closest(".ttl-car-chip-btn");
        if (!btn) return;
        btn.classList.toggle("is-active");
      });
    }

    if (fileInput) {
      fileInput.addEventListener("change", function () {
        handleFile(fileInput.files && fileInput.files[0]);
      });
    }

    if (dropzone) {
      ["dragenter", "dragover"].forEach(function (name) {
        dropzone.addEventListener(name, function (ev) {
          ev.preventDefault();
          dropzone.classList.add("is-drag");
        });
      });
      ["dragleave", "drop"].forEach(function (name) {
        dropzone.addEventListener(name, function (ev) {
          ev.preventDefault();
          dropzone.classList.remove("is-drag");
        });
      });
      dropzone.addEventListener("drop", function (ev) {
        const f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
        if (f) handleFile(f);
      });
    }

    async function uploadCv(file) {
      const cleanName = (file.name || "cv.pdf").replace(/[^a-zA-Z0-9._-]/g, "_").slice(-60);
      const path = "cv/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "-" + cleanName;
      const mime = file.type || (cleanName.toLowerCase().endsWith(".pdf") ? "application/pdf" : "application/octet-stream");

      const res = await fetch(CFG.SUPABASE_URL + "/storage/v1/object/teacher-cvs/" + path, {
        method: "POST",
        headers: {
          apikey: CFG.SUPABASE_PUBLISHABLE_KEY,
          Authorization: "Bearer " + CFG.SUPABASE_PUBLISHABLE_KEY,
          "Content-Type": mime,
          "x-upsert": "false"
        },
        body: file
      });
      if (!res.ok) {
        const txt = await res.text().catch(function () { return ""; });
        throw new Error("Could not upload CV file (" + res.status + "). " + (txt.slice(0, 120) || "You can also paste a Google Drive resume link."));
      }
      return path;
    }

    form.addEventListener("submit", async function (ev) {
      ev.preventDefault();
      clearMsg();

      const full_name = (form.full_name.value || "").trim();
      const phone = (form.phone.value || "").trim();
      const email = (form.email.value || "").trim();
      const city = (form.city.value || "").trim();
      const preferred_mode = form.preferred_mode.value || "Remote";
      const qualification = (form.qualification.value || "").trim();
      const classes_range = form.classes_range.value || "Class 1–10";
      const experience = form.experience.value || "";
      const cv_link = (linkInput.value || "").trim();
      const note = (form.note.value || "").trim();

      const subjects = Array.from(subjectsGroup.querySelectorAll(".ttl-car-chip-btn.is-active"))
        .map(function (b) { return b.getAttribute("data-subject"); })
        .filter(Boolean)
        .join(", ");
      const boards = Array.from(boardsGroup.querySelectorAll(".ttl-car-chip-btn.is-active"))
        .map(function (b) { return b.getAttribute("data-board"); })
        .filter(Boolean)
        .join(", ") || "WBBSE, CBSE, ICSE";

      if (full_name.length < 2) return showErr("Please enter your full name.");
      if (phone.replace(/\D/g, "").length < 10) return showErr("Please enter a valid 10-digit phone or WhatsApp number.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showErr("Please enter a valid email address.");
      if (city.length < 2) return showErr("Please enter your city or district.");
      if (qualification.length < 2) return showErr("Please enter your highest qualification.");
      if (!subjects) return showErr("Please select at least one subject you can teach.");
      if (!pickedFile && !cv_link) return showErr("Please upload your CV file (PDF/DOC/DOCX) or paste a resume link.");
      if (cv_link && !/^https?:\/\//i.test(cv_link)) return showErr("Resume link must start with https:// or http://");

      const prevHtml = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...';

      try {
        let cv_storage_path = null;
        if (pickedFile) {
          submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Uploading CV...';
          cv_storage_path = await uploadCv(pickedFile);
        }

        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving application...';
        const res = await fetch(CFG.SUPABASE_URL + "/rest/v1/rpc/submit_teacher_application", {
          method: "POST",
          headers: {
            apikey: CFG.SUPABASE_PUBLISHABLE_KEY,
            Authorization: "Bearer " + CFG.SUPABASE_PUBLISHABLE_KEY,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            p_full_name: full_name,
            p_phone: phone,
            p_email: email,
            p_city: city,
            p_preferred_mode: preferred_mode,
            p_qualification: qualification,
            p_subjects: subjects,
            p_classes_range: classes_range,
            p_boards: boards,
            p_experience: experience,
            p_cv_storage_path: cv_storage_path,
            p_cv_link: cv_link || null,
            p_note: note
          })
        });

        const payload = await res.json().catch(function () { return null; });
        if (!res.ok) {
          throw new Error((payload && (payload.message || payload.hint)) || "Could not submit your application right now.");
        }

        const refCode = (payload && payload.ref_code) || "TTL-TCH";
        const isDup = Boolean(payload && payload.duplicate);

        document.getElementById("car-ok-title").textContent = isDup
          ? "We Already Have Your Application!"
          : "Application Received!";
        document.getElementById("car-ok-sub").textContent = isDup
          ? "It looks like you applied recently with this phone or email. Our hiring team already has your profile under this reference ID:"
          : "Thank you for applying to grow with Time Tale Learning × Agragami Classes. Our academic team will review your CV and share your easy concept screening link on WhatsApp / Email.";
        document.getElementById("car-ok-ref").textContent = refCode;

        const waMsg = "Hello Time Tale Learning, I submitted my Educator Application under Grow With Us.\nName: " + full_name + "\nCity: " + city + " (" + preferred_mode + ")\nSubjects: " + subjects + "\nRef ID: " + refCode;
        const phoneRaw = CFG.PHONE_RAW || "918620083601";
        document.getElementById("car-ok-wa").href = "https://wa.me/" + phoneRaw + "?text=" + encodeURIComponent(waMsg);

        form.style.display = "none";
        okCard.style.display = "grid";
        okCard.scrollIntoView({ behavior: "smooth", block: "center" });
      } catch (err) {
        showErr((err && err.message) || "Submission failed. Please try again or reach us on WhatsApp.");
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = prevHtml;
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
