import { definitionOf, traitsOf } from '/docs/ako/actions.f64238fd4158a7df.js';
import { blinkPose } from '/docs/ako/runtime/idle-clock.2ed274bdb79a6976.js';
import { selectAttack } from '/docs/ako/skilltakes/attack-clock.e29ce178fc9bc819.js';
import { selection } from '/docs/ako/performance/melee-clock.879e010468b7fa01.js';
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
  if (traitsOf(p.actionId).waitsForBlow) return blinkPose(f, mode.branch);
  const { takes, chooseTake, clipAt } = definitionOf(p.actionId);
  if (!takes) return null;
  const follow = traitsOf(p.actionId).answersBlow && counterPose(state);
  if (follow) return follow;
  const take = takes[chooseTake?.(state) ?? 0];
  return clipFrame(take, clipAt?.(state, take) ?? f);
}
