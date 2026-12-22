import { blinkShotFrame } from '/docs/ako/geometry.e1a73757a156aaaa.js';

const takes = {
  14: [{"label": "A · 경멸", "first": 1, "last": 72, "origin": 1, "fps": 60, "clip": 3}, {"label": "B · 두려움", "first": 73, "last": 144, "origin": 1, "fps": 60, "clip": 3}],
  15: [{"label": "성공 타격", "first": 0, "last": 39, "origin": 0, "fps": 60, "clip": 4}, {"label": "미입력 복귀", "first": 39, "last": 107, "origin": 0, "fps": 60, "clip": 4}],
  16: [{"label": "A · 짜증", "first": 1, "last": 90, "origin": 1, "fps": 60, "clip": 5}, {"label": "B · 안도", "first": 91, "last": 180, "origin": 1, "fps": 60, "clip": 5}],
  18: [{"label": "변주 · 오른발 내려찍기", "first": 0, "last": 84, "origin": 0, "fps": 60, "clip": 6}],
  19: [{"label": "공명 스킬", "first": 0, "last": 48, "origin": 0, "fps": 60, "clip": 7}],
  20: [{"label": "강공격 · 태세 전환", "first": 0, "last": 48, "origin": 0, "fps": 60, "clip": 8}],
  21: [{"label": "불균형 내리찍기 · 30f에서 22쪽 연계", "first": 0, "last": 30, "origin": 0, "fps": 60, "clip": 9}, {"label": "불균형 내리찍기 · 미입력 복귀", "first": 0, "last": 120, "origin": 0, "fps": 60, "clip": 10}],
  22: [{"label": "원심력 대회전", "first": 0, "last": 126, "origin": 0, "fps": 60, "clip": 11}],
  23: [{"label": "근거리 3타 · 궤적 끌어올리기", "first": 0, "last": 132, "origin": 0, "fps": 60, "clip": 12}],
  24: [{"label": "근거리 4타 · 왕복 타격", "first": 0, "last": 132, "origin": 0, "fps": 60, "clip": 13}],
  25: [{"label": "근거리 5타 · 세 번 타격과 정돈", "first": 0, "last": 180, "origin": 0, "fps": 60, "clip": 14}],
  26: [{"label": "원거리 1타 · 미입력", "first": 0, "last": 115, "origin": 0, "fps": 60, "clip": 15}, {"label": "원거리 1→2타 연계", "first": 0, "last": 145, "origin": 0, "fps": 60, "clip": 16}],
  27: [{"label": "원거리 3타 · 미입력", "first": 0, "last": 165, "origin": 0, "fps": 60, "clip": 17}, {"label": "원거리 3→4타 연계", "first": 0, "last": 213, "origin": 0, "fps": 60, "clip": 18}],
  28: [{"label": "원거리 5타 · 투척과 착지", "first": 0, "last": 165, "origin": 0, "fps": 60, "clip": 19}],
  29: [{"label": "공명 해방 · 콘티 카메라", "first": 0, "last": 150, "origin": 0, "fps": 60, "clip": 20}],
  30: [{"label": "강화 1→2타 연계", "first": 0, "last": 87, "origin": 0, "fps": 60, "clip": 21}, {"label": "강화 1타 단독", "first": 0, "last": 42, "origin": 0, "fps": 60, "clip": 22}],
  31: [{"label": "강화 3→4타 연계", "first": 0, "last": 103, "origin": 0, "fps": 60, "clip": 23}, {"label": "강화 3타 단독", "first": 0, "last": 51, "origin": 0, "fps": 60, "clip": 24}],
  32: [{"label": "강화 5타 · 개화와 인사", "first": 0, "last": 66, "origin": 0, "fps": 60, "clip": 25}],
  33: [{"label": "반주 · 커트시와 퇴장 인사", "first": 0, "last": 100, "origin": 0, "fps": 60, "clip": 26}],
  8: [{"label": "근거리 출전 사이클", "first": 0, "last": 845, "origin": 0, "fps": 60, "clip": 27}, {"label": "원거리 출전 사이클", "first": 0, "last": 903, "origin": 0, "fps": 60, "clip": 28}],
};

const cycleFrames = {
  melee: [[0, 0], [25, 25], [27, 27], [54, 54], [69, 75], [95, 112], [122, 169], [132, 179], [153, 200], [162, 209], [189, 236], [198, 245], [219, 266], [228, 275], [255, 302], [261, 308], [279, 326], [288, 357], [438, 507], [466, 535], [506, 575], [516, 585], [546, 615], [589, 658], [610, 679], [643, 712], [676, 745], [776, 845]],
  ranged: [[0, 0], [25, 25], [27, 27], [54, 54], [69, 75], [95, 112], [122, 160], [132, 170], [152, 190], [162, 200], [201, 261], [210, 270], [249, 309], [258, 333], [273, 348], [324, 399], [328, 403], [330, 415], [480, 565], [508, 593], [548, 633], [558, 643], [588, 673], [631, 716], [652, 737], [685, 770], [718, 803], [818, 903]],
};

function interpolateFrame(anchors, frame) {
  const index = anchors.findIndex(([at]) => at >= frame);
  if (index < 0) return anchors.at(-1)[1];
  if (index === 0) return anchors[0][1];
  const [from, first] = anchors[index - 1];
  const [to, last] = anchors[index];
  return first + (last - first) * (frame - from) / (to - from);
}

function clipFrame(take, frame) {
  frame = Math.max(take.first, Math.min(take.last, frame));
  return { clip: take.clip, frame, seconds: (frame - take.origin) / take.fps, label: take.label };
}

export function bodyFrameFor(state) {
  const {p, f, mode, motionCycle, cycleFrame} = state;
  if (motionCycle) {
    const cycle = takes[8][motionCycle === 'melee' ? 0 : 1];
    return clipFrame(cycle, interpolateFrame(cycleFrames[motionCycle], cycleFrame));
  }
  const options = takes[p.page];
  if (!options) return null;
  let frame = f;
  let take = options[0];
  switch (p.page) {
    case 14:
    case 16:
      take = options[mode.branch ?? 0];
      frame += take.first;
      break;
    case 15:
      if (state.counter?.part === 'melee') return clipFrame(takes[23][0], f - p.attacks[0].cancel);
      if (state.counter?.part === 'ranged') {
        const start = p.attacks[0].cancel;
        const release = 87; // left-hand repeat of the ranged throw
        return clipFrame(takes[27][1], interpolateFrame([
          [start, 48], [blinkShotFrame, release], [blinkShotFrame + 12, release + 12],
          [mode.end, release + mode.end - blinkShotFrame],
        ], f));
      }
      if (f > 39) {
        take = options[1];
        frame = 39 + (f - 39) * (take.last - 39) / (mode.end - 39);
      }
      break;
    case 21:
      take = state.motionEnd <= p.attacks[0].cancel ? options[0] : options[1];
      break;
    case 26:
    case 27:
      take = options[mode.n === 2 ? 1 : 0];
      break;
    case 30:
    case 31:
      take = options[mode.n === 2 ? 0 : 1];
      break;
  }
  return clipFrame(take, frame);
}
