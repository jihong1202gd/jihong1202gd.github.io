// The page asks for a character. Loading stays distinct from instancing, so a
// cancelled page can use the same pending files as its successor without cloning.
export class CharacterSource {
  constructor({ model, plan, motions, bindings, instantiate, player }) {
    Object.assign(this, { model, plan, motions, bindings, instantiate, player });
  }
  async prepare(scope) {
    const ids = this.plan.forScope(scope);
    const [template, entries] = await Promise.all([
      this.model.load(),
      Promise.all([...ids].map(async ([slot, id]) => [slot, await this.motions.load(id)])),
    ]);
    for (const [, clip] of entries) this.bindings.check(template, clip);
    return {
      create: () => {
        const asset = this.instantiate(template);
        try {
          const player = this.player(asset.root, new Map(entries));
          let isReleased = false;
          return {
            template,
            root: asset.root,
            materials: asset.materials,
            player,
            dispose() {
              if (isReleased) return;
              isReleased = true;
              try {
                player.dispose();
              } finally {
                asset.dispose();
              }
            },
          };
        } catch (e) {
          asset.dispose();
          throw e;
        }
      },
    };
  }
}
