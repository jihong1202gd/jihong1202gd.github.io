// 거리 함수로 적은 덩어리를 매끈한 표면 하나로 만든다(고양이 안개 몸, 하트). 그림 파일이나 모델을 쓰지 않는다
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
export function surface(d, lo, hi, h) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h) + 1),
    [X, Y, Z] = n,
    g = new Float32Array(X * Y * Z),
    id = new Int32Array(X * Y * Z).fill(-1),
    P = [],
    N = [],
    F = [],
    at = (x, y, z) => x + X * (y + Y * z);
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) g[at(x, y, z)] = d(lo[0] + x * h, lo[1] + y * h, lo[2] + z * h);
  for (let z = 0; z < Z - 1; z++)
    for (let y = 0; y < Y - 1; y++)
      for (let x = 0; x < X - 1; x++) {
        let c = 0,
          sx = 0,
          sy = 0,
          sz = 0;
        const v = (i, j, k) => g[at(x + i, y + j, z + k)],
          e = (a, b) => {
            const p = v(...a),
              q = v(...b);
            if (p < 0 === q < 0) return;
            const t = p / (p - q);
            sx += a[0] + (b[0] - a[0]) * t;
            sy += a[1] + (b[1] - a[1]) * t;
            sz += a[2] + (b[2] - a[2]) * t;
            c++;
          };
        for (let i = 0; i < 2; i++)
          for (let j = 0; j < 2; j++) {
            e([0, i, j], [1, i, j]);
            e([i, 0, j], [i, 1, j]);
            e([i, j, 0], [i, j, 1]);
          }
        if (!c) continue;
        id[at(x, y, z)] = P.length / 3;
        const p = [lo[0] + (x + sx / c) * h, lo[1] + (y + sy / c) * h, lo[2] + (z + sz / c) * h],
          s = h * 0.6,
          q = [
            d(p[0] + s, p[1], p[2]) - d(p[0] - s, p[1], p[2]),
            d(p[0], p[1] + s, p[2]) - d(p[0], p[1] - s, p[2]),
            d(p[0], p[1], p[2] + s) - d(p[0], p[1], p[2] - s),
          ],
          l = Math.hypot(...q) || 1;
        P.push(...p);
        N.push(q[0] / l, q[1] / l, q[2] / l);
      }
  const quad = (a, b, c, e, flip) => {
    if (a < 0 || b < 0 || c < 0 || e < 0) return;
    flip ? F.push(a, c, b, a, e, c) : F.push(a, b, c, a, c, e);
  };
  for (let z = 1; z < Z - 1; z++)
    for (let y = 1; y < Y - 1; y++)
      for (let x = 1; x < X - 1; x++) {
        const a = g[at(x, y, z)] < 0;
        if (a !== g[at(x + 1, y, z)] < 0)
          quad(
            id[at(x, y - 1, z - 1)],
            id[at(x, y, z - 1)],
            id[at(x, y, z)],
            id[at(x, y - 1, z)],
            !a
          );
        if (a !== g[at(x, y + 1, z)] < 0)
          quad(
            id[at(x - 1, y, z - 1)],
            id[at(x - 1, y, z)],
            id[at(x, y, z)],
            id[at(x, y, z - 1)],
            !a
          );
        if (a !== g[at(x, y, z + 1)] < 0)
          quad(
            id[at(x - 1, y - 1, z)],
            id[at(x, y - 1, z)],
            id[at(x, y, z)],
            id[at(x - 1, y, z)],
            !a
          );
      }
  const o = new T.BufferGeometry();
  o.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  o.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  o.setIndex(F);
  return o;
}
export const join = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export const egg = (x, y, z, c, r) => {
  const a = (x - c[0]) / r[0],
    b = (y - c[1]) / r[1],
    e = (z - c[2]) / r[2],
    k = Math.hypot(a, b, e),
    m = Math.hypot(a / r[0], b / r[1], e / r[2]);
  return m < 1e-6 ? -Math.min(...r) : (k * (k - 1)) / m;
};
export const cone = (x, y, z, a, b, r0, r1) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    p = [x - a[0], y - a[1], z - a[2]],
    t = Math.max(
      0,
      Math.min(1, (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2))
    );
  return Math.hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t) - (r0 + (r1 - r0) * t);
};
// 통통한 하트. 너비 약 1
export const heartShape = () =>
  surface(
    (x, y, z) => {
      x *= 2.3;
      y = y * 2.3 + 0.12;
      z *= 2.3;
      const q = x * x + 2.25 * z * z + y * y - 1,
        v = q ** 3 - x * x * y ** 3 - 0.1125 * z * z * y ** 3;
      return Math.cbrt(v) * 0.2;
    },
    [-0.62, -0.62, -0.42],
    [0.62, 0.68, 0.42],
    0.035
  );
