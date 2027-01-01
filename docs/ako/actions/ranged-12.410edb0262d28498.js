import { held } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const rangedHit12 = {
  id: 'ranged.12',
  sheet: 26,
  traits: ['ranged', 'throwsPair', 'endsWithWink', 'shootsBlood', 'followsJet', 'flashesMuzzle', 'strongFlow', 'framesAction', 'midRange', 'sideLens', 'usesStudio'],
  firstHit: 1,
  // metres to the first opponent at the start
  distance: 5.45,
  // how the action camera places the pair
  camera: { nearScale: 1.54, anchorX: 0.324, anchorY: 0.624 },
  // body clips, and the source frames they cover
  takes: [{ "label": "원거리 1타 · 미입력", "first": 0, "last": 115, "origin": 0, "fps": 60, "clip": 15 }, { "label": "원거리 1→2타 연계", "first": 0, "last": 145, "origin": 0, "fps": 60, "clip": 16 }],
  // [strength, x, y] of the kick in the lens on contact
  recoil: (tick, attack) => ([0.28, attack.frame === 20 ? 0.86 : -0.86, 0.12]),
  // when blood gathers into a weapon and when it scatters
  material: {
    heart: (s) => held(s.phaseFrame ?? s.f, [104, 111], [138, 145], 'gesture'),
  },
  // the top view
  diagram: {
    launchWords: [' 발사 준비', ' 발사'],
    scale: 30,
  },
  // frames to draw before the reader can press play
  warm: {
    samples: [0, 6, 20, 28, 30, 38],
  },
  // [side, height, ahead] of the firing hand
  wrist: [0.2, 1.46, 0.76],
};
