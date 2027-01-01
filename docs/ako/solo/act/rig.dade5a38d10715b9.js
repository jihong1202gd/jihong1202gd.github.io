import { track } from '/docs/ako/skilltakes/motion-curve.c456ff1eeb495ce1.js';
// 자세 숫자를 읽어 아코의 뼈를 움직인다. 순서: 골반과 발 → 몸통 → 무기 → 손(IK).
import { run, timing as slamT } from '/docs/ako/solo/act/slam-timing.ef40638ad5320160.js';
const slamRun = { ...run, of: slamT };
import { T } from '/docs/ako/solo/act/model.16182b5101faa3fd.js';
import { bend } from '/docs/ako/solo/act/waist.b8669424da6835ae.js';
import { front, along, sway, fade, join } from '/docs/ako/solo/act/idle-pose.9d3f92c847c3a308.js';
const V = (...a) => new T.Vector3(...a),
  Q = () => new T.Quaternion(),
  rad = Math.PI / 180;
const X = V(1, 0, 0),
  Y = V(0, 1, 0),
  Z = V(0, 0, 1);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
const TIP = 1.23191488 * 0.6126542901234567,
  LOW = [-0.02009569 * 0.6126542901234567, -0.14574468 * 0.6126542901234567];

// 키 사이를 잇는 3차 곡선. 빠르기를 적지 않은 키는 넘치지 않게(단조) 매끄럽게 지난다.
const turn = ([pitch, yaw, twist, side]) =>
  Q()
    .setFromAxisAngle(Y, yaw * rad)
    .multiply(Q().setFromAxisAngle(X, pitch * rad))
    .multiply(Q().setFromAxisAngle(Z, side * rad))
    .multiply(Q().setFromAxisAngle(Y, twist * rad));
const spin = (axis, deg) => Q().setFromAxisAngle(axis, deg * rad);
const aim = (dir, az) => {
  const c = Math.cos(dir * rad);
  return V(c * Math.sin(az * rad), Math.sin(dir * rad), c * Math.cos(az * rad));
};

// 9프레임 앞의 값: 새 앞부분 곡선 + 대기의 작은 움직임(공격이 시작되면 이어지다 사라진다)
const logQ = (q) => {
  const w = q.w < 0 ? -1 : 1,
    v = V(q.x, q.y, q.z).multiplyScalar(w),
    s = v.length();
  return s < 1e-9 ? v.multiplyScalar(2) : v.multiplyScalar((2 * Math.atan2(s, q.w * w)) / s);
};
const expQ = (v) => {
  const a = Math.hypot(...v);
  return a < 1e-9 ? Q() : Q().setFromAxisAngle(V(...v).divideScalar(a), a);
};
export function makeRig(actor, data, timing, hit) {
  let phase = 0;
  const pre = {},
    val = (k, f) => {
      if (f >= join || !pre[k]) return t[k](f);
      const v = pre[k](f),
        d = sway(phase + f)[k],
        w = 1 - smooth(f / fade);
      return d ? v.map((x, i) => x + w * d[i]) : v;
    };
  const { bones, root, blade, scale } = actor;
  root.add(blade);
  root.updateWorldMatrix(true, true);
  const pos = (n) => bones[n].getWorldPosition(V()),
    rot = (n) => bones[n].getWorldQuaternion(Q());
  const rest = {},
    restQ = {},
    local = {};
  for (const n in bones) {
    rest[n] = pos(n);
    restQ[n] = rot(n);
    local[n] = [bones[n].position.clone(), bones[n].quaternion.clone()];
  }
  const at = (key, table, part) =>
    track(
      timing[key].map(([f, v, i, o]) => [
        f,
        typeof v === 'string' ? (part ? table[v][part] : table[v]) : v,
        i,
        o,
      ])
    );
  const P = data.pose,
    t = {};
  for (const k of ['pelvis', 'hip', 'chest', 'head', 'arm', 'gripX']) t[k] = at(k, P, k);
  for (const k of ['footL', 'footR', 'free', 'holdL', 'size', 'sunk', 'skid', 'regrip', 'point'])
    t[k] = at(k);
  if (timing === slamRun.of)
    for (const k of ['pelvis', 'footL', 'footR']) {
      const [a, b, h] = slamRun[k],
        go = t[k];
      t[k] = (f) => {
        const v = [...go(f)],
          u = Math.max(0, Math.min(1, (f - a) / (b - a))),
          s = k === 'pelvis' ? u * u * (2.4 - 1.4 * u) : u * u * (2.1 - 1.1 * u);
        if (k !== 'pelvis') v[3] += 34 * Math.sin(Math.PI * u) * (1 - u);
        v[2] -= slamRun.far * (1 - s);
        const w = k === 'pelvis' ? Math.max(0, Math.min(1, (f - 10) / (b - 10))) : u;
        v[1] += h * Math.sin(Math.PI * w) ** 1.5;
        if (k === 'pelvis' && f > 7.4 && f < 11.6)
          v[1] -= 0.05 * Math.sin((Math.PI * (f - 7.4)) / 4.2) ** 2;
        return v;
      };
    }
  if (timing.tuckL) t.tuckL = at('tuckL');
  t.freeLeg = at('freeLeg', data.freeLeg);
  // 골반의 비틂은 다리에서 나온다: 앞에 있는 발 쪽 골반이 앞으로 나간다. 든 다리는 발이 있는 자리로 센다
  if (timing.tilt) {
    const tilt = at('tilt'),
      twist = (f) => {
        const l = t.footL(f),
          r = t.footR(f),
          p = t.pelvis(f),
          [a, b] = t.freeLeg(f),
          w = t.free(f)[0],
          z = r[2] + (p[2] - 0.86 * Math.sin(a * rad) - r[2]) * w,
          x = r[0] + (p[0] - 0.09 - 0.86 * Math.sin(b * rad) - r[0]) * w;
        return -30 * Math.tanh((0.55 * Math.atan2(l[2] - z, Math.max(0.22, l[0] - x))) / rad / 30);
      },
      keys = [];
    for (let f = 0; f <= 104; f += 0.5) {
      let s = 0,
        n = 0;
      for (let d = -1; d <= 1; d += 0.5) {
        const g = f + d;
        if (g < 0 || g > 104) continue;
        s += twist(g);
        n++;
      }
      const v = tilt(f);
      keys.push([f, [v[0], s / n + v[1], 0, v[2]]]);
    } // 앞뒤 1프레임을 고르게 섞어 튀지 않게 한다
    t.hip = track(keys);
  }
  t.loose = at('loose', data.looseHand);
  const span = {
    L: rest.LeftArm.distanceTo(rest.LeftForeArm) + rest.LeftForeArm.distanceTo(rest.LeftHand),
  };
  const L = TIP * scale;

  // 부모부터 차례로 월드 회전을 정한다
  // setQ changes this joint only. World-space reads refresh the path
  // they use; the complete pose is still committed once before display.
  const setQ = (n, q) => {
    const b = bones[n];
    b.quaternion.copy(b.parent.getWorldQuaternion(Q()).invert().multiply(q));
    b.updateWorldMatrix(false, false);
  };
  const face = (n, delta) => setQ(n, delta.clone().multiply(restQ[n]));
  const swing = (n, child, to) => {
    const s = pos(n),
      q = Q().setFromUnitVectors(pos(child).sub(s).normalize(), to.clone().sub(s).normalize());
    setQ(n, q.multiply(rot(n)));
  };
  const frame = {},
    report = {},
    seen = { L: {}, R: {} };
  // 두 마디 IK. pole은 꺾이는 쪽 방향(벡터)
  function limb(a, b, c, target, pole, tag, full = 0.997) {
    const s = pos(a),
      l1 = rest[a].distanceTo(rest[b]),
      l2 = rest[b].distanceTo(rest[c]),
      d = target.clone().sub(s),
      want = d.length();
    const D = Math.min(want, (l1 + l2) * full);
    d.normalize();
    report[tag] = want - D;
    const n = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(),
      x = (l1 * l1 - l2 * l2 + D * D) / (2 * D),
      y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    swing(a, b, s.clone().addScaledVector(d, x).addScaledVector(n, y));
    swing(b, c, s.clone().addScaledVector(d, D));
  }
  // 골반에서 본 가슴: [앞으로 굽힘, 비틂(+ 왼쪽으로), 옆으로 굽힘(+ 왼쪽이 올라감)]
  const waist = (p, c) => {
    const e = new T.Euler().setFromQuaternion(p.clone().invert().multiply(c), 'YXZ');
    return [e.x, e.y, e.z].map((v) => v / rad);
  };
  const chain = [
    ['AKOLumbosacral', 0.1],
    ['Spine', 0.3],
    ['AKOLumbarLower', 0.5],
    ['AKOLumbarUpper', 0.7],
    ['Spine1', 0.86],
    ['Spine2', 0.97],
    ['AKOThoracicUpper', 1],
  ]; // 굽힘과 비틂은 갈비뼈가 아니라 허리에 모은다
  const mid = () => pos('AKOScapulaSocketL').lerp(pos('AKOScapulaSocketR'), 0.5);
  const skirts = Object.keys(bones).filter((n) => /^AKOSkirt.*01$/.test(n));

  function body(f) {
    for (const n in bones) {
      bones[n].position.copy(local[n][0]);
      bones[n].quaternion.copy(local[n][1]);
    }
    root.updateWorldMatrix(true, true);
    const pel = turn(val('hip', f)),
      che = turn(val('chest', f)),
      hea = turn(val('head', f)),
      h = bones.Hips;
    report.waist = waist(pel, che);
    h.position.copy(h.parent.worldToLocal(V(...val('pelvis', f))));
    h.updateWorldMatrix(false, false);
    face('Hips', pel);
    {
      const g = f + 1.4,
        at = bend(
          pel,
          che,
          turn(val('hip', g))
            .invert()
            .multiply(turn(val('chest', g))),
          smooth((f - join) / 3) * (1 - smooth((f - 25) / 4))
        );
      for (const [n, w] of chain) face(n, at(w));
    }
    face('Neck', che.clone().slerp(hea, 0.45));
    face('Head', hea);
    return { pel, che };
  }
  function swordBefore(f, che) {
    const [a, r] = t.arm(f),
      [gx] = t.gripX(f);
    // 윗몸을 비틀어도 검의 궤적은 정면을 지난다: 숙임만 따른다
    return mid().add(
      V(gx, r * Math.cos(a * rad), r * Math.sin(a * rad)).applyQuaternion(
        turn([t.chest(f)[0], 0, 0, 0])
      )
    );
  }
  // 팔 방향(어깨 가운데 → 손잡이). 옆에서 본 각도: 0 앞, 90 위, 180 뒤
  function armDir(g) {
    const v = g.clone().sub(mid()),
      a = Math.atan2(v.y, v.z) / rad;
    return a < -120 ? a + 360 : a;
  }
  // 타격 순간: 손 높이에서 칼끝이 바닥에 닿는 각도를 계산하고, 칼날이 파고든 자리를 이후의 고정점으로 삼는다.
  const BITE = data.bite,
    h0 = body(hit),
    g0 = swordBefore(hit, h0.che),
    dip = -Math.asin(clamp((g0.y + t.sunk(hit)[0]) / L, 0, 1)) / rad;
  const az0 = P.타격.blade[1],
    anchor = g0.clone().addScaledVector(aim(dip, az0), L - BITE),
    openHit = 180 - (dip - armDir(g0));
  const bladeOf = (v) => [v.blade[0] ?? dip, v.blade[1]];
  // 타격 전에는 칼 각도를 따로 정하지 않는다. 팔과 칼 사이 각도(180이면 일직선)만 정하고 칼은 팔을 따라간다.
  t.open = track(
    timing.open.map(([f, v, i, o]) => [f, [P[v].open ?? openHit, P[v].side ?? az0], i, o])
  );
  t.stuck = track(
    timing.stuck.map(([f, v, i, o]) => [f, typeof v === 'string' ? bladeOf(P[v]) : v, i, o])
  );
  function swordAt(f, che) {
    if (f < hit) {
      const grip = swordBefore(f, che),
        [open, az] = t.open(f),
        th = armDir(grip) + 180 - open;
      return { grip, d: aim(th, az), e: aim(th - 90, az), th };
    }
    const [th, az] = t.stuck(f),
      d = aim(th, az),
      [sx, sz] = t.skid(f);
    return {
      grip: anchor
        .clone()
        .add(V(sx, 0, sz))
        .addScaledVector(d, t.sunk(f)[0] - t.sunk(hit)[0] - (L - BITE)),
      d,
      e: aim(th - 90, az),
      th,
    };
  }
  function leg(S, f, pel) {
    const s = S === 'L' ? 'Left' : 'Right',
      ball = rest[s + 'ToeBase'],
      [x, y, z, lift] = val('foot' + S, f);
    const flat = spin(Y, S === 'L' ? 6 : -10);
    let q = flat.clone().multiply(spin(X, lift));
    const ankle = V(x, y, z).sub(
      ball
        .clone()
        .sub(rest[s + 'Foot'])
        .applyQuaternion(q)
    );
    let w = 0;
    if (S === 'R' && (w = t.free(f)[0]) > 0) {
      const [back, out, len] = t.freeLeg(f),
        H = pos('RightUpLeg'),
        reach = len * 0.903;
      const dir = V(-Math.sin(out * rad), -Math.cos(back * rad), -Math.sin(back * rad)).normalize();
      ankle.lerp(H.addScaledVector(dir, reach), w);
      q = q.slerp(spin(X, back + t.point(f)[0]), w); // 발끝까지 다리 선을 잇는다
    }
    const legDir = ankle
        .clone()
        .sub(pos(s + 'UpLeg'))
        .normalize(),
      left = X.clone().applyQuaternion(Q().slerp(pel, w));
    const tuck = f < join && pre['knee' + S] ? pre['knee' + S](f)[0] : (t['tuck' + S]?.(f)[0] ?? 0); // 무릎을 안쪽으로 모음
    const pole = legDir
      .clone()
      .cross(left)
      .addScaledVector(left, S === 'L' ? 0.12 - tuck : tuck - 0.16);
    limb(s + 'UpLeg', s + 'Leg', s + 'Foot', ankle, pole, 'leg' + S, 0.997 + 0.0029 * w); // 든 다리는 무릎을 완전히 편다
    face(s + 'Foot', q);
    if (w < 1) {
      const toe = rot(s + 'ToeBase');
      face(s + 'ToeBase', flat);
      if (w > 0) setQ(s + 'ToeBase', rot(s + 'ToeBase').slerp(toe, w));
    }
    // 치마는 허벅지를 따라가기만 한다(세부 움직임 없음)
    const local = pos(s + 'Leg')
      .sub(pos(s + 'UpLeg'))
      .applyQuaternion(pel.clone().invert());
    return Math.atan2(local.z, -local.y) / rad;
  }
  // 치마: 앞은 허벅지에 밀려 올라가고, 뒤는 몸을 숙인 만큼 아래로 처져 몸을 가린다.
  function cloth(pel, flex, pitch) {
    const droop = clamp(pitch - 22, 0, 70) * 0.85;
    for (const n of skirts) {
      const l = /L01/.test(n),
        r = /R01/.test(n),
        front = /front/.test(n),
        back = /back/.test(n);
      const a = l ? flex.L : r ? flex.R : Math.max(flex.L, flex.R);
      let deg = front
        ? clamp(a - 12, 0, 110) * 0.72
        : back
          ? droop * (r ? 0.2 : 1)
          : r
            ? a * 0.2 + droop * 0.3
            : clamp(a, 0, 110) * 0.35 + droop * 0.75;
      face(n, pel.clone().multiply(spin(X, -deg)));
      if (back) {
        const m = n.replace('01', '02');
        face(m, pel.clone().multiply(spin(X, -deg * 1.6)));
      }
    }
  }
  const digits = ['Index', 'Middle', 'Ring', 'Pinky'];
  // 손 자세: h 손목→손가락, k 새끼→검지. 손잡이는 손바닥을 가로지른다.
  function handQ(S, h, k) {
    k = k.clone().addScaledVector(h, -k.dot(h)).normalize();
    const n = h.clone().cross(k),
      m = new T.Matrix4().makeBasis(h, k, n),
      r = S === 'L' ? V(1, 0, 0) : V(-1, 0, 0),
      rm = new T.Matrix4().makeBasis(r, Z, r.clone().cross(Z));
    return {
      q: Q().setFromRotationMatrix(m).multiply(Q().setFromRotationMatrix(rm).invert()),
      palm: S === 'L' ? n : n.negate(),
    };
  }
  function curl(S, amount) {
    const s = S === 'L' ? 'Left' : 'Right',
      sign = S === 'L' ? -1 : 1;
    // Finger rotations cannot change the parent wrist.
    const handAxis = rot(s + 'Hand').multiply(restQ[s + 'Hand'].clone().invert());
    for (const d of digits)
      for (const [i, w] of [
        [1, 72],
        [2, 88],
        [3, 55],
      ]) {
        const b = bones[s + 'Hand' + d + i];
        if (!b) continue;
        const hand = handAxis;
        const axis = Z.clone().applyQuaternion(hand);
        setQ(
          b.name.replace(/[^A-Za-z0-9_]/g, '').replace(/^mixamorig/, ''),
          spin(axis, sign * w * amount).multiply(rot(s + 'Hand' + d + i))
        );
      }
    for (const [i, w] of [
      [1, 18],
      [2, 30],
      [3, 30],
    ]) {
      const n = s + 'HandThumb' + i;
      if (!bones[n]) continue;
      const hand = handAxis;
      setQ(n, spin(X.clone().applyQuaternion(hand), w * amount).multiply(rot(n)));
    }
  }
  // 손목 방향의 힌트(월드): 내리찍는 동안은 칼날 쪽, 박힌 뒤에는 바깥에서 감싸 쥠
  const poleR = track([
    [0, [-0.75, -0.35, -0.55]],
    [4.5, [-0.85, -0.1, -0.5]],
    [10, [-0.95, -0.1, 0.35]],
    [15, [-0.85, 0.1, 0.55]],
    [20, [-0.9, -0.35, -0.1]],
    [22.5, [-0.95, -0.2, 0.2]],
    [31, [-0.95, -0.1, 0.1]],
    [39.5, [-0.1, -0.6, 0.75]],
    [49, [-0.7, -0.15, 0.7]],
    [58, [-0.75, 0, 0.65]],
    [70.5, [-0.85, 0.1, -0.1]],
    [86, [-0.8, -0.5, -0.35]],
  ]);
  const poleL = track([
    [0, [0.75, -0.35, -0.55]],
    [4.5, [0.85, -0.1, -0.5]],
    [10, [0.95, -0.1, 0.35]],
    [15, [0.85, 0.1, 0.55]],
    [20, [0.9, -0.35, -0.1]],
    [24, [0.4, -0.3, -0.8]],
    [50, [0.6, 0.2, -0.7]],
    [73, [0.85, -0.2, -0.5]],
    [86, [0.8, -0.5, -0.35]],
  ]);
  const follow = track([
    [20, 0.75, 0, 0],
    [32, 1.1, 0, 0],
    [46, 1.1, 0, 0],
    [60, 0.75, 0, 0],
  ]);
  // 검을 놓은 왼손: 놓는 순간의 손목 꺾임(아래팔 기준)을 기억했다가 9프레임에 걸쳐 편다. 한 프레임에 홱 돌지 않는다.
  const LET = 19.2;
  let held = null;
  function letGo(s, S, f, relaxed) {
    if (!held) return relaxed;
    const goal = relaxed.clone().multiply(Q().slerp(held, 1 - smooth((f - LET) / 9)));
    seen[S].goal = goal.clone();
    wear(s, relaxed, goal);
    curl(S, 0.25 + 0.75 * smooth(t.holdL(f)[0]));
    report['off' + S] = 0;
  }
  function arm(S, f, sw, che) {
    const [loosen, up] = S === 'R' ? t.regrip(f) : [0, 0]; // 고쳐 잡기: 오른손을 풀어 손잡이 위쪽으로 옮겨 쥔다
    const s = S === 'L' ? 'Left' : 'Right',
      side = S === 'L' ? 1 : -1,
      k = (scale * 0.6126542901234567) / 0.6126542901234567;
    const socket = 'AKOScapulaSocket' + S,
      point =
        S === 'R'
          ? sw.grip.clone().addScaledVector(sw.d, -up)
          : sw.grip
              .clone()
              .addScaledVector(sw.d, LOW[1] * scale)
              .addScaledVector(sw.e, LOW[0] * scale);
    const hold = S === 'R' ? 1 : t.holdL(f)[0],
      planted = smooth((f - 20) / 12);
    const pole = V(...(S === 'L' ? poleL : poleR)(f)).applyQuaternion(che);
    // 어깨뼈는 팔을 드는 쪽으로 조금 따라 올라간다
    const lift = (dir) => {
      const v = dir.clone().normalize().applyQuaternion(che.clone().invert()),
        up = 26 * clamp(v.y + 0.15),
        fw = 14 * clamp(v.z);
      face(
        s + 'Shoulder',
        che
          .clone()
          .multiply(spin(Z, side * up))
          .multiply(spin(Y, -side * fw))
      );
      seen[S].shrug = [up, fw];
    };
    const loose = V(...t.loose(f)).multiplyScalar(span.L);
    lift(
      point
        .clone()
        .sub(pos(s + 'Arm'))
        .lerp(loose, 1 - hold)
    );
    const regrip = S === 'L' && f > 40,
      axis = sw.d.clone().multiplyScalar(regrip ? -1 : 1);
    const inward = V(-side * 0.9, -0.1, 0.35),
      hint = sw.e.clone().lerp(inward, regrip ? 1 : planted);
    const H = pos(s + 'Hand');
    let q,
      wrist = point.clone();
    for (let i = 0; i < 4; i++) {
      const fore = point
          .clone()
          .sub(pos(s + 'ForeArm'))
          .normalize(),
        h = hint
          .clone()
          .normalize()
          .multiplyScalar(0.9)
          .addScaledVector(fore, S === 'R' ? follow(f)[0] : 0.75); // 검을 당기는 동안에는 손이 아래팔을 더 따라간다
      h.addScaledVector(axis, -h.dot(axis) * 0.75).normalize();
      const g = handQ(S, h, axis);
      q = g.q.multiply(restQ[s + 'Hand']);
      wrist = point
        .clone()
        .addScaledVector(h, -0.06 - 0.045 * loosen)
        .addScaledVector(g.palm, -0.018);
      const target = wrist.clone();
      if (hold < 1) {
        // 손은 몸을 가로지르지 않고 어깨를 중심으로 돌아간다
        const c = pos(s + 'Arm'),
          u = target.clone().sub(c),
          v = loose,
          lu = u.length(),
          lv = v.length(),
          un = u.normalize(),
          vn = v.clone().normalize();
        const whole = Q().setFromUnitVectors(un, vn),
          part = Q().slerp(whole, 1 - hold);
        target.copy(un.applyQuaternion(part).multiplyScalar(lu + (lv - lu) * (1 - hold))).add(c);
      }
      limb(s + 'Arm', s + 'ForeArm', s + 'Hand', target, pole, 'arm' + S);
      seen[S].wrist = target;
    }
    const relaxed = rot(s + 'Hand');
    // 손목 비틀림의 절반은 아래팔이 나눠 가진다
    const goal =
      S === 'L' && f > LET && f < LET + 9 ? null : relaxed.clone().slerp(q, smooth(hold));
    if (!goal) return letGo(s, S, f, relaxed);
    if (S === 'L' && Math.abs(f - LET) < 1e-9) held = relaxed.clone().invert().multiply(goal);
    seen[S].goal = goal.clone();
    wear(s, relaxed, goal);
    curl(S, (0.25 + 0.75 * smooth(hold)) * (1 - 0.7 * loosen));
    report['off' + S] = hold === 1 ? pos(s + 'Hand').distanceTo(wrist) : 0;
  }
  function wear(s, relaxed, goal) {
    const dirF = pos(s + 'Hand')
        .sub(pos(s + 'ForeArm'))
        .normalize(),
      dq = goal.clone().multiply(relaxed.clone().invert());
    if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w);
    const tw = 2 * Math.atan2(dq.x * dirF.x + dq.y * dirF.y + dq.z * dirF.z, dq.w);
    setQ(
      s + 'ForeArm',
      Q()
        .setFromAxisAngle(dirF, clamp(tw, -1.6, 1.6) * 0.5)
        .multiply(rot(s + 'ForeArm'))
    );
    setQ(s + 'Hand', goal);
  }
  // 9프레임의 원래 팔을 재어, 새 앞부분의 끝이 그 위치·방향·빠르기와 똑같아지게 한다
  function meet() {
    const D = 0.02,
      shot = (f) => {
        const { che } = body(f),
          m = mid(),
          sw = swordAt(f, che),
          inv = che.clone().invert(),
          o = {};
        for (const S of ['R', 'L']) {
          arm(S, f, sw, che);
          const k = S === 'L' ? 1 : -1,
            w = seen[S].wrist.clone().sub(m).applyQuaternion(inv),
            p = (S === 'L' ? poleL : poleR)(f);
          o['hand' + S] = [k * w.x, w.y, w.z];
          o['shrug' + S] = [...seen[S].shrug];
          o['pole' + S] = [k * p[0], p[1], p[2]];
          o['q' + S] = inv.clone().multiply(seen[S].goal);
          o['curl' + S] = [1];
          o['knee' + S] = [0];
        }
        return o;
      };
    const a = shot(join),
      b = shot(join + D),
      rate = (x, y) => ({ d: x.map((v, i) => (y[i] - v) / D) });
    for (const k in front) {
      if (/^turn/.test(k)) {
        const S = k[4],
          side = S === 'L' ? 1 : -1,
          end = a['q' + S],
          inv = end.clone().invert();
        let last = null;
        const list = front[k].map(([f, v, i, o]) => [
          f,
          logQ(
            inv
              .clone()
              .multiply(
                handQ(
                  S,
                  V(side * v[0], v[1], v[2]).normalize(),
                  V(side * v[3], v[4], v[5])
                ).q.multiply(restQ[(S === 'L' ? 'Left' : 'Right') + 'Hand'])
              )
          ).toArray(),
          i,
          o,
        ]);
        list.push([
          join,
          [0, 0, 0],
          {
            d: logQ(inv.clone().multiply(b['q' + S]))
              .multiplyScalar(1 / D)
              .toArray(),
          },
        ]);
        for (let i = list.length - 2; i >= 0; i--) {
          const n = V(...list[i + 1][1]),
            v = V(...list[i][1]),
            l = v.length();
          if (l > 1e-6) {
            const other = v.clone().multiplyScalar((l - 2 * Math.PI) / l);
            if (other.distanceTo(n) < v.distanceTo(n)) list[i][1] = other.toArray();
          }
        }
        const go = track(list);
        pre[k] = (f) => end.clone().multiply(expQ(go(f)));
        continue;
      }
      const e = a[k] ?? t[k](join),
        g = b[k] ?? t[k](join + D);
      const at0 =
        timing === slamRun.of && /^(pelvis|foot[LR])$/.test(k)
          ? front[k].map(([f, v, ...q]) => [
              f,
              [v[0], v[1], v[2] - slamRun.far, ...v.slice(3)],
              ...q,
            ])
          : front[k];
      pre[k] = track([...at0, [join, e, rate(e, g)]]);
    }
  }
  // 대기와 공격이 터져 나오는 팔: 손목이 정해진 길을 지나고 팔꿈치는 IK가 계산한다
  const straight = { R: track(along.R), L: track(along.L) };
  function armFree(S, f, che, m) {
    const s = S === 'L' ? 'Left' : 'Right',
      side = S === 'L' ? 1 : -1,
      out = (v) => V(side * v[0], v[1], v[2]).applyQuaternion(che);
    const [up, fw] = val('shrug' + S, f);
    face(
      s + 'Shoulder',
      che
        .clone()
        .multiply(spin(Z, side * up))
        .multiply(spin(Y, -side * fw))
    );
    limb(
      s + 'Arm',
      s + 'ForeArm',
      s + 'Hand',
      out(val('hand' + S, f)).add(m),
      out(pre['pole' + S](f)),
      'arm' + S
    );
    const grip = che.clone().multiply(pre['turn' + S](f)),
      line = handQ(
        S,
        pos(s + 'Hand')
          .sub(pos(s + 'ForeArm'))
          .normalize(),
        Z.clone().applyQuaternion(
          che
            .clone()
            .multiply(pre['turn' + S](Math.min(f, 4.6)))
            .multiply(restQ[s + 'Hand'].clone().invert())
        )
      ).q.multiply(restQ[s + 'Hand']);
    wear(s, rot(s + 'Hand'), grip.slerp(line, straight[S](f)[0]));
    curl(S, pre['curl' + S](f)[0]);
  }
  meet();
  {
    const { che } = body(LET);
    arm('L', LET, swordAt(LET, che), che);
  } // 놓는 순간의 손목을 한 번 재어 둔다
  const kit = {
    V,
    Q,
    X,
    Y,
    Z,
    rad,
    clamp,
    smooth,
    turn,
    spin,
    aim,
    TIP,
    LOW,
    L,
    bones,
    root,
    blade,
    scale,
    pos,
    rot,
    rest,
    restQ,
    local,
    setQ,
    face,
    swing,
    limb,
    chain,
    waist,
    mid,
    skirts,
    handQ,
    curl,
    wear,
    report,
    val,
    t,
    swordAt,
    body,
    seen,
    flat: { L: 6, R: -10 },
  };
  let next = null; // 2~5타(combo-rig.js)
  function update(f, start = 0) {
    if (next && f > next.from) return next.update(f);
    phase = start;
    const { pel, che } = body(f),
      m = mid();
    const flex = { L: leg('L', f, pel), R: leg('R', f, pel) };
    cloth(pel, flex, val('hip', f)[0]);
    const sw = swordAt(f, che);
    frame.m = m;
    frame.che = che;
    if (f < join) {
      armFree('R', f, che, m);
      armFree('L', f, che, m);
    } else {
      arm('R', f, sw, che);
      arm('L', f, sw, che);
    }
    const s = t.size(f)[0] * 0.6126542901234567 * scale;
    blade.visible = s > 0.02;
    blade.scale.setScalar(Math.max(s, 0.001));
    blade.position.copy(sw.grip);
    blade.quaternion.setFromRotationMatrix(
      new T.Matrix4().makeBasis(sw.e, sw.d, sw.e.clone().cross(sw.d))
    );
    root.updateWorldMatrix(true, true);
    const j = {};
    for (const n of [
      'Hips',
      'Spine2',
      'Head',
      'LeftArm',
      'LeftForeArm',
      'LeftHand',
      'RightArm',
      'RightForeArm',
      'RightHand',
      'LeftUpLeg',
      'LeftLeg',
      'LeftFoot',
      'LeftToeBase',
      'RightUpLeg',
      'RightLeg',
      'RightFoot',
      'RightToeBase',
    ])
      j[n] = pos(n).toArray();
    j.grip = sw.grip.toArray();
    j.tip = sw.grip.clone().addScaledVector(sw.d, L).toArray();
    j.th = sw.th;
    return { joints: j, report: { ...report } };
  }
  return {
    update,
    dip,
    openHit,
    frame,
    kit,
    chain(make) {
      next = make(kit, update);
      return next;
    },
  };
}
