// Transfer size is the compressed length in byte-catalog.js. Only rank the
// animation assets here. The current reader's explicit requests bypass hints.
export const SMALL_TRANSFER_BYTES = 1024 * 1024;

// Logical IDs survive a revision of the hashed filenames. At the same page,
// play the default sequence first, then the ranged tab and selectable endings.
// The order is checked against the actual route plans in the release tests.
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
const firstUse = [
  ...firstCycle,
  'v67-ranged-1-2',
  'v67-ranged-3-4',
  'v67-ranged-5',
  'BloodSonicRing',
  'BloodOrbIdle',
  'BloodOrbThrown',
  'BloodOrbBomb',
  // Non-cycle entries and distinct Blink counters
  'idle-near-acting',
  'idle-far-acting',
  'blink-entry',
  'blink-counter',
  'blink-recovery',
  'BloodBlinkVeil',
  'm64-melee-1-finish',
  'v67-stance-to-far',
  'v67-stance-to-near',
  'v67-ranged-1',
  'v67-ranged-3',
];
const rank = new Map(firstUse.map((name, i) => [name, i]));
const assetId = (key) =>
  key
    .slice(key.lastIndexOf('/') + 1)
    .replace(/(?:-[a-f0-9]{16})?\.(?:glb|json|bin|png)(?:\.gz)?$/i, '');

// Keep catalog-only legacy models available on demand without transferring
// them on every visit. New files are stable at the end of their size class.
const unused = new Set([
  'idle-near',
  'intro',
  'resonance',
  'stance',
  'melee-1-chain',
  'melee-1-finish',
  'melee-2',
  'melee-3',
  'melee-4',
  'melee-5',
  'ranged-1',
  'ranged-1-2',
  'ranged-3',
  'ranged-3-4',
  'ranged-5',
  'liberation',
  'enhanced-1-2',
  'enhanced-1',
  'enhanced-3-4',
  'enhanced-3',
  'enhanced-5',
  'outro',
  'BloodClaws',
  'FelineAura',
  'ThornTether',
  'DrillSpiral',
  'BloodFloorLink',
  'BloodBloom',
  'BlinkEnclosure',
  'BloodCrossCut',
  'BloodOrb',
  'ClawTrails',
]);

export function orderedAkoPaths(files, smallLimit = SMALL_TRANSFER_BYTES) {
  const queue = [];
  for (const [path, [bytes]] of Object.entries(files)) {
    const name = assetId(path);
    if (unused.has(name)) continue;
    queue.push({
      path,
      priority: bytes > smallLimit ? bytes : 0,
      order: rank.get(name) ?? rank.size,
    });
  }
  return queue
    .sort((a, b) => b.priority - a.priority || a.order - b.order)
    .map((entry) => entry.path);
}

export function cycleReadiness() {
  const remaining = new Set(firstCycle);
  return (path) => remaining.delete(assetId(path)) && remaining.size === 0;
}

export { orderedAkoPaths as orderedPaths };
