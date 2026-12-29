// 반주 스킬 이펙트(67차): 옅은 안개와 꽃잎 → 바닥에서 자라는 가시 덩굴과 장미 → 45·51·57 덩굴이 돌며 타격, 토네이도 안개 → 덩굴이 꽃잎으로 풀리고 바닥에 피 웅덩이 → 꽃잎 사이로 퇴장
import {
  T,
  V,
  UP,
  R,
  clamp,
  ease,
  rnd,
  along,
  kit,
  bit,
  petal,
  Vines,
} from '/docs/ako/skilltakes/sk-fx.ac99423d65723f81.js';
import { Stain } from '/docs/ako/fx/stain.64153ae996261fb7.js';
import { HITS, foe } from '/docs/ako/skilltakes/sk3.7aadced0a3b87cbf.js';
const FOE = Math.atan2(foe[0], foe[1]),
  BREAK = 59; // 적이 있는 방향, 덩굴이 풀리기 시작하는 프레임
// 덩굴이 도는 각도: 45부터 6프레임마다 3분의 1바퀴씩 돌아 다음 덩굴의 끝이 적을 때린다(위에서 보아 반시계방향)
const whirl = (f) => {
  const w = (2 * Math.PI) / 18;
  if (f <= 36) return 0.0;
  if (f < 45) {
    const x = (f - 36) / 9;
    return w * 9 * x ** 3 * 0.4;
  }
  if (f <= 60) return w * 3.6 + w * (f - 45);
  const x = Math.min(1, (f - 60) / 16);
  return w * 3.6 + w * 15 + w * 16 * 0.4 * (1 - (1 - x) ** 2.5);
};
const START = FOE - whirl(45);
export async function makeFx(scene, path, S) {
  const k = kit(scene, { strands: 120, ribbons: 70, arms: 20, sparks: 500, fog: 420 }),
    { group, strands, ribbons, arms, sparks, fog, spray } = k;
  await k.load('BloodRose', 7);
  k.pool.BloodRose.forEach((m) =>
    m.container.traverse((o) => {
      if (o.isMesh)
        for (const q of [].concat(o.material)) {
          q.color?.multiplyScalar(2.6);
          q.emissive?.setRGB(0.075, 0.002, 0.004);
          q.emissiveIntensity = 1;
        }
    })
  );
  const vines = new Vines(group, 9, 0x4a0407),
    pool = new Stain(group, 0),
    hitAt = (f) => {
      let b = 0;
      for (const h of HITS)
        if (f >= h - 2) b = Math.max(b, f < h ? ease((f - h + 2) / 2) : Math.exp(-(f - h) / 2.2));
      return b;
    };
  // 덩굴 길: 바닥에서 솟아 몸 둘레를 감아 돈다. 끝(u=1)이 때리는 자리. 몸 앞을 지날 때는 허리 아래로 지난다
  const LOW = [
    [0.06, 0.62, 1.3],
    [0.05, 1.05, 2.05],
    [0.08, 0.4, 1.05],
    [0.04, 1.0, 1.55],
  ];
  function vine(j, f) {
    const grow = ease((f - 17 - j * 2) / 19),
      spin = START + (j < 3 ? (j * 2 * Math.PI) / 3 : Math.PI * 0.92) + whirl(f),
      swirl = ease((f - 38) / 7),
      beat = hitAt(f),
      R0 = [1.18, 1.42, 1.02, 1.62][j],
      turn = (1.18 - 0.1 * j) * 2 * Math.PI,
      burst = ease((f - BREAK) / 16);
    return {
      grow,
      at: (u) => {
        const x = u,
          an = spin - (1 - x) * turn,
          r =
            (R0 * (0.8 + 0.42 * x) + 0.16 * Math.sin(x * 7 + j * 2) * (1 - 0.6 * swirl)) *
              (1 + 0.2 * swirl) +
            (0.42 * beat + 0.1) * x ** 4 * swirl +
            0.55 * burst,
          [a, b, c] = LOW[j];
        const y0 =
            a +
            (b - a) * Math.sin((Math.min(1, x * 1.35) * Math.PI) / 2) +
            (c - b) * ease((x - 0.55) / 0.45) +
            0.17 * Math.sin(x * 8 + j * 1.7 + f * 0.05) * clamp(x * 4),
          y1 =
            0.16 +
            (0.38 + 0.34 * j) * Math.sin(Math.PI * (0.12 + 0.8 * x)) +
            (1.1 - 0.55 * j * 0 - 0.0 - (0.28 + 0.38 * j) * 0.6) * x ** 3 * 0.62 +
            0.1 * Math.sin(an * 2 + j),
          front = Math.max(0, Math.cos(an)),
          y =
            (y0 + (y1 - y0) * swirl) * (1 - 0.38 * front * ease((x - 0.2) / 0.3)) +
            0.25 * burst * Math.sin(x * 11);
        return V(Math.sin(an) * r, Math.max(0.03, y), Math.cos(an) * r);
      },
    };
  }
  const thick = (j, f) => {
    const grow = 1.04 * ease((f - 17 - j * 2) / 19);
    return (u) => {
      const g = ease((f - 17 - j * 2) / 6),
        piece = f < BREAK ? 1 : ease(((1 - (f - BREAK) / 8) * 1.15 - u) / 0.15);
      return (
        (0.034 - 0.013 * u) *
        g *
        piece *
        clamp((Math.min(1, grow) - u) / 0.1) ** 0.8 *
        (1 + 0.1 * Math.sin(u * 40 + j))
      );
    };
  };
  function light(f) {
    const b = hitAt(f),
      s = ease((f - 38) / 6) * (1 - ease((f - 60) / 9));
    return {
      glow: [0.42 * s + 0.55 * b, 0.026 * s + 0.03 * b, 0.03 * s + 0.035 * b],
      at: V(0, 0.7, 0.9),
      dim: 0.16 * s + 0.1 * ease((f - 16) / 12) * (1 - ease((f - 88) / 12)),
      bloom: 0.2 + 0.06 * s + 0.06 * b,
      flash: [0, 0, 0],
      split: 0.0035 * b,
      zoom: 0.02 * b,
      center: V(0, 1, 0),
      shake: [0.016 * b * Math.sin(f * 2.7), 0.018 * b * Math.sin(f * 3.3)],
    };
  }
  function paint(f, cam, h) {
    k.begin(f, h);
    vines.begin();
    const s = ease((f - 39) / 6) * (1 - ease((f - 59) / 9)),
      beat = hitAt(f),
      W = (2 * Math.PI) / 18;
    // 1. 앞뒤로 흩어지는 가벼운 안개와 꽃잎(콘티 1컷)
    if (f < 50)
      for (let j = 0; j < 9; j++) {
        const q = j * 23 + 31,
          a0 = j * 2.39996,
          r = 1.0 + 1.3 * rnd(q),
          y = 0.18 + 1.55 * ((j * 0.618) % 1),
          x = (f + 14 * rnd(q + 1)) / 50,
          on = 0.15 * ease((f - 4 - j) / 9) * (1 - ease((f - 38) / 9));
        arms.add(
          (u) => {
            const an = a0 + 0.022 * f + u * 1.1;
            return V(
              Math.sin(an) * r + 0.25 * (u - 0.5),
              y + 0.16 * Math.sin(u * 5 + j + x * 2),
              Math.cos(an) * r
            );
          },
          (u) => 0.06 + 0.07 * Math.sin(Math.PI * u),
          (u) =>
            on *
            Math.sin(Math.PI * u) *
            (1 - 0.8 * Math.max(0, Math.cos(a0 + 0.022 * f + u * 1.1)) * clamp((y - 0.9) / 0.2)),
          0,
          1,
          r * 1.5,
          j * 3 + 40
        );
      }
    if (f < 48)
      for (let j = 0; j < 120; j++) {
        const q = j * 19 + 11,
          b = -10 + 44 * rnd(q),
          x = (f - b) / (20 + 10 * rnd(q + 1));
        if (x <= 0 || x >= 1) continue;
        const an = j * 2.39996 + 0.5 * x,
          r = 0.55 + 1.9 * Math.sqrt(rnd(q + 2)),
          lane = Math.floor(rnd(q + 3) * 6);
        fog.add(
          V(
            Math.sin(an) * r + 0.35 * x,
            0.12 + 0.3 * lane + 0.08 * Math.sin(an * 3),
            Math.cos(an) * r
          ),
          0.22 + 0.3 * rnd(q + 4) + 0.25 * x,
          0.15 * ease((f - 5) / 7) * Math.sin(Math.PI * x) ** 1.2 * (1 - ease((f - 36) / 10)),
          rnd(q + 5),
          x * 1.4
        );
      }
    if (f < 60)
      for (let i = 0; i < 34; i++) {
        const q = i * 13 + 3,
          L = 30 + 16 * rnd(q),
          x = ((f + 20 + rnd(q + 1) * L) % L) / L,
          an = i * 2.39996 + x * 1.1,
          r = 0.6 + 1.7 * rnd(q + 2);
        petal(
          group,
          V(Math.sin(an) * r, 2.0 * (1 - x) * (0.35 + 0.65 * rnd(q + 3)) + 0.1, Math.cos(an) * r),
          q,
          (0.034 + 0.036 * rnd(q + 4)) *
            Math.sin(Math.PI * clamp(x * 0.96 + 0.02)) ** 0.5 *
            ease((f - 5) / 7),
          f * 0.13
        );
        if (i % 3 === 0)
          sparks.add(
            V(Math.sin(an + 2) * r, 0.3 + 1.6 * rnd(q + 5), Math.cos(an + 2) * r),
            [2.4, 0.18, 0.16],
            0.035,
            0.6 * ease((f - 5) / 7) * (0.5 + 0.5 * Math.sin(f * 0.3 + q))
          );
      }
    // 2. 가시 덩굴과 장미
    if (f > 16 && f < BREAK + 15) {
      for (let j = 0; j < 4; j++) {
        const v = vine(j, f),
          th = thick(j, f);
        vines.add(v.at, th, 110);
        if (scene.topCurve) {
          let end = 1;
          while (end > 0 && th(end) < 0.002) end -= 1 / 32;
          if (end > 0.03)
            scene.topCurve('vine', (u) => v.at(u * end), clamp(th(end * 0.45) / 0.022));
        }
        // 뿌리에서 튀는 피와 줄기에서 떨어지는 방울
        const root = v.at(0);
        if (f < 44)
          for (let i = 0; i < 16; i++) {
            const q = i * 7 + j * 90,
              x = (f * 0.09 + rnd(q)) % 1,
              an = i * 2.4;
            spray(
              root
                .clone()
                .add(
                  V(Math.sin(an) * 0.16 * x, 0.1 * Math.sin(Math.PI * x), Math.cos(an) * 0.16 * x)
                ),
              0.01 * (1 - x) * ease((f - 17) / 4)
            );
          }
        for (let i = 0; i < 26; i++) {
          const q = i * 11 + j * 300 + 7,
            u = rnd(q),
            L = 9 + 6 * rnd(q + 1),
            x = ((f + rnd(q + 2) * L) % L) / L;
          if (th(u) < 0.006) continue;
          const p = v.at(u),
            d = v
              .at(Math.min(1, u + 0.02))
              .sub(p)
              .normalize();
          p.y -= 0.02 + 0.002 * (x * L) ** 2 * (1 - 0.7 * s);
          p.addScaledVector(d, -0.35 * x * s);
          const w = (0.004 + 0.008 * rnd(q + 3) ** 2) * (1 - x);
          if (p.y < 0.01) continue;
          if (i % 5 === 0)
            bit(group, 'drop', p, along(s > 0.4 ? d : V(0, -1, 0)), w * 3.4, w * 1.7, w * 1.7);
          else spray(p, w);
        }
      }
      [
        [0, 0.3, 1.2],
        [0, 0.7, 1.6],
        [1, 0.28, 1.1],
        [1, 0.6, 1.5],
        [3, 0.72, 1.3],
        [2, 0.42, 1.3],
        [3, 0.34, 1.6],
      ].forEach(([j, u, size], i) => {
        const open =
          ease((f - 19 - j * 2 - 17 * u) / 6) * (1 - ease((f - BREAK - 1 - 8 * rnd(i * 9)) / 4));
        if (open <= 0.01) return;
        const v = vine(j, f),
          p = v.at(u),
          out = V(p.x, 0, p.z).normalize(),
          up = out
            .clone()
            .multiplyScalar(0.75)
            .add(V(0, 0.62, 0))
            .normalize(),
          q = new T.Quaternion()
            .setFromUnitVectors(UP, up)
            .multiply(new T.Quaternion().setFromAxisAngle(UP, i * 1.9));
        k.model('BloodRose', p.addScaledVector(up, -0.045 * size), q, size * open, 0, f);
      });
    }
    // 끊긴 덩굴 토막이 꽃잎과 함께 돌며 흩어진다(콘티 4컷)
    if (f > BREAK + 1 && f < BREAK + 28)
      for (let i = 0; i < 7; i++) {
        const q = i * 31 + 77,
          b = BREAK + 1 + i * 0.8,
          x = f - b;
        if (x <= 0) continue;
        const v = vine(i % 4, b),
          u0 = 0.22 + 0.62 * rnd(q),
          c = v.at(u0),
          an = Math.atan2(c.x, c.z) + 1.0 * (1 - Math.exp(-x / 12)),
          r = Math.max(0.95, Math.hypot(c.x, c.z)) + 0.45 * (1 - Math.exp(-x / 12)),
          y = Math.max(
            0.12,
            c.y * (Math.cos(an) > 0.3 ? 0.6 : 1.1) + 0.25 * (1 - Math.exp(-x / 8)) - 0.0009 * x * x
          ),
          L = 0.3 + 0.3 * rnd(q + 1),
          w = 0.03 * ease(x / 2) * (1 - ease((x - 8 - 10 * rnd(q + 2)) / 8));
        if (w < 0.0015) continue;
        const s0 = 0.12 + 0.09 * i,
          s1 = s0 + L * 0.15,
          at = (p) => clamp((p - s0) / (s1 - s0));
        vines.add(
          (q0) => {
            const p = at(q0),
              e = an + ((p - 0.5) * L * 2) / r;
            return V(
              Math.sin(e) * r,
              y + (p - 0.5) * L * (rnd(q + 3) - 0.5) * 1.6 + 0.16 * L * Math.sin(p * 3.1),
              Math.cos(e) * r
            );
          },
          (q0) => (q0 <= s0 || q0 >= s1 ? 0 : w * Math.sin(Math.PI * at(q0)) ** 0.55),
          260
        );
      }
    // 3. 도는 동안: 몸을 앞뒤로 감는 토네이도 안개와 빛줄. 얼굴 앞은 비운다
    if (s > 0.01) {
      for (let j = 0; j < 16; j++) {
        const lv = j / 15,
          a0 = START + j * 2.1 + W * (f - 45) * (1.15 - 0.25 * lv),
          r = 1.05 + 0.75 * ((j * 0.618) % 1) + 0.18 * lv + 0.12 * beat,
          y = 0.1 + 1.75 * lv;
        arms.add(
          (u) => {
            const an = a0 - u * 4.6;
            return V(
              Math.sin(an) * r * (1 - 0.1 * u),
              y + 0.17 * Math.sin(an + j * 0.7) + 0.1 * u,
              Math.cos(an) * r
            );
          },
          (u) => 0.05 + 0.085 * Math.sin(Math.PI * u),
          (u) => {
            const an = a0 - u * 4.6,
              face = Math.max(0, Math.cos(an)) * clamp((y - 0.95) / 0.25);
            return (
              (0.58 + 0.3 * beat) *
              s *
              Math.sin(Math.PI * u) ** 1.4 *
              (1 - 0.88 * face) *
              (1 - 0.45 * Math.max(0, Math.cos(an)))
            );
          },
          0,
          1,
          r * 4.6,
          j * 3 + 2
        );
      }
      for (let j = 0; j < 46; j++) {
        const q = j * 17 + 40,
          a0 = j * 2.39996 + W * (f - 45) * (1.2 + 0.3 * rnd(q)),
          r = 0.95 + 1.15 * rnd(q + 1),
          y = 0.08 + 1.9 * rnd(q + 2),
          L = 1.0 + 1.4 * rnd(q + 3);
        ribbons.add(
          (u) => {
            const an = a0 - (1 - u) * L;
            return V(Math.sin(an) * r, y + 0.12 * Math.sin(an * 2 + q), Math.cos(an) * r);
          },
          (u) => 0.008 * u + 0.003,
          j % 5 ? [1.5, 0.07, 0.08] : [2.4, 0.55, 0.4],
          (u) => {
            const an = a0 - (1 - u) * L;
            return 0.8 * s * u * (1 - 0.85 * Math.max(0, Math.cos(an)) * clamp((y - 1) / 0.2));
          }
        );
      }
      for (let j = 0; j < 130; j++) {
        const q = j * 23 + 600,
          an = j * 2.39996 + W * (f - 45) * (0.95 + 0.35 * rnd(q)),
          r = 0.8 + 1.35 * Math.sqrt(rnd(q + 1)),
          y = 0.05 + 1.9 * rnd(q + 2) ** 1.3,
          face = Math.max(0, Math.cos(an)) * clamp((y - 0.95) / 0.25);
        fog.add(
          V(Math.sin(an) * r, y, Math.cos(an) * r),
          0.3 + 0.34 * rnd(q + 3),
          0.27 * s * (1 - 0.9 * face),
          rnd(q + 4),
          f * 0.03
        );
      }
      for (let i = 0; i < 90; i++) {
        const q = i * 13 + 900,
          an = i * 2.39996 + W * (f - 45) * (1 + 0.4 * rnd(q)),
          r = 0.8 + 1.4 * rnd(q + 1),
          p = V(Math.sin(an) * r, 0.05 + 2.0 * rnd(q + 2), Math.cos(an) * r);
        if (i % 3 === 0)
          bit(
            group,
            'drop',
            p,
            along(V(Math.cos(an), 0.1, -Math.sin(an))),
            0.034 * s,
            0.01 * s,
            0.01 * s
          );
        else spray(p, (0.004 + 0.009 * rnd(q + 3) ** 2) * s);
        if (i % 5 === 0) sparks.add(p, [2.8, 0.8, 0.6], 0.05, 0.8 * s);
      }
    }
    // 4. 덩굴 끝이 적을 때리는 세 번

    // 5. 덩굴이 꽃잎으로 풀려 크게 돌며 흩날린다. 100이 지나면 가라앉아 사라진다
    if (f > BREAK - 2)
      for (let i = 0; i < 440; i++) {
        const q = i * 29 + 7000,
          b = BREAK - 2 + 13 * rnd(q),
          x = f - b;
        if (x <= 0) continue;
        const j = i % 3,
          u = rnd(q + 1),
          p = vine(j, Math.min(b, 72)).at(u),
          an = Math.atan2(p.x, p.z) + 1.25 * (1 - Math.exp(-x / 13)) + 0.007 * x,
          r = Math.hypot(p.x, p.z) * (0.55 + 0.9 * rnd(q + 2)) + 0.85 * (1 - Math.exp(-x / 16)),
          y =
            p.y +
            (0.55 + 1.0 * rnd(q + 3)) * (1 - Math.exp(-x / 9)) -
            0.0125 * x -
            0.00012 * x * x +
            0.05 * Math.sin(x * 0.22 + q),
          life = 30 + 26 * rnd(q + 4),
          w = (0.04 + 0.07 * rnd(q + 5) ** 1.5) * ease(x / 2.5) * (1 - ease((x - life + 8) / 8));
        if (y < 0.02 || w < 0.002) continue;
        petal(group, V(Math.sin(an) * r, y, Math.cos(an) * r), q, w, x * (0.1 + 0.12 * rnd(q + 6)));
      }
    // 카메라 가까이를 지나는 큰 꽃잎 몇 장
    if (f > 62 && f < 116) {
      const e = cam.getWorldPosition(V()),
        dir = cam.getWorldDirection(V()),
        side = dir.clone().cross(UP).normalize(),
        tan = Math.tan((cam.fov * R) / 2);
      for (let i = 0; i < 7; i++) {
        const q = i * 31 + 9100,
          b = 62 + (34 * i) / 7,
          x = (f - b) / 20;
        if (x <= 0 || x >= 1) continue;
        const d = 2.0 + 1.1 * rnd(q),
          lane = i % 2 ? 1 : -1;
        petal(
          group,
          e
            .clone()
            .addScaledVector(dir, d)
            .addScaledVector(side, (lane * (1.45 - 0.35 * x) + 0.25 * (rnd(q + 1) - 0.5)) * tan * d)
            .add(V(0, (1.0 - 1.9 * x + 0.3 * rnd(q + 2)) * tan * d, 0)),
          q,
          0.13 * Math.sin(Math.PI * x) ** 0.4,
          f * 0.1
        );
      }
    }
    if (f > BREAK && f < 112)
      for (let j = 0; j < 150; j++) {
        const q = j * 19 + 5200,
          x = (f - BREAK - 20 * rnd(q)) / (20 + 12 * rnd(q + 1));
        if (x <= 0 || x >= 1) continue;
        const an = j * 2.39996 + 1.6 * x,
          r = 0.7 + 1.5 * rnd(q + 2),
          y = 0.1 + 1.7 * rnd(q + 3),
          face = Math.max(0, Math.cos(an)) * clamp((y - 0.9) / 0.25);
        fog.add(
          V(Math.sin(an) * r, y + 0.15 * x, Math.cos(an) * r),
          0.26 + 0.4 * x + 0.2 * rnd(q + 4),
          0.15 * Math.sin(Math.PI * x) * (1 - 0.8 * face),
          rnd(q + 5),
          x * 1.6
        );
      }
    pool.show(V(0, 0, 0.02), 1.15, 0.4, ease((f - 58) / 16), f < 58 ? 0 : 1 - ease((f - 101) / 11));
    // 6. 퇴장: 옅어지는 몸에서 오르는 작은 꽃잎과 핏방울
    if (f > 82 && f < 112)
      for (let i = 0; i < 110; i++) {
        const q = i * 17 + 12000,
          b = 83 + 15 * rnd(q),
          x = f - b,
          L = 11 + 7 * rnd(q + 1);
        if (x <= 0 || x >= L) continue;
        const an = i * 2.39996,
          r = 0.3 * Math.sqrt(rnd(q + 2)),
          p = V(
            Math.sin(an) * r + 0.02 * x * (rnd(q + 5) - 0.3),
            0.15 + 1.2 * rnd(q + 3) + 0.022 * x,
            Math.cos(an) * r * 0.8 + 0.05
          );
        p.addScaledVector(V(Math.cos(an), 0, -Math.sin(an)), 0.022 * x);
        const w = Math.sin(Math.PI * clamp(x / L)) ** 0.6;
        if (i % 2) petal(group, p, q, (0.016 + 0.022 * rnd(q + 4)) * w, x * 0.18);
        else spray(p, (0.004 + 0.007 * rnd(q + 4)) * w);
      }
    k.end();
  }
  return {
    group,
    paint,
    clear: () => {
      k.clear();
      vines.begin();
      pool.show(V(), 1, 0, 0, 0);
    },
    light,
  };
}
