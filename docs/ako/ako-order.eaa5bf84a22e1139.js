// What the first cycle plays, in the order it plays. This list does not know
// who is asking: the index and a direct link to the cycle fetch it ahead, and
// other chapters request the assets for their own route when they open.
const firstCycle = [
  // 08, shared character and both cycles
  'ako-body',
  'TripoFlux',
  'TripoMelee',
  'TripoSuite',
  'v67-intro',
  'v67-resonance',
  'm64-melee-1-chain',
  'm64-melee-2',
  'm64-melee-3',
  'm64-melee-4',
  'm64-melee-5',
  'v67-liberation',
  'v68-enhanced',
  'v67-outro',
  'SwapEntry',
  'BloodStepImpact',
  'AkoParasol',
  'BloodHeart',
  'BloodOrbPressure',
  'BloodBeam',
  'BloodGather',
  'BloodMuzzleFlash',
  'BloodDroplet',
  'BloodLiquidTrail',
  'BloodFingerSmoke',
  'BloodSword',
  'blood-slash',
  'BloodCrystals',
  'BloodWhip',
  'blood-impact',
  'blood-geyser',
  'Candelabrum',
  'CandleFlame',
  'BloodAura',
  'BloodRupture',
  'BloodPool',
  'Boulder',
  'BloodDrill',
  'BloodRose',
  'RoseThornSpiral',
  'BloodPetalBurst',
  'BloodFade',
];
// What the practice page needs on top of that, in the order its stage asks.
const practice = [
  'idle-near-acting',
  'idle-far-acting',
  'v67-stance-to-near',
  'v67-stance-to-far',
  'm64-melee-1-finish',
  'v67-ranged-1',
  'v67-ranged-1-2',
  'v67-ranged-3',
  'v67-ranged-3-4',
  'v67-ranged-5',
  'blink-entry',
  'blink-counter',
  'blink-recovery',
  'BloodOrbIdle',
  'BloodSonicRing',
  'BloodOrbThrown',
  'BloodBlinkVeil',
];
// Its document and its code, for the same reason.
export const practicePage = ['/ako-combat.html', '/docs/ako/solo/start.f23f3f57dc08f33f.js'];
const assetId = (key) =>
  key
    .slice(key.lastIndexOf('/') + 1)
    .replace(/(?:-[a-f0-9]{16})?\.(?:glb|json|bin|png)(?:\.gz)?$/i, '');

function pick(files, ids) {
  const paths = new Map(Object.keys(files).map(path => [assetId(path), path]));
  return ids.map(id => paths.get(id)).filter(Boolean);
}
export const orderedPaths = (files) => pick(files, firstCycle);
export const practicePaths = (files) => pick(files, practice);
export function cycleReadiness() {
  const remaining = new Set(firstCycle);
  return (path) => remaining.delete(assetId(path)) && remaining.size === 0;
}
