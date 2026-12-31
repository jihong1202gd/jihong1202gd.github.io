// The stack owns plugin lifetimes. A layer can restrict a particle, correct an
// anchor or draw its own graphics without rewriting a method on the host.
export class EffectLayers {
  #plugins = [];
  #closed = false;
  // Particles the page always shows, whatever a layer would hide.
  keep = new Set();
  async open(specs, context, live) {
    for (const spec of specs) {
      if (!spec.matches(context.pages)) continue;
      if (this.#closed || !live()) return false;
      const layer = await spec.create(context);
      if (!layer || typeof layer.dispose !== 'function') throw Error('Invalid layer ' + spec.id);
      if (this.#closed || !live()) {
        layer.dispose();
        return false;
      }
      this.#plugins.push(layer);
    }
    return true;
  }
  presentation(state) {
    for (const layer of this.#plugins) {
      const mode = layer.presentation?.(state);
      if (mode) return mode;
    }
  }
  resetCamera() {
    for (const x of this.#plugins) x.restore?.();
  }
  begin(state) {
    for (const x of this.#plugins) x.before?.(state);
  }
  accepts(name, options) {
    if (this.keep.has(name)) return true;
    for (const x of this.#plugins) if (x.allows?.(name, options) === false) return false;
    return true;
  }
  anchor(state, point) {
    for (const x of this.#plugins) if (x.lift) point = x.lift(state, point);
    return point;
  }
  draw(state, history) {
    for (const x of this.#plugins) x.draw?.(state, history);
  }
  dispose() {
    if (this.#closed) return;
    this.#closed = true;
    for (const x of this.#plugins.reverse()) x.dispose();
    this.#plugins.length = 0;
  }
}
