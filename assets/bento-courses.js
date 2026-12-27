/* ==========================================================================
   Time Tale Learning — Bento Card 3D Tilt & Cursor Spotlight Motion
   Lightweight, GPU-composited hover choreography respecting reduced motion.
   ========================================================================== */
(function () {
  "use strict";
  function initBentoMotion() {
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    const cards = Array.prototype.slice.call(document.querySelectorAll(".ttl-bento-card, .ttl-step-card, .ttl-exam-item, .ttl-funnel-card"));
    if (!cards.length) return;

    cards.forEach(function (card) {
      card.addEventListener("pointermove", function (ev) {
        if (ev.pointerType === "touch") return;
        const r = card.getBoundingClientRect();
        const px = (ev.clientX - r.left) / r.width;
        const py = (ev.clientY - r.top) / r.height;
        card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (py * 100).toFixed(1) + "%");

        if (card.classList.contains("ttl-bento-card")) {
          const rx = (0.5 - py) * 4.5;
          const ry = (px - 0.5) * 5.2;
          card.style.setProperty("--bx-rx", rx.toFixed(2) + "deg");
          card.style.setProperty("--bx-ry", ry.toFixed(2) + "deg");
        }
      });

      card.addEventListener("pointerleave", function () {
        if (card.classList.contains("ttl-bento-card")) {
          card.style.setProperty("--bx-rx", "0deg");
          card.style.setProperty("--bx-ry", "0deg");
        }
      });
    });
  }

  document.addEventListener("DOMContentLoaded", initBentoMotion);
})();
