import { T, V, R, clamp, ease, rnd, along } from '/docs/ako/skilltakes/sk-fx.bb1c3914977bcadb.js';
import { HIT1, seat } from '/docs/ako/skilltakes/sk6.f8ada4e6053b9e82.js';
import { MistCat } from '/docs/ako/skilltakes/mistcat.2b05d7dccc90d274.js';
import { PI, tw, RED, HOT, WHITE, hump, lerp, bez } from '/docs/ako/skilltakes/sk6/tools.6fb105bbcbd65435.js';

export const catNeeds = {
  reads: [
    'aim', 'arms', 'burst', 'claw', 'contact', 'drop', 'eye', 'fog', 'glowLine', 'group',
    'k', 'look', 'path', 'pierce', 'reach', 'ribbons', 'scene', 'sparks', 'spray',
    'strands',
  ],
};

// Hit 1: the mist cat rises behind her and strikes with its claws.
export function createCat(brush) {
  // ── 1타: 안개 고양이 ──
  const beast = brush.claw ? new MistCat(brush.group) : null;
  const swing = (f) => clamp((f - 24.2) / 3.8) ** 1.5;
  let z0 = 0.3,
    lift = 0,
    mx = 0;
  const pawAt = (sd, t, o = 0) => {
    const c = Math.cos((t * PI) / 2),
      s = Math.sin((t * PI) / 2);
    return V(
      mx * (1 - s) +
      brush.contact.target.x * s +
      sd * (0.42 + 1.95 * c ** 0.9 + 0.55 * Math.sin(PI * t) + o * 0.34 * (1 - 0.72 * t ** 3)),
      0.1 + (3.05 + lift) * c + o * 0.1 * c,
      z0 + (brush.contact.target.z - 0.15 - z0) * s - 0.12 * Math.abs(o)
    );
  };
  function cat(f, cam) {
    const up = tw(f, 5, 13),
      off = 1 - tw(f, 31, 41),
      on = up * off,
      t = swing(f),
      m = brush.path.at(f, 'mid');
    z0 = m.z + 0.3;
    mx = m.x;
    lift = Math.max(0, m.y - 1.35) * 0.8;
    if (on > 0.01) {
      // 몸: 아코가 선 자리와 방향에 고정된 입체 안개. 내려칠 때 엉덩이를 두고 앞으로 덮친다
      const g = seat(f),
        ya = g[3] * R,
        lean = 0.3 * t,
        hip = V(0, 0.45, -1.35),
        M = new T.Matrix4()
          .makeTranslation(g[0], g[1] * 0.6 + (up - 1) * 0.5 + 0.03 * Math.sin(f * 0.21), g[2])
          .multiply(new T.Matrix4().makeRotationY(ya))
          .multiply(new T.Matrix4().makeTranslation(hip.x, hip.y, hip.z))
          .multiply(new T.Matrix4().makeRotationX(lean))
          .multiply(new T.Matrix4().makeTranslation(-hip.x, -hip.y, -hip.z)),
        hoff = 1 - tw(f, 30, 36.5),
        vis = up * hoff,
        place = (v) => v.applyMatrix4(M);
      beast.set(beast.body, f, vis, brush.look, brush.reach);
      beast.body.matrixAutoUpdate = false;
      beast.body.matrix.copy(M);
      beast.body.matrixWorldNeedsUpdate = true;
      // 표면에서 새어 나와 흩어지는 안개
      for (let j = 0; j < 120; j++) {
        const q = j * 29 + 5,
          i = Math.floor(rnd(q) * beast.spots.count),
          x = (f * 0.045 + rnd(q + 1)) % 1,
          n = V().fromBufferAttribute(beast.ns, i),
          p = V()
            .fromBufferAttribute(beast.spots, i)
            .addScaledVector(n, -0.06 + 0.22 * x)
            .add(V(0, 0.16 * x, -0.05 * x));
        if (n.z > 0.35 && p.y > 2.08) continue;
        brush.fog.add(
          place(p),
          0.26 + 0.3 * x + 0.14 * rnd(q + 2),
          0.42 * vis * hump(x),
          rnd(q + 3),
          f * 0.03
        );
      }
      for (let j = 0; j < 16; j++) {
        const q = j * 41 + 77,
          i = Math.floor(rnd(q) * beast.spots.count),
          x = (f * 0.035 + rnd(q + 1)) % 1,
          n = V().fromBufferAttribute(beast.ns, i),
          p = V().fromBufferAttribute(beast.spots, i);
        if (p.y > 2.75 || (n.z > 0.4 && p.y > 2.05)) continue;
        brush.arms.add(
          (u) =>
            place(
              p
                .clone()
                .addScaledVector(n, 0.02 + 0.42 * u * (0.4 + 0.6 * x))
                .add(V(0.08 * Math.sin(u * 5 + q + f * 0.1), 0.36 * u * u, -0.1 * u))
            ),
          (u) => 0.09 + 0.12 * u,
          (u) => 0.75 * vis * hump(x) * hump(u * 0.9 + 0.05),
          0,
          1,
          1.5,
          j * 5 + 3
        );
      }
      // 몸을 감싸는 안개와 바닥을 도는 줄
      for (let j = 0; j < 46; j++) {
        const q = j * 23 + 300,
          a = j * 2.39996 + f * 0.03,
          r = 0.5 + 1.5 * Math.sqrt(rnd(q)),
          y = 0.15 + 1.7 * rnd(q + 1),
          front = Math.max(0, Math.cos(a));
        brush.fog.add(
          V(m.x + Math.sin(a) * r, y, m.z + Math.cos(a) * r * 0.8 - 0.35),
          0.36 + 0.34 * rnd(q + 2),
          0.24 * on * (1 - 0.85 * front * clamp((y - 0.5) / 0.3)),
          rnd(q + 3),
          f * 0.03
        );
      }
      for (let j = 0; j < 6; j++) {
        const r = 0.9 + 0.42 * j;
        brush.arms.add(
          (u) => {
            const a = j * 1.7 + f * 0.05 * (1 + 0.2 * j) + u * 3.6;
            return V(
              m.x + Math.sin(a) * r,
              0.17 + 0.05 * Math.sin(a * 3 + j),
              m.z + Math.cos(a) * r
            );
          },
          () => 0.17,
          (u) => 0.75 * on * hump(u),
          0,
          1,
          r * 3.6,
          j * 3 + 31
        );
        if (j < 4)
          brush.ribbons.add(
            (u) => {
              const a = j * 2.3 + f * 0.07 + u * 2.6;
              return V(m.x + Math.sin(a) * (r + 0.2), 0.05, m.z + Math.cos(a) * (r + 0.2));
            },
            (u) => 0.016 * hump(u),
            HOT,
            (u) => 0.7 * on * hump(u)
          );
      }
      for (const sd of [-1, 1]) {
        const P = pawAt(sd, t)
          .multiplyScalar(1)
          .add(V(0, (up - 1) * 1.6 + 0.05 * Math.sin(f * 0.3 + sd), 0)),
          S = place(V(sd * 0.62, 1.58, -0.74)),
          K = lerp(S, P, 0.42).add(V(sd * (0.36 + 0.35 * t), -0.22 + 2.2 * t, 0.3 - 0.4 * t)),
          pa = (1 - tw(f, 28.6, 33)) * (1 - 0.35 * t);
        beast.arm(sd < 0 ? 0 : 1, (u) => bez(S, K, P, u), f, on * pa, brush.look, brush.reach);
        for (let j = 0; j < 2; j++)
          brush.arms.add(
            (u) =>
              bez(S, K, P, u).add(
                V(
                  Math.sin(u * 7 + j * 2 + f * 0.2) * 0.06,
                  Math.cos(u * 6 + j * 3 - f * 0.23) * 0.06,
                  0
                )
              ),
            (u) => (0.24 + 0.2 * u) * (1 - 0.12 * j),
            (u) => 1.15 * on * pa * clamp(u * 2.6),
            0,
            1,
            3.2,
            j * 3 + sd * 7 + 50
          );
        for (let j = 0; j < 20; j++) {
          const q = j * 13 + sd * 70 + 500,
            u = j / 19,
            p = bez(S, K, P, u);
          brush.fog.add(
            p.add(V((rnd(q) - 0.5) * 0.3, (rnd(q + 1) - 0.5) * 0.3, (rnd(q + 2) - 0.5) * 0.3)),
            0.42 + 0.34 * u,
            0.44 * on * pa * clamp(u * 3),
            rnd(q + 3),
            f * 0.04
          );
        }
        for (let j = 0; j < 9; j++) {
          const q = j * 13 + sd * 90 + 700,
            a = j * 2.4;
          brush.fog.add(
            P.clone().add(V(Math.cos(a) * 0.24, Math.sin(a) * 0.22, 0.05 * Math.sin(j))),
            0.55,
            0.5 * on * pa,
            rnd(q),
            f * 0.04
          );
        }
        // 굽은 발톱 넷
        const tan = pawAt(sd, Math.min(1, t + 0.05))
          .sub(pawAt(sd, Math.max(0, t - 0.05)))
          .normalize(),
          F = lerp(V(sd * 0.42, -0.8, 0.42), tan, ease(t * 2.2)).normalize(),
          N = lerp(V(sd * 0.55, 0.72, 0.42), V(sd * 0.75, 0.35, 0.2), t).normalize(),
          A = F.clone().cross(N).normalize(),
          open = tw(f, 8, 14);
        for (let j = 0; j < 4; j++) {
          const L = (0.86 - 0.07 * Math.abs(j - 1.4)) * open * (1 + 0.1 * Math.sin(f * 0.7) * 0.2),
            at = (u) =>
              P.clone()
                .addScaledVector(A, (j - 1.5) * 0.21 * (1 + 0.35 * u))
                .addScaledVector(F, L * u - 0.08)
                .addScaledVector(N, 0.36 * Math.sin(PI * (0.1 + 0.8 * u)) * open);
          brush.strands.add(
            at,
            (u) => 0.052 * (1 - u) ** 0.7 * clamp(u * 6) ** 0.5 * off * (1 - tw(f, 31, 36)),
            j
          );
          brush.ribbons.add(
            at,
            (u) => 0.05 * (1 - u * 0.8) * clamp(u * 5),
            RED,
            () => 0.9 * on * pa
          );
          brush.ribbons.add(
            at,
            (u) => 0.016 * (1 - u * 0.7) * clamp(u * 5),
            WHITE,
            () => 0.85 * on * pa
          );
        }
      }
    }
    // 세 줄씩의 할퀸 궤적: 위에서 바깥으로 불룩하게 적 앞 바닥까지
    if (f > 24 && f < 40) {
      const hi = swing(f + 0.5),
        lo = tw(f, 28.6, 39) * 0.92,
        a = 1 - tw(f, 32, 39.5);
      if (hi - lo > 0.02)
        for (const sd of [-1, 1])
          for (let j = 0; j < 3; j++) {
            const at = (u) => pawAt(sd, lo + (hi - lo) * u, j - 1).add(V(0, 0, 0.15)),
              w = (0.125 - 0.018 * Math.abs(j - 1)) * a;
            brush.glowLine(at, w, a, 0.34);
            brush.scene.topCurve?.('claw', at, a);
            brush.strands.add(
              (u) => at(u).add(V(0.05 * Math.sin(u * 31 + j), 0.05 * Math.cos(u * 27 + j * 2), 0)),
              (u) => 0.03 * a * hump(u) * (0.6 + 0.8 * Math.sin(u * 37 + j * 3) ** 2),
              j
            );
            for (let i = 0; i < 10; i++) {
              const q = i * 7 + j * 50 + sd * 200 + 900,
                u = rnd(q),
                p = at(u),
                w2 = (0.008 + 0.018 * rnd(q + 1) ** 2) * a;
              p.add(V(sd * 0.22 * rnd(q + 2), (rnd(q + 3) - 0.4) * 0.25, 0.1 * rnd(q + 4)));
              if (i % 3) brush.spray(p, w2);
              else brush.drop(brush.group, 'drop', p, along(V(-sd * 0.3, -1, 0.6)), w2 * 5, w2 * 1.8, w2 * 1.8);
            }
          }
    }
    // 닿는 순간
    const h = f - HIT1;
    if (h >= -0.2 && h < 26) {
      for (const sd of [-1, 1]) {
        const g = brush.aim(sd * 0.45, 0.05, 4.75);
        if (h < 13)
          for (let j = 0; j < 7; j++) {
            const an = sd * 0.5 + j * 0.9 - 2.7,
              L = (0.9 + 1.1 * rnd(j * 7 + sd)) * (1 - Math.exp(-0.5 * (h + 0.4)));
            brush.arms.add(
              (u) =>
                g
                  .clone()
                  .add(
                    V(Math.sin(an) * L * u, 0.15 + 0.1 * Math.sin(u * 5 + j), Math.cos(an) * L * u)
                  ),
              (u) => 0.13,
              (u) => 1.2 * (1 - h / 13) * (1 - u * 0.6),
              0,
              1,
              L,
              j * 3 + sd * 5 + 90
            );
          }
        brush.k.star(brush.eye(cam, brush.aim(sd * 0.34, 1.15, 4.75), 0.55), h, 0.4, cam, sd * 0.35, 12, 3);
        brush.k.throwBlood(
          brush.aim(sd * 0.3, 1.0, 4.85),
          h + 0.4,
          2000 + sd * 300,
          14,
          (j, q) =>
            V(-sd * (0.02 + 0.09 * rnd(q + 5)), -0.03 + 0.1 * rnd(q + 6), 0.02 + 0.08 * rnd(q + 7)),
          { life: 14, wide: 0.018, tail: 4 }
        );
      }
      brush.pierce(f, HIT1, brush.aim(0, 1.15, 5.2), V(0, 0.08, 1), 1.5, 2700, 26);
      if (h < 8) {
        brush.sparks.add(brush.aim(0, 0.9, 4.7), [2.6, 0.5, 0.35], 1.6 * (1 - h / 8), 0.6 * Math.exp(-h / 2.5));
      }
      for (let j = 0; j < 60; j++) {
        const q = j * 19 + 3300,
          x = (h - 1.5 * rnd(q)) / (13 + 9 * rnd(q + 1));
        if (x <= 0 || x >= 1) continue;
        const an = j * 2.39996,
          r = (0.4 + 1.9 * Math.sqrt(rnd(q + 2))) * (1 - (1 - x) ** 2.2);
        brush.fog.add(
          brush.aim(Math.sin(an) * r * 1.2, 0.14 + 0.35 * rnd(q + 3) + 0.15 * x, 4.5 + Math.cos(an) * r),
          0.34 + 0.5 * x,
          0.24 * ease(x * 6) * (1 - ease(x)),
          rnd(q + 4),
          x * 1.5
        );
      }
    }
    brush.burst.show(
      V(0, 0, 4.6),
      1.7,
      0,
      clamp(1 - Math.exp(-0.6 * (h + 0.2))),
      h < 0 ? 0 : 0.75 * (1 - tw(f, 46, 60))
    );
  }
  return { beast, cat };
}
