import { sceneLoader } from '/docs/ako/combat/scenes.c365d8b2227e496f.js';

// While the reader is on the index, the worker builds the practice stage once
// the first cycle is done. The practice page then takes over a finished stage,
// or one that is partly built, instead of starting again.
export class CombatStandby {
  #kept = null;
  #view = [256, 144];
  constructor(stage) {
    this.stage = stage;
  }
  // The drawing size the page is expected to ask for. Changing it later waits
  // for the whole GPU queue, which is long while a new page comes up.
  fit(view) {
    if (!view) return;
    this.#view = [view.w, view.h];
    const kept = this.#kept;
    if (!kept) return;
    kept.canvas.dimensions = this.#view;
    kept.basis?.resize();
  }
  prepare(scene = 'solo') {
    if (this.#kept) return;
    const canvas = this.stage.surface('combat');
    // Nobody is watching yet, so every piece may give way to other pages.
    canvas.unattended = true;
    canvas.dimensions = this.#view;
    const kept = { scene, canvas, basis: null, whole: false };
    canvas.addEventListener('webglcontextlost', () => {
      if (this.#kept === kept) this.drop();
    });
    // A fight can start on the basis. The rest is the movie and the last samples.
    const basis = new Promise((done) => {
      kept.reach = (arena) => {
        kept.basis = arena;
        done(arena);
      };
    });
    kept.arena = this.#build(kept).catch(() => null);
    void kept.arena.then((arena) => {
      kept.whole = !!arena;
      // Nothing came of it, so nobody has to wait for the basis either.
      if (!arena) kept.reach(null);
    });
    kept.ready = basis;
    this.#kept = kept;
  }
  async #build(kept) {
    const { scene, canvas } = kept;
    const wanted = () => this.#kept?.canvas === canvas || canvas.taken;
    const [build, data] = await Promise.all([
      sceneLoader(scene),
      fetch(new URL('/docs/ako/combat/catalog.75cd7d1881a2b7b1.json', import.meta.url)).then((r) => {
        if (!r.ok) throw Error('Catalog ' + r.status);
        return r.json();
      }),
    ]);
    const alive = () => !canvas.dropped;
    if (!wanted() || !alive()) return null;
    const arena = await build(canvas, data, alive, () => {}, null, this.stage);
    if (arena && alive()) kept.reach(arena);
    await arena?.finish();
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
      basis: kept.ready,
      arena: kept.arena,
      isWhole: () => kept.whole,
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
