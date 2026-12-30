/* ==========================================================================
   Time Tale Learning × Agragami Classes
   Remotion × Manim × Blender-Style 360° Auto-Playing Science & Math Cinema
   - Automatic timed storyboard (5 logical chapters, spring crossfade)
   - Mouse cursor parallax, 3D tilt & gentle hover focus (NO clunky buttons!)
   - 5 high-clarity educational films:
       1. Universe — Sun, Earth & Moon Orbital Mechanics (F = G·m₁m₂ / r²)
       2. Biology — Living DNA Double Helix (A=T, G≡C)
       3. Human Evolution — 360° Orbiting Camera + 500-Particle 3D Morph Illusion
       4. Math · পরিমিতি — Manim Pythagoras Proof + 3D Cone
       5. Physics — 3D Bohr Atom & Harmonic Wave (v = f·λ)
   ========================================================================== */
(function () {
  "use strict";

  const PI = Math.PI;
  const SCENE_DURATION = 8.4; // seconds per educational chapter

  const SCENES = [
    {
      icon: "fa-solid fa-earth-asia",
      topic: "Universe · Solar System",
      topicBn: "মহাবিশ্ব · সৌরজগৎ",
      formula: "F = G·m₁m₂ / r²",
      caption: "Earth orbits the Sun every 365.25 days while the Moon circles Earth every 27.3 days.",
      captionBn: "পৃথিবী 365.25 দিনে সূর্যকে ও চাঁদ 27.3 দিনে পৃথিবীকে প্রদক্ষিণ করে।"
    },
    {
      icon: "fa-solid fa-dna",
      topic: "Biology · DNA Helix",
      topicBn: "জীববিজ্ঞান · DNA হেলিক্স",
      formula: "A = T (2) · G ≡ C (3)",
      caption: "Two strands twist together, locked by hydrogen bonds between matching base pairs.",
      captionBn: "দুটি সূত্র হাইড্রোজেন বন্ডে যুক্ত হয়ে ডাবল হেলিক্স গঠন তৈরি করে।"
    },
    {
      icon: "fa-solid fa-person-walking",
      topic: "Evolution · 360° Particle Morph",
      topicBn: "বিবর্তন · 360° থ্রিডি মডেল",
      formula: "450 cc → 1350 cc",
      caption: "Watch 3D particles swirl as the 360° camera orbits from early primates to modern humans.",
      captionBn: "আদি প্রাইমেট থেকে আধুনিক মানুষ — 360° ক্যামেরায় বিবর্তনের ধাপ।"
    },
    {
      icon: "fa-solid fa-shapes",
      topic: "Math · Geometry & পরিমিতি",
      topicBn: "গণিত · জ্যামিতি ও পরিমিতি",
      formula: "a² + b² = c²  ·  V = ⅓πr²h",
      caption: "Watch right-triangle squares and 3D cone geometry draw themselves step by step.",
      captionBn: "পিথাগোরাসের প্রমাণ এবং শঙ্কুর 3ডি গঠন ধাপে ধাপে দেখে শিখুন।"
    },
    {
      icon: "fa-solid fa-atom",
      topic: "Physics · Atom & Wave",
      topicBn: "ভৌতবিজ্ঞান · পরমাণু ও তরঙ্গ",
      formula: "v = f · λ  ·  K² · L⁸",
      caption: "Electrons move in quantized 3D shells while energy travels as a smooth wave.",
      captionBn: "ইলেকট্রন নির্দিষ্ট কক্ষপথে ঘোরে ও শক্তি তরঙ্গ আকারে প্রবাহিত হয়।"
    }
  ];

  const COL = {
    mint: [8, 223, 156],
    green: [24, 215, 112],
    sage: [89, 185, 155],
    ice: [232, 241, 237],
    mist: [161, 184, 178],
    sunCore: [255, 244, 200],
    sunGlow: [250, 188, 63],
    earthBlue: [56, 189, 218],
    emerald: [14, 77, 55],
    obsidian: [1, 7, 4]
  };

  function rgba(rgb, a) {
    return "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + Math.max(0, Math.min(1, a)).toFixed(3) + ")";
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    const u = clamp(t, 0, 1);
    return 1 - Math.pow(1 - u, 3);
  }

  function easeInOut(t) {
    const u = clamp(t, 0, 1);
    return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  }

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

  function drawGlossSphere(ctx, x, y, r, coreRgb, hiRgb, alpha) {
    if (r <= 0.3 || alpha <= 0.01) return;
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.08, x, y, r);
    g.addColorStop(0, rgba(hiRgb || [255, 255, 255], alpha));
    g.addColorStop(0.32, rgba(coreRgb, alpha * 0.96));
    g.addColorStop(0.82, rgba([Math.round(coreRgb[0] * 0.25), Math.round(coreRgb[1] * 0.3), Math.round(coreRgb[2] * 0.3)], alpha * 0.95));
    g.addColorStop(1, rgba(COL.obsidian, alpha * 0.72));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
  }

  function rotatePt(x, y, z, rx, ry) {
    const cy = Math.cos(ry), sy = Math.sin(ry);
    const x1 = x * cy - z * sy;
    const z1 = x * sy + z * cy;
    const cx = Math.cos(rx), sx = Math.sin(rx);
    return {
      x: x1,
      y: y * cx - z1 * sx,
      z: y * sx + z1 * cx
    };
  }

  function project(p, cx, cy, fov, dist) {
    const s = fov / Math.max(1, p.z + dist);
    return { sx: cx + p.x * s, sy: cy - p.y * s, scale: s, z: p.z };
  }

  // ==================== 3D HUMAN EVOLUTION PARTICLE MODEL ====================
  // Pre-build 4 anatomically readable 3D particle clouds (500 particles each)
  // with deterministic part mapping so every particle morphs cleanly from bone -> bone!
  const EVO_STAGES = [
    { name: "Early Primate", years: "~6M yrs ago", cc: "450 cc", lean: 0.78, hipY: -0.26, kneeBend: 0.42, armLen: 0.92, armSwing: 0.42, headR: 0.19, heightScale: 0.78, shoulderW: 0.26 },
    { name: "Australopithecus", years: "~3M yrs ago", cc: "520 cc", lean: 0.46, hipY: -0.14, kneeBend: 0.24, armLen: 0.78, armSwing: 0.25, headR: 0.21, heightScale: 0.86, shoulderW: 0.25 },
    { name: "Homo erectus", years: "~1.5M yrs ago", cc: "950 cc", lean: 0.16, hipY: -0.04, kneeBend: 0.08, armLen: 0.68, armSwing: 0.14, headR: 0.23, heightScale: 0.95, shoulderW: 0.24 },
    { name: "Homo sapiens", years: "Today", cc: "1350 cc", lean: 0.0, hipY: 0.02, kneeBend: 0.0, armLen: 0.63, armSwing: 0.06, headR: 0.255, heightScale: 1.03, shoulderW: 0.25 }
  ];

  function buildEvolutionCloud(stageCfg, seed) {
    const r = mulberry32(seed);
    const pts = [];
    const s = stageCfg.heightScale;

    function addCapsule(ax, ay, az, bx, by, bz, rad, count, kind) {
      for (let i = 0; i < count; i++) {
        const t = r();
        const ang = r() * PI * 2;
        const rr = rad * (0.45 + r() * 0.55);
        pts.push({
          x: lerp(ax, bx, t) + Math.cos(ang) * rr * 0.78,
          y: lerp(ay, by, t) + (r() - 0.5) * rr * 0.35,
          z: lerp(az, bz, t) + Math.sin(ang) * rr * 0.92,
          kind: kind
        });
      }
    }

    function addSphere(cx, cy, cz, rad, count, kind, flattenZ) {
      const fz = flattenZ || 1.0;
      for (let i = 0; i < count; i++) {
        const u = r(), v = r();
        const theta = 2 * PI * u;
        const phi = Math.acos(2 * v - 1);
        const rr = rad * (0.68 + 0.32 * Math.pow(r(), 0.5));
        pts.push({
          x: cx + rr * Math.sin(phi) * Math.cos(theta),
          y: cy + rr * Math.cos(phi),
          z: cz + rr * Math.sin(phi) * Math.sin(theta) * fz,
          kind: kind
        });
      }
    }

    const hipX = -Math.sin(stageCfg.lean) * 0.14;
    const hipY = stageCfg.hipY * s;
    const spineLen = 0.66 * s;
    const shX = hipX + Math.sin(stageCfg.lean) * spineLen;
    const shY = hipY + Math.cos(stageCfg.lean) * spineLen;
    const neckX = shX + Math.sin(stageCfg.lean) * 0.14;
    const neckY = shY + Math.cos(stageCfg.lean) * 0.14;
    const headX = neckX + Math.sin(stageCfg.lean) * (stageCfg.headR * 0.9);
    const headY = neckY + Math.cos(stageCfg.lean) * (stageCfg.headR * 1.1);

    // 1. Cranium / Brain constellation (110 pts)
    addSphere(headX, headY, 0, stageCfg.headR * s, 90, "head", 0.88);
    // Glowing inner neural core (20 pts)
    addSphere(headX + 0.02, headY + 0.04, 0, stageCfg.headR * 0.52 * s, 20, "brain", 0.85);

    // 2. Torso & Pelvis volumetric ribcage (140 pts)
    addCapsule(hipX, hipY, 0, shX, shY, 0, 0.21 * s, 110, "torso");
    addSphere(hipX, hipY + 0.02, 0, 0.18 * s, 30, "torso", 0.9);

    // 3. Arms (left + right = 100 pts)
    const armL = stageCfg.armLen * s;
    const shW = stageCfg.shoulderW;
    // Left arm (swings forward)
    const lElbX = shX + Math.sin(stageCfg.armSwing + stageCfg.lean * 0.4) * armL * 0.5;
    const lElbY = shY - Math.cos(stageCfg.armSwing) * armL * 0.5;
    const lHandX = lElbX + Math.sin(stageCfg.armSwing * 1.3 + 0.18) * armL * 0.5;
    const lHandY = lElbY - Math.cos(stageCfg.armSwing * 0.8) * armL * 0.5;
    addCapsule(shX, shY - 0.04, shW, lElbX, lElbY, shW + 0.02, 0.068, 26, "limb");
    addCapsule(lElbX, lElbY, shW + 0.02, lHandX, lHandY, shW + 0.01, 0.056, 24, "limb");

    // Right arm (swings backward slightly)
    const rElbX = shX + Math.sin(-stageCfg.armSwing * 0.55 + stageCfg.lean * 0.4) * armL * 0.5;
    const rElbY = shY - Math.cos(stageCfg.armSwing * 0.55) * armL * 0.5;
    const rHandX = rElbX + Math.sin(0.05) * armL * 0.5;
    const rHandY = rElbY - armL * 0.48;
    addCapsule(shX, shY - 0.04, -shW, rElbX, rElbY, -shW - 0.02, 0.068, 26, "limb");
    addCapsule(rElbX, rElbY, -shW - 0.02, rHandX, rHandY, -shW - 0.01, 0.056, 24, "limb");

    // 4. Legs (left + right = 130 pts)
    const footY = -1.04;
    const legSpan = hipY - footY;
    const lKneeX = hipX + 0.16 + stageCfg.kneeBend * 0.34;
    const lKneeY = hipY - legSpan * 0.48;
    const lFootX = hipX + 0.24 - stageCfg.kneeBend * 0.12;
    addCapsule(hipX, hipY - 0.02, 0.11, lKneeX, lKneeY, 0.12, 0.085, 34, "limb");
    addCapsule(lKneeX, lKneeY, 0.12, lFootX, footY, 0.12, 0.065, 31, "limb");

    const rKneeX = hipX - 0.11 + stageCfg.kneeBend * 0.28;
    const rKneeY = hipY - legSpan * 0.48;
    const rFootX = hipX - 0.22 - stageCfg.kneeBend * 0.05;
    addCapsule(hipX, hipY - 0.02, -0.11, rKneeX, rKneeY, -0.12, 0.085, 34, "limb");
    addCapsule(rKneeX, rKneeY, -0.12, rFootX, footY, -0.12, 0.065, 31, "limb");

    // 5. Ambient floating aura/timeline dust (20 pts)
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * PI * 2;
      pts.push({
        x: Math.cos(ang) * (0.85 + r() * 0.4),
        y: -0.95 + r() * 1.9,
        z: Math.sin(ang) * (0.85 + r() * 0.4),
        kind: "aura"
      });
    }

    return pts;
  }

  // Generate clouds using IDENTICAL seed for stable bone-to-bone particle interpolation
  const EVO_CLOUDS = EVO_STAGES.map(function (cfg) {
    return buildEvolutionCloud(cfg, 90210);
  });

  function initCinema() {
    const stage = document.getElementById("ttl-cine-visual");
    const canvas = document.getElementById("ttl-cine-canvas");
    if (!stage || !canvas) return;
    const ctx = canvas.getContext("2d");

    const topicEl = document.getElementById("ttl-cine-topic");
    const iconEl = document.getElementById("ttl-cine-icon");
    const formulaEl = document.getElementById("ttl-cine-formula");
    const captionEl = document.getElementById("ttl-cine-caption");
    const idxEl = document.getElementById("ttl-cine-idx");
    const segs = Array.prototype.slice.call(stage.querySelectorAll(".ttl-cine-seg"));

    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 640, height = 460, dpr = 1;
    function resize() {
      const rect = stage.getBoundingClientRect();
      width = Math.max(240, rect.width);
      height = Math.max(240, rect.height);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const rng = mulberry32(42071);
    const stars = [];
    for (let i = 0; i < 72; i++) {
      stars.push({
        x: rng(),
        y: rng(),
        r: 0.6 + rng() * 1.4,
        tw: rng() * PI * 2,
        depth: 0.3 + rng() * 0.9,
        mint: i % 6 === 0
      });
    }

    let sceneIdx = 0;
    let sceneClock = 0;
    let totalTime = 0;
    let hovered = false;
    let visible = true;
    let mx = 0, my = 0;
    let smx = 0, smy = 0;

    function applySceneMeta(idx) {
      const sc = SCENES[idx];
      if (!sc) return;
      const isBn = window.TTL_I18N && window.TTL_I18N.getLang() === "bn";
      if (topicEl) topicEl.textContent = isBn && sc.topicBn ? sc.topicBn : sc.topic;
      if (iconEl) iconEl.className = sc.icon;
      if (formulaEl) formulaEl.textContent = sc.formula;
      if (captionEl) captionEl.textContent = isBn && sc.captionBn ? sc.captionBn : sc.caption;
      if (idxEl) idxEl.textContent = "0" + (idx + 1) + " / 0" + SCENES.length;
    }

    window.addEventListener("ttl:langchange", function () {
      applySceneMeta(sceneIdx);
    });

    function goToScene(idx) {
      sceneIdx = (idx + SCENES.length) % SCENES.length;
      sceneClock = 0;
      applySceneMeta(sceneIdx);
    }

    segs.forEach(function (seg, i) {
      seg.addEventListener("pointerenter", function () { goToScene(i); });
      seg.addEventListener("click", function () { goToScene(i); });
    });

    stage.addEventListener("pointerenter", function (ev) {
      if (ev.pointerType !== "touch") hovered = true;
    });
    stage.addEventListener("pointerleave", function () {
      hovered = false;
      mx = 0;
      my = 0;
      stage.style.setProperty("--cx-rx", "0deg");
      stage.style.setProperty("--cx-ry", "0deg");
    });
    stage.addEventListener("pointermove", function (ev) {
      if (ev.pointerType === "touch") return;
      const r = stage.getBoundingClientRect();
      mx = ((ev.clientX - r.left) / r.width - 0.5) * 2;
      my = ((ev.clientY - r.top) / r.height - 0.5) * 2;
      if (!reduce) {
        stage.style.setProperty("--cx-rx", (-my * 3.2).toFixed(2) + "deg");
        stage.style.setProperty("--cx-ry", (mx * 3.8).toFixed(2) + "deg");
      }
    });

    function drawStarfield(alpha) {
      stars.forEach(function (s) {
        const px = ((s.x * width + smx * s.depth * 14) + width) % width;
        const py = ((s.y * height + smy * s.depth * 10) + height) % height;
        const tw = 0.45 + 0.55 * Math.sin(totalTime * 1.4 + s.tw);
        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, PI * 2);
        ctx.fillStyle = rgba(s.mint ? COL.mint : COL.ice, tw * 0.55 * alpha);
        ctx.fill();
      });
    }

    // ==================== SCENE 1: UNIVERSE (SUN · EARTH · MOON) ====================
    function drawUniverse(alpha) {
      const cx = width * 0.5 + smx * 8;
      const cy = height * 0.46 + smy * 6;
      const scale = Math.min(width, height) / 420;
      const orbitA = 148 * scale;
      const orbitB = 72 * scale;
      const tilt = -0.18 + smy * 0.06;

      const dust = ctx.createRadialGradient(cx, cy, 8, cx, cy, 210 * scale);
      dust.addColorStop(0, rgba(COL.sunGlow, 0.14 * alpha));
      dust.addColorStop(0.38, rgba(COL.mint, 0.09 * alpha));
      dust.addColorStop(1, "rgba(1,7,4,0)");
      ctx.fillStyle = dust;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);

      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = rgba(COL.mist, 0.16 * alpha);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-orbitA - 22 * scale, 0);
      ctx.lineTo(orbitA + 22 * scale, 0);
      ctx.moveTo(0, -orbitB - 18 * scale);
      ctx.lineTo(0, orbitB + 18 * scale);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.ellipse(0, 0, orbitA, orbitB, 0, 0, PI * 2);
      ctx.strokeStyle = rgba(COL.mint, 0.34 * alpha);
      ctx.lineWidth = 1.4;
      ctx.stroke();

      const eAng = totalTime * 0.44 + smx * 0.25;
      const ex = Math.cos(eAng) * orbitA;
      const ey = Math.sin(eAng) * orbitB;

      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const a = eAng - i * 0.045;
        const wx = Math.cos(a) * orbitA, wy = Math.sin(a) * orbitB;
        i ? ctx.lineTo(wx, wy) : ctx.moveTo(wx, wy);
      }
      ctx.strokeStyle = rgba(COL.mint, 0.65 * alpha);
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = rgba(COL.sunGlow, 0.32 * alpha);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-18 * scale, 0);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);

      const sunX = -18 * scale, sunY = 0;
      const sunR = 30 * scale, earthR = 12.5 * scale, moonOrbitR = 29 * scale;
      const mAng = totalTime * 2.15;
      const mxPos = ex + Math.cos(mAng) * moonOrbitR;
      const myPos = ey + Math.sin(mAng) * (moonOrbitR * 0.62);
      const earthInFront = Math.sin(eAng) >= 0;

      function drawSun() {
        const pulse = 1 + 0.06 * Math.sin(totalTime * 2.2);
        const corona = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 2.6 * pulse);
        corona.addColorStop(0, rgba(COL.sunCore, 0.92 * alpha));
        corona.addColorStop(0.28, rgba(COL.sunGlow, 0.56 * alpha));
        corona.addColorStop(0.62, rgba(COL.mint, 0.14 * alpha));
        corona.addColorStop(1, "rgba(1,7,4,0)");
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunR * 2.6 * pulse, 0, PI * 2);
        ctx.fillStyle = corona;
        ctx.fill();

        const core = ctx.createRadialGradient(sunX - sunR * 0.25, sunY - sunR * 0.25, 2, sunX, sunY, sunR);
        core.addColorStop(0, rgba([255, 252, 232], alpha));
        core.addColorStop(0.55, rgba(COL.sunGlow, alpha));
        core.addColorStop(1, rgba([217, 119, 6], alpha));
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunR, 0, PI * 2);
        ctx.fillStyle = core;
        ctx.fill();

        ctx.fillStyle = rgba(COL.sunCore, 0.85 * alpha);
        ctx.font = "700 " + Math.round(10 * scale) + "px Geist, sans-serif";
        ctx.fillText("SUN", sunX - 11 * scale, sunY + sunR + 15 * scale);
      }

      function drawEarthMoon() {
        ctx.beginPath();
        ctx.ellipse(ex, ey, moonOrbitR, moonOrbitR * 0.62, 0.25, 0, PI * 2);
        ctx.strokeStyle = rgba(COL.ice, 0.28 * alpha);
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.beginPath();
        for (let i = 0; i <= 14; i++) {
          const a = mAng - i * 0.12;
          const tx = ex + Math.cos(a) * moonOrbitR;
          const ty = ey + Math.sin(a) * (moonOrbitR * 0.62);
          i ? ctx.lineTo(tx, ty) : ctx.moveTo(tx, ty);
        }
        ctx.strokeStyle = rgba(COL.ice, 0.55 * alpha);
        ctx.lineWidth = 1.4;
        ctx.stroke();

        const moonBehind = Math.sin(mAng) < 0;
        const drawMoon = function () {
          drawGlossSphere(ctx, mxPos, myPos, 4.8 * scale, COL.ice, [255, 255, 255], alpha);
          ctx.fillStyle = rgba(COL.mist, 0.86 * alpha);
          ctx.font = "600 " + Math.round(9 * scale) + "px Geist, sans-serif";
          ctx.fillText("MOON", mxPos + 7 * scale, myPos + 3 * scale);
        };
        if (moonBehind) drawMoon();

        const atmo = ctx.createRadialGradient(ex, ey, earthR * 0.6, ex, ey, earthR * 1.9);
        atmo.addColorStop(0, rgba(COL.mint, 0.36 * alpha));
        atmo.addColorStop(0.55, rgba(COL.earthBlue, 0.18 * alpha));
        atmo.addColorStop(1, "rgba(1,7,4,0)");
        ctx.beginPath();
        ctx.arc(ex, ey, earthR * 1.9, 0, PI * 2);
        ctx.fillStyle = atmo;
        ctx.fill();

        drawGlossSphere(ctx, ex, ey, earthR, COL.earthBlue, COL.mint, alpha);
        ctx.save();
        ctx.beginPath();
        ctx.arc(ex, ey, earthR * 0.92, 0, PI * 2);
        ctx.clip();
        ctx.fillStyle = rgba(COL.mint, 0.6 * alpha);
        const shift = ((totalTime * 10) % (earthR * 2.2)) - earthR * 1.1;
        ctx.beginPath();
        ctx.ellipse(ex + shift, ey - earthR * 0.15, earthR * 0.52, earthR * 0.35, 0.4, 0, PI * 2);
        ctx.fill();
        ctx.restore();

        if (!moonBehind) drawMoon();
        ctx.fillStyle = rgba(COL.ice, 0.92 * alpha);
        ctx.font = "700 " + Math.round(9.5 * scale) + "px Geist, sans-serif";
        ctx.fillText("EARTH", ex - 15 * scale, ey + earthR + 14 * scale);
      }

      if (earthInFront) { drawSun(); drawEarthMoon(); }
      else { drawEarthMoon(); drawSun(); }
      ctx.restore();
    }

    // ==================== SCENE 2: BIOLOGY (LIVING DNA DOUBLE HELIX) ====================
    function drawDNA(alpha) {
      const cx = width * 0.5 + smx * 10;
      const cy = height * 0.46 + smy * 6;
      const fov = Math.min(width, height) * 1.15;
      const dist = 5.0;
      const rx = 0.2 + smy * 0.22;
      const ry = totalTime * 0.35 + smx * 0.4;
      const pairs = 20;
      const rad = 0.85;
      const span = 2.95;
      const phase = totalTime * 0.9;
      const drawables = [];

      for (let i = 0; i < pairs; i++) {
        const y = ((i / (pairs - 1)) - 0.5) * span;
        const theta = (i - pairs * 0.5) * (PI / 5) + phase;
        const rpA = rotatePt(Math.cos(theta) * rad, y, Math.sin(theta) * rad, rx, ry);
        const rpB = rotatePt(-Math.cos(theta) * rad, y, -Math.sin(theta) * rad, rx, ry);
        const isGC = (i % 3 === 0 || i % 5 === 1);
        drawables.push({
          type: "rung",
          z: (rpA.z + rpB.z) * 0.5,
          a: project(rpA, cx, cy, fov, dist),
          b: project(rpB, cx, cy, fov, dist),
          isGC: isGC
        });
        drawables.push({ type: "node", z: rpA.z, p: project(rpA, cx, cy, fov, dist), rgb: COL.mint });
        drawables.push({ type: "node", z: rpB.z, p: project(rpB, cx, cy, fov, dist), rgb: COL.ice });
      }

      drawables.sort(function (a, b) { return b.z - a.z; });
      drawables.forEach(function (d) {
        const da = clamp(1.04 - d.z * 0.22, 0.28, 1) * alpha;
        if (d.type === "rung") {
          const mxp = (d.a.sx + d.b.sx) * 0.5;
          const myp = (d.a.sy + d.b.sy) * 0.5;
          ctx.lineCap = "round";
          ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(d.a.sx, d.a.sy); ctx.lineTo(mxp, myp);
          ctx.strokeStyle = rgba(d.isGC ? COL.mint : COL.sage, da * 0.85); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(mxp, myp); ctx.lineTo(d.b.sx, d.b.sy);
          ctx.strokeStyle = rgba(d.isGC ? COL.sage : COL.ice, da * 0.8); ctx.stroke();
          const bonds = d.isGC ? 3 : 2;
          const dx = d.b.sx - d.a.sx, dy = d.b.sy - d.a.sy;
          const len = Math.max(1, Math.hypot(dx, dy));
          for (let b = 0; b < bonds; b++) {
            const off = (b - (bonds - 1) * 0.5) * 6;
            ctx.beginPath();
            ctx.arc(mxp + (dx / len) * off, myp + (dy / len) * off, 1.8, 0, PI * 2);
            ctx.fillStyle = rgba(d.isGC ? COL.mint : COL.ice, da);
            ctx.fill();
          }
        } else {
          drawGlossSphere(ctx, d.p.sx, d.p.sy, clamp(d.p.scale * 0.088, 3.8, 11.5), d.rgb, [255, 255, 255], da);
        }
      });
    }

    // ==================== SCENE 3: HUMAN EVOLUTION (360° CAMERA + 500 PARTICLE MORPH) ====================
    function drawHumanEvolution(alpha, progress) {
      const cx = width * 0.5 + smx * 6;
      const cy = height * 0.46 + smy * 4;
      const scale = Math.min(width, height) / 420;
      const fov = 415 * scale;
      const dist = 4.05;

      // Full continuous 360° Blender camera orbit across the chapter!
      const camYaw = progress * PI * 2 + smx * 0.55 - 0.35;
      const camPitch = 0.14 + Math.sin(progress * PI * 2) * 0.08 + smy * 0.18;

      // Map chapter progress (0..1) cleanly through the 4 evolution stages
      const stageFloat = clamp(progress * 3.15, 0, 3);
      const sA = Math.min(3, Math.floor(stageFloat));
      const sB = Math.min(3, sA + 1);
      const rawT = stageFloat - sA;
      // Hold slightly on each silhouette, then swirl sharply into the next
      const morphT = easeInOut(clamp((rawT - 0.14) / 0.72, 0, 1));
      const swirlAmp = Math.sin(morphT * PI) * 0.28; // Blender vortex swirl peak mid-morph!

      // Draw 360° calibrated orbital floor rings under the evolving figure
      const floorY = -1.06;
      [0.72, 1.18, 1.56].forEach(function (rr, i) {
        ctx.beginPath();
        for (let k = 0; k <= 56; k++) {
          const ang = (k / 56) * PI * 2;
          const p = project(rotatePt(Math.cos(ang) * rr, floorY, Math.sin(ang) * rr, camPitch, camYaw), cx, cy, fov, dist);
          k ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy);
        }
        ctx.strokeStyle = rgba(i === 0 ? COL.mint : COL.mist, (i === 0 ? 0.36 : 0.12) * alpha);
        ctx.lineWidth = i === 0 ? 1.5 : 1;
        ctx.stroke();
      });

      // Floor spotlight pool
      const poolPt = project(rotatePt(0, floorY, 0, camPitch, camYaw), cx, cy, fov, dist);
      const pool = ctx.createRadialGradient(poolPt.sx, poolPt.sy, 4, poolPt.sx, poolPt.sy, 115 * scale);
      pool.addColorStop(0, rgba(COL.mint, 0.22 * alpha));
      pool.addColorStop(0.55, rgba(COL.emerald, 0.1 * alpha));
      pool.addColorStop(1, "rgba(1,7,4,0)");
      ctx.beginPath();
      ctx.ellipse(poolPt.sx, poolPt.sy, 115 * scale, 36 * scale, 0, 0, PI * 2);
      ctx.fillStyle = pool;
      ctx.fill();

      // Interpolate all 500 volumetric particles with swirling vortex illusion
      const cloudA = EVO_CLOUDS[sA];
      const cloudB = EVO_CLOUDS[sB];
      const rendered = [];
      const count = cloudA.length;

      for (let i = 0; i < count; i++) {
        const a = cloudA[i], b = cloudB[i];
        let x = lerp(a.x, b.x, morphT);
        let y = lerp(a.y, b.y, morphT);
        let z = lerp(a.z, b.z, morphT);

        // Golden-spiral vortex dispersion during morph transitions (Blender Geo-Nodes look)
        if (swirlAmp > 0.002) {
          const ang = (i * 0.21) + totalTime * 2.4;
          x += Math.cos(ang) * swirlAmp;
          z += Math.sin(ang) * swirlAmp;
          y += Math.sin(ang * 1.7) * swirlAmp * 0.4;
        }

        // Gentle living breathing micro-float on aura/brain particles
        if (a.kind === "aura") {
          const rotA = totalTime * 0.55;
          const ax = x * Math.cos(rotA) - z * Math.sin(rotA);
          const az = x * Math.sin(rotA) + z * Math.cos(rotA);
          x = ax; z = az;
        }

        const rp = rotatePt(x, y, z, camPitch, camYaw);
        rendered.push({ p: project(rp, cx, cy, fov, dist), z: rp.z, kind: a.kind });
      }

      // Depth-sort back to front
      rendered.sort(function (u, v) { return v.z - u.z; });
      const brainBoost = stageFloat / 3; // grows brighter toward Homo sapiens!

      for (let i = 0; i < rendered.length; i++) {
        const it = rendered[i];
        const depthAlpha = clamp(1.06 - it.z * 0.34, 0.2, 1) * alpha;
        let rgb = COL.sage;
        let rad = clamp(it.p.scale * 0.028, 1.3, 4.0);

        if (it.kind === "brain") {
          rgb = COL.mint;
          rad = clamp(it.p.scale * (0.036 + brainBoost * 0.022), 2.2, 6.2);
        } else if (it.kind === "head") {
          rgb = brainBoost > 0.5 ? COL.mint : COL.ice;
          rad = clamp(it.p.scale * 0.031, 1.6, 4.5);
        } else if (it.kind === "torso") {
          rgb = COL.ice;
          rad = clamp(it.p.scale * 0.029, 1.4, 4.2);
        } else if (it.kind === "aura") {
          rgb = COL.mint;
          rad = clamp(it.p.scale * 0.022, 1.1, 3.2);
        }

        ctx.beginPath();
        ctx.arc(it.p.sx, it.p.sy, rad, 0, PI * 2);
        ctx.fillStyle = rgba(rgb, it.kind === "aura" ? depthAlpha * 0.55 : depthAlpha * 0.92);
        ctx.fill();

        // Crisp specular core highlight on close brain/head particles
        if ((it.kind === "brain" || (it.kind === "head" && it.z < -0.1)) && depthAlpha > 0.65) {
          ctx.beginPath();
          ctx.arc(it.p.sx, it.p.sy, rad * 0.45, 0, PI * 2);
          ctx.fillStyle = rgba([255, 255, 255], depthAlpha * 0.75);
          ctx.fill();
        }
      }

      // Clean floating evolution stage indicator inside viewport
      const activeStage = EVO_STAGES[Math.min(3, Math.round(stageFloat))];
      const deg = Math.round(((camYaw * 180) / PI) % 360);
      const degLabel = (deg < 0 ? deg + 360 : deg) + "°";

      ctx.save();
      ctx.fillStyle = rgba(COL.mint, 0.96 * alpha);
      ctx.font = "700 " + Math.round(12 * scale) + "px Geist, sans-serif";
      ctx.fillText(activeStage.name + "  ·  " + activeStage.cc, 18, height - 102);
      ctx.fillStyle = rgba(COL.mist, 0.85 * alpha);
      ctx.font = "600 " + Math.round(10.5 * scale) + "px Geist, sans-serif";
      ctx.fillText(activeStage.years + "  ·  Cam " + degLabel, 18, height - 86);
      ctx.restore();
    }

    // ==================== SCENE 4: MATH (MANIM PYTHAGORAS + 3D CONE) ====================
    function drawMath(alpha, progress) {
      const drawP = easeInOut(clamp(progress * 2.2, 0, 1));
      const scale = Math.min(width, height) / 420;
      const cy = height * (width < 480 ? 0.39 : 0.45) + smy * 5;

      const px = width * 0.27 + smx * 6;
      const a = 56 * scale, b = 74 * scale;
      const x0 = px - b * 0.35, y0 = cy + a * 0.45;
      const pA = { x: x0, y: y0 }, pB = { x: x0 + b, y: y0 }, pC = { x: x0, y: y0 - a };

      function drawSquarePoly(pts, rgb, fillA, tDraw) {
        if (tDraw <= 0.01) return;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        const total = pts.length, segFloat = tDraw * total;
        for (let i = 0; i < total; i++) {
          const next = pts[(i + 1) % total], cur = pts[i];
          if (segFloat >= i + 1) ctx.lineTo(next.x, next.y);
          else if (segFloat > i) {
            const f = segFloat - i;
            ctx.lineTo(cur.x + (next.x - cur.x) * f, cur.y + (next.y - cur.y) * f);
          }
        }
        if (tDraw >= 0.99) {
          ctx.closePath();
          ctx.fillStyle = rgba(rgb, fillA * alpha);
          ctx.fill();
        }
        ctx.strokeStyle = rgba(rgb, 0.86 * alpha);
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      drawSquarePoly([pA, pC, { x: pC.x - a, y: pC.y }, { x: pA.x - a, y: pA.y }], COL.sage, 0.16, clamp(drawP * 1.6, 0, 1));
      drawSquarePoly([pA, pB, { x: pB.x, y: pB.y + b }, { x: pA.x, y: pA.y + b }], COL.ice, 0.12, clamp((drawP - 0.18) * 1.6, 0, 1));
      const dx = pB.x - pC.x, dy = pB.y - pC.y;
      drawSquarePoly([pC, pB, { x: pB.x + dy, y: pB.y - dx }, { x: pC.x + dy, y: pC.y - dx }], COL.mint, 0.18, clamp((drawP - 0.35) * 1.6, 0, 1));

      ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.lineTo(pC.x, pC.y); ctx.closePath();
      ctx.fillStyle = rgba(COL.mint, 0.12 * alpha); ctx.fill();
      ctx.strokeStyle = rgba(COL.ice, 0.95 * alpha); ctx.lineWidth = 2.2; ctx.stroke();

      ctx.strokeStyle = rgba(COL.mint, 0.9 * alpha); ctx.lineWidth = 1.4;
      ctx.strokeRect(pA.x, pA.y - 10 * scale, 10 * scale, 10 * scale);

      ctx.fillStyle = rgba(COL.mint, 0.95 * alpha);
      ctx.font = "700 " + Math.round(12 * scale) + "px Geist, sans-serif";
      ctx.fillText("a²", x0 - a * 0.62, y0 - a * 0.42);
      ctx.fillStyle = rgba(COL.ice, 0.92 * alpha);
      ctx.fillText("b²", x0 + b * 0.42, y0 + b * 0.56);
      ctx.fillStyle = rgba(COL.mint, 1);
      ctx.fillText("c²", (pC.x + pB.x) * 0.5 + dy * 0.52 - 5, (pC.y + pB.y) * 0.5 - dx * 0.52);

      const rx = 0.28 + smy * 0.18, ry = totalTime * 0.65 + smx * 0.35;
      const fov = 340 * scale, dist = 4.6;
      const cx3 = width * 0.72, cy3 = cy + 6 * scale;
      const rad = 1.02, yBot = -0.95, yApex = 1.15;
      const apex = project(rotatePt(0, yApex, 0, rx, ry), cx3, cy3, fov, dist);
      const basePts = [];
      for (let i = 0; i <= 32; i++) {
        const ang = (i / 32) * PI * 2;
        basePts.push(project(rotatePt(Math.cos(ang) * rad, yBot, Math.sin(ang) * rad, rx, ry), cx3, cy3, fov, dist));
      }
      for (let i = 0; i < 32; i += 2) {
        ctx.beginPath(); ctx.moveTo(apex.sx, apex.sy); ctx.lineTo(basePts[i].sx, basePts[i].sy);
        ctx.strokeStyle = rgba(COL.sage, 0.34 * alpha); ctx.lineWidth = 1; ctx.stroke();
      }
      ctx.beginPath();
      basePts.forEach(function (p, i) { i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); });
      ctx.closePath();
      ctx.fillStyle = rgba(COL.emerald, 0.34 * alpha); ctx.fill();
      ctx.strokeStyle = rgba(COL.mint, 0.92 * alpha); ctx.lineWidth = 1.9; ctx.stroke();

      const cBot = project(rotatePt(0, yBot, 0, rx, ry), cx3, cy3, fov, dist);
      const rim = project(rotatePt(rad, yBot, 0, rx, ry), cx3, cy3, fov, dist);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = rgba(COL.ice, 0.9 * alpha); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cBot.sx, cBot.sy); ctx.lineTo(apex.sx, apex.sy); ctx.stroke();
      ctx.strokeStyle = rgba(COL.mint, 0.95 * alpha);
      ctx.beginPath(); ctx.moveTo(cBot.sx, cBot.sy); ctx.lineTo(rim.sx, rim.sy); ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath(); ctx.moveTo(apex.sx, apex.sy); ctx.lineTo(rim.sx, rim.sy);
      ctx.strokeStyle = rgba(COL.mint, 1 * alpha); ctx.lineWidth = 2.4; ctx.stroke();
      drawGlossSphere(ctx, apex.sx, apex.sy, 5 * scale, COL.mint, [255, 255, 255], alpha);
      ctx.fillStyle = rgba(COL.mint, alpha);
      ctx.font = "700 " + Math.round(12 * scale) + "px Geist, sans-serif";
      ctx.fillText("l", (apex.sx + rim.sx) * 0.5 + 8, (apex.sy + rim.sy) * 0.5);
      ctx.fillText("r", (cBot.sx + rim.sx) * 0.5, (cBot.sy + rim.sy) * 0.5 + 14);
      ctx.fillStyle = rgba(COL.ice, alpha);
      ctx.fillText("h", cBot.sx - 14, (cBot.sy + apex.sy) * 0.5);
    }

    // ==================== SCENE 5: PHYSICS (BOHR ATOM + HARMONIC WAVE) ====================
    function drawPhysics(alpha) {
      const cx = width * 0.5 + smx * 8, cy = height * 0.4 + smy * 5;
      const scale = Math.min(width, height) / 420;
      const fov = 360 * scale, dist = 4.9;
      const rx = 0.34 + smy * 0.22, ry = totalTime * 0.25 + smx * 0.35;

      const shells = [
        { r: 0.72, count: 2, tx: 0.42, tz: 0.16, sp: 1.8 },
        { r: 1.24, count: 6, tx: -0.55, tz: 0.68, sp: -1.15 },
        { r: 1.66, count: 4, tx: 0.96, tz: -0.42, sp: 0.85 }
      ];

      function orbit(rad, ang, tx, tz) {
        const x0 = Math.cos(ang) * rad, z0 = Math.sin(ang) * rad;
        const y1 = -z0 * Math.sin(tx), z1 = z0 * Math.cos(tx);
        return rotatePt(x0 * Math.cos(tz) - y1 * Math.sin(tz), x0 * Math.sin(tz) + y1 * Math.cos(tz), z1, rx, ry);
      }

      shells.forEach(function (s, idx) {
        ctx.beginPath();
        for (let i = 0; i <= 64; i++) {
          const p = project(orbit(s.r, (i / 64) * PI * 2, s.tx, s.tz), cx, cy, fov, dist);
          i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy);
        }
        ctx.strokeStyle = rgba(idx === 0 ? COL.mint : COL.sage, 0.35 * alpha);
        ctx.lineWidth = 1.25; ctx.stroke();
        for (let e = 0; e < s.count; e++) {
          const p = project(orbit(s.r, (e / s.count) * PI * 2 + totalTime * s.sp, s.tx, s.tz), cx, cy, fov, dist);
          drawGlossSphere(ctx, p.sx, p.sy, clamp(p.scale * 0.08, 3.2, 8.5), COL.mint, [255, 255, 255], alpha);
        }
      });

      const nucHalo = ctx.createRadialGradient(cx, cy, 2, cx, cy, 38 * scale);
      nucHalo.addColorStop(0, rgba(COL.mint, 0.72 * alpha));
      nucHalo.addColorStop(0.55, rgba(COL.emerald, 0.25 * alpha));
      nucHalo.addColorStop(1, "rgba(1,7,4,0)");
      ctx.beginPath(); ctx.arc(cx, cy, 38 * scale, 0, PI * 2); ctx.fillStyle = nucHalo; ctx.fill();
      drawGlossSphere(ctx, cx, cy, 13 * scale, COL.mint, COL.ice, alpha);

      const wy = height * 0.72, wStart = width * 0.14, wSpan = width * 0.72, wAmp = 18 * scale;
      ctx.beginPath(); ctx.moveTo(wStart, wy); ctx.lineTo(wStart + wSpan, wy);
      ctx.strokeStyle = rgba(COL.mist, 0.22 * alpha); ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const u = i / 80;
        const x = wStart + u * wSpan, y = wy + Math.sin(u * PI * 5 - totalTime * 3.4) * wAmp;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.strokeStyle = rgba(COL.mint, 0.88 * alpha); ctx.lineWidth = 2.2; ctx.stroke();
    }

    // ==================== MAIN AUTO-PLAYING LOOP ====================
    let lastTs = performance.now();
    let rafId = null;

    function tick(ts) {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      smx += (mx - smx) * Math.min(1, dt * 6);
      smy += (my - smy) * Math.min(1, dt * 6);

      const timeScale = reduce ? 0 : (hovered ? 0.42 : 1.0);
      totalTime += dt * timeScale;
      sceneClock += dt * (reduce ? 0 : (hovered ? 0.22 : 1.0));

      if (sceneClock >= SCENE_DURATION) {
        goToScene(sceneIdx + 1);
      }

      const progress = clamp(sceneClock / SCENE_DURATION, 0, 1);
      segs.forEach(function (seg, i) {
        const fill = seg.querySelector(".ttl-cine-seg-fill");
        seg.classList.toggle("is-done", i < sceneIdx);
        if (!fill) return;
        if (i === sceneIdx) fill.style.width = (progress * 100).toFixed(1) + "%";
        else if (i > sceneIdx) fill.style.width = "0%";
        else fill.style.width = "100%";
      });

      if (visible) {
        ctx.clearRect(0, 0, width, height);
        const fadeIn = easeOutCubic(clamp(sceneClock / 0.65, 0, 1));
        const fadeOut = clamp((SCENE_DURATION - sceneClock) / 0.6, 0, 1);
        const alpha = reduce ? 1 : Math.min(fadeIn, fadeOut);

        drawStarfield(1);
        if (sceneIdx === 0) drawUniverse(alpha);
        else if (sceneIdx === 1) drawDNA(alpha);
        else if (sceneIdx === 2) drawHumanEvolution(alpha, progress);
        else if (sceneIdx === 3) drawMath(alpha, progress);
        else drawPhysics(alpha);
      }

      rafId = window.requestAnimationFrame(tick);
    }

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(function (entries) {
        visible = entries[0] ? entries[0].isIntersecting : true;
      }, { threshold: 0.05 });
      io.observe(stage);
    }

    window.addEventListener("resize", resize);
    resize();
    applySceneMeta(0);
    rafId = window.requestAnimationFrame(tick);

    window.addEventListener("beforeunload", function () {
      if (rafId) window.cancelAnimationFrame(rafId);
    });
  }

  document.addEventListener("DOMContentLoaded", initCinema);
})();
