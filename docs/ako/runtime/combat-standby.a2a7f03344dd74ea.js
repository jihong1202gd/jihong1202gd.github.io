import { sceneLoader } from '/docs/ako/combat/scenes.d16a3b344040be1c.js';

// While the reader is on the index, the worker builds the practice stage once
// the first cycle is done. The practice page then takes over a finished stage,
// or one that is partly built, instead of starting again.
export class CombatStandby {
  #kept = null;
  constructor(stage) {
    this.stage = stage;
  }
  prepare(scene = 'solo') {
    if (this.#kept) return;
    const canvas = this.stage.surface('combat');
    // Nobody is watching yet, so every piece may give way to other pages.
    canvas.unattended = true;
    canvas.dimensions = [256, 144];
    const kept = { scene, canvas, live: true };
    canvas.addEventListener('webglcontextlost', () => {
      if (this.#kept === kept) this.drop();
    });
    kept.arena = this.#build(kept).catch(() => null);
    this.#kept = kept;
  }
  async #build({ scene, canvas }) {
    const kept = () => this.#kept?.canvas === canvas || canvas.taken;
    const [build, data] = await Promise.all([
      sceneLoader(scene),
      fetch(new URL('/docs/ako/combat/catalog.75cd7d1881a2b7b1.json', import.meta.url)).then((r) => {
        if (!r.ok) throw Error('Catalog ' + r.status);
        return r.json();
      }),
    ]);
    const alive = () => !canvas.dropped;
    if (!kept() || !alive()) return null;
    const arena = await build(canvas, data, alive, () => {}, null, this.stage);
    await arena?.finish?.();
    if (alive()) return arena ?? null;
    arena?.dispose();
    return null;
  }
  // The caller owns the stage from here on and disposes of it.
  take(scene) {
    const kept = this.#kept;
    if (!kept || kept.scene !== scene) return null;
    this.#kept = null;
    kept.canvas.taken = true;
    return {
      canvas: kept.canvas,
      arena: kept.arena,
      abandon: () => {
        kept.canvas.dropped = true;
        void kept.arena.then((arena) => arena?.dispose());
      },
    };
  }
  drop() {
    const kept = this.#kept;
    if (!kept) return;
    this.#kept = null;
    kept.canvas.dropped = true;
    void kept.arena.then((arena) => arena?.dispose());
  }
}
