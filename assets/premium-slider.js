/* ==========================================================================
   Time Tale Learning — Smooth Premium Hero Slider Controller
   Supports auto-play progress dots, pause-on-hover, keyboard arrows,
   and native mobile touch swipe.
   ========================================================================== */
(function () {
  function initHeroSlider() {
    const shell = document.getElementById("ttl-hero-slider");
    if (!shell) return;
    const slides = Array.prototype.slice.call(shell.querySelectorAll(".ttl-slide"));
    const dots = Array.prototype.slice.call(shell.querySelectorAll(".ttl-slider-dot"));
    const prevBtn = document.getElementById("ttl-slide-prev");
    const nextBtn = document.getElementById("ttl-slide-next");
    const counter = document.getElementById("ttl-slide-counter");
    if (!slides.length) return;

    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const DURATION = 5500;
    let index = 0;
    let timer = null;
    let paused = false;

    function pad(n) { return n < 10 ? "0" + n : String(n); }

    function show(nextIdx) {
      index = (nextIdx + slides.length) % slides.length;
      slides.forEach(function (s, i) {
        const active = i === index;
        s.classList.toggle("is-active", active);
        s.setAttribute("aria-hidden", active ? "false" : "true");
      });
      dots.forEach(function (d, i) {
        const active = i === index;
        d.classList.toggle("is-active", active);
        d.setAttribute("aria-selected", active ? "true" : "false");
        // Restart animated progress bar cleanly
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
      if (reduce || paused) return;
      timer = setTimeout(function () { show(index + 1); }, DURATION);
    }

    dots.forEach(function (d, i) {
      d.addEventListener("click", function () { show(i); });
    });
    if (prevBtn) prevBtn.addEventListener("click", function () { show(index - 1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { show(index + 1); });

    shell.addEventListener("pointerenter", function () {
      paused = true;
      shell.classList.add("is-paused");
      if (timer) clearTimeout(timer);
    });
    shell.addEventListener("pointerleave", function () {
      paused = false;
      shell.classList.remove("is-paused");
      schedule();
    });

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

    show(0);
  }

  document.addEventListener("DOMContentLoaded", initHeroSlider);
})();
