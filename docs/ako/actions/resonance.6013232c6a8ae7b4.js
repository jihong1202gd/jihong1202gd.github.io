import { held, mark, swordId } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const resonance = {
  id: 'resonance',
  sheet: 19,
  traits: ['shootsBlood', 'flashesMuzzle', 'strongFlow', 'framesAction', 'midRange', 'warmsThirdCut', 'usesStudio'],
  // metres to the first opponent at the start
  distance: 4,
  // how the action camera places the pair
  camera: { nearScale: 1.35, anchorX: 0.274, anchorY: 0.55 },
  // body clips, and the source frames they cover
  takes: [{ "label": "공명 스킬", "first": 0, "last": 48, "origin": 0, "fps": 60, "clip": 7 }],
  // [strength, x, y] of the kick in the lens on contact
  recoil: () => [0.38, 0.52, 0.13],
  // when blood gathers into a weapon and when it scatters
  material: {
    heart: (s) => held(s.f, [0, 8], [20, 26]),
    residue: () => [mark('BloodHeart', swordId, 23, 9, 'palms', 0.25)],
  },
  // the top view
  diagram: {
    captions: [[0, '하트 형성'], [18, '응축·조준 고정'], [41, '후반 연출']],
    scale: 38,
    origin: 141,
  },
  // frames to draw before the reader can press play
  warm: {
    samples: [0, 3, 25, 26, 27, 30, 42],
    fullPasses: [3],
  },
};
