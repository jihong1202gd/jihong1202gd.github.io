import { plus, base } from '/docs/ako/solo/act/sk-kit.4457f9346348f075.js';
import { sway } from '/docs/ako/solo/act/idle-pose.9d3f92c847c3a308.js';
// 근거리 기본 대기(idle-pose.js): 뒷짐을 지고 오른손이 왼손목을 잡는다. 숨을 쉬다가 치미는 것을 한 번 꾹 누른다(60프레임 주기)
export const NEAR = {
  ...base,
  pelvis: [0, 1.087, -0.185],
  hip: [12, -3, 0, -3.5],
  chest: [12, -4, -4, 3],
  head: [14, -10, 0, -6],
  footL: [0.03, 0.05, -0.09, 5],
  yawL: [6],
  footR: [-0.03, 0.05, 0.08, 0],
  yawR: [-10],
  kneeL: [1.0],
  kneeR: [0.1],
  flare: [0],
  handL: [0.019, -0.448, -0.27],
  handR: [0.05, -0.459, -0.238],
  openL: [-0.29, -0.885, -0.36, 0.037, 0.365, -0.93, 1],
  openR: [-0.972, -0.2, -0.12, 0.011, 0.476, -0.88, 1],
  shL: [-7, -8.2],
  shR: [-11, -14.8],
  poleL: [0.3, -0.1, -0.95],
  poleR: [0.3, -0.1, -0.95],
  curlL: [0.95],
  curlR: [0.9],
};
export const near = (f) => {
  const d = sway(f % 60);
  return plus(NEAR, {
    pelvis: d.pelvis,
    hip: d.hip,
    chest: d.chest,
    head: d.head,
    handL: d.handL,
    handR: d.handR,
    shL: d.shrugL,
    shR: d.shrugR,
  });
};
