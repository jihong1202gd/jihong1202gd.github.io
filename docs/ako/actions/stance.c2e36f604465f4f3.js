import { held, incomingRanged } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const stance = {
  id: 'stance',
  sheet: 20,
  traits: ['shootsBlood', 'framesAction', 'midRange', 'usesStudio'],
  // metres to the first opponent at the start
  distance: 2.15,
  // frame at which the hand lets go of the sword
  swordHeldUntil: 49,
  // how the action camera places the pair
  camera: { nearScale: 1.35, anchorX: 0.324, anchorY: 0.55 },
  // body clips, and the source frames they cover
  takes: [{ "label": "강공격 · 태세 전환", "first": 0, "last": 48, "origin": 0, "fps": 60, "clip": 8 }],
  // [strength, x, y] of the kick in the lens on contact
  recoil: () => [0.73, 0, -1],
  // when blood gathers into a weapon and when it scatters
  material: {
    blade: (s) => (incomingRanged(s) ? held(s.f, [30, 40]) : held(s.f, null, [0, 13])),
    heart: (s) => held(s.f, [2, 16], [30, 34]),
  },
  // the top view
  diagram: {
    captions: [[0, '손하트'], [20, '태세 전환 · 혈액 연성'], [30, '원형 타격'], [38, '복귀']],
    scale: 30,
    origin: 340,
  },
  // frames to draw before the reader can press play
  warm: {
    samples: [10, 19, 30],
  },
};
