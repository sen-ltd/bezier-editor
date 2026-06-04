// Common easing curves users will reach for. Each entry is the
// [x1, y1, x2, y2] quad you'd pass to cubic-bezier().

export const PRESETS = [
  { label: "ease",          quad: [0.25, 0.1, 0.25, 1.0] },
  { label: "ease-in",       quad: [0.42, 0,   1,    1] },
  { label: "ease-out",      quad: [0,    0,   0.58, 1] },
  { label: "ease-in-out",   quad: [0.42, 0,   0.58, 1] },
  { label: "ease-in-quad",  quad: [0.55, 0.085, 0.68, 0.53] },
  { label: "ease-out-quad", quad: [0.25, 0.46, 0.45, 0.94] },
  { label: "ease-in-cubic", quad: [0.55, 0.055, 0.675, 0.19] },
  { label: "ease-out-cubic",quad: [0.215, 0.61, 0.355, 1] },
  { label: "ease-in-back",  quad: [0.6, -0.28, 0.735, 0.045] },
  { label: "ease-out-back", quad: [0.34, 1.56, 0.64, 1] },
  { label: "ease-in-out-back", quad: [0.68, -0.55, 0.27, 1.55] },
  { label: "spring",        quad: [0.5, 1.8, 0.5, 1] },
];
