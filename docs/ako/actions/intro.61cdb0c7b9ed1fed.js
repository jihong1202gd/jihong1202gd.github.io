import { clamp, ease } from '/docs/ako/actions/ease.93ac40c9f0595548.js';
import { mark } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const intro = {
  id: 'intro',
  sheet: 18,
  traits: ['endsWithWink', 'shootsBlood', 'closeRange', 'warmsThirdCut', 'usesStudio', 'entersField'],
  // metres to the first opponent at the start
  distance: 7,
  // body clips, and the source frames they cover
  takes: [{ "label": "변주 · 오른발 내려찍기", "first": 0, "last": 84, "origin": 0, "fps": 60, "clip": 6 }],
  // [strength, x, y] of the kick in the lens on contact
  recoil: () => [0.59, 0, -1],
  // when blood gathers into a weapon and when it scatters
  material: {
    residue: (s) => [mark('AkoParasol', 'parasol', s.p.cuts[3] - 5, 10, 'canopy', 0.57)],
  },
  // the top view
  diagram: {
    captions: [[0, '공중 등장'], [25, '발밟기'], [27, '혈액 비산'], [54, '뒤로 턴'], [69, '착지·복귀']],
    scale: 30,
    origin: 234,
  },
  // frames to draw before the reader can press play
  warm: {
    skin: { frame: 4 },
    samples: [4, 5, 6, 7, 8, 26, 30, 36],
    fullPasses: [4, 6],
  },
  // where the opponents stand
  field: {
    x: () => 0,
    closing: (f) => -0.25 * (1 - Math.exp(-(Math.min(f, 25) + Math.max(0, f - 69)) / 58)),
    others: [
      ['B', 1.52, 3.85],
      ['C', -1.72, 8.35],
      ['D', -1.27, 2.55],
      ['E', 1.62, 9.65],
      ['F', 0.7, 6.15],
      ['G', -0.54, 1.25],
    ],
  },
  // marks it leaves, on the frame they appear
  impacts: ({ p, f, target }, { emit, position }) => {
    if (f === p.cuts[2]) emit('splash', position(target, (target.y ?? 0) + target.h), 1.62);
  },
  // true once it has earned a blood drop
  earnsDrop: (s) => s.f >= 25 && s.hits.size > 0,
  // the simple body that stands in for her model
  stand: {
    // 0 to 1 over the flip
    flip: ({ p, f }) => clamp((f - p.cuts[3]) / (p.cuts[4] - p.cuts[3])),
    pose: ({ p, f }, pose, { poses, blend, flip }) => {
      const [, , , start, land] = p.cuts;
      if (f >= start && f < land)
        return blend(poses.turn, poses.flipTuck, Math.sin(Math.PI * flip) ** 2);
      return f >= land && f < land + 6 ? blend(poses.stompLand, pose, ease((f - land) / 6)) : pose;
    },
  },
  // how blood splashes
  splash: { sprite: 'BloodStepImpact', airborne: true },
  // where the lens stands from the pair
  lens: () => ({ side: -4.05, back: -1.65, height: 2.75 }),
  // what it does in the live fight
  moves: {
    intro: {
      name: '변주 스킬',
      does: ['landsOnTarget', 'ownsLens'],
    },
  },
};
