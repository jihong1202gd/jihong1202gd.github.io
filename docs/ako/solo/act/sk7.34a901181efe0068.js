// 근거리 특수 대기(69차, 제안서 11쪽): 기본 대기 60 → 색적 120 → 안도 120 → 기본 대기로. 300프레임이 끊김 없이 이어진다
// 감정: 뒷짐으로 눌러 두었던 것이 인기척에 치민다. 튀어 나가려는 손을 다른 손이 가슴 앞에서 붙잡고, 고개가 먼저 홱 돌아가 노려본다.
//       아무도 없다. 숨을 내쉬자 붙잡았던 손이 풀려 하나는 목깃으로, 하나는 허리로 떨어지고, 다시 뒷짐을 지어 누른다
import { build, walk, plus, base, finish } from '/docs/ako/solo/act/sk-kit.6f092bb5bea4c0d3.js';
import { NEAR, near } from '/docs/ako/solo/act/sk-near.29a101bb0820bb05.js';
export const NAME = '근거리 특수 대기',
  S = 60,
  U = 180,
  END = 300,
  WAIT = 0,
  HOLD = 0,
  TAIL = 0,
  OFF = 70,
  LOOP = true,
  foe = [0, 5],
  FOE_ON = false;
const only = { only: true },
  at = (o, l) => l.map(([f, ...q]) => [f + o, ...q]);
const both = (h, open, pole, curl) => ({
  handL: h,
  handR: h,
  openL: open,
  openR: open,
  poleL: pole,
  poleR: pole,
  curlL: [curl],
  curlR: [curl],
});
const hipside = both(
    [0.335, -0.345, -0.05],
    [0.02, -0.9, 0.42, -0.96, -0.05, -0.28, 1],
    [0.45, -0.25, -0.85],
    0.4
  ),
  clasp = {
    ...both(
      [0.17, -0.405, -0.225],
      [-0.1, -0.95, -0.2, -0.5, 0.1, -0.85, 1],
      [0.3, -0.1, -0.95],
      0.7
    ),
    openR: [-0.62, -0.74, -0.18, -0.2, 0.36, -0.9, 1],
  };
const front = both(
  [0.25, -0.27, 0.16],
  [-0.25, 0.1, 0.95, -0.92, 0.05, -0.3, 1],
  [0.55, -0.75, -0.45],
  0.4
);
// 색적 콘티: 두 손을 가슴 오른쪽에서 움켜쥐고, 몸은 오른쪽으로 살짝 닫은 채 고개만 왼쪽으로 돌려 노려본다
export const G1 = {
  ...base,
  pelvis: [-0.02, 1.078, -0.09],
  hip: [5, -12, 0, -3],
  chest: [7, -20, 0, 3],
  head: [7, 34, 0, -3],
  flare: [1],
  kneeL: [1],
  kneeR: [0.3],
  handL: [-0.03, -0.12, 0.235],
  handR: [0.118, -0.158, 0.228],
  openL: [-0.55, 0.76, 0.34, -0.7, -0.62, -0.05, 1],
  openR: [-0.66, 0.72, 0.2, -0.7, -0.55, 0.4, 1],
  curlL: [0.66],
  curlR: [0.7],
  tuckL: [0, 0.05, 0.1],
  tuckR: [0, 0.05, 0.1],
  poleL: [0.62, -0.8, -0.1],
  poleR: [0.7, -0.75, -0.15],
  shL: [5, 8],
  shR: [5, 8],
};
// 반대쪽: 어깨 너머로 홱
const G2 = plus(G1, {
  pelvis: [0.045, -0.012, 0.01],
  hip: [1, -8, 0, 5],
  chest: [3, -12, 0, -5],
  head: [2, -86, 0, 7],
  handL: [-0.012, -0.01, 0.01],
  handR: [-0.012, -0.01, 0.01],
});
// 정면을 치뜨고 노려봄: 턱을 당기고 몸이 앞으로 기운다
const G3 = plus(G1, {
  pelvis: [0.02, -0.018, 0.035],
  hip: [3, 8, 0, 2],
  chest: [9, 14, 0, -2],
  head: [14, -30, 0, -3],
  handL: [0.012, -0.012, -0.02],
  handR: [-0.012, -0.012, -0.02],
  shL: [4, 4],
  shR: [4, 4],
});
// 안도 콘티: 오른손은 목깃에, 왼손은 허리 옆 치마에. 고개를 떨구고 눈을 내리깐다
export const Q = {
  ...base,
  pelvis: [0.03, 1.082, -0.05],
  hip: [3, -4, 0, 4],
  chest: [6, -6, 0, -2],
  head: [21, -8, 0, -5],
  flare: [1],
  kneeL: [0.9],
  kneeR: [0.7],
  handR: [0.15, -0.112, 0.232],
  openR: [-0.62, 0.76, -0.02, -0.45, -0.2, -0.86, 1],
  curlR: [0.42],
  tuckR: [0, 0.06, 0.14],
  poleR: [0.42, -0.9, -0.1],
  shR: [2, 5],
  handL: [0.262, -0.395, 0.135],
  openL: [-0.04, -0.92, 0.38, -0.88, -0.06, -0.44, 1],
  curlL: [0.24],
  tuckL: [0, 0.1, 0.2],
  poleL: [0.9, -0.05, -0.55],
  shL: [-2, 1],
};
const hold = (a, b) => {
  const o = [];
  for (let f = a; f <= b + 1e-6; f += 4) o.push([f, near(f + 240)]);
  return o;
};
const list = [
  ...hold(-8, S),
  ...at(S, [
    // 인기척: 숨이 멎고 어깨가 곤두선다. 고개가 먼저 돌아간다
    [
      5,
      plus(NEAR, {
        pelvis: [0.004, 0.012, 0.035],
        hip: [-2, 0, 0, 1],
        chest: [-8, 1, 2, -1],
        head: [-9, 8, 0, 2],
        handL: [0, 0.022, 0.006],
        handR: [0, 0.022, 0.006],
        shL: [10, 6],
        shR: [12, 6],
      }),
      { lag: { head: -0.6 } },
    ],
    [8.5, clasp, only],
    [11.5, { head: [4, 33, 0, -5] }, only],
    [12, hipside, only],
    [15.6, front, only],
    [13, { pelvis: [-0.012, 1.066, -0.12], hip: [7, -7, 0, -1], chest: [12, -10, 0, 2] }, only],
    [21, G1, { lag: { hip: -1.5, chest: -0.8, head: -3 } }],
    // 왼쪽을 천천히 훑는다. 손에 힘이 들어간다
    [
      34,
      plus(G1, {
        pelvis: [-0.006, -0.006, 0.012],
        chest: [2, 1, 0, 1],
        head: [1, 9, 0, -1],
        handL: [0.008, -0.004, -0.008],
        handR: [-0.008, -0.004, -0.008],
        shL: [2, 2],
        shR: [2, 2],
      }),
    ],
    [47, plus(G1, { pelvis: [-0.01, -0.004, 0.014], chest: [2, 3, 0, 1], head: [0, 16, 0, -2] })],
    // 오른쪽으로 홱: 턱이 아래로 지나간다
    [52.4, { head: [15, 14, 0, 0] }, only],
    [53.5, { chest: [13, -24, 0, 0], pelvis: [0.004, 1.052, -0.082] }, only],
    [58.5, G2, { lag: { hip: -1, head: -1.5, armL: 0.8, armR: 0.8 } }],
    [70, plus(G2, { pelvis: [0.006, 0.002, -0.004], chest: [0, -3, 0, -1], head: [-1, -8, 0, 1] })],
    [77, plus(G2, { pelvis: [0.004, 0.002, 0], chest: [0, -2, 0, 0], head: [0, -6, 0, 1] })],
    // 정면: 고개를 숙인 채 천천히 돌아와 치뜨고 노려본다
    [91, G3, { lag: { hip: -2, chest: -1, head: 1.5 } }],
    [
      104,
      plus(G3, {
        pelvis: [0, -0.004, 0.012],
        chest: [2, 0, 0, 0],
        head: [2, 2, 0, -1],
        handL: [0.006, 0.002, -0.008],
        handR: [-0.006, 0.002, -0.008],
      }),
    ],
    // 아무도 없다: 멈춘 숨이 턱까지 찬다
    [
      116,
      plus(G3, {
        pelvis: [0, 0.012, -0.004],
        hip: [-1, 0, 0, 0],
        chest: [-5, 0, 0, 0],
        head: [-5, 1, 0, 0],
        handL: [0, 0.008, 0],
        handR: [0, 0.008, 0],
        shL: [7, 2],
        shR: [7, 2],
      }),
    ],
  ]),
  ...at(U, [
    // 내쉼: 어깨 → 가슴 → 고개 차례로 풀린다
    [
      8,
      plus(G3, {
        pelvis: [0.004, -0.022, -0.02],
        hip: [1, -2, 0, 1],
        chest: [8, -4, 0, 0],
        head: [8, -3, 0, -1],
        handL: [0.02, -0.045, -0.01],
        handR: [-0.01, -0.03, -0.01],
        curlL: [-0.2],
        curlR: [-0.2],
        shL: [-12, -6],
        shR: [-12, -6],
      }),
      { lag: { chest: 0.5, head: 2.5 } },
    ],
    [
      17,
      {
        handL: [0.16, -0.315, 0.225],
        openL: [-0.2, -0.7, 0.68, -0.9, 0.1, -0.3, 1],
        poleL: [0.85, -0.45, -0.3],
        curlL: [0.28],
        handR: [0.1, -0.2, 0.225],
        openR: [-0.48, 0.84, 0.18, -0.72, -0.25, -0.55, 1],
        poleR: [0.55, -0.82, -0.12],
        curlR: [0.45],
      },
      only,
    ],
    [30, Q, { lag: { hip: -3, chest: -1, head: 2, armR: -2 } }],
    // 목깃을 쓸어내리며 길게 한 번 숨을 고른다
    [
      46,
      plus(Q, {
        pelvis: [0.004, 0.006, 0],
        chest: [-4, 0, 0, 0],
        head: [-3, 1, 0, -1],
        handR: [0, 0.006, 0],
        shL: [4, 0],
        shR: [4, 0],
      }),
    ],
    [
      62,
      plus(Q, {
        pelvis: [0.006, -0.01, -0.006],
        chest: [3, 0, 0, -1],
        head: [4, -1, 0, -2],
        handR: [-0.004, -0.04, 0.006],
        shL: [-3, 0],
        shR: [-3, 0],
      }),
    ],
    // 다시 뒷짐: 왼손이 먼저, 오른손이 따라가 손목을 잡는다
    [
      71,
      plus(Q, {
        pelvis: [-0.004, -0.004, -0.05],
        hip: [3, 1, 0, -3],
        chest: [4, 1, 0, 2],
        head: [1, 0, 0, 0],
      }).pelvis
        ? {
            pelvis: [0.014, 1.074, -0.1],
            hip: [7, -3, 0, 0],
            chest: [10, -4, -1, 1],
            head: [20, -9, 0, -5],
          }
        : {},
      only,
    ],
    [72, { handL: hipside.handL, openL: hipside.openL, poleL: hipside.poleL, curlL: [0.4] }, only],
    [77, { handL: clasp.handL, openL: clasp.openL, poleL: clasp.poleL, curlL: [0.7] }, only],
    [
      71,
      {
        handR: [0.23, -0.25, 0.17],
        openR: [-0.2, -0.1, 0.97, -0.95, 0.05, -0.2, 1],
        poleR: [0.6, -0.65, -0.45],
        curlR: [0.4],
      },
      only,
    ],
    [
      76.5,
      { handR: hipside.handR, openR: hipside.openR, poleR: hipside.poleR, curlR: [0.4] },
      only,
    ],
    [82, { handR: clasp.handR, openR: clasp.openR, poleR: clasp.poleR, curlR: [0.7] }, only],
    // 손목을 잡는 순간 한 번 더 꾹 누른다
    [
      90,
      plus(NEAR, {
        pelvis: [0, -0.01, -0.006],
        chest: [3, 0, 0, 0],
        head: [4, 0, 0, 0],
        shL: [4, -3],
        shR: [4, -3],
      }),
      { lag: { hip: -1 } },
    ],
  ]),
  ...hold(U + 100, END + 8),
];
const t = build(list, {
  ...walk('L', NEAR.footL, 6, [
    [S + 52, S + 58.5, [0.085, 0.05, -0.055, 14], -8, { h: 0.03, l: 18 }],
    [U + 16, U + 24, [0.052, 0.05, 0.015, 0], 10, { h: 0.03, l: 16 }],
    [U + 68, U + 76, NEAR.footL, 6, { h: 0.03, l: 16 }],
  ]),
  ...walk('R', NEAR.footR, -10, [
    [S + 14, S + 21, [-0.035, 0.05, 0.095, 0], -22, { h: 0.025, l: 12 }],
    [S + 85, S + 92, [-0.035, 0.05, 0.095, 0], -8, { h: 0.008, l: 8 }],
    [U + 76, U + 83, NEAR.footR, -10, { h: 0.02, l: 12 }],
  ]),
});
export const plan = finish(t, OFF, {});
const full = { c: 4, h: 1.45, d: 7, fov: 17.4, dx: 0, dy: 0.9 };
export const conti = [
  [30, full],
  [S + 30, full],
  [S + 66, full],
  [S + 104, full],
  [U + 36, full],
  [U + 90, full],
];
const R = Math.PI / 180,
  cam = (az, d, fov, h, y) => () => ({
    abs: 1,
    fov,
    from: [d * Math.sin(az * R), h, d * Math.cos(az * R)],
    to: [0, y, 0],
  });
export const cams = {
  front: cam(6, 7, 17, 1.4, 0.9),
  near: cam(-14, 5, 12.5, 1.45, 1.3),
  side: cam(78, 7, 17, 1.4, 0.9),
  back: cam(150, 7, 17, 1.6, 0.92),
  game: () => ({ abs: 1, fov: 46, from: [-0.95, 2.0, -3.2], to: [0.1, 1.05, 1.6] }),
};
export const views = [
  ['front', '앞'],
  ['near', '가까이'],
  ['side', '옆'],
  ['back', '뒤'],
  ['game', '게임 시점'],
];
