import { definitionOf } from '/docs/ako/actions.4e2439afa1e7c65c.js';
import { blinkPose } from '/docs/ako/runtime/idle-clock.43381ba273d0f3f3.js';
import { selectAttack } from '/docs/ako/skilltakes/attack-clock.56dbdba55ac6dd56.js';
import { selection } from '/docs/ako/performance/melee-clock.295ba73015701d58.js';
import { counterPose } from '/docs/ako/runtime/attack-book.8c5f7b5e9a422608.js';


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
  const options = definitionOf(p.actionId).takes;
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
