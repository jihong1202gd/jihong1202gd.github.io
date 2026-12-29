// 강공격 이펙트(67차): 양옆에서 끌려온 혈액이 손하트 사이에서 핏빛 하트로 뭉침 → 30 눌러 터뜨려 반경 3m 폭발 → 흩어진 피가 바뀐 태세의 혈액구 넷으로 맺힘
import { T, V, X, UP, R, clamp, ease, rnd, along, kit, bit } from '/docs/ako/skilltakes/sk-fx.ac99423d65723f81.js';
import { Stain } from '/docs/ako/fx/stain.64153ae996261fb7.js';
import { BURST, foe } from '/docs/ako/skilltakes/sk4.9734872bf727ace7.js';
const REACH = 3.0;
export const ORB = [
  [-0.62, 1.62, -0.1],
  [-0.66, 1.1, 0.05],
  [0.66, 1.52, -0.1],
  [0.6, 1.0, 0.05],
]; // 원거리 대기에서 혈액구가 떠 있는 자리
// o: 이어 붙인 화면이 쓸 때 끼어드는 곳. orbs:false면 혈액구를, hit:false면 적 몸의 섬광을 그리지 않고, more(k,f,cam)은 다른 이펙트를 함께 그린다
export async function makeFx(scene, path, S, a, o = {}) {
  const k = kit(scene, { strands: 190, ribbons: 40, arms: 12, sparks: 300, fog: 420, rings: 44 }),
    { group, forms, strands, ribbons, arms, sparks, fog, spray } = k;
  await k.load('BloodOrbIdle', 4);
  const wide = k.pool.BloodOrbIdle[0].bounds.getSize(V()).x,
    stain = new Stain(group, 1);
  const seat = (f) => path.at(Math.min(f, 29.4), 'palm').add(V(0, -0.005, 0.035)),
    O = seat(29.4);
  function light(f) {
    const t = f - BURST,
      b = t < 0 ? 0 : Math.exp(-t / 2.4),
      c = ease((f - 12) / 16) * (t < 0 ? 1 : 0);
    return {
      glow: [0.34 * c + 0.42 * b, 0.02 * c + 0.025 * b, 0.022 * c + 0.03 * b],
      at: seat(f).add(V(0, 0, 0.12)),
      dim: 0.26 * ease((f - 14) / 10) * (1 - ease((f - 33) / 8)),
      bloom: 0.2 + 0.06 * c + 0.1 * b,
      flash: [0.006 * b, 0, 0],
      split: 0.003 * b,
      zoom: 0.016 * b,
      center: O,
      shake: t < 0 ? [0, 0] : [0.036 * b * Math.sin(f * 2.7), 0.04 * b * Math.sin(f * 3.4 + 1)],
    };
  }
  function paint(f, cam, h) {
    k.begin(f, h);
    const H = seat(f),
      t = f - BURST;
    // 1. 양옆에서 끌려오는 굵은 핏물(콘티 2컷): 굽이치며 들어와 하트로 빨려 든다
    if (f > 9 && f < 29.6) {
      const lanes = [
        [-1, 0.62, 0.1],
        [-1, 0.2, -0.05],
        [1, 0.66, 0.0],
        [1, 0.16, 0.14],
        [-1, -0.12, 0.35],
        [1, 0.42, -0.3],
      ];
      lanes.forEach(([sd, up, fw], j) => {
        const s = j * 41 + 5,
          b = 9.5 + j * 0.9,
          hi = clamp((f - b) / 8),
          lo = ease((f - 21 - j * 0.5) / 7.5);
        if (hi - lo < 0.03) return;
        const way = (v) => {
            const d = 1 - v;
            return H.clone().add(
              V(
                sd * (1.75 * d ** 1.15),
                up * d ** 1.5 * 1.25 +
                  0.13 * Math.sin(d * 7.5 + j * 1.7 - f * 0.22) * Math.min(1, d * 3),
                fw * d + 0.1 * Math.sin(d * 6 + j) * Math.min(1, d * 3)
              )
            );
          },
          w0 = [0.044, 0.036, 0.044, 0.036, 0.02, 0.02][j];
        const fat = ease((hi - lo) / 0.5);
        strands.add(
          (u) => way(lo + (hi - lo) * u),
          (u) => {
            const v = lo + (hi - lo) * u;
            return (
              fat *
              w0 *
              (0.22 + 0.78 * (1 - v) ** 0.8) *
              (0.5 +
                1.15 * Math.max(0, Math.sin(v * 14 - f * 0.5 + j * 2)) ** 6 +
                0.45 * Math.max(0, Math.sin(v * 31 - f * 0.7 + j)) ** 4) *
              clamp(u / 0.05) ** 0.6 *
              clamp((1 - u) / 0.05) ** 0.5
            );
          },
          j
        );
        for (let q = 0; q < 2; q++)
          strands.add(
            (u) => {
              const v = lo + (hi - lo) * u,
                a = v * 15 + q * 3 - f * 0.3;
              return way(v).add(
                V(0, Math.cos(a), Math.sin(a)).multiplyScalar(
                  w0 * (1.6 + 1.1 * (1 - v) + 0.8 * Math.sin(v * 9 + q * 2 + j))
                )
              );
            },
            (u) =>
              w0 *
              0.24 *
              Math.sin(Math.PI * clamp(u * 0.96 + 0.02)) *
              (0.6 + 0.6 * Math.sin(u * 19 + j)),
            j + q
          );
        for (let i = 0; i < 14; i++) {
          const q = s * 7 + i * 13,
            v = clamp(rnd(q) * 0.9 + 0.03 * (f - b) * (0.4 + rnd(q + 1)));
          if (v < lo || v > hi || v > 0.96) continue;
          const p = way(v).add(
              V(
                (rnd(q + 2) - 0.5) * 0.3,
                (rnd(q + 3) - 0.5) * 0.42,
                (rnd(q + 4) - 0.5) * 0.3
              ).multiplyScalar(1 - v * 0.8)
            ),
            r = (0.008 + 0.04 * rnd(q + 5) ** 2.2) * (1 - 0.5 * v) * ease((f - b) / 4);
          if (i % 2) bit(group, 'drop', p, along(V(-sd, 0.2, 0)), r * 2.4, r * 2, r * 2);
          else spray(p, r * 0.7);
        }
      });
    }
    // 2. 손 사이의 핏빛 하트: 자라며 뛰다가 터지기 직전에 눌려 작아진다
    if (f > 11.5 && t < 0.6) {
      const g = ease((f - 11.5) / 8.5),
        beat = 0.07 * Math.max(0, Math.sin((f - 12) * 0.62)) ** 3,
        press = ease((f - 24.5) / 4.5),
        z = 0.185 * g * (1 + beat) * (1 - 0.34 * press),
        q = new T.Quaternion().setFromEuler(new T.Euler(-0.1, 0.1 * Math.sin(f * 0.2), 0));
      forms.put('heart', H, q, z, z * 1.02, z * 0.62, 0xb00a1e, 1, f * 0.12);
      const a = ease((f - 14) / 10);
      sparks.add(
        H.clone().add(V(0, 0, 0.05)),
        [2.5, 0.18, 0.17],
        0.34 + 0.16 * press,
        0.22 * a + 0.4 * press
      );
      for (let i = 0; i < 6; i++) {
        const s = i * 9 + 200,
          L = 9 + 4 * rnd(s),
          x = ((f + rnd(s + 1) * L) % L) / L,
          p = H.clone().add(V((rnd(s + 2) - 0.5) * 0.07, -0.075 - 0.0016 * (x * L) ** 2, 0.02));
        if (p.y > 0.02)
          bit(
            group,
            'drop',
            p,
            along(V(0, -1, 0)),
            0.018 * g * (1 - x),
            0.009 * g * (1 - x),
            0.009 * g * (1 - x)
          );
      }
    }
    // 3. 폭발: 사방으로 터진 피가 반경 3m까지 뻗고, 바닥을 따라 고리가 퍼진다
    if (t >= 0 && t < 30) {
      const go = 1 - Math.exp(-0.42 * (t + 0.35));
      if (t < 13)
        for (let j = 0; j < 58; j++) {
          const s = j * 37 + 900,
            an = j * 2.39996,
            el = (-14 + 74 * rnd(s) ** 1.3) * R,
            far = REACH * (0.55 + 0.45 * rnd(s + 1)) * (1 - 0.25 * Math.sin(Math.max(0, el))),
            d = V(Math.sin(an) * Math.cos(el), Math.sin(el), Math.cos(an) * Math.cos(el)),
            L = 9 + 4 * rnd(s + 2);
          if (t >= L || (d.z > 0.55 && el > 0.02)) continue;
          const hi = far * go,
            lo = far * Math.pow(clamp((t - 0.4) / L), 0.75) * 0.96;
          if (hi - lo < 0.05) continue;
          const w = (0.01 + 0.03 * rnd(s + 3) ** 1.8) * (1 - ease((t - 2) / (L - 2)));
          strands.add(
            (u) => {
              const x = lo + (hi - lo) * u;
              return O.clone()
                .addScaledVector(d, x)
                .add(V(0, -0.05 * x * x * (0.4 + 0.12 * t), 0))
                .add(
                  V(
                    Math.sin(x * 5 + s),
                    Math.cos(x * 4 + s * 2),
                    Math.sin(x * 4.4 + s * 3)
                  ).multiplyScalar(0.022 * x)
                );
            },
            (u) =>
              w *
              Math.pow(clamp(u / 0.5), 0.8) *
              (0.6 + 0.9 * Math.exp(-(((u - 0.88) / 0.09) ** 2))) *
              clamp((1 - u) / 0.05) ** 0.5,
            j
          );
        }
      for (let i = 0; i < 340; i++) {
        const s = i * 13 + 4000,
          an = i * 2.39996,
          el = (-10 + 75 * rnd(s)) * R,
          far = REACH * (0.35 + 0.75 * rnd(s + 1)),
          L = 9 + 9 * rnd(s + 2);
        if (t >= L) continue;
        const p = O.clone().add(
          V(Math.sin(an) * Math.cos(el), Math.sin(el), Math.cos(an) * Math.cos(el)).multiplyScalar(
            far * go
          )
        );
        p.y -= 0.004 * t * t * (0.6 + 0.6 * rnd(s + 3));
        if (p.y < 0.015) continue;
        const w = (0.005 + 0.014 * rnd(s + 4) ** 2.2) * (1 - ease((t - L * 0.4) / (L * 0.6)));
        if (i % 5 === 0)
          bit(group, 'drop', p, along(V(Math.sin(an), 0.3, Math.cos(an))), w * 3.2, w * 2, w * 2);
        else spray(p, w);
      }
      const ring = REACH * (1 - Math.exp(-0.36 * (t + 0.4))),
        rk = 1 - ease((t - 2) / 8);
      if (rk > 0.01) {
        for (let j = 0; j < 8; j++)
          arms.add(
            (u) => {
              const an = j * 0.785 + u * 1.15;
              return V(
                Math.sin(an) * ring * (1 - 0.05 * u),
                0.16 + 0.1 * Math.sin(an * 3),
                Math.cos(an) * ring
              );
            },
            () => 0.2,
            (u) => 0.85 * rk * Math.sin(Math.PI * u) ** 0.6,
            0,
            1,
            ring * 1.1,
            j * 2 + 1
          );
        for (let h = 0; h < 6; h++)
          strands.add(
            (u) => {
              const an = ((h + u * 1.02) / 6) * 6.283,
                r = ring * (1 + 0.03 * Math.sin(an * 7 + h));
              return V(
                Math.sin(an) * r,
                0.05 + 0.07 * Math.max(0, Math.sin(an * 11 + f * 0.2)),
                Math.cos(an) * r
              );
            },
            (u) => 0.026 * rk ** 1.3 * (0.45 + 0.75 * Math.abs(Math.sin((h + u) * 8.7))),
            h
          );
      }
      const e = cam.getWorldPosition(V()).sub(O).normalize();
      k.star(O.clone().addScaledVector(e, 0.35), t, 0.44, cam, 0.08, 8, 1);
      sparks.add(O, [2.8, 0.6, 0.45], 0.8, 0.35 * Math.exp(-t / 1.6));
      const fp = V(foe[0], 1.15, foe[1]);
      if (o.hit !== false)
        k.star(
          fp.addScaledVector(cam.getWorldPosition(V()).sub(fp).normalize(), 0.5),
          t - 1.5,
          0.36,
          cam,
          -0.2,
          10,
          3
        );
      for (let j = 0; j < 330; j++) {
        const s = j * 19 + 9000,
          x = (t - 0.6 - 2.5 * rnd(s)) / (15 + 11 * rnd(s + 1));
        if (x <= 0 || x >= 1) continue;
        const o = 1 - (1 - x) ** 2.4,
          an = j * 2.39996,
          low = j % 3,
          el = low ? 0 : 0.9 * rnd(s + 2),
          r = (0.5 + 2.3 * Math.sqrt(rnd(s + 3))) * o,
          face = Math.max(0, Math.cos(an)) * clamp((r - 0.2) / 0.5) * (low ? 0.2 : 0.9);
        fog.add(
          V(
            Math.sin(an) * r * Math.cos(el),
            (low ? 0.08 + 0.28 * rnd(s + 4) : O.y + Math.sin(el) * r * 0.7) + 0.1 * o,
            Math.cos(an) * r * Math.cos(el)
          ),
          (0.22 + 0.26 * rnd(s + 5)) * (0.7 + 1.3 * o),
          0.22 * ease(x * 6) * (1 - ease(x)) * (1 - face * 0.8),
          rnd(s + 6),
          x * 1.6
        );
      }
    }
    stain.show(
      V(0, 0, 0),
      2.7,
      0,
      clamp(1 - Math.exp(-0.5 * (t + 0.2))),
      t < 0 ? 0 : 0.75 * (1 - ease((t - 13) / 13))
    );
    // 4. 바뀐 태세: 흩어진 피가 모여 혈액구 넷이 몸 둘레에 맺힌다
    if (f > 40.5 && o.orbs !== false) {
      const hp = path.at(f, 'Hips');
      ORB.forEach((q, i) => {
        const b = 41.6 + i * 0.7,
          g = ease((f - b - 2) / 7),
          c = V(hp.x + q[0], q[1] + 0.022 * Math.sin(f * 0.1 + i * 1.7), hp.z + q[2]);
        k.model(
          'BloodOrbIdle',
          c,
          new T.Quaternion().setFromEuler(new T.Euler(f * 0.02, f * 0.03 + i, 0)),
          (0.15 * g) / wide,
          ((f + i * 8) % 32) / 32,
          f
        );
        for (let j = 0; j < 9; j++) {
          const s = i * 70 + j * 17 + 60,
            x = (f - b - j * 0.55) / 5.5;
          if (x <= 0 || x >= 1) continue;
          const an = j * 2.4 + i,
            o = V(Math.sin(an), 0.5 * Math.cos(j * 1.9), Math.cos(an)).multiplyScalar(
              0.62 + 0.4 * rnd(s)
            ),
            w = (v) =>
              c.clone().addScaledVector(o.clone().applyAxisAngle(UP, 1.6 * v), (1 - v) ** 1.2),
            hi = Math.pow(x, 1.3),
            lo = Math.pow(clamp(x - 0.38) / 0.62, 1.2);
          if (hi - lo > 0.04)
            strands.add(
              (u) => w(lo + (hi - lo) * u),
              (u) => 0.0065 * Math.sin(Math.PI * clamp(u * 0.94 + 0.03)) * (1 - 0.4 * x),
              j
            );
        }
      });
    }
    o.more?.(k, f, cam);
    k.end();
  }
  return {
    group,
    paint,
    clear: () => {
      k.clear();
      stain.show(V(), 1, 0, 0, 0);
    },
    light,
  };
}
