// 스킬 움직임을 짜는 도구(67차). ranged.js의 자세 → 키, 발걸음 계산을 그대로 옮겼다
import { T } from '/docs/ako/solo/act/model.67406bb7f7977149.js';
import { free, palm, pole, base, mirror } from '/docs/ako/solo/act/ranged-kit.66a252f35cc28cf4.js';
export { free, palm, pole, base, mirror };
const R = Math.PI / 180;
export const zero = {
  tilt: [0, 0, 0],
  openL: [0, 0, 1, 0, -1, 0, 0],
  openR: [0, 0, 1, 0, -1, 0, 0],
  tuckL: [0, 0, 0],
  tuckR: [0, 0, 0],
  roll: [0],
  holdL: [0],
  holdR: [0],
  onL: [0],
  onR: [0],
  atL: [0.18, 0.05, 0.19],
  atR: [0.18, 0.05, 0.19],
  layL: [-0.6, 0.7, 0, -0.3, 0, -0.9],
  layR: [-0.6, 0.7, 0, -0.3, 0, -0.9],
  handL: [0.34, -0.34, 0.2],
  handR: [0.34, -0.34, 0.2],
  shL: [0, 0],
  shR: [0, 0],
  tug: [0],
  mess: [0],
  lift: [0],
  gripR: [1],
  curlL: [0.3],
  curlR: [0.3],
  slideL: [0.045],
  slideR: [0],
  sink: [0.06],
  pin: [0],
  freeL: [0],
  freeR: [0],
  legL: [180, -86, 1],
  legR: [180, -86, 1],
  point: [20],
  flare: [3],
  kneeL: [0.6],
  kneeR: [0.6],
  spread: [0],
  deep: [0],
  ...base,
};
// 자세를 바닥 위의 다른 자리로 옮긴다: [도는 각도, x, z]
const tf = ([a, x, z], [u, y, w, ...r]) => {
  const c = Math.cos(a * R),
    s = Math.sin(a * R);
  return [u * c + w * s + x, y, -u * s + w * c + z, ...r];
};
const TURN = { hip: 1, chest: 1, head: 1, legL: 0, legR: 0, yawL: 0, yawR: 0 };
const move = (keys, T) => {
  const o = {};
  for (const k in keys)
    o[k] = keys[k].map(([f, v, ...q]) => [
      f,
      k === 'pelvis' || /^foot/.test(k)
        ? tf(T, v)
        : k in TURN
          ? [].concat(v).map((x, i) => (i === TURN[k] ? x + T[0] : x))
          : v,
      ...q,
    ]);
  return o;
};
// 자세에 조금 더하기: 오래 들고 있는 자세도 멈춰 있지 않게 한다
export const plus = (p, d) => {
  const o = { ...p };
  for (const k in d) o[k] = (p[k] ?? zero[k]).map((v, i) => v + (d[k][i] ?? 0));
  return o;
};
const group = (k) =>
  k === 'pelvis' || k === 'hip' || k === 'chest' || k === 'head'
    ? k
    : /^(hand|open|pole|sh|curl|tuck|gun|on|at|lay)[LR]$/.test(k)
      ? 'arm' + k.at(-1)
      : /^(free|leg|knee)/.test(k) || k === 'point'
        ? 'leg'
        : 'etc';
// 손 방향은 [손끝, 손바닥] 벡터라 반대쪽으로 바로 섞으면 가운데에서 한 프레임에 뒤집힌다. 많이 도는 구간은 회전으로 고르게 나눈다
const hq = (v) => {
  const h = new T.Vector3(...v.slice(0, 3)).normalize(),
    p = new T.Vector3(...v.slice(3, 6));
  p.addScaledVector(h, -p.dot(h)).normalize();
  return new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(h, p, h.clone().cross(p))
  );
};
function turnEven(keys) {
  const o = [];
  keys.forEach((k, j) => {
    const a = keys[j - 1];
    if (a && (a[1][6] ?? 1) > 0.2 && (k[1][6] ?? 1) > 0.2) {
      const A = hq(a[1]),
        B = hq(k[1]),
        n = Math.ceil(A.angleTo(B) / R / 22);
      if (A.angleTo(B) / R > 50)
        for (let i = 1; i < n; i++) {
          const t = i / n,
            q = A.clone().slerp(B, 0.5 * t + 0.5 * t * t * (3 - 2 * t)),
            v = (x) => new T.Vector3(...x).applyQuaternion(q).toArray();
          o.push([
            a[0] + (k[0] - a[0]) * t,
            [
              ...v([1, 0, 0]),
              ...v([0, 1, 0]),
              ...(k[1].length > 6 ? [a[1][6] + (k[1][6] - a[1][6]) * t] : []),
            ],
          ]);
        }
    }
    o.push(k);
  });
  return o;
}
const FEET = ['footL', 'footR', 'yawL', 'yawR'];
// 자세 목록 → 갈래마다의 키. lag: 몸의 부분마다 먼저(-) 또는 늦게(+) 닿는 프레임
export function build(list, own = {}) {
  const t = {};
  for (const [f, pose, o = {}] of list) {
    const p = o.only ? pose : { ...zero, ...pose };
    for (const k in p) {
      if (FEET.includes(k) || !p[k]) continue;
      const S = k.at(-1);
      if (/^(at|lay)[LR]$/.test(k) && !p['on' + S]?.[0]) continue;
      if (/^leg[LR]$/.test(k) && !p['free' + S][0]) continue;
      (t[k] ??= []).push([f + (o.lag?.[group(k)] ?? 0), p[k], o.i, o.o]);
    }
  }
  for (const k in own) t[k] = own[k];
  for (const k of ['atL', 'atR', 'layL', 'layR', 'legL', 'legR']) t[k] ??= [[0, zero[k]]];
  for (const k in t) t[k].sort((a, b) => a[0] - b[0]);
  for (const k of ['openL', 'openR', 'layL', 'layR']) t[k] = turnEven(t[k]);
  return t;
}
// 발: 처음 자리와, [떼는 프레임, 딛는 프레임, 자리, 방향, {h 높이, l 뜬 동안 뒤꿈치}]
export function walk(S, at, yaw, list) {
  const foot = [[-60, at, 0, 0]],
    ya = [[-60, [yaw], 0, 0]];
  let p = at,
    y = yaw;
  for (const [s, e, q, w, o = {}] of list) {
    const d = Math.hypot(q[0] - p[0], q[2] - p[2]),
      h = o.h ?? Math.min(0.16, 0.035 + 0.1 * d),
      m = (s + e) / 2;
    foot.push([s, p, 0, 0]);
    if (o.up)
      foot.push([
        s + 1,
        [p[0] + (q[0] - p[0]) * 0.03, p[1] + 0.03, p[2] + (q[2] - p[2]) * 0.03, (o.l ?? 14) * 0.7],
      ]);
    if (d > 0.004)
      foot.push([
        m,
        [
          (p[0] + q[0]) / 2 + (o.x ?? 0),
          Math.max(p[1], q[1]) + h,
          (p[2] + q[2]) / 2 + (o.z ?? 0),
          o.l ?? 14,
        ],
      ]);
    foot.push([e, q, 0, 0]);
    ya.push([s, [y], 0, 0], [e, [w], 0, 0]);
    p = q;
    y = w;
  }
  return { ['foot' + S]: foot, ['yaw' + S]: ya };
}

export const yaw = (y, [a, b, c]) => [
  a * Math.cos(y * R) + c * Math.sin(y * R),
  b,
  -a * Math.sin(y * R) + c * Math.cos(y * R),
]; // 몸 방향 y로 돌린 세계 벡터
export const spot = (y, x, z, l = 0, h = 0.05) => {
  const q = yaw(y, [x, 0, z]);
  return [q[0], h, q[2], l];
};
export const face = (c, s, tip, to, y = c[1]) => palm(c, s, yaw(y, tip), yaw(y, to)); // 손끝과 손바닥이 볼 쪽을 몸 방향 기준으로 적는다
// 막대를 쥔 주먹: 엄지 쪽이 d를 향하고 손바닥이 p 쪽을 본다(몸 방향 기준)
export const fist = (c, s, d, p, y = c[1]) => {
  const D = new T.Vector3(...d).normalize(),
    P = new T.Vector3(...p);
  P.addScaledVector(D, -P.dot(D)).normalize();
  const h = s < 0 ? P.clone().cross(D) : D.clone().cross(P);
  return palm(c, s, yaw(y, h.toArray()), yaw(y, P.toArray()));
};
export const arm = (c, s, dir, len, y = c[1]) => free(c, s, yaw(y, dir), len); // 어깨에서 dir 쪽으로 뻗은 손 자리(몸 방향 기준)
export const HEM = {
  openL: [0.6, -0.78, 0.16, -0.75, -0.6, -0.25, 1],
  openR: [0.6, -0.78, 0.16, -0.75, -0.6, -0.25, 1],
  handL: [0.45, -0.37, 0.1],
  handR: [0.45, -0.37, 0.1],
  poleL: [-0.2, -1, -0.5],
  poleR: [-0.2, -1, -0.5],
  curlL: [0.12],
  curlR: [0.12],
  tuckL: [0.16, 0.3, 1],
  tuckR: [0.16, 0.3, 1],
  spread: [1],
}; // 손끝으로 치맛자락을 집은 손(2타 커트시)
export const finish = (t, OFF, more = {}) => {
  const timing = {};
  for (const k in t) timing[k] = t[k].map(([f, ...r]) => [f + OFF, ...r]);
  return {
    reach: 0.9997,
    leg: 0.9997,
    START: 900,
    END: 0,
    home: [0, 0],
    BACK: [0, 1],
    timing,
    shown: () => false,
    shake: () => [0, 0],
    ...more,
  };
};
export const sm = (t) => {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
};
export const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);

// 제자리에 있을 때는 적과의 거리가 보이게 옆에서 넓게 잡고, 적 앞에서는 가까운 시점 c로 들어간다. a: 제자리 z, b: 적 z
export const apart = (
  c,
  k,
  [a, b],
  shift = [0, 0],
  { az = 66, d = 9.5, fov = 25, y = 1.02 } = {}
) => {
  const t = (az * Math.PI) / 180,
    m = (a + b) / 2,
    w = { from: [d * Math.sin(t), y + 0.75, m + d * Math.cos(t)], to: [0, y, m] };
  return {
    abs: 1,
    fov: c.fov + (fov - c.fov) * k,
    from: mix(
      c.from.map((v, i) => v + [shift[0], 0, shift[1]][i]),
      w.from,
      k
    ),
    to: mix(
      c.to.map((v, i) => v + [shift[0], 0, shift[1]][i]),
      w.to,
      k
    ),
  };
};
