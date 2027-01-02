import { T, V, UP, clamp, ease, rnd, along } from '/docs/ako/skilltakes/sk-fx.bb1c3914977bcadb.js';
import { LUNGE, DRILL } from '/docs/ako/skilltakes/sk6.f8ada4e6053b9e82.js';
import { PI, tw, RED, HOT, WHITE, hump, lerp, at3 } from '/docs/ako/skilltakes/sk6/tools.6fb105bbcbd65435.js';

export const drillNeeds = {
  reads: [
    'arms', 'boomChunks', 'burst', 'contact', 'drillPoint', 'drop', 'eye', 'fog',
    'glowLine', 'ground', 'group', 'k', 'pierce', 'ribbons', 'ring', 'sparks', 'spray',
    'strands',
  ],
};

// Hit 3: the blood drill and what it grinds away.
export function createDrill(brush) {
  // ── 드릴이 맞는 순간 ── 섬광 → 도는 방향으로 휘감는 칼날빛 → 갈려 튀는 불꽃 → 적 뒤로 소용돌이치며 뚫고 나오는 피. 마지막 타는 드릴이 소용돌이 꽃으로 터진다
  function grind(f, d, s, u) {
    const O = brush.drillPoint(),
      end = DRILL[3],
      rad = (p, a, r) => p.addScaledVector(s, Math.cos(a) * r).addScaledVector(u, Math.sin(a) * r),
      pt = (z, a, r) => rad(O.clone().addScaledVector(d, z), a, r);
    // 도는 날에 갈려 원의 접선으로 튀는 불꽃
    const on = clamp(f - DRILL[0] + 0.5) * (1 - tw(f, end + 1, end + 4));
    if (on > 0.01)
      for (let j = 0; j < 44; j++) {
        const q = j * 31 + 15000,
          x = (f * (0.13 + 0.07 * rnd(q)) + rnd(q + 1)) % 1,
          n = Math.floor(f * (0.13 + 0.07 * rnd(q)) + rnd(q + 1)),
          a = j * 2.39996 + n * 1.7,
          r0 = 0.42,
          far = 1.0 + 1.5 * rnd(q + n * 3 + 2),
          hi = far * (1 - (1 - x) ** 2.2),
          lo = far * clamp((x - 0.12) / 0.88) ** 1.5,
          z = -0.55 + 0.25 * rnd(q + 3),
          k = (v) =>
            pt(z - 0.55 * v, a - 0.25, r0)
              .addScaledVector(s, Math.sin(a) * v)
              .addScaledVector(u, -Math.cos(a) * v)
              .addScaledVector(s, Math.cos(a) * v * 0.45)
              .addScaledVector(u, Math.sin(a) * v * 0.45);
        if (hi - lo < 0.04) continue;
        brush.ribbons.add(
          (v) => k(lo + (hi - lo) * v),
          (v) => (j % 4 ? 0.02 : 0.034) * (1 - x) ** 0.6 * hump(v * 0.94 + 0.03) ** 0.5,
          j % 3 === 0 ? WHITE : j % 3 === 1 ? HOT : RED,
          () => on * (1 - x) ** 0.5
        );
      }
    DRILL.forEach((h, i) => {
      const t = f - h,
        last = i === 3,
        S = last ? 1.55 : [1.15, 0.95, 1.05][i];
      if (t < 0 || t > 26) return;
      // 섬광
      if (t < 6) {
        const w = (1 - t / 6) ** 1.5;
        brush.sparks.add(
          pt(-0.42, 0, 0),
          [3.0, 1.25, 0.95],
          (last ? 3.4 : 2.3) * (0.55 + 0.45 * w),
          w * (last ? 1 : 0.85)
        );
        brush.sparks.add(pt(-0.42, 0, 0), [3.2, 2.7, 2.3], (last ? 1.7 : 1.1) * (0.6 + 0.4 * w), w);
      }
      // 뾰족하게 터지는 빛살
      const life = last ? 9 : 7;
      if (t < life)
        for (let j = 0; j < (last ? 30 : 16); j++) {
          const q = 15500 + i * 300 + j * 17,
            a = j * 2.39996 + i,
            far = S * (0.85 + 1.15 * rnd(q)),
            hi = far * (1 - Math.exp(-0.85 * (t + 0.45))),
            lo = far * clamp((t - 1) / (life - 1)) ** 0.75,
            tilt = -0.75 + 1.25 * rnd(q + 1);
          if (hi - lo < 0.05) continue;
          const w = (0.03 + 0.055 * rnd(q + 2) ** 2) * S * (1 - t / life) ** 0.7;
          brush.ribbons.add(
            (v) => {
              const r = lo + (hi - lo) * v;
              return pt(-0.4 + tilt * r, a - r * 0.22, 0.12 + r);
            },
            (v) => w * (1 - v) ** 0.8 * Math.min(1, v * 7),
            j % 3 === 0 ? WHITE : j % 3 === 1 ? HOT : RED,
            () => 1
          );
        }
      // 드릴이 도는 방향으로 휘감는 칼날빛
      const bl = last ? 14 : 9;
      if (t < bl)
        for (let j = 0; j < (last ? 6 : 3); j++) {
          const e = 1 - (1 - t / bl) ** 2.6,
            a0 = (j * 2 * PI) / (last ? 6 : 3) + i * 1.1 - t * 0.42,
            r = S * (0.55 + (last ? 1.35 : 0.95) * e) * (1 - 0.1 * (j % 2)),
            L = (last ? 1.75 : 1.9) * (1 - 0.35 * e),
            z = -0.3 + 0.32 * (j % 3) + (last ? 0.5 : 0.35) * e,
            al = (1 - t / bl) ** 0.8;
          brush.glowLine(
            (v) => pt(z - 0.35 + (last ? 1.25 : 0.95) * v, a0 + v * L * 1.15, r * (0.8 + 0.28 * v)),
            (last ? 0.125 : 0.1) * S * al ** 0.5,
            al,
            0.36
          );
        }
      // 적 뒤로 소용돌이치며 뚫고 나오는 피
      const jl = last ? 20 : 13;
      if (t < jl) {
        const n = last ? 13 : 6,
          al = (1 - t / jl) ** 0.8,
          reach = S * (last ? 2.7 : 1.9) * (1 - Math.exp(-0.42 * (t + 0.5)));
        for (let j = 0; j < n; j++) {
          const q = 16700 + i * 200 + j * 13,
            a = (j * 2 * PI) / n + i * 0.8 - t * 0.2,
            k = 0.75 + 0.45 * rnd(q),
            from = 0.75 * ease((t - 3) / (jl - 3));
          brush.arms.add(
            (v) => {
              const x = from + (1 - from) * v;
              return pt(
                0.3 + reach * k * x,
                a + x * 2.7,
                0.12 + (last ? 1.15 : 0.8) * S * x ** 1.25
              );
            },
            (v) => (0.17 + 0.2 * v) * S,
            (v) => 1.25 * al * hump(v * 0.92 + 0.05) ** 0.7,
            0,
            1,
            2.6,
            j * 3 + i * 7 + 600
          );
          brush.strands.add(
            (v) => {
              const x = from + (1 - from) * v;
              return pt(
                0.3 + reach * k * 1.12 * x,
                a + 0.35 + x * 2.9,
                0.08 + (last ? 1.0 : 0.7) * S * x ** 1.2
              );
            },
            (v) =>
              0.034 * S * al * hump(v * 0.95 + 0.03) * (0.55 + 0.7 * Math.sin(v * 23 + j * 2) ** 2),
            j
          );
        }
        for (let j = 0; j < (last ? 44 : 20); j++) {
          const q = 17600 + i * 300 + j * 11,
            a = j * 2.39996 - t * 0.12,
            far = S * (0.8 + 2.0 * rnd(q)),
            x = far * (1 - Math.exp(-0.36 * (t + 0.3))),
            r = (0.15 + 0.95 * rnd(q + 1)) * S * (1 - Math.exp(-0.3 * (t + 0.3))),
            p = pt(0.35 + x, a, r);
          if (p.y < 0.02) continue;
          const sz = (0.5 + 0.9 * rnd(q + 2) ** 2) * al;
          if (j % 2)
            brush.drop(
              brush.group,
              'drop',
              p,
              along(pt(0.35 + x + 0.3, a - 0.12, r * 1.2).sub(p)),
              0.13 * sz,
              0.032 * sz,
              0.032 * sz
            );
          else brush.spray(p, 0.026 * sz);
        }
      }
    });
    // 마지막: 드릴이 소용돌이 꽃으로 터진다
    const t = f - end;
    if (t >= 0 && t < 30) {
      const e = 1 - (1 - clamp(t / 17)) ** 3,
        al = 1 - tw(t, 3, 14.5);
      if (al > 0.01) {
        for (let j = 0; j < 9; j++) {
          const a = (j * 2 * PI) / 9 - t * 0.055,
            k = 0.86 + 0.28 * rnd(j * 7 + 18000),
            w = 0.125 * al ** 0.6;
          brush.glowLine(
            (v) =>
              pt(
                -0.35 + (0.35 + 1.75 * e) * k * v ** 0.85 + 0.25 * Math.sin(j * 2.1) * v,
                a - v * 1.9,
                0.14 + 2.05 * k * e * v ** 1.35
              ),
            w,
            al,
            0.3
          );
        }
        for (let j = 0; j < 9; j++) {
          const a = (j * 2 * PI) / 9 + 0.35 - t * 0.055;
          brush.arms.add(
            (v) => pt(-0.25 + (0.4 + 1.9 * e) * v ** 0.85, a - v * 2.0, 0.14 + 1.95 * e * v ** 1.3),
            (v) => 0.32 * (1 - 0.4 * v),
            (v) => 1.25 * al * hump(v * 0.9 + 0.06) ** 0.6,
            0,
            1,
            3.0,
            j * 3 + 700
          );
        }
        for (const [d0, z, r, c] of [
          [0, -0.3, 2.7, WHITE],
          [1.6, 0.55, 2.1, HOT],
          [3.2, 1.5, 1.5, HOT],
        ]) {
          const x = (t - d0) / 13;
          if (x > 0 && x < 1)
            brush.ring(
              O.clone().addScaledVector(d, z + 0.5 * x),
              d,
              0.35 + r * (1 - (1 - x) ** 2.6),
              0.075 * (1 - x),
              1 - x,
              c
            );
        }
        const x = t / 12;
        if (x < 1) {
          brush.ring(
            brush.ground(O, 0, 0.05, 0),
            UP,
            0.4 + 2.9 * (1 - (1 - x) ** 2.6),
            0.085 * (1 - x),
            1 - x,
            HOT
          );
          for (let j = 0; j < 8; j++)
            brush.arms.add(
              (v) => {
                const a = j * 0.785 + v * 1.2 + t * 0.05,
                  r = 0.4 + 2.8 * (1 - (1 - x) ** 2.6);
                return brush.ground(
                  O,
                  Math.sin(a) * r,
                  0.14 + 0.1 * Math.sin(a * 3 + j),
                  Math.cos(a) * r
                );
              },
              () => 0.22,
              (v) => 1.1 * (1 - x) * hump(v),
              0,
              1,
              3,
              j * 2 + 760
            );
        }
      }
      for (let j = 0; j < 130; j++) {
        const q = j * 19 + 18500,
          x = (t - 1.5 * rnd(q)) / (15 + 12 * rnd(q + 1));
        if (x <= 0 || x >= 1) continue;
        const a = j * 2.39996 - x * 1.3,
          r = (0.3 + 2.3 * Math.sqrt(rnd(q + 2))) * (1 - (1 - x) ** 2.6);
        brush.fog.add(
          pt(-0.4 + 2.0 * rnd(q + 3) * (1 - (1 - x) ** 2), a, r).add(V(0, 0.12 * x, 0)),
          (0.3 + 0.34 * rnd(q + 4)) * (0.7 + 1.3 * x),
          0.3 * ease(x * 7) * (1 - ease(x)),
          rnd(q + 5),
          x * 1.6
        );
      }
    }
    brush.burst.show(
      brush.ground(O, 0, 0, 0),
      1.55,
      1.2,
      clamp(1 - Math.exp(-0.5 * (f - DRILL[0] + 0.2))),
      f < DRILL[0] ? 0 : 0.8 * (1 - tw(f, 124, 140))
    );
  }
  // ── 3타: 드릴 ──
  function drill(f, cam) {
    if (f < 86 || f > 147) return;
    const g = tw(f, 88.5, 102),
      goAt = (x) => clamp((x - 104.4) / 3.6) ** 1.35,
      go = goAt(f),
      end = tw(f, 117.2, 122.5),
      tick = DRILL.reduce((a, h) => Math.max(a, f < h ? 0 : Math.exp(-(f - h) / 1.5)), 0);
    const dir1 = brush.contact.drill.axis.clone(),
      side1 = UP.clone().cross(dir1).normalize(),
      back = tw(f, 101, 104.5),
      c0 = at3(-0.8 - 0.1 * back, 2.12 + 0.06 * back, -0.62 - 0.3 * back * (1 - go)),
      c1 = brush.drillPoint(),
      dir0 = lerp(V(0, 0.92, 5).sub(c0).normalize(), dir1, go),
      D = lerp(dir0, dir1, go).normalize(),
      C = lerp(c0, c1, go).add(
        V(
          0.012 * Math.sin(f * 3.1) * (1 - go) - 0.6 * hump(go),
          0.012 * Math.sin(f * 3.9) * (1 - go) + 0.42 * hump(go),
          0
        )
      ),
      s = 1.154 * (0.25 + 0.75 * g),
      fat = g * (1 - end) * (1 + 0.1 * tick),
      turn = -f * (0.5 + 0.55 * tw(f, 103, 108)),
      L = 3.0 * (0.25 + 0.75 * g);
    const q = new T.Quaternion()
      .setFromUnitVectors(UP, D)
      .multiply(new T.Quaternion().setFromAxisAngle(UP, turn)),
      side = UP.clone().cross(D).normalize(),
      up = D.clone().cross(side),
      rad = (p, a, r) =>
        p.addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r),
      on = (x) => C.clone().addScaledVector(D, (x - 0.5) * L);
    if (fat > 0.16) {
      const m = brush.k.model('BloodDrill', C, q, s, 0, f);
      if (m)
        m.container.scale.set(s * fat ** 0.7 * 1.05, s * (1 - 0.25 * end), s * fat ** 0.7 * 1.05);
    }
    // 겉을 감고 도는 핏줄기와 빛줄
    const spin = f * (0.55 + 0.6 * tw(f, 103, 108)),
      big = 1 + 0.55 * go;
    if (fat > 0.03) {
      for (let j = 0; j < 7; j++)
        brush.strands.add(
          (u) =>
            rad(
              on(u),
              j * 0.9 + u * 8.5 - spin * 1.05,
              (0.56 * (1 - u) ** 0.9 + 0.03) * fat ** 0.6 * 1.04
            ),
          (u) => 0.03 * (1 - u * 0.75) * (0.6 + 0.6 * Math.sin(u * 31 + j * 2) ** 2) * fat,
          j
        );
      for (let j = 0; j < 9; j++)
        brush.ribbons.add(
          (u) =>
            rad(
              on(u * 1.05 - 0.12),
              j * 0.7 + u * (5.5 + 0.5 * j) - spin * 1.25,
              ((0.72 + 0.1 * (j % 3)) * (1 - u * 0.92) + 0.05) * big * fat ** 0.5
            ),
          (u) => (j % 3 ? 0.02 : 0.042) * (1 - 0.5 * u) * hump(u * 0.94 + 0.03) ** 0.5,
          j % 3 ? RED : HOT,
          (u) => (0.55 + 0.45 * go) * fat * (1 - 0.3 * u)
        );
      for (let j = 0; j < 8; j++)
        brush.arms.add(
          (u) =>
            rad(
              on(u * 1.15 - 0.35),
              j * 0.8 + u * 4.6 - spin,
              ((0.95 + 0.12 * (j % 2)) * (1 - u * 0.8) + 0.05) * big
            ),
          (u) => 0.26 * (1 - 0.6 * u),
          (u) => 1.05 * g * (1 - end) * hump(u) ** 0.7,
          0,
          1,
          5,
          j * 3 + 180
        );
    }
    // 드릴 뒷면: 회오리가 가운데로 말려 들어간다(뒤에서 볼 때 검은 구멍처럼 보이지 않게)
    if (fat > 0.1) {
      const R0 = 0.66 * fat ** 0.5;
      for (let j = 0; j < 8; j++)
        brush.arms.add(
          (u) =>
            rad(
              on(-0.075 - 0.05 * Math.sin(PI * u)),
              j * 0.785 + u * 3.6 - spin * 1.15,
              R0 * (1.12 - 1.06 * u)
            ),
          (u) => 0.25 * fat ** 0.5 * (1 - 0.55 * u),
          (u) => 1.5 * g * (1 - end) * (1 - 0.7 * go) * hump(u * 0.9 + 0.06) ** 0.5,
          0,
          1,
          2.2,
          j * 3 + 330
        );
      for (let j = 0; j < 9; j++)
        brush.ribbons.add(
          (u) =>
            rad(
              on(-0.09 - 0.04 * Math.sin(PI * u)),
              j * 0.698 + u * 4.2 - spin * 1.3,
              R0 * (1.1 - 1.02 * u)
            ),
          (u) => (j % 3 ? 0.014 : 0.028) * hump(u * 0.94 + 0.03) ** 0.6,
          j % 3 ? RED : HOT,
          (u) => 0.8 * g * (1 - end) * (1 - 0.6 * go) * (1 - 0.4 * u)
        );
    }
    // 사방에서 빨려 드는 안개
    const suck = tw(f, 87, 92) * (1 - tw(f, 102, 105.4));
    if (suck > 0.01) {
      for (let j = 0; j < 9; j++) {
        const s2 = j * 37 + 9000,
          ph = (f * 0.055 + rnd(s2)) % 1,
          a = j * 2.39996,
          r0 = 1.5 + 0.9 * rnd(s2 + 1);
        brush.arms.add(
          (u) => {
            const v = 1 - (1 - u) * 1.0,
              r = r0 * (1 - v) ** 0.8 + 0.15;
            return rad(
              on(-0.02 + 0.25 * v).addScaledVector(D, -0.9 * (1 - v) * (j % 2 ? 1 : -0.6)),
              a - v * 3.4 - spin * 0.6,
              r
            );
          },
          (u) => 0.2 * (1 - 0.4 * u),
          (u) =>
            0.8 * suck * hump(u * 0.92 + 0.04) * (0.5 + 0.5 * Math.sin((u + ph) * PI * 2) ** 2),
          0,
          1,
          3.4,
          j * 3 + 210
        );
      }
      for (let j = 0; j < 70; j++) {
        const s2 = j * 19 + 9300,
          x = (f * 0.06 + rnd(s2)) % 1,
          a = j * 2.39996 - x * 2.2,
          r = (2.1 * (1 - x) ** 0.9 + 0.2) * (0.5 + 0.6 * rnd(s2 + 1));
        brush.fog.add(
          rad(
            on(0.15 * x).addScaledVector(D, (rnd(s2 + 2) - 0.5) * 1.6 * (1 - x)),
            a - spin * 0.4,
            r
          ),
          0.26 + 0.3 * (1 - x),
          0.26 * suck * hump(x),
          rnd(s2 + 3),
          x * 1.4
        );
      }
      for (let j = 0; j < 16; j++) {
        const s2 = j * 29 + 9600,
          x = (f * 0.085 + rnd(s2)) % 1,
          a = j * 2.39996,
          P0 = (v) =>
            rad(
              on(0.1).addScaledVector(D, 0.8 * (rnd(s2 + 1) - 0.6) * (1 - v)),
              a - v * 3.0 - spin * 0.5,
              1.8 * (1 - v) ** 1.1 + 0.18
            ),
          hi = ease(x * 1.3),
          lo = ease((x - 0.3) / 0.7);
        if (hi - lo > 0.05)
          brush.strands.add(
            (u) => P0(lo + (hi - lo) * u),
            (u) => (0.006 + 0.01 * rnd(s2 + 2)) * hump(u * 0.94 + 0.03) * suck,
            j
          );
      }
      // 발밑에서 어깨 위로 오르는 기운(콘티 1컷)
      for (let j = 0; j < 6; j++) {
        const a = -2.2 + j * 0.85,
          r = 0.55 + 0.2 * (j % 2);
        brush.arms.add(
          (u) =>
            at3(
              Math.sin(a) * r * (1 - 0.3 * u) + 0.1 * Math.sin(u * 7 + f * 0.15 + j) - 0.35 * u * u,
              0.12 + 2.0 * u,
              -0.1 + Math.cos(a) * r * 0.7 * (1 - 0.5 * u) - 0.35 * u
            ),
          (u) => 0.17,
          (u) => 0.75 * suck * hump(u * 0.9 + 0.05) * (Math.cos(a) > 0.4 && u > 0.4 ? 0.3 : 1),
          0,
          1,
          2.4,
          j * 3 + 240
        );
      }
      for (let j = 0; j < 34; j++) {
        const s2 = j * 23 + 9900,
          a = j * 2.39996 + f * 0.02,
          r = 0.5 + 1.3 * Math.sqrt(rnd(s2));
        brush.fog.add(
          at3(Math.sin(a) * r, 0.12 + 0.28 * rnd(s2 + 1), Math.cos(a) * r),
          0.42 + 0.3 * rnd(s2 + 2),
          0.24 * suck,
          rnd(s2 + 3),
          f * 0.03
        );
      }
    }
    // 쏘아 보낸 길: 손바닥에서 드릴 뒤까지 이어지는 회오리와 소닉붐
    const way = clamp(go * 4) * (1 - tw(f, 112, 122));
    if (way > 0.01) {
      const A0 = at3(
        -0.18,
        1.42,
        LUNGE + 0.42 + 0.55 * tw(f, 104.4, 108.2) + 0.7 * clamp((f - 108.2) / 9.6)
      ),
        E = on(-0.05),
        A = lerp(A0, E, 0.72 * tw(f, 107.4, 117)),
        old = tw(f, 108, 122),
        wx = UP.clone().cross(dir1).normalize(),
        line = (u, j, a, r) =>
          lerp(A, E, u)
            .addScaledVector(wx, Math.cos(a) * r + 0.1 * Math.sin(u * 5 + j * 2.3))
            .add(
              V(0, Math.sin(a) * r + 0.34 * (1 - go) * hump(u) + 0.1 * Math.cos(u * 4 + j * 1.7), 0)
            ),
        len = A.distanceTo(E);
      for (let j = 0; j < 8; j++) {
        const q = j * 31 + 11000,
          tn = 3.2 + 3.2 * rnd(q),
          r0 = 0.1 + 0.22 * rnd(q + 1),
          u0 = 0.45 * rnd(q + 2);
        brush.arms.add(
          (u) => {
            const v = u0 + (1 - u0) * u;
            return line(v, j, j * 0.8 + v * tn - spin * 0.8, (r0 + 0.42 * v) * (1 + 1.0 * old));
          },
          (u) => 0.16 + 0.2 * u,
          (u) => 1.0 * way * hump(u * 0.94 + 0.03),
          0,
          1,
          len * (1 - u0),
          j * 3 + 500
        );
      }
      for (let j = 0; j < 7; j++) {
        const q = j * 37 + 11100,
          tn = 2.2 + 3.0 * rnd(q),
          u0 = 0.6 * rnd(q + 1),
          u1 = Math.min(1, u0 + 0.35 + 0.4 * rnd(q + 2)),
          r0 = 0.12 + 0.3 * rnd(q + 3);
        brush.ribbons.add(
          (u) => {
            const v = u0 + (u1 - u0) * u;
            return line(v, j, j * 2.4 + v * tn - spin * 1.05, (r0 + 0.36 * v) * (1 + 0.8 * old));
          },
          (u) => (j % 3 ? 0.014 : 0.034) * hump(u),
          j % 3 ? RED : HOT,
          (u) => 0.9 * way * hump(u)
        );
      }
      for (let j = 0; j < 6; j++) {
        const q = j * 41 + 11200,
          u0 = 0.65 * rnd(q),
          u1 = Math.min(1, u0 + 0.3 + 0.3 * rnd(q + 1));
        brush.strands.add(
          (u) => {
            const v = u0 + (u1 - u0) * u;
            return line(v, j, j * 1.9 + v * 3.4 - spin * 0.9, (0.12 + 0.34 * v) * (1 + 0.6 * old));
          },
          (u) => 0.026 * way * hump(u * 0.95 + 0.03) * (0.5 + 0.7 * Math.sin(u * 19 + j * 2) ** 2),
          j
        );
      }
      for (let j = 0; j < 90; j++) {
        const s2 = j * 19 + 11300,
          u = rnd(s2),
          a = j * 2.39996 - f * 0.12;
        brush.fog.add(
          line(u, j, a, (0.14 + 0.5 * u) * (0.5 + 0.8 * rnd(s2 + 1)) * (1 + 1.3 * old)),
          0.26 + 0.32 * rnd(s2 + 2) + 0.3 * old,
          0.3 * way,
          rnd(s2 + 3),
          f * 0.04
        );
      }
      for (let j = 0; j < 26; j++) {
        const s2 = j * 29 + 11800,
          u = (rnd(s2) + f * 0.09) % 1,
          p = line(u, j, j * 2.4, 0.35 + 0.5 * rnd(s2 + 1));
        if (j % 2)
          brush.drop(brush.group, 'drop', p, along(V(0, -0.1, 1)), 0.1 * way, 0.022 * way, 0.022 * way);
        else brush.spray(p, (0.01 + 0.018 * rnd(s2 + 2) ** 2) * way);
      }
    }
    // 소닉붐: 드릴 꽁무니가 지난 자리에 남아 벌어지는 고리
    for (let j = 0; j < 3; j++) {
      const h = [106.85, 107.3, 107.7][j],
        x = (f - h) / 6.5;
      if (x <= 0 || x >= 1) continue;
      const w = goAt(h),
        d = lerp(dir0, dir1, w).normalize(),
        p = lerp(at3(-0.9, 2.18, -0.62), c1, w)
          .add(V(-0.6 * hump(w), 0.42 * hump(w), 0))
          .addScaledVector(d, -1.45);
      brush.ring(
        p,
        d,
        0.34 + 0.06 * j + (0.7 + 0.1 * j) * (1 - (1 - x) ** 2.4),
        0.05 * (1 - x),
        1.0 * (1 - x),
        j % 2 ? HOT : WHITE
      );
    }
    // 네 번 관통: 고리, 빠른 줄, 적 뒤로 터지는 피
    if (go > 0.6 && end < 1) {
      for (let j = 0; j < 22; j++) {
        const s2 = j * 31 + 10200,
          x = (f * 0.22 + rnd(s2)) % 1,
          a = j * 2.39996,
          r = 0.75 + 1.0 * rnd(s2 + 1),
          z0 = -1.4 + 4.6 * x,
          l = 0.7 + 1.0 * rnd(s2 + 2);
        brush.ribbons.add(
          (u) => rad(C.clone().addScaledVector(D, z0 - 1 + l * u), a + u * 0.5, r * (1 - 0.12 * u)),
          (u) => 0.016 * hump(u),
          j % 4 ? RED : WHITE,
          (u) => 0.9 * hump(x) * hump(u) * (1 - end) * (z0 < -0.3 ? 0.45 : 1)
        );
      }
      for (let j = 0; j < 40; j++) {
        const s2 = j * 19 + 10500,
          x = (f * 0.13 + rnd(s2)) % 1,
          a = j * 2.39996 - f * 0.3,
          r = 0.55 + 0.75 * rnd(s2 + 1) + 0.4 * x;
        brush.fog.add(
          rad(C.clone().addScaledVector(D, -1.3 + 2.6 * x), a, r),
          0.3 + 0.3 * x,
          0.22 * hump(x) * (1 - end) * (x < 0.3 ? 0.5 : 1),
          rnd(s2 + 2),
          x
        );
      }
    }
    DRILL.forEach((h, i) => {
      const t = f - h;
      if (t < 0 || t > 24) return;
      const P = brush.drillPoint().addScaledVector(dir1, -0.38);
      brush.k.star(
        brush.eye(cam, P, 0.7),
        t,
        [0.78, 0.62, 0.66, 0.92][i],
        cam,
        0.12 + i * 0.42,
        i === 3 ? 14 : 6,
        i === 3 ? 4 : 1.5
      );
      for (let j = 0; j < 3; j++) {
        const x = (t - j * 0.8) / 8;
        if (x <= 0 || x >= 1) continue;
        brush.ring(
          on(0.12 + 0.3 * j + 0.1 * i).addScaledVector(D, 0.5 * x),
          D,
          (0.62 - 0.15 * j) * (1 + 1.25 * (1 - (1 - x) ** 2)),
          0.045 * (1 - x),
          0.95 * (1 - x),
          j ? HOT : WHITE
        );
      }
      brush.pierce(
        f,
        h,
        brush.drillPoint().addScaledVector(dir1, 0.35),
        dir1.clone().setY(0.04),
        [1.9, 1.3, 1.4, 2.4][i],
        10800 + i * 500,
        [26, 14, 14, 34][i]
      );
    });
    if (f >= DRILL[0] - 1) grind(f, dir1, side1, dir1.clone().cross(side1));
    brush.boomChunks(f, DRILL[0], brush.ground(c1, 0, 0.15, 0.4), 16, 0.1, 1.7, 12500, 20);
    brush.boomChunks(f, DRILL[3], brush.ground(c1, 0, 0.15, 0.6), 12, 0.08, 1.5, 12700, 18);
    // 드릴이 풀려 흩어지는 피
    if (f > 117 && f < 136)
      for (let j = 0; j < 60; j++) {
        const s2 = j * 19 + 13000,
          x = (f - 117 - 3 * rnd(s2)) / (10 + 7 * rnd(s2 + 1));
        if (x <= 0 || x >= 1) continue;
        const u = rnd(s2 + 2),
          a = j * 2.39996 + x * 1.8;
        brush.fog.add(
          rad(
            brush.drillPoint().addScaledVector(dir1, -1.1 + 2.7 * u),
            a,
            0.15 + (0.45 * (1 - u) + 0.55) * (1 - (1 - x) ** 2)
          ),
          0.26 + 0.42 * x,
          0.28 * ease(x * 6) * (1 - ease(x)),
          rnd(s2 + 3),
          x * 1.5
        );
        if (j % 2) {
          const p = rad(brush.drillPoint().addScaledVector(dir1, -1.1 + 2.7 * u), a, 0.2 + 0.9 * x);
          p.y -= 0.5 * x * x;
          if (p.y > 0.02) brush.spray(p, (0.008 + 0.014 * rnd(s2 + 4) ** 2) * (1 - x));
        }
      }
  }
  return { drill };
}
