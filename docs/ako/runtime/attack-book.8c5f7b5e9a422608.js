// Resolve IDs through the motion registry. No numbered slots or hit times here.
import { slotsById } from '/docs/ako/runtime/motion-plan.e5311462717fba23.js';
import { counterOrigins } from '/docs/ako/runtime/replies.41e9b95ddf87e8b0.js';
import { records } from '/docs/ako/runtime/action-records.61640811ba80f0cf.js';
const byPage = new Map(),
  byId = new Map();
for (const a of records) {
  const key = Object.freeze({
    ...a,
    clip: slotsById(a.primary),
    joined: a.linked ? slotsById(a.linked) : null,
    other: a.reverse ? slotsById(a.reverse) : null,
  });
  byId.set(a.id, key);
  if (!byPage.has(a.page)) byPage.set(a.page, key);
}
// The skill keeps its own movement, contact volume and branch window.
export const actionById = (id) => byId.get(counterOrigins[id] ?? id);
export function counterPose(state) {
  const { p, counter } = state;
  const id = 'counter.' + counter?.part;
  if (!Object.hasOwn(counterOrigins, id)) return;
  const row = actionById(id),
    f = Math.min(row.end, Math.max(0, state.f - p.attacks[0].cancel));
  return {
    clip: row.clip,
    seconds: f / 60,
    frame: f,
    label: row.family === 'ranged' ? '원거리 회피 반격 · 3타' : '근거리 회피 반격 · 3타',
    reply: row.family,
  };
}
export function sourceKey(row, frame) {
  const seq = row?.sequence;
  if (!seq) return frame;
  const f = Math.max(0, Math.min(row.end, frame));
  return seq.tail != null && f > seq.active ? seq.tail + f - seq.active : seq.at + f;
}
export const actionByPage = (page) => byPage.get(page);
export function motionName(id, fallback, initial = 'melee') {
  const row = actionById(id);
  if (!row) return fallback;
  if (row.reverse && initial === 'ranged') return row.reverse;
  return row.linked && fallback === row.linkKey ? row.linked : row.primary;
}
// Entry state survives a mode change and a residual attack after a swap.
export function frameAction(s) {
  if (!s?.p || (s.practice && !s.live && !s.practice.fourth)) return;
  const first = byPage.get(s.p.page),
    play = s.live && s.practiceClip;
  if (!first || (s.live && (!play || actionById(play.label)?.page !== first.page))) return;
  const t = Math.max(0, s.f);
  const split = s.p.attacks?.[0]?.cancel ?? first.cancel;
  const paired = first.joined != null;
  const melee = first.family === 'melee';
  const chain =
    paired &&
    (play
      ? first.sequence
        ? play.variant === first.linkKey || play.label === first.next
        : play.clip === first.joined
      : melee
        ? s.motionEnd <= split
        : s.mode?.n === 2);
  const other =
    first.reverse != null &&
    (play ? play.clip === first.other : (s.mode?.initialStance ?? s.initialStance) === 'ranged');
  const clip = other ? first.other : chain ? first.joined : first.clip;
  const next = chain && !melee ? byId.get(first.next) : null;
  const end = next ? split + next.end : chain ? split : first.end;
  const sourceFrame = Math.max(0, Math.min(end, play && next ? play.frame : t));
  const row = next && sourceFrame >= split ? next : first;
  const frame = sourceFrame - (row === first ? 0 : split);
  const sample = row.sequence ? sourceKey(row, frame) : sourceFrame;
  return { row, other, chain, clip, frame, sourceFrame, seconds: sample / 60 };
}
