import { localMesh } from '/docs/ako/runtime/owned-visuals.311a35030215a51a.js';
// 강화 일반 공격 1~5타 이펙트(68차): 안개 고양이와 발톱 → 덩굴로 감아 던지는 바위 → 회전하는 혈액 드릴 → 바닥을 기어가 솟는 X자 베기 → 가시 덤불과 장미의 폭발
// 바위·드릴·장미·덩굴·꽃잎은 공개본 모양을 쓴다. 미터 단위 기준 동작. 목표와 판정 중심은 현재 장면에서 받는다.
import {
  T,
  V,
  X,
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
import { track } from '/docs/ako/skilltakes/motion-curve.c456ff1eeb495ce1.js';
import {
  LUNGE,
  HIT1,
  ROCK,
  BOOM,
  DRILL,
  CUT,
  ROSE,
  MOVES,
  J1,
  J2,
  J3,
  J4,
  PIT,
  put,
  seat,
} from '/docs/ako/skilltakes/sk6.f8ada4e6053b9e82.js';
import { MistCat } from '/docs/ako/skilltakes/mistcat.2b05d7dccc90d274.js';
const PI = Math.PI,
  tw = (f, a, b) => ease((f - a) / (b - a)),
  RED = [1.9, 0.1, 0.09],
  HOT = [2.6, 0.55, 0.42],
  WHITE = [2.6, 1.9, 1.6],
  hump = (u) => Math.sin(PI * clamp(u));
const lerp = (a, b, t) => a.clone().lerp(b, t),
  bez = (a, b, c, t) =>
    a
      .clone()
      .multiplyScalar((1 - t) ** 2)
      .addScaledVector(b, 2 * t * (1 - t))
      .addScaledVector(c, t * t);
// 바위가 지나는 길: 땅에서 뽑혀 → 뒤 위로 → 머리 위를 넘어 → 적에게
const at2 = (p) => put(J2, p),
  at3 = (x, y, z) => V(...put(J3, [x, y, z]));
const rockWay = track([
  [44, at2([PIT[0], -1.05, PIT[2]]), 0, 0],
  [49.6, at2([PIT[0], 0.4, PIT[2]])],
  [52.4, at2([PIT[0] - 0.02, 0.5, PIT[2] + 0.05]), 0],
  [54.8, at2([1.14, 1.55, -1.88])],
  [57.2, at2([1.04, 3.1, -1.72])],
  [59, at2([0.86, 2.75, -2.2])],
  [60.9, at2([0.62, 1.85, -2.5])],
  [62.2, at2([0.52, 1.82, -2.52])],
  [64, at2([0.36, 3.35, -1.5])],
  [65.6, at2([0.26, 4.15, 0.7])],
  [66.9, at2([0.12, 3.05, 3.05])],
  [ROCK, [0, 1.25, 4.45], null, 0],
  [BOOM, [0, 1.18, 4.62], 0, 0],
]);
// 같은 덩굴을 숫자 배열로 빠르게 휜다(한 화면에 열세 개까지 나온다)
class QuickVines extends Vines {
  add(path, thick, M = 96) {
    const m = this.list[this.n++];
    if (!m) return;
    m.visible = true;
    const P = Array.from({ length: M + 1 }, (_, i) => path(i / M)),
      F = this.F?.length >= (M + 1) * 13 ? this.F : (this.F = new Float32Array((M + 1) * 13));
    const n = V(0, 1, 0),
      t = V(0, 0, 1),
      d0 = V(),
      b = V();
    for (let i = 0; i <= M; i++) {
      d0.copy(P[Math.min(M, i + 1)]).sub(P[Math.max(0, i - 1)]);
      if (d0.lengthSq() > 1e-10) t.copy(d0).normalize();
      n.addScaledVector(t, -n.dot(t));
      if (n.lengthSq() < 1e-4) n.set(1, 0, 0).addScaledVector(t, -t.x);
      n.normalize();
      b.copy(t).cross(n);
      const q = i * 13,
        p = P[i];
      F[q] = p.x;
      F[q + 1] = p.y;
      F[q + 2] = p.z;
      F[q + 3] = n.x;
      F[q + 4] = n.y;
      F[q + 5] = n.z;
      F[q + 6] = b.x;
      F[q + 7] = b.y;
      F[q + 8] = b.z;
      F[q + 9] = t.x;
      F[q + 10] = t.y;
      F[q + 11] = t.z;
      F[q + 12] = thick(i / M);
    }
    const g = m.geometry,
      pos = g.attributes.position.array,
      nor = g.attributes.normal.array,
      o = this.off,
      c = pos.length / 3,
      unit = this.unit;
    for (let j = 0, a = 0, k = 0; j < c; j++, a += 6, k += 3) {
      const x = o[a] * M,
        i = Math.min(M - 1, x | 0),
        w = x - i,
        A = i * 13,
        B = A + 13,
        r = (F[A + 12] + (F[B + 12] - F[A + 12]) * w) * unit,
        y = o[a + 1] * r,
        z = o[a + 2] * r,
        nx = o[a + 3] * 0.3,
        nz = o[a + 5];
      let ny = o[a + 4];
      if (nx * nx + ny * ny + nz * nz < 1e-6) ny = 1; // 가시 끝에 방향이 없는 점이 있어 검게 튀었다

      for (let d = 0; d < 3; d++) {
        const N1 = F[A + 3 + d] + (F[B + 3 + d] - F[A + 3 + d]) * w,
          B1 = F[A + 6 + d] + (F[B + 6 + d] - F[A + 6 + d]) * w;
        pos[k + d] = F[A + d] + (F[B + d] - F[A + d]) * w + N1 * y + B1 * z;
        nor[k + d] = F[A + 9 + d] * nx + N1 * ny + B1 * nz;
      }
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  }
}
export async function makeFx(scene, path) {
  const { available, stages } = scene.userData;
  const claw = stages.has(30),
    stone = claw && available('Boulder'),
    point = stages.has(31),
    rose = stages.has(32);
  const hasStep = (step) =>
    step === 1 ? claw : step === 2 ? stone : step === 3 || step === 4 ? point : rose;
  const k = kit(scene, { strands: 340, ribbons: 300, arms: 130, sparks: 700, fog: 900, rings: 30 }),
    { group, strands, ribbons, arms, sparks, fog, spray } = k;
  await Promise.all([
    stone && k.load('Boulder', 1),
    point && k.load('BloodDrill', 1),
    rose && k.load('BloodRose', 11),
  ]);
  k.pool.BloodRose?.forEach((m) =>
    m.container.traverse((o) => {
      if (o.isMesh)
        for (const q of [].concat(o.material)) {
          q.color?.multiplyScalar(2.6);
          q.emissive?.setRGB(0.075, 0.002, 0.004);
          q.emissiveIntensity = 1;
        }
    })
  );
  // 얇은 면의 가장자리에서 값이 튀어 희거나 검은 조각이 되던 것을 막는다
  const mend = (m, a, b) => {
    const t = m.mesh.material;
    if (!t.fragmentShader.includes(a)) throw Error('셰이더가 바뀜: ' + a);
    t.fragmentShader = t.fragmentShader.replace(a, b);
    t.needsUpdate = true;
  };
  mend(ribbons, 'float a=1.-e*e;', 'float a=clamp(1.-e*e,0.,1.);');
  mend(
    strands,
    'N=normalize(n),D=normalize(e),A=normalize(t);',
    'N=normalize(n+1e-6),D=normalize(e),A=normalize(t+vec3(1e-6,2e-6,1e-6));'
  );
  mend(
    strands,
    'gl_FragColor=vec4(c,1.);',
    'if(!(dot(c,c)<400.))c=vec3(.12,.001,.003);gl_FragColor=vec4(c,1.);'
  );
  let eyeP = V(),
    body = V(),
    look = V(),
    reach = 1,
    px = 0.002;
  const clearOf = (p) => {
    const x = p.x - eyeP.x,
      y = p.y - eyeP.y,
      w = p.z - eyeP.z,
      z = x * look.x + y * look.y + w * look.z,
      q = ease((z - 1.6) / 1.5);
    if (z > reach - 0.55) return q;
    const d = Math.sqrt(Math.max(0, x * x + y * y + w * w - z * z)),
      n = clamp(z / reach);
    return q * ease((d - 0.55 * n - 0.12) / (0.55 * n + 0.1));
  };
  let roomy = 0;
  const room = (p) => {
    if (!roomy) return 1;
    const x = p.x - eyeP.x,
      y = p.y - eyeP.y,
      w = p.z - eyeP.z,
      z = x * look.x + y * look.y + w * look.z,
      d = Math.sqrt(Math.max(0, x * x + y * y + w * w - z * z));
    if (d > 1.25) return 1;
    return 1 - roomy * (1 - ease((d - 0.7) / 0.55));
  };
  const arms0 = arms.add.bind(arms),
    ribbons0 = ribbons.add.bind(ribbons),
    strands0 = strands.add.bind(strands),
    fog0 = fog.add.bind(fog),
    bit0 = bit,
    petal0 = petal;
  arms.add = (p, w, a, ...o) =>
    arms0(p, w, (u, x) => 0.6 * a(u) * clearOf(x) * room(x), ...o, true);
  ribbons.add = (p, w, c, a) => {
    const thin = (x) => px * x.distanceTo(eyeP);
    ribbons0(
      p,
      (u, x) => Math.max(w(u), thin(x)),
      c,
      (u, x) => a(u) * clearOf(x) * Math.min(1, w(u) / thin(x)),
      true
    );
  };
  strands.add = (p, w, ...o) => strands0(p, (u) => w(u) * clearOf(p(u)) ** 0.7, ...o);
  fog.add = (p, s, a, ...o) => {
    const c = clearOf(p) * room(p);
    if (c > 0.02) fog0(p, s, a * c, ...o);
  };
  const drop = (g, n, p, q, x, y, z) => {
      const c = clearOf(p) * room(p);
      if (c > 0.05) bit0(g, n, p, q, x * c, y * c, z * c);
    },
    leaf = (g, p, s, w, a) => {
      const c = clearOf(p) * room(p);
      if (c > 0.05) petal0(g, p, s, w * c, a);
    };
  const vines = new QuickVines(group, rose || stone ? 13 : 0, 0x2a0305),
    stains = Array.from({ length: 7 }, () => new Stain(group, 0)),
    burst = new Stain(group, 1);
  // 다 자란 덩굴은 모양을 그대로 두고 자리만 떨게 해 다시 계산하지 않는다
  const vine0 = vines.add.bind(vines);
  vines.add = (...a) => {
    const m = vines.list[vines.n];
    if (m) {
      m.userData.key = -1;
      m.position.set(0, 0, 0);
    }
    vine0(...a);
  };
  // 바위 조각: 바위와 같은 색의 모난 돌
  const g0 = new T.IcosahedronGeometry(1, 1),
    gp = g0.attributes.position;
  for (let i = 0; i < gp.count; i++) {
    const s =
        Math.round(gp.getX(i) * 50) * 3 +
        Math.round(gp.getY(i) * 50) * 7 +
        Math.round(gp.getZ(i) * 50) * 13,
      m = 0.72 + 0.5 * rnd(s);
    gp.setXYZ(i, gp.getX(i) * m, gp.getY(i) * m * 0.8, gp.getZ(i) * m);
  }
  g0.computeVertexNormals();
  const chunks = new T.InstancedMesh(
      g0,
      new T.MeshStandardMaterial({ color: 0x4b4540, roughness: 0.95, flatShading: true }),
      170
    ),
    mtx = new T.Matrix4(),
    eu = new T.Euler();
  chunks.frustumCulled = false;
  chunks.count = 0;
  group.add(localMesh(scene, chunks));
  const chunk = (p, s, a, b) => {
    s *= clearOf(p);
    if (chunks.count >= 170 || s < 0.004) return;
    mtx.compose(p, new T.Quaternion().setFromEuler(eu.set(a, b, a * 0.7)), V(s, s * 0.85, s * 1.1));
    chunks.setMatrixAt(chunks.count++, mtx);
    chunks.instanceMatrix.needsUpdate = true;
  };
  const eye = (cam, p, d) =>
    p.clone().addScaledVector(cam.getWorldPosition(V()).sub(p).normalize(), d);
  const glowLine = (p, w, a, core = 0.28) => {
    ribbons.add(
      p,
      (u) => w * hump(u * 0.96 + 0.02) ** 0.6,
      RED,
      () => a
    );
    ribbons.add(
      p,
      (u) => w * core * hump(u * 0.96 + 0.02) ** 0.6,
      WHITE,
      () => a * 0.9
    );
  };
  // 맞은 자리 뒤로 팟 터졌다가 안개로 흩어지는 피(원거리 1~5타와 같은 규칙)
  function pierce(f, h, o, dir, size, seed, n = 22) {
    const t = f - h;
    if (t < 0 || t > 24) return;
    const d = dir.clone().normalize(),
      s = d.clone().cross(UP).normalize(),
      u = s.clone().cross(d);
    if (t < 9)
      for (let j = 0; j < n; j++) {
        const q = seed + j * 37,
          a = j * 2.39996,
          sp = 0.15 + 0.55 * rnd(q),
          far = size * (0.6 + 0.7 * rnd(q + 1)),
          w = d
            .clone()
            .addScaledVector(s, Math.cos(a) * sp)
            .addScaledVector(u, Math.sin(a) * sp)
            .normalize(),
          hi = far * (1 - Math.exp(-0.75 * (t + 0.3))),
          lo = far * clamp((t - 1) / 7) ** 0.8;
        if (hi - lo < 0.04) continue;
        strands.add(
          (v) => o.clone().addScaledVector(w, lo + (hi - lo) * v),
          (v) =>
            (0.008 + 0.022 * rnd(q + 2) ** 1.6) *
            size ** 0.5 *
            (1 - t / 9) *
            Math.min(1, v * 3) *
            clamp((1 - v) / 0.06) ** 0.5,
          j
        );
        if (j % 2)
          drop(
            group,
            'drop',
            o.clone().addScaledVector(w, hi * 1.05),
            along(w),
            0.07 * size * (1 - t / 9),
            0.028 * size * (1 - t / 9),
            0.028 * size * (1 - t / 9)
          );
      }
    for (let j = 0; j < 26; j++) {
      const q = seed + 900 + j * 19,
        x = (t - 0.8 - 2 * rnd(q)) / (13 + 8 * rnd(q + 1));
      if (x <= 0 || x >= 1) continue;
      const a = j * 2.39996,
        o1 = 1 - (1 - x) ** 2.4,
        w = d
          .clone()
          .addScaledVector(s, Math.cos(a) * 0.6 * rnd(q + 2))
          .addScaledVector(u, Math.sin(a) * 0.6 * rnd(q + 2));
      fog.add(
        o
          .clone()
          .addScaledVector(w, size * (0.35 + 0.8 * rnd(q + 3)) * o1)
          .add(V(0, 0.1 * o1, 0)),
        (0.2 + 0.22 * rnd(q + 4)) * (0.7 + 1.3 * o1) * size,
        0.26 * ease(x * 6) * (1 - ease(x)),
        rnd(q + 5),
        x * 1.6
      );
    }
  }
  const ring = (c, ax, r, w, a, col = HOT) => {
    const s = (Math.abs(ax.y) > 0.9 ? X : UP).clone().cross(ax).normalize(),
      u = ax.clone().cross(s);
    ribbons.add(
      (v) =>
        c
          .clone()
          .addScaledVector(s, Math.cos(v * 2 * PI) * r)
          .addScaledVector(u, Math.sin(v * 2 * PI) * r),
      () => w,
      col,
      (v) => a * (0.55 + 0.45 * Math.sin(v * 2 * PI * 3 + r * 9))
    );
  };
  const boomChunks = (f, h, o, n, size, far, seed, life = 26) => {
    const t = f - h;
    if (t < 0 || t > life) return;
    for (let i = 0; i < n; i++) {
      const q = seed + i * 23,
        a = i * 2.39996,
        el = (-5 + 75 * rnd(q)) * R,
        v = far * (0.35 + 0.8 * rnd(q + 1)),
        d = 1 - Math.exp(-0.13 * t),
        p = o
          .clone()
          .add(
            V(
              Math.sin(a) * Math.cos(el) * v * d,
              Math.sin(el) * v * d * 0.8 - 0.0052 * t * t,
              Math.cos(a) * Math.cos(el) * v * d
            )
          ),
        s = size * (0.25 + 0.9 * rnd(q + 2) ** 2) * (1 - ease((t - life * 0.6) / (life * 0.4)));
      p.y = Math.max(s * 0.5, p.y);
      chunk(p, s, t * (0.15 + 0.3 * rnd(q + 3)) * (p.y > s * 0.6 ? 1 : 0.6) + q, q + t * 0.2);
    }
  };

  // ── 1타: 안개 고양이 ──
  const beast = claw ? new MistCat(group) : null;
  const swing = (f) => clamp((f - 24.2) / 3.8) ** 1.5;
  // The authored take is expressed around a foe at z=5. Keep the hand,
  // trailing particles and impact inside a common, seekable frame of reference.
  let contact;
  const aim = (x, y, z) => V(contact.target.x + x, y, contact.target.z + z - 5);
  const ground = (p, x, y, z) => V(p.x + x, y, p.z + z);
  const drillPoint = () => contact.drill.center.clone();
  const landed = (x, y, z) =>
    contact.landing ? ground(contact.landing, x, y, z - 4.7) : V(x, y, z);
  const wayAt = (f) => {
    const b = V(...rockWay(Math.min(f, ROCK)));
    if (!contact.landing || f <= 62.2) return b;
    return b.addScaledVector(contact.landing.clone().sub(V(0, 1.25, 4.45)), tw(f, 62.2, ROCK));
  };
  let z0 = 0.3,
    lift = 0,
    mx = 0;
  const pawAt = (sd, t, o = 0) => {
    const c = Math.cos((t * PI) / 2),
      s = Math.sin((t * PI) / 2);
    return V(
      mx * (1 - s) +
        contact.target.x * s +
        sd * (0.42 + 1.95 * c ** 0.9 + 0.55 * Math.sin(PI * t) + o * 0.34 * (1 - 0.72 * t ** 3)),
      0.1 + (3.05 + lift) * c + o * 0.1 * c,
      z0 + (contact.target.z - 0.15 - z0) * s - 0.12 * Math.abs(o)
    );
  };
  function cat(f, cam) {
    const up = tw(f, 5, 13),
      off = 1 - tw(f, 31, 41),
      on = up * off,
      t = swing(f),
      m = path.at(f, 'mid');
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
      beast.set(beast.body, f, vis, look, reach);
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
        fog.add(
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
        arms.add(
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
        fog.add(
          V(m.x + Math.sin(a) * r, y, m.z + Math.cos(a) * r * 0.8 - 0.35),
          0.36 + 0.34 * rnd(q + 2),
          0.24 * on * (1 - 0.85 * front * clamp((y - 0.5) / 0.3)),
          rnd(q + 3),
          f * 0.03
        );
      }
      for (let j = 0; j < 6; j++) {
        const r = 0.9 + 0.42 * j;
        arms.add(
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
          ribbons.add(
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
        beast.arm(sd < 0 ? 0 : 1, (u) => bez(S, K, P, u), f, on * pa, look, reach);
        for (let j = 0; j < 2; j++)
          arms.add(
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
          fog.add(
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
          fog.add(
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
          strands.add(
            at,
            (u) => 0.052 * (1 - u) ** 0.7 * clamp(u * 6) ** 0.5 * off * (1 - tw(f, 31, 36)),
            j
          );
          ribbons.add(
            at,
            (u) => 0.05 * (1 - u * 0.8) * clamp(u * 5),
            RED,
            () => 0.9 * on * pa
          );
          ribbons.add(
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
            glowLine(at, w, a, 0.34);
            scene.topCurve?.('claw', at, a);
            strands.add(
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
              if (i % 3) spray(p, w2);
              else drop(group, 'drop', p, along(V(-sd * 0.3, -1, 0.6)), w2 * 5, w2 * 1.8, w2 * 1.8);
            }
          }
    }
    // 닿는 순간
    const h = f - HIT1;
    if (h >= -0.2 && h < 26) {
      for (const sd of [-1, 1]) {
        const g = aim(sd * 0.45, 0.05, 4.75);
        if (h < 13)
          for (let j = 0; j < 7; j++) {
            const an = sd * 0.5 + j * 0.9 - 2.7,
              L = (0.9 + 1.1 * rnd(j * 7 + sd)) * (1 - Math.exp(-0.5 * (h + 0.4)));
            arms.add(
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
        k.star(eye(cam, aim(sd * 0.34, 1.15, 4.75), 0.55), h, 0.4, cam, sd * 0.35, 12, 3);
        k.throwBlood(
          aim(sd * 0.3, 1.0, 4.85),
          h + 0.4,
          2000 + sd * 300,
          14,
          (j, q) =>
            V(-sd * (0.02 + 0.09 * rnd(q + 5)), -0.03 + 0.1 * rnd(q + 6), 0.02 + 0.08 * rnd(q + 7)),
          { life: 14, wide: 0.018, tail: 4 }
        );
      }
      pierce(f, HIT1, aim(0, 1.15, 5.2), V(0, 0.08, 1), 1.5, 2700, 26);
      if (h < 8) {
        sparks.add(aim(0, 0.9, 4.7), [2.6, 0.5, 0.35], 1.6 * (1 - h / 8), 0.6 * Math.exp(-h / 2.5));
      }
      for (let j = 0; j < 60; j++) {
        const q = j * 19 + 3300,
          x = (h - 1.5 * rnd(q)) / (13 + 9 * rnd(q + 1));
        if (x <= 0 || x >= 1) continue;
        const an = j * 2.39996,
          r = (0.4 + 1.9 * Math.sqrt(rnd(q + 2))) * (1 - (1 - x) ** 2.2);
        fog.add(
          aim(Math.sin(an) * r * 1.2, 0.14 + 0.35 * rnd(q + 3) + 0.15 * x, 4.5 + Math.cos(an) * r),
          0.34 + 0.5 * x,
          0.24 * ease(x * 6) * (1 - ease(x)),
          rnd(q + 4),
          x * 1.5
        );
      }
    }
    burst.show(
      V(0, 0, 4.6),
      1.7,
      0,
      clamp(1 - Math.exp(-0.6 * (h + 0.2))),
      h < 0 ? 0 : 0.75 * (1 - tw(f, 46, 60))
    );
  }

  // ── 2타: 바위 ──
  const RX = 1.12,
    RY = 0.88,
    RZ = 0.98,
    rockQ = (f) =>
      new T.Quaternion().setFromEuler(
        new T.Euler(
          0.1 + tw(f, 54, 68) * 4.4,
          0.5 + tw(f, 54, 68) * 1.1,
          0.08 + tw(f, 57, 68) * 1.5
        )
      );
  function rock(f, cam) {
    if (f < 43 || f > 100) return;
    const p = wayAt(f),
      q = rockQ(f),
      live = f < BOOM,
      grip = path.at(f, 'LeftHand'),
      hold = f < 66.5;
    if (f >= ROCK && live) p.add(V(0.035 * Math.sin(f * 5), 0.03 * Math.sin(f * 6.3), 0));
    const G = V(...at2(PIT));
    if (live && f > 43) {
      const m = k.model('Boulder', p, q, 1.56, 0, f);
      // 감은 덩굴과 손까지 이어진 줄기
      const surf = (d) =>
        V(d.x * RX, d.y * RY, d.z * RZ)
          .multiplyScalar(0.95)
          .applyQuaternion(q)
          .add(p);
      [
        [0.25, 1, 0.15],
        [0.9, 0.45, -0.2],
        [-0.35, 0.6, 0.9],
        [0.1, -0.35, 1],
      ].forEach((n, j) => {
        const N = V(...n).normalize(),
          a = N.clone()
            .cross(V(0.3, 0.2, 1))
            .normalize(),
          b = N.clone().cross(a),
          gr = tw(f, 45.3 + j * 0.4, 49.3 + j * 0.4);
        if (gr < 0.02) return;
        vines.add(
          (u) => {
            const an = u * (1.86 * PI) + j * 1.4;
            return surf(
              a
                .clone()
                .multiplyScalar(Math.cos(an))
                .addScaledVector(b, Math.sin(an))
                .addScaledVector(N, 0.1 * Math.sin(an * 3 + j))
                .normalize()
            );
          },
          (u) => 0.062 * clamp((gr * 1.06 - u) / 0.05) ** 0.7,
          100
        );
      });
      const reach = tw(f, 43.2, 46.6),
        free = clamp((f - 66) / 3.2);
      if (free < 1)
        for (let j = 0; j < 5; j++) {
          const d = [
              [-0.5, 0.25, 0.75],
              [-0.3, 0.75, 0.5],
              [-0.75, -0.1, 0.4],
              [-0.1, 0.45, 0.95],
              [-0.35, -0.35, 0.8],
            ][j],
            to = surf(
              V(...d)
                .normalize()
                .applyQuaternion((f < 54 ? q.clone() : rockQ(54)).invert())
            ),
            from = grip.clone().add(V(0, -0.01, 0.02)),
            len = from.distanceTo(to),
            sag = (f < 54 ? 0.36 : 0.16) * (1 - ((0.3 * j) % 2)) + 0.05 * j,
            a1 = lerp(from, to, 0.35).add(
              V(
                0.16 * Math.sin(j * 2.1 + f * 0.25),
                -sag * (j % 2 ? 1 : -0.25),
                0.16 * Math.cos(j * 1.7 + f * 0.2)
              )
            ),
            b1 = lerp(from, to, 0.72).add(
              V(
                0.14 * Math.sin(j * 1.3 - f * 0.2),
                sag * (j % 2 ? -0.2 : 0.6),
                0.1 * Math.cos(j * 2.7)
              )
            );
          vines.add(
            (u) => {
              const c = 1 - u;
              return from
                .clone()
                .multiplyScalar(c ** 3)
                .addScaledVector(a1, 3 * c * c * u)
                .addScaledVector(b1, 3 * c * u * u)
                .addScaledVector(to, u ** 3);
            },
            (u) =>
              (0.036 - 0.01 * u) *
              clamp((reach * 1.06 - u) / 0.06) ** 0.7 *
              clamp((u - free * 1.1) / 0.06 + (free > 0 ? 0 : 1)) ** 0.7,
            72
          );
        }
    }
    // 땅이 갈라지고 뽑힌 자리의 돌
    if (f > 44 && f < 84) {
      const w = 1 - tw(f, 74, 84);
      for (let i = 0; i < 34; i++) {
        const s = i * 17 + 40,
          a = i * 2.39996,
          r = 1.02 + 0.62 * rnd(s),
          b = 44.5 + 3.2 * rnd(s + 1),
          x = clamp((f - b) / 6);
        if (x <= 0) continue;
        chunk(
          G.clone().add(
            V(
              Math.sin(a) * (r - 0.15 + 0.15 * x),
              0.03 + 0.26 * Math.sin(PI * x) * rnd(s + 2),
              Math.cos(a) * r * 0.9
            )
          ),
          (0.05 + 0.13 * rnd(s + 3) ** 1.6) * w,
          s + x * 2,
          s * 1.3
        );
      }
    }
    boomChunks(f, 54.4, G.clone().add(V(0, 0.3, 0)), 18, 0.1, 1.5, 5200, 18);
    if (f > 44 && f < 66)
      for (let j = 0; j < 40; j++) {
        const s = j * 19 + 5400,
          b = (j % 2 ? 44.5 : 54.2) + 2 * rnd(s),
          x = (f - b) / (10 + 7 * rnd(s + 1));
        if (x <= 0 || x >= 1) continue;
        const a = j * 2.39996,
          r = 0.7 + 1.0 * (1 - (1 - x) ** 2);
        fog.add(
          G.clone().add(V(Math.sin(a) * r, 0.12 + 0.45 * x * rnd(s + 2), Math.cos(a) * r)),
          0.32 + 0.45 * x,
          0.22 * ease(x * 5) * (1 - ease(x)),
          rnd(s + 3),
          x * 1.4
        );
      }
    // 지나온 길: 흰 바람과 피
    for (const [t0, t1] of [
      [53.4, 60.4],
      [62.6, ROCK],
    ])
      if (f > t0 && f < t1 + 7) {
        const hi = Math.min(t1, f),
          lo = Math.max(t0, f - 9),
          fade =
            (1 - tw(f, t1 - 0.5, t1 + (t1 === ROCK ? 7 : 3.5))) *
            tw(f, t0, t0 + 1.6) *
            (t1 === ROCK ? 1 : 0.45);
        if (hi - lo > 0.3) {
          const pt = (u) => wayAt(lo + (hi - lo) * u);
          for (let j = 0; j < 16; j++) {
            const s = j * 31 + 6000,
              a = j * 2.39996,
              r = 0.55 + 0.62 * rnd(s);
            ribbons.add(
              (u) => {
                const c = pt(u),
                  b = wayAt(lo + (hi - lo) * u + 0.3)
                    .sub(c)
                    .normalize(),
                  sd = X.clone().addScaledVector(b, -b.x).normalize(),
                  up = b.clone().cross(sd),
                  an = a + u * 1.6 - f * 0.12;
                return c
                  .addScaledVector(sd, Math.cos(an) * r)
                  .addScaledVector(up, Math.sin(an) * r);
              },
              (u) => (j % 3 ? 0.028 : 0.055) * u ** 0.6 * hump(u * 0.92 + 0.04) ** 0.3,
              j % 3 === 0 ? [0.62, 0.52, 0.56] : j % 3 === 1 ? RED : [1.0, 0.78, 0.76],
              (u) => 0.62 * fade * u * hump(u * 0.94 + 0.03)
            );
          }
          for (let j = 0; j < 5; j++)
            arms.add(
              (u) => pt(u).add(V((j - 2) * 0.3, 0.25 * Math.sin(j * 2 + u * 3), 0)),
              (u) => 0.3 * (0.3 + 0.7 * u),
              (u) => 0.75 * fade * u * hump(u * 0.92 + 0.04),
              0,
              1,
              6,
              j * 3 + 120
            );
          for (let i = 0; i < 26; i++) {
            const s = i * 13 + 6300,
              u = rnd(s),
              c = pt(u);
            c.add(V((rnd(s + 1) - 0.5) * 1.5, (rnd(s + 2) - 0.5) * 1.5, (rnd(s + 3) - 0.5) * 1.2));
            if (i % 2) chunk(c, 0.035 + 0.05 * rnd(s + 4), f * 0.4 + s, s);
            else spray(c, 0.014 + 0.022 * rnd(s + 4) ** 2);
          }
        }
      }
    // 직격과 폭발
    const E1 = eye(cam, landed(0, 1.25, 4.5), 1.35),
      h = f - ROCK,
      t = f - BOOM;
    k.star(E1, h, 0.42, cam, 0.2, 7, 2);
    boomChunks(f, ROCK, landed(0, 0.9, 4.7), 16, 0.09, 1.6, 6600, 14);
    if (h >= 0 && h < 9) {
      ring(
        landed(0, 1.2, 4.7),
        V(0, 0, 1),
        0.7 + 1.5 * (1 - Math.exp(-0.4 * h)),
        0.05 * (1 - h / 9),
        0.9 * (1 - h / 9)
      );
      sparks.add(landed(0, 1.2, 4.3), [2.4, 0.6, 0.5], 2.2, 0.35 * (1 - h / 9));
    }
    boomChunks(f, BOOM, landed(0, 1.15, 4.7), 64, 0.24, 3.4, 7000, 26);
    if (t >= 0 && t < 24) {
      const O = landed(0, 1.15, 4.7);
      k.star(eye(cam, O, 0.8), t, 0.74, cam, 0.12, 12, 3);
      sparks.add(O, [3, 0.7, 0.5], 3.4, 0.65 * Math.exp(-t / 2.2));
      if (t < 12)
        for (let j = 0; j < 44; j++) {
          const s = j * 37 + 7600,
            an = j * 2.39996,
            el = (-6 + 76 * rnd(s)) * R,
            far = 3.0 * (0.5 + 0.5 * rnd(s + 1)),
            d = V(Math.sin(an) * Math.cos(el), Math.sin(el), Math.cos(an) * Math.cos(el)),
            hi = far * (1 - Math.exp(-0.45 * (t + 0.4))),
            lo = far * clamp((t - 0.6) / 11) ** 0.8;
          if (hi - lo < 0.05) continue;
          strands.add(
            (u) => {
              const x = lo + (hi - lo) * u;
              return O.clone()
                .addScaledVector(d, x)
                .add(V(0, -0.02 * x * x * (1 + 0.1 * t), 0));
            },
            (u) =>
              (0.012 + 0.034 * rnd(s + 2) ** 1.7) *
              (1 - t / 12) *
              Math.min(1, u * 2.5) *
              clamp((1 - u) / 0.05) ** 0.5,
            j
          );
        }
      const rr = 3 * (1 - Math.exp(-0.34 * (t + 0.4))),
        rk = 1 - ease(t / 11);
      if (rk > 0.02) {
        ring(landed(0, 0.06, 4.7), UP, rr, 0.07 * rk, 0.95 * rk);
        for (let j = 0; j < 7; j++)
          arms.add(
            (u) => {
              const an = j * 0.9 + u * 1.25;
              return landed(
                Math.sin(an) * rr,
                0.18 + 0.1 * Math.sin(an * 3),
                4.7 + Math.cos(an) * rr
              );
            },
            () => 0.24,
            (u) => 1.0 * rk * hump(u),
            0,
            1,
            rr * 1.2,
            j * 2 + 140
          );
      }
      for (let j = 0; j < 120; j++) {
        const s = j * 19 + 7900,
          x = (t - 2 * rnd(s)) / (14 + 10 * rnd(s + 1));
        if (x <= 0 || x >= 1) continue;
        const an = j * 2.39996,
          el = 0.95 * rnd(s + 2),
          r = (0.4 + 2.5 * Math.sqrt(rnd(s + 3))) * (1 - (1 - x) ** 2.4);
        fog.add(
          landed(
            Math.sin(an) * r * Math.cos(el),
            0.2 + Math.sin(el) * r * 0.8 + 0.2 * x,
            4.7 + Math.cos(an) * r * Math.cos(el)
          ),
          (0.34 + 0.34 * rnd(s + 4)) * (0.7 + 1.2 * x),
          0.3 * ease(x * 7) * (1 - ease(x)),
          rnd(s + 5),
          x * 1.6
        );
      }
    }
    // 몸을 도는 가는 핏줄(콘티 3·4컷)
    const au = tw(f, 44, 49) * (1 - tw(f, 72, 78)),
      c = path.at(f, 'Hips');
    if (au > 0.01)
      for (let j = 0; j < 13; j++) {
        const s = j * 29 + 8200,
          a0 = j * 2.39996 + f * 0.09 * (j % 2 ? 1 : -1),
          r = 0.62 + 0.6 * rnd(s),
          y = 0.25 + 1.45 * rnd(s + 1),
          L = 2.4 + 1.6 * rnd(s + 2);
        ribbons.add(
          (u) => {
            const an = a0 + u * L;
            return V(
              c.x + Math.sin(an) * r * (1 + 0.2 * Math.sin(u * 5 + j)),
              y + 0.24 * Math.sin(an * 1.7 + j) + 0.12 * u,
              c.z + Math.cos(an) * r
            );
          },
          (u) => (j % 3 ? 0.012 : 0.022) * hump(u),
          j % 3 ? RED : HOT,
          (u) => {
            const an = a0 + u * L;
            return (
              0.85 *
              au *
              hump(u) *
              (1 - 0.8 * Math.max(0, Math.sin(an + 0.4)) * clamp((y - 0.9) / 0.3))
            );
          }
        );
        if (j < 5)
          arms.add(
            (u) => {
              const an = a0 * 0.7 + u * L;
              return V(
                c.x + Math.sin(an) * r * 1.1,
                y * 0.8 + 0.2 * Math.sin(an * 2),
                c.z + Math.cos(an) * r * 1.1
              );
            },
            () => 0.15,
            (u) => 0.55 * au * hump(u),
            0,
            1,
            3,
            j * 3 + 160
          );
      }
  }

  // ── 드릴이 맞는 순간 ── 섬광 → 도는 방향으로 휘감는 칼날빛 → 갈려 튀는 불꽃 → 적 뒤로 소용돌이치며 뚫고 나오는 피. 마지막 타는 드릴이 소용돌이 꽃으로 터진다
  function grind(f, d, s, u) {
    const O = drillPoint(),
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
        ribbons.add(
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
        sparks.add(
          pt(-0.42, 0, 0),
          [3.0, 1.25, 0.95],
          (last ? 3.4 : 2.3) * (0.55 + 0.45 * w),
          w * (last ? 1 : 0.85)
        );
        sparks.add(pt(-0.42, 0, 0), [3.2, 2.7, 2.3], (last ? 1.7 : 1.1) * (0.6 + 0.4 * w), w);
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
          ribbons.add(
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
          glowLine(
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
          arms.add(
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
          strands.add(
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
            drop(
              group,
              'drop',
              p,
              along(pt(0.35 + x + 0.3, a - 0.12, r * 1.2).sub(p)),
              0.13 * sz,
              0.032 * sz,
              0.032 * sz
            );
          else spray(p, 0.026 * sz);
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
          glowLine(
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
          arms.add(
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
            ring(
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
          ring(
            ground(O, 0, 0.05, 0),
            UP,
            0.4 + 2.9 * (1 - (1 - x) ** 2.6),
            0.085 * (1 - x),
            1 - x,
            HOT
          );
          for (let j = 0; j < 8; j++)
            arms.add(
              (v) => {
                const a = j * 0.785 + v * 1.2 + t * 0.05,
                  r = 0.4 + 2.8 * (1 - (1 - x) ** 2.6);
                return ground(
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
        fog.add(
          pt(-0.4 + 2.0 * rnd(q + 3) * (1 - (1 - x) ** 2), a, r).add(V(0, 0.12 * x, 0)),
          (0.3 + 0.34 * rnd(q + 4)) * (0.7 + 1.3 * x),
          0.3 * ease(x * 7) * (1 - ease(x)),
          rnd(q + 5),
          x * 1.6
        );
      }
    }
    burst.show(
      ground(O, 0, 0, 0),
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
    const dir1 = contact.drill.axis.clone(),
      side1 = UP.clone().cross(dir1).normalize(),
      back = tw(f, 101, 104.5),
      c0 = at3(-0.8 - 0.1 * back, 2.12 + 0.06 * back, -0.62 - 0.3 * back * (1 - go)),
      c1 = drillPoint(),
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
      const m = k.model('BloodDrill', C, q, s, 0, f);
      if (m)
        m.container.scale.set(s * fat ** 0.7 * 1.05, s * (1 - 0.25 * end), s * fat ** 0.7 * 1.05);
    }
    // 겉을 감고 도는 핏줄기와 빛줄
    const spin = f * (0.55 + 0.6 * tw(f, 103, 108)),
      big = 1 + 0.55 * go;
    if (fat > 0.03) {
      for (let j = 0; j < 7; j++)
        strands.add(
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
        ribbons.add(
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
        arms.add(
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
        arms.add(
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
        ribbons.add(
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
        arms.add(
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
        fog.add(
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
          strands.add(
            (u) => P0(lo + (hi - lo) * u),
            (u) => (0.006 + 0.01 * rnd(s2 + 2)) * hump(u * 0.94 + 0.03) * suck,
            j
          );
      }
      // 발밑에서 어깨 위로 오르는 기운(콘티 1컷)
      for (let j = 0; j < 6; j++) {
        const a = -2.2 + j * 0.85,
          r = 0.55 + 0.2 * (j % 2);
        arms.add(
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
        fog.add(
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
        arms.add(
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
        ribbons.add(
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
        strands.add(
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
        fog.add(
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
          drop(group, 'drop', p, along(V(0, -0.1, 1)), 0.1 * way, 0.022 * way, 0.022 * way);
        else spray(p, (0.01 + 0.018 * rnd(s2 + 2) ** 2) * way);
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
      ring(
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
        ribbons.add(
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
        fog.add(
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
      const P = drillPoint().addScaledVector(dir1, -0.38);
      k.star(
        eye(cam, P, 0.7),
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
        ring(
          on(0.12 + 0.3 * j + 0.1 * i).addScaledVector(D, 0.5 * x),
          D,
          (0.62 - 0.15 * j) * (1 + 1.25 * (1 - (1 - x) ** 2)),
          0.045 * (1 - x),
          0.95 * (1 - x),
          j ? HOT : WHITE
        );
      }
      pierce(
        f,
        h,
        drillPoint().addScaledVector(dir1, 0.35),
        dir1.clone().setY(0.04),
        [1.9, 1.3, 1.4, 2.4][i],
        10800 + i * 500,
        [26, 14, 14, 34][i]
      );
    });
    if (f >= DRILL[0] - 1) grind(f, dir1, side1, dir1.clone().cross(side1));
    boomChunks(f, DRILL[0], ground(c1, 0, 0.15, 0.4), 16, 0.1, 1.7, 12500, 20);
    boomChunks(f, DRILL[3], ground(c1, 0, 0.15, 0.6), 12, 0.08, 1.5, 12700, 18);
    // 드릴이 풀려 흩어지는 피
    if (f > 117 && f < 136)
      for (let j = 0; j < 60; j++) {
        const s2 = j * 19 + 13000,
          x = (f - 117 - 3 * rnd(s2)) / (10 + 7 * rnd(s2 + 1));
        if (x <= 0 || x >= 1) continue;
        const u = rnd(s2 + 2),
          a = j * 2.39996 + x * 1.8;
        fog.add(
          rad(
            drillPoint().addScaledVector(dir1, -1.1 + 2.7 * u),
            a,
            0.15 + (0.45 * (1 - u) + 0.55) * (1 - (1 - x) ** 2)
          ),
          0.26 + 0.42 * x,
          0.28 * ease(x * 6) * (1 - ease(x)),
          rnd(s2 + 3),
          x * 1.5
        );
        if (j % 2) {
          const p = rad(drillPoint().addScaledVector(dir1, -1.1 + 2.7 * u), a, 0.2 + 0.9 * x);
          p.y -= 0.5 * x * x;
          if (p.y > 0.02) spray(p, (0.008 + 0.014 * rnd(s2 + 4) ** 2) * (1 - x));
        }
      }
  }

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
    d4.set(contact.target.x - f4.x, 0, contact.target.z - f4.z);
    const n4 = Math.max(0.3, d4.length() / 5);
    s4.set(d4.z, 0, -d4.x).normalize();
    const on = tw(f, 130, 137) * (1 - tw(f, 166, 174)),
      c = path.at(f, 'Hips');
    if (on > 0.01) {
      for (let j = 0; j < 10; j++) {
        const a = PI * (0.42 + (1.16 * j) / 9),
          r = 0.34 + 0.16 * (j % 3),
          H = 1.5 + 0.7 * rnd(j * 7 + 2);
        arms.add(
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
        fog.add(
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
    stains.forEach((s, i) => {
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
      scene.topCurve?.('pool', (u) => pool(poolX(5.4 * head * u), 0, 5.4 * head * u), gone);
    if (f > 129.6 && gone > 0.01)
      for (let j = 0; j < 14; j++) {
        const s = j * 29 + 14600,
          L = 5.4 * head,
          w0 = (j - 6.5) * 0.085,
          z1 = Math.min(L, 0.6 + 5 * rnd(s)),
          l = 0.8 + 1.3 * rnd(s + 1);
        ribbons.add(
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
          arms.add(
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
        fog.add(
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
        O = aim(0, y0, 5);
      const g = 1 - (1 - clamp((t + 1.4) / 2.6)) ** 2.2,
        tail = end ? clamp((t - 2.6) / 7) ** 0.9 : clamp((t - 0.3) / 3.4) ** 0.9,
        al = end ? 1 - tw(t, 5.5, 11) : 1 - tw(t, 1.8, 4.2),
        closeup = end ? 1 : ease((O.distanceTo(eyeP) - L * 0.5 - 2.6) / 2),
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
            strands.add(
              (v) => bez(gd, mid, root, v * up),
              (v) => (0.05 - 0.022 * v) * q * go * (0.75 + 0.35 * Math.sin(v * 14 - f * 0.9 + j)),
              j + m
            );
            if (q > 0.3)
              strands.add(
                at,
                (v) => w0 * 0.42 * (0.3 + 0.7 * pull) * go * Math.min(1, v * 5) * (1 - v) ** 0.75,
                j + m + 3
              );
            if (q > 0.3)
              ribbons.add(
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
              if (z.y > 0.03) spray(z, (0.012 + 0.022 * rnd(s1 + 4)) * hump(x) * q * go);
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
        if (w > 0.001) scene.topCurve?.('cut', at, al);
        const bl = (v) => hump(v ** sk * 0.98 + 0.01) ** 1.15;
        ribbons.add(
          at,
          (v) => w * bl(v) * (0.45 + 0.55 * al),
          [1.15, 0.035, 0.045],
          () => al
        );
        if (cutIn > 0.02)
          ribbons.add(
            at,
            (v) => w * 0.3 * bl(v),
            WHITE,
            () => 0.9 * cutIn
          );
        strands.add(at, (v) => w * 0.34 * bl(v) * al, j + m);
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
            if (k0 % 3) spray(q, r);
            else drop(group, 'thrown', q, along(A), r * 6, r * 2, r * 1.4);
          }
      }
      const heal = 1 - tw(f, 167, 176),
        grow = clamp((t + 0.3) / 0.9);
      if (grow > 0 && heal > 0.02 && t >= -0.3)
        for (let j = 0; j < n; j++) {
          const c = j - (n - 1) / 2,
            ll = (end ? 1.25 : 0.8) * [0.8, 1, 0.95, 0.7][j % 4],
            K = 0.43;
          strands.add(
            (v) => {
              const x = (v * grow - 0.5) * ll,
                b0 = c * (end ? 0.15 : 0.115),
                side = x * Math.cos(tilt * R) - b0 * Math.sin(tilt * R),
                up = x * Math.sin(tilt * R) + b0 * Math.cos(tilt * R),
                an = side / K;
              return aim(0, Math.max(0.05, y0 - 0.12 + up), 5)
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
        pierce(
          f,
          h + late,
          aim(0, y0, 5.12),
          dir,
          end ? 2.5 : i === 4 ? 1.25 : 0.75,
          17800 + m * 500,
          end ? 26 : i === 4 ? 12 : 7
        );
        if (!end)
          k.star(
            eye(cam, aim(W.x * 0.12 * (m % 2 ? 1 : -1), y0 + 0.05, 5), 0.6),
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
            fog.add(q, 0.26 + 0.5 * x, 0.24 * ease(x * 6) * (1 - ease(x)), rnd(s + 5), x * 1.5);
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
          p0 = aim(Math.sin(a) * r, 0.02, 5 + Math.cos(a) * r),
          H = (i ? 1.2 : 0.7) + (i ? 2.3 : 1.3) * rnd(s + 1),
          x = (t + (i ? 1.5 : 4.5) - 2 * rnd(s + 2)) / 9;
        if (x <= 0 || x >= 1) continue;
        const hi = H * (1 - (1 - x) ** 2.2),
          lo = H * clamp((x - 0.35) / 0.65) ** 1.3;
        if (hi - lo < 0.04) continue;
        strands.add(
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
        k.star(eye(cam, aim(0, 1.2, 4.9), 0.6), t, 0.95, cam, 0.45, 14, 4);
        ring(
          aim(0, 0.05, 5),
          UP,
          3.4 * (1 - Math.exp(-0.45 * (t + 0.3))),
          0.06 * (1 - ease(t / 9)),
          0.7 * (1 - ease(t / 9)),
          RED
        );
        if (t < 8) sparks.add(aim(0, 1.3, 5), [2.8, 0.5, 0.4], 2.8, 0.36 * Math.exp(-t / 2.2));
      }
    });
  }

  // ── 5타의 큰 장미 ── 발밑에 장미 문양이 옅게 그려지고 → 아코를 가운데 두고 진짜 꽃잎으로 된 큰 장미가 피며 → 가시가 솟아 적까지 꿰뚫고 → 꽃잎 회오리가 감아 오른다
  const LAY = [
    [9, 0.7, 0.36, 76, 0.62],
    [12, 1.4, 0.6, 83, 0.68],
    [16, 2.25, 0.84, 88, 0.74],
  ]; // 겹마다 [장수, 길이, 반너비, 활짝 폈을 때 눕는 각도, 뿌리 반지름]
  // 꽃잎 한 장: 가운데가 오목하고 끝이 바깥으로 말린다. 뿌리는 어둡고 가장자리는 밝다
  const bigG = new T.PlaneGeometry(2, 1, 14, 18);
  {
    const P = bigG.attributes.position,
      C = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i),
        l = P.getY(i) + 0.5,
        w =
          Math.min(1, 0.16 + 1.18 * l ** 0.75) *
          Math.sqrt(Math.max(0, 1 - Math.max(0, (l - 0.62) / 0.38) ** 2.6)) *
          (1 + 0.035 * Math.sin(l * 17 + x * 3)),
        tip = l * (1 - 0.07 * Math.exp(-((x / 0.22) ** 2)) * l ** 6);
      P.setXYZ(
        i,
        x * w,
        tip * (1 - 0.1 * x * x * l),
        -0.2 * x * x * w -
          0.15 * l * l +
          0.13 * l ** 7 +
          0.035 * Math.sin(x * 8 + l * 5) * l * Math.abs(x)
      );
      const c =
        0.3 +
        0.55 * l ** 1.3 +
        0.45 * Math.max(0, Math.abs(x) - 0.72) * 2.2 * l -
        0.1 * Math.abs(Math.sin(x * 13)) * l * (1 - l);
      C[i * 3] = c;
      C[i * 3 + 1] = c * c * 0.55;
      C[i * 3 + 2] = c * c * 0.6;
    }
    bigG.setAttribute('color', new T.BufferAttribute(C, 3));
    bigG.computeVertexNormals();
  }
  const bigs = (rose ? LAY : []).flatMap(([n], k) =>
    Array.from({ length: n }, (_, j) => {
      const m = new T.Mesh(
        bigG,
        new T.MeshPhongMaterial({
          color: [0xc01524, 0xa80f1d, 0x920b18][k],
          emissive: 0x210103,
          specular: 0x6a2226,
          shininess: 24,
          side: T.DoubleSide,
          vertexColors: true,
          transparent: true,
        })
      );
      m.visible = false;
      m.frustumCulled = false;
      m.rotation.order = 'YXZ';
      m.userData = { k, j, n };
      group.add(m);
      return m;
    })
  );
  const hideRose = () => {
    for (const m of bigs) m.visible = false;
  };
  function bigRose(f, cam) {
    const t = f - ROSE;
    if (f < 184 || f > 258) return;
    // 바닥 문양: 다섯 장짜리 꽃 두 겹과 원이 한 획씩 옅게 그려진다
    const g = tw(f, 186, 202),
      on = 0.42 * g * (1 - tw(f, ROSE, ROSE + 4)),
      R1 = 2.15;
    if (on > 0.01) {
      for (let k = 0; k < 2; k++)
        ribbons.add(
          (u) => {
            const a = u * g * 2 * PI + (k * PI) / 5,
              r = R1 * (k ? 0.62 : 1) * (0.3 + 0.7 * Math.abs(Math.cos(2.5 * a)) ** 0.7);
            return V(Math.sin(a) * r, 0.035, Math.cos(a) * r);
          },
          () => 0.034,
          RED,
          () => on
        );
      ribbons.add(
        (u) => {
          const a = -u * g * 2 * PI;
          return V(Math.sin(a) * R1 * 1.12, 0.03, Math.cos(a) * R1 * 1.12);
        },
        () => 0.026,
        RED,
        () => on
      );
    }
    // 꽃잎이 바닥에서 말려 들며 모인다
    const suck = tw(f, 190, 197) * (1 - tw(f, ROSE - 1, ROSE + 1));
    if (suck > 0.01)
      for (let j = 0; j < 130; j++) {
        const s = j * 31 + 40400,
          x = (f * (0.045 + 0.03 * rnd(s + 1)) + rnd(s)) % 1,
          r = (3.6 + 0.8 * rnd(s + 2)) * (1 - x) ** 1.1 + 0.45,
          a = j * 2.39996 + x * 4.0,
          p = V(Math.sin(a) * r, 0.06 + (0.3 + 1.3 * rnd(s + 3)) * x * x, Math.cos(a) * r);
        leaf(group, p, s, (0.06 + 0.055 * rnd(s + 4)) * hump(x) ** 0.5 * suck, f * 0.16 + j);
      }
    if (t < 0) return;
    if (t < 5) {
      const w = (1 - t / 5) ** 1.6;
      sparks.add(V(0, 0.8, -0.25), [2.6, 0.4, 0.34], 2.0 * (0.5 + 0.5 * w), 0.16 * w);
    }
    // 꽃: 오므린 봉오리에서 겹겹이 벌어지고, 끝에는 낱장으로 풀려 흩어진다
    for (const m of bigs) {
      const { k, j, n } = m.userData,
        [, L, W, deg, r0] = LAY[k],
        late = ((j * 0.618) % 1) * 3,
        q = clamp((t - k * 0.45 + 0.6) / (4.6 + k * 1.3)),
        e = 1 - (1 - q) ** 3,
        out = tw(t, 13 + k * 1.5 + late, 20 + k * 1.6 + late),
        al = clamp((t - k * 0.5 + 1) / 1.2) * (1 - out);
      if (t > 32 || al < 0.02) continue;
      const a = (j * 2 * PI) / n + k * 0.37 + 0.05 * Math.sin(j * 5) + t * 0.01 * (k % 2 ? -1 : 1),
        th = (46 + (deg - 46) * e + 3 * Math.sin(j * 3.1) * e + 4 * out) * R,
        len = L * (0.5 + 0.5 * e) * (1 + 0.05 * Math.sin(j * 7)),
        wd = W * (0.55 + 0.45 * e);
      m.position.set(Math.sin(a) * r0, 0.03 + 0.045 * (2 - k) - 0.05 * out, Math.cos(a) * r0);
      m.rotation.set(th, a, 0.05 * Math.sin(j * 4 + t * 0.2));
      m.scale.set(wd, len, len);
      const top = m.position.y + Math.cos(th) * len,
        toCam = V(eyeP.x, 0, eyeP.z).normalize(),
        front = ease((Math.sin(a) * toCam.x + Math.cos(a) * toCam.z + 0.25) / 0.7),
        near = ease((Math.sin(a) * toCam.x + Math.cos(a) * toCam.z - 0.72) / 0.2),
        o = al * (1 - 0.95 * front * ease((top - 0.3) / 0.25)) * (1 - 0.78 * near * e);
      if (o < 0.03) continue;
      m.visible = true;
      m.material.opacity = o;
      m.material.depthWrite = o > 0.6;
      m.renderOrder = o > 0.6 ? 0 : 4;
    }
    // 꽃잎 폭발: 사방으로 확 터졌다가 천천히 내려앉는다
    if (t < 46) {
      const ex = 1 - Math.exp(-0.24 * (t + 0.4));
      for (let j = 0; j < 520; j++) {
        const s = j * 23 + 44000,
          an = j * 2.39996,
          el = (2 + 66 * rnd(s) ** 1.15) * R,
          far = 5.4 * (0.18 + 0.85 * rnd(s + 1) ** 0.8),
          r = 1.0 + far * ex,
          p = V(
            Math.sin(an + 0.035 * t) * Math.cos(el) * r,
            0.7 +
              Math.sin(el) * r * 0.8 +
              0.1 * Math.sin(t * 0.25 + s) -
              0.0018 * t * t * (0.6 + 0.8 * rnd(s + 2)),
            Math.cos(an + 0.035 * t) * Math.cos(el) * r
          );
        p.y = Math.max(0.03, p.y);
        const life = 30 + 15 * rnd(s + 3),
          w =
            (0.085 + 0.105 * rnd(s + 4) ** 1.4) *
            Math.min(1, 0.35 + t * 0.25) *
            (1 - ease((t - life * 0.62) / (life * 0.38)));
        if (w < 0.004 || p.distanceTo(eyeP) < 1.8) continue;
        leaf(group, p, s, w, (p.y > 0.04 ? t : 20) * (0.15 + 0.18 * rnd(s + 5)));
      }
    }
    // 바닥에서 바깥으로 솟는 가시: 물결처럼 번져 적에게 닿는다
    for (let j = 0; j < 44; j++) {
      const s = j * 23 + 41000,
        foe = j >= 32,
        i = j - 32,
        a = foe ? (i * 2 * PI) / 12 : j * 2.39996,
        r = foe ? 0.62 : 1.7 + 2.1 * rnd(s),
        o = foe
          ? V(Math.sin(a) * r, 0, 5 + Math.cos(a) * r)
          : V(Math.sin(a) * r, 0, Math.cos(a) * r),
        b = foe ? 1.4 + 0.12 * i : 0.4 + (r - 1.2) * 0.75,
        up = ease((t - b) / 1.8),
        down = tw(t, b + 8, b + 15);
      if (up <= 0 || down >= 1) continue;
      if (!foe && Math.hypot(o.x, o.z - 5) < 0.7) continue;
      const H = foe ? 1.55 + 0.5 * rnd(s + 1) : 0.9 + 1.1 * rnd(s + 1),
        d = foe
          ? V(-Math.sin(a) * 0.42, 1, -Math.cos(a) * 0.42)
          : V(Math.sin(a) * 0.55, 1, Math.cos(a) * 0.55);
      d.normalize();
      const open = foe
        ? 1
        : Math.min(
            room(o.clone().addScaledVector(d, H * 0.5)),
            room(o.clone().addScaledVector(d, H))
          );
      if (open < 0.12) continue;
      strands.add(
        (u) =>
          o
            .clone()
            .addScaledVector(d, H * up * u)
            .add(V(0.05 * Math.sin(u * 6 + j), 0, 0.05 * Math.cos(u * 5 + j))),
        (u) =>
          (foe ? 0.06 : 0.05) *
            open *
            (1 - down) *
            (1 - u) ** 0.8 *
            (1 + 0.35 * Math.sin(u * 26 + j) ** 4) +
          0.001,
        j
      );
      if (t - b < 7 && j % 2 === 0) {
        const x = (t - b) / 7;
        for (let m = 0; m < 3; m++)
          spray(
            o
              .clone()
              .add(
                V(
                  (rnd(s + m) - 0.5) * 0.6 * x,
                  0.15 + 0.9 * hump(x) * rnd(s + m + 4),
                  (rnd(s + m + 8) - 0.5) * 0.6 * x
                )
              ),
            0.018 * (1 - x)
          );
      }
    }
    // 적을 꿰뚫고 뒤로 터지는 꽃잎
    const h = t - 1.6;
    if (h >= 0 && h < 30) {
      const ex = 1 - Math.exp(-0.3 * (h + 0.3));
      for (let j = 0; j < 170; j++) {
        const s = j * 19 + 45000,
          a = j * 2.39996 + h * 0.05,
          q = 0.15 + 0.95 * rnd(s),
          far = 0.4 + 2.9 * rnd(s + 1),
          p = V(
            Math.cos(a) * q * far * 0.62 * ex,
            1.15 + Math.sin(a) * q * far * 0.62 * ex - 0.0022 * h * h,
            5.1 + far * ex * (1 - 0.25 * q)
          );
        if (p.y < 0.03) continue;
        const w = (0.075 + 0.085 * rnd(s + 2)) * (1 - ease((h - 14 - 8 * rnd(s + 3)) / 8));
        if (w > 0.004) leaf(group, p, s, w, h * (0.2 + 0.2 * rnd(s + 4)));
      }
    }
    // 여운: 꽃잎이 회오리로 감아 오른다
    const sw = tw(t, 3, 8) * (1 - tw(t, 26, 40));
    if (sw > 0.01) {
      for (let j = 0; j < 460; j++) {
        const s = j * 17 + 42000,
          L = 22 + 12 * rnd(s),
          x = ((t + rnd(s + 1) * L) % L) / L,
          y = 0.05 + 3.9 * x ** 1.15,
          band = Math.floor(j % 4),
          r = 1.45 + 0.5 * y * (0.65 + 0.45 * rnd(s + 2)) + 0.18 * Math.sin(t * 0.2 + j),
          a = (band * PI) / 2 + (rnd(s + 5) - 0.5) * 1.15 + t * 0.17 + x * 4.2,
          p = V(Math.sin(a) * r, y, Math.cos(a) * r);
        if (p.distanceTo(eyeP) < 1.6) continue;
        leaf(
          group,
          p,
          s,
          (0.07 + 0.08 * rnd(s + 4) ** 1.4) * hump(x) ** 0.5 * sw,
          t * (0.15 + 0.15 * rnd(s + 5)) + j
        );
      }
      for (let j = 0; j < 5; j++) {
        const s = j * 29 + 43000,
          y0 = 0.1 + 2.4 * rnd(s),
          a0 = j * 2.39996 + t * 0.2,
          LL = 1.7 + 1.3 * rnd(s + 1),
          at = (u) => {
            const y = y0 + 1.0 * u,
              r = 1.55 + 0.55 * y,
              a = a0 + u * LL;
            return V(Math.sin(a) * r, y, Math.cos(a) * r);
          };
        arms.add(
          at,
          (u) => 0.2,
          (u) => 0.55 * sw * hump(u * 0.92 + 0.04),
          0,
          1,
          3.2,
          j * 5 + 900
        );
      }
    }
    burst.show(V(0, 0, 0), 3.6, 0.4, 1 - Math.exp(-0.45 * (t + 0.2)), 0.75 * (1 - tw(f, 216, 234)));
  }

  // ── 5타: 장미 ──
  const bush = [
    [0.75, 0.95, 0.7, 2.3],
    [-0.55, 1.0, 0.95, 2.2],
    [2.25, 1.05, 1.05, 2.4],
    [-2.2, 1.0, 0.95, 2.3],
    [3.05, 1.15, 1.25, 2.5],
    [0.15, 1.75, 0.72, 2.7],
    [1.4, 1.55, 1.1, 2.6],
    [-1.35, 1.6, 1.15, 2.6],
    [-0.4, 2.5, 0.8, 2.8],
    [0.55, 2.7, 0.95, 2.7],
    [2.05, 2.05, 1.35, 2.6],
    [-2.0, 2.1, 1.4, 2.6],
    [1.05, 2.6, 1.05, 2.6],
  ];
  const bushAt = (i, u) => {
    const [a, r, h, L] = bush[i],
      b = a + PI * 0.5 * (i % 2 ? 1 : -1) + 0.5 * Math.sin(i * 2.1),
      x0 = Math.sin(a) * r,
      z0 = Math.cos(a) * r,
      x = (u - 0.35) * L;
    return V(
      x0 + Math.sin(b) * x + 0.18 * Math.sin(u * 9 + i * 1.7),
      Math.max(
        0.02,
        h * Math.sin(PI * clamp(u * 1.12)) ** 0.8 * (0.75 + 0.35 * Math.sin(u * 11 + i)) +
          0.1 * Math.sin(u * 17 + i * 2) * hump(u)
      ),
      z0 + Math.cos(b) * x + 0.18 * Math.cos(u * 8 + i * 2.3)
    );
  };
  const blooms = [
    [0, 0.55, 1.7],
    [1, 0.45, 2.0],
    [2, 0.42, 2.0],
    [3, 0.5, 2.0],
    [12, 0.45, 2.4],
    [5, 0.45, 2.3],
    [6, 0.45, 2.2],
    [7, 0.45, 2.2],
    [8, 0.5, 2.5],
    [9, 0.45, 2.5],
  ];
  function roses(f, cam) {
    const t = f - ROSE,
      on = tw(f, 174, 190) * (f < ROSE ? 1 : 1 - ease(t / 3));
    if (f < 173 || f > 262) return;
    if (f < ROSE + 1)
      bush.forEach((_, i) => {
        const b = 174 + i * 0.75,
          g = tw(f, b, b + 13);
        if (g < 0.02) return;
        const tremble = 0.012 * tw(f, 197, 205) * Math.sin(f * 4 + i);
        const m = vines.list[vines.n];
        if (!m) return;
        if (g >= 1 && m.userData.key === i) {
          m.visible = true;
          vines.n++;
        } else {
          vines.add(
            (u) => bushAt(i, u),
            (u) => (0.046 - 0.018 * u) * clamp((g * 1.06 - u) / 0.08) ** 0.8,
            96
          );
          if (g >= 1) m.userData.key = i;
        }
        m.position.set(tremble, tremble, 0);
        scene.topCurve?.('vine', (u) => bushAt(i, u * g).add(V(tremble, tremble, 0)), g);
        const root = bushAt(i, 0);
        if (f < b + 12)
          for (let j = 0; j < 8; j++) {
            const x = (f * 0.09 + rnd(j * 7 + i * 30)) % 1,
              a = j * 0.8;
            spray(
              root.clone().add(V(Math.sin(a) * 0.18 * x, 0.12 * hump(x), Math.cos(a) * 0.18 * x)),
              0.012 * (1 - x)
            );
          }
      });
    if (f < ROSE + 9)
      blooms.forEach(([i, u, size], j) => {
        const open = ease((f - 184 - j * 0.8) / 7);
        if (open <= 0.01) return;
        let p = bushAt(i, u).add(V(0, 0.03, 0)),
          q = new T.Quaternion()
            .setFromAxisAngle(UP, j * 1.9)
            .multiply(new T.Quaternion().setFromAxisAngle(X, 0.35 * Math.sin(j * 2))),
          s = size * open * clearOf(p);
        if (s < 0.05) return;
        if (t > 0) {
          const d = p
            .clone()
            .add(V(0, 0.1, 0))
            .normalize();
          p.addScaledVector(d, 2.2 * (1 - Math.exp(-0.35 * t)));
          p.y += 0.5 * (1 - Math.exp(-0.3 * t));
          s *= (1 - ease(t / 8)) * clearOf(p);
          if (s < 0.05) return;
          q.multiply(new T.Quaternion().setFromAxisAngle(X, t * 0.3));
        }
        k.model('BloodRose', p, q, s, 0, f);
      });
    if (f < ROSE + 4) {
      const a = tw(f, 176, 190) * (1 - tw(f, ROSE, ROSE + 4));
      for (let j = 0; j < 120; j++) {
        const s = j * 19 + 20000,
          an = j * 2.39996 + f * 0.008,
          r = 1.0 + 3.8 * Math.sqrt(rnd(s)),
          y = 0.15 + 2.3 * rnd(s + 1) ** 1.4;
        fog.add(
          V(Math.sin(an) * r, y, Math.cos(an) * r),
          0.55 + 0.6 * rnd(s + 2),
          0.24 * a,
          rnd(s + 3),
          f * 0.025
        );
      }
      for (let i = 0; i < 30; i++) {
        const s = i * 13 + 20900,
          an = i * 2.4,
          x = (f * 0.02 + rnd(s)) % 1,
          r = 0.9 + 2.4 * rnd(s + 1);
        leaf(
          group,
          V(Math.sin(an + x) * r, 1.9 * (1 - x) + 0.05, Math.cos(an + x) * r),
          s,
          0.045 * a * hump(x) ** 0.5,
          f * 0.12
        );
      }
    }
    // 터지기 직전 안으로 빨려 드는 빛
    if (f > 198 && f < ROSE)
      for (let j = 0; j < 22; j++) {
        const s = j * 31 + 21200,
          x = clamp((f - 198 - 2 * rnd(s)) / 6),
          an = j * 2.39996,
          r0 = 2.6 + 1.5 * rnd(s + 1),
          hi = 1 - ease(x),
          lo = Math.min(1, hi + 0.25);
        ribbons.add(
          (u) => {
            const v = hi + (lo - hi) * u,
              r = 0.55 + (r0 - 0.55) * v;
            return V(Math.sin(an + v) * r, 0.5 + 0.9 * rnd(s + 2) * v, Math.cos(an + v) * r);
          },
          (u) => 0.014 * hump(u),
          HOT,
          (u) => 0.8 * hump(x) * hump(u)
        );
      }
    if (t >= 0 && t < 34) {
      const ex = 1 - Math.exp(-0.2 * (t + 0.5)),
        B = V(0, 0.85, 0),
        fade = 1 - ease((t - 12) / 18);
      k.star(eye(cam, aim(0, 1.1, 5), 0.6), t - 1.2, 0.66, cam, 0.1, 12, 3);
      pierce(f, ROSE + 1, aim(0, 1.2, 5.1), V(0, 0.1, 1), 2.3, 21500, 32);
      // 파편: 뾰족한 핏조각과 꽃잎, 덩굴 토막
      for (let j = 0; j < 150; j++) {
        const s = j * 29 + 22000,
          an = j * 2.39996,
          el = (-8 + 62 * rnd(s) ** 1.2) * R,
          far = 6 * (0.3 + 0.75 * rnd(s + 1)),
          d = V(Math.sin(an) * Math.cos(el), Math.sin(el), Math.cos(an) * Math.cos(el)),
          r = 0.6 + far * ex,
          p = B.clone().addScaledVector(d, r);
        p.y -= 0.0022 * t * t;
        if (p.y < 0.03) continue;
        const w = (0.018 + 0.066 * rnd(s + 2) ** 2) * (1 - ease((t - 7 - 9 * rnd(s + 3)) / 9)),
          near = p.distanceTo(eyeP);
        if (w < 0.002 || near < 2.4) continue;
        drop(
          group,
          j % 3 ? 'thrown' : 'drop',
          p,
          along(d),
          w * (j % 3 ? 5.2 : 3.0),
          w * 1.9,
          w * 1.0
        );
      }
      for (let j = 0; j < 330; j++) {
        const s = j * 17 + 23000,
          an = j * 2.39996,
          el = (-6 + 68 * rnd(s)) * R,
          far = 6 * (0.22 + 0.85 * rnd(s + 1)),
          r = 0.6 + far * ex,
          p = B.clone().add(
            V(
              Math.sin(an + 0.02 * t) * Math.cos(el) * r,
              Math.sin(el) * r * 0.85 + 0.1 * Math.sin(t * 0.3 + s) - 0.0016 * t * t,
              Math.cos(an + 0.02 * t) * Math.cos(el) * r
            )
          ),
          life = 20 + 13 * rnd(s + 2),
          w = (0.055 + 0.105 * rnd(s + 3) ** 1.5) * (1 - ease((t - life * 0.6) / (life * 0.4)));
        if (p.y < 0.02 || w < 0.003 || p.distanceTo(eyeP) < 1.4) continue;
        leaf(group, p, s, w, t * (0.2 + 0.2 * rnd(s + 4)));
      }
      if (t < 18)
        for (let j = 0; j < 11; j++) {
          const s = j * 31 + 24000,
            i = j % 10,
            an = Math.atan2(...((c) => [c.x, c.z])(bushAt(i, 0.5))) + 0.4 * (rnd(s) - 0.5),
            el = (8 + 34 * rnd(s + 1)) * R,
            r = 1.0 + 4.2 * ex * (0.5 + 0.6 * rnd(s + 2)),
            p = V(
              Math.sin(an) * Math.cos(el) * r,
              0.4 + Math.sin(el) * r - 0.003 * t * t,
              Math.cos(an) * Math.cos(el) * r
            ),
            L = 0.65 + 0.5 * rnd(s + 3),
            cl = clearOf(p) * room(p),
            ax = V(
              Math.sin(s + t * 0.22),
              Math.cos(s * 2 + t * 0.2),
              Math.sin(s * 3 + t * 0.16)
            ).normalize(),
            bx = ax.clone().cross(UP).normalize(),
            w = 0.075 * (1 - ease((t - 9) / 10)) * cl,
            s0 = 0.1 + 0.07 * j,
            s1 = s0 + 0.1,
            at = (u) => clamp((u - s0) / (s1 - s0));
          if (w > 0.004)
            vines.add(
              (u) => {
                const v = at(u) - 0.5;
                return p
                  .clone()
                  .addScaledVector(ax, v * L)
                  .addScaledVector(bx, 0.22 * L * Math.cos(v * 3));
              },
              (u) => (u <= s0 || u >= s1 ? 0 : w * hump(at(u)) ** 0.55),
              220
            );
        }
      if (t < 11)
        for (let j = 0; j < 46; j++) {
          const s = j * 37 + 25000,
            an = j * 2.39996,
            el = (-4 + 58 * rnd(s)) * R,
            d = V(Math.sin(an) * Math.cos(el), Math.sin(el), Math.cos(an) * Math.cos(el)),
            far = 5.8 * (0.5 + 0.5 * rnd(s + 1)),
            hi = 0.7 + far * (1 - Math.exp(-0.42 * (t + 0.4))),
            lo = 0.7 + far * clamp((t - 0.3) / 10) ** 0.8;
          if (hi - lo < 0.08) continue;
          ribbons.add(
            (u) => B.clone().addScaledVector(d, lo + (hi - lo) * u),
            (u) => (j % 4 ? 0.01 : 0.018) * u ** 0.7 * clamp((1 - u) / 0.3),
            RED,
            () => 0.45 * (1 - t / 11)
          );
          if (j % 2)
            strands.add(
              (u) => B.clone().addScaledVector(d, lo * 0.9 + (hi * 0.92 - lo * 0.9) * u),
              (u) =>
                (0.012 + 0.024 * rnd(s + 2) ** 1.6) *
                (1 - t / 11) *
                Math.min(1, u * 2.5) *
                clamp((1 - u) / 0.05) ** 0.5,
              j
            );
        }
      const rr = 6 * (1 - Math.exp(-0.3 * (t + 0.4))),
        rk = 1 - ease(t / 13);
      if (rk > 0.02) {
        ring(V(0, 0.05, 0), UP, rr, 0.055 * rk, 0.6 * rk, RED);
        for (let j = 0; j < 10; j++)
          arms.add(
            (u) => {
              const an = j * 0.63 + u * 0.95;
              return V(
                Math.sin(an) * rr * 0.96,
                0.2 + 0.14 * Math.sin(an * 5),
                Math.cos(an) * rr * 0.96
              );
            },
            () => 0.3,
            (u) => 1.1 * rk * hump(u),
            0,
            1,
            rr * 0.95,
            j * 2 + 400
          );
      }
      for (let j = 0; j < 230; j++) {
        const s = j * 19 + 26000,
          x = (t - 3 * rnd(s)) / (15 + 12 * rnd(s + 1));
        if (x <= 0 || x >= 1) continue;
        const an = j * 2.39996,
          el = 0.85 * rnd(s + 2),
          r = 0.9 + 5.0 * Math.sqrt(rnd(s + 3)) * (1 - (1 - x) ** 2.6),
          face = Math.max(0, Math.cos(an)) * clamp((1.8 - r) / 0.9);
        fog.add(
          V(
            Math.sin(an) * r * Math.cos(el),
            0.25 + Math.sin(el) * r * 0.62 + 0.2 * x,
            Math.cos(an) * r * Math.cos(el)
          ),
          (0.5 + 0.5 * rnd(s + 4)) * (0.7 + 1.0 * x),
          0.4 * ease(x * 7) * (1 - ease(x)) * (1 - face),
          rnd(s + 5),
          x * 1.5
        );
      }
    }
    // 마무리: 손 위의 장미 한 송이, 떠다니는 꽃잎, 돌아오는 핏방울
    const rk = tw(f, 220.5, 225) * (1 - tw(f, 230, 234)),
      hand = path
        .at(f, 'LeftHand')
        .clone()
        .add(V(0.115, 0.03, 0.045));
    if (rk > 0.01) {
      k.model(
        'BloodRose',
        hand,
        new T.Quaternion().setFromEuler(new T.Euler(0.18, f * 0.02, -0.12)),
        0.92 * rk,
        0,
        f
      );
      sparks.add(hand.clone().add(V(0, 0.17, 0)), [2.2, 0.3, 0.3], 0.55, 0.3 * rk);
      for (let i = 0; i < 10; i++) {
        const s = i * 13 + 27500,
          x = (f * 0.05 + rnd(s)) % 1,
          a = i * 0.63 + x * 3;
        sparks.add(
          hand
            .clone()
            .add(
              V(Math.sin(a) * (0.05 + 0.16 * x), 0.06 + 0.42 * x, Math.cos(a) * (0.05 + 0.16 * x))
            ),
          [2.6, 0.6, 0.5],
          0.022,
          0.9 * rk * hump(x)
        );
      }
    }
    if (f > 218 && f < 233)
      for (let j = 0; j < 9; j++) {
        const s = j * 17 + 27700,
          x = (f - 218.5 - j * 0.35) / 6;
        if (x <= 0 || x >= 1) continue;
        const a = j * 2.4,
          at = (v) =>
            hand
              .clone()
              .add(
                V(
                  Math.sin(a + 3 * v) * 0.55 * (1 - v),
                  0.45 * (1 - v) * (0.5 + rnd(s)),
                  Math.cos(a + 3 * v) * 0.55 * (1 - v)
                )
              ),
          hi = ease(x * 1.2),
          lo = ease((x - 0.3) / 0.7);
        if (hi - lo > 0.05)
          strands.add(
            (u) => at(lo + (hi - lo) * u),
            (u) => 0.006 * hump(u * 0.94 + 0.03),
            j
          );
      }
    if (f > 223 && f < 236) {
      const x = (f - 223.5) / 4.5,
        ch = path.at(f, 'mid').add(V(0, -0.16, 0.13));
      if (x > 0 && x < 1) {
        const p = bez(
          hand.clone().add(V(0, 0.15, 0)),
          lerp(hand, ch, 0.5).add(V(0.0, 0.42, 0.22)),
          ch,
          ease(x)
        );
        k.forms.spray.emit(p, 0, 0, 0, 0.026, 1, 0.9);
        sparks.add(p, [2.8, 0.5, 0.45], 0.16, 0.8);
      }
      const b = f - 228;
      if (b >= 0) sparks.add(ch, [2.8, 0.45, 0.4], 0.55 + 0.05 * b, 0.75 * Math.exp(-b / 2.5));
    }
    const dr = tw(f, 214, 222) * (1 - tw(f, 246, 260));
    if (dr > 0.01) {
      for (let i = 0; i < 46; i++) {
        const s = i * 13 + 28000,
          L = 46 + 20 * rnd(s),
          x = ((f + rnd(s + 1) * L) % L) / L,
          an = i * 2.39996 + x * 1.2,
          r = 0.8 + 2.6 * rnd(s + 2);
        leaf(
          group,
          V(Math.sin(an) * r, 2.3 * (1 - x) * (0.35 + 0.65 * rnd(s + 3)) + 0.06, Math.cos(an) * r),
          s,
          (0.036 + 0.04 * rnd(s + 4)) * hump(x) ** 0.5 * dr,
          f * 0.11
        );
      }
      for (let j = 0; j < 50; j++) {
        const s = j * 19 + 28600,
          an = j * 2.39996 + f * 0.01,
          r = 1.0 + 2.4 * Math.sqrt(rnd(s));
        fog.add(
          V(Math.sin(an) * r, 0.15 + 0.9 * rnd(s + 1) ** 2, Math.cos(an) * r),
          0.5 + 0.5 * rnd(s + 2),
          0.12 * dr,
          rnd(s + 3),
          f * 0.02
        );
      }
    }
  }

  // 디디며 옮겨 갈 때: 몸 뒤로 가늘게 끌리는 핏줄과 발밑에서 밀리는 안개
  function dash(f) {
    MOVES.forEach(([a, b, w], n) => {
      if (f > a && f < b + 6) {
        const hi = Math.min(f, b),
          lo = Math.max(a - 1, f - 6),
          on = w * tw(f, a, a + 2.5) * (1 - tw(f, b, b + 6));
        if (hi - lo > 0.4)
          for (let j = 0; j < 10; j++) {
            const q = j * 31 + 31000 + n * 700,
              bn = ['mid', 'Hips', 'LeftHand', 'RightHand', 'Hips'][j % 5],
              ox = (rnd(q) - 0.5) * 0.34,
              oy = (rnd(q + 1) - 0.5) * 0.42,
              oz = (rnd(q + 2) - 0.5) * 0.3,
              pt = (u) =>
                path.at(lo + (hi - lo) * u, bn).add(V(ox * (1.6 - u), oy * (1.4 - u * 0.6), oz));
            if (j < 4)
              arms.add(
                pt,
                (u) => 0.1 + 0.14 * u,
                (u) => 0.6 * on * hump(u * 0.92 + 0.02) * u,
                0,
                1,
                2.6,
                (q % 60) + 600
              );
            else
              ribbons.add(
                pt,
                (u) => (j % 3 ? 0.01 : 0.02) * hump(u * 0.95 + 0.02),
                j % 3 ? RED : HOT,
                (u) => 0.6 * on * u
              );
          }
      }
      if (f > a && f < b + 14)
        for (const S of ['LeftToeBase', 'RightToeBase'])
          for (let j = 0; j < 16; j++) {
            const q = j * 19 + 32000 + n * 300 + (S[0] === 'L' ? 0 : 150),
              t0 = a + ((b - a) * (j + rnd(q))) / 16,
              y = (f - t0) / (8 + 6 * rnd(q + 1));
            if (y <= 0 || y >= 1) continue;
            const p = path.at(t0, S);
            if (p.y > 0.13) continue;
            fog.add(
              p
                .setY(0.06 + 0.2 * y * rnd(q + 3))
                .add(V((rnd(q + 4) - 0.5) * 0.5 * y, 0, (rnd(q + 5) - 0.5) * 0.5 * y)),
              0.16 + 0.26 * y,
              0.24 * w * ease(y * 6) * (1 - ease(y)),
              rnd(q + 4),
              y * 1.5
            );
            if (j % 3 === 0) spray(p.setY(0.03 + 0.16 * hump(y)), 0.011 * (1 - y));
          }
    });
  }
  function light(f) {
    const hit = (h, d = 2.6) => (f < h ? 0 : Math.exp(-(f - h) / d)),
      a = hit(HIT1),
      b = hit(ROCK, 2),
      c = hit(BOOM, 2.8),
      d = DRILL.reduce((x, h) => Math.max(x, hit(h, 1.8)), 0),
      e = CUT.reduce(
        (x, h, i) =>
          Math.max(
            x,
            hit(h, i === CUT.length - 1 ? 3.4 : 1.4) * [0.42, 0.42, 0.42, 0.45, 0.75, 1.75][i]
          ),
        0
      ),
      r = hit(ROSE, 3.2),
      far = 0.35 * a + 0.5 * b + 0.8 * c + 0.45 * d + 0.6 * e;
    const k1 = tw(f, 6, 14) * (1 - tw(f, 30, 40)),
      k2 = tw(f, 44, 50) * (1 - tw(f, 72, 78)),
      k3 = tw(f, 90, 102) * (1 - tw(f, 117, 122)),
      k4 = tw(f, 128, 137) * (1 - tw(f, 168, 177)),
      k5 = tw(f, 178, 192) * (1 - tw(f, ROSE, 216)),
      near = 0.42 * k1 + 0.22 * k2 + 0.3 * k3 + 0.3 * k4 + 0.2 * k5 + 0.4 * r,
      m = near + far * 0.5;
    const at =
        f < 77
          ? path.at(f, 'mid').add(V(0, 0.35, 0.45))
          : f < 122
            ? path.at(f, 'mid').add(V(-0.45, 0.45, 0.45))
            : path.at(f, 'mid').add(V(0, -0.35, 0.55)),
      big = 0.7 * a + 0.55 * b + 1.0 * c + 0.55 * d + 0.7 * e + 0.6 * r;
    return {
      glow: [1.0 * m, 0.055 * m, 0.06 * m],
      at,
      dim: 0.22 * k1 + 0.12 * k2 + 0.24 * k3 + 0.26 * k4 + 0.2 * k5,
      bloom: 0.2 + 0.05 * (k1 + k3 + k4) + 0.09 * big,
      flash: [0.01 * big, 0.0008 * big, 0.0008 * big],
      split: 0.0035 * big,
      zoom: 0.02 * big,
      center: f >= ROSE ? V(0, 1, 0) : V(0, 1.1, 4.6),
      shake: [0.034 * big * Math.sin(f * 2.7), 0.038 * big * Math.sin(f * 3.4 + 1)],
    };
  }
  function paint(f, cam, h, take, alignment) {
    contact = alignment;
    k.begin(f, h);
    cam.getWorldPosition(eyeP);
    px = (1.9 * Math.tan((cam.fov * PI) / 360)) / h;
    body.copy(path.at(f, 'mid')).y -= 0.1;
    look.copy(body).sub(eyeP);
    reach = look.length();
    look.normalize();
    roomy = 0.96 * tw(f, ROSE - 1, ROSE + 1) * (1 - tw(f, 248, 258));
    vines.begin();
    chunks.count = 0;
    hideRose();
    for (const s of stains) s.show(V(), 1, 0, 0, 0);
    burst.show(V(), 1, 0, 0, 0);
    beast?.hide();
    // A stopped chain may finish a previous effect, never anticipate the next weapon.
    const step = take.step;
    if (!hasStep(step)) throw Error('Unprepared enhanced effect ' + step);
    if (!take.release) dash(f);
    if (claw && step <= 2 && f < 54) cat(f, cam);
    if (stone && step === 2) rock(f, cam);
    if (point && contact.drill) drill(f, cam);
    if (point && step === 4 && f > 123 && f < 188) menace(f, cam);
    if (rose && step === 5) {
      roses(f, cam);
      bigRose(f, cam);
    }
    k.end();
  }
  return {
    group,
    paint,
    clear: () => {
      k.clear();
      hideRose();
      vines.begin();
      chunks.count = 0;
      for (const s of stains) s.show(V(), 1, 0, 0, 0);
      burst.show(V(), 1, 0, 0, 0);
    },
    light,
  };
}
