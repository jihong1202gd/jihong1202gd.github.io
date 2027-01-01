import { held, mark, swordId } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const expiry = {
  id: 'expiry',
  sheet: 16,
  traits: ['blink', 'branchesOnWait', 'hidesProcess', 'hasNoNext'],
  // metres to the first opponent at the start
  distance: 4.2,
  // frame at which the hand lets go of the sword
  swordHeldUntil: 90,
  // body clips, and the source frames they cover
  takes: [{ "label": "A · 짜증", "first": 1, "last": 90, "origin": 1, "fps": 60, "clip": 5 }, { "label": "B · 안도", "first": 91, "last": 180, "origin": 1, "fps": 60, "clip": 5 }],
  // when blood gathers into a weapon and when it scatters
  material: {
    blade: (s) => held(s.f, [15, 32], [78, 90]),
    residue: () => [mark('BloodSword', swordId, 83, 7, 'right', 0.51)],
  },
  // the top view
  diagram: {
    caption: ({ f }, { section }) =>
      f < 15 ? section : f < 35 ? '무기 재결합' : f < 70 ? section : '전투 대기 복귀',
    sword: [1.66, 0.33],
    scale: 30,
  },
  // frames to draw before the reader can press play
  warm: {
    samples: [12, 16, 40],
  },
};
