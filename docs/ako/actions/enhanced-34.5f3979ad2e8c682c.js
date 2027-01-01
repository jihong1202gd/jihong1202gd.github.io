import { ease, mix } from '/docs/ako/actions/ease.93ac40c9f0595548.js';
import { mark } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const enhancedHit34 = {
  id: 'enhanced.34',
  sheet: 31,
  traits: ['enhanced', 'heavyForms', 'strongFlow', 'framesAction', 'midRange', 'sideLens', 'drawsOwnVolume', 'usesStudio', 'drills'],
  firstHit: 3,
  // metres to the first opponent at the start
  distance: 1.75,
  // how the action camera places the pair
  camera: { nearScale: 1.42, anchorX: 0.324, anchorY: 0.55 },
  // body clips, and the source frames they cover
  takes: [{ "label": "강화 3→4타 연계", "first": 0, "last": 103, "origin": 0, "fps": 60, "clip": 23 }, { "label": "강화 3타 단독", "first": 0, "last": 51, "origin": 0, "fps": 60, "clip": 24 }],
  // [strength, x, y] of the kick in the lens on contact
  recoil: (tick, attack) => (attack.type === 'drill'
    ? [0.32, 0.9, -0.1]
    : tick === attack.frame
      ? [0.65, -0.72, 0.65]
      : [0.81, 0.87, -0.74]),
  // when blood gathers into a weapon and when it scatters
  material: {
    residue: () => [mark('BloodDrill', 'drill', 45, 11, 'drill', 0.84)],
  },
  // the top view
  diagram: {
    trailWidth: ({ attack }) => (attack ? undefined : 0.13),
    captions: [[0, '드릴 응축'], [30, '드릴 관통'], [40, '전방에 혈액 확산'], [73, '첫 X자 타격'], [83, '두 번째 X자 타격'], [94, '복귀']],
    scale: 29,
  },
  // frames to draw before the reader can press play
  warm: {
    samples: [8, 15, 24, 30, 72],
  },
  // metres from her to the middle of the crossed cut
  boxAhead: 1,
  // marks it leaves, on the frame they appear
  impacts: ({ p, f, actor, form }, { emit, point, position, direction }) => {
    if (f !== p.cuts[1] || form?.type !== 'drill') return;
    const { center, axis, depth } = form;
    const tail = position(center, center.y).addScaledVector(
      point(axis.x, axis.y, axis.z),
      -depth * 0.42
    );
    emit('rings', tail, 1.72, direction(actor, center));
  },
  // marks that stay while it lasts
  lingering: ({ p, f, actor, mode }, { at, event }) => {
    if (mode.n !== 2 || f < p.cuts[2] || f >= 94) return [];
    const size = mix(0.7, 4.55, ease((f - p.cuts[2]) / 24));
    return [event('pool', at(actor, 0, 0.065, 0), size, 0.12 + 0.6 * ease((f - 83) / 11))];
  },
  // which of the clips plays
  chooseTake: ({ mode }) => (mode.n === 2 ? 0 : 1),
  // the lines it adds to the reach of its attack
  strokes: 'drill',
  // what it does in the live fight
  moves: {
    'enhanced.3': {
      name: '강화 일반 공격 3타',
      does: ['commanded', 'chains', 'steers', 'enhanced', 'mayFollowReply'],
      pull: 0.118,
      drill: { of: 'enhanced.3', frame: (frame, startAt) => Math.max(startAt, frame) },
    },
    'enhanced.4': {
      name: '강화 일반 공격 4타',
      does: ['commanded', 'chains', 'steers', 'enhanced', 'continuesTake', 'mayFollowReply'],
      pull: 0.118,
      drill: { of: 'enhanced.3', frame: (frame) => (frame <= 25 ? Infinity : null) },
    },
  },
};
