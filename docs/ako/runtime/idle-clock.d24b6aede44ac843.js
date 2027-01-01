import { moveDoes } from '/docs/ako/moves.c350cd148c79944a.js';
import { traitsOf } from '/docs/ako/actions.c9deae948f76b599.js';
import { slotsById } from '/docs/ako/runtime/motion-plan.e5311462717fba23.js';
// One source per stance. Stage offsets and the clip clock are shared by both readers.
const sequences = [
  {
    id: 'idle-near-acting',
    lengths: [60, 120, 120],
    labels: ['근거리 기본 대기', '근거리 색적', '근거리 안도'],
  },
  {
    id: 'idle-far-acting',
    lengths: [60, 60, 120],
    labels: ['원거리 기본 대기', '원거리 먼지떨이', '원거리 옷매무새'],
  },
];
export const idleDurations = sequences.map((x) => x.lengths);
export function idlePose(side, stage, tick) {
  const { id, lengths, labels } = sequences[side];
  const local = Math.max(0, Math.min(lengths[stage] - 1, tick));
  const frame = local + (stage ? lengths[0] : 0) + (stage === 2 ? lengths[1] : 0);
  return { clip: slotsById(id), label: labels[stage], frame, seconds: frame / 60 };
}
export const idleNames = sequences.map((s) => s.id);
export const PRE = 24,
  LEN = 108;
export const part = (f) => (f < LEN ? 0 : 1);
export const since = (f) => f - part(f) * LEN - PRE;
const smooth = (x) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
export const reveal = (f) => (f < 20 ? 1 - smooth((f - 5) / 3.5) : smooth((f - 31) / 6));
export function blinkPose(frame, branch = 0) {
  const index = branch === 1 ? 1 : 0;
  const key = PRE + index * LEN + Math.max(0, Math.min(72, frame));
  return {
    clip: slotsById('blink-entry'),
    label: index ? 'B · 두려움' : 'A · 경멸',
    frame: key,
    seconds: key / 60,
  };
}
export function isWaiting(s) {
  if (!traitsOf(s.p.actionId).waitsForBlow || s.blink?.success) return false;
  if (s.live) return moveDoes((s.live.combat.motion ?? s.live.combat.outgoing)?.id).waits;
  return !s.practice || s.practice.action === 'blink';
}
