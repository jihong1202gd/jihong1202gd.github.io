// Explicit ownership for local effects. Never dispose the template buffers of shared meshes.
const attachments = new WeakMap();
export function localMesh(owner, mesh) {
  let records = attachments.get(owner);
  if (!records) attachments.set(owner, (records = new Set()));
  records.add(mesh);
  return mesh;
}
export function releaseLocal(owner) {
  const items = attachments.get(owner);
  if (!items) return;
  attachments.delete(owner);
  const buffers = new Set(),
    materials = new Set();
  for (const item of items) {
    item.removeFromParent();
    if (item.isInstancedMesh) item.dispose();
    if (item.geometry) buffers.add(item.geometry);
    if (item.material) for (const m of [].concat(item.material)) materials.add(m);
  }
  for (const b of buffers) b.dispose();
  for (const m of materials) m.dispose();
  items.clear();
}
