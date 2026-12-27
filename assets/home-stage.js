/* ==========================================================================
   Time Tale Learning — Syntico.de Homepage Motion Controller
   - Adaptive dark/light floating pill nav based on underlying band tone
   - Smooth scroll parallax on hero flycard & breathing star
   - Horizontal classroom rail arrow navigation
   - Animated KPI count-up on reveal
   ========================================================================== */
(function () {
  const REDUCE = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. Adaptive dark/light floating pill header */
  function initNavTone() {
    const header = document.querySelector(".site-header");
    const bands = Array.prototype.slice.call(document.querySelectorAll("[data-nav-tone]"));
    if (!header || !bands.length) return;

    function updateTone() {
      const probeY = 60;
      let tone = "light";
      for (let i = 0; i < bands.length; i++) {
        const r = bands[i].getBoundingClientRect();
        if (r.top <= probeY && r.bottom >= probeY) {
          tone = bands[i].getAttribute("data-nav-tone") || "light";
          break;
        }
      }
      header.setAttribute("data-tone", tone);
    }

    let ticking = false;
    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(function () {
          updateTone();
          ticking = false;
        });
      }
    }, { passive: true });
    window.addEventListener("resize", updateTone, { passive: true });
    // Retry once after DOMContentLoaded in case header was injected dynamically
    setTimeout(updateTone, 50);
    updateTone();
  }

  /* 2. Horizontal rail prev/next controls */
  function initWorkRail() {
    const rail = document.getElementById("sh-work-rail");
    const prev = document.getElementById("sh-rail-prev");
    const next = document.getElementById("sh-rail-next");
    if (!rail) return;
    const step = function () { return Math.min(480, rail.clientWidth * 0.82); };
    if (prev) prev.addEventListener("click", function () { rail.scrollBy({ left: -step(), behavior: "smooth" }); });
    if (next) next.addEventListener("click", function () { rail.scrollBy({ left: step(), behavior: "smooth" }); });
  }

  /* 3. Smooth KPI count-up once visible */
  function initKpiCounters() {
    const els = document.querySelectorAll("[data-count-to]");
    if (!els.length) return;
    if (REDUCE || !("IntersectionObserver" in window)) return;

    function animate(el) {
      if (el.dataset.counted) return;
      el.dataset.counted = "1";
      const target = parseFloat(el.getAttribute("data-count-to")) || 0;
      const prefix = el.getAttribute("data-prefix") || "";
      const suffix = el.getAttribute("data-suffix") || "";
      const dur = 1100;
      const start = performance.now();
      function frame(now) {
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        const val = Math.round(target * eased);
        el.textContent = prefix + val + suffix;
        if (p < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }

    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          animate(e.target);
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.35 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* 4. Gentle scroll-linked scale on dark hero card */
  function initHeroParallax() {
    if (REDUCE) return;
    const card = document.querySelector(".sh-flycard");
    if (!card) return;
    let ticking = false;
    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(function () {
          const y = Math.min(1, Math.max(0, window.scrollY / 600));
          card.style.marginTop = (y * 28).toFixed(1) + "px";
          ticking = false;
        });
      }
    }, { passive: true });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initNavTone();
    initWorkRail();
    initKpiCounters();
    initHeroParallax();
  });
})();
