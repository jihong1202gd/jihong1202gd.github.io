import { blinkPose } from '/docs/ako/runtime/idle-clock.43381ba273d0f3f3.js';
import { selectAttack } from '/docs/ako/skilltakes/attack-clock.b5755eb64c0f5337.js';
import { selection } from '/docs/ako/performance/melee-clock.a0d81aa5d61c325c.js';
import { counterPose } from '/docs/ako/runtime/attack-book.8c5f7b5e9a422608.js';

const takes = {
  counter: [{"label": "성공 타격", "first": 0, "last": 39, "origin": 0, "fps": 60, "clip": 4}, {"label": "미입력 복귀", "first": 39, "last": 107, "origin": 0, "fps": 60, "clip": 4}],
  expiry: [{"label": "A · 짜증", "first": 1, "last": 90, "origin": 1, "fps": 60, "clip": 5}, {"label": "B · 안도", "first": 91, "last": 180, "origin": 1, "fps": 60, "clip": 5}],
  intro: [{"label": "변주 · 오른발 내려찍기", "first": 0, "last": 84, "origin": 0, "fps": 60, "clip": 6}],
  resonance: [{"label": "공명 스킬", "first": 0, "last": 48, "origin": 0, "fps": 60, "clip": 7}],
  stance: [{"label": "강공격 · 태세 전환", "first": 0, "last": 48, "origin": 0, "fps": 60, "clip": 8}],
  'melee.1': [{"label": "불균형 내리찍기 · 30f에서 22쪽 연계", "first": 0, "last": 30, "origin": 0, "fps": 60, "clip": 9}, {"label": "불균형 내리찍기 · 미입력 복귀", "first": 0, "last": 120, "origin": 0, "fps": 60, "clip": 10}],
  'melee.2': [{"label": "원심력 대회전", "first": 0, "last": 126, "origin": 0, "fps": 60, "clip": 11}],
  'melee.3': [{"label": "근거리 3타 · 궤적 끌어올리기", "first": 0, "last": 132, "origin": 0, "fps": 60, "clip": 12}],
  'melee.4': [{"label": "근거리 4타 · 왕복 타격", "first": 0, "last": 132, "origin": 0, "fps": 60, "clip": 13}],
  'melee.5': [{"label": "근거리 5타 · 세 번 타격과 정돈", "first": 0, "last": 180, "origin": 0, "fps": 60, "clip": 14}],
  'ranged.12': [{"label": "원거리 1타 · 미입력", "first": 0, "last": 115, "origin": 0, "fps": 60, "clip": 15}, {"label": "원거리 1→2타 연계", "first": 0, "last": 145, "origin": 0, "fps": 60, "clip": 16}],
  'ranged.34': [{"label": "원거리 3타 · 미입력", "first": 0, "last": 165, "origin": 0, "fps": 60, "clip": 17}, {"label": "원거리 3→4타 연계", "first": 0, "last": 213, "origin": 0, "fps": 60, "clip": 18}],
  'ranged.5': [{"label": "원거리 5타 · 투척과 착지", "first": 0, "last": 165, "origin": 0, "fps": 60, "clip": 19}],
  liberation: [{"label": "공명 해방 · 콘티 카메라", "first": 0, "last": 150, "origin": 0, "fps": 60, "clip": 20}],
  'enhanced.12': [{"label": "강화 1→2타 연계", "first": 0, "last": 87, "origin": 0, "fps": 60, "clip": 21}, {"label": "강화 1타 단독", "first": 0, "last": 42, "origin": 0, "fps": 60, "clip": 22}],
  'enhanced.34': [{"label": "강화 3→4타 연계", "first": 0, "last": 103, "origin": 0, "fps": 60, "clip": 23}, {"label": "강화 3타 단독", "first": 0, "last": 51, "origin": 0, "fps": 60, "clip": 24}],
  'enhanced.5': [{"label": "강화 5타 · 개화와 인사", "first": 0, "last": 66, "origin": 0, "fps": 60, "clip": 25}],
  outro: [{"label": "반주 · 커트시와 퇴장 인사", "first": 0, "last": 100, "origin": 0, "fps": 60, "clip": 26}],
};

function clipFrame(take, frame) {
  frame = Math.max(take.first, Math.min(take.last, frame));
  return { clip: take.clip, frame, seconds: (frame - take.origin) / take.fps, label: take.label };
}

export function bodyFrameFor(state) {
  if (state.live && state.practiceClip?.label === 'idle') return state.practiceClip;
  const next = state.imported ?? selectAttack(state);
  if (next) return { ...next, frame: next.sourceFrame };
  const imported = state.meleeTake ?? selection(state);
  if (imported) return imported;
  if (state.motionCycle) throw Error('Unmapped rotation action ' + state.p.page);
  const { p, f, mode } = state;
  if (p.actionId === 'wait') return blinkPose(f, mode.branch);
  const options = takes[p.actionId];
  if (!options) return null;
  let frame = f;
  let take = options[0];
  switch (p.actionId) {
    case 'expiry':
      take = options[mode.branch ?? 0];
      frame += take.first;
      break;
    case 'counter':
      {
        const follow = counterPose(state);
        if (follow) return follow;
      }
      if (f > 39) {
        take = options[1];
        frame = 39 + ((f - 39) * (take.last - 39)) / (mode.end - 39);
      }
      break;
    case 'melee.1':
      take = state.motionEnd <= p.attacks[0].cancel ? options[0] : options[1];
      break;
    case 'ranged.12':
    case 'ranged.34':
      take = options[mode.n === 2 ? 1 : 0];
      break;
    case 'enhanced.12':
    case 'enhanced.34':
      take = options[mode.n === 2 ? 0 : 1];
      break;
  }
  return clipFrame(take, frame);
}
