// Transfer size is the compressed length in byte-catalog.js. Only rank the
// animation assets here. The current reader's explicit requests bypass hints.
export const SMALL_TRANSFER_BYTES = 1024 * 1024;

// Logical IDs survive a revision of the hashed filenames. At the same page,
// play the default sequence first, then the ranged tab and selectable endings.
// The order is checked against the actual route plans in the release tests.
const firstCycle = [
  // 08, shared character and both cycles
  'ako-body', 'TripoFlux', 'TripoMelee', 'TripoSuite',
  'cycle-melee', 'SwapEntry', 'BloodStepImpact', 'AkoParasol',
  'BloodHeart', 'BloodOrbPressure', 'BloodBeam', 'BloodGather', 'BloodMuzzleFlash',
  'BloodDroplet', 'BloodLiquidTrail', 'BloodFingerSmoke', 'BloodSword', 'blood-slash',
  'BloodCrystals', 'BloodWhip', 'blood-impact', 'blood-geyser', 'Candelabrum',
  'CandleFlame', 'BloodAura', 'BloodRupture', 'BloodPool', 'BloodClaws', 'FelineAura',
  'ThornTether', 'Boulder', 'BloodDrill', 'DrillSpiral', 'BloodSonicRing',
  'BloodFloorLink', 'BloodRose', 'RoseThornSpiral', 'BloodBloom', 'BloodPetalBurst', 'BloodFade'
];
const firstUse = [
  ...firstCycle,
  'cycle-ranged', 'BloodOrbIdle', 'BloodOrbThrown', 'BloodOrbBomb',
  'melee-1-finish', 'melee-1-chain', 'melee-2', 'melee-3', 'melee-4', 'melee-5',
  'ranged-1', 'ranged-1-2', 'ranged-3', 'ranged-3-4', 'ranged-5',
  // 11 and the practice immediately after it
  'idle-near', 'idle-near-acting', 'idle-far-acting',
  'blink-entry', 'blink-counter', 'blink-recovery', 'BloodBlinkVeil',
  // Individual takes, distinct from their appearance in the cycle clips
  'intro', 'resonance', 'stance', 'liberation', 'enhanced-1-2', 'enhanced-1',
  'enhanced-3-4', 'enhanced-3', 'enhanced-5', 'outro'
];
const rank = new Map(firstUse.map((name, i) => [name, i]));
const assetId = key => key.slice(key.lastIndexOf('/') + 1)
  .replace(/(?:-[a-f0-9]{16})?\.(?:glb|json|png)(?:\.gz)?$/i, '');

// Keep catalog-only legacy models available on demand without transferring
// them on every visit. New files are stable at the end of their size class.
const unused = new Set(['BlinkEnclosure', 'BloodCrossCut', 'BloodOrb', 'ClawTrails']);

export function orderedAkoPaths(files, smallLimit = SMALL_TRANSFER_BYTES) {
  const queue = [];
  for (const [path, [bytes]] of Object.entries(files)) {
    const name = assetId(path);
    if (unused.has(name)) continue;
    queue.push({path, priority: bytes > smallLimit ? bytes : 0,
      order: rank.get(name) ?? rank.size});
  }
  return queue.sort((a, b) => b.priority - a.priority || a.order - b.order)
    .map(entry => entry.path);
}

export function cycleReadiness() {
  const remaining = new Set(firstCycle);
  return path => remaining.delete(assetId(path)) && remaining.size === 0;
}

export { orderedAkoPaths as orderedPaths };
