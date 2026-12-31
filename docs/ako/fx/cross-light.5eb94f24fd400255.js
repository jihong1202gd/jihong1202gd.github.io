// The four-pointed glint of a contact, one instance per glint.
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';

export function crossLight(count) {
  const g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute([0, 0, 0, 0.28, 1, 0, 1, 0, 0, 0.28, -1, 0], 3)
  );
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const star = new T.InstancedMesh(
    g,
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      toneMapped: false,
      fog: false,
    }),
    count
  );
  star.frustumCulled = false;
  star.renderOrder = 30;
  return star;
}
