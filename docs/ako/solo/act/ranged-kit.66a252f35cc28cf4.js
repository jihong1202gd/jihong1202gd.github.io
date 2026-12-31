// 원거리 멈춘 자세가 함께 쓰는 도구(65차)
import { local, free } from '/docs/ako/solo/act/pose4.1b9521bdf7718252.js';
export { local, free };
export const palm = (chest, side, tip, face) => [
  ...local(chest, side, tip),
  ...local(chest, side, face),
  1,
];
export const pole = (chest, side, v) => local(chest, side, v);
export const base = {
  hipW: [1],
  holdR: [0],
  grip: [270, -60, 0.7],
  blade: [270, -60],
  shinL: [1],
  shinR: [1],
  followL: [1],
  followR: [1],
  flare: [3],
  gunL: [0],
  gunR: [0],
};
// 좌우를 뒤집은 자세. 손 자리는 [바깥, 위, 앞]이라 이름만 바꾼다
export const mirror = (p) => {
  const o = {};
  for (const k in p) {
    const v = p[k],
      n = /[LR]$/.test(k) ? k.slice(0, -1) + (k.endsWith('L') ? 'R' : 'L') : k;
    o[n] =
      k === 'pelvis' || /^foot/.test(k)
        ? [-v[0], ...v.slice(1)]
        : /^(hip|chest|head)$/.test(k)
          ? [v[0], -v[1], -v[2], -v[3]]
          : /^(yaw|leg)/.test(k)
            ? [-v[0], ...v.slice(1)]
            : k === 'tilt'
              ? [v[0], -v[1], -v[2]]
              : v;
  }
  return { ...o, holdR: [0], grip: base.grip, blade: base.blade };
};
