import { ease } from '/docs/ako/actions/ease.93ac40c9f0595548.js';
import { held } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const meleeHit1 = {
  id: 'melee.1',
  sheet: 21,
  traits: ['melee', 'swingsSword', 'leavesBlade', 'endsWithWink', 'shattersFloor', 'followsJet', 'framesAction', 'closeRange', 'warmsThirdCut', 'usesStrikeForms', 'slams'],
  firstHit: 1,
  // metres to the first opponent at the start
  distance: 2.65,
  // how the action camera places the pair
  camera: { nearScale: 1.29, anchorX: 0.287, anchorY: 0.618 },
  // body clips, and the source frames they cover
  takes: [{ "label": "불균형 내리찍기 · 30f에서 22쪽 연계", "first": 0, "last": 30, "origin": 0, "fps": 60, "clip": 9 }, { "label": "불균형 내리찍기 · 미입력 복귀", "first": 0, "last": 120, "origin": 0, "fps": 60, "clip": 10 }],
  // [from, to, fade, memory, hold] of each cutting trail
  strikeWindows: (attack) => [[attack.frame - 6, attack.frame, 3.8, 0.46, 6.4]],
  // [strength, x, y] of the kick in the lens on contact
  recoil: () => [0.65, 0.12, -1],
  // when blood gathers into a weapon and when it scatters
  material: {
    blade: (s, props) =>
      s.meleeTake ? held(s.f, [8, 13], null) : held(props.bodyClock ?? s.f, [8, 13], [62, 77]),
  },
  // the top view
  diagram: {
    sword: [1.82, 0.35],
    captions: [[0, '혈검 형성'], [20, '내려치기'], [22, '바닥 파편'], [30, '기상'], [75, '복귀']],
  },
  // frames to draw before the reader can press play
  warm: {
    samples: [9, 16, 20, 26, 48],
  },
  // marks it leaves, on the frame they appear
  impacts: ({ p, f, actor, form }, { emit, at, slamContact }) => {
    if (f !== p.cuts[2]) return;
    emit('shards', at(form?.caster ?? actor, slamContact.side, 0.045, slamContact.forward), 1.65);
  },
  // the simple body that stands in for her model
  stand: {
    pose: ({ p, f }, pose, { poses, blend }) => {
      const hit = p.attacks[0].frame;
      return f >= hit - 3 && f < p.cuts[2]
        ? blend(poses.overhead, poses.slam, ease((f - hit + 3) / 3))
        : pose;
    },
    sword: {
      shown: ({ f }) => f < 77,
      growth: (f) => (f < 9 ? 0 : 0.28 + 0.72 * ease((f - 9) / 6)),
      // how far the tip has sunk into the floor
      planted: ({ p, f }) => {
        const start = p.attacks[0].frame - 3;
        return f >= start && f < 36 ? ease((f - start) / 3) : null;
      },
    },
  },
  // ground debris: the frames the blade touches the floor, the size there, and whether it waits for the third cut
  debris: { frames: (attack) => [attack.frame], sizes: [1.25], waits: true },
  // [frame, size] of each splash off the blade
  splashes: (attack) => [[attack.frame, 1.36]],
  // blood streaming into the sword hand
  gathers: { from: 0, until: 20, flow: [1, 19], size: 0.98 },
  // which of the clips plays
  chooseTake: ({ p, motionEnd }) => (motionEnd <= p.attacks[0].cancel ? 0 : 1),
  // the lines it adds to the reach of its attack
  strokes: 'slam',
  // what it does in the live fight
  moves: {
    'melee.1': {
      name: '일반 공격 1타',
      does: ['commanded', 'chains', 'steers', 'melee', 'opensString', 'swordFollowsHand'],
      pull: 0.115,
      take: ({ linked }) => (linked ? 'melee.open' : 'melee.1'),
    },
  },
};
