import { ease, mix } from '/docs/ako/actions/ease.93ac40c9f0595548.js';
import { held } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const meleeHit5 = {
  id: 'melee.5',
  sheet: 25,
  traits: ['melee', 'finisher', 'swingsSword', 'leavesBlade', 'trailsSword', 'shattersFloor', 'inheritsTrail', 'glintsAlongCut', 'framesAction', 'closeRange', 'sideLens', 'drawsOwnVolume', 'rigDrawsBlade', 'warmsThirdCut', 'usesStrikeForms', 'erupts', 'cutsThrice'],
  firstHit: 5,
  // metres to the first opponent at the start
  distance: 0.96,
  // frame at which the hand lets go of the sword
  swordHeldUntil: 60,
  // how the action camera places the pair
  camera: { nearScale: 1.29, anchorX: 0.287, anchorY: 0.618 },
  // body clips, and the source frames they cover
  takes: [{ "label": "근거리 5타 · 세 번 타격과 정돈", "first": 0, "last": 180, "origin": 0, "fps": 60, "clip": 14 }],
  // [from, to, fade, memory, hold] of each cutting trail
  strikeWindows: (attack) => attack.ticks.map((t, i) => [
    t - (i === 2 ? 6 : 3),
    t,
    i === 2 ? 3.6 : 2.65,
    i === 2 ? 0.56 : 0.35,
    i === 2 ? 6.2 : 3.1,
  ]),
  // [strength, x, y] of the kick in the lens on contact
  recoil: (tick, attack) => (tick === attack.frame
    ? [0.38, -0.85, -0.54]
    : tick === attack.ticks[1]
      ? [0.42, 0.85, 0.54]
      : [1, 0, -1]),
  // when blood gathers into a weapon and when it scatters
  material: {
    blade: (s) =>
      s.meleeTake
        ? held(s.f, [0, 9], [89, 99])
        : held(s.f, s.cycleFrame != null ? [-2, 9] : [0, 9], [52, 60]),
  },
  // the top view
  diagram: {
    trailWidth: ({ form }, trails) => (trails < 5 && form?.latest === 51 ? 0.31 : undefined),
    sword: [1.91, 0.52],
    captions: [[0, '혈검 준비'], [27, '첫 타격'], [30, '혈검 되돌림'], [33, '두 번째 타격'], [36, '막타 준비'], [51, '막타·간헐천'], [60, '정돈·복귀']],
    scale: 32,
  },
  // frames to draw before the reader can press play
  warm: {
    samples: [16, 29, 52, 56],
  },
  // where the opponents stand
  field: { spread: 1.08 },
  // marks it leaves, on the frame they appear
  impacts: ({ p, f, actor, attack }, { emit, at }) => {
    if (!attack?.ticks?.includes(f)) return;
    const finishing = f === p.cuts[2];
    const center = at(actor, finishing ? 0.03 : -0.21, 0.08, finishing ? 1.24 : 0.78);
    emit(finishing ? 'geyser' : 'splash', center, finishing ? 2.4 : 0.74);
  },
  // the simple body that stands in for her model
  stand: {
    pose: ({ f }, pose, { poses, blend }) => {
      if (f >= 60) return pose;
      // Two short cycles and a longer third wind-up follow the timed impacts.
      const hit = f <= 29 ? 27 : f <= 42 ? 33 : 51;
      const lead = hit === 51 ? 8 : 3;
      const slash =
        f <= hit ? ease((f - hit + lead) / lead) : 1 - ease((f - hit) / (hit === 51 ? 9 : 3));
      return blend(poses.heavyReady, poses.heavyDrop, slash);
    },
    sword: {
      shown: ({ f }) => f < 60,
      growth: (f) => 0.25 + 0.75 * ease(f / 9),
      length: 1.46,
      // [aside, up] of the blade from the hand
      aim: (f, hand) => [-0.28, mix(0.72, -0.9, ease((1.86 - hand[1]) / 1.2))],
    },
  },
  // [before, after] each hit, the frames its blade is traced
  traced: (hit) => [hit === 2 ? 8 : 3, 0],
  // ground debris: the frames the blade touches the floor, the size there, and whether it waits for the third cut
  debris: { frames: (attack) => attack.ticks, sizes: [0.79, 0.79, 1.08] },
  // size of the burst on contact
  hitSize: (tick) => (tick < 51 ? 0.64 : 1),
  // [frame, size] of each splash off the blade
  splashes: (attack) => attack.ticks.map((t, i) => [t, i === 2 ? 1.18 : 0.81]),
  // blood streaming into the sword hand
  gathers: { from: 0, until: 10, flow: [0, 10], size: 0.66 },
  // room for the sword above her head
  overhead: { anchorY: 0.659, nearScale: 1.43 },
  // what it does in the live fight
  moves: {
    'melee.5': {
      name: '일반 공격 5타',
      does: ['commanded', 'chains', 'steers', 'melee'],
      pull: 0.115,
      restartsAt: 90,
      handsPoseTo: 'melee.1',
    },
  },
};
