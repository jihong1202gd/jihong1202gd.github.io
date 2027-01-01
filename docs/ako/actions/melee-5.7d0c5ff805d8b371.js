import { held } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const meleeHit5 = {
  id: 'melee.5',
  sheet: 25,
  traits: ['melee', 'finisher', 'swingsSword', 'leavesBlade', 'trailsSword', 'shattersFloor', 'inheritsTrail', 'glintsAlongCut', 'framesAction', 'closeRange', 'sideLens', 'drawsOwnVolume', 'rigDrawsBlade', 'warmsThirdCut'],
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
};
