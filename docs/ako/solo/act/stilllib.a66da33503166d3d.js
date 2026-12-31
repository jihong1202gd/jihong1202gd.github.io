// 공명해방 컷신 「스페셜 하트 브레이크」 핵심 자세(66차). 단위는 stillr5.js와 같다. 방향 0이 정면 카메라 쪽(+z), 90이 아코 왼쪽
// 촛대 기둥을 검 손잡이 자리(grip)에 두고 hold로 쥔다. blade는 기둥이 서는 방향 [방향, 높이]
import { T } from '/docs/ako/solo/act/model.0ce5ff80e56461fc.js';
import { local, grip } from '/docs/ako/solo/act/pose4.1b9521bdf7718252.js';
import * as A from '/docs/ako/integrated-assets.76636ebc82be3cf4.js';
export const shown = () => false,
  full = 0.9997;
const palm = (c, s, tip, face) => [...local(c, s, tip), ...local(c, s, face), 1],
  face = (c, s, v) => [...local(c, s, v), 1],
  R = Math.PI / 180;
const base = {
  hipW: [1],
  holdL: [0],
  holdR: [0],
  grip: [0, -20, 0.4],
  blade: [0, 89],
  shinL: [1],
  shinR: [1],
  followL: [1],
  followR: [1],
  flare: [3],
  kneeL: [0.6],
  kneeR: [0.6],
};
// 몸 방향 y만큼 통째로 돌린 세계 벡터
const yaw = (y, [a, b, c]) => [
  a * Math.cos(y * R) + c * Math.sin(y * R),
  b,
  -a * Math.sin(y * R) + c * Math.cos(y * R),
];
const fp = (y, x, z, l = 0) => {
  const q = yaw(y, [x, 0, z]);
  return [q[0], 0.05, q[2], l];
};
const C1 = [5, -8, 0, -6],
  C2 = [-2, -16, 0, 10];
const Y1 = -28,
  Y2 = 165,
  Y3 = 338,
  C3a = [12, Y1 - 14, 0, 0],
  C3m = [-12, Y2 + 10, 0, -6],
  C3 = [-4, Y3 - 4, 0, 5];
const C4 = [-8, 20, 0, 3];
const two = (c, d, len) => ({
  holdL: [1],
  holdR: [1],
  slideL: [0.05],
  slideR: [-0.05],
  grip: grip(c, 1, d, len, [0, 0, 0]),
  palmL: face(c, 1, yaw(c[1], [-0.75, 0, -0.6])),
  palmR: face(c, -1, yaw(c[1], [0.75, 0, -0.6])),
  curlL: [1],
  tuckL: [0.35, 0.05, 0.6],
  curlR: [1],
  tuckR: [0.35, 0.05, 0.6],
  poleL: [0.7, -0.7, -0.1],
  poleR: [0.7, -0.7, -0.1],
});
export const names = [
    '가짜 애교',
    '증폭기 탈환',
    '턴 준비',
    '등 뒤로 도는 순간',
    '우아한 턴',
    '본성 발현',
  ],
  when = [18, 60, 75, 87, 99, 138];
export const stills = [
  {
    ...base,
    pelvis: [0.02, 1.075, 0.03],
    hip: [4, 8, 0, 3],
    chest: C1,
    head: [3, 8, 0, 15],
    footL: [0.09, 0.05, 0.02, 0],
    yawL: [6],
    footR: [-0.05, 0.05, -0.04, 22],
    yawR: [4],
    kneeR: [1.1],
    handR: [0.22, -0.42, 0.06],
    openR: palm(C1, -1, [-0.1, -0.98, 0.15], [0.9, 0, -0.3]),
    poleR: [0.7, -0.2, -0.6],
    curlR: [0.25],
    shL: [8, 4],
    shR: [3, 4],
    handL: [0.22, -0.42, 0.06],
    openL: palm(C1, 1, [0.1, -0.98, 0.15], [-0.9, 0, -0.3]),
    poleL: [0.7, -0.2, -0.6],
    curlL: [0.25],
    flare: [6],
  },
  {
    ...base,
    pelvis: [0.07, 1.085, 0.0],
    hip: [0, -10, 0, 5],
    chest: C2,
    head: [6, 2, 0, 15],
    footL: [0.15, 0.05, 0.08, 0],
    yawL: [14],
    footR: [-0.07, 0.05, -0.04, 0],
    yawR: [-14],
    kneeL: [0.8],
    kneeR: [0.5],
    holdL: [1],
    slideL: [0],
    grip: grip(C2, 1, [0.8, -0.34, 0.45], 0.53),
    blade: [0, 89],
    palmL: face(C2, 1, [-0.15, 0, 1]),
    curlL: [1],
    tuckL: [0.35, 0.05, 0.6],
    poleL: [0.3, -0.8, -0.5],
    shL: [4, 4],
    handR: [0.15, -0.23, 0.2],
    openR: palm(C2, -1, [0.8, -0.58, 0.1], [0.1, -0.3, -0.95]),
    poleR: [0.8, -0.7, -0.3],
    curlR: [0.45],
    flare: [5],
  },
  {
    ...base,
    ...two(C3a, yaw(C3a[1], [0.1, -0.62, 1]), 0.4),
    pelvis: [0, 0.99, 0],
    hip: [4, Y1 + 6, 0, 0],
    chest: C3a,
    head: [8, 2, 0, -4],
    footL: [0.11, 0.05, 0.05, 20],
    yawL: [-8],
    footR: [-0.06, 0.05, -0.03, 0],
    yawR: [-22],
    kneeL: [0.9],
    kneeR: [0.7],
    blade: [Y1, 86],
    flare: [6],
  },
  {
    ...base,
    ...two(C3m, yaw(C3m[1], [0.05, -0.22, 1]), 0.46),
    pelvis: [0, 1.12, 0],
    hip: [-4, Y2, 0, -3],
    chest: C3m,
    head: [-4, Y2 + 50, 0, -6],
    footR: [0, 0.05, 0, 30],
    yawR: [Y2],
    freeL: [1],
    legL: [Y2 + 168, -62, 0.74],
    point: [52],
    kneeL: [0.7],
    kneeR: [0.5],
    blade: [Y2, 74],
    flare: [24],
  },
  {
    ...base,
    ...two(C3, yaw(C3[1], [-0.05, -0.32, 1]), 0.5),
    pelvis: [0, 1.115, 0],
    hip: [0, Y3 - 2, 0, -3],
    chest: C3,
    head: [10, Y3 + 18, 0, 8],
    footR: [0, 0.05, 0, 16],
    yawR: [Y3],
    freeL: [1],
    legL: [Y3 + 172, -68, 0.7],
    point: [50],
    kneeL: [0.8],
    kneeR: [0.5],
    blade: [Y3, 87],
    flare: [20],
  },
  {
    ...base,
    ...two(C4, yaw(C4[1], [0.26, -0.2, 1]), 0.45),
    poleL: [0.35, -1, -0.1],
    poleR: [0.5, -0.9, 0],
    pelvis: [0.05, 1.08, 0.02],
    hip: [-4, 6, 0, 4],
    chest: C4,
    head: [4, 93, 0, 7],
    footL: [0.1, 0.05, 0.07, 0],
    yawL: [12],
    footR: [-0.17, 0.05, -0.07, 0],
    yawR: [-14],
    kneeL: [0.6],
    kneeR: [0.6],
    blade: [16, 88],
    flare: [10],
  },
];
// 콘티 화면: 카메라 방향 c, 높이 h, 거리 d, 화각 fov, 보는 점 dx·dy
const near = { c: 0, h: 1.66, d: 2.4, fov: 15.5, dx: 0.0, dy: 1.63 },
  half = { c: 6, h: 1.85, d: 5, fov: 11.2, dx: 0.21, dy: 1.335 },
  turn = { c: 24, h: 0.8, d: 6, fov: 18.5, dx: -0.1, dy: 0.98 },
  back = { c: 154, h: 0.6, d: 6, fov: 18.4, dx: -0.06, dy: 0.96 };
export const cams = [
  { ...near, fov: 9.6, dy: 1.57 },
  half,
  { ...turn, c: 14 },
  { ...turn, c: 20 },
  { ...turn, c: 27 },
  back,
];
export const props = [];
// 촛대: 공개본 모형의 손잡이 소켓을 쥔 자리에 맞춘다
const SIZE = 0.86,
  candle = A.instantiateModel(await A.loadModel('Candelabrum')).container,
  skip = [0],
  TURN = [0, 8, Y1, Y2, Y3, 12];
let isHung = false;
export function paint(i, { group, joints }) {
  if (!isHung) {
    group.add(candle);
    isHung = true;
  }
  candle.visible = !skip.includes(i);
  if (skip.includes(i)) return;
  const g = new T.Vector3(...joints.grip),
    d = new T.Vector3(...joints.tip).sub(g).normalize(),
    x = new T.Vector3(Math.cos(TURN[i] * R), 0, -Math.sin(TURN[i] * R));
  x.addScaledVector(d, -x.dot(d)).normalize();
  candle.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, d, x.clone().cross(d)));
  candle.scale.setScalar(SIZE);
  candle.position
    .copy(g)
    .sub(new T.Vector3(0, 0.198, 0.022).multiplyScalar(SIZE).applyQuaternion(candle.quaternion));
}
