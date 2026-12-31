// Preparation draws sample poses so that no program, mesh or texture is new when
// the reader plays. Each of those is prepared once, by the first object that
// brings it. An object made only of prepared parts has nothing left to prepare,
// and the skinned body alone costs as much as everything else together.
export class FirstDraws {
  #seen = new Set();
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
  }
  // Leaves only what is new visible to the cameras. `sketch` is for the floor's
  // reflection, which needs new drawing states alone. `full` is for the picture,
  // which also uploads meshes and textures. `restore` undoes both.
  only() {
    const nodes = [],
      lights = {},
      ranges = new Map(),
      whole = new Set(),
      uploads = [];
    this.scene.traverseVisible((node) => {
      if (node.isLight)
        lights[node.type + !!node.castShadow] = (lights[node.type + !!node.castShadow] ?? 0) + 1;
      else if (node.isMesh || node.isLine || node.isPoints || node.isSprite) nodes.push(node);
    });
    // A different set of lights gives every lit material another program.
    const lit = JSON.stringify(lights),
      skipped = [];
    for (const node of nodes) {
      const fresh = this.#parts(node, lit).filter((part) => !this.#seen.has(part));
      for (const part of fresh) this.#seen.add(part);
      if (fresh.length) {
        if (!fresh.some((part) => part.startsWith('draw'))) uploads.push([node, node.layers.mask]);
        // A pipeline needs any one primitive. Only a new mesh is drawn whole,
        // and material groups need their own ranges.
        const { geometry } = node;
        if (!geometry || (geometry.groups.length && Array.isArray(node.material))) continue;
        if (fresh.some((part) => part.startsWith('mesh '))) whole.add(geometry);
        ranges.set(geometry, geometry.drawRange);
        continue;
      }
      skipped.push([node, node.layers.mask]);
      node.layers.mask = 0;
    }
    const brief = (keep) => {
      for (const [geometry, range] of ranges)
        geometry.drawRange = keep.has(geometry)
          ? range
          : { start: range.start, count: Math.min(range.count, 3) };
    };
    return {
      sketch() {
        brief(new Set());
        for (const [node] of uploads) node.layers.mask = 0;
      },
      full() {
        brief(whole);
        for (const [node, mask] of uploads) node.layers.mask = mask;
      },
      restore() {
        for (const [node, mask] of [...skipped, ...uploads]) node.layers.mask = mask;
        for (const [geometry, range] of ranges) geometry.drawRange = range;
      },
    };
  }
  // The driver builds one pipeline per program, blend and depth state, vertex
  // layout and kind of primitive. Meshes and textures are uploaded on their own.
  #parts(node, lit) {
    const geometry = node.geometry,
      parts = ['mesh ' + geometry?.id];
    const layout = Object.entries(geometry?.attributes ?? {})
      .map(
        ([name, a]) =>
          name + a.itemSize + a.normalized + (a.array ?? a.data?.array)?.constructor.name
      )
      .sort()
      .join();
    const kind = [
      node.type,
      node.isSkinnedMesh ? 'skin' : '',
      node.castShadow,
      node.receiveShadow,
      !!geometry?.index,
      layout,
      lit,
    ].join('|');
    for (const m of [].concat(node.material)) {
      if (!m) continue;
      const known = this.renderer.properties.get(m).programs;
      const programs = known?.size
        ? [...known.values()]
            .map((p) => p.id)
            .sort()
            .join()
        : 'material' + m.id;
      parts.push(
        [
          'draw',
          kind,
          programs,
          m.side,
          m.transparent,
          m.blending,
          m.blendSrc,
          m.blendDst,
          m.blendEquation,
          m.premultipliedAlpha,
          m.depthWrite,
          m.depthTest,
          m.depthFunc,
          m.colorWrite,
          m.alphaToCoverage,
          m.polygonOffset,
          m.stencilWrite,
          m.wireframe,
          m.visible,
        ].join('|')
      );
      for (const value of [
        ...Object.values(m),
        ...Object.values(m.uniforms ?? {}).map((u) => u?.value),
      ])
        if (value?.isTexture) parts.push('picture ' + value.id + ' ' + value.version);
    }
    return parts;
  }
}
