import { ease } from '/docs/ako/actions/ease.93ac40c9f0595548.js';
import { mark } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const enhancedHit12 = {
  id: 'enhanced.12',
  sheet: 30,
  traits: ['enhanced', 'heavyForms', 'framesAction', 'midRange', 'sideLens', 'warmsThirdCut', 'usesStudio', 'hidesMist', 'hurlsBoulder'],
  firstHit: 1,
  // metres to the first opponent at the start
  distance: 5.05,
  // how the action camera places the pair
  camera: { nearScale: 1.65, anchorX: 0.324, anchorY: 0.65 },
  // body clips, and the source frames they cover
  takes: [{ "label": "강화 1→2타 연계", "first": 0, "last": 87, "origin": 0, "fps": 60, "clip": 21 }, { "label": "강화 1타 단독", "first": 0, "last": 42, "origin": 0, "fps": 60, "clip": 22 }],
  // [strength, x, y] of the kick in the lens on contact
  recoil: (tick, attack) => (attack.type === 'v'
    ? [0.79, 0.26, -0.85]
    : tick === attack.frame
      ? [0.58, 0.61, -0.41]
      : [0.94, 0.14, -1]),
  // when blood gathers into a weapon and when it scatters
  material: {
    residue: (s) => [
      ...[0, 1].map((i) => mark('BloodClaws', 'paw-' + i, 31, 9, 'paw', 0.43)),
      ...(s.mode.n > 1
        ? [mark('ThornTether', 'tether', s.p.attacks[1].frame - 12, 12, 'boulder', 0.54)]
        : []),
    ],
  },
  // the top view
  diagram: {
    captions: [[0, '발톱 전개'], [28, '발톱 내려치기'], [36, '바위 구속·후퇴'], [56, '바위 투척·전진'], [68, '바위 충돌'], [74, '바위 폭발'], [78, '복귀']],
    scale: 28,
  },
  // frames to draw before the reader can press play
  warm: {
    samples: [5, 17, 29, 38, 69, 74],
    fullPasses: [38],
  },
  // marks it leaves, on the frame they appear
  impacts: ({ p, f, actor, form }, { emit, at, position, direction }) => {
    if (f === p.cuts[1]) emit('splash', at(actor, 0, 0.08, 1.1), 1.78);
    if (f === p.cuts[3] && form) {
      const center = position(form.center, 0.04);
      emit('stone', center, 1.48, direction(actor, center));
    }
    if (form?.type === 'boulder' && f === p.attacks[1].ticks[1]) {
      const center = position(form.center, 0.04);
      emit('stone', center, form.radius * 1.6, direction(actor, center));
      emit('shards', position(form.center, 0.65), form.radius * 1.1, actor.yaw);
    }
  },
  // marks that stay while it lasts
  lingering: ({ p, f, actor }, { at, event }) =>
    f < p.cuts[2] ? [event('mist', at(actor, 0, 0.1, 0.04), 2.04, ease(f / 12) * 0.37 + 0.09)] : [],
  // the simple body that stands in for her model
  stand: {
    pose: ({ p, f, mode }, pose, { poses, blend, throwing }) => {
      const [claw, toss] = p.attacks;
      if (f < claw.cancel) return blend(poses.overhead, poses.claw, ease((f - claw.frame + 7) / 7));
      return mode.n > 1 ? throwing(f, claw, toss) : pose;
    },
    // how far the throwing arm leaves the plain elbow
    throwArm: ({ p, f, mode }) => {
      const [claw, toss] = p.attacks;
      if (f < claw.cancel || mode.n <= 1) return 0;
      return ease((f - claw.cancel) / 8) * (1 - ease((f - toss.cancel) / (mode.end - toss.cancel)));
    },
  },
  // which of the clips plays
  chooseTake: ({ mode }) => (mode.n === 2 ? 0 : 1),
  // the lines it adds to the reach of its attack
  strokes: 'claws',
  // what it does in the live fight
  moves: {
    'enhanced.1': {
      name: '강화 일반 공격 1타',
      does: ['commanded', 'chains', 'steers', 'enhanced', 'opensString'],
      pull: 0.118,
    },
    'enhanced.2': {
      name: '강화 일반 공격 2타',
      does: ['commanded', 'chains', 'steers', 'enhanced', 'continuesTake', 'throwsRock'],
      pull: 0.118,
    },
  },
};
