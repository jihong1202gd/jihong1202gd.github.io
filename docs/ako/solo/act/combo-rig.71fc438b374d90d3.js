// 2~5타: combo-pose.js(자세)와 combo-timing.js(박자)의 숫자를 읽어 몸을 움직인다. 1타 30프레임의 자세와 빠르기에서 그대로 이어진다.
// 순서는 1타와 같다: 골반과 발 → 몸통 → 무기 → 손(IK).
import { T } from '/docs/ako/solo/act/model.16182b5101faa3fd.js';
import { track } from '/docs/ako/skilltakes/motion-curve.c456ff1eeb495ce1.js';
import { bend } from '/docs/ako/solo/act/waist.b8669424da6835ae.js';
import { strands, LIMIT } from '/docs/ako/solo/act/rage.69d9d0e1faf97fec.js';
export const from = 30;
// plan: 박자와 함께 이 흐름이 시작하는 프레임, 대기로 돌아갈 자리와 구간, 떨림, 검이 보이는 구간
export const makeCombo = (plan) => (kit, first) => {
  const { timing, START, home, BACK } = plan;
  const {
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
    limb,
    chain,
    mid,
    skirts,
    handQ,
    curl,
    wear,
    report,
    val,
    t: old,
    swordAt,
  } = kit;
  const FULL = 0.903,
    deg = (x) => x / rad,
    polar = (v) => [
      deg(Math.atan2(v.x, v.z)),
      deg(Math.asin(clamp(v.y / v.length(), -1, 1))),
      v.length(),
    ];
  const angle = (a, b) => {
    let d = (a - b) % 360;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    return b + d;
  };
  // 1타가 끝나는 순간을 잰다
  function probe(f) {
    first(f);
    const m = mid(),
      che = turn(val('chest', f)),
      inv = che.clone().invert(),
      sw = swordAt(f, che),
      o = {};
    for (const k of ['pelvis', 'hip', 'chest', 'head']) o[k] = [...val(k, f)];
    o.grip = polar(sw.grip.clone().sub(m));
    o.blade = [old.stuck(f)[1], old.stuck(f)[0]];
    o.roll = [0];
    o.handL = pos('LeftHand').sub(m).applyQuaternion(inv).toArray();
    const leg = pos('RightFoot').sub(pos('RightUpLeg'));
    o.legR = polar(leg);
    o.legR[0] = angle(o.legR[0], 180);
    o.legR[2] /= FULL;
    o.tip = sw.grip.clone().addScaledVector(sw.d, L);
    o.q = {};
    for (const n of [
      'LeftHand',
      'RightHand',
      'LeftFoot',
      'RightFoot',
      'LeftArm',
      'LeftForeArm',
      'RightArm',
      'RightForeArm',
      'LeftToeBase',
      'RightToeBase',
    ])
      o.q[n] = rot(n);
    o.wrist = { L: pos('LeftHand'), R: pos('RightHand') };
    return o;
  }
  const D = 0.05,
    b0 = probe(from - D),
    a0 = probe(from),
    t = {};
  const value = (k, v) => [].concat(v);
  first(0, 0);
  const idleQ = {},
    idleHip = pos('Hips');
  for (const n in bones) idleQ[n] = bones[n].quaternion.clone();
  for (const k in timing) {
    const keys = timing[k].map(([f, v, i, o]) => [f, value(k, v), i, o]);
    if (a0[k] && k !== 'q')
      keys.unshift([from, a0[k], null, { d: a0[k].map((v, i) => (v - b0[k][i]) / D) }]);
    t[k] = track(keys);
  }
  // 골반은 다리에서 나온다: 디딘 발끝의 방향 + 두 발의 앞뒤 차이 + 뒤로 든 다리. 거기에 가슴이 움직인 만큼 조금(PULL) 늦게 끌려간다
  if (timing.tilt) {
    const PULL = 0.38,
      g = (k, f) => t[k](f),
      wL = (f) => (t.freeL ? g('freeL', f)[0] : 0),
      wR = (f) => (t.freeR ? g('freeR', f)[0] : 0),
      end = Math.max(timing.chest.at(-1)[0], START + BACK[1]);
    const legs = (f) => {
      const a = wL(f),
        b = wR(f),
        p = g('pelvis', f),
        foot = (S, w) => {
          const k = g('foot' + S, f),
            o = V(k[0], 0, k[2]);
          if (w > 0) {
            const [az, el, n] = g('leg' + S, f),
              d = aim(el, az).multiplyScalar(n * FULL);
            o.lerp(V(p[0] + d.x, 0, p[2] + d.z), w);
          }
          return o;
        };
      const ka = 1.02 - a,
        kb = 1.02 - b,
        toe = (g('yawL', f)[0] * ka + g('yawR', f)[0] * kb) / (ka + kb),
        r = toe * rad,
        L1 = foot('L', a),
        R1 = foot('R', b),
        d = L1.clone().sub(R1),
        fw = d.x * Math.sin(r) + d.z * Math.cos(r),
        lat = d.x * Math.cos(r) - d.z * Math.sin(r);
      const m = L1.lerp(R1, 0.5),
        x = (p[0] - m.x) * Math.cos(r) - (p[2] - m.z) * Math.sin(r),
        back = (S, w) => {
          if (!(w > 0)) return 0;
          const [az, el] = g('leg' + S, f),
            v = aim(el, az);
          return (
            w *
            clamp((Math.atan2(-(v.x * Math.sin(r) + v.z * Math.cos(r)), -v.y) / rad - 20) / 70) *
            28
          );
        };
      return [
        Math.max(back('L', a), back('R', b)),
        toe - 28 * Math.tanh((0.5 * deg(Math.atan2(fw, Math.max(0.24, lat)))) / 28),
        4 * Math.tanh(x / 0.09) * (1 - Math.max(a, b)),
      ];
    }; // 체중이 실린 쪽 골반이 올라간다
    const even = (fn, f, h) => {
      const o = [0, 0, 0];
      for (let k = -3; k <= 3; k++) {
        const v = fn(clamp((f + (k * h) / 3 - from) / (end - from)) * (end - from) + from);
        for (let c = 0; c < 3; c++) o[c] += v[c] / 7;
      }
      return o;
    };
    const soft = (v, m) => {
      const a = Math.abs(v),
        k = 0.65 * m;
      return a < k ? v : Math.sign(v) * (k + (m - k) * Math.tanh((a - k) / (m - k)));
    }; // 허리가 꺾이는 한계
    const E = (p, y, z) => Q().setFromEuler(new T.Euler(p * rad, y * rad, z * rad, 'YXZ')),
      raw = (f) => {
        const l = even(legs, f + 1, 2),
          c = g('chest', Math.max(from, f - 1)),
          cy = c[1] + c[2] * 0.8,
          k = g('tilt', f);
        const h = E(
            l[0] * 0.7 + PULL * c[0] + k[0],
            l[1] + PULL * (cy - l[1]) + k[1],
            l[2] + 0.25 * c[3] + k[2]
          ),
          che = turn(g('chest', f)),
          e = new T.Euler().setFromQuaternion(h.invert().multiply(che), 'YXZ');
        return che.multiply(
          E(soft(e.x / rad, 44), soft(e.y / rad, 44), soft(e.z / rad, 22)).invert()
        );
      };
    const own = t.hipW && t.hip,
      set = own ? (f) => raw(f).slerp(turn(own(f)), clamp(t.hipW(f)[0])) : raw; // hipW: 골반 각도를 hip 값으로 직접 정하는 정도. 정하지 않은 타격은 예전 그대로
    const d0 = set(from).invert().multiply(turn(a0.hip)),
      keys = [];
    let last = a0.hip[1];
    for (let f = from; f <= end; f += 0.5) {
      const q = set(f).multiply(Q().slerp(d0, 1 - smooth((f - from) / 6))),
        e = new T.Euler().setFromQuaternion(q, 'YXZ');
      let y = e.y / rad;
      y += 360 * Math.round((last - y) / 360);
      last = y;
      keys.push([f, [e.x / rad, y, 0, e.z / rad]]);
    }
    t.hip = track(keys);
  }
  const get = (k, f) => t[k](f);
  let fix = null;
  const shift = V(0, 0, 0),
    pull = V(0, 0, 0); // 디딘 발이나 쥔 손이 닿지 않을 때 골반과 손잡이를 옮기는 양
  // 머리카락: 고개를 늦게 따라가는 만큼 + 헝클어진 만큼. 관절마다 머리에서 잰 각도가 정해 둔 값을 넘지 않는다
  let headQ = Q();
  const cap = (q, max) => {
    if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
    const a = (2 * Math.acos(clamp(q.w, -1, 1))) / rad;
    return a > max ? Q().slerp(q, max / a) : q;
  };
  function hair(f, hea) {
    const inv = hea.clone().invert(),
      m = get('mess', f)[0],
      lag = (d) => inv.clone().multiply(turn(get('head', f - d))),
      old = [lag(1.6), lag(3)];
    for (const n in strands) {
      const max = /Fringe/.test(n) ? LIMIT.fringe : LIMIT.hair,
        [a, b, c] = strands[n],
        tip = n.endsWith('02');
      const soft = (x) => {
        const q = cap(x, 179),
          w = (2 * Math.acos(clamp(q.w, -1, 1))) / rad;
        return w < 1e-6 ? q : Q().slerp(q, (max * (1 - Math.exp(-w / (tip ? 22 : 34) / 1))) / w);
      }; // 많이 흔들어도 부드럽게 한계에 닿는다
      const q = soft(old[tip ? 1 : 0].clone())
        .multiply(spin(Y, b * m))
        .multiply(spin(X, a * m))
        .multiply(spin(Z, c * m));
      if (/(Side|Back)L/.test(n)) q.premultiply(spin(Z, get('tug', f)[0] * (tip ? 10 : 7))); // 왼손이 쥔 쪽만 손을 따라 들린다
      face('AKOHair' + n, hea.clone().multiply(Q().slerp(cap(q, max), smooth((f - from) / 8))));
      report['hair' + n] = (2 * Math.acos(clamp(Math.abs(cap(q, max).w), -1, 1))) / rad;
    }
  }
  function body(f) {
    for (const n in bones) {
      bones[n].position.copy(local[n][0]);
      bones[n].quaternion.copy(local[n][1]);
    }
    root.updateWorldMatrix(true, true);
    const shake = plan.shake(f),
      c = [...get('chest', f)],
      hd = [...get('head', f)];
    c[0] += shake[0];
    c[2] += shake[1];
    hd[0] -= shake[0] * 0.6;
    hd[3] += shake[1] * 0.5;
    const pel = turn(get('hip', f)),
      che = turn(c),
      hea = turn(hd),
      h = bones.Hips;
    report.waist = kit.waist(pel, che);
    h.position.copy(h.parent.worldToLocal(V(...get('pelvis', f)).add(shift)));
    h.updateWorldMatrix(false, false);
    face('Hips', pel);
    {
      const g = f + 1.4,
        at = bend(
          pel,
          che,
          t.tilt
            ? turn(get('hip', g))
                .invert()
                .multiply(turn(get('chest', g)))
            : null,
          smooth((f - from) / 4)
        );
      for (const [n, w] of chain) face(n, at(w));
    }
    face('Neck', che.clone().slerp(hea, 0.45));
    face('Head', hea);
    headQ = hea;
    hair(f, hea);
    return { pel, che, yaw: get('hip', f)[1] };
  }
  function sword(f) {
    const [ga, ge, gr] = get('grip', f),
      grip = mid().addScaledVector(aim(ge, ga), gr).add(pull);
    let [az, el] = get('blade', f);
    const pin = get('pin', f)[0];
    let d = aim(el, az);
    if (pin > 0) {
      const to = a0.tip.clone().sub(grip).normalize();
      d.lerp(to, pin).normalize();
      grip.lerp(a0.tip.clone().addScaledVector(to, (t.deep ? get('deep', f)[0] : 0) - L), pin);
      [az, el] = [angle(polar(d)[0], az), polar(d)[1]];
    }
    if (t.plant) {
      const [x, y, z, w] = get('plant', f);
      if (w > 0) {
        const P = V(x, y, z),
          to = P.clone().sub(grip).normalize();
        d.lerp(to, w).normalize();
        grip.lerp(P.addScaledVector(to, -L), w);
        [az, el] = [angle(polar(d)[0], az), polar(d)[1]];
      }
    } // plant: 다시 박은 칼끝 [x, y, z, 묶는 정도](1타 연기)
    // 칼끝은 바닥 아래로 정해 둔 깊이까지만 내려간다
    const floor = -get('sink', f)[0],
      low = deg(Math.asin(clamp((floor - grip.y) / L, -1, 1)));
    const real = deg(Math.asin(clamp(d.y, -1, 1)));
    let touch = 0;
    if (real < low) {
      touch = low - real;
      el = el > 90 ? 180 - low : low;
      d = aim(el, az);
    }
    const r = get('roll', f)[0] * rad,
      e = aim(el - 90, az)
        .multiplyScalar(Math.cos(r))
        .addScaledVector(V(Math.cos(az * rad), 0, -Math.sin(az * rad)), Math.sin(r));
    return { grip, d, e, az, el, touch, arm: grip.clone().sub(mid()).normalize() };
  }
  function leg(S, f, pel, yaw, keep) {
    const s = S === 'L' ? 'Left' : 'Right',
      ball = rest[s + 'ToeBase'],
      [x, y, z, lift] = get('foot' + S, f),
      fy = get('yaw' + S, f)[0],
      flat = spin(Y, fy);
    let q = flat.clone().multiply(spin(X, lift));
    const ankle = V(x, y, z).sub(
        ball
          .clone()
          .sub(rest[s + 'Foot'])
          .applyQuaternion(q)
      ),
      w = t['free' + S] ? get('free' + S, f)[0] : 0;
    if (w > 0) {
      const [az, el, len] = get('leg' + S, f),
        dir = aim(el, az);
      ankle.lerp(pos(s + 'UpLeg').addScaledVector(dir, len * FULL), w);
      ankle.y += (plan.hop ?? 0.55) * w * (1 - w); // 떼고 디딜 때 바닥을 쓸지 않는다
      const head = spin(Y, yaw),
        down = V(0, -1, 0);
      q = q.slerp(
        Q()
          .setFromUnitVectors(down, dir)
          .multiply(head)
          .multiply(spin(X, get('point', f)[0])),
        w
      );
    }
    if (keep > 0) q.multiply(Q().slerp(fix.foot[S], keep));
    const face0 = fy - kit.flat[S],
      left = X.clone().applyQuaternion(
        spin(Y, face0 + 0.45 * (angle(yaw, face0) - face0)).slerp(pel, w)
      );
    const legDir = ankle
        .clone()
        .sub(pos(s + 'UpLeg'))
        .normalize(),
      tuck = get('knee' + S, f)[0];
    limb(
      s + 'UpLeg',
      s + 'Leg',
      s + 'Foot',
      ankle,
      legDir
        .clone()
        .cross(left)
        .addScaledVector(left, S === 'L' ? 0.12 - tuck : tuck - 0.16),
      'leg' + S,
      (typeof plan.leg === 'function' ? plan.leg(f) : (plan.leg ?? 0.997)) +
        0.0029 * w * (S === 'R' ? 1 - smooth((f - 34) / 4) : 0)
    );
    // 무릎 앞면을 발끝 쪽으로 돌린다. follow는 [따르는 정도 0~1]. 정하지 않은 타격은 예전 그대로 골반을 따른다
    const fol = t['follow' + S] ? get('follow' + S, f)[0] : 0;
    if (fol > 0) {
      const hipY = polar(Z.clone().applyQuaternion(pel))[0],
        out = S === 'L' ? 1 : -1,
        k = clamp((angle(fy, hipY) - hipY) * out, -30, 42) * out,
        side = X.clone().applyQuaternion(spin(Y, hipY + k * 0.88));
      for (const [n, m] of [
        [s + 'UpLeg', s + 'Leg'],
        [s + 'Leg', s + 'Foot'],
      ]) {
        const u = pos(m.endsWith('Leg') ? s + 'Foot' : m)
            .sub(pos(n))
            .normalize(),
          flatten = (v) => v.addScaledVector(u, -v.dot(u)).normalize(),
          x0 = flatten(X.clone().applyQuaternion(rot(n).multiply(restQ[n].clone().invert()))),
          x1 = flatten(side.clone()),
          an = Math.atan2(x0.clone().cross(x1).dot(u), x0.dot(x1));
        setQ(
          n,
          Q()
            .setFromAxisAngle(u, an * fol)
            .multiply(rot(n))
        );
      }
    }
    // 든 발이 정강이를 따른다: shin은 [따르는 정도 0~1]. 골반을 90도 넘게 숙이면 골반 방향이 뒤집혀 발도 돌아간다. 정하지 않은 타격은 예전 그대로
    if (w > 0 && t['shin' + S])
      q = q.slerp(
        rot(s + 'Leg')
          .multiply(restQ[s + 'Leg'].clone().invert())
          .multiply(spin(X, get('point', f)[0])),
        w * get('shin' + S, f)[0]
      );
    face(s + 'Foot', q);
    if (w < 1) {
      const toe = rot(s + 'ToeBase');
      face(s + 'ToeBase', flat);
      if (w > 0) setQ(s + 'ToeBase', rot(s + 'ToeBase').slerp(toe, w));
    }
    const v = pos(s + 'Leg')
      .sub(pos(s + 'UpLeg'))
      .applyQuaternion(pel.clone().invert());
    return Math.atan2(v.z, -v.y) / rad;
  }
  // 치마: 1타와 같은 규칙에, 도는 동안 바깥으로 퍼지는 정도(flare)를 더한다
  function cloth(pel, flex, pitch, f) {
    const droop = clamp(pitch - 30, 0, 70) * 0.45,
      fl = get('flare', f)[0];
    const sp = t.spread ? get('spread', f)[0] : 0;
    for (const n of skirts) {
      const l = /L01/.test(n),
        r = /R01/.test(n),
        front = /front/.test(n),
        back = /back/.test(n);
      const a = l ? flex.L : r ? flex.R : Math.max(flex.L, flex.R);
      const d = front
        ? clamp(a - 12, 0, 110) * 0.72 + fl
        : back
          ? droop * (r ? 0.2 : 1) - fl
          : r
            ? a * 0.2 + droop * 0.3
            : clamp(a, 0, 110) * 0.35 + droop * 0.5;
      const out = /side/.test(n) ? fl * (l ? 1 : -1) : 0;
      if (sp > 0) {
        hold(n, l ? 1 : r ? -1 : 0, front ? 'front' : back ? 'back' : 'side', pel, d, sp);
        continue;
      }
      face(n, pel.clone().multiply(spin(Z, out)).multiply(spin(X, -d)));
      if (back) {
        const m = n.replace('01', '02');
        face(m, pel.clone().multiply(spin(X, -d * 1.6)));
      }
    }
  }
  // 치마를 양손으로 들어 펼침: 옆은 손 쪽으로 넓게, 앞뒤는 그 사이로 둥글게 처진다. 모아 둔 천이 풀리는 만큼 아래마디를 늘인다
  const OPEN = plan.open ?? {
    side: [34, 58, 0.08],
    front: [28, 46, 0.11],
    mid: [0, 0, 0.07],
    back: [28, 46, 0.11],
  };
  function hold(n, s, kind, pel, d, sp) {
    const [a, b, long] = OPEN[s === 0 ? 'mid' : kind],
      m = n.replace('01', '02'),
      fwd = kind === 'front' ? -1 : kind === 'back' ? 1 : 0;
    face(
      n,
      pel
        .clone()
        .multiply(spin(Z, s * a * sp))
        .multiply(spin(X, (-d + fwd * 6) * (kind === 'side' ? 1 - sp : 1)))
    );
    const e = local[m][0].clone();
    bones[m].position.copy(e.multiplyScalar(1 + (long * sp) / e.length()));
    face(
      m,
      pel
        .clone()
        .multiply(spin(Z, s * b * sp))
        .multiply(spin(X, (-d + fwd * 10) * (kind === 'side' ? 1 - sp : 1)))
    );
  }
  const basis = (a, b) => {
    const c = a.clone().cross(b);
    return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(a, b, c));
  };
  // 팔: 위팔·아래팔의 비틀림을 팔꿈치가 접히는 면에 맞춘다(팔이 몸을 가로질러도 뒤집히지 않는다)
  function limbArm(S, target, pole, keep) {
    const s = S === 'L' ? 'Left' : 'Right',
      A = pos(s + 'Arm'),
      l1 = rest[s + 'Arm'].distanceTo(rest[s + 'ForeArm']),
      l2 = rest[s + 'ForeArm'].distanceTo(rest[s + 'Hand']);
    const d = target.clone().sub(A),
      want = d.length(),
      len = Math.min(want, (l1 + l2) * (plan.reach ?? 0.997));
    d.normalize();
    report['arm' + S] = want - len;
    const n = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(),
      x = (l1 * l1 - l2 * l2 + len * len) / (2 * len),
      y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const el = A.clone().addScaledVector(d, x).addScaledVector(n, y),
      end = A.clone().addScaledVector(d, len),
      side0 = d.clone().cross(n);
    const put = (name, a, b, ref) => {
      const u = b.clone().sub(a).normalize(),
        m = side0.clone().cross(u).normalize(); // 팔이 90도 넘게 접혀도 뒤집히지 않는다
      const r = rest[ref].clone().sub(rest[name]).normalize(),
        rn = V(0, 0, -1).addScaledVector(r, r.z).normalize();
      let q = basis(u, m).multiply(basis(r, rn).invert());
      if (keep > 0)
        q = Q()
          .setFromAxisAngle(u, fix.twist[name] * keep)
          .multiply(q);
      setQ(name, q.multiply(restQ[name]));
    };
    put(s + 'Arm', A, el, s + 'ForeArm');
    put(s + 'ForeArm', el, end, s + 'Hand');
  }
  const out = (S, v) => V(S === 'L' ? v[0] : -v[0], v[1], v[2]);
  const hands = {};
  for (const s of ['Left', 'Right'])
    hands[s] = Object.keys(local).filter((n) => n.startsWith(s + 'Hand'));
  const tryTurn = {},
    SLANT = 36 * rad,
    HEM = [0.053, -0.085, 0.05];
  function arm(S, f, sw, che, keep) {
    const s = S === 'L' ? 'Left' : 'Right',
      side = S === 'L' ? 1 : -1,
      m = mid();
    for (const n of hands[s]) bones[n].quaternion.copy(local[n][1]); // 앞 계산의 손목·손가락 각도를 지우고 다시 잡는다
    const slide = get('slide' + S, f)[0],
      point = sw.grip.clone().addScaledVector(sw.d, (slide * scale * 0.6126542901234567) / 1),
      hold = get('hold' + S, f)[0],
      on = get('on' + S, f)[0];
    const base = out(S, get('pole' + S, f)).applyQuaternion(che),
      free = V(side * get('hand' + S, f)[0], ...get('hand' + S, f).slice(1))
        .applyQuaternion(che)
        .add(m);
    if (on > 0) {
      const a = pos(s + 'Arm'),
        b = out(S, get('at' + S, f))
          .applyQuaternion(headQ)
          .add(pos('Head'))
          .sub(a),
        c = free.clone().sub(a),
        lb = b.length(),
        lc = c.length();
      b.normalize();
      c.normalize();
      free.copy(
        c
          .applyQuaternion(Q().slerp(Q().setFromUnitVectors(c, b), on))
          .multiplyScalar(lc + (lb - lc) * on)
          .add(a)
      );
    }
    // hem: 손끝이 치마 옆자락을 잡고 있는 정도. 치마 뼈에 붙은 점을 잡으므로 치마가 들리는 만큼 손도 같이 올라간다
    const hem = t['hem' + S] ? get('hem' + S, f)[0] : 0;
    if (hem > 0) {
      const n = 'AKOSkirtside' + S + '02',
        a = pos(s + 'Arm'),
        tip = out(S, HEM).applyQuaternion(rot(n).multiply(restQ[n].clone().invert())).add(pos(n)),
        b = tip
          .addScaledVector(
            out(S, get('open' + S, f))
              .normalize()
              .applyQuaternion(che),
            -0.135
          )
          .sub(a),
        c = free.clone().sub(a),
        lb = b.length(),
        lc = c.length();
      b.normalize();
      c.normalize();
      free.copy(
        c
          .applyQuaternion(Q().slerp(Q().setFromUnitVectors(c, b), hem))
          .multiplyScalar(lc + (lb - lc) * hem)
          .add(a)
      );
    }
    const aimAt = free.clone().lerp(point, hold),
      v = aimAt
        .clone()
        .sub(pos(s + 'Arm'))
        .normalize()
        .applyQuaternion(che.clone().invert());
    const up = 26 * clamp(v.y + 0.15) + get('lift', f)[0] * (1 - hold * 0.5) + get('sh' + S, f)[0],
      fw = 14 * clamp(v.z) - 10 * clamp(-v.z) + get('sh' + S, f)[1],
      k = 1 - keep;
    face(
      s + 'Shoulder',
      che
        .clone()
        .multiply(spin(Z, side * (up * k + keep * fix.shrug[S][0])))
        .multiply(spin(Y, -side * (fw * k + keep * fix.shrug[S][1])))
    );
    const turned = t['flip' + S] ? clamp(get('flip' + S, f)[0]) : 0,
      ax = turned > 0.5 ? sw.d.clone().negate() : sw.d; // flip: 엄지가 손잡이 끝(칼끝 반대) 쪽으로 가게 쥔다. 정하지 않은 타격은 예전 그대로
    let q = null,
      target,
      pole = base;
    const firm = S === 'R' ? get('gripR', f)[0] : 1;
    for (let i = 0; i < 4; i++) {
      target = free;
      if (hold > 0) {
        // 힘을 뺀 손에서 가장 적게 돌려 손잡이를 쥔다. 손잡이는 손바닥을 36도까지 비스듬히 가로질러도 된다
        if (!i) limbArm(S, point, pole, keep);
        bones[s + 'Hand'].quaternion.copy(local[s + 'Hand'][1]);
        const H = rot(s + 'Hand').multiply(restQ[s + 'Hand'].clone().invert()),
          k0 = Z.clone().applyQuaternion(H),
          A = k0.angleTo(ax),
          by = A - SLANT * (1 - Math.exp(-A / SLANT));
        H.premultiply(Q().setFromAxisAngle(k0.clone().cross(ax).normalize(), by));
        report['cross' + S] = A / rad;
        // 손바닥이 향할 쪽을 정해 둔 경우 [바깥, 위, 앞, 세기](가슴 기준): 손잡이를 축으로 손을 돌려 그쪽을 보게 하고, 손목이 덜 꺾이게 비스듬히 쥔다
        const pw = t['palm' + S] ? get('palm' + S, f) : null;
        if (pw && pw[3] > 0) {
          const p = out(S, pw).applyQuaternion(che);
          p.addScaledVector(ax, -p.dot(ax)).normalize();
          const n = p.clone().multiplyScalar(side),
            h = ax.clone().cross(n),
            u = pos(s + 'Hand').sub(pos(s + 'ForeArm'));
          u.addScaledVector(p, -u.dot(p)).normalize();
          const a = Math.atan2(h.clone().cross(u).dot(p), h.dot(u)),
            c = Math.sign(a) * Math.min(SLANT, Math.abs(a)),
            r = Q().setFromAxisAngle(p, c);
          H.slerp(r.multiply(handQ(S, h, ax).q), smooth(pw[3]));
        }
        const h = V(side, 0, 0).applyQuaternion(H),
          palm = V(0, -1, 0).applyQuaternion(H);
        q = H.clone().multiply(restQ[s + 'Hand']);
        target = point
          .clone()
          .addScaledVector(h, -(t['gap' + S] ? (get('gap' + S, f)[1] ?? 0.06) : 0.06))
          .addScaledVector(palm, -(t['gap' + S] ? get('gap' + S, f)[0] : 0.018)); // gap: 손바닥과 손잡이 가운데 사이. 정하지 않은 타격은 예전 그대로
        if (turned > 0 && turned < 1)
          target.lerp(
            point.clone().addScaledVector(
              pos(s + 'Hand')
                .sub(pos(s + 'ForeArm'))
                .normalize(),
              -0.075
            ),
            4 * turned * (1 - turned)
          ); // 고쳐 쥐는 동안에는 손이 팔 방향 그대로 손잡이 옆을 지나간다
        if (hold < 1) {
          // 손은 몸을 가로지르지 않고 어깨를 중심으로 돌아 손잡이로 간다
          const c = pos(s + 'Arm'),
            a = free.clone().sub(c),
            b = target.clone().sub(c),
            la = a.length(),
            lb = b.length();
          a.normalize();
          b.normalize();
          target = a
            .applyQuaternion(Q().slerp(Q().setFromUnitVectors(a, b), hold))
            .multiplyScalar(la + (lb - la) * hold)
            .add(c);
        }
      }
      if (keep > 0) target = target.clone().addScaledVector(fix.wrist[S], keep);
      if (tryTurn[S])
        pole = base.clone().applyAxisAngle(
          target
            .clone()
            .sub(pos(s + 'Arm'))
            .normalize(),
          tryTurn[S] * rad
        ); // 팔꿈치 방향을 찾을 때만 쓴다
      limbArm(S, target, pole, keep);
    }
    {
      const c = che.clone().invert(),
        d = pos(s + 'Hand')
          .sub(pos(s + 'Arm'))
          .normalize(),
        n = pole.clone().addScaledVector(d, -pole.dot(d)).normalize().applyQuaternion(c),
        e = pos(s + 'ForeArm')
          .sub(mid())
          .applyQuaternion(c);
      report['pole' + S] = [S === 'L' ? n.x : -n.x, n.y, n.z];
      report['elbow' + S] = [S === 'L' ? e.x : -e.x, e.y, e.z];
      const h = pos(s + 'Hand')
        .sub(mid())
        .applyQuaternion(c);
      report['at' + S] = [S === 'L' ? h.x : -h.x, h.y, h.z];
    }
    const relaxed = rot(s + 'Hand');
    let goal = q ? relaxed.clone().slerp(q, smooth(hold) * smooth(firm)) : relaxed.clone();
    if (on > 0) {
      const l = get('lay' + S, f),
        h = out(S, l).normalize(),
        p = out(S, l.slice(3)).normalize();
      goal.slerp(
        headQ
          .clone()
          .multiply(handQ(S, h, p.clone().cross(h).multiplyScalar(side)).q)
          .multiply(restQ[s + 'Hand']),
        smooth(on)
      );
    }
    // 빈손의 방향을 가슴 기준으로 정한다: [손끝 바깥,위,앞, 손바닥 바깥,위,앞, 세기]
    if (t['open' + S]) {
      const l = get('open' + S, f);
      if (l[6] > 0) {
        const h = out(S, l).normalize(),
          p = out(S, l.slice(3, 6)).normalize();
        goal.slerp(
          che
            .clone()
            .multiply(handQ(S, h, p.clone().cross(h).multiplyScalar(side)).q)
            .multiply(restQ[s + 'Hand']),
          smooth(l[6])
        );
      }
    }
    if (keep > 0) goal = goal.multiply(Q().slerp(fix.hand[S], keep));
    {
      const u = pos(s + 'Hand')
          .sub(pos(s + 'ForeArm'))
          .normalize(),
        turn = goal.clone().multiply(relaxed.clone().invert());
      report['bend' + S] = (u.angleTo(u.clone().applyQuaternion(turn)) * 180) / Math.PI;
      {
        let w =
          (2 * Math.atan2(turn.x * u.x + turn.y * u.y + turn.z * u.z, turn.w) * 180) / Math.PI;
        report['turn' + S] = ((w + 540) % 360) - 180;
      }
    } // 손목이 꺾인 각도와 전체 회전
    wear(s, relaxed, goal);
    curl(S, get('curl' + S, f)[0]);
    if (t['tuck' + S]) fold(S, get('tuck' + S, f));
    if (t['gun' + S]) gun(S, get('gun' + S, f)[0]);
    if (t['wrap' + S]) wrap(S, get('wrap' + S, f));
    report['off' + S] = hold === 1 ? pos(s + 'Hand').distanceTo(target) : 0;
  }
  // 손가락마다 더 접는 정도: [검지·중지, 약지·새끼, 엄지]
  function fold(S, [two, rest2, thumb]) {
    const s = S === 'L' ? 'Left' : 'Right',
      sign = S === 'L' ? -1 : 1,
      handAxis = rot(s + 'Hand').multiply(restQ[s + 'Hand'].clone().invert()),
      axis = (v) => v.clone().applyQuaternion(handAxis);
    for (const [d, k] of [
      ['Index', two],
      ['Middle', two],
      ['Ring', rest2],
      ['Pinky', rest2],
    ])
      for (const [i, w] of [
        [1, 72],
        [2, 88],
        [3, 55],
      ])
        if (bones[s + 'Hand' + d + i])
          setQ(s + 'Hand' + d + i, spin(axis(Z), sign * w * k).multiply(rot(s + 'Hand' + d + i)));
    for (const [i, w] of [
      [1, 18],
      [2, 30],
      [3, 30],
    ])
      if (bones[s + 'HandThumb' + i])
        setQ(s + 'HandThumb' + i, spin(axis(X), w * thumb).multiply(rot(s + 'HandThumb' + i)));
  }
  // 총 모양 손(원거리 1·2타): 검지만 남기고 가운뎃손가락을 접는다. 정하지 않은 타격은 예전 그대로
  function gun(S, k) {
    const s = S === 'L' ? 'Left' : 'Right',
      sign = S === 'L' ? -1 : 1,
      z = () =>
        Z.clone().applyQuaternion(rot(s + 'Hand').multiply(restQ[s + 'Hand'].clone().invert()));
    for (const [i, w] of [
      [1, 72],
      [2, 88],
      [3, 55],
    ])
      if (bones[s + 'HandMiddle' + i])
        setQ(s + 'HandMiddle' + i, spin(z(), sign * w * k).multiply(rot(s + 'HandMiddle' + i)));
  }
  // 굵은 손잡이를 감싸는 손: 네 손가락의 마디 셋과 엄지 [옆으로 벌림, 굽힘]을 도(°)로 더한다. curl과 함께 쓴다
  function wrap(S, [a, b, c, open, bend]) {
    const s = S === 'L' ? 'Left' : 'Right',
      sign = S === 'L' ? -1 : 1,
      axis = (v) =>
        v.clone().applyQuaternion(rot(s + 'Hand').multiply(restQ[s + 'Hand'].clone().invert()));
    for (const d of ['Index', 'Middle', 'Ring', 'Pinky'])
      for (const [i, w] of [
        [1, a],
        [2, b],
        [3, c],
      ])
        if (bones[s + 'Hand' + d + i])
          setQ(s + 'Hand' + d + i, spin(axis(Z), sign * w).multiply(rot(s + 'Hand' + d + i)));
    if (bones[s + 'HandThumb1'])
      setQ(s + 'HandThumb1', spin(axis(Z), sign * open).multiply(rot(s + 'HandThumb1')));
    for (const [i, w] of [
      [2, bend],
      [3, bend],
    ])
      if (bones[s + 'HandThumb' + i])
        setQ(s + 'HandThumb' + i, spin(axis(Z), sign * w).multiply(rot(s + 'HandThumb' + i)));
  }
  function pass(f, keep) {
    shift.set(0, 0, 0);
    pull.set(0, 0, 0);
    let o, flex;
    for (let i = 0; i < 9; i++) {
      // 디딘 다리가 짧으면 골반을 발 쪽으로 조금 옮긴다. 더 모자란 다리부터 하나씩
      o = body(f);
      flex = { L: leg('L', f, o.pel, o.yaw, keep), R: leg('R', f, o.pel, o.yaw, keep) };
      let most = 1e-4,
        to = null;
      const both = plan.both?.(f),
        sum = V(0, 0, 0); // 5타는 확인받은 동작이라 두 다리를 함께 당기는 처음 방식을 그대로 쓴다
      for (const S of ['L', 'R']) {
        const w = t['free' + S] ? get('free' + S, f)[0] : 0,
          e = report['leg' + S] * (1 - w);
        if (e > 1e-4) {
          const s = S === 'L' ? 'Left' : 'Right',
            d = pos(s + 'Foot')
              .sub(pos(s + 'UpLeg'))
              .normalize();
          if (both) {
            to = d;
            most = 0;
            sum.addScaledVector(d, e * 1.02);
          } else if (e > most) {
            most = e;
            to = d;
          }
        }
      }
      if (!to || (both && i > 4)) break;
      shift.add(both ? sum : to.multiplyScalar(most * 1.02));
    }
    const { pel, che } = o;
    cloth(pel, flex, get('hip', f)[0], f);
    let sw;
    for (let i = 0; i < 8; i++) {
      // 쥔 손이 닿지 않으면 손잡이를 어깨 쪽으로 당긴다
      sw = sword(f);
      let far = 0;
      let most = 1e-4,
        back = null;
      for (const S of ['R', 'L']) {
        arm(S, f, sw, che, keep);
        const e = report['arm' + S] * smooth(get('hold' + S, f)[0]);
        if (e > most && keep < 1) {
          most = e;
          const s = S === 'L' ? 'Left' : 'Right';
          back = pos(s + 'Hand')
            .sub(pos(s + 'Arm'))
            .normalize();
        }
      }
      if (back) {
        far = 1;
        pull.addScaledVector(back, -most * 1.02);
      }
      if (!far) break;
    }
    report.shift = shift.length();
    report.pull = pull.length();
    return { sw, pel, che };
  }
  // 이음매: 30프레임에서 새 계산과 1타의 남은 차이를 재어 8프레임에 걸쳐 없앤다
  {
    const sh = { L: [...kit.seen.L.shrug], R: [...kit.seen.R.shrug] };
    fix = {
      foot: { L: Q(), R: Q() },
      hand: { L: Q(), R: Q() },
      wrist: { L: V(0, 0, 0), R: V(0, 0, 0) },
      twist: { LeftArm: 0, LeftForeArm: 0, RightArm: 0, RightForeArm: 0 },
      shrug: sh,
    };
    pass(from, 1);
    const now = {};
    for (const n in a0.q) now[n] = rot(n);
    const w = { L: pos('LeftHand'), R: pos('RightHand') };
    for (const S of ['L', 'R']) {
      const s = S === 'L' ? 'Left' : 'Right';
      fix.wrist[S] = a0.wrist[S].clone().sub(w[S]);
      fix.foot[S] = now[s + 'Foot']
        .multiply(restQ[s + 'Foot'].clone().invert())
        .invert()
        .multiply(a0.q[s + 'Foot'].clone().multiply(restQ[s + 'Foot'].clone().invert()));
    }
    pass(from, 1);
    for (const S of ['L', 'R'])
      for (const n of [
        (S === 'L' ? 'Left' : 'Right') + 'Arm',
        (S === 'L' ? 'Left' : 'Right') + 'ForeArm',
      ]) {
        const s = S === 'L' ? 'Left' : 'Right',
          u = pos(n.endsWith('ForeArm') ? s + 'Hand' : s + 'ForeArm')
            .sub(pos(n))
            .normalize();
        const dq = a0.q[n].clone().multiply(rot(n).invert());
        if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w);
        fix.twist[n] = n.endsWith('ForeArm')
          ? 0
          : 2 * Math.atan2(dq.x * u.x + dq.y * u.y + dq.z * u.z, dq.w);
      }
    for (let i = 0; i < 2; i++) {
      pass(from, 1);
      for (const S of ['L', 'R']) {
        const s = S === 'L' ? 'Left' : 'Right';
        fix.hand[S] = fix.hand[S].multiply(
          rot(s + 'Hand')
            .invert()
            .multiply(a0.q[s + 'Hand'])
        ).normalize();
      }
    }
  }
  // 끝에서 대기 자세로 넘어간다. 두 발은 이미 대기의 발 자리에 있다
  function settle(f) {
    const w = smooth((f - START - BACK[0]) / (BACK[1] - BACK[0]));
    if (w <= 0) return;
    const hip = pos('Hips');
    for (const n in bones) if (!/^P21/.test(n)) bones[n].quaternion.slerp(idleQ[n], w);
    {
      const h = bones.Hips;
      h.position.copy(
        h.parent.worldToLocal(hip.lerp(idleHip.clone().add(V(home[0], 0, home[1])), w))
      );
    }
    root.updateWorldMatrix(true, true);
    blade.visible = false;
  }
  function update(f) {
    const keep = 1 - smooth((f - from) / 8),
      { sw, che } = pass(f, keep);
    blade.visible = plan.shown(f);
    settle(f);
    blade.scale.setScalar(0.6126542901234567 * scale);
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
    j.th = sw.el;
    j.open = 180 - deg(sw.arm.angleTo(sw.d));
    j.touch = sw.touch;
    j.mid = mid().toArray();
    return { joints: j, report: { ...report } };
  }
  return { tryTurn, from, update, a0, get };
};
