import { mark } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const enhancedHit5 = {
  id: 'enhanced.5',
  sheet: 32,
  traits: ['enhanced', 'finisher', 'endsWithWink', 'dome', 'blast', 'blooms', 'opensFlowers', 'framesAction', 'usesStudio'],
  firstHit: 5,
  // metres to the first opponent at the start
  distance: 3.35,
  // body clips, and the source frames they cover
  takes: [{ "label": "강화 5타 · 개화와 인사", "first": 0, "last": 66, "origin": 0, "fps": 60, "clip": 25 }],
  // [strength, x, y] of the kick in the lens on contact
  recoil: () => [0.93, 0, 0.95],
  // when blood gathers into a weapon and when it scatters
  material: {
    residue: () => [mark('RoseThornSpiral', 'stem', 31, 10, 'stem', 0.71)],
  },
  // the top view
  diagram: {
    captions: [[0, '개화'], [33, '장미 폭발'], [56, '마무리 포즈'], [66, '전투 대기']],
    scale: 20,
    origin: 386,
  },
  // frames to draw before the reader can press play
  warm: {
    samples: [10, 18, 19, 24, 33, 57],
  },
  // [ahead, aside] of the member who takes over
  partnerSpot: [4 / 3, -2],
  // the shape of its reach
  volume: 'dome',
  // marks it leaves, on the frame they appear
  impacts: ({ p, f, actor }, { emit, at }) => {
    if (f === p.cuts[1]) emit('petals', at(actor, 0, 0.4, 0), 3.55);
  },
  // true once it has earned a blood drop
  earnsDrop: (s) => s.f >= 56 && s.hits.size > 0,
};
