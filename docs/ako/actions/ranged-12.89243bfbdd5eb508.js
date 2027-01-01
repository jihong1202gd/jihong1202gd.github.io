import { clamp, ease, span } from '/docs/ako/actions/ease.93ac40c9f0595548.js';
import { held } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const rangedHit12 = {
  id: 'ranged.12',
  sheet: 26,
  traits: ['ranged', 'throwsPair', 'endsWithWink', 'shootsBlood', 'followsJet', 'flashesMuzzle', 'strongFlow', 'framesAction', 'midRange', 'sideLens', 'usesStudio', 'shoots'],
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
    firstSlot: 0,
    heart: (s) => held(s.phaseFrame ?? s.f, [104, 111], [138, 145], 'gesture'),
  },
  // the top view
  diagram: {
    launchWords: [' 발사 준비', ' 발사'],
    scale: 30,
  },
  // frames to draw before the reader can press play
  warm: {
    fromEnd: [41, 40, 39, 26, 25, 24],
    samples: [0, 6, 20, 28, 30, 38],
  },
  // [side, height, ahead] of the firing hand
  wrist: [0.2, 1.46, 0.76],
  // the simple body that stands in for her model
  stand: {
    // poses of the arm, and frames it swings before the release
    arm: { ready: 'shotReady', release: 'shotRight', leftKnee: -0.33, swing: 7, settle: 0.55 },
    turn: ({ f, ranged }, yaw) => {
      if (ranged?.hand !== 'left') return yaw;
      const progress = clamp((f - ranged.start) / (ranged.attack.frame - ranged.start));
      return yaw + Math.PI * Math.sin(Math.PI * progress) ** 2;
    },
  },
  // played alone, the hand comes down when the solo take ends
  handRestsAlone: true,
  // the heart of blood
  heart: {
    shown: ({ p, cut, done }) => cut === p.sections.length - 1 && !done,
    place: ({ f, phaseFrame: t = f, actor }, { at, back, yawRotation, melts }) => {
      const bloom = ease(span(t, 104, 116));
      const behind = back();
      return {
        slot: 'gesture',
        facing: yawRotation(Math.atan2(behind.x, behind.z)),
        anchor: at(actor, 0, 0.97 + 0.11 * bloom, 0).addScaledVector(behind, 0.5),
        size: (0.42 + 1.28 * bloom) * (melts ? 1 - 0.91 * ease(span(t, 138, 145)) : 1),
        phase: span(t, 105, 144),
      };
    },
  },
  // metres from the palm to the orb
  castReach: 0.18,
  // which of the clips plays
  chooseTake: ({ mode }) => (mode.n === 2 ? 1 : 0),
  // how its blood flows
  flows: 'drips',
  // words on its sheet
  copy: {
    solo: { aim: '적의 높이와 방향에 맞춰 오른손으로 발사' },
  },
  // what it does in the live fight
  moves: {
    'ranged.1': {
      name: '일반 공격 1타',
      does: ['commanded', 'chains', 'steers', 'ranged', 'opensString'],
      take: ({ linked }) => (linked ? 'ranged.link.1' : 'ranged.1'),
    },
    'ranged.2': {
      name: '일반 공격 2타',
      does: ['commanded', 'chains', 'steers', 'ranged', 'continuesTake'],
    },
  },
};
