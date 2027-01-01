import { mark } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const rangedHit5 = {
  id: 'ranged.5',
  sheet: 28,
  traits: ['ranged', 'finisher', 'endsWithWink', 'blast', 'shootsBlood', 'strongFlow', 'framesAction', 'warmsThirdCut', 'usesStudio'],
  firstHit: 5,
  // metres to the first opponent at the start
  distance: 6.95,
  // body clips, and the source frames they cover
  takes: [{ "label": "원거리 5타 · 투척과 착지", "first": 0, "last": 165, "origin": 0, "fps": 60, "clip": 19 }],
  // [strength, x, y] of the kick in the lens on contact
  recoil: (tick, attack) => (tick === attack.frame ? [0.49, 0.13, -0.8] : [0.99, 0, 0.89]),
  // when blood gathers into a weapon and when it scatters
  material: {
    residue: () => [mark('BloodOrbBomb', 'orbit-combined', 68, 11, 'center', 1.04)],
  },
  // the top view
  diagram: {
    launchWords: [' 응집 준비', ' 투척'],
    captions: [[0, '혈액구 응축'], [15, '뒤젖힘'], [56, '혈액구 투척'], [66, '왕관형 분출'], [70, '후속 타격'], [75, '복귀']],
    scale: 26,
    origin: 280,
  },
  // frames to draw before the reader can press play
  warm: {
    samples: [0, 30, 66, 71],
  },
  // the shape of its reach
  volume: 'blast-sphere',
  // marks it leaves, on the frame they appear
  impacts: ({ p, f, form }, { emit, events, position }) => {
    if (f !== p.cuts[2] || !form) return;
    emit('geyser', position(form.center, 0.1), form.radius * 0.86);
    const burst = events.at(-1);
    burst.burstRadius = form.radius;
    burst.burstDelay = p.attacks[0].ticks[1] - f;
  },
};
