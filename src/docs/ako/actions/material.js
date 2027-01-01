// How blood becomes a weapon and leaves it again, in frames of the action.
export const incomingRanged = (state) =>
  (state.initialStance ??
    state.mode.initialStance ??
    state.practice?.initialStance ??
    state.stance) === 'ranged';
export const swordId = 'hand-material';
export const held = (frame, assemble, release, id = swordId) => ({ frame, assemble, release, id });
export const mark = (name, id, birth, life, anchor, radius) => ({ name, id, birth, life, anchor, radius });
