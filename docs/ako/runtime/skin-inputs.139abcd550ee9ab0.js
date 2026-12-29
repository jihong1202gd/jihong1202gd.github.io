import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
// The loader shares each immutable set of relative deltas across actors.
// Skip only identically zero relative targets. Never trim a nonzero morph.
const inspected = new WeakSet();
export function trimSkin(mesh) {
  const g = mesh.geometry;
  if (!g.morphTargetsRelative || inspected.has(g)) return;
  inspected.add(g);
  const empty = (a) => !a.isInterleavedBufferAttribute && a.array.every((n) => n === 0);
  if (Object.values(g.morphAttributes).every((group) => group.every(empty))) g.morphAttributes = {};
}
// An opaque white texel is a neutral multiplier. This lets untextured
// double-sided cloth share the existing textured program on this actor.
export function plainMap(model) {
  const mats = new Set();
  model.traverse((o) => {
    if (o.isSkinnedMesh)
      for (const m of [].concat(o.material))
        if (
          m.isMeshStandardMaterial &&
          !m.map &&
          m.side === T.DoubleSide &&
          o.geometry.attributes.uv
        )
          mats.add(m);
  });
  if (!mats.size) return () => {};
  const white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  white.colorSpace = T.SRGBColorSpace;
  white.needsUpdate = true;
  for (const m of mats) {
    m.map = white;
    m.needsUpdate = true;
  }
  return () => {
    for (const m of mats)
      if (m.map === white) {
        m.map = null;
        m.needsUpdate = true;
      }
    white.dispose();
  };
}
