import { T, V, X, UP, R, clamp, ease, rnd } from '/docs/ako/skilltakes/sk-fx.bb1c3914977bcadb.js';
import { track } from '/docs/ako/skilltakes/motion-curve.c456ff1eeb495ce1.js';
import { ROCK, BOOM, PIT } from '/docs/ako/skilltakes/sk6.f8ada4e6053b9e82.js';
import { PI, tw, RED, HOT, hump, lerp, at2 } from '/docs/ako/skilltakes/sk6/tools.6fb105bbcbd65435.js';

const rockWay = track([
  [44, at2([PIT[0], -1.05, PIT[2]]), 0, 0],
  [49.6, at2([PIT[0], 0.4, PIT[2]])],
  [52.4, at2([PIT[0] - 0.02, 0.5, PIT[2] + 0.05]), 0],
  [54.8, at2([1.14, 1.55, -1.88])],
  [57.2, at2([1.04, 3.1, -1.72])],
  [59, at2([0.86, 2.75, -2.2])],
  [60.9, at2([0.62, 1.85, -2.5])],
  [62.2, at2([0.52, 1.82, -2.52])],
  [64, at2([0.36, 3.35, -1.5])],
  [65.6, at2([0.26, 4.15, 0.7])],
  [66.9, at2([0.12, 3.05, 3.05])],
  [ROCK, [0, 1.25, 4.45], null, 0],
  [BOOM, [0, 1.18, 4.62], 0, 0],
]);

export const rockNeeds = {
  reads: [
    'arms', 'boomChunks', 'chunk', 'contact', 'eye', 'fog', 'ground', 'k', 'path',
    'ribbons', 'ring', 'sparks', 'spray', 'strands', 'vines',
  ],
};

// Hit 2: the rock torn out, bound by vines, thrown and shattered.
export function createRock(brush) {
  const landed = (x, y, z) =>
    brush.contact.landing ? brush.ground(brush.contact.landing, x, y, z - 4.7) : V(x, y, z);
  const wayAt = (f) => {
    const b = V(...rockWay(Math.min(f, ROCK)));
    if (!brush.contact.landing || f <= 62.2) return b;
    return b.addScaledVector(brush.contact.landing.clone().sub(V(0, 1.25, 4.45)), tw(f, 62.2, ROCK));
  };
  // ── 2타: 바위 ──
  const RX = 1.12,
    RY = 0.88,
    RZ = 0.98,
    rockQ = (f) =>
      new T.Quaternion().setFromEuler(
        new T.Euler(
          0.1 + tw(f, 54, 68) * 4.4,
          0.5 + tw(f, 54, 68) * 1.1,
          0.08 + tw(f, 57, 68) * 1.5
        )
      );
  function rock(f, cam) {
    if (f < 43 || f > 100) return;
    const p = wayAt(f),
      q = rockQ(f),
      live = f < BOOM,
      grip = brush.path.at(f, 'LeftHand'),
      hold = f < 66.5;
    if (f >= ROCK && live) p.add(V(0.035 * Math.sin(f * 5), 0.03 * Math.sin(f * 6.3), 0));
    const G = V(...at2(PIT));
    if (live && f > 43) {
      const m = brush.k.model('Boulder', p, q, 1.56, 0, f);
      // 감은 덩굴과 손까지 이어진 줄기
      const surf = (d) =>
        V(d.x * RX, d.y * RY, d.z * RZ)
          .multiplyScalar(0.95)
          .applyQuaternion(q)
          .add(p);
      [
        [0.25, 1, 0.15],
        [0.9, 0.45, -0.2],
        [-0.35, 0.6, 0.9],
        [0.1, -0.35, 1],
      ].forEach((n, j) => {
        const N = V(...n).normalize(),
          a = N.clone()
            .cross(V(0.3, 0.2, 1))
            .normalize(),
          b = N.clone().cross(a),
          gr = tw(f, 45.3 + j * 0.4, 49.3 + j * 0.4);
        if (gr < 0.02) return;
        brush.vines.add(
          (u) => {
            const an = u * (1.86 * PI) + j * 1.4;
            return surf(
              a
                .clone()
                .multiplyScalar(Math.cos(an))
                .addScaledVector(b, Math.sin(an))
                .addScaledVector(N, 0.1 * Math.sin(an * 3 + j))
                .normalize()
            );
          },
          (u) => 0.062 * clamp((gr * 1.06 - u) / 0.05) ** 0.7,
          100
        );
      });
      const reach = tw(f, 43.2, 46.6),
        free = clamp((f - 66) / 3.2);
      if (free < 1)
        for (let j = 0; j < 5; j++) {
          const d = [
            [-0.5, 0.25, 0.75],
            [-0.3, 0.75, 0.5],
            [-0.75, -0.1, 0.4],
            [-0.1, 0.45, 0.95],
            [-0.35, -0.35, 0.8],
          ][j],
            to = surf(
              V(...d)
                .normalize()
                .applyQuaternion((f < 54 ? q.clone() : rockQ(54)).invert())
            ),
            from = grip.clone().add(V(0, -0.01, 0.02)),
            len = from.distanceTo(to),
            sag = (f < 54 ? 0.36 : 0.16) * (1 - ((0.3 * j) % 2)) + 0.05 * j,
            a1 = lerp(from, to, 0.35).add(
              V(
                0.16 * Math.sin(j * 2.1 + f * 0.25),
                -sag * (j % 2 ? 1 : -0.25),
                0.16 * Math.cos(j * 1.7 + f * 0.2)
              )
            ),
            b1 = lerp(from, to, 0.72).add(
              V(
                0.14 * Math.sin(j * 1.3 - f * 0.2),
                sag * (j % 2 ? -0.2 : 0.6),
                0.1 * Math.cos(j * 2.7)
              )
            );
          brush.vines.add(
            (u) => {
              const c = 1 - u;
              return from
                .clone()
                .multiplyScalar(c ** 3)
                .addScaledVector(a1, 3 * c * c * u)
                .addScaledVector(b1, 3 * c * u * u)
                .addScaledVector(to, u ** 3);
            },
            (u) =>
              (0.036 - 0.01 * u) *
              clamp((reach * 1.06 - u) / 0.06) ** 0.7 *
              clamp((u - free * 1.1) / 0.06 + (free > 0 ? 0 : 1)) ** 0.7,
            72
          );
        }
    }
    // 땅이 갈라지고 뽑힌 자리의 돌
    if (f > 44 && f < 84) {
      const w = 1 - tw(f, 74, 84);
      for (let i = 0; i < 34; i++) {
        const s = i * 17 + 40,
          a = i * 2.39996,
          r = 1.02 + 0.62 * rnd(s),
          b = 44.5 + 3.2 * rnd(s + 1),
          x = clamp((f - b) / 6);
        if (x <= 0) continue;
        brush.chunk(
          G.clone().add(
            V(
              Math.sin(a) * (r - 0.15 + 0.15 * x),
              0.03 + 0.26 * Math.sin(PI * x) * rnd(s + 2),
              Math.cos(a) * r * 0.9
            )
          ),
          (0.05 + 0.13 * rnd(s + 3) ** 1.6) * w,
          s + x * 2,
          s * 1.3
        );
      }
    }
    brush.boomChunks(f, 54.4, G.clone().add(V(0, 0.3, 0)), 18, 0.1, 1.5, 5200, 18);
    if (f > 44 && f < 66)
      for (let j = 0; j < 40; j++) {
        const s = j * 19 + 5400,
          b = (j % 2 ? 44.5 : 54.2) + 2 * rnd(s),
          x = (f - b) / (10 + 7 * rnd(s + 1));
        if (x <= 0 || x >= 1) continue;
        const a = j * 2.39996,
          r = 0.7 + 1.0 * (1 - (1 - x) ** 2);
        brush.fog.add(
          G.clone().add(V(Math.sin(a) * r, 0.12 + 0.45 * x * rnd(s + 2), Math.cos(a) * r)),
          0.32 + 0.45 * x,
          0.22 * ease(x * 5) * (1 - ease(x)),
          rnd(s + 3),
          x * 1.4
        );
      }
    // 지나온 길: 흰 바람과 피
    for (const [t0, t1] of [
      [53.4, 60.4],
      [62.6, ROCK],
    ])
      if (f > t0 && f < t1 + 7) {
        const hi = Math.min(t1, f),
          lo = Math.max(t0, f - 9),
          fade =
            (1 - tw(f, t1 - 0.5, t1 + (t1 === ROCK ? 7 : 3.5))) *
            tw(f, t0, t0 + 1.6) *
            (t1 === ROCK ? 1 : 0.45);
        if (hi - lo > 0.3) {
          const pt = (u) => wayAt(lo + (hi - lo) * u);
          for (let j = 0; j < 16; j++) {
            const s = j * 31 + 6000,
              a = j * 2.39996,
              r = 0.55 + 0.62 * rnd(s);
            brush.ribbons.add(
              (u) => {
                const c = pt(u),
                  b = wayAt(lo + (hi - lo) * u + 0.3)
                    .sub(c)
                    .normalize(),
                  sd = X.clone().addScaledVector(b, -b.x).normalize(),
                  up = b.clone().cross(sd),
                  an = a + u * 1.6 - f * 0.12;
                return c
                  .addScaledVector(sd, Math.cos(an) * r)
                  .addScaledVector(up, Math.sin(an) * r);
              },
              (u) => (j % 3 ? 0.028 : 0.055) * u ** 0.6 * hump(u * 0.92 + 0.04) ** 0.3,
              j % 3 === 0 ? [0.62, 0.52, 0.56] : j % 3 === 1 ? RED : [1.0, 0.78, 0.76],
              (u) => 0.62 * fade * u * hump(u * 0.94 + 0.03)
            );
          }
          for (let j = 0; j < 5; j++)
            brush.arms.add(
              (u) => pt(u).add(V((j - 2) * 0.3, 0.25 * Math.sin(j * 2 + u * 3), 0)),
              (u) => 0.3 * (0.3 + 0.7 * u),
              (u) => 0.75 * fade * u * hump(u * 0.92 + 0.04),
              0,
              1,
              6,
              j * 3 + 120
            );
          for (let i = 0; i < 26; i++) {
            const s = i * 13 + 6300,
              u = rnd(s),
              c = pt(u);
            c.add(V((rnd(s + 1) - 0.5) * 1.5, (rnd(s + 2) - 0.5) * 1.5, (rnd(s + 3) - 0.5) * 1.2));
            if (i % 2) brush.chunk(c, 0.035 + 0.05 * rnd(s + 4), f * 0.4 + s, s);
            else brush.spray(c, 0.014 + 0.022 * rnd(s + 4) ** 2);
          }
        }
      }
    // 직격과 폭발
    const E1 = brush.eye(cam, landed(0, 1.25, 4.5), 1.35),
      h = f - ROCK,
      t = f - BOOM;
    brush.k.star(E1, h, 0.42, cam, 0.2, 7, 2);
    brush.boomChunks(f, ROCK, landed(0, 0.9, 4.7), 16, 0.09, 1.6, 6600, 14);
    if (h >= 0 && h < 9) {
      brush.ring(
        landed(0, 1.2, 4.7),
        V(0, 0, 1),
        0.7 + 1.5 * (1 - Math.exp(-0.4 * h)),
        0.05 * (1 - h / 9),
        0.9 * (1 - h / 9)
      );
      brush.sparks.add(landed(0, 1.2, 4.3), [2.4, 0.6, 0.5], 2.2, 0.35 * (1 - h / 9));
    }
    brush.boomChunks(f, BOOM, landed(0, 1.15, 4.7), 64, 0.24, 3.4, 7000, 26);
    if (t >= 0 && t < 24) {
      const O = landed(0, 1.15, 4.7);
      brush.k.star(brush.eye(cam, O, 0.8), t, 0.74, cam, 0.12, 12, 3);
      brush.sparks.add(O, [3, 0.7, 0.5], 3.4, 0.65 * Math.exp(-t / 2.2));
      if (t < 12)
        for (let j = 0; j < 44; j++) {
          const s = j * 37 + 7600,
            an = j * 2.39996,
            el = (-6 + 76 * rnd(s)) * R,
            far = 3.0 * (0.5 + 0.5 * rnd(s + 1)),
            d = V(Math.sin(an) * Math.cos(el), Math.sin(el), Math.cos(an) * Math.cos(el)),
            hi = far * (1 - Math.exp(-0.45 * (t + 0.4))),
            lo = far * clamp((t - 0.6) / 11) ** 0.8;
          if (hi - lo < 0.05) continue;
          brush.strands.add(
            (u) => {
              const x = lo + (hi - lo) * u;
              return O.clone()
                .addScaledVector(d, x)
                .add(V(0, -0.02 * x * x * (1 + 0.1 * t), 0));
            },
            (u) =>
              (0.012 + 0.034 * rnd(s + 2) ** 1.7) *
              (1 - t / 12) *
              Math.min(1, u * 2.5) *
              clamp((1 - u) / 0.05) ** 0.5,
            j
          );
        }
      const rr = 3 * (1 - Math.exp(-0.34 * (t + 0.4))),
        rk = 1 - ease(t / 11);
      if (rk > 0.02) {
        brush.ring(landed(0, 0.06, 4.7), UP, rr, 0.07 * rk, 0.95 * rk);
        for (let j = 0; j < 7; j++)
          brush.arms.add(
            (u) => {
              const an = j * 0.9 + u * 1.25;
              return landed(
                Math.sin(an) * rr,
                0.18 + 0.1 * Math.sin(an * 3),
                4.7 + Math.cos(an) * rr
              );
            },
            () => 0.24,
            (u) => 1.0 * rk * hump(u),
            0,
            1,
            rr * 1.2,
            j * 2 + 140
          );
      }
      for (let j = 0; j < 120; j++) {
        const s = j * 19 + 7900,
          x = (t - 2 * rnd(s)) / (14 + 10 * rnd(s + 1));
        if (x <= 0 || x >= 1) continue;
        const an = j * 2.39996,
          el = 0.95 * rnd(s + 2),
          r = (0.4 + 2.5 * Math.sqrt(rnd(s + 3))) * (1 - (1 - x) ** 2.4);
        brush.fog.add(
          landed(
            Math.sin(an) * r * Math.cos(el),
            0.2 + Math.sin(el) * r * 0.8 + 0.2 * x,
            4.7 + Math.cos(an) * r * Math.cos(el)
          ),
          (0.34 + 0.34 * rnd(s + 4)) * (0.7 + 1.2 * x),
          0.3 * ease(x * 7) * (1 - ease(x)),
          rnd(s + 5),
          x * 1.6
        );
      }
    }
    // 몸을 도는 가는 핏줄(콘티 3·4컷)
    const au = tw(f, 44, 49) * (1 - tw(f, 72, 78)),
      c = brush.path.at(f, 'Hips');
    if (au > 0.01)
      for (let j = 0; j < 13; j++) {
        const s = j * 29 + 8200,
          a0 = j * 2.39996 + f * 0.09 * (j % 2 ? 1 : -1),
          r = 0.62 + 0.6 * rnd(s),
          y = 0.25 + 1.45 * rnd(s + 1),
          L = 2.4 + 1.6 * rnd(s + 2);
        brush.ribbons.add(
          (u) => {
            const an = a0 + u * L;
            return V(
              c.x + Math.sin(an) * r * (1 + 0.2 * Math.sin(u * 5 + j)),
              y + 0.24 * Math.sin(an * 1.7 + j) + 0.12 * u,
              c.z + Math.cos(an) * r
            );
          },
          (u) => (j % 3 ? 0.012 : 0.022) * hump(u),
          j % 3 ? RED : HOT,
          (u) => {
            const an = a0 + u * L;
            return (
              0.85 *
              au *
              hump(u) *
              (1 - 0.8 * Math.max(0, Math.sin(an + 0.4)) * clamp((y - 0.9) / 0.3))
            );
          }
        );
        if (j < 5)
          brush.arms.add(
            (u) => {
              const an = a0 * 0.7 + u * L;
              return V(
                c.x + Math.sin(an) * r * 1.1,
                y * 0.8 + 0.2 * Math.sin(an * 2),
                c.z + Math.cos(an) * r * 1.1
              );
            },
            () => 0.15,
            (u) => 0.55 * au * hump(u),
            0,
            1,
            3,
            j * 3 + 160
          );
      }
  }
  return { rock };
}
