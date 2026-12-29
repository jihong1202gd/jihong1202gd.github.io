// Only this composition root adapts the host to effect-specific inputs.
const surface = (v) => ({ scene: v.scene, camera: v.camera, akoRig: v.akoRig, canvas: v.canvas });
const has =
  (...ids) =>
  (pages) =>
    pages.some((p) => ids.includes(p));
const defaults = [
  {
    id: 'blink',
    matches: has(14, 15, 16),
    async create({ view }) {
      const { attachBlink } = await import('/docs/ako/fx/blink.1305cf5f753184f6.js');
      return attachBlink(surface(view));
    },
  },
  {
    id: 'blade',
    matches: has(21, 22, 23, 24, 25),
    async create({ fx, view, pages, sources }) {
      const { attachMelee } = await import('/docs/ako/performance/stage.79358f3092327750.js');
      const v = {
        ...surface(view),
        get meleeActive() {
          return view.meleeActive;
        },
        sword: () => fx.modelPools.get('BloodSword')?.[0],
        fill(sword, value) {
          const shape = fx.blood?.shapes?.get(sword);
          if (shape) shape.fill.value = value;
        },
        attackEffects: { paths: view.attackEffects.paths },
        whip: view.whip,
      };
      return attachMelee(v, {
        view: v,
        group: fx.group,
        meleePages: pages,
        assets: sources.assets,
        instance: sources.instance,
        jets: sources.jets,
        get cameraRight() {
          return fx.cameraRight;
        },
        mute: (m) => fx.mute(m),
        melee: { ribbon: (_, ...args) => fx.melee.ribbon(fx, ...args) },
      });
    },
  },
  {
    id: 'orbs',
    matches: has(26, 27, 28, 18, 33),
    async create({ fx, view, pages, sources }) {
      const { attachRanged } = await import('/docs/ako/range/index.fea4e651c190ffef.js');
      return attachRanged(
        surface(view),
        {
          jets: sources.jets,
          objects: (name) => fx.modelPools.get(name) ?? [],
          rangedLaunch: (...args) => fx.rangedLaunch(...args),
          hideFeeder(hide) {
            fx.group.traverse((o) => {
              if (o.name === 'StudioSuite/feeder') hide(o);
            });
          },
        },
        pages
      );
    },
  },
  {
    id: 'enhanced',
    matches: has(30, 31, 32),
    async create({ view, pages, sources, scope }) {
      const { attachEnhanced } = await import('/docs/ako/fx/enhanced.9c38cb895b4c37c5.js');
      return attachEnhanced(surface(view), pages, sources, scope);
    },
  },
  {
    id: 'skills',
    matches: has(18, 19, 20, 29, 33),
    async create({ view, pages, sources, provider }) {
      const { attachSkills } = await import('/docs/ako/skilltakes/index.02be2beca4fefce5.js');
      return attachSkills(surface(view), {
        skillPages: pages,
        instance: sources.instance,
        definitions: provider.skillDefinitions,
      });
    },
  },
];
export function effectLayers(provider) {
  const overrides = provider.layers ?? {};
  const specs = defaults.map((x) => (overrides[x.id] ? { ...x, create: overrides[x.id] } : x));
  return specs.concat(provider.extensions ?? []);
}
