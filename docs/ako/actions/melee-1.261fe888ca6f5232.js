import { held } from '/docs/ako/actions/material.c4689841b38e2e60.js';

export const meleeHit1 = {
  id: 'melee.1',
  sheet: 21,
  traits: ['melee', 'swingsSword', 'leavesBlade', 'endsWithWink', 'shattersFloor', 'followsJet', 'framesAction', 'closeRange', 'warmsThirdCut'],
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
};
