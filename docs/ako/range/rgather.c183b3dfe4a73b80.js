// 원거리 3·4·5타: 주변의 피가 혈액구로 모여드는 핏줄기(65차). 콘티 27쪽 1컷·28쪽 1컷처럼 멀리서 굵게 흘러와, 구에 닿을수록 실처럼 가늘어지며 빨려든다.
// 한 줄기마다 바깥에서 맺혀 → 휘어 흐르며 구에 닿고 → 꼬리까지 빨려들어 사라진다. 구에 붙어 있는 줄기는 없다. 단위는 미터
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { ParticleForms } from '/docs/ako/particle-forms.a3d2baa0c078a70f.js';
import { bit, clearRanged as clear } from '/docs/ako/fx/blood-fx.ef5fcae2431e7075.js';
import { Strands } from '/docs/ako/fx/strands.070f92baab623f28.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  X = V(1, 0, 0),
  clamp = (t) => Math.max(0, Math.min(1, t)),
  ease = (t) => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  };
const rnd = (i) => {
  const q = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return q - Math.floor(q);
};
// 흘러오기 시작하는 곳: 구를 둘러싼 모든 방향에 고르게. 깊이와 각도를 서로 다른 비율로 돌려 어느 순간에 잘라 봐도 한쪽에 몰리지 않는다(x는 옆 시점의 깊이)
const around = (j) => {
  const x = 0.86 * (2 * ((j * 0.75488 + 0.31) % 1) - 1),
    a = j * 2.39996 + 0.5,
    q = Math.sqrt(1 - x * x);
  return V(x, q * Math.sin(a), q * Math.cos(a));
};
// 타격마다 줄기 수, 첫 줄기와 마지막 줄기가 생기는 프레임, 굵기 배율, 흘러드는 시간, 구에서 떨어진 거리(미터), 휘는 정도
const PLAN = {
  2: { count: 24, a: 4.5, b: 21, wide: 1.08, life: 15, far: 1.75 },
  3: { count: 25, a: 4, b: 20, wide: 1.15, life: 15, far: 1.85 },
  4: { count: 28, a: 3, b: 28, wide: 1.65, life: 18, far: 3.9, bend: 1.9 },
};
export function makeGather(parent) {
  const group = new T.Group();
  group.name = 'Gather';
  parent.add(group);
  const forms = new ParticleForms(group),
    strands = new Strands(group, 90);
  return {
    group,
    forms,
    // i: 타격 번호(2~4), n: 그 타격이 시작된 뒤의 프레임, c: 지금 구의 가운데, r: 구의 반지름, hip: 골반 자리(줄기가 몸을 비켜 간다)
    paint(i, n, c, r, hip) {
      clear(group);
      forms.begin();
      strands.begin();
      const P = PLAN[i];
      if (P && c && n >= P.a && n <= P.b + P.life + 1) {
        const big = i === 4 ? 1.5 : 1;
        Array.from({ length: P.count }, (_, j) => around(j + (i === 3 ? 7 : 0))).forEach((o, j) => {
          const s = i * 1000 + j * 37,
            t = n - (P.a + (P.b - P.a) * Math.min(1, j / (P.count - 6)) + 1.4 * (rnd(s) - 0.5)),
            L = P.life;
          if (t <= 0 || t >= L) return;
          const S = c.clone().add(o.multiplyScalar(P.far * (0.84 + 0.32 * rnd(s + 1))));
          S.y = Math.max(0.06, S.y);
          const out = S.clone().sub(c),
            R = out.length();
          out.multiplyScalar(1 / R);
          // 소용돌이처럼 감겨 들어가는 길. 꺾이는 곳 없이 휘고, 구의 겉에서 끝난다
          // 모두 같은 쪽으로 감긴다. 구에 곧게 꽂히면 다리처럼 보이므로 비스듬히 스치며 들어간다
          const wave = V(i === 3 ? -1 : 1, 0.7 * (rnd(s + 2) - 0.5), 0.7 * (rnd(s + 3) - 0.5))
              .addScaledVector(out, -out.x * (i === 3 ? -1 : 1) * 0.8)
              .normalize(),
            axis = V().crossVectors(wave, out).normalize(),
            turn = (P.bend ?? 1.45) * (0.85 + 0.3 * rnd(s + 5)),
            end = r * 0.75;
          const path = {
            getPoint(x) {
              const k = end + (R - end) * Math.pow(1 - x, 0.92),
                p = out
                  .clone()
                  .applyAxisAngle(wave, turn * Math.pow(x, 1.35))
                  .multiplyScalar(k)
                  .add(c)
                  .addScaledVector(
                    axis,
                    R * 0.1 * Math.sin(x * 5.4 + s) * (1 - x) * Math.min(1, x * 3)
                  );
              // 몸 둘레로 비켜 간다. 구에 닿을 무렵에는 그대로 둔다
              if (hip) {
                const dx = p.x - hip[0],
                  dz = p.z - hip[2],
                  d = Math.hypot(dx, dz) || 0.01,
                  w = (1 - ease((p.y - hip[1] - 0.25) / 0.75)) * (1 - ease((x - 0.45) / 0.5)),
                  f = Math.sqrt(d * d + 0.17 * w) / d;
                p.x = hip[0] + dx * f;
                p.z = hip[2] + dz * f;
              }
              if (hip && i < 4) {
                const e =
                  Math.exp(
                    -(
                      (p.x - hip[0]) ** 2 +
                      (p.z - hip[2] - 0.28) ** 2 +
                      (p.y - hip[1] - 0.62) ** 2
                    ) / 0.09
                  ) *
                  (1 - ease((x - 0.8) / 0.2));
                p.y += 0.3 * e;
                p.z += 0.12 * e;
              }
              p.y = Math.max(0.04, p.y);
              return p;
            },
            getTangent(x) {
              return this.getPoint(Math.min(1, x + 0.01))
                .sub(this.getPoint(Math.max(0, x - 0.01)))
                .normalize();
            },
          };
          const hi = Math.pow(clamp(t / (L * 0.56)), 1.25),
            lo = Math.pow(clamp((t - L * 0.44) / (L * 0.55)), 1.5);
          if (hi - lo < 0.02) return; // 굵기는 가늘어지는 쪽으로만 변한다(사용자: 「더 얇게만 해야돼 지금보다 두꺼우면 이상해져」). W0가 상한이고 size·lump·clear는 모두 1 이하
          const size = 0.42 + 0.58 * ((j * 0.41421 + 0.22) % 1),
            W0 = (0.026 + 0.026 * rnd(s + 6)) * P.wide,
            W = W0 * size,
            beat = 19 + 8 * rnd(s + 6),
            grow = Math.min(1, (hi - lo) * 2.6);
          // 굵기: 바깥은 굵고 구 쪽은 실. 덩어리가 안쪽으로 흘러간다
          // 피가 덩이져 흐른다. 불룩한 곳과 잘록한 곳이 구 쪽으로 밀려간다
          const lump = (x) => {
            const q = x * beat - t * 1.25 + s,
              b = Math.pow(0.5 + 0.5 * Math.sin(q + 0.6 * Math.sin(q)), 1.5);
            return Math.min(
              1,
              0.42 + (0.46 + 0.12 * Math.sin(x * beat * 0.37 + s * 1.7 - t * 0.4)) * b
            );
          };
          const clear = (x) => {
            if (!hip || i === 4) return 1;
            const p = path.getPoint(x);
            return (
              1 -
              0.72 *
                Math.exp(
                  -((p.x - hip[0]) ** 2 + (p.z - hip[2] - 0.15) ** 2 + (p.y - hip[1] - 0.62) ** 2) /
                    0.2
                )
            );
          };
          // old: 이전 판의 굵기. 이보다 굵어지지 않고, 끊겨 보일 만큼 가늘어지지도 않는다(가장 가는 곳 반지름 약 6mm, 5타는 11mm)
          const thick = (x, u) => {
              const old =
                W0 *
                (1.1 * Math.pow(1 - x, 0.95) + 0.13) *
                (0.8 + 0.34 * Math.sin(x * 15 - t * 1.15 + s));
              return (
                Math.min(old, Math.max(old * size * lump(x) * clear(x), i === 4 ? 0.011 : 0.006)) *
                ends(u)
              );
            },
            ends = (u) =>
              grow * Math.pow(clamp(u / 0.3), 0.75) * Math.pow(clamp((1 - u) / 0.07), 0.6);
          strands.add(
            (u) => path.getPoint(lo + (hi - lo) * u),
            (u) => thick(lo + (hi - lo) * u, u),
            j
          );
          // 곁을 감고 함께 흘러드는 가는 줄기
          const side = clamp((hi - lo - 0.16) * 3);
          if (side > 0)
            for (let m = 0; m < (size > 0.5 ? 2 : 0); m++) {
              const a0 = lo + (hi - lo) * (0.02 + 0.1 * m),
                a1 = lo + (hi - lo) * (0.8 + 0.18 * m);
              strands.add(
                (u) => {
                  const x = a0 + (a1 - a0) * u,
                    p = path.getPoint(x),
                    g = path.getTangent(x),
                    e = g.clone().cross(V(0, 1, 0));
                  if (e.lengthSq() < 0.01) e.set(1, 0, 0);
                  e.normalize();
                  const f = g.cross(e),
                    an = m * 2.9 + x * 5 + t * 0.16 + s,
                    off =
                      side *
                      (W * (0.3 * (1 - x) + 0.12) + 0.95 * thick(x, 0.5)) *
                      Math.sin(Math.PI * clamp(0.06 + 0.88 * u));
                  return p
                    .addScaledVector(e, Math.cos(an) * off)
                    .addScaledVector(f, Math.sin(an) * off);
                },
                (u) =>
                  Math.min(0.24 * W0, Math.max(0.24 * W, i === 4 ? 0.008 : 0.0045)) *
                  side *
                  Math.pow(Math.sin(Math.PI * clamp(0.03 + 0.94 * u)), 0.7),
                j + m + 7
              );
            }
          // 줄기를 따라 늦게 빨려드는 방울
          for (let q = 0; q < 13; q++) {
            const w = s + q * 5 + 300,
              x = clamp(lo - 0.1 + (hi - lo + 0.16) * rnd(w)),
              z = Math.min(1, t / 3) * (1 - ease((x - 0.86) / 0.12));
            if (z < 0.03 || x <= 0) continue;
            const p = path.getPoint(x),
              g = path.getTangent(x),
              far = W * (2.2 + 4.2 * rnd(w + 1)) * (1 - x * 0.75);
            p.add(V(rnd(w + 2) - 0.5, rnd(w + 3) - 0.5, rnd(w + 4) - 0.5).multiplyScalar(2 * far));
            if (p.y < 0.03) continue;
            const k = (0.008 + 0.02 * rnd(w + 1) ** 2) * big * z;
            if (q % 3 === 0)
              bit(
                group,
                'drop',
                p,
                new T.Quaternion().setFromUnitVectors(X, g),
                k * 2.0,
                k * 1.05,
                k * 1.05
              );
            else forms.spray.emit(p, 0, 0, 0, k * 1.25, 0.95, 0.9);
          }
        });
      }
      strands.end();
    },
  };
}
// 피가 모이는 만큼 구가 자란다(3·4타). 줄기가 닿을 때마다 살짝 부푼다
export const swell = (i, n) =>
  (i !== 2 && i !== 3) || n >= 36
    ? 1
    : 0.52 +
      0.48 * ease((n - 9) / 23) +
      0.035 * Math.sin(n * 1.5) * ease((n - 9) / 4) * (1 - ease((n - 31) / 4));
