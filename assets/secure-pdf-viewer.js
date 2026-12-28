/* ==========================================================================
   Time Tale Learning × Agragami Classes — Secure Animated PDF Slide Viewer
   - Uses PDF.js <canvas> rendering (no raw browser PDF download toolbar)
   - Animated slide transitions, progress bar, dots, touch swipe, Zoom,
     Slide View / Scroll Book View toggle, Auto-Play mode, Fullscreen
   - Protection: watermark, disabled right-click, blocked Ctrl+S / Ctrl+P
   - Admin Only: Verified Teacher Admin sees Download PDF & Raw Open buttons
   ========================================================================== */
(function () {
  "use strict";

  const PDFJS_CDN = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
  const PDFJS_WORKER = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

  let pdfjsPromise = null;
  let modalEl = null;
  let sidePrevBtn = null;
  let sideNextBtn = null;
  let toastTimer = null;

  const state = {
    isOpen: false,
    pdfDoc: null,
    pageNum: 1,
    totalPages: 0,
    zoom: 1,
    mode: "slide", // "slide" | "scroll"
    url: "",
    rawUrl: "",
    title: "",
    meta: "",
    isTeacher: false,
    userLabel: "",
    renderToken: 0,
    autoTimer: null,
    touchStartX: 0,
    touchStartY: 0
  };

  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (pdfjsPromise) return pdfjsPromise;
    pdfjsPromise = new Promise(function (resolve, reject) {
      const s = document.createElement("script");
      s.src = PDFJS_CDN;
      s.async = true;
      s.onload = function () {
        if (!window.pdfjsLib) return reject(new Error("PDF engine unavailable."));
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
        resolve(window.pdfjsLib);
      };
      s.onerror = function () {
        pdfjsPromise = null;
        reject(new Error("Could not load PDF renderer library."));
      };
      document.head.appendChild(s);
    });
    return pdfjsPromise;
  }

  function resolvePdfUrl(raw) {
    try {
      const u = new URL(String(raw || ""), window.location.href);
      // Same portal asset hosted on portal.timetalelearning.workers.dev -> relative path
      // so it works identically on local preview & live Cloudflare Workers with zero CORS!
      if (
        (u.hostname === "portal.timetalelearning.workers.dev" && u.pathname.indexOf("/downloads/") === 0) ||
        u.origin === window.location.origin
      ) {
        return u.pathname + u.search;
      }
      return u.href;
    } catch {
      return String(raw || "");
    }
  }

  function showProtectToast(msg) {
    let t = document.getElementById("spv-toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "spv-toast";
      t.className = "spv-toast";
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2200);
  }

  function watermarkHtml() {
    const line1 = "Time Tale Learning × Agragami Classes";
    const line2 = state.isTeacher ? "Teacher Admin Preview" : (state.userLabel ? ("Protected · " + state.userLabel) : "Protected Study Copy");
    let cells = "";
    for (let i = 0; i < 6; i++) {
      cells += "<span>" + esc(line1) + "<br>" + esc(line2) + "</span>";
    }
    return '<div class="spv-watermark" aria-hidden="true">' + cells + "</div>";
  }

  function esc(v) {
    if (window.TTL && window.TTL.esc) return window.TTL.esc(v);
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function ensureDom() {
    if (modalEl) return;

    modalEl = document.createElement("div");
    modalEl.id = "spv-modal";
    modalEl.className = "spv-backdrop";
    modalEl.hidden = true;
    modalEl.setAttribute("role", "dialog");
    modalEl.setAttribute("aria-modal", "true");
    modalEl.setAttribute("aria-labelledby", "spv-title");

    modalEl.innerHTML =
      '<div class="spv-head">' +
        '<div class="spv-title-wrap">' +
          '<div class="spv-meta-line">' +
            '<span class="spv-kicker" id="spv-meta">Class 10 · WBBSE</span>' +
            '<span class="spv-shield" id="spv-shield"><i class="fa-solid fa-shield-halved"></i> Protected Preview</span>' +
          '</div>' +
          '<h3 class="spv-title" id="spv-title">Study Notes</h3>' +
        '</div>' +
        '<div class="spv-head-actions">' +
          '<button type="button" class="spv-btn" id="spv-mode-btn" title="Switch Slide / Scroll view"><i class="fa-solid fa-book-open"></i> <span class="spv-btn-label" id="spv-mode-lbl">Scroll View</span></button>' +
          '<button type="button" class="spv-btn" id="spv-play-btn" title="Auto-play slides"><i class="fa-solid fa-play"></i> <span class="spv-btn-label" id="spv-play-lbl">Auto</span></button>' +
          '<button type="button" class="spv-btn" id="spv-fs-btn" title="Fullscreen"><i class="fa-solid fa-expand"></i></button>' +
          '<a class="spv-btn is-mint" id="spv-admin-dl" hidden download><i class="fa-solid fa-download"></i> <span class="spv-btn-label">Download</span></a>' +
          '<button type="button" class="spv-btn spv-close" id="spv-close-btn" aria-label="Close viewer">&times;</button>' +
        '</div>' +
      '</div>' +
      '<div class="spv-progress-track"><div class="spv-progress-fill" id="spv-progress"></div></div>' +
      '<div class="spv-stage is-slide-mode" id="spv-stage"></div>' +
      '<div class="spv-foot">' +
        '<div class="spv-nav-group">' +
          '<button type="button" class="spv-btn" id="spv-prev-btn"><i class="fa-solid fa-chevron-left"></i> <span class="spv-btn-label">Prev</span></button>' +
          '<span class="spv-page-indicator"><input type="number" min="1" value="1" id="spv-page-in" class="spv-page-input" aria-label="Page number"> / <span id="spv-total-lbl">0</span></span>' +
          '<button type="button" class="spv-btn" id="spv-next-btn"><span class="spv-btn-label">Next</span> <i class="fa-solid fa-chevron-right"></i></button>' +
        '</div>' +
        '<div class="spv-dots" id="spv-dots"></div>' +
        '<div class="spv-zoom-group">' +
          '<button type="button" class="spv-btn" id="spv-zoom-out" aria-label="Zoom out"><i class="fa-solid fa-magnifying-glass-minus"></i></button>' +
          '<span class="spv-zoom-pct" id="spv-zoom-lbl">100%</span>' +
          '<button type="button" class="spv-btn" id="spv-zoom-in" aria-label="Zoom in"><i class="fa-solid fa-magnifying-glass-plus"></i></button>' +
        '</div>' +
      '</div>';

    sidePrevBtn = document.createElement("button");
    sidePrevBtn.type = "button";
    sidePrevBtn.className = "spv-side-nav spv-side-prev";
    sidePrevBtn.hidden = true;
    sidePrevBtn.setAttribute("aria-label", "Previous page");
    sidePrevBtn.innerHTML = '<i class="fa-solid fa-chevron-left"></i>';

    sideNextBtn = document.createElement("button");
    sideNextBtn.type = "button";
    sideNextBtn.className = "spv-side-nav spv-side-next";
    sideNextBtn.hidden = true;
    sideNextBtn.setAttribute("aria-label", "Next page");
    sideNextBtn.innerHTML = '<i class="fa-solid fa-chevron-right"></i>';

    document.body.appendChild(modalEl);
    document.body.appendChild(sidePrevBtn);
    document.body.appendChild(sideNextBtn);

    // Block right-click & drag-save inside viewer for non-admins
    modalEl.addEventListener("contextmenu", function (ev) {
      if (!state.isTeacher) {
        ev.preventDefault();
        showProtectToast("Protected view — Download is available to Teacher Admin only.");
      }
    });
    modalEl.addEventListener("dragstart", function (ev) {
      if (!state.isTeacher) ev.preventDefault();
    });

    // Controls
    document.getElementById("spv-close-btn").addEventListener("click", close);
    document.getElementById("spv-prev-btn").addEventListener("click", function () { go(-1); });
    document.getElementById("spv-next-btn").addEventListener("click", function () { go(1); });
    sidePrevBtn.addEventListener("click", function () { go(-1); });
    sideNextBtn.addEventListener("click", function () { go(1); });

    document.getElementById("spv-page-in").addEventListener("change", function (ev) {
      const n = parseInt(ev.target.value, 10);
      if (!isNaN(n)) goToPage(n, n >= state.pageNum ? "next" : "prev");
    });

    document.getElementById("spv-zoom-in").addEventListener("click", function () {
      state.zoom = Math.min(2.2, Math.round((state.zoom + 0.2) * 10) / 10);
      renderCurrentView("none");
    });
    document.getElementById("spv-zoom-out").addEventListener("click", function () {
      state.zoom = Math.max(0.6, Math.round((state.zoom - 0.2) * 10) / 10);
      renderCurrentView("none");
    });

    document.getElementById("spv-mode-btn").addEventListener("click", function () {
      stopAuto();
      state.mode = state.mode === "slide" ? "scroll" : "slide";
      updateControls();
      renderCurrentView("none");
    });

    document.getElementById("spv-play-btn").addEventListener("click", function () {
      if (state.autoTimer) stopAuto();
      else startAuto();
    });

    document.getElementById("spv-fs-btn").addEventListener("click", function () {
      if (!document.fullscreenElement) {
        if (modalEl.requestFullscreen) modalEl.requestFullscreen().catch(function () {});
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      }
    });

    // Touch swipe navigation in slide mode
    const stage = document.getElementById("spv-stage");
    stage.addEventListener("touchstart", function (ev) {
      if (state.mode !== "slide" || !ev.touches.length) return;
      state.touchStartX = ev.touches[0].clientX;
      state.touchStartY = ev.touches[0].clientY;
    }, { passive: true });
    stage.addEventListener("touchend", function (ev) {
      if (state.mode !== "slide" || !ev.changedTouches.length) return;
      const dx = ev.changedTouches[0].clientX - state.touchStartX;
      const dy = ev.changedTouches[0].clientY - state.touchStartY;
      if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        go(dx < 0 ? 1 : -1);
      }
    }, { passive: true });

    // Keyboard shortcuts + Save/Print block while viewer open
    document.addEventListener("keydown", function (ev) {
      if (!state.isOpen) return;
      const key = ev.key;
      const mod = ev.ctrlKey || ev.metaKey;
      if (!state.isTeacher && mod && /^[spu]$/i.test(key)) {
        ev.preventDefault();
        showProtectToast("Protected PDF — Saving & printing are disabled for students.");
        return;
      }
      if (key === "Escape") { close(); return; }
      if (document.activeElement && document.activeElement.id === "spv-page-in") return;
      if (state.mode === "slide") {
        if (key === "ArrowRight" || key === "PageDown" || key === " ") {
          ev.preventDefault();
          go(1);
        } else if (key === "ArrowLeft" || key === "PageUp") {
          ev.preventDefault();
          go(-1);
        } else if (key === "Home") {
          ev.preventDefault();
          goToPage(1, "prev");
        } else if (key === "End") {
          ev.preventDefault();
          goToPage(state.totalPages, "next");
        }
      }
    });
  }

  function startAuto() {
    if (state.mode !== "slide") {
      state.mode = "slide";
      renderCurrentView("none");
    }
    state.autoTimer = setInterval(function () {
      if (!state.isOpen || !state.totalPages) return stopAuto();
      if (state.pageNum >= state.totalPages) goToPage(1, "next");
      else go(1);
    }, 5000);
    updateControls();
  }

  function stopAuto() {
    if (state.autoTimer) {
      clearInterval(state.autoTimer);
      state.autoTimer = null;
    }
    updateControls();
  }

  function updateControls() {
    if (!modalEl) return;
    const isSlide = state.mode === "slide";
    const stage = document.getElementById("spv-stage");
    stage.classList.toggle("is-slide-mode", isSlide);

    const prevBtn = document.getElementById("spv-prev-btn");
    const nextBtn = document.getElementById("spv-next-btn");
    prevBtn.disabled = !isSlide || state.pageNum <= 1;
    nextBtn.disabled = !isSlide || state.pageNum >= state.totalPages;

    sidePrevBtn.hidden = !state.isOpen || !isSlide || state.totalPages <= 1;
    sideNextBtn.hidden = !state.isOpen || !isSlide || state.totalPages <= 1;
    sidePrevBtn.disabled = state.pageNum <= 1;
    sideNextBtn.disabled = state.pageNum >= state.totalPages;

    const pIn = document.getElementById("spv-page-in");
    pIn.value = String(state.pageNum || 1);
    pIn.max = String(state.totalPages || 1);
    document.getElementById("spv-total-lbl").textContent = String(state.totalPages || 0);
    document.getElementById("spv-zoom-lbl").textContent = Math.round(state.zoom * 100) + "%";

    const pct = state.totalPages ? Math.round((state.pageNum / state.totalPages) * 100) : 0;
    document.getElementById("spv-progress").style.width = (isSlide ? pct : 100) + "%";

    const modeBtn = document.getElementById("spv-mode-btn");
    const modeLbl = document.getElementById("spv-mode-lbl");
    modeBtn.classList.toggle("is-active", !isSlide);
    modeLbl.textContent = isSlide ? "Scroll View" : "Slide View";

    const playBtn = document.getElementById("spv-play-btn");
    const playLbl = document.getElementById("spv-play-lbl");
    playBtn.classList.toggle("is-active", Boolean(state.autoTimer));
    playBtn.querySelector("i").className = state.autoTimer ? "fa-solid fa-pause" : "fa-solid fa-play";
    playLbl.textContent = state.autoTimer ? "Pause" : "Auto";

    // Build page dots (up to 16 dots cleanly)
    const dotsEl = document.getElementById("spv-dots");
    if (state.totalPages > 1 && state.totalPages <= 18 && isSlide) {
      let html = "";
      for (let i = 1; i <= state.totalPages; i++) {
        html += '<button type="button" class="spv-dot' + (i === state.pageNum ? " is-active" : "") + '" data-spv-dot="' + i + '" aria-label="Go to page ' + i + '"></button>';
      }
      dotsEl.innerHTML = html;
      dotsEl.querySelectorAll("[data-spv-dot]").forEach(function (b) {
        b.addEventListener("click", function () {
          const target = Number(b.getAttribute("data-spv-dot"));
          goToPage(target, target >= state.pageNum ? "next" : "prev");
        });
      });
    } else {
      dotsEl.innerHTML = "";
    }
  }

  function renderPageToShell(pageNum, animDir, token) {
    return state.pdfDoc.getPage(pageNum).then(function (page) {
      if (token !== state.renderToken) return null;
      const stage = document.getElementById("spv-stage");
      const availW = Math.max(280, stage.clientWidth - (window.innerWidth > 720 ? 128 : 20));
      const baseVp = page.getViewport({ scale: 1 });
      const fitScale = Math.min(availW / baseVp.width, 1.45);
      const scale = Math.max(0.45, fitScale * state.zoom);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vp = page.getViewport({ scale: scale });

      const shell = document.createElement("div");
      shell.className = "spv-page-shell" + (animDir === "next" ? " anim-next" : (animDir === "prev" ? " anim-prev" : ""));
      shell.style.width = Math.round(vp.width) + "px";

      const canvas = document.createElement("canvas");
      canvas.className = "spv-canvas";
      canvas.width = Math.round(vp.width * dpr);
      canvas.height = Math.round(vp.height * dpr);
      canvas.style.width = Math.round(vp.width) + "px";
      canvas.style.height = Math.round(vp.height) + "px";

      const ctx = canvas.getContext("2d", { alpha: false });
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      shell.appendChild(canvas);
      shell.insertAdjacentHTML("beforeend", watermarkHtml());
      if (state.mode === "scroll") {
        shell.insertAdjacentHTML("beforeend", '<span class="spv-page-tag">Page ' + pageNum + " / " + state.totalPages + "</span>");
      }

      return page.render({ canvasContext: ctx, viewport: vp }).promise.then(function () {
        if (token !== state.renderToken) return null;
        return shell;
      });
    });
  }

  function renderCurrentView(animDir) {
    if (!state.pdfDoc) return;
    const token = ++state.renderToken;
    const stage = document.getElementById("spv-stage");
    updateControls();

    if (state.mode === "slide") {
      renderPageToShell(state.pageNum, animDir, token).then(function (shell) {
        if (!shell || token !== state.renderToken) return;
        stage.innerHTML = "";
        stage.appendChild(shell);
        stage.scrollTop = 0;
      }).catch(function (err) {
        if (token !== state.renderToken) return;
        showError("Could not render page: " + (err && err.message || err));
      });
    } else {
      stage.innerHTML = '<div class="spv-status"><div class="spv-spinner"></div><h4>Rendering ' + state.totalPages + ' pages...</h4><p>Preparing protected scroll-book view.</p></div>';
      const frag = document.createDocumentFragment();
      let chain = Promise.resolve();
      for (let p = 1; p <= state.totalPages; p++) {
        (function (pn) {
          chain = chain.then(function () {
            if (token !== state.renderToken) return;
            return renderPageToShell(pn, "none", token).then(function (shell) {
              if (shell && token === state.renderToken) frag.appendChild(shell);
            });
          });
        })(p);
      }
      chain.then(function () {
        if (token !== state.renderToken) return;
        stage.innerHTML = "";
        stage.appendChild(frag);
        stage.scrollTop = 0;
      });
    }
  }

  function showError(msg) {
    const stage = document.getElementById("spv-stage");
    const adminBtn = state.isTeacher && state.rawUrl
      ? '<a class="spv-btn is-mint" href="' + esc(state.rawUrl) + '" target="_blank" rel="noopener" download><i class="fa-solid fa-download"></i> Download PDF (Admin)</a>'
      : "";
    stage.innerHTML =
      '<div class="spv-status">' +
        '<div style="font-size:34px;color:#fde68a;"><i class="fa-solid fa-triangle-exclamation"></i></div>' +
        '<h4>Preview Unavailable</h4>' +
        '<p>' + esc(msg) + '</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">' +
          '<button type="button" class="spv-btn" id="spv-retry-btn"><i class="fa-solid fa-rotate"></i> Retry</button>' +
          adminBtn +
        '</div>' +
      '</div>';
    const rb = document.getElementById("spv-retry-btn");
    if (rb) {
      rb.addEventListener("click", function () {
        open({ url: state.rawUrl, title: state.title, meta: state.meta, isTeacher: state.isTeacher, userEmail: state.userLabel });
      });
    }
  }

  function go(delta) {
    goToPage(state.pageNum + delta, delta >= 0 ? "next" : "prev");
  }

  function goToPage(n, dir) {
    if (!state.totalPages) return;
    const clamped = Math.max(1, Math.min(state.totalPages, n));
    if (clamped === state.pageNum && state.mode === "slide") return;
    state.pageNum = clamped;
    renderCurrentView(dir || "next");
  }

  async function open(opts) {
    ensureDom();
    stopAuto();
    const o = opts || {};
    state.isOpen = true;
    state.rawUrl = String(o.url || "");
    state.url = resolvePdfUrl(state.rawUrl);
    state.title = String(o.title || "Protected Study Notes");
    state.meta = String(o.meta || "Time Tale Learning · Protected Notes");
    state.isTeacher = Boolean(o.isTeacher);
    state.userLabel = String(o.userEmail || "");
    state.pageNum = 1;
    state.totalPages = 0;
    state.zoom = 1;
    state.mode = "slide";
    state.pdfDoc = null;
    state.renderToken++;

    document.getElementById("spv-title").textContent = state.title;
    document.getElementById("spv-meta").textContent = state.meta;

    const shield = document.getElementById("spv-shield");
    const dlBtn = document.getElementById("spv-admin-dl");
    if (state.isTeacher) {
      shield.className = "spv-shield is-admin";
      shield.innerHTML = '<i class="fa-solid fa-shield-check"></i> Teacher Admin · Download Unlocked';
      dlBtn.hidden = false;
      dlBtn.style.display = "inline-flex";
      dlBtn.href = state.url || state.rawUrl;
      dlBtn.setAttribute("download", state.url.split("/").pop() || "notes.pdf");
    } else {
      shield.className = "spv-shield";
      shield.innerHTML = '<i class="fa-solid fa-shield-halved"></i> Protected Preview · No Download';
      dlBtn.hidden = true;
      dlBtn.style.display = "none";
      dlBtn.removeAttribute("href");
      dlBtn.removeAttribute("download");
    }

    modalEl.hidden = false;
    document.body.style.overflow = "hidden";
    updateControls();

    const stage = document.getElementById("spv-stage");
    stage.innerHTML =
      '<div class="spv-status">' +
        '<div class="spv-spinner"></div>' +
        '<h4>Opening Animated Study Book...</h4>' +
        '<p>Rendering secure slide preview for smooth reading on mobile &amp; desktop.</p>' +
      '</div>';

    try {
      const pdfjsLib = await loadPdfJs();
      const loadingTask = pdfjsLib.getDocument({ url: state.url, withCredentials: false });
      const pdf = await loadingTask.promise;
      if (!state.isOpen) return;
      state.pdfDoc = pdf;
      state.totalPages = pdf.numPages || 0;
      renderCurrentView("next");
    } catch (err) {
      if (!state.isOpen) return;
      showError("Could not open this document in the protected slide viewer. " + (err && err.message || ""));
    }
  }

  function close() {
    stopAuto();
    state.isOpen = false;
    state.renderToken++;
    state.pdfDoc = null;
    if (modalEl) modalEl.hidden = true;
    if (sidePrevBtn) sidePrevBtn.hidden = true;
    if (sideNextBtn) sideNextBtn.hidden = true;
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(function () {});
    }
    document.body.style.overflow = "";
  }

  window.TTL_PDF_VIEWER = { open: open, close: close };
})();
