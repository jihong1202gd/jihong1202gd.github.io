import { BufferAttribute } from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';

// Shaders read every vertex input as a float. Where a model stores plain
// integers (bone numbers), Direct3D translates the shader once more at its first
// draw, about 75 ms for each program of the body. Floats need no second pass.
export function floatAttributes(model) {
  const converted = new Map();
  model.scene?.traverse(({ geometry }) => {
    for (const [name, source] of Object.entries(geometry?.attributes ?? {})) {
      if (
        source.normalized ||
        source.isInterleavedBufferAttribute ||
        source.array instanceof Float32Array
      )
        continue;
      // Meshes that shared one buffer keep sharing it.
      if (!converted.has(source))
        converted.set(
          source,
          new BufferAttribute(Float32Array.from(source.array), source.itemSize)
        );
      geometry.setAttribute(name, converted.get(source));
    }
  });
  return model;
}
