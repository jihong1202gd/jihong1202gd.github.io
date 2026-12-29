// 원거리 5타의 폭발(65차). 근거리 5타와 같은 이펙트로 보이게 한다: 폭발하는 순간 붉은 물기둥이 터지고, 뒤이어 비틀린 용오름 다섯 개가 시간차로 솟는다.
// 물기둥과 용오름은 근거리 코드(spout.js, 공개본 StudioMelee)를 그대로 쓰고, 자리·크기만 반경 4m 폭발에 맞춘다. 왕관처럼 넘치는 피는 공개본 그대로다
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { StudioMelee } from '/docs/ako/tripo-melee.f4462d9c6ebb51be.js';
import { ParticleForms } from '/docs/ako/particle-forms.a3d2baa0c078a70f.js';
import { bit, smoke, clearRanged as clear } from '/docs/ako/fx/blood-fx.ef5fcae2431e7075.js';
import { pattern } from '/docs/ako/fx/spout.e98f368a644a0fb9.js';
const { makeSpouts, wells, SPOUTS } = pattern([
  [74.0, 18, -1.75, -0.95, 1.75, 2.7, -1],
  [76.6, 18, 1.7, -0.7, 1.75, 3.05, 1],
  [78.6, 18, -0.1, 1.05, 1.9, 3.45, -1],
  [81.8, 19, -1.75, 1.75, 2.05, 3.8, 1],
  [84.2, 20, 1.55, 1.6, 2.4, 4.4, -1],
]);
import { Strands } from '/docs/ako/fx/strands.070f92baab623f28.js';
import { Stain } from '/docs/ako/fx/stain.64153ae996261fb7.js';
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
const BURST = 70;
// 근거리에서는 막타(51) 뒤 4.0·6.6·8.6·11.8·14.2프레임에 솟는다. 같은 박자를 폭발(70) 뒤에 쓴다. 이 화면에서는 표를 통째로 바꿔 끼운다

// 폭발과 함께 솟는 물기둥: [솟는 프레임, 옆, 앞, 폭, 높이]
const JETS = [
  [69.6, 0.1, -0.1, 3.3, 3.9],
  [70.2, -1.05, -0.45, 2.4, 2.9],
  [70.6, 1.05, -0.35, 2.4, 3.2],
  [71.2, 0.35, -1.35, 1.9, 2.2],
];
export async function makeFinale(parent, bank) {
  const group = new T.Group();
  group.name = 'Finale';
  parent.add(group);
  const forms = new ParticleForms(group),
    strands = new Strands(group),
    spouts = await makeSpouts(group, bank),
    jets = new StudioMelee(group, bank),
    pool = new Stain(group, 0),
    burst = new Stain(group, 1),
    pits = SPOUTS.map(() => new Stain(group, 0));
  return {
    group,
    forms,
    dispose() {
      spouts.dispose();
      jets.dispose();
    },
    // n: 5타가 시작된 뒤의 프레임(5타가 아니면 null), c: 적의 발밑
    paint(n, c) {
      clear(group);
      spouts.begin();
      jets.begin();
      forms.begin();
      strands.begin();
      for (const s of [pool, burst, ...pits]) s.mesh.visible = false;
      if (n !== null && n > 65 && n < 165) {
        JETS.forEach(([born, x, z, w, h], i) => {
          const t = (n - born) / 11;
          if (t > 0 && t < 1)
            jets.geyser(V(c.x + x, 0.025, c.z + z), w, h, t, 1 - ease((t - 0.66) / 0.34), i, forms);
        });
        spouts.paint(n, c, forms, strands);
        wells(c, n).forEach((q, i) =>
          pits[i].show(q.p, q.R, i * 1.3, q.grow, 1 - ease((n - 128 - i * 2) / 26))
        );
        pool.show(c, 1.9, 0.6, ease((n - 65.6) / 5), 1 - ease((n - 130) / 26));
        burst.show(c, 3.7, 0, ease((n - 69.6) / 5), 1 - ease((n - 134) / 26));
        // 사방으로 튀었다가 떨어져 바닥에 점으로 남는 피
        const age = n - BURST;
        if (age > 0)
          for (let i = 0; i < 190; i++) {
            const s = 2600 + i * 11,
              a = rnd(s) * 6.283,
              v = 0.045 + 0.115 * rnd(s + 1),
              up = 0.075 + 0.15 * rnd(s + 2) ** 1.4,
              g = 0.0062,
              y0 = 0.3 + 1.2 * rnd(s + 3),
              land = (up + Math.sqrt(up * up + 4 * g * y0)) / (2 * g),
              t = Math.min(age, land),
              far = 0.5 + (v * (1 - Math.exp(-t * 0.045))) / 0.045,
              p = V(c.x + Math.sin(a) * far, y0 + up * t - g * t * t, c.z + Math.cos(a) * far),
              r = 0.014 + 0.03 * rnd(s + 4) ** 2,
              on = Math.min(1, age / 1.5);
            if (age < land) {
              if (i % 3 === 0) {
                const d = V(Math.sin(a) * v, up - 2 * g * t, Math.cos(a) * v);
                bit(
                  group,
                  'thrown',
                  p,
                  new T.Quaternion().setFromUnitVectors(X, d.normalize()),
                  (0.09 + 0.13 * rnd(s + 5)) * on,
                  r * 0.8 * on,
                  r * 0.7 * on
                );
              } else forms.spray.emit(p, 0, 0, 0, r * 1.5 * on, 0.95, 0.85);
            } else {
              const q = r * 1.5 * (1 - ease((n - 128 - 10 * rnd(s + 6)) / 22));
              if (i % 2 === 0 && q > 0.001)
                bit(
                  group,
                  'drop',
                  V(p.x, 0.007, p.z),
                  new T.Quaternion().setFromUnitVectors(X, V(Math.sin(a), 0, Math.cos(a))),
                  q * 1.7,
                  0.004,
                  q
                );
            }
          }
        if (n < 104) {
          const k = 0.55 * ease((n - 69.8) / 4) * (1 - ease((n - 82) / 20));
          if (k > 0.01)
            for (let i = 0; i < 8; i++)
              smoke(
                group,
                V(
                  c.x + (rnd(1710 + i) - 0.5) * 3.2,
                  Math.max(0.35, 0.55 + (rnd(1713 + i * 3) - 0.5) * 0.8),
                  c.z + (rnd(1717 + i * 5) - 0.5) * 3.2
                ),
                2.4 * (0.6 + 0.5 * rnd(1720 + i * 7)),
                1.2 * (0.6 + 0.5 * rnd(1723 + i * 9)),
                '#8e1a28',
                k,
                1710 + i * 1.7,
                n * 0.04
              );
        }
      }
      strands.end();
    },
  };
}
