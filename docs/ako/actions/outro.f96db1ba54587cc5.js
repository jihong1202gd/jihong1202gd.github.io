import { ease } from '/docs/ako/actions/ease.93ac40c9f0595548.js';
import { held, mark } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const outro = {
  id: 'outro',
  sheet: 33,
  traits: ['turnsRound', 'blooms', 'opensFlowers', 'framesAction', 'closeRange', 'usesStudio', 'playsOnce', 'hidesAim', 'keepsHeading', 'leavesField'],
  // metres to the first opponent at the start
  distance: 1.35,
  // body clips, and the source frames they cover
  takes: [{ "label": "반주 · 커트시와 퇴장 인사", "first": 0, "last": 100, "origin": 0, "fps": 60, "clip": 26 }],
  // [strength, x, y] of the kick in the lens on contact
  recoil: (tick, attack) => (tick === attack.ticks.at(-1)
    ? [0.88, 0, 0.73]
    : [0.45, tick === attack.frame ? -0.62 : 0.62, 0.41]),
  // when blood gathers into a weapon and when it scatters
  material: {
    stem: (s) => held(s.f, [15, 23], [51, 59], 'stem'),
    budsFall: [53, 59],
    residue: () => [mark('RoseThornSpiral', 'stem', 55, 14, 'stem', 0.74)],
  },
  // the top view
  diagram: {
    petalTurn: 0.66,
    caption: ({ p, f }) => (f >= p.cuts.at(-1) ? '퇴장' : null),
    captions: [[0, '목인사'], [18, '커트시'], [45, '회전 타격'], [46, '꽃잎 산란'], [51, '회전 타격'], [52, '꽃잎 산란'], [57, '회전 타격'], [58, '꽃잎 산란']],
    origin: 312,
  },
  // frames to draw before the reader can press play
  warm: {
    skin: { frame: 75, twoSidedOnly: true },
    samples: [18, 45, 54, 75],
    fullPasses: [75],
  },
  // [ahead, aside] of the member who takes over
  partnerSpot: [0.75, -1.45],
  // marks it leaves, on the frame they appear
  impacts: ({ p, f, actor }, { emit, at }) => {
    if (f === p.cuts[3]) emit('petals', at(actor, 0, 0.6, 0.32), 1.9);
  },
  // marks that stay while it lasts
  lingering: ({ p, f, actor }, { at, event }) =>
    f >= p.cuts[3] && f < 100
      ? [event('pool', at(actor, 0, 0.065, 0.36), 1.52, 0.36 + 0.63 * ease((f - 75) / 25))]
      : [],
  // frames over which the vines climb
  roses: { from: 15, grown: 60, until: 59 },
  // the lines it adds to the reach of its attack
  strokes: 'farewell',
  // the flowers that open
  flowers: 'departure',
  // words on its sheet
  copy: {
    restart: '교대 후 발동',
  },
  // what it does in the live fight
  moves: {
    outro: {
      name: '반주 스킬',
      does: ['ignoresTarget', 'leaves'],
      fade: (frame) => Math.max(0, (frame - 83) / 17),
    },
  },
};
