import { anchors } from '/docs/ako/solo/anchors.be74a3ef44b6c8d9.js';
// 스킬을 그리는 화면(67차): 몸(sk*.js) + 회색 전투 무대(lib-stage.js) + 이펙트(sk*-fx.js)
import { T, makeActor } from '/docs/ako/solo/act/model.ff6374f7d76fcf96.js';
import { makeRig } from '/docs/ako/solo/act/rig.a8473e453dcbf469.js';
import * as slam from '/docs/ako/solo/act/slam-pose.0d7e72e1c6a82e31.js';
import { timing as slamTiming, hit } from '/docs/ako/solo/act/slam-timing.ef40638ad5320160.js';
import { makeCombo } from '/docs/ako/solo/act/combo-rig.e1f47d407cd194a0.js';
import { loadForms } from '/docs/ako/tripo-forms.b158f8983d6e1e4a.js';
import { makeVanish } from '/docs/ako/fx/reform.4f01386b4bd553b7.js';
import { loadModel, instantiateModel } from '/docs/ako/integrated-assets.76636ebc82be3cf4.js';
import { EffectGroup } from '/docs/ako/runtime/effect-group.1b9149d44190bfc8.js';
const R = Math.PI / 180;
export const FOE = [0, 5];
let jointRig;
// The effects ask for models by name while they are built, so load them first.
async function modelsFor(names) {
  const loaded = new Map(await Promise.all(names.map(async (n) => [n, await loadModel(n)])));
  return {
    instance: (name) => instantiateModel(loaded.get(name)),
    available: (name) => loaded.has(name),
    stages: new Set([30, 31, 32]),
  };
}
// The enhanced string plays as one take around a foe at the given reach.
// drillFrom is where the drill leaves the hand's side.
const contactAt = (reach, drillFrom) => ({
  target: new T.Vector3(0, 0, reach),
  landing: new T.Vector3(0, 0, reach - 0.3),
  drill: {
    center: new T.Vector3(0, 1.13, reach),
    axis: new T.Vector3(-drillFrom[0], -0.05, 5 - drillFrom[1]).normalize(),
  },
});
export async function makeSkill(canvas, S, makeFx, models = []) {
  if (!jointRig) {
    const a = await makeActor();
    jointRig = { a, base: makeRig(a, slam, slamTiming, hit) };
  }
  const { a, base } = jointRig;
  const scene = new EffectGroup();
  Object.assign(scene.userData, await modelsFor(models), { petals: 1900 });
  scene.add(a.root);
  a.root.position.set(0, 0, 0);
  a.root.quaternion.identity();
  a.root.updateMatrixWorld(true);
  const rig = base.chain(makeCombo(S.plan));
  await loadForms();
  const A0 = -S.WAIT,
    B0 = S.END + S.HOLD,
    cl = (f) => Math.max(A0, Math.min(B0, f)),
    V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  // spin: 몸 전체를 골반을 축으로 돌린다(뒤로 도는 도약). 뼈 계산은 늘 바로 선 채로 한다
  const p0 = a.root.position.clone(),
    q0 = a.root.quaternion.clone();
  // 사라졌다 나타나기: hops [시작 프레임, 번호, 앞 자리, 뒤 자리]. 시작 뒤 4~7프레임에는 몸이 없고 그 사이에 자리를 옮긴다
  const hops = S.hops ?? [],
    place = (f) => {
      let o = hops[0]?.[2] ?? [0, 0];
      for (const [s, , , b] of hops) if (f >= s + 4.8) o = b;
      return o;
    };
  const hopAt = (f) => {
    const hop = hops.find(([s]) => f >= s && f <= s + 24);
    return hop ? { n: Math.floor(f - hop[0] + 1e-6), i: hop[1] } : null;
  };
  const vanish = hops.length
    ? await makeVanish({ scene, akoRig: { model: a.model } }, (at) => at)
    : null;
  const pose = (f) => {
    f = cl(f);
    a.root.position.copy(p0);
    a.root.quaternion.copy(q0);
    if (S.spin) a.root.updateMatrixWorld(true);
    const u = rig.update(f + S.OFF),
      k = S.spin?.(f),
      [ox, oz] = place(f);
    if (k) {
      const q = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), k * R),
        c = a.bones.Hips.getWorldPosition(V());
      a.root.quaternion.copy(q).multiply(q0);
      a.root.position.copy(p0).sub(c).applyQuaternion(q).add(c);
      a.root.updateMatrixWorld(true);
      u.joints = Object.fromEntries(
        Object.entries(u.joints).map(([n, v]) => [
          n,
          !Array.isArray(v) || v.length !== 3
            ? v
            : V(...v)
                .sub(c)
                .applyQuaternion(q)
                .add(c)
                .toArray(),
        ])
      );
    }
    if (ox || oz) {
      a.root.position.x += ox;
      a.root.position.z += oz;
      a.root.updateMatrixWorld(true);
      u.joints = Object.fromEntries(
        Object.entries(u.joints).map(([n, v]) => [
          n,
          !Array.isArray(v) || v.length !== 3 ? v : [v[0] + ox, v[1], v[2] + oz],
        ])
      );
    }
    const g = S.root?.(f);
    if (g) {
      const [x, y, z, w] = g,
        q = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), w * R),
        o = V(x, y, z);
      a.root.position.applyQuaternion(q).add(o);
      a.root.quaternion.premultiply(q);
      a.root.updateMatrixWorld(true);
      u.joints = Object.fromEntries(
        Object.entries(u.joints).map(([n, v]) => [
          n,
          !Array.isArray(v) || v.length !== 3
            ? v
            : V(...v)
                .applyQuaternion(q)
                .add(o)
                .toArray(),
        ])
      );
    }
    return u;
  }; // root: 몸 전체가 옮겨 가는 길 [x, 높이, z, 방향]
  // 이펙트와 카메라가 읽을 몸의 길: 반 프레임마다 재어 둔다
  const names = [
      'Head',
      'Hips',
      'LeftHand',
      'RightHand',
      'LeftFoot',
      'RightFoot',
      'LeftToeBase',
      'RightToeBase',
      'mid',
    ],
    keep = Object.fromEntries([...names, 'palm'].map((n) => [n, []])),
    find = (n) => a.bones[n];
  const tip = (s) => {
    const w = find(s + 'Hand').getWorldPosition(V()),
      m = find(s + 'HandMiddle1').getWorldPosition(V());
    return w.lerp(m, 0.95);
  };
  const curves = anchors[S.NAME];
  for (const [key, pts] of Object.entries(curves)) keep[key] = pts.map((p) => V(...p));
  const path = {
    at(f, k) {
      const x = Math.max(0, Math.min(keep[k].length - 1.001, (f - A0) * 2)),
        i = Math.floor(x);
      return keep[k][i].clone().lerp(keep[k][i + 1], x - i);
    },
  };
  for (const [s, i, , , from] of hops) {
    for (const [n, f] of [
      [2, from ?? s + 2],
      [8, s + 8],
    ]) {
      pose(f);
      vanish.capture(i, n);
    }
    if (from != null) delete vanish.ghosts.sets[i];
  }
  const gone = (f) => hops.some(([s, , , , from]) => from != null && f < s + 7); // 다른 자리에서 피로 흘러 들어올 때는 맺히기 전까지 몸이 없다
  const fx = await makeFx?.(scene, path, S, a),
    state = { fx: true, foe: true };
  // Add a travel pose only between authored actions. The leg solver and proportions
  // are the same ones used by the original animation. One stance is 8 simulation steps.
  function travel(g) {
    if (!g || g.weight <= 0) return;
    const { X, Y, Z, pos, rot, face, limb, spin, setQ, bones, chain, rest, restQ, skirts } =
      base.kit;
    const { weight: w, phase: p, jump: j, dash: d } = g;
    const twopi = 2 * Math.PI,
      wave = Math.cos(twopi * (p - 0.11)),
      stride = (1 - j) * (1 - d);
    const mix = (a, b) => a + (b - a) * w,
      hip = pos('Hips');
    const oldFeet = ['Left', 'Right'].map((k) => ({
      foot: pos(k + 'Foot'),
      rot: rot(k + 'Foot'),
      hand: pos(k + 'Hand'),
      handQ: rot(k + 'Hand'),
    }));
    const h = bones.Hips;
    const offset = V(
      0.024 * Math.sin(twopi * p) * stride,
      0.99 - 0.044 * Math.cos(twopi * (p - 0.12) * 2) * stride - 0.165 * d + 0.044 * j,
      -0.028
    );
    h.position.copy(h.parent.worldToLocal(hip.lerp(offset, w)));
    h.updateWorldMatrix(false, true);
    const pelvis = spin(Y, -9 * wave * stride).multiply(spin(X, 4 + 9 * d));
    const upper = spin(Y, 9 * wave * stride - 8 * d).multiply(spin(X, 17 + 24 * d - 6 * j));
    const blendFace = (k, q) => setQ(k, rot(k).slerp(q.multiply(restQ[k]), w));
    blendFace('Hips', pelvis.clone());
    for (const [name, u] of chain) blendFace(name, pelvis.clone().slerp(upper, u));
    blendFace('Neck', spin(X, 8 + 12 * d));
    blendFace('Head', spin(X, 2 + 5 * d));
    let flex = [];
    for (const [i, k] of ['Left', 'Right'].entries()) {
      const sign = i === 0 ? 1 : -1,
        u = (p + i * 0.5) % 1,
        front = 0.235;
      const v = Math.max(0, (u - front) / (1 - front)),
        lift = Math.sin(Math.PI * v);
      const footZ = u < front ? 0.34 - 2.89 * u : -0.34 + 0.68 * v - 0.46 * Math.sin(twopi * v);
      const y0 = 0.16 + lift * lift * (0.285 + 0.126 * Math.cos(Math.PI * v));
      const side = g.side ?? 0,
        forward = g.forward ?? 1;
      const zz = footZ * stride * forward + (i ? -0.42 : 0.32) * j + (i ? -0.61 : 0.46) * d;
      const yy = y0 * stride + (0.16 + (i ? 0.17 : 0.27)) * j + (0.16 + (i ? 0.14 : 0.02)) * d;
      // A locked step goes sideways/backwards in local space. Stagger feet to
      // avoid crossing shins while the upper body remains trained on the target.
      const lateral = footZ * stride * side * 0.48;
      const aim = V(
        sign * (0.083 + 0.021 * d + 0.094 * Math.abs(side)) + lateral,
        yy,
        zz - 0.028 + 0.087 * side * sign
      );
      const ankle = oldFeet[i].foot.lerp(aim, w);
      limb(k + 'UpLeg', k + 'Leg', k + 'Foot', ankle, V(0.07 * sign, 0, 1), 'travelLeg' + k, 0.998);
      const flexion =
        (v > 0 ? lift * (26 + 30 * Math.cos(Math.PI * v)) : 0) * stride +
        (i ? 38 : 16) * j +
        (i ? 42 : 1) * d;
      const flat = spin(Y, sign * 6 + side * 19);
      const shoe = flat
        .clone()
        .multiply(spin(X, flexion))
        .multiply(restQ[k + 'Foot']);
      setQ(k + 'Foot', oldFeet[i].rot.slerp(shoe, w));
      blendFace(k + 'ToeBase', flat.multiply(spin(X, Math.max(0, flexion - 13))));
      const knee = pos(k + 'Leg').sub(pos(k + 'UpLeg'));
      flex[i] = Math.max(0, Math.atan2(knee.z, -knee.y) * 57.2958);
      const arm = -sign * wave * stride - sign * (0.58 * j + 0.78 * d);
      const hand = pos(k + 'Arm').add(
        V(
          sign * (0.079 + 0.122 * j),
          -0.38 + 0.105 * arm + 0.086 * j,
          0.071 + 0.311 * arm - 0.26 * d
        )
      );
      const pole = V(sign * (0.52 + 0.25 * j), -0.45, -0.88);
      const target = oldFeet[i].hand.lerp(hand, w);
      limb(k + 'Arm', k + 'ForeArm', k + 'Hand', target, pole, 'travelArm' + k, 0.973);
      const dir = pos(k + 'Hand')
        .sub(pos(k + 'ForeArm'))
        .normalize();
      const down = rest[k + 'Hand']
        .clone()
        .sub(rest[k + 'ForeArm'])
        .normalize();
      const palm = new T.Quaternion().setFromUnitVectors(down, dir).multiply(restQ[k + 'Hand']);
      setQ(k + 'Hand', oldFeet[i].handQ.slerp(palm, w));
    }
    for (const n of skirts) {
      const lift = /L01/.test(n) ? flex[0] : /R01/.test(n) ? flex[1] : Math.max(...flex);
      const exposure = /front/.test(n)
        ? Math.max(0, lift - 11) * 0.77 + 10
        : /back/.test(n)
          ? -17 - 15 * d
          : lift * 0.18;
      blendFace(n, pelvis.clone().multiply(spin(X, -exposure)));
    }
    a.root.updateWorldMatrix(true, true);
  }

  const eyeCam = new T.PerspectiveCamera(),
    axis = new T.Quaternion(),
    zero = new T.Vector3();
  const parent = new T.Group();
  // Keep the procedural solver in its original space. Project into world coordinates only for drawing.
  parent.add(a.root);
  for (const obj of [...scene.children]) parent.add(obj);
  const holder = new T.Group();
  holder.add(parent);
  parent.visible = false;
  function show(f, camera, body, enemy, screenHeight, gait, clock) {
    holder.remove(parent);
    parent.position.set(0, 0, 0);
    parent.quaternion.identity();
    parent.updateMatrixWorld(true);
    parent.add(a.root);
    const u = pose(f);
    travel(gait);
    const seat = S.seat?.(f) ?? [0, 0, 0];
    const step = body.at?.[1] ?? seat[2];
    const yaw = body.yaw || 0;
    const z = (enemy.z - body.z) * Math.cos(yaw) + (enemy.x - body.x) * Math.sin(yaw);
    // Reach is expressed in the source stage, not the current moving seat.
    const reach = Math.min(7.2, Math.max(0.85, step + z));
    const shift = V(body.x, body.y, body.z).sub(
      V(body.at?.[0] ?? seat[0], 0, step).applyAxisAngle(V(0, 1, 0), yaw)
    );
    axis.setFromAxisAngle(V(0, 1, 0), -yaw);
    eyeCam.copy(camera, false);
    eyeCam.position.sub(shift).applyQuaternion(axis);
    eyeCam.quaternion.premultiply(axis);
    eyeCam.updateMatrixWorld(true);
    fx.clear(fx.group);
    if (vanish) {
      vanish.on = true;
      vanish.trail = true;
      const at = hopAt(f);
      vanish.body(at);
      vanish.group.visible = true;
      vanish.paint(at);
    }
    fx.group.visible = !gait || gait.weight < 0.32;
    if (fx.group.visible) {
      if (S.stepAt)
        fx.paint(f, eyeCam, screenHeight, { step: S.stepAt(f), whole: true }, contactAt(reach, S.J3));
      else fx.paint(f, eyeCam, screenHeight, clock);
    }
    parent.rotation.y = yaw;
    parent.position.copy(shift);
    parent.visible = true;
    holder.add(parent);
    parent.updateMatrixWorld(true);
  }
  return {
    holder,
    model: a.model,
    show,
    hide: () => {
      if (parent.visible && vanish) vanish.body(null);
      parent.visible = false;
    },
  };
}
