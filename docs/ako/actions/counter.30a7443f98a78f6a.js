import { held } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const counter = {
  id: 'counter',
  sheet: 15,
  traits: ['blink', 'leavesBlade', 'usesStudio', 'mergesEvents', 'cutsFollowMode', 'hasNoNext'],
  // body clips, and the source frames they cover
  takes: [{ "label": "성공 타격", "first": 0, "last": 39, "origin": 0, "fps": 60, "clip": 4 }, { "label": "미입력 복귀", "first": 39, "last": 107, "origin": 0, "fps": 60, "clip": 4 }],
  // [strength, x, y] of the kick in the lens on contact
  recoil: (tick, attack, counter) => (counter.part === 'rupture'
    ? [0.79, 0, 0.6]
    : counter.part === 'melee'
      ? [0.63, 0.54, 0.92]
      : [0.45, 0.84, 0.26]),
  // when blood gathers into a weapon and when it scatters
  material: {
    blade: (s) => held(s.f, [24, 30], [59, 66]),
  },
  // the top view
  diagram: {
    caption: ({ f, counter, target }, { section, blinkShotFrame }) => {
      if (counter?.part === 'catch') return '혈액구 포획';
      if (counter?.part === 'compress') return '압축';
      if (counter?.part === 'rupture') return '파열';
      if (counter?.part !== 'ranged') return section;
      if (f < blinkShotFrame) return '투사체 발사 준비';
      if (f === blinkShotFrame) return '투사체 발사';
      if (counter.hit) return '투사체 접촉 · ' + target.id;
      return counter.projectile ? '투사체 비행' : '복귀';
    },
    sword: [1.6, 0.37],
    scale: 30,
  },
  // frames to draw before the reader can press play
  warm: {
    samples: [0, 13, 18, 30, 52, 54, 65],
  },
  // marks it leaves, on the frame they appear
  impacts: ({ p, f, counter }, { emit, position }) => {
    if (f !== p.attacks[0].frame) return;
    emit('pressure', position(counter.focus, counter.focus.y), 1.7);
  },
};
