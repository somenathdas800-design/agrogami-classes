/* ==========================================================================
   Time Tale Learning — Syntico-Inspired Motion & Micro-Interactions
   - Magnetic radial-fill buttons ([data-mag])
   - Spotlight cursor glow on postcard ([data-spotlight])
   - Live IST (Asia/Kolkata) open/closed status pill + rotating postmark
   - Quick-copy email/phone pills ([data-copy-val])
   - Interactive hover reveal on the editorial SVG wordmark
   ========================================================================== */
(function () {
  const REDUCE = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. Magnetic radial-fill buttons */
  function initMagnetic() {
    if (REDUCE) return;
    document.querySelectorAll(".syn-mag").forEach(function (btn) {
      if (!btn.querySelector(".syn-mag-fill")) {
        const fill = document.createElement("span");
        fill.className = "syn-mag-fill";
        fill.setAttribute("aria-hidden", "true");
        btn.prepend(fill);
      }
      btn.addEventListener("pointerenter", function (ev) {
        const r = btn.getBoundingClientRect();
        btn.style.setProperty("--fx", (ev.clientX - r.left) + "px");
        btn.style.setProperty("--fy", (ev.clientY - r.top) + "px");
        btn.classList.add("is-hovered");
      });
      btn.addEventListener("pointermove", function (ev) {
        const r = btn.getBoundingClientRect();
        const cx = ev.clientX - r.left;
        const cy = ev.clientY - r.top;
        const dx = (cx - r.width / 2) * 0.16;
        const dy = (cy - r.height / 2) * 0.22;
        btn.style.setProperty("--fx", cx + "px");
        btn.style.setProperty("--fy", cy + "px");
        btn.style.setProperty("--tx", dx.toFixed(1) + "px");
        btn.style.setProperty("--ty", dy.toFixed(1) + "px");
      });
      btn.addEventListener("pointerleave", function () {
        btn.classList.remove("is-hovered");
        btn.style.setProperty("--tx", "0px");
        btn.style.setProperty("--ty", "0px");
      });
    });
  }

  /* 2. Cursor-tracking spotlight on glass postcards */
  function initSpotlights() {
    document.querySelectorAll("[data-spotlight]").forEach(function (el) {
      el.addEventListener("pointermove", function (ev) {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", (ev.clientX - r.left) + "px");
        el.style.setProperty("--my", (ev.clientY - r.top) + "px");
      });
    });
  }

  /* 3. Live IST clock + Open/Closed status badge + dynamic postmark text */
  function updateIstClock() {
    const now = new Date();
    let istStr = "";
    let dateStr = "";
    let hour = 12;
    let day = 1;
    try {
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "short",
        year: "2-digit",
        hour12: false
      }).formatToParts(now);
      const map = {};
      parts.forEach(function (p) { map[p.type] = p.value; });
      istStr = (map.hour || "12") + ":" + (map.minute || "00");
      dateStr = (map.day || "27") + " " + String(map.month || "DEC").toUpperCase() + " " + (map.year || "26");
      hour = parseInt(map.hour || "12", 10);
      day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(map.weekday);
    } catch {
      istStr = "17:00";
      dateStr = "IST";
    }

    // Center typical hours: Mon–Sat 16:00–21:00 IST, Sun special classes 09:00–13:00 IST
    const isOpen = (day === 0 && hour >= 9 && hour < 13) || (day >= 1 && day <= 6 && hour >= 16 && hour < 21);

    document.querySelectorAll("[data-ist-status]").forEach(function (el) {
      el.setAttribute("data-open", isOpen ? "yes" : "no");
      const label = el.querySelector("[data-ist-label]");
      if (label) {
        label.textContent = (isOpen ? "Center Open Now" : "Next Batch · 5:00 PM") + " · " + istStr + " IST";
      }
    });
    document.querySelectorAll("[data-postmark-time]").forEach(function (el) {
      el.textContent = istStr;
    });
    document.querySelectorAll("[data-postmark-date]").forEach(function (el) {
      el.textContent = dateStr;
    });
  }

  /* 4. Quick copy buttons */
  function initCopyButtons() {
    document.addEventListener("click", function (ev) {
      const btn = ev.target.closest("[data-copy-val]");
      if (!btn) return;
      const val = btn.getAttribute("data-copy-val") || "";
      const finish = function () {
        const prev = btn.innerHTML;
        btn.setAttribute("data-copied", "true");
        btn.innerHTML = '<i class="fa-solid fa-check"></i> Copied';
        setTimeout(function () {
          btn.removeAttribute("data-copied");
          btn.innerHTML = prev;
        }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(val).then(finish).catch(finish);
      } else {
        const ta = document.createElement("textarea");
        ta.value = val;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); } catch {}
        ta.remove();
        finish();
      }
    });
  }

  /* 5. Interactive SVG wordmark spotlight reveal */
  function initWordmarkReveal() {
    const svg = document.querySelector("[data-wm-svg]");
    const circle = document.getElementById("wm-spot-circle");
    if (!svg || !circle || REDUCE) return;
    svg.addEventListener("pointermove", function (ev) {
      const r = svg.getBoundingClientRect();
      const x = ((ev.clientX - r.left) / r.width) * 1200;
      const y = ((ev.clientY - r.top) / r.height) * 190;
      circle.setAttribute("cx", x.toFixed(1));
      circle.setAttribute("cy", y.toFixed(1));
      circle.setAttribute("r", "125");
    });
    svg.addEventListener("pointerleave", function () {
      circle.setAttribute("r", "0");
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initMagnetic();
    initSpotlights();
    updateIstClock();
    setInterval(updateIstClock, 30000);
    initCopyButtons();
    initWordmarkReveal();
  });
})();
