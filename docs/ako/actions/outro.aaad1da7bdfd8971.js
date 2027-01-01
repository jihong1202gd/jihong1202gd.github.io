import { mark } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const outro = {
  id: 'outro',
  sheet: 33,
  traits: ['turnsRound', 'blooms', 'opensFlowers', 'framesAction', 'closeRange', 'usesStudio', 'playsOnce'],
  // metres to the first opponent at the start
  distance: 1.35,
  // body clips, and the source frames they cover
  takes: [{ "label": "반주 · 커트시와 퇴장 인사", "first": 0, "last": 100, "origin": 0, "fps": 60, "clip": 26 }],
  // [strength, x, y] of the kick in the lens on contact
  recoil: (tick, attack) => (tick === attack.ticks.at(-1)
    ? [0.88, 0, 0.73]
    : [0.45, tick === attack.frame ? -0.62 : 0.62, 0.41]),
  // when blood gathers into a weapon and when it scatters
  material: {
    residue: () => [mark('RoseThornSpiral', 'stem', 55, 14, 'stem', 0.74)],
  },
  // the top view
  diagram: {
    captions: [[0, '목인사'], [18, '커트시'], [45, '회전 타격'], [46, '꽃잎 산란'], [51, '회전 타격'], [52, '꽃잎 산란'], [57, '회전 타격'], [58, '꽃잎 산란']],
    origin: 312,
  },
  // frames to draw before the reader can press play
  warm: {
    samples: [18, 45, 54, 75],
    fullPasses: [75],
  },
};
