import { clamp, ease, mix } from '/docs/ako/actions/ease.93ac40c9f0595548.js';
import { held, mark, swordId } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const meleeHit4 = {
  id: 'melee.4',
  sheet: 24,
  traits: ['melee', 'glintsAlongCut', 'framesAction', 'closeRange', 'sideLens', 'marksTip', 'rigDrawsBlade', 'usesStrikeForms', 'lashes'],
  firstHit: 4,
  // metres to the first opponent at the start
  distance: 2.9,
  // frame at which the hand lets go of the sword
  swordHeldUntil: 10,
  // how the action camera places the pair
  camera: { nearScale: 1.29, anchorX: 0.287, anchorY: 0.618 },
  // body clips, and the source frames they cover
  takes: [{ "label": "근거리 4타 · 왕복 타격", "first": 0, "last": 132, "origin": 0, "fps": 60, "clip": 13 }],
  // [from, to, fade, memory, hold] of each cutting trail
  strikeWindows: (attack) => [
    [attack.ticks[0] - 7, attack.ticks[0], 3.2, 0.32, 4.5],
    [attack.ticks[1] - 3, attack.ticks[1], 3.5, 0.36, 2.8],
  ],
  // [strength, x, y] of the kick in the lens on contact
  recoil: (tick, attack) => (tick === attack.frame ? [0.55, -1, -0.38] : [0.73, 1, -0.29]),
  // when blood gathers into a weapon and when it scatters
  material: {
    blade: (s) =>
      s.meleeTake
        ? s.f < 30
          ? held(s.f, null, [0, 10])
          : held(Math.min(s.f, 60) + Math.max(0, s.f - 72), [31, 42], [68, 79])
        : held(s.f, null, [0, 10]),
    residue: (s) =>
      s.meleeTake || s.motionEnd === 30 ? [] : [mark('BloodWhip', swordId, 36, 13, 'lash', 0.42)],
  },
  // the top view
  diagram: {
    trailWidth: () => 0.13,
    captions: [[0, '채찍 연성'], [21, '첫 채찍질'], [26, '반대 방향 채찍질'], [42, '피 털기'], [87, '복귀']],
    scale: 30,
  },
  // frames to draw before the reader can press play
  warm: {
    samples: [5, 21, 27],
    fullPasses: [5],
  },
  // the whip tosses the opponent
  field: { y: (f) => 0.65 * Math.sin(Math.PI * clamp((f - 5) / 32)) },
  // marks it leaves, on the frame they appear
  impacts: ({ p, f, actor, target }, { emit, at, whipPhase }) => {
    if (!p.attacks[0].ticks.includes(f)) return;
    const { progress, reverse } = whipPhase(f, p.attacks[0].ticks);
    const sweep = (reverse ? -1 : 1) * mix(1.08, -1.08, progress);
    const height = (target.y ?? 0) + target.h * 0.73;
    const tip = at(actor, Math.sin(sweep) * 4, height, Math.cos(sweep) * 4);
    emit('thorns', tip, 1.16, actor.yaw + sweep);
  },
  // the simple body that stands in for her model
  stand: {
    pose: ({ p, f }, pose, { poses, blend, whipPhase }) => {
      if (f < p.attacks[0].frame - 7 || f >= p.cuts[3]) return pose;
      const { reverse, progress } = whipPhase(f, p.attacks[0].ticks);
      return reverse
        ? blend(poses.whipRight, poses.whipLeft, progress)
        : blend(poses.whipReady, poses.whipRight, progress);
    },
    // what is left of the sword while it turns into the whip
    transfer: (f) => Math.sqrt(1 - ease(f / 10)),
  },
  // the crest follows the end of the whip
  crest: { tail: true, rise: 0.92, depth: 0.87 },
  // size of the burst on contact
  hitSize: () => 0.86,
  // the lines it adds to the reach of its attack
  strokes: 'whip',
  // what it does in the live fight
  moves: {
    'melee.4': {
      name: '일반 공격 4타',
      does: ['commanded', 'chains', 'steers', 'melee', 'lashes', 'mayFollowReply'],
      pull: 0.115,
    },
  },
};
