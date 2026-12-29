export const FIRE = 26;
export const recoil = (f) => {
  const d = Math.max(0, Math.min(15, f - 26));
  return (
    (-3 / 9.5) * (d < 7 ? (d * d) / 14 : d < 11 ? d - 3.5 : 7.5 + (d - 11) - (d - 11) ** 2 / 8)
  );
};
