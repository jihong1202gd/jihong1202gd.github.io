import { follows } from '/docs/ako/actions.c9deae948f76b599.js';
import {
  frameAction,
  actionById,
  actionByPage,
  motionName,
} from '/docs/ako/runtime/attack-book.1bb9b67636a31f1b.js';
// Keep authored timing independent of the current combat contact table.
export const keys = ['melee-1-chain', 'melee-1-finish', 'melee-2', 'melee-3', 'melee-4', 'melee-5'];
export const variant = (id) => 'm64-' + id;
export const combatId = (id, name) =>
  actionById(id)?.family === 'melee' ? motionName(id, name) : name;
const spans = [
  null,
  [[9, 111]],
  [[0, 81]],
  [[0, 52]],
  [
    [0, 3],
    [48, 89],
  ],
  [[4, 99]],
];
export function active(s) {
  return actionByPage(s?.p?.page)?.family === 'melee' && !!frameAction(s);
}
export function selection(s) {
  if (actionByPage(s?.p?.page)?.family !== 'melee') return null;
  const a = frameAction(s);
  if (!a) return null;
  const { clip, frame, seconds, chain, row } = a,
    hit = row.hit;
  return {
    clip,
    seconds,
    frame,
    label: '근거리 일반공격 ' + hit + '타',
    hit,
    chain,
    blade: spans[hit].some(([l, r]) => l <= frame && frame <= r),
    finish: row.end,
  };
}
export function poseState(s) {
  if (!s || s.meleeTake) return s;
  const take = selection(s);
  if (!take) return s;
  const handoff = follows(s.p.actionId, s.motionFrom?.p.actionId) && take.hit > 1;
  return { ...s, meleeTake: take, ...(handoff ? { motionFrom: null, poseBlend: 1 } : {}) };
}
