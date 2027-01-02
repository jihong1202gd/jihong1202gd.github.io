import { only } from '/common/ports.9a8b2547e57f1817.js';
import { localMesh } from '/docs/ako/runtime/owned-visuals.311a35030215a51a.js';
import { T, V, X, UP, R, clamp, ease, rnd, along, kit, bit, petal, Vines, deepenRoses } from '/docs/ako/skilltakes/sk-fx.bb1c3914977bcadb.js';
import { Stain } from '/docs/ako/fx/stain.64153ae996261fb7.js';
import { HIT1, ROCK, BOOM, DRILL, CUT, ROSE, MOVES } from '/docs/ako/skilltakes/sk6.f8ada4e6053b9e82.js';
import { PI, tw, RED, HOT, WHITE, hump } from '/docs/ako/skilltakes/sk6/tools.6fb105bbcbd65435.js';
import { createCat, catNeeds } from '/docs/ako/skilltakes/sk6/cat.688da2dfd8e27532.js';
import { createRock, rockNeeds } from '/docs/ako/skilltakes/sk6/rock.12b85d3dedcb0925.js';
import { createDrill, drillNeeds } from '/docs/ako/skilltakes/sk6/drill.9408661522cfbe6f.js';
import { createClaws, clawsNeeds } from '/docs/ako/skilltakes/sk6/claws.2cb5101fdd1f1e0c.js';
import { createRoses, rosesNeeds } from '/docs/ako/skilltakes/sk6/roses.86732b68436eedc4.js';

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
  // Every hit of the string paints with these brushes and keeps clear of the same body.
  const brush = { scene, path, pierce };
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
  deepenRoses(k.pool.BloodRose);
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
  let body = V(), px = 0.002;
  brush.eyeP = V();
  brush.look = V();
  brush.reach = 1;
  const clearOf = (p) => {
    const x = p.x - brush.eyeP.x,
      y = p.y - brush.eyeP.y,
      w = p.z - brush.eyeP.z,
      z = x * brush.look.x + y * brush.look.y + w * brush.look.z,
      q = ease((z - 1.6) / 1.5);
    if (z > brush.reach - 0.55) return q;
    const d = Math.sqrt(Math.max(0, x * x + y * y + w * w - z * z)),
      n = clamp(z / brush.reach);
    return q * ease((d - 0.55 * n - 0.12) / (0.55 * n + 0.1));
  };
  let roomy = 0;
  const room = (p) => {
    if (!roomy) return 1;
    const x = p.x - brush.eyeP.x,
      y = p.y - brush.eyeP.y,
      w = p.z - brush.eyeP.z,
      z = x * brush.look.x + y * brush.look.y + w * brush.look.z,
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
    const thin = (x) => px * x.distanceTo(brush.eyeP);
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
  // The authored take is expressed around a foe at z=5. Keep the hand,
  // trailing particles and impact inside a common, seekable frame of reference.
  brush.contact = undefined;
  const aim = (x, y, z) => V(brush.contact.target.x + x, y, brush.contact.target.z + z - 5);
  const ground = (p, x, y, z) => V(p.x + x, y, p.z + z);
  const drillPoint = () => brush.contact.drill.center.clone();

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
    brush.contact = alignment;
    k.begin(f, h);
    cam.getWorldPosition(brush.eyeP);
    px = (1.9 * Math.tan((cam.fov * PI) / 360)) / h;
    body.copy(path.at(f, 'mid')).y -= 0.1;
    brush.look.copy(body).sub(brush.eyeP);
    brush.reach = brush.look.length();
    brush.look.normalize();
    roomy = 0.96 * tw(f, ROSE - 1, ROSE + 1) * (1 - tw(f, 248, 258));
    vines.begin();
    chunks.count = 0;
    brush.hideRose();
    for (const s of stains) s.show(V(), 1, 0, 0, 0);
    burst.show(V(), 1, 0, 0, 0);
    brush.beast?.hide();
    // A stopped chain may finish a previous effect, never anticipate the next weapon.
    const step = take.step;
    if (!hasStep(step)) throw Error('Unprepared enhanced effect ' + step);
    if (!take.release) dash(f);
    // A take played whole keeps what earlier hits left on the ground.
    const whole = take.whole;
    if (claw && (whole ? f < 64 : step <= 2 && f < 54)) brush.cat(f, cam);
    if (stone && (whole || step === 2)) brush.rock(f, cam);
    if (point && brush.contact.drill) brush.drill(f, cam);
    if (point && (whole || step === 4) && f > 123 && f < 188) brush.menace(f, cam);
    if (rose && (whole || step === 5)) {
      brush.roses(f, cam);
      brush.bigRose(f, cam);
    }
    k.end();
  }
  Object.assign(brush, { claw, rose, k, group, strands, ribbons, arms, sparks, fog, spray, clearOf, room, drop, leaf, vines, stains, burst, chunk, eye, glowLine, ring, boomChunks, aim, ground, drillPoint });
  Object.assign(brush, createCat(only(brush, catNeeds)));
  Object.assign(brush, createRock(only(brush, rockNeeds)));
  Object.assign(brush, createDrill(only(brush, drillNeeds)));
  Object.assign(brush, createClaws(only(brush, clawsNeeds)));
  Object.assign(brush, createRoses(only(brush, rosesNeeds)));
  return {
    group,
    paint,
    clear: () => {
      k.clear();
      brush.hideRose();
      vines.begin();
      chunks.count = 0;
      for (const s of stains) s.show(V(), 1, 0, 0, 0);
      burst.show(V(), 1, 0, 0, 0);
    },
    light,
  };
}
