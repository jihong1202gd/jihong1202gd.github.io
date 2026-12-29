export const HIT = 25,
  JUMP = 54,
  LAND = 69,
  TOP = 1.82,
  foe = [0, 1.4],
  caneOn = (f) => {
    const t = Math.max(0, Math.min(1, (f - 7.5) / 4));
    return t * t * (3 - 2 * t);
  };
