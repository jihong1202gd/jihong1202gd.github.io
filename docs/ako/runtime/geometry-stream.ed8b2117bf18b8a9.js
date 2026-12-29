import {
  BufferGeometry,
  BufferAttribute,
  DynamicDrawUsage,
} from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';

// A stream belongs to one drawable. Keep its exact vertex count for diagrams,
// picking and culling. Geometry disposal also frees VAOs when topology changes.
export function updateGeometry(mesh, { points, positions, colors, uv, indices }) {
  const layout = { position: [3, positions, points ? points.length * 3 : positions.length] };
  if (colors) layout.color = [3, colors, colors.length];
  if (uv) layout.uv = [2, uv, uv.length];
  const fields = Object.entries(layout);
  let g = mesh.geometry;
  const matches =
    Object.keys(g.attributes).length === fields.length &&
    fields.every(
      ([name, [size, , n]]) =>
        g.attributes[name]?.itemSize === size && g.attributes[name].array.length === n
    ) &&
    (indices ? g.index?.count === indices.length : !g.index);
  if (!matches) {
    g.dispose();
    g = mesh.geometry = new BufferGeometry();
    for (const [key, [size, , n]] of fields) {
      g.setAttribute(
        key,
        new BufferAttribute(new Float32Array(n), size).setUsage(DynamicDrawUsage)
      );
    }
    if (indices) {
      g.setIndex(indices);
      g.index.setUsage(DynamicDrawUsage);
    }
  } else if (indices) {
    g.index.array.set(indices);
    g.index.needsUpdate = true;
  }
  for (const [key, [, data]] of fields) {
    const attr = g.attributes[key];
    if (data) attr.array.set(data);
    else
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        attr.setXYZ(i, p.x, p.y, p.z ?? 0);
      }
    attr.needsUpdate = true;
  }
  g.boundingBox = g.boundingSphere = null;
  return g;
}
