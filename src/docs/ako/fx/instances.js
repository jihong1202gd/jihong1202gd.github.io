// Spawns are dense and reset to index zero every paint. Grow a single
// pending range instead of issuing an update for each particle.
export function dirtyInstances(mesh) {
  const a = mesh.instanceMatrix,
    ranges = a.updateRanges;
  if (mesh.count === 1 || !ranges.length) {
    a.clearUpdateRanges();
    a.addUpdateRange(0, mesh.count * 16);
    a.needsUpdate = true;
  } else ranges[0].count = mesh.count * 16;
}
