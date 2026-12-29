// 공명 스킬 이펙트(67차): 손을 감싸는 핏빛 하트 → 하트 안에 혈액 응축 → 빔 → 흩어짐. 구와 빔은 공개본 에셋. 단위는 미터, 빔은 +z로 나간다
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import * as A from '/docs/ako/integrated-assets.00f5622950ae0f4f.js';
import { ParticleForms } from '/docs/ako/particle-forms.a3d2baa0c078a70f.js';
import { bit, clear } from '/docs/ako/fx/blood-fx.ef5fcae2431e7075.js';
import { Strands } from '/docs/ako/fx/strands.070f92baab623f28.js';
import { Fog } from '/docs/ako/fx/ghosts.86568adc87c4cce3.js';
import { Ribbons, Arms, Sparks, soft } from '/docs/ako/skilltakes/lib-fx.d19672d0ae32497a.js';
import { recoil, FIRE } from '/docs/ako/skilltakes/sk1.39e7907960b2a9a1.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  X = V(1, 0, 0),
  UP = V(0, 1, 0),
  Z = V(0, 0, 1),
  R = Math.PI / 180,
  clamp = (t) => Math.max(0, Math.min(1, t)),
  ease = (t) => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  },
  rnd = (i) => {
    const q = Math.sin(i * 127.1 + 11.7) * 43758.5453;
    return q - Math.floor(q);
  };
// 하트 곡선: 가운데 골(0)에서 아래 끝(1)까지 한쪽 반. 너비 1
const half = (u, s) => {
  const t = u * Math.PI;
  return [
    s * 0.5 * Math.sin(t) ** 3,
    (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 32 + 0.07,
  ];
};
export async function makeFx(scene, path) {
  const group = new T.Group();
  group.name = 'Skill effects';
  scene.add(group);
  const forms = new ParticleForms(group),
    strands = soft(new Strands(group, 150)),
    ribbons = new Ribbons(group, 40, 26),
    arms = new Arms(group, 12, 64),
    sparks = new Sparks(group, 500),
    fog = new Fog(group, 260);
  const [orb, beam] = await Promise.all(
      ['BloodOrbPressure', 'BloodBeam'].map(async (n) => {
        const m = scene.userData.instance(n);
        group.add(m.container);
        m.container.visible = false;
        return m;
      })
    ),
    wide = orb.bounds.getSize(V()).x;
  const palm = (f) => path.at(f, 'palm'),
    power = (f) => (f < FIRE ? 0 : f < 33 ? 1 : 1 - ease((f - 33) / 7.5)),
    reach = (f) => 0.75 + 13.25 * clamp((f - FIRE) / 7);
  // 하트의 가운데와 너비: 손 둘레(1컷) → 손에서 적 쪽으로(2컷) → 구로 빨려 듦
  const home = (f) => {
    const c = palm(f),
      m = ease((f - 11) / 3.8),
      up = ease((f - 12.6) / 4.4),
      s = ease((f - 19) / 6),
      k = 1 - 0.45 * s;
    return c.add(V(-0.05 * m * k, -0.065 + 0.085 * up + 0.055 * up * k, 0.02 + 0.155 * m * k));
  };
  const span = (f) =>
    (0.26 + 0.045 * ease((f - 11.5) / 5) + 0.012 * Math.sin(f * 0.9)) *
    (1 - 0.86 * ease((f - 20) / 5.2));
  const spray = (p, r, a = 0.95) => forms.spray.emit(p, 0, 0, 0, r, a, 0.85);
  function light(f) {
    const p = power(f),
      t = f - FIRE,
      b = t < 0 ? 0 : Math.exp(-t / 2.2),
      charge = ease((f - 9) / 15) * (f < FIRE ? 1 : 0),
      k = 0.22 * charge + (t < 0 ? 0 : 0.34 * p + 0.75 * b);
    return {
      glow: [1.5 * k, 0.1 * k, 0.11 * k],
      at: palm(f).add(V(0, 0.02, 0.16)),
      dim: 0.34 * ease((f - 18) / 6) * (1 - ease((f - 33) / 8)),
      bloom: 0.2 + 0.08 * charge - 0.1 * p,
      flash: [0.005 * b, 0.0004 * b, 0.0004 * b],
      split: 0.006 * b + 0.0008 * p,
      zoom: 0.05 * b,
      center: palm(f),
      shake:
        t < 0
          ? [0, 0]
          : [
              (0.03 * b + 0.007 * p) * Math.sin(f * 2.7),
              (0.034 * b + 0.007 * p) * Math.sin(f * 3.5 + 1),
            ],
    };
  }
  function paint(f, cam, h) {
    forms.begin?.();
    strands.begin();
    ribbons.begin();
    arms.begin(f);
    sparks.begin();
    fog.n = 0;
    orb.container.visible = beam.container.visible = false;
    sparks.mesh.material.uniforms.h.value = h * 0.5;
    const C = palm(f),
      t = f - FIRE,
      p = power(f),
      H = home(f),
      W = span(f);
    // 하트: 아래 끝에서 자라 위에서 만난다. 1컷에서는 가는 빛 줄, 2컷에서는 어깨가 굵은 피
    if (f > 2.5 && f < 25.6) {
      const g = ease((f - 2.5) / 5.5),
        fat = ease((f - 10) / 6),
        yaw = (38 + 8 * ease((f - 11) / 5) + 10 * Math.sin(f * 0.12)) * R,
        ax = V(Math.cos(yaw), 0, -Math.sin(yaw)),
        ay = V(0, 1, 0),
        n = ax.clone().cross(ay),
        fade = ease((25.6 - f) / 2),
        drip = (k) => 0.01 * Math.sin(f * 0.55 + k * 5);
      for (const s of [1, -1]) {
        const pt = (u, o = 0, q = 0) => {
            const [x, y] = half(u, s);
            return H.clone()
              .addScaledVector(ax, (x * (1 + o) + 0.012 * Math.sin(u * 9 + f * 0.35 + s) * fat) * W)
              .addScaledVector(ay, (y * (1 + o) + drip(u) * 0.6 * fat) * W)
              .addScaledVector(n, q * W);
          },
          lo = 1 - g,
          lump = (u) =>
            0.62 +
            0.42 * Math.sin(u * 19 + s * 2 - f * 0.42) * Math.sin(u * 7.3 + s + f * 0.2) +
            0.34 * Math.pow(0.5 + 0.5 * Math.sin(u * 31 - f * 0.6 + s * 4), 3),
          th = (u) =>
            Math.pow(Math.sin(Math.PI * clamp(0.05 + 0.92 * Math.pow(u, 0.72))), 1.1) *
            (1.35 - 1.15 * u) *
            lump(u);
        strands.add(
          (v) => pt(lo + (1 - lo) * v),
          (v) => {
            const u = lo + (1 - lo) * v;
            return (
              (0.004 + 0.0225 * fat * th(u)) * (W / 0.3) * clamp((v + 0.02) / 0.06) ** 0.5 + 0.0012
            );
          },
          s + 3
        );
        for (let j = 0; j < 4; j++)
          strands.add(
            (v) => {
              const u = lo + (1 - lo) * v,
                a = u * (9 + 3 * j) + j * 2.1 - f * 0.35;
              return pt(
                u,
                (0.055 + 0.05 * fat) * Math.cos(a) + 0.03,
                (0.045 + 0.05 * fat) * Math.sin(a)
              );
            },
            (v) =>
              (0.0018 +
                0.0062 *
                  fat *
                  rnd(j + s + 5) *
                  (0.4 + 0.6 * Math.sin(v * 23 + j * 3 + f * 0.4) ** 2)) *
              Math.sin(Math.PI * clamp(v * 0.96 + 0.02)),
            j
          );
        // 어깨에서 바깥으로 튀어 오른 핏발
        if (fat > 0.2)
          for (let j = 0; j < 7; j++) {
            const u = 0.1 + 0.085 * j + 0.03 * rnd(j * 3 + s),
              c = (f * 0.075 + rnd(j * 7 + s)) % 1,
              L = (0.05 + 0.13 * rnd(j * 5 + s + 1)) * fat * Math.sin(Math.PI * c) * fade;
            if (L < 0.012) continue;
            const [hx, hy] = half(u, s);
            strands.add(
              (v) =>
                H.clone()
                  .addScaledVector(ax, (hx + (hx * 1.6 + s * 0.1 * v) * L * 3 * v) * W)
                  .addScaledVector(
                    ay,
                    (hy + (Math.max(hy, 0.1) * 1.5 + 0.25) * L * 3 * v - 0.35 * L * v * v) * W
                  )
                  .addScaledVector(n, (rnd(j + s * 9) - 0.5) * 0.3 * L * v),
              (v) =>
                0.0105 *
                  fat *
                  (W / 0.3) *
                  Math.pow(1 - v, 0.7) *
                  (0.7 + 0.9 * Math.exp(-(((v - 0.82) / 0.09) ** 2))) +
                0.0004,
              j + 9
            );
          }
        ribbons.add(
          (v) => pt(lo + (1 - lo) * v, 0.02),
          (v) => 0.012 + 0.01 * fat,
          [1.7, 0.12, 0.13],
          (v) => (0.85 - 0.45 * fat) * g * fade
        );
      }
      // 하트에서 튀고 떨어지는 방울
      for (let i = 0; i < 34; i++) {
        const s = i * 13 + 3,
          L = 9 + 7 * rnd(s),
          a = ((f + rnd(s + 1) * 40) % L) / L,
          u = rnd(s + 2),
          [x, y] = half(u, i % 2 ? 1 : -1),
          o = 0.1 + 0.42 * a * rnd(s + 4),
          k = g * Math.sin(Math.PI * clamp(a * 0.9 + 0.1)) * fade;
        if (k < 0.05) continue;
        const q = H.clone()
          .addScaledVector(ax, x * (1 + o * 2.2) * W)
          .addScaledVector(ay, y * (1 + o * 1.6) * W - 0.0011 * (a * L) ** 2)
          .addScaledVector(n, (rnd(s + 5) - 0.5) * 0.1);
        if (i % 5 === 0)
          bit(
            group,
            'drop',
            q,
            new T.Quaternion().setFromUnitVectors(X, V(x, -0.6, 0.1).normalize()),
            0.022 * k,
            0.012 * k,
            0.012 * k
          );
        else spray(q, (0.004 + 0.009 * rnd(s + 6) ** 2) * k * (0.6 + 0.5 * fat));
      }
    }
    // 모여드는 피: 처음엔 손으로, 응축할 때는 사방에서 구로 빨려 든다
    const suck = (f0, f1, n, far, wide2, seed) => {
      if (f < f0 || f > f1 + 1) return;
      for (let j = 0; j < n; j++) {
        const s = j * 29 + seed,
          b = f0 + ((f1 - f0 - 7.5) * j) / n,
          x = (f - b) / 8.5;
        if (x <= 0 || x >= 1.25) continue;
        const y = 0.9 * (2 * ((j * 0.618) % 1) - 1),
          a = j * 2.39996,
          q = Math.sqrt(1 - y * y),
          o = V(
            q * Math.cos(a) * 0.55 - 0.3,
            y * 0.85 + 0.12,
            Math.abs(q * Math.sin(a)) * 0.9 + 0.18
          ),
          r0 = far * (0.7 + 0.5 * rnd(s)),
          hi = clamp(Math.pow(clamp(x), 1.35)),
          lo = clamp(Math.pow(clamp((x - 0.55) / 0.7), 1.5));
        if (hi - lo < 0.03) continue;
        const pos = (v) =>
          o
            .clone()
            .applyAxisAngle(V(0.2, 0.4, 1).normalize(), 1.5 * v ** 1.5)
            .multiplyScalar(Math.pow(1 - v, 0.95) * r0)
            .add(H);
        strands.add(
          (u) => pos(lo + (hi - lo) * u),
          (u) =>
            wide2 * (0.4 + rnd(s + 2)) * Math.pow(Math.sin(Math.PI * clamp(0.04 + 0.92 * u)), 0.7),
          j
        );
        ribbons.add(
          (u) => pos(lo + (hi - lo) * u),
          (u) => 0.009 * Math.sin(Math.PI * clamp(u * 0.96 + 0.02)),
          [1.4, 0.09, 0.09],
          () => 0.35
        );
      }
    };
    suck(-1, 9.5, 14, 0.4, 0.0026, 3);
    suck(13.5, 25.5, 26, 0.8, 0.0062, 700);
    // 응축된 피: 떨다가 쏘기 직전에 작고 밝게 눌린다
    if (f > 9 && f < 27.8) {
      const grow = ease((f - 9) / 7) * 0.155 + ease((f - 18) / 5) * 0.055,
        press = ease((f - 23.2) / 2.6),
        s =
          t < 0
            ? grow *
              0.86 *
              (1 - 0.42 * press) *
              (1 + 0.045 * Math.sin(f * 2.9) * ease((f - 17) / 5))
            : 0.13 * (1 - ease(t / 1.8));
      if (s > 0.004) {
        const at = t < 0 ? H : C.clone().add(V(0, 0.03, 0.12));
        orb.container.visible = true;
        orb.container.position.copy(at);
        orb.container.rotation.set(f * 0.1, f * 0.16, f * 0.05);
        orb.container.scale.setScalar(s / wide);
        orb.setPhase((f * 0.03) % 1, f, {});
        const g = ease((f - 14) / 10) * (t < 0 ? 1 : clamp(1 - t / 1.8));
        sparks.add(at, [2.6, 0.22, 0.2], s * (2.0 + 0.8 * press), 0.24 * g);
        sparks.add(at, [3, 1.2, 0.9], s * 0.9, 0.5 * press * (t < 0 ? 1 : 0));
      }
    }
    // 빔
    if (t >= 0 && p > 0.05) {
      const O = C.clone().add(V(0, -0.005, 0.075)),
        D = reach(f),
        end = O.z + D,
        cut = ease((f - 36) / 5) * 0.9,
        b = Math.exp(-t / 2),
        beat = 1 + 0.07 * Math.sin(f * 2.4) + 0.05 * Math.sin(f * 4.1),
        at = (x, r, a) => V(O.x + Math.cos(a) * r, O.y + Math.sin(a) * r, O.z + x),
        thick = (0.3 + 0.22 * b) * beat * Math.pow(p, 0.8);
      beam.container.visible = true;
      beam.container.position.copy(O).add(V(0, 0, cut));
      beam.container.quaternion.setFromUnitVectors(X, Z);
      beam.container.scale.set(Math.max(0.05, D - cut), thick, thick);
      beam.setPhase((0.62 + t * 0.07) % 1, t, {});
      const cone = (x) =>
          (0.014 + 0.155 * (1 - Math.exp(-x * 0.42))) * (0.8 + 0.45 * b) * Math.pow(p, 0.55),
        see = Math.min(D, 11);
      // 빔의 몸통: 굵고 윤기 있는 핏물 여러 가닥이 꼬이며 뻗는다
      for (let j = 0; j < 7; j++) {
        const s = j * 53 + 60,
          a0 = j * 2.39996,
          hi = see * (0.97 - 0.1 * rnd(s));
        if (hi - cut < 0.25) continue;
        strands.add(
          (u) => {
            const x = cut + (hi - cut) * Math.pow(u, 1.35);
            return at(
              x,
              cone(x) * (j ? 0.5 : 0.0) * (1 + 0.25 * Math.sin(x * 2.2 - f * 1.1 + s)),
              a0 + x * 1.15 - f * 0.42
            );
          },
          (u) => {
            const x = cut + (hi - cut) * Math.pow(u, 1.35);
            return (
              cone(x) *
              (j ? 0.52 : 0.7) *
              (0.72 + 0.4 * Math.sin(x * 3.3 - f * 1.7 + s) * Math.sin(x * 1.3 - f * 0.6)) *
              Math.pow(clamp((1 - u) / 0.12), 0.6)
            );
          },
          j * 0.37
        );
      }
      for (let j = 0; j < 16; j++) {
        const s = j * 41 + 90,
          a0 = j * 2.39996,
          tw = (j % 2 ? 1 : 0.6) * (1.0 + 0.5 * rnd(s)),
          out = 0.95 + 0.6 * rnd(s + 1),
          lo = cut + 0.02 + (j % 3) * 0.5 * rnd(s + 4),
          hi = see * (0.72 + 0.28 * rnd(s + 5));
        if (hi - lo < 0.2) continue;
        strands.add(
          (u) => {
            const x = lo + (hi - lo) * Math.pow(u, 1.25);
            return at(
              x,
              cone(x) * out * (1 + 0.22 * Math.sin(x * 3.1 - f * 1.3 + s)),
              a0 + x * tw - f * 0.55
            );
          },
          (u) =>
            (0.006 + 0.017 * rnd(s + 3) ** 1.5) *
            (0.35 + 0.9 * Math.pow(0.5 + 0.5 * Math.sin(u * 15 - f * 1.1 + s), 1.3)) *
            Math.pow(clamp(u / 0.06), 0.6) *
            Math.pow(clamp((1 - u) / 0.2), 0.6) *
            Math.pow(p, 0.7),
          j
        );
      }
      for (let j = 0; j < 3; j++)
        arms.add(
          (u) => {
            const x = cut + (see - cut) * u;
            return at(x, cone(x) * 0.55 * (j ? 1 : 0), j * 1.7 + x * 0.5 - f * 0.3);
          },
          (u) => (0.09 + 0.26 * (1 - Math.exp(-(see * u) * 0.7))) * (1 + 0.5 * b),
          (u) => (0.2 + 0.45 * b) * p * clamp(u / 0.1) * clamp((1 - u) / 0.15),
          0,
          1,
          see,
          j * 3 + 1
        );
      for (let i = 0; i < 190; i++) {
        const s = i * 17 + 400,
          x = (rnd(s) * see + f * (0.9 + 0.5 * rnd(s + 1))) % see,
          q = cone(x) * (1.0 + 1.5 * rnd(s + 2) ** 2) + 0.02,
          a = i * 2.39996 - f * 0.3;
        if (x < cut) continue;
        const pt = at(x, q, a);
        if (i % 6 === 0)
          bit(
            group,
            'thrown',
            pt,
            new T.Quaternion().setFromUnitVectors(X, Z),
            0.16 * p,
            0.01 * p,
            0.01 * p
          );
        else spray(pt, (0.005 + 0.012 * rnd(s + 3) ** 2) * Math.pow(p, 0.6));
      }
      for (let i = 0; i < 60; i++) {
        const s = i * 23 + 900,
          x = (rnd(s) * see + f * 1.6) % see;
        sparks.add(
          at(x, cone(x) * 1.3 * rnd(s + 1), i * 2.4),
          i % 3 ? [2.4, 0.25, 0.14] : [2.8, 1.0, 0.6],
          0.018 + 0.022 * rnd(s + 2),
          0.6 * p
        );
      }
      // 총구처럼 터지는 순간의 빛과 고리
      if (t < 8) {
        sparks.add(O, [3, 1.0, 0.7], 0.42 * (1 - t / 8) + 0.05, 0.8 * b);
        sparks.add(O, [2.4, 0.16, 0.14], 1.1, 0.26 * b);
      }
      if (t < 11)
        for (let j = 0; j < 70; j++) {
          const s = j * 31 + 1500,
            a = j * 2.39996,
            ph = 0.25 + 0.95 * rnd(s),
            v = 0.035 + 0.075 * rnd(s + 1),
            far = (v * (1 - Math.exp(-0.28 * t))) / 0.28,
            k = 1 - ease((t - 3 - 4 * rnd(s + 3)) / 4),
            pt = O.clone().add(
              V(
                Math.sin(ph) * Math.cos(a) * far,
                Math.sin(ph) * Math.sin(a) * far - 0.0012 * t * t,
                Math.cos(ph) * far * 1.6
              )
            );
          if (k <= 0) continue;
          if (j % 7 === 0)
            bit(
              group,
              'thrown',
              pt,
              new T.Quaternion().setFromUnitVectors(
                X,
                V(
                  Math.sin(ph) * Math.cos(a),
                  Math.sin(ph) * Math.sin(a),
                  Math.cos(ph) * 1.6
                ).normalize()
              ),
              0.07 * k,
              0.008 * k,
              0.008 * k
            );
          else spray(pt, (0.003 + 0.009 * rnd(s + 2) ** 2) * k);
        }
    }
    // 빔이 지나간 자리에서 피어나 흩어지는 안개
    if (t > 4 && f < 62)
      for (let j = 0; j < 230; j++) {
        const s = j * 19 + 2100,
          x = -2.0 + 11.5 * rnd(s) ** 1.15,
          k = (t - 4 - 7 * rnd(s + 1)) / (15 + 9 * rnd(s + 2));
        if (k <= 0 || k >= 1) continue;
        const o = 1 - (1 - k) ** 2,
          a = rnd(s + 3) * 6.283,
          r = 0.05 + 0.3 * o * (0.4 + rnd(s + 4));
        fog.add(
          V(Math.cos(a) * r, 1.52 + Math.sin(a) * r + 0.14 * o, x + 0.5 * o),
          (0.16 + 0.24 * rnd(s + 5)) * (0.8 + 1.7 * o),
          0.17 *
            clamp(0.35 + (x + 2) * 0.5) *
            (x < recoil(f) + 0.7 ? 0 : 1) *
            ease(k * 6) *
            Math.pow(1 - ease((k - 0.06) / 0.94), 1.2),
          rnd(s + 6),
          k * 1.5
        );
      }
    // 끝: 손끝에서 떨어지는 몇 방울
    if (f > 37 && f < 56)
      for (let i = 0; i < 12; i++) {
        const s = i * 7 + 3000,
          b = 37.5 + i * 0.8,
          a = f - b;
        if (a <= 0 || a > 13) continue;
        const q = palm(b).add(
          V((rnd(s) - 0.5) * 0.14, 0.03 + 0.1 * rnd(s + 1), 0.05 + 0.09 * rnd(s + 2))
        );
        q.y += 0.006 * a - 0.0014 * a * a;
        q.x += (rnd(s + 3) - 0.5) * 0.004 * a;
        if (q.y > 0.01) spray(q, (0.005 + 0.008 * rnd(s + 4)) * (1 - ease((a - 8) / 5)));
      }

    forms.end?.();
    strands.end();
    ribbons.end();
    arms.end();
    sparks.end();
    fog.end();
  }
  return { group, paint, clear, light };
}
