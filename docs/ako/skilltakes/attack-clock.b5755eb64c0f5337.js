import { follows } from '/docs/ako/actions.2714b64e72026e1c.js';
import { frameAction, actionById, motionName } from '/docs/ako/runtime/attack-book.8c5f7b5e9a422608.js';
import { A, B } from '/docs/ako/skilltakes/sk5.e3c8d58c42c0f434.js';

export function attackId(id, name, stance = 'melee', frame = 0, entry) {
  const row = actionById(id);
  if (!row || row.family === 'melee') return null;
  // Older recorded packets may predate initialStance.
  const initial =
    entry ??
    (row.reverse && frame >= row.switch ? (stance === 'melee' ? 'ranged' : 'melee') : stance);
  return motionName(id, name, initial);
}
export function selectAttack(s) {
  const a = frameAction(s);
  if (!a || a.row.family === 'melee') return null;
  const { row, clip, frame, sourceFrame, seconds, other, chain } = a;
  if (row.sequence) {
    const seq = row.sequence;
    return {
      kind: row.kind,
      clip,
      label: row.id,
      frame,
      step: row.hit,
      chain,
      sourceFrame,
      seconds,
      takeFrame: seq.at + frame,
      bodyFrame: Math.round(seconds * 60),
      release: Math.max(0, frame - seq.active),
    };
  }
  if (row.family === 'ranged')
    return {
      kind: row.kind,
      clip,
      sourceFrame,
      seconds,
      label: '원거리 일반공격 ' + row.hit + '타',
      hit: row.hit,
      chain,
      frame,
    };
  return {
    kind: row.kind,
    clip,
    label: row.id,
    frame,
    sourceFrame,
    seconds,
    takeFrame: frame + (row.reverse ? (other ? B : A) : 0),
  };
}
export function withAttack(s) {
  if (s?.imported) return s;
  const imported = selectAttack(s);
  if (!imported) return s;
  // Adjacent stages are already contiguous within the same animated performance.
  const seamless =
    imported.kind === 'sk6' && follows(s.p.actionId, s.motionFrom?.p.actionId);
  return { ...s, imported, ...(seamless ? { motionFrom: null, poseBlend: 1 } : {}) };
}
