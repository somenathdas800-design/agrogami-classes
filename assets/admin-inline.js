/* ==========================================================================
   Time Tale Learning × Agragami Classes
   Verified Teacher / Admin Inline Content Manager (Upload · Edit · Delete)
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

  function isBn() {
    return window.TTL_I18N && window.TTL_I18N.getLang() === "bn";
  }

  function showMsg(txt, isErr) {
    if (!msgEl) return;
    msgEl.hidden = !txt;
    msgEl.textContent = txt || "";
    msgEl.className = "ttl-adm-msg " + (isErr ? "err" : "ok");
  }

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
            '<div class="ttl-adm-field"><label>Upload .html File (recommended)</label><input type="file" id="ttl-adm-file" accept=".html,.htm,text/html"><div class="ttl-adm-file-info" id="ttl-adm-file-info"></div></div>' +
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
    fileInput.addEventListener("change", function () {
      const f = fileInput.files && fileInput.files[0];
      if (!f) { pendingHtml = ""; fileInfoEl.textContent = ""; return; }
      const reader = new FileReader();
      reader.onload = function () {
        pendingHtml = String(reader.result || "");
        fileInfoEl.textContent = "✓ Loaded " + f.name + " (" + Math.round(pendingHtml.length / 1024) + " KB)";
      };
      reader.readAsText(f, "utf-8");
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
    const isTeacher = await window.TTL.verifyTeacherRole().catch(function () { return false; });
    if (!isTeacher) return;

    editingId = o.id || "";
    pendingHtml = "";
    onSavedCb = typeof o.onSaved === "function" ? o.onSaved : null;
    formEl.reset();
    fileInfoEl.textContent = "";
    showMsg("", false);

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
        ? "নতুন ফাইল আপলোড বা HTML পেস্ট না করলে আগের কন্টেন্ট অপরিবর্তিত থাকবে।"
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
      showMsg("Please fill Subject, Chapter Name, and Title.", true);
      return;
    }

    saveBtn.disabled = true;
    showMsg("Saving...", false);
    try {
      if (editingId) {
        await window.TTL.sbRest("/rest/v1/chapter_contents?id=eq." + encodeURIComponent(editingId), {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
          body: JSON.stringify(payload)
        });
        showMsg("✓ Updated successfully!", false);
      } else {
        await window.TTL.sbRest("/rest/v1/chapter_contents", {
          method: "POST",
          headers: { "Content-Type": "application/json", Prefer: "return=representation" },
          body: JSON.stringify(payload)
        });
        showMsg("✓ Uploaded successfully!", false);
      }
      if (onSavedCb) await onSavedCb();
      setTimeout(close, 500);
    } catch (err) {
      showMsg((err && err.message) || "Save failed. Verify Teacher login.", true);
    } finally {
      saveBtn.disabled = false;
    }
  }

  async function remove(id, title, onDeleted) {
    const isTeacher = await window.TTL.verifyTeacherRole().catch(function () { return false; });
    if (!isTeacher) return false;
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

  window.TTL_ADMIN_INLINE = { open: open, remove: remove, close: close };
})();
