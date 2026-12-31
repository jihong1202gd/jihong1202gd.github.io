// Representative local frames for first-use programs in either full rotation.
// Nothing here advances the route or submits a bitmap to the document.
const entryPoses = new Map([
  ['intro', [4, 6]],
  ['resonance', [3]],
  ['melee.4', [5]],
  ['enhanced.12', [38]],
  ['outro', [75]],
]);

export class NativeWarmup {
  constructor(view, valid, drain) {
    this.view = view;
    this.valid = valid;
    this.drain = drain;
  }
  async prepare(batch) {
    const { renderer, passes } = this.view;
    // Before submitting each full pass, give in-flight input and the next
    // page paint priority. The channel wakes even during continuous scrolling.
    for (const { state, read, impacts } of batch) {
      if (!entryPoses.get(state.p.actionId)?.includes(state.f)) continue;
      if (!this.valid()) return;
      await this.view.canvas.turn();
      if (!this.valid()) return;
      this.view.paint(state, read, impacts, 'stage');
      // Finish the complete pass including shadows and postprocessing.
      passes.draw(state, true);
      renderer.getContext().flush();
      await new Promise((resolve) => setTimeout(resolve, 1));
    }
    // Require GPU completion once for the set of full passes.
    await this.drain();
  }
  async prepareCharacter(subset) {
    const { renderer, scene, camera, passes, canvas } = this.view;
    const materials = new Set();
    scene.traverseVisible((o) => {
      for (const m of [].concat(o.material || [])) if (m.visible) materials.add(m);
    });
    const programs = new Set();
    let lastTurn = 0;
    for (const material of subset) {
      const key = renderer.properties?.get(material)?.currentProgram ?? material;
      if (programs.has(key)) continue;
      programs.add(key);
      if (performance.now() - lastTurn > 60) {
        await canvas.turn();
        lastTurn = performance.now();
      }
      if (!this.valid()) return;
      this.only(materials, material, () => passes.reflection?.draw(camera));
      await this.drain();
      if (!this.valid()) return;
      this.only(materials, material, () => renderer.render(scene, camera));
      await this.drain();
    }
  }
  only(materials, chosen, draw) {
    // The set contains visible materials only. Restore even on a lost context,
    // and never leave a partial scene across an asynchronous boundary.
    try {
      for (const m of materials) m.visible = m === chosen;
      this.view.focus();
      draw();
    } finally {
      for (const m of materials) m.visible = true;
    }
  }
}
