// Curves that definitions and geometry share.
export const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (t) => {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
};
// 0 before a, 1 after b
export const span = (f, a, b) => clamp((f - a) / (b - a));
