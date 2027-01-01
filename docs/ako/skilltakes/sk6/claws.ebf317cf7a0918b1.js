import { V, UP, R, clamp, ease, rnd, along } from '/docs/ako/skilltakes/sk-fx.b1e77752499afbf6.js';
import { CUT, J4, put } from '/docs/ako/skilltakes/sk6.f8ada4e6053b9e82.js';
import { PI, tw, RED, HOT, WHITE, hump, lerp, bez } from '/docs/ako/skilltakes/sk6/tools.0695cd337377ef54.js';

export const clawsNeeds = {
  reads: [
    'aim', 'arms', 'contact', 'drop', 'eye', 'eyeP', 'fog', 'group', 'k', 'path', 'pierce',
    'ribbons', 'ring', 'scene', 'sparks', 'spray', 'stains', 'strands',
  ],
};

// Hit 4: the menace and the crossed cuts.
export function createClaws(brush) {
  // ── 4타: 바닥의 피와 여러 방향에서 할퀴기 ──
  // [몇 번째 타격, 긁는 면이 보는 쪽(도), 긁고 지나가는 방향(도: 0 가로, 90 위로), 높이, 길이, 줄 수, 굵기, 줄 간격, 늦게]
  // 뒤의 둘은 [늦게, 빠르기]. 빠르고 작은 넷 → 조금 느리고 큰 하나 → 힘을 모아 → 크게 하나
  const CLAWS = [
    [0, 38, -50, 1.35, 3.0, 4, 0.115, 0.23, 0, 1.1],
    [1, 140, 12, 1.3, 3.0, 4, 0.11, 0.22, 0, 1.1],
    [2, -30, 68, 1.15, 3.1, 4, 0.115, 0.23, 0, 1.1],
    [3, 100, -132, 1.35, 3.3, 4, 0.125, 0.25, 0, 1],
    [4, -60, 176, 1.05, 4.1, 4, 0.19, 0.31, 0, 0.62],
    [5, 66, -58, 1.4, 4.7, 4, 0.28, 0.42, 0, 1],
    [5, -14, -124, 1.4, 4.7, 4, 0.28, 0.42, 0.6, 1],
  ];
  const f4 = V(...put(J4, [0, 0, 0.02])),
    d4 = V(0, 0, 5),
    s4 = V(1, 0, 0),
    pool = (x, y, z) =>
      f4
        .clone()
        .addScaledVector(d4, z / 5)
        .addScaledVector(s4, x)
        .setY(y);
  const poolX = (z) => 0.2 * Math.sin(z * 1.7 + 0.6) * (z > 0.3 ? 1 : 0);
  function menace(f, cam) {
    d4.set(brush.contact.target.x - f4.x, 0, brush.contact.target.z - f4.z);
    const n4 = Math.max(0.3, d4.length() / 5);
    s4.set(d4.z, 0, -d4.x).normalize();
    const on = tw(f, 130, 137) * (1 - tw(f, 166, 174)),
      c = brush.path.at(f, 'Hips');
    if (on > 0.01) {
      for (let j = 0; j < 10; j++) {
        const a = PI * (0.42 + (1.16 * j) / 9),
          r = 0.34 + 0.16 * (j % 3),
          H = 1.5 + 0.7 * rnd(j * 7 + 2);
        brush.arms.add(
          (u) =>
            V(
              c.x + Math.sin(a) * r * (1 + 0.5 * u) + 0.13 * Math.sin(u * 6 - f * 0.2 + j * 2) * u,
              0.12 + H * u,
              c.z + 0.13 + Math.cos(a) * r * (1 + 0.4 * u) - 0.12 * u
            ),
          (u) => 0.2 * (1 - 0.5 * u),
          (u) => 0.95 * on * hump(u),
          0,
          1,
          2.2,
          j * 3 + 300
        );
      }
      for (let j = 0; j < 80; j++) {
        const s = j * 17 + 14000,
          x = (f * 0.03 + rnd(s)) % 1,
          a = PI * (0.35 + 1.3 * rnd(s + 1)),
          r = 0.3 + 0.42 * rnd(s + 2);
        brush.fog.add(
          V(
            c.x + Math.sin(a) * r * (1 + 0.4 * x),
            0.15 + 1.9 * x,
            c.z + 0.1 + Math.cos(a) * r * (1 + 0.4 * x)
          ),
          0.34 + 0.34 * x,
          0.4 * on * hump(x),
          rnd(s + 3),
          x * 1.4
        );
      }
    }
    // 발밑에서 적 아래까지 기어가는 웅덩이
    const gone = 1 - tw(f, 170, 183);
    brush.stains.forEach((s, i) => {
      const z = [0.05, 0.85, 1.65, 2.5, 3.4, 4.35, 5.25][i],
        g = tw(f, 129.6 + i * 1.6, 135.5 + i * 1.55);
      s.show(
        pool(poolX(z), 0, z),
        [1.25, 1.0, 0.95, 0.95, 1.1, 1.45, 1.35][i] * Math.sqrt(n4),
        i * 1.3,
        0.35 + 0.65 * g,
        g < 0.02 ? 0 : clamp(g * 2.5) * gone
      );
      s.mesh.material.uniforms.seed.value = 1.3 + i * 2.7;
      s.mesh.position.y = 0.004 + 0.0006 * i;
    });
    const head = tw(f, 129.6, 142);
    if (head > 0.02)
      brush.scene.topCurve?.('pool', (u) => pool(poolX(5.4 * head * u), 0, 5.4 * head * u), gone);
    if (f > 129.6 && gone > 0.01)
      for (let j = 0; j < 14; j++) {
        const s = j * 29 + 14600,
          L = 5.4 * head,
          w0 = (j - 6.5) * 0.085,
          z1 = Math.min(L, 0.6 + 5 * rnd(s)),
          l = 0.8 + 1.3 * rnd(s + 1);
        brush.ribbons.add(
          (u) => {
            const z = Math.max(0, z1 - l + l * u);
            return pool(
              poolX(z) + w0 * (1 + 0.3 * z) + 0.09 * Math.sin(z * 5 + j * 2 + f * 0.05),
              0.016,
              z
            );
          },
          (u) => (j % 3 ? 0.01 : 0.02) * hump(u),
          j % 3 ? RED : HOT,
          (u) => 0.85 * hump(u) * gone * (0.5 + 0.5 * Math.sin(f * 0.22 + j * 1.9) ** 2)
        );
        if (j < 7)
          brush.arms.add(
            (u) => {
              const z = L * u;
              return pool(
                poolX(z) + (j - 3) * 0.13 * (1 + 0.3 * z),
                0.17 + 0.05 * Math.sin(z * 3 + j + f * 0.1),
                z
              );
            },
            () => 0.17,
            (u) => 0.6 * gone * hump(u),
            0,
            1,
            L,
            j * 3 + 340
          );
      }
    if (f > 130 && gone > 0.01)
      for (let j = 0; j < 40; j++) {
        const s = j * 19 + 14900,
          z = 5.6 * rnd(s) * head,
          a = j * 2.4;
        brush.fog.add(
          pool(
            poolX(z) + Math.sin(a) * (0.35 + 0.12 * z),
            0.1 + 0.16 * rnd(s + 1),
            z + Math.cos(a) * 0.3
          ),
          0.34 + 0.3 * rnd(s + 2),
          0.17 * gone,
          rnd(s + 3),
          f * 0.03
        );
      }
    // 여러 방향에서 연달아 할퀸다: 한 번에 네 줄씩, 적의 몸을 감아 돌며 긁고 지나간다. 마지막은 양쪽에서 크게 겹친다
    CLAWS.forEach(([i, face, tilt, y0, L, n, w0, gap, late, sp], m) => {
      const h = CUT[i],
        t = (f - h - late) * sp,
        end = i === CUT.length - 1;
      if (t < (end ? -7.8 : -1.6) || t > 24) return;
      const N = V(Math.sin(face * R), 0, Math.cos(face * R)),
        W = V(N.z, 0, -N.x),
        A = W.clone()
          .multiplyScalar(Math.cos(tilt * R))
          .addScaledVector(UP, Math.sin(tilt * R)),
        B = N.clone().cross(A),
        O = brush.aim(0, y0, 5);
      const g = 1 - (1 - clamp((t + 1.4) / 2.6)) ** 2.2,
        tail = end ? clamp((t - 2.6) / 7) ** 0.9 : clamp((t - 0.3) / 3.4) ** 0.9,
        al = end ? 1 - tw(t, 5.5, 11) : 1 - tw(t, 1.8, 4.2),
        closeup = end ? 1 : ease((O.distanceTo(brush.eyeP) - L * 0.5 - 2.6) / 2),
        cutIn = end ? 1 - tw(t, 1.5, 5) : 1 - tw(t, 0.8, 2.6);
      // 큰 한 번 앞에서 힘을 모은다: 바닥의 피가 줄기로 끌려 올라가 치켜든 발톱 여덟 개로 뭉치고, 뒤로 당겨지며 떨린다
      if (end && t < 1.2) {
        const q = tw(t, -7.6, -2.6),
          pull = clamp((t + 7.4) / 6.2) ** 0.62,
          go = 1 - tw(t, -1.2, 0.9);
        if (q > 0.02 && go > 0.02)
          for (let j = 0; j < n; j++) {
            const c = j - (n - 1) / 2,
              len = L * [0.84, 1, 0.97, 0.78][j % 4],
              sh = 0.018 * q * Math.sin(f * 4.7 + j * 2 + m),
              line = (u) => {
                const e = 2 * u - 1,
                  z = O.clone()
                    .addScaledVector(A, (u - 0.5) * len - 0.12 * Math.abs(c))
                    .addScaledVector(
                      B,
                      c * gap * (1 + 0.1 * pull) + 0.16 * L * 0.5 * (1 - e * e) + sh
                    )
                    .addScaledVector(N, 0.52 - 0.62 * e * e);
                return z;
              },
              u0 = 0.4 - 0.37 * pull + 0.012 * c * (1 - pull),
              at = (v) => line(u0 - 0.12 + (0.1 + 0.17 * q) * v),
              root = at(0),
              a = face * R + c * 0.42,
              gd = V(
                Math.sin(a) * (1.0 + 0.2 * Math.abs(c)),
                0.03,
                5 + Math.cos(a) * (1.0 + 0.2 * Math.abs(c))
              ),
              mid = lerp(gd, root, 0.5)
                .addScaledVector(N, 0.75)
                .add(V(0.1 * Math.sin(f * 0.7 + j), 0.1, 0)),
              up = clamp(q * 1.5);
            brush.strands.add(
              (v) => bez(gd, mid, root, v * up),
              (v) => (0.05 - 0.022 * v) * q * go * (0.75 + 0.35 * Math.sin(v * 14 - f * 0.9 + j)),
              j + m
            );
            if (q > 0.3)
              brush.strands.add(
                at,
                (v) => w0 * 0.42 * (0.3 + 0.7 * pull) * go * Math.min(1, v * 5) * (1 - v) ** 0.75,
                j + m + 3
              );
            if (q > 0.3)
              brush.ribbons.add(
                at,
                (v) => w0 * 0.7 * pull * go * Math.min(1, v * 5) * (1 - v) ** 0.75,
                [1.15, 0.035, 0.045],
                () => 0.75 * q * go
              );
            for (let k0 = 0; k0 < 7; k0++) {
              const s1 = k0 * 17 + j * 50 + m * 400 + 19500,
                x = (f * 0.11 + rnd(s1)) % 1,
                z = bez(gd, mid, root, x).add(
                  V(
                    (rnd(s1 + 1) - 0.5) * 0.7 * (1 - x),
                    (rnd(s1 + 2) - 0.5) * 0.4 * (1 - x),
                    (rnd(s1 + 3) - 0.5) * 0.7 * (1 - x)
                  )
                );
              if (z.y > 0.03) brush.spray(z, (0.012 + 0.022 * rnd(s1 + 4)) * hump(x) * q * go);
            }
          }
      }
      if (t < -1.6) return;
      for (let j = 0; j < n; j++) {
        const c = j - (n - 1) / 2,
          len = L * [0.84, 1, 0.97, 0.78][j % 4],
          off = 0.12 * Math.abs(c),
          lo = tail,
          hi = clamp(g * 1.1 - 0.05 * Math.abs(c));
        if (hi - lo < 0.03) continue;
        const at = (v) => {
          const u = lo + (hi - lo) * v,
            x = (u - 0.5) * len - off,
            e = 2 * u - 1,
            q = O.clone()
              .addScaledVector(A, x)
              .addScaledVector(
                B,
                c * gap * (1 + 0.22 * (1 - e * e)) + 0.16 * L * 0.5 * (1 - e * e)
              )
              .addScaledVector(N, 0.52 - 0.62 * e * e);
          q.y = Math.max(0.03, q.y);
          return q;
        },
          sk = 1 + 1.3 * cutIn,
          w = w0 * [0.8, 1.1, 1, 0.7][j % 4] * Math.min(1, (hi - lo) * 1.15) ** 0.9 * closeup;
        if (al < 0.02) break;
        if (w > 0.001) brush.scene.topCurve?.('cut', at, al);
        const bl = (v) => hump(v ** sk * 0.98 + 0.01) ** 1.15;
        brush.ribbons.add(
          at,
          (v) => w * bl(v) * (0.45 + 0.55 * al),
          [1.15, 0.035, 0.045],
          () => al
        );
        if (cutIn > 0.02)
          brush.ribbons.add(
            at,
            (v) => w * 0.3 * bl(v),
            WHITE,
            () => 0.9 * cutIn
          );
        brush.strands.add(at, (v) => w * 0.34 * bl(v) * al, j + m);
        // 긁힌 자리에서 튀는 핏방울은 할퀸 방향으로 날아간다
        if (t > -0.4 && al > 0.03)
          for (let k0 = 0; k0 < (end ? 10 : 7); k0++) {
            const s = k0 * 13 + j * 70 + m * 400 + 16000,
              v0 = 0.25 + 0.75 * rnd(s),
              x = (v0 - 0.5) * len,
              fly = 1 - Math.exp(-0.28 * (t + 0.4)),
              q = O.clone()
                .addScaledVector(A, x + fly * (0.5 + 1.5 * rnd(s + 1)))
                .addScaledVector(B, c * gap + (rnd(s + 2) - 0.5) * 0.5 * fly)
                .addScaledVector(N, 0.45 + 0.7 * fly * rnd(s + 3));
            q.y -= 0.003 * t * t;
            if (q.y < 0.02) continue;
            const r = (0.01 + 0.026 * rnd(s + 4) ** 2) * al;
            if (k0 % 3) brush.spray(q, r);
            else brush.drop(brush.group, 'thrown', q, along(A), r * 6, r * 2, r * 1.4);
          }
      }
      const heal = 1 - tw(f, 167, 176),
        grow = clamp((t + 0.3) / 0.9);
      if (grow > 0 && heal > 0.02 && t >= -0.3)
        for (let j = 0; j < n; j++) {
          const c = j - (n - 1) / 2,
            ll = (end ? 1.25 : 0.8) * [0.8, 1, 0.95, 0.7][j % 4],
            K = 0.43;
          brush.strands.add(
            (v) => {
              const x = (v * grow - 0.5) * ll,
                b0 = c * (end ? 0.15 : 0.115),
                side = x * Math.cos(tilt * R) - b0 * Math.sin(tilt * R),
                up = x * Math.sin(tilt * R) + b0 * Math.cos(tilt * R),
                an = side / K;
              return brush.aim(0, Math.max(0.05, y0 - 0.12 + up), 5)
                .addScaledVector(N, Math.cos(an) * K)
                .addScaledVector(W, Math.sin(an) * K);
            },
            (v) => (end ? 0.024 : 0.017) * hump(v * 0.98 + 0.01) ** 0.8 * heal,
            j + m
          );
        }
      if (t >= 0) {
        const dir = A.clone()
          .multiplyScalar(0.75)
          .add(V(0, 0.1, 0.75));
        brush.pierce(
          f,
          h + late,
          brush.aim(0, y0, 5.12),
          dir,
          end ? 2.5 : i === 4 ? 1.25 : 0.75,
          17800 + m * 500,
          end ? 26 : i === 4 ? 12 : 7
        );
        if (!end)
          brush.k.star(
            brush.eye(cam, brush.aim(W.x * 0.12 * (m % 2 ? 1 : -1), y0 + 0.05, 5), 0.6),
            t,
            i === 4 ? 0.4 : 0.22,
            cam,
            tilt * R,
            i === 4 ? 4.5 : 3,
            1.5
          );
        for (let j = 0; j < (end ? 26 : 7); j++) {
          const s = j * 19 + 18600 + m * 300,
            x = (t - 2 * rnd(s)) / (end ? 13 + 8 * rnd(s + 1) : 9 + 5 * rnd(s + 1));
          if (x <= 0 || x >= 1) continue;
          const q = O.clone()
            .addScaledVector(A, (rnd(s + 2) - 0.3) * L * 0.8)
            .addScaledVector(N, 0.3 + 0.5 * x)
            .add(V((rnd(s + 3) - 0.5) * 0.6 * x, 0.12 * x, (rnd(s + 4) - 0.5) * 0.6 * x));
          if (q.y > 0.1)
            brush.fog.add(q, 0.26 + 0.5 * x, 0.24 * ease(x * 6) * (1 - ease(x)), rnd(s + 5), x * 1.5);
        }
      }
    });
    // 처음과 마지막에 바닥의 피가 솟는다
    [0, CUT.length - 1].forEach((ci, i) => {
      const t = f - CUT[ci];
      if (t < -5 || t > 24) return;
      const sd = i ? -1 : 1;
      for (let j = 0; j < 12; j++) {
        const s = j * 23 + 15000 + i * 900,
          a = j * 2.39996,
          r = 1.3 * Math.sqrt(rnd(s)),
          p0 = brush.aim(Math.sin(a) * r, 0.02, 5 + Math.cos(a) * r),
          H = (i ? 1.2 : 0.7) + (i ? 2.3 : 1.3) * rnd(s + 1),
          x = (t + (i ? 1.5 : 4.5) - 2 * rnd(s + 2)) / 9;
        if (x <= 0 || x >= 1) continue;
        const hi = H * (1 - (1 - x) ** 2.2),
          lo = H * clamp((x - 0.35) / 0.65) ** 1.3;
        if (hi - lo < 0.04) continue;
        brush.strands.add(
          (u) =>
            p0
              .clone()
              .add(
                V(
                  0.1 * Math.sin(u * 6 + s) + sd * 0.25 * u * u,
                  lo + (hi - lo) * u,
                  0.1 * Math.cos(u * 5 + s)
                )
              ),
          (u) =>
            (0.018 + 0.03 * rnd(s + 3)) *
            (1 - u * 0.7) *
            (1 - x) ** 0.6 *
            (0.7 + 0.5 * Math.sin(u * 17 + s)),
          j
        );
      }
      if (i && t >= 0) {
        brush.k.star(brush.eye(cam, brush.aim(0, 1.2, 4.9), 0.6), t, 0.95, cam, 0.45, 14, 4);
        brush.ring(
          brush.aim(0, 0.05, 5),
          UP,
          3.4 * (1 - Math.exp(-0.45 * (t + 0.3))),
          0.06 * (1 - ease(t / 9)),
          0.7 * (1 - ease(t / 9)),
          RED
        );
        if (t < 8) brush.sparks.add(brush.aim(0, 1.3, 5), [2.8, 0.5, 0.4], 2.8, 0.36 * Math.exp(-t / 2.2));
      }
    });
  }
  return { menace };
}
