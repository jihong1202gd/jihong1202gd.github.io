import { V, clamp, ease } from '/docs/ako/skilltakes/sk-fx.b1e77752499afbf6.js';
import { J2, J3, put } from '/docs/ako/skilltakes/sk6.f8ada4e6053b9e82.js';

// Vectors, ramps and the path of the rock.
export const PI = Math.PI,
  tw = (f, a, b) => ease((f - a) / (b - a)),
  RED = [1.9, 0.1, 0.09],
  HOT = [2.6, 0.55, 0.42],
  WHITE = [2.6, 1.9, 1.6],
  hump = (u) => Math.sin(PI * clamp(u));
export const lerp = (a, b, t) => a.clone().lerp(b, t),
  bez = (a, b, c, t) =>
    a
      .clone()
      .multiplyScalar((1 - t) ** 2)
      .addScaledVector(b, 2 * t * (1 - t))
      .addScaledVector(c, t * t);
// 바위가 지나는 길: 땅에서 뽑혀 → 뒤 위로 → 머리 위를 넘어 → 적에게
export const at2 = (p) => put(J2, p),
  at3 = (x, y, z) => V(...put(J3, [x, y, z]));
