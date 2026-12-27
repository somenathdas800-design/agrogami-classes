/* ==========================================================================
   Time Tale Learning — Unique 3D Perspective Hero Slider & Micro-FX
   Features:
     - 3D deck transitions (is-prev / is-active / is-next)
     - Play / Pause toggle + animated dot/topic progress bars
     - Pointer-driven 3D tilt parallax on active visual frame
     - Native mobile touch swipe + keyboard arrow navigation
     - Scroll progress hairline & cursor spotlight rim on Hub cards
   ========================================================================== */
(function () {
  function initScrollRail() {
    let rail = document.querySelector(".ttl-scroll-rail");
    if (!rail) {
      rail = document.createElement("div");
      rail.className = "ttl-scroll-rail";
      rail.setAttribute("aria-hidden", "true");
      document.body.appendChild(rail);
    }
    let ticking = false;
    function update() {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.max(0, Math.min(1, window.scrollY / max));
      rail.style.transform = "scaleX(" + pct.toFixed(4) + ")";
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }

  function initHubSpotlights() {
    const cards = Array.prototype.slice.call(document.querySelectorAll(".ttl-hub-card"));
    if (!cards.length) return;
    cards.forEach(function (card) {
      card.addEventListener("pointermove", function (ev) {
        if (ev.pointerType === "touch") return;
        const r = card.getBoundingClientRect();
        const x = ((ev.clientX - r.left) / r.width) * 100;
        const y = ((ev.clientY - r.top) / r.height) * 100;
        card.style.setProperty("--mx", x.toFixed(1) + "%");
        card.style.setProperty("--my", y.toFixed(1) + "%");
      });
    });
  }

  function initHeroSlider() {
    const shell = document.getElementById("ttl-hero-slider");
    if (!shell) return;
    const slides = Array.prototype.slice.call(shell.querySelectorAll(".ttl-slide"));
    const dots = Array.prototype.slice.call(shell.querySelectorAll(".ttl-slider-dot"));
    const prevBtn = document.getElementById("ttl-slide-prev");
    const nextBtn = document.getElementById("ttl-slide-next");
    const pauseBtn = document.getElementById("ttl-slide-pause");
    const counter = document.getElementById("ttl-slide-counter");
    if (!slides.length) return;

    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const DURATION = 5800;
    let index = 0;
    let timer = null;
    let hoverPaused = false;
    let userPaused = reduce;

    function pad(n) { return n < 10 ? "0" + n : String(n); }

    function syncPauseUI() {
      const paused = hoverPaused || userPaused;
      shell.classList.toggle("is-paused", paused);
      if (pauseBtn) {
        pauseBtn.innerHTML = userPaused ? '<i class="fa-solid fa-play"></i>' : '<i class="fa-solid fa-pause"></i>';
        pauseBtn.setAttribute("aria-label", userPaused ? "Play slides" : "Pause slides");
        pauseBtn.setAttribute("aria-pressed", userPaused ? "true" : "false");
      }
    }

    function show(nextIdx) {
      index = (nextIdx + slides.length) % slides.length;
      const prevIdx = (index - 1 + slides.length) % slides.length;
      const followingIdx = (index + 1) % slides.length;

      slides.forEach(function (s, i) {
        const active = i === index;
        const isPrev = !active && i === prevIdx;
        const isNext = !active && i === followingIdx;
        s.classList.toggle("is-active", active);
        s.classList.toggle("is-prev", isPrev);
        s.classList.toggle("is-next", isNext);
        s.setAttribute("aria-hidden", active ? "false" : "true");

        // Reset 3D tilt when switching away
        const frame = s.querySelector(".ttl-slide-frame");
        if (frame && !active) {
          frame.style.setProperty("--rx", "0deg");
          frame.style.setProperty("--ry", "0deg");
        }
      });

      dots.forEach(function (d, i) {
        const active = i === index;
        d.classList.toggle("is-active", active);
        d.setAttribute("aria-selected", active ? "true" : "false");
        const fill = d.querySelector(".ttl-slider-dot-fill");
        if (fill) {
          fill.style.animation = "none";
          void fill.offsetWidth;
          fill.style.animation = "";
        }
      });

      if (counter) {
        counter.textContent = pad(index + 1) + " / " + pad(slides.length);
      }
      schedule();
    }

    function schedule() {
      if (timer) clearTimeout(timer);
      if (reduce || hoverPaused || userPaused) return;
      timer = setTimeout(function () { show(index + 1); }, DURATION);
    }

    dots.forEach(function (d, i) {
      d.addEventListener("click", function () { show(i); });
    });
    if (prevBtn) prevBtn.addEventListener("click", function () { show(index - 1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { show(index + 1); });
    if (pauseBtn) {
      pauseBtn.addEventListener("click", function () {
        userPaused = !userPaused;
        syncPauseUI();
        schedule();
      });
    }

    shell.addEventListener("pointerenter", function (ev) {
      if (ev.pointerType === "touch") return;
      hoverPaused = true;
      syncPauseUI();
      if (timer) clearTimeout(timer);
    });
    shell.addEventListener("pointerleave", function () {
      hoverPaused = false;
      syncPauseUI();
      // Reset active tilt cleanly
      const activeFrame = slides[index] && slides[index].querySelector(".ttl-slide-frame");
      if (activeFrame) {
        activeFrame.style.setProperty("--rx", "0deg");
        activeFrame.style.setProperty("--ry", "0deg");
      }
      schedule();
    });

    // Smooth 3D perspective tilt on active slide image frame
    if (!reduce) {
      shell.addEventListener("pointermove", function (ev) {
        if (ev.pointerType === "touch") return;
        const activeFrame = slides[index] && slides[index].querySelector(".ttl-slide-frame");
        if (!activeFrame) return;
        const rect = shell.getBoundingClientRect();
        const nx = (ev.clientX - rect.left) / rect.width - 0.5;
        const ny = (ev.clientY - rect.top) / rect.height - 0.5;
        activeFrame.style.setProperty("--rx", (-ny * 6.5).toFixed(2) + "deg");
        activeFrame.style.setProperty("--ry", (nx * 7.5).toFixed(2) + "deg");
      });
    }

    shell.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowLeft") show(index - 1);
      if (ev.key === "ArrowRight") show(index + 1);
    });

    // Touch swipe support on mobile
    let startX = 0;
    let deltaX = 0;
    shell.addEventListener("touchstart", function (ev) {
      if (!ev.touches || !ev.touches.length) return;
      startX = ev.touches[0].clientX;
      deltaX = 0;
    }, { passive: true });
    shell.addEventListener("touchmove", function (ev) {
      if (!ev.touches || !ev.touches.length) return;
      deltaX = ev.touches[0].clientX - startX;
    }, { passive: true });
    shell.addEventListener("touchend", function () {
      if (Math.abs(deltaX) > 48) {
        show(deltaX < 0 ? index + 1 : index - 1);
      }
      deltaX = 0;
    }, { passive: true });

    syncPauseUI();
    show(0);
  }

  document.addEventListener("DOMContentLoaded", function () {
    initScrollRail();
    initHubSpotlights();
    initHeroSlider();
  });
})();
