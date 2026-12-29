// 대기 전환의 이펙트(67차): 강공격은 sk4-fx.js를 두 번 쓰고, 태세마다 다른 피를 더한다
// 근거리 대기는 등 뒤 손끝에서 가는 피가 피어오르고(콘티 11쪽 1번), 원거리 대기는 혈액구 넷이 떠 있다
import { T, V, UP, clamp, ease, rnd, along, bit } from '/docs/ako/skilltakes/sk-fx.ac99423d65723f81.js';
import { makeFx as blast, ORB } from '/docs/ako/skilltakes/sk4-fx.df7cc76b386c5c29.js';
import { A, B, END, own } from '/docs/ako/skilltakes/sk5.e3c8d58c42c0f434.js';
const PI = Math.PI;
export async function makeFx(scene, path, S, a) {
  let from = A;
  const local = { at: (f, k) => path.at(f + from, k) };
  let wide = 1;
  const orbAt = (f, i) => {
    const h = path.at(f, 'Hips'),
      q = ORB[i];
    return V(h.x + q[0], q[1] + 0.022 * Math.sin(f * 0.1 + i * 1.7), h.z + q[2]);
  };
  function more(k, g) {
    const f = g + from;
    wide = k.pool.BloodOrbIdle[0].bounds.getSize(V()).x;
    const { strands, spray, group } = k;
    const orb = (c, i, z) => {
      if (z > 0.02)
        k.model(
          'BloodOrbIdle',
          c,
          new T.Quaternion().setFromEuler(new T.Euler(f * 0.02, f * 0.03 + i, 0)),
          (0.15 * z) / wide,
          ((f + i * 8) % 32) / 32,
          f
        );
    };
    const gather = (c, b, n, far, seed) => {
      for (let j = 0; j < n; j++) {
        const s = seed + j * 17,
          x = (f - b - j * 0.5) / 5.5;
        if (x <= 0 || x >= 1) continue;
        const an = j * 2.4 + seed,
          o = V(Math.sin(an), 0.5 * Math.cos(j * 1.9), Math.cos(an)).multiplyScalar(
            far * (0.62 + 0.4 * rnd(s))
          ),
          way = (v) =>
            c.clone().addScaledVector(o.clone().applyAxisAngle(UP, 1.6 * v), (1 - v) ** 1.2),
          hi = Math.pow(x, 1.3),
          lo = Math.pow(clamp(x - 0.38) / 0.62, 1.2);
        if (hi - lo > 0.04)
          strands.add(
            (u) => way(lo + (hi - lo) * u),
            (u) => 0.0065 * Math.sin(PI * clamp(u * 0.94 + 0.03)) * (1 - 0.4 * x),
            j
          );
      }
    };
    // 원거리: 흩어진 피가 혈액구 넷으로 맺혀 떠 있다가, 다음 강공격에서 풀려 손하트로 빨려 든다
    if (f > A + 40.5 && f < B + 24)
      ORB.forEach((q, i) => {
        const b = A + 41.6 + i * 0.7,
          c = orbAt(Math.min(f, B + 9), i),
          go = B + 7 + i * 1.1,
          gone = ease((f - go) / 6);
        orb(c, i, ease((f - b - 2) / 7) * (1 - gone));
        gather(c, b, 9, 1, i * 70 + 60);
        const x = (f - go) / 12;
        if (x > 0 && x < 1) {
          const to = path.at(f, 'palm').add(V(0, -0.005, 0.05)),
            mid = c
              .clone()
              .lerp(to, 0.45)
              .add(V(0, -0.16 - 0.05 * i, 0.3)),
            way = (v) =>
              c
                .clone()
                .multiplyScalar((1 - v) ** 2)
                .addScaledVector(mid, 2 * v * (1 - v))
                .addScaledVector(to, v * v)
                .add(
                  V(0, Math.sin(v * 9 + i * 2), Math.cos(v * 8 + i)).multiplyScalar(
                    0.035 * Math.sin(PI * v)
                  )
                );
          for (let j = 0; j < 4; j++) {
            const hi = ease((x - 0.04 * j) / 0.62),
              lo = ease((x - 0.3 - 0.04 * j) / 0.62);
            if (hi - lo > 0.04)
              strands.add(
                (u) =>
                  way(lo + (hi - lo) * u).add(
                    V((rnd(i * 9 + j) - 0.5) * 0.09, (rnd(i * 9 + j + 3) - 0.5) * 0.09, 0)
                  ),
                (u) =>
                  0.016 *
                  (1 - 0.15 * j) *
                  Math.sin(PI * clamp(u * 0.94 + 0.03)) *
                  (0.7 + 0.5 * Math.sin(u * 13 + j * 2 + i)),
                i * 5 + j
              );
          }
        }
      });
    // 근거리: 등 뒤 손끝에서 가는 피가 꼬이며 피어오른다. 60프레임마다 되풀이되어 처음과 끝이 이어진다
    const on = f < 150 ? 1 - ease((f - A) / 7) : ease((f - B - 46) / 9);
    if (f > B + 44) gather(path.at(Math.max(f, B + 48), 'palm'), B + 44.5, 18, 0.8, 400);
    if (on > 0.01) {
      const H = path
        .at(f < 150 ? Math.min(f, A + 1) : Math.max(f, B + 47.5), 'palm')
        .add(V(0.02, -0.02, -0.05));
      for (let j = 0; j < 7; j++) {
        const x = ((f + (j * 60) / 7) % 60) / 60,
          s = j * 31 + 7,
          an = (rnd(s) - 0.5) * 2.2 + PI,
          d = V(Math.sin(an) * 0.8 + 0.35, 0, Math.cos(an)),
          high = 0.34 + 0.3 * rnd(s + 1),
          out = 0.1 + 0.16 * rnd(s + 2),
          way = (v) =>
            H.clone()
              .add(V(0, high * v ** 1.15 - 0.05 * Math.sin(v * PI), 0))
              .addScaledVector(d, out * Math.sin(v * 2.1))
              .add(
                V(
                  Math.sin(v * 8 + j * 2 - x * 4),
                  0,
                  Math.cos(v * 7 + j * 3 - x * 4)
                ).multiplyScalar(0.045 * v)
              ),
          hi = ease(x / 0.62),
          lo = ease((x - 0.34) / 0.66);
        if (hi - lo > 0.03)
          strands.add(
            (u) => way(lo + (hi - lo) * u),
            (u) =>
              on *
              (0.0085 + 0.008 * rnd(s + 3)) *
              Math.sin(PI * clamp(u * 0.94 + 0.03)) ** 0.7 *
              (0.65 + 0.5 * Math.sin(u * 15 + j * 2 + x * 6)) *
              (1 - 0.55 * x),
            j
          );
      }
      for (let j = 0; j < 16; j++) {
        const x = ((f + j * 3.75) % 60) / 60,
          s = j * 23 + 300,
          an = rnd(s) * 6.28,
          r = 0.05 + 0.22 * rnd(s + 1),
          p = H.clone().add(
            V(
              Math.sin(an) * r * (0.4 + x) + 0.08 * x,
              -0.1 + 0.55 * x * (0.5 + rnd(s + 2)),
              Math.cos(an) * r * 0.6 - 0.1 * x
            )
          ),
          z = on * Math.sin(PI * x) * (0.008 + 0.017 * rnd(s + 3) ** 2);
        if (j % 2)
          bit(group, 'drop', p, along(V(0.2 * Math.sin(an), 1, 0)), z * 3, z * 1.7, z * 1.7);
        else spray(p, z * 0.8);
      }
    }
  }
  const fx = await blast(scene, local, S, a, { orbs: false, hit: false, more });
  const at = (f) => {
    from = own(f);
    return f - from;
  };
  return { ...fx, light: (f) => fx.light(at(f)), paint: (f, cam, h) => fx.paint(at(f), cam, h) };
}
