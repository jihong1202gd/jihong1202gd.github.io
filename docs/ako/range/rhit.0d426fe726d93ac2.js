// 1·2타의 빔이 닿은 뒤에는 같은 관통을 더 약하게 쓰고, 닿은 자리에 십자 빛을 크게 오래 남긴다(사용자: 「1타랑 2타 공격도 같은 이펙트를 더 약하게」「빛나는 십자모양 이펙트는 더 키워줘」「더 오래 지속되게도」).
// 원거리 3·4타를 던진 뒤(65차). 콘티 27쪽 2컷처럼 혈액구가 핏발과 붉은 안개를 끌고 날아가고, 적을 꿰뚫은 뒤 등 뒤에서 팟 하고 터져 그 자리에서 안개로 흩어진다(사용자: 「중력따라서 아래로 쳐지는게 아니라 팟 하고 적 뒤에서 터진 뒤에 안개처럼 흩어지게」). 떨어지는 피와 바닥 핏자국은 없다.
// 다음 타격이 시작된 뒤에도 끝까지 이어지므로, 프레임은 그 타격이 시작된 때부터 센다. 단위는 미터
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { ParticleForms } from '/docs/ako/particle-forms.a3d2baa0c078a70f.js';
import { smoke, clearRanged as clear } from '/docs/ako/fx/blood-fx.ef5fcae2431e7075.js';
import { Strands } from '/docs/ako/fx/strands.070f92baab623f28.js';
import { Fog } from '/docs/ako/fx/ghosts.86568adc87c4cce3.js';
// 십자 빛의 크기(가운데서 끝까지, 미터)와 버티는 프레임, 사라지는 프레임. 공개본은 .32·.22m에 네 프레임
const STAR = { wide: 0.85, tall: 0.6, hold: 9, life: 19 };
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
export const HIT = [28, 28, 46, 46],
  LAST = 34; // 빔이나 혈액구가 적의 몸에 닿는 프레임, 닿은 뒤 안개까지 다 흩어지는 데 걸리는 프레임
// 날아가는 길(rthrow.cjs로 잰 값). 손을 떠난 39부터 적 앞까지
const reference = {
  0: [
    [-0.2, 1.36, 0.76],
    [-0.02, 1.36, 4.55],
  ],
  1: [
    [0.2, 1.44, 0.76],
    [0.02, 1.44, 4.55],
  ],
  2: [
    [0.71, 1.31, 1.27],
    [0.59, 1.32, 1.65],
    [0.43, 1.34, 1.88],
    [0.31, 1.34, 2.26],
    [0.25, 1.34, 2.8],
    [0.19, 1.34, 3.34],
    [0.13, 1.34, 3.88],
    [0.07, 1.34, 4.42],
    [0.03, 1.33, 4.7],
  ],
  3: [
    [-0.69, 1.3, 1.77],
    [-0.58, 1.31, 2.09],
    [-0.41, 1.33, 2.27],
    [-0.3, 1.34, 2.59],
    [-0.24, 1.34, 3.07],
    [-0.18, 1.34, 3.56],
    [-0.12, 1.34, 4.04],
    [-0.06, 1.34, 4.53],
    [-0.03, 1.33, 4.74],
  ],
};
// 4타는 더 거칠게: 더 크게 터지고 고리도 하나 더 퍼진다. reach: 등 뒤로 뻗는 거리
const PLAN = {
  0: { size: 0.55, reach: 1.05, count: 24, wide: 0.019, fog: 120, rings: [[0.4, -0.36, 0.36]] },
  1: { size: 0.6, reach: 1.15, count: 26, wide: 0.02, fog: 130, rings: [[0.4, -0.36, 0.4]] },
  2: {
    size: 1,
    reach: 1.9,
    count: 44,
    wide: 0.03,
    fog: 230,
    rings: [
      [0.4, -0.36, 0.6],
      [1.4, 0.85, 1.05],
    ],
  },
  3: {
    size: 1.2,
    reach: 2.4,
    count: 56,
    wide: 0.035,
    fog: 290,
    rings: [
      [0.4, -0.36, 0.7],
      [1.3, 0.85, 1.25],
      [2.4, 1.7, 0.9],
    ],
  },
};
export async function makeHits(parent) {
  let WAY;
  const group = new T.Group();
  group.name = 'Hits';
  parent.add(group);
  const forms = new ParticleForms(group),
    strands = new Strands(group, 110),
    fog = new Fog(group, 340);
  function wake(i, n) {
    const way = WAY[i],
      at = (x) => {
        x = Math.max(0, Math.min(way.length - 1.001, x));
        const a = Math.floor(x),
          f = x - a;
        return V(...way[a]).lerp(V(...way[a + 1]), f);
      },
      head = Math.min(n - 39, 7.6),
      far = PLAN[i].size;
    if (n < 39.5 || n > 58) return;
    const dir = at(7).sub(at(4)).normalize(),
      side = V(0, 1, 0).cross(dir).normalize(),
      up = dir.clone().cross(side);
    // 핏발: 구 뒤로 갈수록 벌어지며 가늘어진다. 구가 터지면 꼬리부터 따라 들어간다
    const m = 11;
    for (let j = 0; j < m; j++) {
      const s = i * 700 + j * 31,
        lag = 3.2 + 3.2 * rnd(s),
        lo = Math.max(0, n - 39 - lag),
        hi = head - 0.25;
      if (hi - lo < 0.35) continue;
      const a0 = (j / m) * 6.283 + rnd(s + 1),
        open = (0.1 + 0.34 * rnd(s + 2)) * far;
      strands.add(
        (u) => {
          const x = lo + (hi - lo) * u,
            b = (hi - x) / 7,
            r = 0.05 + open * Math.pow(b * 2.2, 0.8),
            a = a0 + b * (2.2 + 2 * rnd(s + 3)) * (i === 3 ? -1 : 1);
          return at(x)
            .addScaledVector(side, Math.cos(a) * r + 0.03 * Math.sin(x * 4 + s))
            .addScaledVector(up, Math.sin(a) * r + 0.03 * Math.sin(x * 5.1 + s * 2));
        },
        (u) =>
          (0.005 + 0.014 * rnd(s + 4)) *
          (0.25 + 0.75 * u) *
          Math.pow(Math.sin(Math.PI * clamp(0.02 + 0.93 * u)), 0.6) *
          (0.7 + 0.3 * Math.sin(u * 17 + s)),
        j
      );
    }
    // 지나간 자리에 남아 퍼지는 붉은 안개
    for (let j = 0; j < 9; j++) {
      const x = 0.4 + j * 0.85,
        t = n - 39 - x;
      if (t <= 0 || t > 12) continue;
      const s = i * 50 + j * 7,
        k = 0.78 * ease(t / 2) * (1 - ease((t - 3) / 9)),
        w = (0.55 + 0.085 * t + 0.3 * rnd(s)) * far;
      smoke(
        group,
        at(x).addScaledVector(up, (rnd(s + 1) - 0.5) * 0.2),
        w * 1.35,
        w,
        '#c4182e',
        k,
        s,
        n * 0.03
      );
    }
    for (let j = 0; j < 40; j++) {
      const s = i * 900 + j * 13,
        x = 0.3 + 7 * rnd(s),
        t = n - 39 - x;
      if (t <= 0 || t > 9) continue;
      const a = rnd(s + 1) * 6.283,
        r = 0.06 + t * (0.012 + 0.03 * rnd(s + 2));
      forms.spray.emit(
        at(x)
          .addScaledVector(side, Math.cos(a) * r)
          .addScaledVector(up, Math.sin(a) * r),
        0,
        0,
        0,
        (0.007 + 0.014 * rnd(s + 3) ** 2) * (1 - ease((t - 5) / 4)),
        0.95,
        0.85
      );
    }
  }
  function pierce(i, n, c) {
    const P = PLAN[i],
      t = n - HIT[i];
    if (t <= 0) return;
    const way = WAY[i],
      dir = V(...way[i < 2 ? 1 : 7])
        .sub(V(...way[i < 2 ? 0 : 4]))
        .setY(0)
        .normalize(),
      side = V(0, 1, 0).cross(dir).normalize(),
      up = V(0, 1, 0),
      spin = i % 2 ? -1 : 1;
    const mid = V(c.x, i < 2 ? way[1][1] : way[7][1], c.z),
      along = (x) => mid.clone().addScaledVector(dir, x),
      BODY = 0.36,
      pop = along(BODY + 0.42); // 몸의 앞면은 -BODY, 등은 +BODY. pop: 터지는 자리
    const aim = (phi, th) =>
      dir
        .clone()
        .multiplyScalar(Math.cos(phi))
        .addScaledVector(side, Math.sin(phi) * Math.cos(th))
        .addScaledVector(up, Math.sin(phi) * Math.sin(th));
    // 줄기마다 방향과 거리. 대부분 뚫고 나간 쪽으로, 일부는 옆으로 벌어진다
    const ray = (j) => {
        const s = i * 1300 + j * 41,
          x = (j * 0.75488 + 0.13) % 1,
          phi = 0.06 + 1.45 * Math.pow(x, 1.35);
        return {
          s,
          d: aim(phi, j * 2.39996),
          far: P.reach * (0.5 + 0.6 * rnd(s + 2)) * (1 - (0.42 * phi) / 1.5),
        };
      },
      go = (q) => 1 - Math.exp(-0.95 * q),
      q = t - 1.3;
    // 1. 몸을 꿰뚫는 뾰족한 심. 터지면서 바로 가늘어져 사라진다
    if (t < 6) {
      const hi = -BODY + (BODY * 2 + P.reach * 0.9) * (1 - Math.exp(-0.75 * t)),
        lo = -BODY - 0.25 + (BODY * 2 + P.reach * 0.6) * Math.pow(clamp((t - 1) / 5), 1.1),
        fade = 1 - ease((t - 1.6) / 4.2);
      if (hi - lo > 0.1)
        for (let j = 0; j < 7; j++) {
          const s = i * 500 + j * 23,
            a0 = (j / 6) * 6.283,
            r0 = j === 6 ? 0 : 0.055 + 0.02 * rnd(s);
          strands.add(
            (u) => {
              const x = lo + (hi - lo) * u,
                a =
                  a0 +
                  spin * (x * (1.5 + 1.1 * rnd(s + 1)) - t * 0.35) +
                  0.5 * Math.sin(x * 2.3 + s),
                r = r0 * P.size * (0.7 + 0.8 * rnd(s + 2)) * (1 - Math.pow(u, 5));
              return along(x)
                .addScaledVector(side, Math.cos(a) * r)
                .addScaledVector(up, Math.sin(a) * r);
            },
            (u) =>
              (j === 6 ? 0.06 : 0.013 + 0.02 * rnd(s + 3)) *
              P.size *
              fade *
              Math.pow(clamp(u / 0.25), 0.7) *
              Math.pow(clamp((1 - u) / 0.55), 0.75) *
              (0.78 + 0.3 * Math.sin(u * 19 - t * 1.3 + s)),
            j
          );
        }
    }
    // 2. 등 뒤에서 팟 터지는 줄기: 두 프레임 만에 거의 끝까지 뻗고, 처지지 않고 그 자리에서 가늘게 풀린다
    if (q > 0 && q < 8)
      for (let j = 0; j < P.count; j++) {
        const { s, d, far } = ray(j),
          z = q - 0.5 * rnd(s + 3),
          life = 4.2 + 3 * rnd(s + 4);
        if (z <= 0.1 || z >= life) continue;
        const hi = far * go(z),
          lo = far * (0.1 + 0.75 * ease((z - 0.6) / (life * 0.75))) * go(z),
          W = P.wide * (0.4 + 0.95 * rnd(s + 6) ** 1.6) * (1 - ease((z - 1) / (life - 1)));
        strands.add(
          (u) => {
            const x = lo + (hi - lo) * u;
            return pop
              .clone()
              .addScaledVector(d, x)
              .addScaledVector(side, 0.02 * Math.sin(x * 4 + s) * x)
              .addScaledVector(up, 0.02 * Math.sin(x * 5 + s * 2) * x);
          },
          (u) =>
            W *
            Math.pow(clamp(u / 0.55), 0.9) *
            Math.pow(clamp((1 - u) / 0.28), 0.7) *
            (0.8 + 0.3 * Math.sin(u * 13 + s)),
          j
        );
      }
    if (q > 0 && q < 9)
      for (let j = 0; j < 150; j++) {
        const s = i * 2100 + j * 17,
          { d, far } = ray(j % P.count),
          e = d
            .clone()
            .add(V(rnd(s) - 0.5, rnd(s + 1) - 0.5, rnd(s + 2) - 0.5).multiplyScalar(0.45)),
          life = 4 + 5 * rnd(s + 3);
        if (q >= life) continue;
        forms.spray.emit(
          pop.clone().addScaledVector(e, far * (0.35 + 0.85 * rnd(s + 4)) * go(q)),
          0,
          0,
          0,
          (0.007 + 0.018 * rnd(s + 5) ** 2) * (1 - ease((q - life * 0.35) / (life * 0.65))),
          0.95,
          0.88
        );
      }
    // 3. 앞쪽에서 살짝 되튀는 피
    if (t < 6)
      for (let j = 0; j < 8; j++) {
        const s = i * 1700 + j * 37,
          d = aim(2.35 + 0.4 * rnd(s), j * 2.39996),
          far = 0.5 * P.size * (0.6 + 0.7 * rnd(s + 1)),
          hi = far * go(t),
          lo = hi * ease(t / 5.5);
        strands.add(
          (u) => along(-BODY).addScaledVector(d, lo + (hi - lo) * u),
          (u) =>
            0.016 *
            P.size *
            (1 - ease((t - 1) / 5)) *
            (1 - 0.7 * u) *
            Math.pow(clamp((1 - u) / 0.12), 0.5) *
            Math.pow(clamp(u / 0.08), 0.5),
          j
        );
      }
    // 4. 꿰뚫은 자리마다 퍼지는 얇은 고리
    P.rings.forEach(([born, x, R], j) => {
      const z = t - born;
      if (z <= 0 || z >= 7) return;
      const r = R * (0.15 + 0.85 * (1 - Math.exp(-0.7 * z))),
        w = 0.014 * P.size * Math.pow(1 - z / 7, 1.4);
      for (let h = 0; h < 3; h++)
        strands.add(
          (u) => {
            const a = ((h + u * 1.02) / 3) * 6.283,
              y = r * (1 + 0.018 * Math.sin(a * 2 + j * 2));
            return along(x + 0.05 * z)
              .addScaledVector(side, Math.cos(a) * y)
              .addScaledVector(up, Math.sin(a) * y);
          },
          (u) => w * (0.8 + 0.3 * Math.sin((h + u) * 4 + j)),
          h
        );
    });
    // 5. 터진 줄기가 그대로 안개로 풀린다. 뻗은 자리에서 피어나 천천히 돌며 넓어지고 옅어진다
    for (let j = 0; j < P.fog; j++) {
      const s = i * 3100 + j * 19,
        core = j % 4 === 0,
        { d, far } = ray(j % P.count),
        z = q - (core ? 0.1 : 0.7 + 2.0 * rnd(s)),
        k = z / ((core ? 15 : 19) * (0.65 + 0.35 * rnd(s + 1)));
      if (k <= 0 || k >= 1) continue;
      const o = 1 - (1 - k) ** 2,
        x =
          far * (core ? 0.45 * rnd(s + 2) : 0.2 + 0.9 * rnd(s + 2)) * go(z + 0.8) * (1 + 0.42 * o),
        an = rnd(s + 3) * 6.283 + k * 2.6 * spin,
        w = (0.12 + 0.2 * rnd(s + 4)) * P.size * (0.65 + 1.75 * o);
      const p = pop
        .clone()
        .addScaledVector(d, x)
        .addScaledVector(side, (rnd(s + 5) - 0.5) * 0.16 + Math.cos(an) * 0.24 * o)
        .addScaledVector(up, (rnd(s + 6) - 0.5) * 0.16 + Math.sin(an) * 0.24 * o + 0.12 * o);
      fog.add(
        p,
        w,
        (core ? 0.42 : 0.36) * ease(k * 7) * Math.pow(1 - ease((k - 0.06) / 0.94), 1.25),
        rnd(s + 7),
        k * 1.6
      );
    }
  }
  // 십자 빛: 공개본 Contact sparks와 같은 조각과 색. 닿는 순간 번쩍 커졌다가, 크게 버티고, 가늘어지며 사라진다
  const g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute([0, 0, 0, 0.28, 1, 0, 1, 0, 0, 0.28, -1, 0], 3)
  );
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const star = new T.InstancedMesh(
    g,
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      toneMapped: false,
      fog: false,
    }),
    80
  );
  star.name = 'Cross light';
  star.frustumCulled = false;
  star.renderOrder = 30;
  star.count = 0;
  group.add(star);
  const d = new T.Object3D(),
    tone = new T.Color();
  function cross(i, n, c, cam) {
    const t = n - HIT[i],
      S = STAR;
    if (t < 0 || t >= S.life) return;
    const y = WAY[i][1][1],
      at = V(c.x, y, c.z).addScaledVector(
        V(...WAY[i][0])
          .sub(V(...WAY[i][1]))
          .setY(0)
          .normalize(),
        0.38
      ),
      eye = cam.getWorldPosition(V()),
      near = Math.min(1, eye.distanceTo(at) / 9);
    at.addScaledVector(eye.sub(at).normalize(), 0.75 * near); // 적이 카메라 바로 앞이면 화면을 덮지 않게 줄인다
    const grow = t < 1 ? 0.72 + 0.42 * t : 1 + 0.14 * (1 - ease((t - 1) / 2.5)),
      out = ease((t - S.hold) / (S.life - S.hold)),
      glint = 1 + 0.05 * Math.sin(t * 2.3 + i),
      L = grow * glint * (1 - 0.72 * out),
      W = grow * (1 - out) ** 1.2,
      tilt = i ? -0.1 : 0.1;
    const put = (a, l, w, hex, off = 0) => {
      if (l <= 0.002 || w <= 0.0005 || star.count >= 80) return;
      d.position.copy(at);
      d.quaternion.copy(cam.getWorldQuaternion(d.quaternion));
      d.rotateZ(a);
      if (off) d.translateX(off * near);
      d.scale.set(l * near, w * near, 1);
      d.updateMatrix();
      star.setMatrixAt(star.count, d.matrix);
      star.setColorAt(star.count++, tone.setHex(hex));
    };
    for (let j = 0; j < 4; j++) {
      const a = tilt + (j * Math.PI) / 2,
        l = (j % 2 ? S.tall : S.wide) * L;
      put(a, l, 0.115 * W, 0xed153d);
      put(a, l * 0.89, 0.066 * W, 0xfff6e7);
      put(a, l * (0.34 + 0.12 * (1 - out)), 0.155 * W, 0xffffff);
    }
    // 사이로 튀는 작은 빛 조각
    const e = 1 - Math.exp(-0.45 * (t + 0.6)),
      f = 1 - ease((t - 2) / 8);
    for (let j = 0; j < 8; j++) {
      const a = tilt + 0.785 + j * 2.39996 + 0.3 * rnd(j + i * 9),
        l = (0.16 + 0.1 * rnd(j + 3)) * f;
      put(a, l, 0.04 * f, 0xc80738, 0.16 + 0.62 * e * (0.7 + 0.5 * rnd(j + 5)));
      put(a, l * 0.74, 0.022 * f, 0xffebcf, 0.16 + 0.62 * e * (0.7 + 0.5 * rnd(j + 5)));
    }
  }
  return {
    group,
    forms,
    // from: 1~4타가 시작된 뒤의 프레임(아직이면 null) 넷, c: 적의 발밑
    paint(events, cam) {
      clear(group);
      forms.begin();
      strands.begin();
      fog.n = 0;
      star.count = 0;
      for (const { slot: i, way, c, frame, age } of events) {
        WAY = way ? { [i]: way } : reference;
        if (i >= 2 && way) wake(i, frame);
        if (c && age >= 0 && age < LAST) {
          const n = age + HIT[i];
          if (i < 2) cross(i, n, c, cam);
          pierce(i, n, c);
        }
      }
      strands.end();
      fog.end();
      star.visible = star.count > 0;
      if (star.visible) {
        star.instanceMatrix.needsUpdate = true;
        star.instanceColor.needsUpdate = true;
      }
    },
  };
}
