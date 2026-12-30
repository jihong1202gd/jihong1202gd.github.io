// Only a direct link to the cycle needs all of its first-play assets.
// Other chapters request the assets for their own route when they open.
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
const assetId = (key) =>
  key
    .slice(key.lastIndexOf('/') + 1)
    .replace(/(?:-[a-f0-9]{16})?\.(?:glb|json|bin|png)(?:\.gz)?$/i, '');

export function orderedPaths(files) {
  if (globalThis.location?.hash !== '#slide-p2-c') return [];
  const paths = new Map(Object.keys(files).map(path => [assetId(path), path]));
  return firstCycle.map(id => paths.get(id)).filter(Boolean);
}
export function cycleReadiness() {
  const remaining = new Set(firstCycle);
  return (path) => remaining.delete(assetId(path)) && remaining.size === 0;
}
