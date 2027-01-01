import { ease, span } from '/docs/ako/actions/ease.93ac40c9f0595548.js';
import { held, incomingRanged } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const stance = {
  id: 'stance',
  sheet: 20,
  traits: ['shootsBlood', 'framesAction', 'midRange', 'usesStudio', 'switchesStance'],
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
    orbit: (s, id) =>
      incomingRanged(s) ? held(s.f, null, [0, 13], id) : held(s.f, [30, 40], null, id),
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
  // the simple body that stands in for her model
  stand: {
    rest: 'contempt',
    heart: { frames: [0, 34], at: [0, 1.44] },
    chargesFrom: 20,
  },
  // the heart of blood
  heart: {
    place: ({ f }, { grips, ahead, melts }) => ({
      anchor: grips().addScaledVector(ahead, 0.045),
      size: melts ? 0.2 * ease(span(f, 2, 15)) * (1 - ease(span(f, 30, 34))) : 0.2,
      phase: span(f, 10, 30),
    }),
  },
  // the lines it adds to the reach of its attack
  strokes: 'heart',
  // how its blood flows
  flows: 'heart',
  // what it does in the live fight
  moves: {
    heavy: {
      name: '강공격',
      does: ['commanded', 'steers', 'regular'],
      command: 'heavy',
      walksOut: () => true,
      take: ({ initialStance }) => (initialStance === 'ranged' ? 'heavy.near' : 'heavy.far'),
      primedStance: 'ranged',
    },
  },
};
