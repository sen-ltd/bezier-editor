import { samples, normalize, toCSS, matchNamed } from "./bezier.js";
import { PRESETS } from "./presets.js";

const $ = (id) => document.getElementById(id);

const state = {
  x1: 0.25, y1: 0.1, x2: 0.25, y2: 1.0,
  duration: 1200,
  dragging: null, // "p1" | "p2" | null
};

const SVG_W = 400;
const SVG_H = 240;     // curve height region
const Y_RANGE_ABOVE = 80; // pixels of overshoot space at top (y > 1)
const Y_RANGE_BELOW = 80; // pixels of undershoot space at bottom (y < 0)

// Curve coords in our SVG: x ∈ [0, 1] → [0, SVG_W]
// y ∈ unbounded but mapped: y=1 sits at the top of the main region, y=0 at
// the bottom. Overshoot region adds Y_RANGE_ABOVE above; undershoot adds
// Y_RANGE_BELOW below. ViewBox already accounts for that via index.html.

function xToPx(x) { return x * SVG_W; }
function yToPx(y) { return SVG_H - y * SVG_H; }
function pxToX(px) { return px / SVG_W; }
function pxToY(py) { return 1 - py / SVG_H; }

function renderSvg() {
  const svg = $("curveSvg");
  // Axes + grid
  const grid = `
    <rect x="0" y="${-Y_RANGE_ABOVE}" width="${SVG_W}" height="${SVG_H + Y_RANGE_ABOVE + Y_RANGE_BELOW}" fill="#0c0e13" stroke="#2a3140" stroke-width="1" />
    <line x1="0" y1="${SVG_H}" x2="${SVG_W}" y2="${SVG_H}" stroke="#3a4151" stroke-width="1" stroke-dasharray="3 4"/>
    <line x1="0" y1="0" x2="${SVG_W}" y2="0" stroke="#3a4151" stroke-width="1" stroke-dasharray="3 4"/>
    <text x="-8" y="${SVG_H + 4}" fill="#8b95a3" font-size="11" text-anchor="end">0</text>
    <text x="-8" y="4" fill="#8b95a3" font-size="11" text-anchor="end">1</text>
    <text x="0" y="${SVG_H + 24}" fill="#8b95a3" font-size="11">t = 0</text>
    <text x="${SVG_W}" y="${SVG_H + 24}" fill="#8b95a3" font-size="11" text-anchor="end">t = 1</text>
  `;

  // Curve polyline
  const pts = samples(state.x1, state.y1, state.x2, state.y2, 120);
  const polyPts = pts.map((p) => `${xToPx(p.x).toFixed(1)},${yToPx(p.y).toFixed(1)}`).join(" ");
  const curve = `<polyline points="${polyPts}" fill="none" stroke="#7cc4ff" stroke-width="2.2" stroke-linejoin="round" />`;

  // Handle lines
  const p0 = { x: 0, y: 0 };
  const p3 = { x: 1, y: 1 };
  const p1 = { x: state.x1, y: state.y1 };
  const p2 = { x: state.x2, y: state.y2 };
  const handles = `
    <line x1="${xToPx(p0.x)}" y1="${yToPx(p0.y)}" x2="${xToPx(p1.x)}" y2="${yToPx(p1.y)}" stroke="#4a7aa8" stroke-width="1.5" stroke-dasharray="3 3"/>
    <line x1="${xToPx(p3.x)}" y1="${yToPx(p3.y)}" x2="${xToPx(p2.x)}" y2="${yToPx(p2.y)}" stroke="#4a7aa8" stroke-width="1.5" stroke-dasharray="3 3"/>
  `;

  // Control points (draggable)
  const points = `
    <circle cx="${xToPx(p0.x)}" cy="${yToPx(p0.y)}" r="4" fill="#8b95a3"/>
    <circle cx="${xToPx(p3.x)}" cy="${yToPx(p3.y)}" r="4" fill="#8b95a3"/>
    <circle id="p1" cx="${xToPx(p1.x)}" cy="${yToPx(p1.y)}" r="8" fill="#ff7c9d" stroke="#fff" stroke-width="1.5" style="cursor: grab"/>
    <circle id="p2" cx="${xToPx(p2.x)}" cy="${yToPx(p2.y)}" r="8" fill="#7cffa1" stroke="#fff" stroke-width="1.5" style="cursor: grab"/>
  `;

  svg.innerHTML = grid + handles + curve + points;
  attachDragHandlers();
}

function attachDragHandlers() {
  const svg = $("curveSvg");
  const p1El = $("p1");
  const p2El = $("p2");
  p1El.addEventListener("pointerdown", (e) => startDrag("p1", e));
  p2El.addEventListener("pointerdown", (e) => startDrag("p2", e));
  svg.addEventListener("pointermove", onDrag);
  window.addEventListener("pointerup", endDrag);
}

function startDrag(which, e) {
  state.dragging = which;
  e.target.setPointerCapture(e.pointerId);
}

function onDrag(e) {
  if (!state.dragging) return;
  const svg = $("curveSvg");
  const rect = svg.getBoundingClientRect();
  // viewBox is "-40 -120 480 480"
  const vbX = -40, vbY = -120, vbW = 480, vbH = 480;
  const px = vbX + ((e.clientX - rect.left) / rect.width)  * vbW;
  const py = vbY + ((e.clientY - rect.top)  / rect.height) * vbH;
  let nx = pxToX(px);
  let ny = pxToY(py);
  // Clamp x (CSS spec); allow y outside [0,1] for overshoot.
  nx = Math.max(0, Math.min(1, nx));
  if (state.dragging === "p1") {
    state.x1 = nx; state.y1 = ny;
  } else {
    state.x2 = nx; state.y2 = ny;
  }
  updateAll();
}

function endDrag(e) {
  if (state.dragging) state.dragging = null;
}

function updateAll() {
  const [x1, y1, x2, y2] = normalize(state.x1, state.y1, state.x2, state.y2);
  state.x1 = x1; state.y1 = y1; state.x2 = x2; state.y2 = y2;
  renderSvg();
  $("x1").value = x1.toFixed(3);
  $("y1").value = y1.toFixed(3);
  $("x2").value = x2.toFixed(3);
  $("y2").value = y2.toFixed(3);
  const named = matchNamed(x1, y1, x2, y2);
  const css = toCSS(x1, y1, x2, y2);
  $("cssOut").textContent = named ? `${named}  /* ${css} */` : css;
  applyAnimation();
}

function applyAnimation() {
  const box = $("previewBox");
  box.style.animation = "none";
  void box.offsetWidth; // force reflow so the new animation restarts cleanly
  box.style.animation = `bezier-demo ${state.duration}ms ${toCSS(state.x1, state.y1, state.x2, state.y2)} infinite alternate`;
}

function renderPresets() {
  const container = $("presets");
  container.innerHTML = "";
  for (const p of PRESETS) {
    const btn = document.createElement("button");
    btn.className = "preset";
    btn.textContent = p.label;
    btn.addEventListener("click", () => {
      [state.x1, state.y1, state.x2, state.y2] = p.quad;
      updateAll();
    });
    container.appendChild(btn);
  }
}

function attachInputs() {
  for (const id of ["x1", "y1", "x2", "y2"]) {
    $(id).addEventListener("input", (e) => {
      const v = Number(e.target.value);
      if (Number.isFinite(v)) {
        state[id] = v;
        updateAll();
      }
    });
  }
  $("duration").addEventListener("input", (e) => {
    state.duration = Number(e.target.value);
    $("durValue").textContent = `${state.duration}ms`;
    applyAnimation();
  });
  $("replayBtn").addEventListener("click", applyAnimation);
  $("copyBtn").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(toCSS(state.x1, state.y1, state.x2, state.y2));
      $("copyBtn").textContent = "Copied!";
      setTimeout(() => ($("copyBtn").textContent = "Copy"), 1200);
    } catch {
      $("copyBtn").textContent = "Copy failed";
    }
  });
}

renderPresets();
attachInputs();
$("durValue").textContent = `${state.duration}ms`;
updateAll();
