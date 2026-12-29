// 5타 막타(51) 뒤에 시간차로 솟는 피의 용오름 다섯 개(59차). 어느 프레임으로 바로 가도 같은 그림이 나온다.
// 검이 찍힌 자리에서 튀는 공개본의 분수 이펙트(51~61)는 그대로 두고, 그 둘레 바깥에서 뒤이어 솟는다(사용자 지시).
// 공개본 막타의 피 기둥(StudioMelee geyser) 모양을 나선으로 비틀어 돌리고, 짧은 핏줄기가 둘레를 감아 치고 올라간다. 단위는 미터
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { StudioMelee } from '/docs/ako/tripo-melee.f4462d9c6ebb51be.js';
import { bit } from '/docs/ako/fx/blood-fx.ef5fcae2431e7075.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  X = V(1, 0, 0),
  Y = V(0, 1, 0),
  clamp = (t) => Math.max(0, Math.min(1, t)),
  ease = (t) => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  };
const rnd = (i) => {
    const q = Math.sin(i * 127.1 + 11.7) * 43758.5453;
    return q - Math.floor(q);
  },
  TAU = Math.PI * 2;
// [솟는 프레임, 사라지기까지, 칼끝에서 옆(+왼쪽), 칼끝에서 앞(적 뒤쪽), 폭, 높이, 도는 쪽]
// Presentation settings are immutable and scoped to one attack family.
export function pattern(events) {
  const SPOUTS = Object.freeze(events.map((row) => Object.freeze([...row])));
  return {
    SPOUTS,
    wells: (center, frame) => wells(center, frame, SPOUTS),
    makeSpouts: (group, bank) => makeSpouts(group, bank, SPOUTS),
  };
}
const wells = (c, n, SPOUTS) =>
  SPOUTS.map(([t, , x, z, w]) => ({
    p: V(c.x + x, 0, c.z + z),
    R: w * 0.5,
    grow: ease((n - t + 1.6) / 4.5),
  }));
// 높이에 따라 돌려서 비튼 기둥. 원래 모양은 한쪽으로 휘어 있어, 높이마다 가운데를 맞춰 한 줄기로 곧게 세운다. 가운데는 조이고 끝은 뾰족하게 치솟는다
function twisted(src, way, a0) {
  const g = src.clone(),
    P = g.attributes.position;
  g.computeBoundingBox();
  const b = g.boundingBox,
    h = b.max.y - b.min.y,
    N = 24,
    mid = Array.from({ length: N + 1 }, () => [0, 0, 0, 0]),
    hv = (i) => clamp((P.getY(i) - b.min.y) / h);
  for (let i = 0; i < P.count; i++) {
    const m = mid[Math.round(hv(i) * N)];
    m[0] += P.getX(i);
    m[1] += P.getZ(i);
    m[2]++;
  }
  for (const m of mid)
    if (m[2]) {
      m[0] /= m[2];
      m[1] /= m[2];
    }
  for (let i = 0; i < P.count; i++) {
    const m = mid[Math.round(hv(i) * N)];
    m[3] = Math.max(m[3], Math.hypot(P.getX(i) - m[0], P.getZ(i) - m[1]));
  }
  const mix = (v, q) => {
    const x = v * N,
      k = Math.min(N - 1, Math.floor(x));
    let s = 0,
      c = 0;
    for (let e = -2; e <= 3; e++) {
      const n = mid[Math.max(0, Math.min(N, k + e))],
        w = Math.exp(-((k + e - x) ** 2) / 2);
      if (n[2]) {
        s += n[q] * w;
        c += w;
      }
    }
    return c ? s / c : 0;
  };
  for (let i = 0; i < P.count; i++) {
    const v = hv(i),
      a = a0 + way * TAU * (1.35 * v + 0.25 * v * v),
      r =
        (0.31 - 0.19 * ease(v / 0.34) + 0.07 * ease((v - 0.36) / 0.3)) *
        (1 - 0.93 * Math.pow(clamp((v - 0.52) / 0.48), 1.25)),
      k = r / Math.max(0.05, mix(v, 3)),
      off = 0.1 * v * v * Math.sin(v * 5 + a0),
      x = (P.getX(i) - mix(v, 0)) * k,
      z = (P.getZ(i) - mix(v, 1)) * k,
      y = P.getY(i),
      q = clamp(y),
      e = ease(clamp(q / 0.24)),
      f = ease(clamp((q - 0.05) / 0.68));
    // 공개본 셰이더가 꼭대기를 한쪽으로 눕히는 만큼 미리 반대로 옮겨 둔다
    P.setXYZ(
      i,
      off +
        x * Math.cos(a) +
        z * Math.sin(a) -
        q * q * 0.22 +
        0.096 * Math.sin(6.283 * q - 0.6) * e,
      y,
      -x * Math.sin(a) + z * Math.cos(a) - 0.138 * Math.sin(5.8 * q) * f * 0.8
    );
  }
  g.computeVertexNormals();
  return g;
}
async function makeSpouts(group, bank, SPOUTS) {
  const src = bank.geyser;
  // 도는 쪽 둘 × 겹치는 각도 셋
  const set = [1, -1].flatMap((w) =>
    [0, 2.1, 4.2].map((a) => {
      const m = new StudioMelee(group, {
        ...bank,
        geyser: { ...src, geometry: twisted(src.geometry, w, a) },
      });
      m.root.name = 'Extra spouts';
      return m;
    })
  );
  return {
    dispose() {
      for (const m of set) {
        m.dispose();
        m.bank?.geyser?.geometry?.dispose();
      }
    },
    begin() {
      for (const m of set) m.begin();
    },
    paint(n, c, forms, strands) {
      SPOUTS.forEach(([born, life, x, z, w, h, way], k) => {
        const t = n - born;
        if (t <= 0 || t >= life + 9) return;
        const base = V(c.x + x, 0, c.z + z),
          s = k * 97 + 2100;
        // 2~3프레임 만에 끝까지 솟고(살짝 넘쳤다 자리 잡음), 돌면서 버티다가 가늘어지며 무너진다
        const up = 1 - Math.pow(1 - clamp(t / 3.2), 3),
          over = 1 + 0.1 * Math.sin(Math.PI * clamp((t - 1.6) / 5)),
          fall = ease((t - life * 0.5) / (life * 0.5)),
          H = h * up * over * (1 - 0.78 * fall),
          thin = 1 - 0.55 * fall,
          turn = way * (t * 0.62 - 0.008 * t * t),
          alpha = 1 - ease((fall - 0.62) / 0.38);
        if (alpha > 0.012)
          [
            [1, 1],
            [0.95, 0.74],
            [1.25, 0.44],
          ].forEach(([sw, sh], i) => {
            const m = set[(way > 0 ? 0 : 3) + i].take(
                'geyser',
                Math.min(0.98, 0.12 + (t / life) * 0.6),
                alpha
              ),
              W = w * sw * (0.62 + 0.38 * up) * thin;
            m.position.copy(base);
            m.quaternion.setFromAxisAngle(Y, s + turn);
            m.scale.set(W, H * sh, W);
          });
        // 둘레를 감아 치고 올라가는 짧은 핏줄기
        const R = (v) =>
          w * (0.13 + 0.2 * Math.pow(1 - clamp(v * 2.4), 2) + 0.17 * v * v) * (1 + 0.3 * fall);
        for (let j = 0; j < 7; j++) {
          const b = 0.4 + j * life * 0.085 + rnd(s + j),
            q = (t - b) / (5.2 + 2.4 * rnd(s + j + 5));
          if (q <= 0 || q >= 1) continue;
          const hi = ease(q * 1.35),
            lo = ease((q - 0.28) / 0.72),
            a0 = s + j * 2.4,
            top = 0.62 + 0.42 * rnd(s + j + 9),
            th =
              w * (0.026 + 0.03 * rnd(s + j + 12)) * Math.min(1, (hi - lo) * 3) * (1 - 0.6 * fall);
          if (hi - lo < 0.02) continue;
          strands.add(
            (u) => {
              const v = (lo + (hi - lo) * u) * top,
                a = a0 + way * v * TAU * 1.25 + turn,
                r = R(v) * (1.1 + 0.25 * rnd(s + j + 15));
              return V(base.x + r * Math.sin(a), Math.max(0.015, v * H), base.z + r * Math.cos(a));
            },
            (u) =>
              th *
              Math.pow(Math.sin(Math.PI * clamp(0.03 + 0.94 * Math.pow(u, 1.5))), 0.8) *
              (0.8 + 0.25 * Math.sin(u * 13 + j)),
            j + k * 3
          );
        }
        // 밑동에서 왕관처럼 튀어 오르는 물살
        if (t < 9)
          for (let i = 0; i < 14; i++) {
            const a = (i * TAU) / 14 + rnd(s + i) * 0.4,
              g = t / (6.5 + 2.5 * rnd(s + i + 20)),
              r = w * (0.12 + 0.52 * g * (0.6 + 0.6 * rnd(s + i + 30))),
              y = w * (0.8 + 0.7 * rnd(s + i + 40)) * g * (1 - g) * 1.5;
            if (g >= 1) continue;
            const L = w * (0.08 + 0.12 * rnd(s + i + 50)) * (1 - g * 0.7);
            bit(
              group,
              'thrown',
              V(base.x + r * Math.sin(a), Math.max(0.02, y), base.z + r * Math.cos(a)),
              new T.Quaternion().setFromUnitVectors(
                X,
                V(Math.sin(a), 2.2 * (1 - 2 * g), Math.cos(a)).normalize()
              ),
              L,
              0.019 * w * (1 - g * 0.5),
              0.017 * w * (1 - g * 0.5)
            );
          }
        // 기둥에서 떨어져 나가 돌며 흩어지는 방울과 핏조각
        for (let i = 0; i < 54; i++) {
          const b = 0.6 + rnd(s + i + 60) * life * 0.62,
            age = t - b;
          if (age <= 0 || age > 15) continue;
          const u = 0.25 + 0.75 * rnd(s + i + 110),
            y0 = h * u * Math.min(1, 1 - Math.pow(1 - clamp(b / 3.2), 3)),
            a = s + i * 2.4 + way * b * 0.62,
            out = w * 0.13 + (0.011 + 0.02 * rnd(s + i + 160)) * w * age * 1.5,
            ang = a + way * age * 0.1,
            vy = 0.034 + 0.05 * rnd(s + i + 210),
            y = y0 + vy * age - 0.0058 * age * age;
          if (y < 0.012) continue;
          const p = V(base.x + out * Math.sin(ang), y, base.z + out * Math.cos(ang)),
            z = Math.min(1, age / 1.5) * (1 - ease((age - 9) / 6)),
            q = 0.01 + 0.026 * rnd(s + i + 260) ** 2;
          if (i % 4 === 0)
            bit(
              group,
              'thrown',
              p,
              new T.Quaternion().setFromUnitVectors(
                X,
                V(
                  Math.cos(ang) * way * 0.5 + Math.sin(ang) * 0.4,
                  (vy - 0.0116 * age) * 14,
                  -Math.sin(ang) * way * 0.5 + Math.cos(ang) * 0.4
                ).normalize()
              ),
              (0.06 + 0.1 * rnd(s + i + 300)) * z,
              q * 0.8 * z,
              q * 0.7 * z
            );
          else forms.spray.emit(p, 0, 0, 0, q * 1.35 * z, 0.95, 0.85);
        }
      });
    },
  };
}
