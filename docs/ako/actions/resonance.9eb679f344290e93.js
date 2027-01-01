import { held, mark, swordId } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const resonance = {
  id: 'resonance',
  sheet: 19,
  traits: ['shootsBlood', 'flashesMuzzle', 'strongFlow', 'framesAction', 'midRange', 'warmsThirdCut', 'usesStudio', 'keepsHeight', 'hidesTrails', 'firesBeam'],
  // metres to the first opponent at the start
  distance: 4,
  // how the action camera places the pair
  camera: { nearScale: 1.35, anchorX: 0.274, anchorY: 0.55 },
  // body clips, and the source frames they cover
  takes: [{ "label": "공명 스킬", "first": 0, "last": 48, "origin": 0, "fps": 60, "clip": 7 }],
  // [strength, x, y] of the kick in the lens on contact
  recoil: () => [0.38, 0.52, 0.13],
  // when blood gathers into a weapon and when it scatters
  material: {
    pressure: (s) => held(s.f, [0, 10]),
    heart: (s) => held(s.f, [0, 8], [20, 26]),
    residue: () => [mark('BloodHeart', swordId, 23, 9, 'palms', 0.25)],
  },
  // the top view
  diagram: {
    caption: ({ p, f, form, contact }) => {
      if (!form || f >= p.cuts[3]) return null;
      if (f < form.frame + 1) return '빔 시작';
      if (!contact.current.size) return form.active ? '빔 진행' : '빔 종료';
      const first = (id) => contact.first.get(id) ?? f;
      return '접촉 · ' + [...contact.current].sort((a, b) => first(a) - first(b)).join(' · ');
    },
    captions: [[0, '하트 형성'], [18, '응축·조준 고정'], [41, '후반 연출']],
    scale: 38,
    origin: 141,
  },
  // frames to draw before the reader can press play
  warm: {
    samples: [0, 3, 25, 26, 27, 30, 42],
    fullPasses: [3],
  },
  // where the opponents stand
  field: { x: (f) => 0.4 - f / 45 },
  // [ahead, aside] of the member who takes over
  partnerSpot: [4 / 3, -2],
  // marks it leaves, on the frame they appear
  impacts: ({ p, f, actor }, { emit, at }) => {
    if (f === p.cuts[2]) emit('launch', at(actor, 0, 1.42, 0.62), 0.7);
  },
  // true once it has earned a blood drop
  earnsDrop: (s) => s.contact.current.size > 0 || s.contact.past.size > 0,
  // the heart of blood
  heart: {
    shown: ({ f }) => f < 26,
    place: (state, { palms, ahead }) => ({ anchor: palms.addScaledVector(ahead, 0.14) }),
  },
  // where the lens stands from the pair
  lens: () => ({ side: -4.55, back: -2.4, height: 2.5 }),
  // last frame she follows the target
  turnsUntil: (p) => p.attacks[0].swap,
  // the lines it adds to the reach of its attack
  strokes: 'release',
  // how its blood flows
  flows: 'pressure',
  // what it does in the live fight
  moves: {
    skill: {
      name: '공명 스킬',
      does: ['commanded', 'steers', 'regular'],
      command: 'skill',
      walksOut: ({ frame }, { recoilEnd }) => frame >= recoilEnd,
      pull: 0.22,
    },
  },
};
