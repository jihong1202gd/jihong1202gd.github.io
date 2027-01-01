import { ease, mix } from '/docs/ako/actions/ease.93ac40c9f0595548.js';
import { held } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const meleeHit3 = {
  id: 'melee.3',
  sheet: 23,
  traits: ['melee', 'swingsSword', 'leavesBlade', 'trailsSword', 'takesSwordOver', 'shattersFloor', 'inheritsTrail', 'glintsAlongCut', 'framesAction', 'closeRange', 'sideLens', 'rigDrawsBlade', 'warmsThirdCut', 'warmsAfterCancel', 'usesStrikeForms', 'lifts'],
  firstHit: 3,
  // metres to the first opponent at the start
  distance: 1.2,
  // frame at which the hand lets go of the sword
  swordHeldUntil: 42,
  // how the action camera places the pair
  camera: { nearScale: 1.44, anchorX: 0.287, anchorY: 0.59 },
  // body clips, and the source frames they cover
  takes: [{ "label": "근거리 3타 · 궤적 끌어올리기", "first": 0, "last": 132, "origin": 0, "fps": 60, "clip": 12 }],
  // [from, to, fade, memory, hold] of each cutting trail
  strikeWindows: (attack) => [[attack.frame - 10, attack.frame, 4.5, 0.64, 9]],
  // [strength, x, y] of the kick in the lens on contact
  recoil: () => [0.65, 0.61, 0.86],
  // when blood gathers into a weapon and when it scatters
  material: {
    blade: (s) =>
      s.meleeTake ? held(s.f, null, [43, 52]) : held(s.f, null, s.motionEnd === 36 ? null : [36, 42]),
  },
  // the top view
  diagram: {
    crystalReach: 0.94,
    sword: [1.7, 0.43],
    captions: [[0, '칼 끌기'], [19, '올려 베기'], [30, '얼음 결정'], [42, '어깨 풀기'], [87, '복귀']],
    scale: 32,
  },
  // frames to draw before the reader can press play
  warm: {
    samples: [15, 16, 17, 26, 27, 28],
  },
  // marks it leaves, on the frame they appear
  impacts: ({ p, f, actor }, { emit, at }) => {
    if (f === p.cuts[2]) emit('shards', at(actor, -0.4, 0.13, 1.45), 1.25);
  },
  // the simple body that stands in for her model
  stand: {
    pose: ({ f }, pose, { poses, blend }) =>
      f < 42 ? blend(poses.dragSword, poses.risingBlade, ease((f - 19) / 8)) : pose,
    sword: {
      shown: ({ f }) => f < 42,
      length: 1.2,
      // [aside, up] of the blade from the hand
      aim: (f) => [-mix(-0.48, 0.53, ease((f - 19) / 8)), mix(-0.85, 0.72, ease((f - 19) / 8))],
    },
  },
  // ground debris: the frames the blade touches the floor, the size there, and whether it waits for the third cut
  debris: { frames: () => [17], sizes: [0.72], waits: true },
  // the crest along the cut: the stretch it covers, how clear, how high, how deep. A long cut has both
  crest: { rails: [[0.22, 0.41], [0.55, 0.87]], alpha: 0.78, rise: 0.79, depth: 0.51 },
  // what it does in the live fight
  moves: {
    'melee.3': {
      name: '일반 공격 3타',
      does: ['commanded', 'chains', 'steers', 'melee'],
      pull: 0.115,
    },
  },
};
