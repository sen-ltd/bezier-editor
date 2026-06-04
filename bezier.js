// Cubic-bezier math + sample-based parametric inverse.
//
// CSS `cubic-bezier(x1, y1, x2, y2)` defines a curve with anchor points
// (0, 0) and (1, 1) and two user-controlled handles P1=(x1, y1) and
// P2=(x2, y2). By spec, x1 and x2 are clamped to [0, 1]; y1 and y2 are
// unbounded (that's what gives back-out / overshoot easings their juice).
//
// Pure module — no DOM. Tested in plain Node.

// Parametric forms of the curve at parameter t ∈ [0, 1].
// B(t) = (1-t)^3 * P0 + 3(1-t)^2 t * P1 + 3(1-t) t^2 * P2 + t^3 * P3
// where P0 = (0,0) and P3 = (1,1).
export function bezierX(t, x1, x2) {
  const u = 1 - t;
  return 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t;
}

export function bezierY(t, y1, y2) {
  const u = 1 - t;
  return 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t;
}

// Solve t for a given x via binary search. We need this because CSS easing
// is "given time x, what's the progress y" — but the bezier is parametrised
// by t, not by x. The standard approach: binary-search t such that
// bezierX(t) ≈ x, then evaluate bezierY at that t.
//
// 16 iterations of bisection give ~5 decimal places of precision, which is
// more than enough for a 400-pixel canvas.
export function solveT(x, x1, x2, iters = 20) {
  // Clamp x to [0, 1] — outside the domain there's no meaningful answer.
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let lo = 0, hi = 1;
  for (let i = 0; i < iters; i++) {
    const t = (lo + hi) / 2;
    const fx = bezierX(t, x1, x2);
    if (fx < x) lo = t;
    else hi = t;
  }
  return (lo + hi) / 2;
}

// The headline: at time x ∈ [0, 1], what's the easing's output y?
export function easeAt(x, x1, y1, x2, y2) {
  const t = solveT(x, x1, x2);
  return bezierY(t, y1, y2);
}

// Generate N sample points along the curve for rendering.
export function samples(x1, y1, x2, y2, n = 80) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push({ x: bezierX(t, x1, x2), y: bezierY(t, y1, y2) });
  }
  return pts;
}

// Validate / clamp a coordinate quad. x's get clamped to [0, 1] per CSS
// spec; y's stay as-is so back-out easings (y > 1) work.
export function normalize(x1, y1, x2, y2) {
  return [
    Math.max(0, Math.min(1, x1)),
    y1,
    Math.max(0, Math.min(1, x2)),
    y2,
  ];
}

// Format a quad to a CSS function-call string with sensible precision.
export function toCSS(x1, y1, x2, y2, decimals = 3) {
  const r = (n) => Number(n.toFixed(decimals)).toString();
  return `cubic-bezier(${r(x1)}, ${r(y1)}, ${r(x2)}, ${r(y2)})`;
}

// Named presets recognised by CSS as bare keywords. When the editor's quad
// matches one of these (within tolerance), we surface that name instead of
// the literal cubic-bezier() string.
export const NAMED = {
  "ease":          [0.25, 0.1, 0.25, 1.0],
  "ease-in":       [0.42, 0,    1,    1],
  "ease-out":      [0,    0,    0.58, 1],
  "ease-in-out":   [0.42, 0,    0.58, 1],
  "linear":        [0,    0,    1,    1],
};

export function matchNamed(x1, y1, x2, y2, tol = 0.01) {
  for (const [name, quad] of Object.entries(NAMED)) {
    if (
      Math.abs(quad[0] - x1) < tol &&
      Math.abs(quad[1] - y1) < tol &&
      Math.abs(quad[2] - x2) < tol &&
      Math.abs(quad[3] - y2) < tol
    ) {
      return name;
    }
  }
  return null;
}
