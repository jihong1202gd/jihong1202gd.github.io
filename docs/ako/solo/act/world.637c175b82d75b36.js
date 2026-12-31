// 콘티 자세를 적 앞의 자리로 옮기는 층. 키 하나하나를 그때의 자리로 옮기므로, 디딘 발은 바닥에 그대로 있고 몸이 그 발을 축으로 돈다.
// 자리는 place.py가 정한 place-data.js. 상태 S = [도는 각도, 중심이 서는 x, z]
import { place } from '/docs/ako/solo/act/place-data.bbae2be3463b313e.js';
import { track } from '/docs/ako/skilltakes/motion-curve.c456ff1eeb495ce1.js';
const R = Math.PI / 180;
export const foe = place.foe;
// 56차: 적을 처음부터 멀리 둔다. 화면의 원점과 적은 그대로 두고 아코가 처음 서는 곳(HOME)을 FAR만큼 뒤로 물렸다
export const FAR = 2.457,
  HOME = [-0.163, -0.188 - FAR];
// 사라졌다가 HOME에 나타나 정면으로 달려들므로, 옆에서 달려들던 3·4타의 자리를 적을 중심으로 SWING도 돌린다. NEAR: 맞는 순간 더 파고드는 거리
const to = (x, z) => Math.atan2(foe[0] - x, foe[1] - z),
  turn0 = to(HOME[0], HOME[1]);
export const SWING = (turn0 - to(-2.12, 0.27)) / R,
  NEAR = 0.28,
  DIR = [Math.sin(turn0), Math.cos(turn0)],
  BEHIND =
    Math.hypot(foe[0] - HOME[0], foe[1] - HOME[1]) - Math.hypot(foe[0] + 2.12, foe[1] - 0.27);
export const swung = ([x, z], g = 0) => {
  const c = Math.cos(SWING * R),
    s = Math.sin(SWING * R),
    u = x - foe[0],
    w = z - foe[1];
  return [u * c + w * s + foe[0] + DIR[0] * g, -u * s + w * c + foe[1] + DIR[1] * g];
};
const spots = Object.fromEntries(
  Object.entries(place.at).map(([k, [a, x, z]]) => [
    k,
    +k < 3000
      ? [a, x, z]
      : [
          a + SWING,
          ...swung([x, z], k === '3027' || k === '3036' ? NEAR : +k < 3027 ? -BEHIND : 0),
        ],
  ])
);
const tf = ([a, x, z], [u, w]) => {
  const c = Math.cos(a * R),
    s = Math.sin(a * R);
  return [u * c + w * s + x, -u * s + w * c + z];
};
// c: 도는 중심(자세 안의 자리), list: [프레임, 장면 번호 또는 상태, 닿는 빠르기, 떠나는 빠르기]
export function mover(c, list) {
  const state = (v) => (Array.isArray(v) ? v : [spots[v][0], ...tf(spots[v], c)]),
    t = track(list.map(([f, v, i, o]) => [f, state(v), i, o]));
  const on = (S, p) => {
    const [x, z] = tf([S[0], 0, 0], [p[0] - c[0], p[2] - c[1]]);
    return [x + S[1], p[1], z + S[2], ...p.slice(3)];
  };
  return {
    state,
    at: t,
    angle: (f) => t(f)[0],
    put: (f, p) => on(t(f), p),
    puts: (v, p) => on(state(v), p),
    home: (f, h) => {
      const s = t(f);
      return [h[0] + s[1] - c[0], h[1] + s[2] - c[1]];
    },
  };
}
// 골반은 자세 안의 흐름과 자리의 흐름을 반 프레임마다 합쳐, 뛰고 내려앉는 빠르기가 끊기지 않게 한다
export const dense = (keys, m, to) => {
  const t = track(keys),
    a = keys[0][0],
    b = Math.min(to, keys.at(-1)[0]),
    o = [];
  for (let f = a; f < b; f += 0.5) o.push([f, m.put(f, t(f))]);
  return [...o, ...keys.filter(([f]) => f >= b).map(([f, v, ...q]) => [f, m.put(f, v), ...q])];
};
const YAW = { hip: 1, chest: 1, head: 1, grip: 0, blade: 0, legL: 0, legR: 0, yawL: 0, yawR: 0 };
// 발이 아닌 키는 그 프레임의 자리로, 발은 디딘 자리마다 처음 닿은 때의 자리로 옮긴다
export function carry(keys, m) {
  const o = {};
  for (const k in keys) {
    if (k === 'pelvis') o[k] = keys[k].map(([f, v, ...q]) => [f, m.put(f, v), ...q]);
    else if (k === 'footL' || k === 'footR') {
      let from = null,
        last = null;
      o[k] = keys[k].map(([f, v, ...q]) => {
        if (!last || Math.hypot(v[0] - last[0], v[2] - last[2]) > 0.005) from = f;
        last = v;
        return [f, m.put(from, v), ...q];
      });
    } else if (k in YAW)
      o[k] = keys[k].map(([f, v, ...q]) => [
        f,
        [].concat(v).map((x, i) => (i === YAW[k] ? x + m.angle(f) : x)),
        ...q,
      ]);
    else o[k] = keys[k];
  }
  return o;
}
