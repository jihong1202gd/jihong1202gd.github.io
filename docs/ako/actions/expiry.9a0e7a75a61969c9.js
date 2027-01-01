import { ease, mix } from '/docs/ako/actions/ease.93ac40c9f0595548.js';
import { held, mark, swordId } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const expiry = {
  id: 'expiry',
  sheet: 16,
  traits: ['blink', 'branchesOnWait', 'hidesProcess', 'hasNoNext', 'hidesAim', 'lapses'],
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
  // the simple body that stands in for her model
  stand: {
    pose: ({ p, f, mode }, pose, { poses, blend }) => {
      if (mode.branch === undefined) return pose;
      const base = poses[p.poses[mode.branch]];
      return f < 35 ? blend(poses.charge, base, 0) : blend(base, poses.idle, ease((f - 70) / 20));
    },
    // the blade gathers out of mist
    sword: {
      shown: ({ f }) => f >= 15 && f < 90,
      growth: (f) => mix(0.14, 1, ease((f - 15) / 20)),
      opacity: (f) => ease((f - 15) / 20),
    },
  },
  // [length, width] of the sword before the model holds it
  plainSword: [1.66, 0.33],
  // blood streaming into the sword hand
  gathers: { from: 15, until: 30, flow: [15, 30], size: 1.12 },
  // which of the clips plays
  chooseTake: ({ mode }) => mode.branch ?? 0,
  // the frame of the clip to show
  clipAt: ({ f }, take) => f + take.first,
  // words on its sheet
  copy: {
    start: '0f = 15쪽 대기 만료 72f',
  },
  // what it does in the live fight
  moves: {
    'blink.expiry': {
      name: '회피 종료',
      does: ['lapses', 'ownsLens'],
      soloName: '블링크 종료',
      walksOut: ({ phase }) => phase === 'performance',
    },
  },
};
