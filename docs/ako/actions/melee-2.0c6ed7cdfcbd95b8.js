import { held } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const meleeHit2 = {
  id: 'melee.2',
  sheet: 22,
  traits: ['melee', 'swingsSword', 'leavesBlade', 'trailsSword', 'takesSwordOver', 'turnsRound', 'glintsAlongCut', 'framesAction', 'closeRange', 'sideLens', 'marksTip', 'drawsOwnVolume', 'rigDrawsBlade', 'warmsAfterCancel', 'hidesAim', 'usesStrikeForms', 'spins'],
  firstHit: 2,
  // metres to the first opponent at the start
  distance: 1.75,
  // frame at which the hand lets go of the sword
  swordHeldUntil: 37,
  // how the action camera places the pair
  camera: { nearScale: 1.44, anchorX: 0.287, anchorY: 0.59 },
  // body clips, and the source frames they cover
  takes: [{ "label": "원심력 대회전", "first": 0, "last": 126, "origin": 0, "fps": 60, "clip": 11 }],
  // [from, to, fade, memory, hold] of each cutting trail
  strikeWindows: (attack) => [[attack.frame - 4, attack.cancel - 1, 4.5, 0.57, 9.4]],
  // [strength, x, y] of the kick in the lens on contact
  recoil: () => [0.55, 1, 0.13],
  // when blood gathers into a weapon and when it scatters
  material: {
    blade: (s) =>
      s.meleeTake ? held(s.f, null, [71, 81]) : held(s.f, null, s.motionEnd === 30 ? null : [30, 36]),
  },
  // the top view
  diagram: {
    trailWidth: (state, trails) => (trails >= 5 ? undefined : 0.28),
    sword: [1.82, 0.35],
    captions: [[0, '회전축'], [21, '대회전 타격'], [23, '회전 잔광'], [36, '관성'], [81, '복귀']],
    origin: 278,
  },
  // frames to draw before the reader can press play
  warm: {
    samples: [9, 21, 27],
  },
  // the shape of its reach
  volume: 'forward-dome',
  // the simple body that stands in for her model
  stand: {
    sword: { shown: ({ p, f }) => f <= p.segments.find((s) => s.performance).start, tilt: 1.12 },
  },
  // [before, after] the hit, the frames its blade is traced
  traced: () => [5, 15],
  // the crest along the cut: the stretch it covers, how clear, how high, how deep
  crest: { rails: [[0.12, 0.91]], rise: 1.14 },
  // what it does in the live fight
  moves: {
    'melee.2': {
      name: '일반 공격 2타',
      does: ['commanded', 'chains', 'steers', 'melee'],
      pull: 0.115,
    },
  },
};
