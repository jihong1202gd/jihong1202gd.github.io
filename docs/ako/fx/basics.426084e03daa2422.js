// Small sums every effect uses. rnd is a fixed sequence, so a frame always
// draws the same splash.
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const clamp = (t, a = 0, b = 1) => Math.max(a, Math.min(b, t));
export const ease = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const rnd = (i) => {
  const q = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return q - Math.floor(q);
};
