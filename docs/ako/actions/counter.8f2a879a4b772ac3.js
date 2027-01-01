import { held } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const counter = {
  id: 'counter',
  sheet: 15,
  traits: ['blink', 'leavesBlade', 'usesStudio', 'mergesEvents', 'cutsFollowMode', 'hasNoNext'],
  // body clips, and the source frames they cover
  takes: [{ "label": "성공 타격", "first": 0, "last": 39, "origin": 0, "fps": 60, "clip": 4 }, { "label": "미입력 복귀", "first": 39, "last": 107, "origin": 0, "fps": 60, "clip": 4 }],
  // [strength, x, y] of the kick in the lens on contact
  recoil: (tick, attack, counter) => (counter.part === 'rupture'
    ? [0.79, 0, 0.6]
    : counter.part === 'melee'
      ? [0.63, 0.54, 0.92]
      : [0.45, 0.84, 0.26]),
  // when blood gathers into a weapon and when it scatters
  material: {
    blade: (s) => held(s.f, [24, 30], [59, 66]),
  },
  // the top view
  diagram: {
    sword: [1.6, 0.37],
    scale: 30,
  },
  // frames to draw before the reader can press play
  warm: {
    samples: [0, 13, 18, 30, 52, 54, 65],
  },
};
