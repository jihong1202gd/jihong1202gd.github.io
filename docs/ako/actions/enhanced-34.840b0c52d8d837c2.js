import { mark } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const enhancedHit34 = {
  id: 'enhanced.34',
  sheet: 31,
  traits: ['enhanced', 'heavyForms', 'strongFlow', 'framesAction', 'midRange', 'sideLens', 'drawsOwnVolume', 'usesStudio'],
  firstHit: 3,
  // metres to the first opponent at the start
  distance: 1.75,
  // how the action camera places the pair
  camera: { nearScale: 1.42, anchorX: 0.324, anchorY: 0.55 },
  // body clips, and the source frames they cover
  takes: [{ "label": "강화 3→4타 연계", "first": 0, "last": 103, "origin": 0, "fps": 60, "clip": 23 }, { "label": "강화 3타 단독", "first": 0, "last": 51, "origin": 0, "fps": 60, "clip": 24 }],
  // [strength, x, y] of the kick in the lens on contact
  recoil: (tick, attack) => (attack.type === 'drill'
    ? [0.32, 0.9, -0.1]
    : tick === attack.frame
      ? [0.65, -0.72, 0.65]
      : [0.81, 0.87, -0.74]),
  // when blood gathers into a weapon and when it scatters
  material: {
    residue: () => [mark('BloodDrill', 'drill', 45, 11, 'drill', 0.84)],
  },
  // the top view
  diagram: {
    captions: [[0, '드릴 응축'], [30, '드릴 관통'], [40, '전방에 혈액 확산'], [73, '첫 X자 타격'], [83, '두 번째 X자 타격'], [94, '복귀']],
    scale: 29,
  },
  // frames to draw before the reader can press play
  warm: {
    samples: [8, 15, 24, 30, 72],
  },
};
