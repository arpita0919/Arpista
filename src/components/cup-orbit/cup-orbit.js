/**
 * Cup Orbit: a looping showcase of procedural paper cups gliding along a
 * curved 3D arc, layered between background, midground and foreground paper.
 *
 *   <div data-cup-orbit></div>
 *   mountCupOrbit(element, { ...optional overrides of the constants below })
 *
 * Self-contained: builds its own scene markup, SVG cups and shared SVG defs.
 */
import "./cup-orbit.css";

/* ==========================================================================
   CONFIGURATION
   ========================================================================== */

/** Seconds for one cup to travel the whole arc. Cups are evenly spaced, so a new one enters every LOOP_DURATION / CUP_COUNT seconds. */
export const LOOP_DURATION = 15;

/** Cups on the arc at once. Designs cycle through CUP_DESIGNS if this is smaller or larger than the design list. */
export const CUP_COUNT = 6;

/** How far the arc bows toward the viewer. 0 = a straight line, 1 = default sweep, 1.4 = deep swoop. */
export const ARC_CURVATURE = 1;

/** Lean into the motion + perspective turn. 0 = always upright, 1 = default, 2 = dramatic. */
export const TILT_INTENSITY = 1;

/** Cup height at the nearest point of the arc, as a fraction of the stage height. */
export const CUP_SIZE = 0.46;

/** Cups ease through the focal point. 0 = constant speed, 0.25 = default, keep below 0.6. */
export const FOCUS_LINGER = 0.25;

/** Playback rate while the pointer is over the stage. 1 = no slowdown, 0 = pause on hover. */
export const HOVER_SPEED = 0.3;

/**
 * The arc: a cubic Bézier in normalised scene space.
 * x, y = fraction of stage width / height (y is the cup's base), z = depth (+ is toward the viewer).
 * ARC_CURVATURE scales how far the middle points bow away from the straight entry→exit line.
 */
export const ARC_PATH = [
  [1.2, 0.22, -0.8], // enter: off-stage right, high and deep, behind the paper arch
  [0.98, 0.92, -0.3],
  [0.12, 1.02, 1.5], // sweep: lowest and nearest point lands centre-left
  [-0.2, 0.3, -0.9], // exit: off-stage left, rising away behind the foreground disc
];

/**
 * Cup designs.
 *  body / band / lid / rim: fill colours (lid: null shows an open cup with coffee)
 *  pattern: { type: "stripes" | "dots" | "leaves" | "chevron", color }, printed on the band
 *  label:   { text, color, font: "serif" | "sans", size }, curved type printed on the band
 */
export const CUP_DESIGNS = [
  {
    name: "Seashell Signature",
    body: "#f3e9e2",
    band: "#d3bdb2",
    lid: "#e4d0c4",
    label: { text: "ARPISTA", color: "#1d1c14", font: "serif", size: 21 },
  },
  {
    name: "Citron Stripe",
    body: "#a49e15",
    band: "#f3e9e2",
    lid: "#1d1c14",
    pattern: { type: "stripes", color: "#9b950b" },
  },
  {
    name: "Glaucous Botanical",
    body: "#a0bbc1",
    band: "#a0bbc1",
    lid: null,
    pattern: { type: "leaves", color: "#46636a" },
  },
  {
    name: "Ink & Citron",
    body: "#24251c",
    band: "#24251c",
    rim: "#efe6df",
    lid: "#c2ba1a",
    label: { text: "SLOW COFFEE", color: "#c2ba1a", font: "sans", size: 14 },
  },
  {
    name: "Rose Chevron",
    body: "#d6c0b5",
    band: "#f3e9e2",
    lid: null,
    pattern: { type: "chevron", color: "#46636a" },
  },
];

/* --- Scene constants (rarely need changing) ------------------------------ */
const SCALE_FAR = 0.42; // cup scale at the deepest point of the arc
const HORIZON = 0.6; // floor line, fraction of stage height
const FLOOR_FRONT = 0.88; // where the floor meets the front ledge
const ARCH_DEPTH = 0.15; // cups shallower than this pass behind the midground arch
const SPIN_PER_PASS = 340; // how far the print turns around the cup per pass (SVG units)
const LABEL_SPAN = 120; // rendered width of one label repeat (SVG units)
const LABEL_PERIOD = 190; // label repeat + gap

/* ==========================================================================
   CUP GEOMETRY (viewBox 0 0 200 320)
   ========================================================================== */

const BODY = "M26 50 Q100 64 174 50 L152 302 Q100 316 48 302 Z";
const BAND = "M20 128 Q100 144 180 128 L180 226 Q100 242 20 226 Z";
const UNDER_RIM = "M20 50 Q100 66 180 50 L180 74 Q100 90 20 74 Z";
const LID_DOME = "M32 38 C36 20 66 13 100 13 C134 13 164 20 168 38 Z";
const LID_SKIRT = "M18 36 Q100 50 182 36 Q186 41 182 47 Q100 61 18 47 Q14 41 18 36 Z";
// Flat, then a gentle smile across the cup face, then flat: type bends like print on a cylinder.
const LABEL_PATH = "M-400 186 L20 186 C60 186 70 194 100 194 C130 194 140 186 180 186 L600 186";

const PATTERNS = {
  stripes: {
    w: 18,
    def: (id, c) =>
      `<pattern id="${id}" width="18" height="20" patternUnits="userSpaceOnUse"><rect width="8" height="20" fill="${c}"/></pattern>`,
  },
  dots: {
    w: 16,
    def: (id, c) =>
      `<pattern id="${id}" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2.2" fill="${c}"/><circle cx="12" cy="12" r="2.2" fill="${c}"/></pattern>`,
  },
  leaves: {
    w: 36,
    def: (id, c) =>
      `<pattern id="${id}" width="36" height="34" patternUnits="userSpaceOnUse">
        <path d="M5 27 C5 16 13 8 25 8 C25 19 17 27 5 27 Z" fill="${c}"/>
        <path d="M6 26 L22 11" stroke="rgba(255,255,255,.35)" stroke-width="1"/>
        <path d="M22 33 C24 27 29 24 35 25 C33 31 28 34 22 33 Z" fill="${c}" opacity=".7"/>
      </pattern>`,
  },
  chevron: {
    w: 12,
    def: (id, c) =>
      `<pattern id="${id}" width="12" height="14" patternUnits="userSpaceOnUse"><path d="M0 10 L6 4 L12 10" fill="none" stroke="${c}" stroke-width="2.4"/></pattern>`,
  },
};

/* Paper grain: turbulence lit by a distant light = embossed matte card.
   Rendered once as an image, so animation never re-runs the filter. */
const GRAIN_SVG = `<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='g' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/><feDiffuseLighting lighting-color='#fff' surfaceScale='1.6' diffuseConstant='1.15'><feDistantLight azimuth='225' elevation='55'/></feDiffuseLighting></filter><rect width='240' height='240' filter='url(#g)'/></svg>`;
const GRAIN_URI = `data:image/svg+xml,${encodeURIComponent(GRAIN_SVG)}`;

const waveMask = (d) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1000 100' preserveAspectRatio='none'><path d='${d}'/></svg>`,
  )}")`;
const WAVE_BACK = waveMask("M0 34 C150 8 300 44 470 26 C640 8 800 40 1000 14 L1000 100 L0 100 Z");
const WAVE_FRONT = waveMask("M0 58 C120 40 280 66 430 52 C600 36 760 64 1000 46 L1000 100 L0 100 Z");

/* ==========================================================================
   MARKUP
   ========================================================================== */

function ensureSharedDefs() {
  if (document.getElementById("co-shade")) return;
  document.body.insertAdjacentHTML(
    "afterbegin",
    `<svg class="co-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
      <linearGradient id="co-shade" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stop-color="#2a1d12" stop-opacity=".40"/>
        <stop offset=".13" stop-color="#2a1d12" stop-opacity=".12"/>
        <stop offset=".29" stop-color="#fff" stop-opacity=".36"/>
        <stop offset=".42" stop-color="#fff" stop-opacity=".08"/>
        <stop offset=".64" stop-color="#2a1d12" stop-opacity=".03"/>
        <stop offset=".86" stop-color="#2a1d12" stop-opacity=".22"/>
        <stop offset="1" stop-color="#2a1d12" stop-opacity=".46"/>
      </linearGradient>
      <linearGradient id="co-shade-v" x1="0" x2="0" y1="0" y2="1">
        <stop offset=".7" stop-color="#2a1d12" stop-opacity="0"/>
        <stop offset="1" stop-color="#2a1d12" stop-opacity=".2"/>
      </linearGradient>
      <linearGradient id="co-under" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color="#2a1d12" stop-opacity=".26"/>
        <stop offset="1" stop-color="#2a1d12" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="co-rim" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".45"/>
        <stop offset=".5" stop-color="#fff" stop-opacity="0"/>
        <stop offset="1" stop-color="#2a1d12" stop-opacity=".25"/>
      </linearGradient>
      <radialGradient id="co-coffee" cx=".42" cy=".4" r=".7">
        <stop offset="0" stop-color="#6b4a2e"/>
        <stop offset=".55" stop-color="#3d2616"/>
        <stop offset="1" stop-color="#22160c"/>
      </radialGradient>
      <pattern id="co-grain" width="240" height="240" patternUnits="userSpaceOnUse">
        <image href="${GRAIN_URI}" width="240" height="240"/>
      </pattern>
    </defs></svg>`,
  );
}

const escapeText = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function cupSVG(d, uid) {
  const id = (n) => `co-${n}-${uid}`;
  const pattern = d.pattern && PATTERNS[d.pattern.type];
  const rim = d.rim ?? "#f6efe9";
  const font = d.label?.font === "sans" ? "Manrope, system-ui, sans-serif" : "'Playfair Display', Georgia, serif";

  const label = d.label
    ? `<text font-family="${font}" font-size="${d.label.size ?? 20}" font-weight="700" fill="${d.label.color}">${[0, 1, 2]
        .map(() => `<textPath href="#${id("lp")}" textLength="${LABEL_SPAN}" lengthAdjust="spacing">${escapeText(d.label.text)}</textPath>`)
        .join("")}</text>`
    : "";

  const top = d.lid
    ? `<path d="${LID_DOME}" fill="${d.lid}"/>
       <path d="${LID_DOME}" fill="url(#co-shade)"/>
       <path d="M44 30 Q100 21 156 30" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>
       <ellipse cx="132" cy="23" rx="11" ry="3" fill="#140f0a" fill-opacity=".35"/>
       <path d="${LID_SKIRT}" fill="${d.lid}"/>
       <path d="${LID_SKIRT}" fill="url(#co-shade)"/>
       <path d="${LID_SKIRT}" fill="url(#co-rim)"/>`
    : `<ellipse cx="100" cy="50" rx="76" ry="10" fill="${rim}"/>
       <ellipse cx="100" cy="50" rx="76" ry="10" fill="url(#co-shade)"/>
       <ellipse cx="100" cy="51" rx="70" ry="7" fill="url(#co-coffee)"/>
       <ellipse cx="90" cy="50" rx="24" ry="2" fill="#fff0dc" fill-opacity=".18"/>`;

  const topClip = d.lid ? `<path d="${LID_DOME}"/><path d="${LID_SKIRT}"/>` : `<ellipse cx="100" cy="50" rx="76" ry="10"/>`;

  return `<svg class="co-cup__svg" viewBox="0 0 200 320" aria-hidden="true" focusable="false">
    <defs>
      <clipPath id="${id("body")}"><path d="${BODY}"/></clipPath>
      <clipPath id="${id("band")}"><path d="${BAND}"/></clipPath>
      <clipPath id="${id("all")}"><path d="${BODY}"/>${topClip}</clipPath>
      ${pattern ? pattern.def(id("pat"), d.pattern.color) : ""}
      ${d.label ? `<path id="${id("lp")}" d="${LABEL_PATH}" fill="none"/>` : ""}
    </defs>
    <path d="${BODY}" fill="${d.body}"/>
    <g clip-path="url(#${id("body")})">
      <g clip-path="url(#${id("band")})">
        <path d="${BAND}" fill="${d.band ?? d.body}"/>
        ${pattern ? `<g class="co-print"><rect x="-40" y="110" width="300" height="140" fill="url(#${id("pat")})"/></g>` : ""}
        ${label}
      </g>
      <path d="M20 128 Q100 144 180 128" fill="none" stroke="#1d1c14" stroke-opacity=".14" stroke-width="1.2"/>
      <path d="M20 226 Q100 242 180 226" fill="none" stroke="#1d1c14" stroke-opacity=".14" stroke-width="1.2"/>
      <path d="${UNDER_RIM}" fill="url(#co-under)"/>
    </g>
    <path d="${BODY}" fill="url(#co-shade)"/>
    <path d="${BODY}" fill="url(#co-shade-v)"/>
    ${top}
    <rect class="co-grain" width="200" height="320" fill="url(#co-grain)" clip-path="url(#${id("all")})"/>
  </svg>`;
}

function sprigSVG() {
  // Paper-cut botanical for the foreground corner. Each leaf gets its own grain pass.
  const leaves = [
    [92, 150, -128, 1, "#9b950b"],
    [86, 120, -40, 0.9, "#b0a910"],
    [76, 92, -140, 0.85, "#8a850a"],
    [70, 66, -52, 0.75, "#b0a910"],
    [60, 42, -110, 0.7, "#9b950b"],
  ];
  const leaf = "M0 0 C12 -18 38 -22 58 -12 C40 4 16 8 0 0 Z";
  return `<svg class="co-sprig" viewBox="0 0 160 220" aria-hidden="true" focusable="false">
    <path d="M118 222 C112 170 98 118 62 40" fill="none" stroke="#6d690a" stroke-width="4" stroke-linecap="round"/>
    ${leaves
      .map(
        ([x, y, r, s, c]) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">
          <path d="${leaf}" fill="${c}"/>
          <path d="${leaf}" fill="url(#co-grain)" class="co-grain"/>
          <path d="M2 0 C18 -6 34 -9 52 -12" fill="none" stroke="#f7eee8" stroke-opacity=".35" stroke-width="1.2"/>
        </g>`,
      )
      .join("")}
  </svg>`;
}

function sceneMarkup(label) {
  return `
    <div class="co-stage" role="img" aria-label="${escapeText(label)}">
      <div class="co-bg" aria-hidden="true"><span class="co-sun"></span><span class="co-light"></span></div>
      <div class="co-arch" aria-hidden="true"><span></span></div>
      <div class="co-front" aria-hidden="true">
        <span class="co-disc"></span>
        <div class="co-ledge"><span class="co-ledge__back"></span><span class="co-ledge__front"></span></div>
        ${sprigSVG()}
      </div>
    </div>
    <div class="co-bar">
      <p class="co-caption">
        <span class="co-caption__label">Now passing</span>
        <span class="co-caption__name"></span>
        <span class="co-caption__index"></span>
      </p>
      <div class="co-controls">
        <span class="co-hint">Hover to slow</span>
        <button class="co-toggle" type="button" aria-pressed="false">
          <svg class="co-icon-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          <svg class="co-icon-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z" fill="currentColor"/></svg>
          <span class="co-toggle__text">Pause</span>
        </button>
      </div>
    </div>`;
}

/* ==========================================================================
   PATH MATHS
   ========================================================================== */

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const mod = (a, n) => ((a % n) + n) % n;
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

function bezier(P, t) {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [0, 1, 2].map((k) => a * P[0][k] + b * P[1][k] + c * P[2][k] + d * P[3][k]);
}

/** Scale the bow of the inner control points (y and z) away from the entry→exit chord. */
function shapePath([p0, p1, p2, p3], curvature) {
  const bend = (p, t) => p.map((v, k) => (k === 0 ? v : p0[k] + (p3[k] - p0[k]) * t + (v - (p0[k] + (p3[k] - p0[k]) * t)) * curvature));
  return [p0, bend(p1, 1 / 3), bend(p2, 2 / 3), p3];
}

/** Resample the curve at equal arc-length steps (in screen pixels + depth) so speed is even. */
function buildTrack(P, W, H, n = 600) {
  const raw = Array.from({ length: n + 1 }, (_, i) => bezier(P, i / n));
  const len = new Float64Array(n + 1);
  for (let i = 1; i <= n; i++) {
    const a = raw[i - 1], b = raw[i];
    len[i] = len[i - 1] + Math.hypot((b[0] - a[0]) * W, (b[1] - a[1]) * H, (b[2] - a[2]) * H * 0.5);
  }
  const pts = [];
  for (let i = 0, j = 0; i <= n; i++) {
    const target = (len[n] * i) / n;
    while (j < n - 1 && len[j + 1] < target) j++;
    pts.push(lerp3(raw[j], raw[j + 1], (target - len[j]) / (len[j + 1] - len[j] || 1)));
  }
  let zMin = Infinity, zMax = -Infinity, focus = 0.5;
  pts.forEach((p, i) => {
    if (p[2] < zMin) zMin = p[2];
    if (p[2] > zMax) { zMax = p[2]; focus = i / n; }
  });
  return { pts, n, zMin, zMax, focus };
}

function sampleTrack(track, p) {
  const f = clamp(p, 0, 1) * track.n;
  const i = Math.min(Math.floor(f), track.n - 1);
  return lerp3(track.pts[i], track.pts[i + 1], f - i);
}

/** Monotonic remap that slows cups around `focus` while keeping 0→0 and 1→1 (so the loop stays seamless). */
const linger = (p, k, focus) => p - (k / TAU) * (Math.sin(TAU * (p - focus)) + Math.sin(TAU * focus));

/* ==========================================================================
   COMPONENT
   ========================================================================== */

let instanceCount = 0;

export function mountCupOrbit(root, options = {}) {
  const cfg = {
    loopDuration: LOOP_DURATION,
    cupCount: CUP_COUNT,
    arcCurvature: ARC_CURVATURE,
    tilt: TILT_INTENSITY,
    cupSize: CUP_SIZE,
    linger: FOCUS_LINGER,
    hoverSpeed: HOVER_SPEED,
    path: ARC_PATH,
    designs: CUP_DESIGNS,
    label: "Arpista paper cups in five seasonal designs, gliding in a slow arc across a sunlit paper scene.",
    ...options,
  };
  const uid = ++instanceCount;

  ensureSharedDefs();
  root.classList.add("cup-orbit");
  root.innerHTML = sceneMarkup(cfg.label);

  const stage = root.querySelector(".co-stage");
  const front = root.querySelector(".co-front");
  const arch = root.querySelector(".co-arch");
  const nameEl = root.querySelector(".co-caption__name");
  const indexEl = root.querySelector(".co-caption__index");
  const toggle = root.querySelector(".co-toggle");
  const toggleText = root.querySelector(".co-toggle__text");

  stage.style.setProperty("--co-grain", `url("${GRAIN_URI}")`);
  stage.style.setProperty("--co-horizon", `${HORIZON * 100}%`);
  stage.style.setProperty("--co-wave-back", WAVE_BACK);
  stage.style.setProperty("--co-wave-front", WAVE_FRONT);
  arch.style.zIndex = String(100 + Math.round(ARCH_DEPTH * 100));

  const cups = Array.from({ length: cfg.cupCount }, (_, i) => {
    const shadow = document.createElement("div");
    shadow.className = "co-shadow";
    const el = document.createElement("div");
    el.className = "co-cup";
    stage.insertBefore(shadow, front);
    stage.insertBefore(el, front);
    return { i, el, shadow, design: -1, print: null, labels: [], tile: 1 };
  });

  const setDesign = (cup, idx) => {
    const d = cfg.designs[idx];
    cup.design = idx;
    cup.el.innerHTML = cupSVG(d, `${uid}-${cup.i}`);
    cup.print = cup.el.querySelector(".co-print");
    cup.tile = d.pattern ? PATTERNS[d.pattern.type].w : 1;
    cup.labels = [...cup.el.querySelectorAll("textPath")];
  };

  /* --- State --- */
  let W = 0, H = 0, cupW = 0, cupH = 0, track = null;
  let elapsed = cfg.loopDuration * 0.5; // start mid-loop so the stage is already populated
  let speed = 1, hovering = false, paused = false, visible = false;
  let rafId = 0, last = 0, frontIdx = -1;
  const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* --- One frame of the scene at `elapsed` --- */
  function render() {
    if (!track) return;
    const L = cfg.loopDuration, N = cfg.cupCount, D = cfg.designs.length;
    const zRange = track.zMax - track.zMin || 1;
    let best = null, bestZ = -Infinity;

    for (const cup of cups) {
      const phase = elapsed / L + cup.i / N;
      const cycle = Math.floor(phase);
      const pRaw = phase - cycle;

      // Every cup that enters takes the next design in the list (entry number = cycle * N - i),
      // so neighbours always differ. Swaps happen at the wrap, while the cup is invisible.
      const idx = mod(cycle * N - cup.i, D);
      if (idx !== cup.design) setDesign(cup, idx);

      const p = linger(pRaw, cfg.linger, track.focus);
      const [x, y, z] = sampleTrack(track, p);
      const ahead = sampleTrack(track, p + 0.004), behind = sampleTrack(track, p - 0.004);
      const dx = (ahead[0] - behind[0]) * W, dy = (ahead[1] - behind[1]) * H;
      const dir = dx / (Math.hypot(dx, dy) || 1);

      const depth = (z - track.zMin) / zRange;
      const scale = SCALE_FAR + (1 - SCALE_FAR) * Math.pow(depth, 1.3);
      const bob = Math.sin(elapsed * 1.9 + cup.i * 1.7) * H * 0.008 * scale;
      const lean = (dir * 7 + Math.sin(elapsed * 0.8 + cup.i * 2.1) * 1.6) * cfg.tilt;
      const turn = (x - 0.5) * -34 * cfg.tilt;
      const opacity = smoothstep(0, 0.06, pRaw) * (1 - smoothstep(0.94, 1, pRaw));

      const px = x * W, baseY = y * H - bob;
      const s = cup.el.style;
      s.transform =
        `translate3d(${(px - cupW / 2).toFixed(2)}px, ${(baseY - cupH).toFixed(2)}px, 0) ` +
        `scale(${scale.toFixed(4)}) perspective(${Math.round(cupH * 3)}px) ` +
        `rotateY(${turn.toFixed(2)}deg) rotateZ(${lean.toFixed(2)}deg)`;
      s.opacity = opacity.toFixed(3);
      s.zIndex = String(100 + Math.round(z * 100));

      // Floor shadow: projected onto the floor plane at this depth, softer and wider the higher the cup floats.
      const floorY = (HORIZON + depth * (FLOOR_FRONT - HORIZON)) * H;
      const gap = clamp((floorY - baseY) / (H * 0.3), 0, 1);
      const sw = cupW * 1.05, sh = cupW * 0.3;
      const sx = px + cupW * scale * (0.1 + lean * 0.012);
      const ss = cup.shadow.style;
      ss.transform =
        `translate3d(${(sx - sw / 2).toFixed(2)}px, ${(floorY - sh / 2).toFixed(2)}px, 0) ` +
        `scale(${(scale * (1 + gap * 0.35)).toFixed(4)}, ${(scale * (0.7 + depth * 0.3) * (1 + gap * 0.15)).toFixed(4)})`;
      ss.opacity = (opacity * (0.95 - gap * 0.55)).toFixed(3);
      ss.zIndex = z < ARCH_DEPTH ? "20" : String(101 + Math.round(ARCH_DEPTH * 100));

      // Print turns around the cylinder as the cup travels and turns.
      const spin = pRaw * SPIN_PER_PASS + cup.i * 47 - turn * 1.2;
      if (cup.print) cup.print.setAttribute("transform", `translate(${(-mod(spin, cup.tile)).toFixed(2)} 0)`);
      if (cup.labels.length) {
        const base = 600 - mod(spin, LABEL_PERIOD);
        cup.labels.forEach((tp, k) => tp.setAttribute("startOffset", (base - (2 - k) * LABEL_PERIOD).toFixed(2)));
      }

      if (opacity > 0.5 && z > bestZ) {
        bestZ = z;
        best = cup;
      }
    }

    if (best && best.design !== frontIdx) {
      frontIdx = best.design;
      nameEl.textContent = cfg.designs[frontIdx].name;
      indexEl.textContent = `${String(frontIdx + 1).padStart(2, "0")} / ${String(D).padStart(2, "0")}`;
    }
  }

  /* --- Loop --- */
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const target = paused ? 0 : hovering ? cfg.hoverSpeed : 1;
    speed += (target - speed) * (1 - Math.exp(-dt * 4));
    if (speed > 0.0005 || target > 0) {
      elapsed += dt * speed;
      render();
    }
    rafId = requestAnimationFrame(frame);
  }
  const start = () => {
    if (rafId || reduceMQ.matches || !visible) return;
    last = performance.now();
    rafId = requestAnimationFrame(frame);
  };
  const stop = () => {
    cancelAnimationFrame(rafId);
    rafId = 0;
  };

  /* --- Size --- */
  function measure() {
    const r = stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    W = r.width;
    H = r.height;
    cupH = Math.min(H * cfg.cupSize, W * 0.42); // narrow stages: keep cups from crowding
    cupW = (cupH * 200) / 320;
    stage.style.setProperty("--co-cup-w", `${cupW}px`);
    stage.style.setProperty("--co-cup-h", `${cupH}px`);
    track = buildTrack(shapePath(cfg.path, cfg.arcCurvature), W, H);
    render();
  }
  const ro = new ResizeObserver(measure);
  ro.observe(stage);
  measure();

  /* --- Interaction --- */
  stage.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse") hovering = true;
  });
  stage.addEventListener("pointerleave", () => {
    hovering = false;
  });
  const setPaused = (value) => {
    paused = value;
    toggle.setAttribute("aria-pressed", String(paused));
    toggleText.textContent = paused ? "Play" : "Pause";
    root.classList.toggle("is-paused", paused);
  };
  toggle.addEventListener("click", () => setPaused(!paused));

  const io = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      visible ? start() : stop();
    },
    { rootMargin: "120px 0px" },
  );
  io.observe(stage);

  const onMotionPref = () => {
    root.classList.toggle("is-static", reduceMQ.matches);
    if (reduceMQ.matches) {
      stop();
      elapsed = cfg.loopDuration * 0.5;
      render();
    } else start();
  };
  reduceMQ.addEventListener("change", onMotionPref);
  onMotionPref();

  return {
    pause: () => setPaused(true),
    play: () => setPaused(false),
    destroy() {
      stop();
      ro.disconnect();
      io.disconnect();
      reduceMQ.removeEventListener("change", onMotionPref);
      root.innerHTML = "";
      root.classList.remove("cup-orbit", "is-paused", "is-static");
    },
  };
}
