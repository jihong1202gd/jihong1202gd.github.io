import { ease } from '/docs/ako/actions/ease.93ac40c9f0595548.js';
import { held, mark } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const rangedHit5 = {
  id: 'ranged.5',
  sheet: 28,
  traits: ['ranged', 'finisher', 'endsWithWink', 'blast', 'shootsBlood', 'strongFlow', 'framesAction', 'warmsThirdCut', 'usesStudio', 'usesStrikeForms', 'lobsBomb'],
  firstHit: 5,
  // metres to the first opponent at the start
  distance: 6.95,
  // body clips, and the source frames they cover
  takes: [{ "label": "원거리 5타 · 투척과 착지", "first": 0, "last": 165, "origin": 0, "fps": 60, "clip": 19 }],
  // [strength, x, y] of the kick in the lens on contact
  recoil: (tick, attack) => (tick === attack.frame ? [0.49, 0.13, -0.8] : [0.99, 0, 0.89]),
  // when blood gathers into a weapon and when it scatters
  material: {
    orbit: ({ f, mode }, id) =>
      f < 7 ? held(f, null, [0, 7], id) : held(f, [mode.end - 10, mode.end], null, id),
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
  // the simple body that stands in for her model
  stand: {
    pose: ({ f }, pose, { poses, blend }) => {
      if (f >= 75) return pose;
      if (f < 15) return blend(poses.idle, poses.overhead, ease((f + 3) / 18));
      if (f < 56) return blend(poses.overhead, poses.arch, ease((f - 15) / 31));
      if (f < 66) return blend(poses.arch, poses.slam, ease((f - 56) / 10));
      return blend(poses.slam, poses.recover, ease((f - 66) / 9));
    },
  },
  // where the lens stands from the pair
  lens: ({ form }) => form?.active && { side: -4.3, back: -4.4, height: 3.2 },
  // metres the lens rises while it bursts
  activeLift: 1.1,
  // how its blood flows
  flows: 'bomb',
  // what it does in the live fight
  moves: {
    'ranged.5': {
      name: '일반 공격 5타',
      does: ['commanded', 'chains', 'steers', 'ranged', 'dropsBomb'],
      restartsAt: 108,
      handsPoseTo: 'ranged.1',
      footRoom: [83, 102],
    },
  },
};
