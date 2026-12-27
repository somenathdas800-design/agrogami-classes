/* ==========================================================================
   Time Tale Learning × Agragami Classes — Interactive 3D Concept Lab Engine
   Pure high-DPI Canvas 3D renderer with Blender-studio lighting, depth sorting,
   drag-to-orbit camera, and 100% mathematically accurate simulations for:
     1. Physics — Boyle's Law Gas Chamber (PV = nRT) & 3D Bohr Atom (K/L/M)
     2. Biology — 3D DNA Double Helix (A=T / G≡C hydrogen bonds + Unwind)
     3. Math · পরিমিতি — Cylinder, Cone, Sphere & 4D Tesseract Geometry Illusion
   Zero external libraries · Respects prefers-reduced-motion & offscreen pause.
   ========================================================================== */
(function () {
  "use strict";

  const PI = Math.PI;
  const R_GAS = 0.0821; // L·atm / (mol·K)
  const ELEMENTS = [
    ["", ""], ["H", "Hydrogen"], ["He", "Helium"], ["Li", "Lithium"], ["Be", "Beryllium"],
    ["B", "Boron"], ["C", "Carbon"], ["N", "Nitrogen"], ["O", "Oxygen"], ["F", "Fluorine"],
    ["Ne", "Neon"], ["Na", "Sodium"], ["Mg", "Magnesium"], ["Al", "Aluminium"], ["Si", "Silicon"],
    ["P", "Phosphorus"], ["S", "Sulfur"], ["Cl", "Chlorine"], ["Ar", "Argon"]
  ];

  // Shared ZeBeyond studio palette
  const COL = {
    mint: [8, 223, 156],
    green: [24, 215, 112],
    sage: [89, 185, 155],
    ice: [232, 241, 237],
    mist: [161, 184, 178],
    emerald: [14, 77, 55],
    obsidian: [1, 7, 4]
  };

  function rgba(rgb, a) {
    return "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + a.toFixed(3) + ")";
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  // Deterministic pseudo-random helper for consistent molecule layout
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function rotatePoint(x, y, z, rx, ry) {
    const cosY = Math.cos(ry), sinY = Math.sin(ry);
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;
    const cosX = Math.cos(rx), sinX = Math.sin(rx);
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;
    return { x: x1, y: y2, z: z2 };
  }

  function project(p, cx, cy, fov, camDist) {
    const z = p.z + camDist;
    const scale = fov / Math.max(0.8, z);
    return {
      sx: cx + p.x * scale,
      sy: cy - p.y * scale,
      scale: scale,
      z: p.z
    };
  }

  function drawGlossSphere(ctx, x, y, radius, rgb, alpha, highlightBoost) {
    if (radius <= 0.4) return;
    const g = ctx.createRadialGradient(
      x - radius * 0.34, y - radius * 0.34, radius * 0.08,
      x, y, radius
    );
    const hi = highlightBoost || 0.92;
    g.addColorStop(0, "rgba(255,255,255," + Math.min(1, alpha * hi).toFixed(3) + ")");
    g.addColorStop(0.28, rgba(rgb, alpha * 0.96));
    g.addColorStop(0.76, rgba([Math.round(rgb[0] * 0.28), Math.round(rgb[1] * 0.35), Math.round(rgb[2] * 0.32)], alpha * 0.92));
    g.addColorStop(1, rgba(COL.obsidian, alpha * 0.65));
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
  }

  function drawStudioGrid(ctx, w, h, cx, cy, fov, camDist, rx, ry, floorY) {
    ctx.save();
    const lines = 6;
    const extent = 3.2;
    for (let i = -lines; i <= lines; i++) {
      const coord = (i / lines) * extent;
      const isAxis = i === 0;
      const a = project(rotatePoint(-extent, floorY, coord, rx, ry), cx, cy, fov, camDist);
      const b = project(rotatePoint(extent, floorY, coord, rx, ry), cx, cy, fov, camDist);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.strokeStyle = isAxis ? rgba(COL.mint, 0.26) : rgba(COL.mist, 0.085);
      ctx.lineWidth = isAxis ? 1.2 : 0.8;
      ctx.stroke();

      const c = project(rotatePoint(coord, floorY, -extent, rx, ry), cx, cy, fov, camDist);
      const d = project(rotatePoint(coord, floorY, extent, rx, ry), cx, cy, fov, camDist);
      ctx.beginPath();
      ctx.moveTo(c.sx, c.sy);
      ctx.lineTo(d.sx, d.sy);
      ctx.strokeStyle = isAxis ? rgba(COL.mint, 0.26) : rgba(COL.mist, 0.085);
      ctx.lineWidth = isAxis ? 1.2 : 0.8;
      ctx.stroke();
    }

    // Soft studio glow pool under object
    const origin = project(rotatePoint(0, floorY, 0, rx, ry), cx, cy, fov, camDist);
    const poolR = Math.min(w, h) * 0.34;
    const pool = ctx.createRadialGradient(origin.sx, origin.sy, 2, origin.sx, origin.sy, poolR);
    pool.addColorStop(0, rgba(COL.mint, 0.16));
    pool.addColorStop(0.55, rgba(COL.emerald, 0.09));
    pool.addColorStop(1, "rgba(1,7,4,0)");
    ctx.beginPath();
    ctx.ellipse(origin.sx, origin.sy, poolR * 1.15, poolR * 0.42, 0, 0, PI * 2);
    ctx.fillStyle = pool;
    ctx.fill();
    ctx.restore();
  }

  function initScienceLab() {
    const root = document.getElementById("ttl-science-lab");
    if (!root) return;
    const canvas = document.getElementById("ttl-lab-canvas");
    const stage = document.getElementById("ttl-lab-stage");
    if (!canvas || !stage) return;
    const ctx = canvas.getContext("2d");

    const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tabs = Array.prototype.slice.call(root.querySelectorAll(".ttl-lab-tab"));
    const indicator = root.querySelector(".ttl-lab-tab-indicator");
    const badgeText = document.getElementById("ttl-lab-badge-text");
    const axisChip = document.getElementById("ttl-lab-axis");
    const playBtn = document.getElementById("ttl-lab-play");
    const resetBtn = document.getElementById("ttl-lab-reset");

    const chapterEl = document.getElementById("ttl-lab-chapter");
    const titleEl = document.getElementById("ttl-lab-topic-title");
    const descEl = document.getElementById("ttl-lab-topic-desc");
    const submodesEl = document.getElementById("ttl-lab-submodes");
    const formulaEl = document.getElementById("ttl-lab-formula");
    const metricsEl = document.getElementById("ttl-lab-metrics");
    const controlsEl = document.getElementById("ttl-lab-controls");
    const legendEl = document.getElementById("ttl-lab-legend");
    const learnLink = document.getElementById("ttl-lab-learn-link");

    // Interactive simulation state
    const state = {
      topic: "physics",        // physics | biology | math
      physMode: "boyle",       // boyle | atom
      mathShape: "cylinder",   // cylinder | cone | sphere | illusion
      volume: 5.0,             // L (2..10)
      temp: 300,               // K (200..500)
      atomicZ: 8,              // 2..18
      dnaTwist: 1.0,           // 0..1
      dnaSpeed: 1.0,           // 0.3..2.0
      radius: 3.5,             // cm (1.5..6.0)
      height: 6.0,             // cm (2.5..10.0)
      morph: 0.65,             // 0 wireframe .. 1 solid glass
      playing: !reduceMotion,
      yaw: 0.55,
      pitch: 0.28,
      time: 0,
      visible: true,
      dragging: false
    };

    // Physics gas molecules (unit cylinder radius = 1.02, normalized height = 0..2.2)
    const rng = mulberry32(104729);
    const molecules = [];
    for (let i = 0; i < 26; i++) {
      const a = rng() * PI * 2;
      const rr = Math.sqrt(rng()) * 0.82;
      molecules.push({
        x: Math.cos(a) * rr,
        z: Math.sin(a) * rr,
        y: 0.15 + rng() * 1.1,
        vx: (rng() - 0.5) * 1.25,
        vy: (rng() - 0.5) * 1.15,
        vz: (rng() - 0.5) * 1.25,
        hot: i % 3 === 0
      });
    }

    // Nucleons for Bohr atom (cached up to 18 protons + 20 neutrons)
    const nucleons = [];
    const nRng = mulberry32(8831);
    for (let i = 0; i < 28; i++) {
      const phi = Math.acos(1 - 2 * nRng());
      const theta = nRng() * PI * 2;
      const rad = 0.12 + nRng() * 0.17;
      nucleons.push({
        x: Math.sin(phi) * Math.cos(theta) * rad,
        y: Math.cos(phi) * rad,
        z: Math.sin(phi) * Math.sin(theta) * rad,
        proton: i % 2 === 0
      });
    }

    // 4D Tesseract vertices & edges for Math Illusion mode
    const tessVerts = [];
    for (let i = 0; i < 16; i++) {
      tessVerts.push([
        i & 1 ? 1 : -1,
        i & 2 ? 1 : -1,
        i & 4 ? 1 : -1,
        i & 8 ? 1 : -1
      ]);
    }
    const tessEdges = [];
    for (let i = 0; i < 16; i++) {
      for (let j = i + 1; j < 16; j++) {
        const diff = i ^ j;
        if (diff && (diff & (diff - 1)) === 0) {
          tessEdges.push([i, j]);
        }
      }
    }

    let width = 640, height = 420, dpr = 1;
    function resize() {
      const rect = stage.getBoundingClientRect();
      width = Math.max(240, rect.width);
      height = Math.max(240, rect.height);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function updateTabIndicator() {
      const idx = tabs.findIndex(function (t) { return t.dataset.topic === state.topic; });
      if (indicator && idx >= 0) {
        indicator.style.transform = "translateX(" + (idx * 100) + "%)";
      }
      tabs.forEach(function (t) {
        const active = t.dataset.topic === state.topic;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
      });
    }

    function buildRangeControl(id, label, min, max, step, value, fmt, onInput) {
      const wrap = document.createElement("div");
      wrap.className = "ttl-lab-control";
      const row = document.createElement("div");
      row.className = "ttl-lab-control-row";
      const lbl = document.createElement("label");
      lbl.htmlFor = id;
      lbl.textContent = label;
      const val = document.createElement("strong");
      val.id = id + "-val";
      val.textContent = fmt(value);
      row.appendChild(lbl);
      row.appendChild(val);

      const input = document.createElement("input");
      input.className = "ttl-lab-range";
      input.type = "range";
      input.id = id;
      input.min = min;
      input.max = max;
      input.step = step;
      input.value = value;
      input.addEventListener("input", function () {
        const num = parseFloat(input.value);
        val.textContent = fmt(num);
        onInput(num);
        updateMetrics();
      });

      wrap.appendChild(row);
      wrap.appendChild(input);
      return wrap;
    }

    function shellDistribution(z) {
      const k = Math.min(2, z);
      const l = Math.min(8, Math.max(0, z - 2));
      const m = Math.max(0, z - 10);
      return m > 0 ? [k, l, m] : l > 0 ? [k, l] : [k];
    }

    function updateMetrics() {
      let formula = "";
      let metrics = [];

      if (state.topic === "physics") {
        if (state.physMode === "boyle") {
          const pressure = (1.0 * R_GAS * state.temp) / state.volume;
          const speedRatio = Math.sqrt(state.temp / 300);
          formula = "P = (n·R·T) / V  →  PV = const";
          metrics = [
            ["Pressure (P)", pressure.toFixed(2) + " atm"],
            ["Speed (v ∝ √T)", speedRatio.toFixed(2) + "×"]
          ];
        } else {
          const shells = shellDistribution(state.atomicZ);
          const el = ELEMENTS[state.atomicZ] || ["?", ""];
          formula = "K² · L⁸ · M⁸  →  " + el[0] + " (Z = " + state.atomicZ + ")";
          metrics = [
            ["Element", el[1]],
            ["Shells", shells.join(" , ")]
          ];
        }
      } else if (state.topic === "biology") {
        const angleDeg = Math.round(state.dnaTwist * 36);
        formula = "A = T (2 bonds) · G ≡ C (3 bonds)";
        metrics = [
          ["Twist / bp", angleDeg + "°"],
          ["Base Pairs", "20 pairs"]
        ];
      } else {
        const r = state.radius;
        const h = state.height;
        if (state.mathShape === "cylinder") {
          const vol = PI * r * r * h;
          const tsa = 2 * PI * r * (r + h);
          formula = "V = πr²h · TSA = 2πr(r + h)";
          metrics = [
            ["Volume", vol.toFixed(1) + " cm³"],
            ["Total Area", tsa.toFixed(1) + " cm²"]
          ];
        } else if (state.mathShape === "cone") {
          const l = Math.sqrt(r * r + h * h);
          const vol = (PI * r * r * h) / 3;
          formula = "V = ⅓πr²h · l = √(r² + h²)";
          metrics = [
            ["Slant (l)", l.toFixed(2) + " cm"],
            ["Volume", vol.toFixed(1) + " cm³"]
          ];
        } else if (state.mathShape === "sphere") {
          const vol = (4 / 3) * PI * r * r * r;
          const sa = 4 * PI * r * r;
          formula = "V = ⁴⁄₃πr³ · SA = 4πr²";
          metrics = [
            ["Volume", vol.toFixed(1) + " cm³"],
            ["Surface Area", sa.toFixed(1) + " cm²"]
          ];
        } else {
          const a = r;
          const vol = a * a * a;
          const diag = a * Math.sqrt(3);
          formula = "V = a³ · Diagonal = a√3";
          metrics = [
            ["Cube Vol.", vol.toFixed(1) + " cm³"],
            ["Diagonal", diag.toFixed(2) + " cm"]
          ];
        }
      }

      if (formulaEl) formulaEl.textContent = formula;
      if (metricsEl) {
        metricsEl.innerHTML = metrics.map(function (m) {
          return '<div class="ttl-lab-metric"><span class="ttl-lab-metric-label">' +
            m[0] + '</span><span class="ttl-lab-metric-val">' + m[1] + '</span></div>';
        }).join("");
      }
    }

    function renderHUD() {
      submodesEl.innerHTML = "";
      controlsEl.innerHTML = "";
      let modes = [];

      if (state.topic === "physics") {
        badgeText.textContent = state.physMode === "boyle" ? "Physics 3D · Gas Chamber" : "Physics 3D · Bohr Atom";
        chapterEl.textContent = "Physical Science · Class 9–10";
        if (state.physMode === "boyle") {
          titleEl.textContent = "Boyle’s & Charles’s Law";
          descEl.textContent = "Compress the 3D piston to watch gas collisions rise. Smaller volume = higher pressure at constant temperature.";
          legendEl.innerHTML =
            '<span class="ttl-lab-legend-item"><i class="ttl-lab-swatch ttl-lab-swatch-mint"></i>High-KE Molecule</span>' +
            '<span class="ttl-lab-legend-item"><i class="ttl-lab-swatch ttl-lab-swatch-ice"></i>Gas Particle</span>' +
            '<span class="ttl-lab-legend-item"><i class="ttl-lab-swatch ttl-lab-swatch-sage"></i>P–V Hyperbola</span>';
          controlsEl.appendChild(buildRangeControl("lab-vol", "Volume (V)", 2.0, 10.0, 0.2, state.volume,
            function (v) { return v.toFixed(1) + " L"; },
            function (v) { state.volume = v; }));
          controlsEl.appendChild(buildRangeControl("lab-temp", "Temperature (T)", 200, 500, 10, state.temp,
            function (v) { return Math.round(v) + " K"; },
            function (v) { state.temp = v; }));
        } else {
          titleEl.textContent = "3D Bohr Atomic Structure";
          descEl.textContent = "Drag the Atomic Number slider to fill K (2), L (8), and M (8) orbital shells in live 3D perspective.";
          legendEl.innerHTML =
            '<span class="ttl-lab-legend-item"><i class="ttl-lab-swatch ttl-lab-swatch-mint"></i>Electrons (e⁻)</span>' +
            '<span class="ttl-lab-legend-item"><i class="ttl-lab-swatch ttl-lab-swatch-ice"></i>Nucleus (p⁺ / n⁰)</span>';
          controlsEl.appendChild(buildRangeControl("lab-z", "Atomic Number (Z)", 2, 18, 1, state.atomicZ,
            function (v) {
              const el = ELEMENTS[Math.round(v)];
              return Math.round(v) + " · " + (el ? el[0] : "");
            },
            function (v) { state.atomicZ = Math.round(v); }));
        }
        modes = [
          { key: "boyle", label: "Boyle’s Law (PV=nRT)" },
          { key: "atom", label: "3D Bohr Atom" }
        ];
        modes.forEach(function (m) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ttl-lab-subbtn" + (state.physMode === m.key ? " is-active" : "");
          btn.textContent = m.label;
          btn.addEventListener("click", function () {
            state.physMode = m.key;
            renderHUD();
          });
          submodesEl.appendChild(btn);
        });
        if (learnLink) learnLink.href = "./notes/";
      } else if (state.topic === "biology") {
        badgeText.textContent = "Biology 3D · DNA Helix";
        chapterEl.textContent = "Life Science · Class 10";
        titleEl.textContent = "DNA Double Helix Model";
        descEl.textContent = "Slide to unwind the sugar-phosphate backbone from a flat ladder into the true 36°/bp right-handed double helix.";
        legendEl.innerHTML =
          '<span class="ttl-lab-legend-item"><i class="ttl-lab-swatch ttl-lab-swatch-mint"></i>Strand A &amp; G≡C (3 bonds)</span>' +
          '<span class="ttl-lab-legend-item"><i class="ttl-lab-swatch ttl-lab-swatch-ice"></i>Strand B &amp; A=T (2 bonds)</span>';
        controlsEl.appendChild(buildRangeControl("lab-twist", "Helix Twist (Coiling)", 0, 100, 1, Math.round(state.dnaTwist * 100),
          function (v) { return Math.round(v) + "%"; },
          function (v) { state.dnaTwist = v / 100; }));
        controlsEl.appendChild(buildRangeControl("lab-speed", "Orbit Speed", 0.3, 2.0, 0.1, state.dnaSpeed,
          function (v) { return v.toFixed(1) + "×"; },
          function (v) { state.dnaSpeed = v; }));
        if (learnLink) learnLink.href = "./notes/";
      } else {
        badgeText.textContent = "Math 3D · পরিমিতি & Illusion";
        chapterEl.textContent = "Mensuration & Geometry · Class 8–10";
        if (state.mathShape === "illusion") {
          titleEl.textContent = "4D Geometry Depth Illusion";
          descEl.textContent = "A nested tesseract rotates through 4D projection planes, showing how 2D shadows create logical 3D optical depth.";
        } else {
          const names = { cylinder: "Cylinder (চোঙ)", cone: "Cone (শঙ্কু)", sphere: "Sphere (গোলক)" };
          titleEl.textContent = names[state.mathShape] + " Lab";
          descEl.textContent = "Resize radius and height to see the 3D solid, inner construction lines, and exact mensuration values update together.";
        }
        legendEl.innerHTML =
          '<span class="ttl-lab-legend-item"><i class="ttl-lab-swatch ttl-lab-swatch-mint"></i>Radius / Edge / Slant</span>' +
          '<span class="ttl-lab-legend-item"><i class="ttl-lab-swatch ttl-lab-swatch-ice"></i>Wireframe Mesh</span>';

        modes = [
          { key: "cylinder", label: "Cylinder · চোঙ" },
          { key: "cone", label: "Cone · শঙ্কু" },
          { key: "sphere", label: "Sphere · গোলক" },
          { key: "illusion", label: "Illusion Cube" }
        ];
        modes.forEach(function (m) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ttl-lab-subbtn" + (state.mathShape === m.key ? " is-active" : "");
          btn.textContent = m.label;
          btn.addEventListener("click", function () {
            state.mathShape = m.key;
            renderHUD();
          });
          submodesEl.appendChild(btn);
        });

        controlsEl.appendChild(buildRangeControl(
          "lab-rad",
          state.mathShape === "illusion" ? "Side Length (a)" : "Radius (r)",
          1.5, 6.0, 0.1, state.radius,
          function (v) { return v.toFixed(1) + " cm"; },
          function (v) { state.radius = v; }
        ));
        if (state.mathShape !== "sphere" && state.mathShape !== "illusion") {
          controlsEl.appendChild(buildRangeControl("lab-height", "Height (h)", 2.5, 10.0, 0.1, state.height,
            function (v) { return v.toFixed(1) + " cm"; },
            function (v) { state.height = v; }));
        } else {
          controlsEl.appendChild(buildRangeControl("lab-morph", "Glass Opacity / Morph", 0, 100, 5, Math.round(state.morph * 100),
            function (v) { return Math.round(v) + "%"; },
            function (v) { state.morph = v / 100; }));
        }
        if (learnLink) learnLink.href = "./notes/";
      }

      updateTabIndicator();
      updateMetrics();
    }

    // ==================== 3D RENDERERS ====================

    function renderBoyle(dt, cx, cy, fov, camDist) {
      const rx = state.pitch, ry = state.yaw;
      const cylR = 1.08;
      const maxH = 2.35;
      const fillFrac = (state.volume - 1.2) / 9.4; // smooth visual ratio
      const pistonY = -1.15 + maxH * clamp(fillFrac, 0.24, 1.0);
      const baseY = -1.15;

      drawStudioGrid(ctx, width, height, cx, cy, fov, camDist, rx, ry, baseY - 0.12);

      // Move gas particles inside live piston bounds
      const speedMult = (state.playing ? 1 : 0) * Math.sqrt(state.temp / 300) * 1.35;
      const innerR = cylR - 0.14;
      molecules.forEach(function (m) {
        if (state.playing) {
          m.x += m.vx * dt * speedMult;
          m.y += m.vy * dt * speedMult;
          m.z += m.vz * dt * speedMult;
        }
        const rad = Math.hypot(m.x, m.z);
        if (rad > innerR) {
          const nx = m.x / rad, nz = m.z / rad;
          const dot = m.vx * nx + m.vz * nz;
          if (dot > 0) {
            m.vx -= 2 * dot * nx;
            m.vz -= 2 * dot * nz;
          }
          m.x = nx * innerR * 0.99;
          m.z = nz * innerR * 0.99;
        }
        const minY = baseY + 0.12;
        const capY = pistonY - 0.12;
        if (m.y < minY) { m.y = minY; m.vy = Math.abs(m.vy); }
        if (m.y > capY) { m.y = capY; m.vy = -Math.abs(m.vy); }
      });

      function ellipseRing(yVal, rad, segs) {
        const pts = [];
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * PI * 2;
          pts.push(project(rotatePoint(Math.cos(a) * rad, yVal, Math.sin(a) * rad, rx, ry), cx, cy, fov, camDist));
        }
        return pts;
      }

      // Draw cylinder base disc
      const basePts = ellipseRing(baseY, cylR, 42);
      ctx.beginPath();
      basePts.forEach(function (p, i) { i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); });
      ctx.closePath();
      ctx.fillStyle = rgba(COL.emerald, 0.38);
      ctx.fill();
      ctx.strokeStyle = rgba(COL.mint, 0.62);
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Draw back vertical silhouette edges of glass chamber
      const leftA = project(rotatePoint(-cylR, baseY, 0, rx, ry), cx, cy, fov, camDist);
      const topY = -1.15 + maxH + 0.25;
      const topPts = ellipseRing(topY, cylR, 42);
      let minXPt = topPts[0], maxXPt = topPts[0], minBX = basePts[0], maxBX = basePts[0];
      topPts.forEach(function (p) { if (p.sx < minXPt.sx) minXPt = p; if (p.sx > maxXPt.sx) maxXPt = p; });
      basePts.forEach(function (p) { if (p.sx < minBX.sx) minBX = p; if (p.sx > maxBX.sx) maxBX = p; });

      // Translucent glass wall fill
      const wallGrad = ctx.createLinearGradient(minXPt.sx, 0, maxXPt.sx, 0);
      wallGrad.addColorStop(0, "rgba(232,241,237,0.14)");
      wallGrad.addColorStop(0.22, "rgba(8,223,156,0.03)");
      wallGrad.addColorStop(0.76, "rgba(14,77,55,0.06)");
      wallGrad.addColorStop(0.92, "rgba(232,241,237,0.12)");
      wallGrad.addColorStop(1, "rgba(8,223,156,0.20)");
      ctx.beginPath();
      ctx.moveTo(minXPt.sx, minXPt.sy);
      ctx.lineTo(maxXPt.sx, maxXPt.sy);
      ctx.lineTo(maxBX.sx, maxBX.sy);
      ctx.lineTo(minBX.sx, minBX.sy);
      ctx.closePath();
      ctx.fillStyle = wallGrad;
      ctx.fill();

      // Depth-sorted gas spheres
      const sorted = molecules.map(function (m) {
        const rp = rotatePoint(m.x, m.y, m.z, rx, ry);
        return { p: project(rp, cx, cy, fov, camDist), hot: m.hot, z: rp.z };
      }).sort(function (a, b) { return b.z - a.z; });

      sorted.forEach(function (item) {
        const r = clamp(item.p.scale * 0.085, 3.8, 12);
        const alpha = clamp(0.95 - item.z * 0.16, 0.45, 1);
        drawGlossSphere(ctx, item.p.sx, item.p.sy, r, item.hot ? COL.mint : COL.ice, alpha);
      });

      // Moving metallic piston head
      const pPts = ellipseRing(pistonY, cylR * 0.96, 42);
      const pTopPts = ellipseRing(pistonY + 0.14, cylR * 0.96, 42);
      ctx.beginPath();
      pTopPts.forEach(function (p, i) { i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); });
      ctx.closePath();
      ctx.fillStyle = "rgba(20, 62, 47, 0.86)";
      ctx.fill();
      ctx.strokeStyle = rgba(COL.mint, 0.88);
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.beginPath();
      pPts.forEach(function (p, i) { i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); });
      ctx.closePath();
      ctx.strokeStyle = rgba(COL.ice, 0.35);
      ctx.lineWidth = 1;
      ctx.stroke();

      // Piston rod rising above cylinder
      const rodA = project(rotatePoint(0, pistonY + 0.14, 0, rx, ry), cx, cy, fov, camDist);
      const rodB = project(rotatePoint(0, topY + 0.65, 0, rx, ry), cx, cy, fov, camDist);
      ctx.beginPath();
      ctx.moveTo(rodA.sx, rodA.sy);
      ctx.lineTo(rodB.sx, rodB.sy);
      ctx.strokeStyle = rgba(COL.ice, 0.72);
      ctx.lineWidth = Math.max(4, rodA.scale * 0.08);
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.strokeStyle = rgba(COL.mint, 0.9);
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Top glass rim
      ctx.beginPath();
      topPts.forEach(function (p, i) { i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); });
      ctx.closePath();
      ctx.strokeStyle = rgba(COL.mist, 0.45);
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Outer vertical cylinder guide lines
      ctx.strokeStyle = rgba(COL.mist, 0.36);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(minXPt.sx, minXPt.sy);
      ctx.lineTo(minBX.sx, minBX.sy);
      ctx.moveTo(maxXPt.sx, maxXPt.sy);
      ctx.lineTo(maxBX.sx, maxBX.sy);
      ctx.stroke();

      // Mini P-V hyperbola HUD plot (bottom-left corner inside viewport)
      if (width > 340 && leftA) {
        const gw = 108, gh = 68;
        const gx = 16, gy = height - gh - 44;
        ctx.save();
        ctx.fillStyle = "rgba(2,10,7,0.72)";
        ctx.strokeStyle = rgba(COL.mint, 0.28);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(gx, gy, gw, gh, 10) : ctx.rect(gx, gy, gw, gh);
        ctx.fill();
        ctx.stroke();

        // Curve P = const / V
        const k = 1.0 * R_GAS * state.temp;
        const pMax = (k / 2.0) * 1.1;
        ctx.beginPath();
        for (let i = 0; i <= 24; i++) {
          const vv = 2.0 + (i / 24) * 8.0;
          const pp = k / vv;
          const px = gx + 12 + ((vv - 2.0) / 8.0) * (gw - 24);
          const py = gy + gh - 12 - clamp(pp / pMax, 0, 1) * (gh - 24);
          i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.strokeStyle = rgba(COL.sage, 0.85);
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Active (V, P) dot
        const curP = k / state.volume;
        const dx = gx + 12 + ((state.volume - 2.0) / 8.0) * (gw - 24);
        const dy = gy + gh - 12 - clamp(curP / pMax, 0, 1) * (gh - 24);
        ctx.beginPath();
        ctx.arc(dx, dy, 4.2, 0, PI * 2);
        ctx.fillStyle = rgba(COL.mint, 1);
        ctx.fill();

        ctx.fillStyle = rgba(COL.mist, 0.9);
        ctx.font = "600 9.5px Geist, sans-serif";
        ctx.fillText("P–V Curve", gx + 10, gy + 13);
        ctx.restore();
      }
    }

    function renderAtom(cx, cy, fov, camDist) {
      const rx = state.pitch, ry = state.yaw;
      drawStudioGrid(ctx, width, height, cx, cy, fov, camDist, rx, ry, -1.7);

      const shells = shellDistribution(state.atomicZ);
      const shellRadii = [0.78, 1.32, 1.84];
      const tilts = [
        { tx: 0.42, tz: 0.18 },
        { tx: -0.58, tz: 0.72 },
        { tx: 0.95, tz: -0.45 }
      ];

      function orbitPt(rad, angle, tilt) {
        const x0 = Math.cos(angle) * rad;
        const z0 = Math.sin(angle) * rad;
        const y1 = -z0 * Math.sin(tilt.tx);
        const z1 = z0 * Math.cos(tilt.tx);
        const x2 = x0 * Math.cos(tilt.tz) - y1 * Math.sin(tilt.tz);
        const y2 = x0 * Math.sin(tilt.tz) + y1 * Math.cos(tilt.tz);
        return rotatePoint(x2, y2, z1, rx, ry);
      }

      // Draw orbital rings
      shells.forEach(function (count, sIdx) {
        if (!count) return;
        const rad = shellRadii[sIdx];
        const tilt = tilts[sIdx];
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
          const ang = (i / 72) * PI * 2;
          const pt = project(orbitPt(rad, ang, tilt), cx, cy, fov, camDist);
          i ? ctx.lineTo(pt.sx, pt.sy) : ctx.moveTo(pt.sx, pt.sy);
        }
        ctx.strokeStyle = rgba(sIdx === 0 ? COL.mint : COL.sage, 0.34);
        ctx.lineWidth = 1.25;
        ctx.stroke();
      });

      // Collect nucleons + electrons for unified painter depth sort
      const items = [];
      const nucShow = Math.min(nucleons.length, Math.max(4, state.atomicZ + 4));
      for (let i = 0; i < nucShow; i++) {
        const n = nucleons[i];
        const rp = rotatePoint(n.x, n.y, n.z, rx, ry);
        items.push({
          kind: "nuc",
          p: project(rp, cx, cy, fov, camDist),
          z: rp.z,
          rgb: n.proton ? COL.mint : COL.ice,
          rad: 0.095
        });
      }

      shells.forEach(function (count, sIdx) {
        const rad = shellRadii[sIdx];
        const tilt = tilts[sIdx];
        const speed = (1.6 - sIdx * 0.38) * (sIdx % 2 ? -1 : 1);
        for (let e = 0; e < count; e++) {
          const ang = (e / count) * PI * 2 + state.time * speed;
          const rp = orbitPt(rad, ang, tilt);
          const proj = project(rp, cx, cy, fov, camDist);
          // Trailing glow arc
          ctx.beginPath();
          for (let t = 0; t <= 8; t++) {
            const tp = project(orbitPt(rad, ang - t * 0.075 * Math.sign(speed), tilt), cx, cy, fov, camDist);
            t ? ctx.lineTo(tp.sx, tp.sy) : ctx.moveTo(tp.sx, tp.sy);
          }
          ctx.strokeStyle = rgba(COL.mint, 0.42);
          ctx.lineWidth = 2.0;
          ctx.stroke();

          items.push({
            kind: "el",
            p: proj,
            z: rp.z,
            rgb: COL.mint,
            rad: 0.088
          });
        }
      });

      // Central ambient nucleus halo
      const cProj = project({ x: 0, y: 0, z: 0 }, cx, cy, fov, camDist);
      const halo = ctx.createRadialGradient(cProj.sx, cProj.sy, 2, cProj.sx, cProj.sy, cProj.scale * 0.65);
      halo.addColorStop(0, rgba(COL.mint, 0.42));
      halo.addColorStop(0.5, rgba(COL.emerald, 0.16));
      halo.addColorStop(1, "rgba(1,7,4,0)");
      ctx.beginPath();
      ctx.arc(cProj.sx, cProj.sy, cProj.scale * 0.65, 0, PI * 2);
      ctx.fillStyle = halo;
      ctx.fill();

      items.sort(function (a, b) { return b.z - a.z; });
      items.forEach(function (it) {
        const pxR = clamp(it.p.scale * it.rad, 3.5, 16);
        const alpha = clamp(1.0 - it.z * 0.14, 0.48, 1);
        drawGlossSphere(ctx, it.p.sx, it.p.sy, pxR, it.rgb, alpha, it.kind === "el" ? 1.0 : 0.88);
      });
    }

    function renderDNA(cx, cy, fov, camDist) {
      const rx = state.pitch * 0.65, ry = state.yaw * 0.45;
      drawStudioGrid(ctx, width, height, cx, cy, fov, camDist, rx, ry, -2.0);

      const pairs = 20;
      const rad = 0.88;
      const span = 3.2;
      const twistPerStep = (PI / 5) * state.dnaTwist; // 36°/bp at full coil
      const phase = state.time * state.dnaSpeed * 0.85;
      const drawables = [];

      for (let i = 0; i < pairs; i++) {
        const u = i / (pairs - 1);
        const y = (u - 0.5) * span;
        const theta = (i - pairs * 0.5) * twistPerStep + phase;
        const xA = Math.cos(theta) * rad, zA = Math.sin(theta) * rad;
        const xB = -xA, zB = -zA;
        const rpA = rotatePoint(xA, y, zA, rx, ry);
        const rpB = rotatePoint(xB, y, zB, rx, ry);
        const isGC = (i % 3 === 0 || i % 5 === 1);
        drawables.push({
          type: "rung",
          z: (rpA.z + rpB.z) * 0.5,
          a: project(rpA, cx, cy, fov, camDist),
          b: project(rpB, cx, cy, fov, camDist),
          isGC: isGC
        });
        drawables.push({ type: "node", z: rpA.z, p: project(rpA, cx, cy, fov, camDist), rgb: COL.mint });
        drawables.push({ type: "node", z: rpB.z, p: project(rpB, cx, cy, fov, camDist), rgb: COL.ice });
      }

      // Draw continuous backbone ribbons first
      function drawStrandPath(offsetPhase, rgb) {
        ctx.beginPath();
        for (let i = 0; i < pairs; i++) {
          const y = ((i / (pairs - 1)) - 0.5) * span;
          const theta = (i - pairs * 0.5) * twistPerStep + phase + offsetPhase;
          const pt = project(rotatePoint(Math.cos(theta) * rad, y, Math.sin(theta) * rad, rx, ry), cx, cy, fov, camDist);
          i ? ctx.lineTo(pt.sx, pt.sy) : ctx.moveTo(pt.sx, pt.sy);
        }
        ctx.strokeStyle = rgba(rgb, 0.36);
        ctx.lineWidth = 3.2;
        ctx.stroke();
      }
      drawStrandPath(0, COL.mint);
      drawStrandPath(PI, COL.ice);

      // Painter-sort rungs and phosphate spheres
      drawables.sort(function (a, b) { return b.z - a.z; });
      drawables.forEach(function (d) {
        const depthAlpha = clamp(1.02 - d.z * 0.22, 0.28, 1);
        if (d.type === "rung") {
          const mx = (d.a.sx + d.b.sx) * 0.5;
          const my = (d.a.sy + d.b.sy) * 0.5;
          ctx.lineCap = "round";
          ctx.lineWidth = clamp((d.a.scale + d.b.scale) * 0.015, 1.8, 3.6);
          ctx.beginPath();
          ctx.moveTo(d.a.sx, d.a.sy);
          ctx.lineTo(mx, my);
          ctx.strokeStyle = rgba(d.isGC ? COL.mint : COL.sage, depthAlpha * 0.85);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.lineTo(d.b.sx, d.b.sy);
          ctx.strokeStyle = rgba(d.isGC ? COL.sage : COL.ice, depthAlpha * 0.78);
          ctx.stroke();

          // Hydrogen bond beads in center (3 for G≡C, 2 for A=T)
          const bonds = d.isGC ? 3 : 2;
          const dx = d.b.sx - d.a.sx, dy = d.b.sy - d.a.sy;
          const len = Math.max(1, Math.hypot(dx, dy));
          for (let b = 0; b < bonds; b++) {
            const off = (b - (bonds - 1) * 0.5) * 6;
            const bx = mx + (dx / len) * off;
            const by = my + (dy / len) * off;
            ctx.beginPath();
            ctx.arc(bx, by, 1.8, 0, PI * 2);
            ctx.fillStyle = rgba(d.isGC ? COL.mint : COL.ice, depthAlpha);
            ctx.fill();
          }
        } else {
          const r = clamp(d.p.scale * 0.088, 3.8, 11.5);
          drawGlossSphere(ctx, d.p.sx, d.p.sy, r, d.rgb, depthAlpha);
        }
      });
    }

    function renderMath(cx, cy, fov, camDist) {
      const rx = state.pitch, ry = state.yaw;
      drawStudioGrid(ctx, width, height, cx, cy, fov, camDist, rx, ry, -1.35);

      const scaleR = 0.42 + (state.radius / 6.0) * 0.82;
      const scaleH = 0.7 + (state.height / 10.0) * 1.65;

      function proj(x, y, z) {
        return project(rotatePoint(x, y, z, rx, ry), cx, cy, fov, camDist);
      }

      if (state.mathShape === "cylinder") {
        const y0 = -scaleH * 0.5, y1 = scaleH * 0.5;
        const segs = 36;
        const bot = [], top = [];
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * PI * 2;
          bot.push(proj(Math.cos(a) * scaleR, y0, Math.sin(a) * scaleR));
          top.push(proj(Math.cos(a) * scaleR, y1, Math.sin(a) * scaleR));
        }

        // Translucent longitudinal ribs
        for (let i = 0; i < segs; i += 3) {
          ctx.beginPath();
          ctx.moveTo(bot[i].sx, bot[i].sy);
          ctx.lineTo(top[i].sx, top[i].sy);
          ctx.strokeStyle = rgba(COL.sage, 0.24);
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        // Glass body tint between extremes
        let minT = top[0], maxT = top[0], minB = bot[0], maxB = bot[0];
        top.forEach(function (p) { if (p.sx < minT.sx) minT = p; if (p.sx > maxT.sx) maxT = p; });
        bot.forEach(function (p) { if (p.sx < minB.sx) minB = p; if (p.sx > maxB.sx) maxB = p; });
        const bodyGrad = ctx.createLinearGradient(minT.sx, 0, maxT.sx, 0);
        bodyGrad.addColorStop(0, rgba(COL.mint, 0.22));
        bodyGrad.addColorStop(0.32, rgba(COL.emerald, 0.14));
        bodyGrad.addColorStop(0.72, rgba(COL.ice, 0.08));
        bodyGrad.addColorStop(1, rgba(COL.mint, 0.24));
        ctx.beginPath();
        ctx.moveTo(minT.sx, minT.sy);
        ctx.lineTo(maxT.sx, maxT.sy);
        ctx.lineTo(maxB.sx, maxB.sy);
        ctx.lineTo(minB.sx, minB.sy);
        ctx.closePath();
        ctx.fillStyle = bodyGrad;
        ctx.fill();

        // Caps
        [bot, top].forEach(function (ring, idx) {
          ctx.beginPath();
          ring.forEach(function (p, i) { i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); });
          ctx.closePath();
          ctx.fillStyle = rgba(idx ? COL.mint : COL.emerald, idx ? 0.18 : 0.26);
          ctx.fill();
          ctx.strokeStyle = rgba(COL.mint, idx ? 0.92 : 0.62);
          ctx.lineWidth = 1.8;
          ctx.stroke();
        });

        // Inner height & radius construction vectors
        const cBot = proj(0, y0, 0), cTop = proj(0, y1, 0), rim = proj(scaleR, y0, 0);
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = rgba(COL.ice, 0.85);
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(cBot.sx, cBot.sy); ctx.lineTo(cTop.sx, cTop.sy); ctx.stroke();
        ctx.strokeStyle = rgba(COL.mint, 0.95);
        ctx.beginPath(); ctx.moveTo(cBot.sx, cBot.sy); ctx.lineTo(rim.sx, rim.sy); ctx.stroke();
        ctx.restore();

        ctx.fillStyle = rgba(COL.mint, 1);
        ctx.font = "700 12px Geist, sans-serif";
        ctx.fillText("r = " + state.radius.toFixed(1), (cBot.sx + rim.sx) * 0.5 - 12, (cBot.sy + rim.sy) * 0.5 - 8);
        ctx.fillStyle = rgba(COL.ice, 0.95);
        ctx.fillText("h = " + state.height.toFixed(1), cBot.sx + 8, (cBot.sy + cTop.sy) * 0.5);
      } else if (state.mathShape === "cone") {
        const y0 = -scaleH * 0.52, apexY = scaleH * 0.58;
        const apex = proj(0, apexY, 0);
        const segs = 36;
        const base = [];
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * PI * 2;
          base.push(proj(Math.cos(a) * scaleR, y0, Math.sin(a) * scaleR));
        }

        // Cone glass ribs
        for (let i = 0; i < segs; i += 2) {
          ctx.beginPath();
          ctx.moveTo(apex.sx, apex.sy);
          ctx.lineTo(base[i].sx, base[i].sy);
          ctx.strokeStyle = rgba(COL.sage, 0.25);
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        // Filled translucent side
        let minB = base[0], maxB = base[0];
        base.forEach(function (p) { if (p.sx < minB.sx) minB = p; if (p.sx > maxB.sx) maxB = p; });
        const g = ctx.createLinearGradient(minB.sx, apex.sy, maxB.sx, minB.sy);
        g.addColorStop(0, rgba(COL.mint, 0.24));
        g.addColorStop(0.5, rgba(COL.emerald, 0.14));
        g.addColorStop(1, rgba(COL.ice, 0.16));
        ctx.beginPath();
        ctx.moveTo(apex.sx, apex.sy);
        ctx.lineTo(minB.sx, minB.sy);
        ctx.lineTo(maxB.sx, maxB.sy);
        ctx.closePath();
        ctx.fillStyle = g;
        ctx.fill();

        // Base ellipse
        ctx.beginPath();
        base.forEach(function (p, i) { i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); });
        ctx.closePath();
        ctx.fillStyle = rgba(COL.emerald, 0.28);
        ctx.fill();
        ctx.strokeStyle = rgba(COL.mint, 0.78);
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Right-triangle cross section (r, h, l)
        const cBot = proj(0, y0, 0), rim = proj(scaleR, y0, 0);
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = rgba(COL.ice, 0.9);
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(cBot.sx, cBot.sy); ctx.lineTo(apex.sx, apex.sy); ctx.stroke();
        ctx.strokeStyle = rgba(COL.mint, 0.95);
        ctx.beginPath(); ctx.moveTo(cBot.sx, cBot.sy); ctx.lineTo(rim.sx, rim.sy); ctx.stroke();
        ctx.restore();

        // Solid slant height l
        ctx.beginPath(); ctx.moveTo(apex.sx, apex.sy); ctx.lineTo(rim.sx, rim.sy);
        ctx.strokeStyle = rgba(COL.mint, 1); ctx.lineWidth = 2.4; ctx.stroke();

        drawGlossSphere(ctx, apex.sx, apex.sy, 5.5, COL.mint, 1);
        ctx.fillStyle = rgba(COL.mint, 1);
        ctx.font = "700 12px Geist, sans-serif";
        ctx.fillText("l", (apex.sx + rim.sx) * 0.5 + 8, (apex.sy + rim.sy) * 0.5);
        ctx.fillText("r", (cBot.sx + rim.sx) * 0.5, (cBot.sy + rim.sy) * 0.5 + 14);
        ctx.fillStyle = rgba(COL.ice, 0.95);
        ctx.fillText("h", cBot.sx - 14, (cBot.sy + apex.sy) * 0.5);
      } else if (state.mathShape === "sphere") {
        const sr = scaleR * 1.18;
        const center = proj(0, 0, 0);
        // Glass shaded core scaled by morph slider
        if (state.morph > 0.02) {
          drawGlossSphere(ctx, center.sx, center.sy, center.scale * sr, COL.emerald, state.morph * 0.72, 0.58);
        }

        // Latitude rings
        for (let lat = -60; lat <= 60; lat += 30) {
          const phi = (lat * PI) / 180;
          const rr = Math.cos(phi) * sr;
          const yy = Math.sin(phi) * sr;
          ctx.beginPath();
          for (let i = 0; i <= 48; i++) {
            const a = (i / 48) * PI * 2;
            const p = proj(Math.cos(a) * rr, yy, Math.sin(a) * rr);
            i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy);
          }
          ctx.strokeStyle = lat === 0 ? rgba(COL.mint, 0.92) : rgba(COL.sage, 0.38);
          ctx.lineWidth = lat === 0 ? 2.0 : 1.0;
          ctx.stroke();
        }
        // Longitude meridians
        for (let lon = 0; lon < 180; lon += 30) {
          const theta = (lon * PI) / 180;
          ctx.beginPath();
          for (let i = 0; i <= 48; i++) {
            const a = (i / 48) * PI * 2;
            const p = proj(Math.cos(a) * Math.cos(theta) * sr, Math.sin(a) * sr, Math.cos(a) * Math.sin(theta) * sr);
            i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy);
          }
          ctx.strokeStyle = rgba(COL.ice, 0.28);
          ctx.lineWidth = 1.0;
          ctx.stroke();
        }

        // Radius vector r
        const edge = proj(sr, 0, 0);
        ctx.beginPath();
        ctx.moveTo(center.sx, center.sy);
        ctx.lineTo(edge.sx, edge.sy);
        ctx.strokeStyle = rgba(COL.mint, 1);
        ctx.lineWidth = 2.4;
        ctx.stroke();
        drawGlossSphere(ctx, center.sx, center.sy, 5, COL.ice, 1);
        drawGlossSphere(ctx, edge.sx, edge.sy, 5.5, COL.mint, 1);
        ctx.fillStyle = rgba(COL.mint, 1);
        ctx.font = "700 12px Geist, sans-serif";
        ctx.fillText("r = " + state.radius.toFixed(1), (center.sx + edge.sx) * 0.5 - 10, (center.sy + edge.sy) * 0.5 - 10);
      } else {
        // 4D Tesseract / Nested Necker Optical Geometry Illusion
        const a4 = state.time * 0.65;
        const b4 = state.time * 0.42;
        const sizeScale = 0.85 + (state.radius / 6.0) * 0.65;

        const pts = tessVerts.map(function (v) {
          // Rotate in XW plane
          const x1 = v[0] * Math.cos(a4) - v[3] * Math.sin(a4);
          const w1 = v[0] * Math.sin(a4) + v[3] * Math.cos(a4);
          // Rotate in YZ plane
          const y1 = v[1] * Math.cos(b4) - v[2] * Math.sin(b4);
          const z1 = v[1] * Math.sin(b4) + v[2] * Math.cos(b4);
          // 4D -> 3D perspective projection
          const wDist = 2.8;
          const p4 = wDist / (wDist - w1);
          const rp = rotatePoint(x1 * p4 * sizeScale * 0.72, y1 * p4 * sizeScale * 0.72, z1 * p4 * sizeScale * 0.72, rx, ry);
          return { p: project(rp, cx, cy, fov, camDist), z: rp.z, w: w1 };
        });

        // Glass core shimmer if morph > 0
        if (state.morph > 0.05) {
          const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, 110);
          halo.addColorStop(0, rgba(COL.mint, state.morph * 0.22));
          halo.addColorStop(1, "rgba(1,7,4,0)");
          ctx.beginPath();
          ctx.arc(cx, cy, 110, 0, PI * 2);
          ctx.fillStyle = halo;
          ctx.fill();
        }

        // Draw edges with depth-weighted mint/ice luminance
        tessEdges.forEach(function (e) {
          const A = pts[e[0]], B = pts[e[1]];
          const avgW = (A.w + B.w) * 0.5;
          const alpha = clamp(0.45 + avgW * 0.28, 0.22, 0.98);
          ctx.beginPath();
          ctx.moveTo(A.p.sx, A.p.sy);
          ctx.lineTo(B.p.sx, B.p.sy);
          ctx.strokeStyle = avgW > 0 ? rgba(COL.mint, alpha) : rgba(COL.ice, alpha * 0.72);
          ctx.lineWidth = avgW > 0.2 ? 2.1 : 1.2;
          ctx.stroke();
        });

        pts.forEach(function (pt) {
          const rad = clamp(pt.p.scale * (pt.w > 0 ? 0.048 : 0.032), 2.2, 6.2);
          drawGlossSphere(ctx, pt.p.sx, pt.p.sy, rad, pt.w > 0 ? COL.mint : COL.ice, 0.95);
        });
      }
    }

    // ==================== MAIN LOOP ====================
    let lastTs = performance.now();
    let rafId = null;

    function tick(ts) {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (state.playing) {
        state.time += dt;
        if (!state.dragging) {
          state.yaw += dt * (state.topic === "biology" ? 0.28 : 0.34);
        }
      }

      if (state.visible) {
        ctx.clearRect(0, 0, width, height);
        const cx = width * 0.5;
        const isNarrow = width < 480;
        const cy = height * (isNarrow ? 0.58 : 0.52);
        const fov = Math.min(width, height) * (isNarrow ? 1.0 : 1.12);
        const camDist = 5.4;

        if (state.topic === "physics") {
          if (state.physMode === "boyle") renderBoyle(dt, cx, cy, fov, camDist);
          else renderAtom(cx, cy, fov, camDist);
        } else if (state.topic === "biology") {
          renderDNA(cx, cy, fov, camDist);
        } else {
          renderMath(cx, cy, fov, camDist);
        }

        if (axisChip) {
          const degY = Math.round(((state.yaw * 180) / PI) % 360);
          axisChip.textContent = "Y " + (degY < 0 ? degY + 360 : degY) + "° · Drag to Orbit";
        }
      }

      rafId = window.requestAnimationFrame(tick);
    }

    // ==================== EVENTS ====================
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        state.topic = tab.dataset.topic;
        renderHUD();
      });
    });

    if (playBtn) {
      playBtn.addEventListener("click", function () {
        state.playing = !state.playing;
        playBtn.innerHTML = state.playing ? '<i class="fa-solid fa-pause"></i>' : '<i class="fa-solid fa-play"></i>';
        playBtn.setAttribute("aria-label", state.playing ? "Pause 3D animation" : "Play 3D animation");
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        state.yaw = 0.55;
        state.pitch = 0.28;
        state.volume = 5.0;
        state.temp = 300;
        state.atomicZ = 8;
        state.dnaTwist = 1.0;
        state.radius = 3.5;
        state.height = 6.0;
        state.morph = 0.65;
        renderHUD();
      });
    }

    // Pointer / Touch drag-to-orbit camera
    let lastX = 0, lastY = 0;
    stage.addEventListener("pointerdown", function (ev) {
      if (ev.target.closest("button")) return;
      state.dragging = true;
      lastX = ev.clientX;
      lastY = ev.clientY;
      try { stage.setPointerCapture(ev.pointerId); } catch (_) {}
    });
    stage.addEventListener("pointermove", function (ev) {
      if (!state.dragging) return;
      const dx = ev.clientX - lastX;
      const dy = ev.clientY - lastY;
      lastX = ev.clientX;
      lastY = ev.clientY;
      state.yaw += dx * 0.0085;
      state.pitch = clamp(state.pitch + dy * 0.0065, -0.85, 0.92);
    });
    function endDrag() { state.dragging = false; }
    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", endDrag);

    // Pause heavy rendering when scrolled off-screen
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(function (entries) {
        state.visible = entries[0] ? entries[0].isIntersecting : true;
      }, { threshold: 0.05 });
      io.observe(root);
    }

    window.addEventListener("resize", resize);
    resize();
    renderHUD();
    if (playBtn && !state.playing) {
      playBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
    }
    rafId = window.requestAnimationFrame(tick);

    window.addEventListener("beforeunload", function () {
      if (rafId) window.cancelAnimationFrame(rafId);
    });
  }

  document.addEventListener("DOMContentLoaded", initScienceLab);
})();
