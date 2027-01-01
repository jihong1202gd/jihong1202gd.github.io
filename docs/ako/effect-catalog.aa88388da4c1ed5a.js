// Dependencies that enter only on an explicit follow-up. Keep the whole
// group for numeric callers such as free practice where input is still open.
import { actionOf, traitsOf } from '/docs/ako/actions.f64238fd4158a7df.js';
const counters = {
  melee: ['BloodSword', 'BloodSlash'],
  ranged: ['BloodOrbThrown', 'BloodLiquidTrail', 'BloodSonicRing'],
};
const secondHit = {
  30: ['Boulder'],
};

// Registry lookup does not touch the scene or instantiate any model.
// A full cycle is allowed to visit the same action more than once.
export class EffectCatalog {
  #pages = new Map();
  constructor(typeOf, legacy = false) {
    this.typeOf = typeOf;
    const definitions = {
      12: ['BloodBlinkVeil'],
      13: ['BloodBlinkVeil'],
      14: ['BloodBlinkVeil'],
      15: ['BloodBlinkVeil', 'BloodGather', 'BloodRupture', ...counters.melee, ...counters.ranged],
      16: ['BloodSword', 'BloodBlinkVeil', 'BloodGather'],
      17: ['BloodBlinkVeil'],
      18: ['SwapEntry', 'BloodStepImpact', 'AkoParasol'],
      19: [
        'BloodHeart',
        'BloodOrbPressure',
        'BloodBeam',
        'BloodGather',
        'BloodMuzzleFlash',
        'BloodDroplet',
        'BloodLiquidTrail',
        'BloodFingerSmoke',
      ],
      20: [
        'BloodHeart',
        'BloodGather',
        'BloodRupture',
        ...(legacy ? [] : ['BloodSword', 'BloodOrbIdle']),
      ],
      21: ['BloodSword', 'BloodSlash', 'BloodCrystals', 'BloodGather'],
      22: ['BloodSword', 'BloodSlash'],
      23: ['BloodSword', 'BloodSlash', 'BloodCrystals'],
      24: [
        'BloodSword',
        'BloodOrbBomb',
        'BloodWhip',
        'BloodSlash',
        'BloodCrystals',
        'BloodLiquidTrail',
        'BloodGather',
      ],
      25: [
        'BloodSword',
        'BloodWhip',
        'BloodOrbBomb',
        'BloodSlash',
        'BloodImpact',
        'BloodGeyser',
        'BloodGather',
      ],
      26: [
        'BloodOrbIdle',
        'BloodOrbPressure',
        'BloodBeam',
        'BloodHeart',
        'BloodMuzzleFlash',
        'BloodDroplet',
        'BloodLiquidTrail',
        'BloodSonicRing',
        'BloodFingerSmoke',
      ],
      27: [
        'BloodOrbIdle',
        'BloodOrbThrown',
        'BloodGather',
        'BloodLiquidTrail',
        'BloodDroplet',
        'BloodSonicRing',
      ],
      28: [
        'BloodOrbIdle',
        'BloodOrbBomb',
        'BloodGather',
        'BloodLiquidTrail',
        'BloodDroplet',
        'BloodImpact',
        'BloodGeyser',
        'BloodRupture',
      ],
      29: [
        'Candelabrum',
        'CandleFlame',
        'BloodHeart',
        'BloodAura',
        'BloodGather',
        'BloodRupture',
        'BloodPool',
      ],
      30: [...secondHit[30]],
      31: ['BloodDrill'],
      32: ['BloodRose'],
      33: [
        'BloodRose',
        'RoseThornSpiral',
        'BloodAura',
        'BloodPetalBurst',
        'BloodPool',
        'BloodFade',
      ],
    };
    for (const [key, names] of Object.entries(definitions)) this.register(Number(key), names);
  }
  register(page, names) {
    if (!Number.isInteger(page) || this.#pages.has(page))
      throw Error('Duplicate effect route ' + page);
    const props = names.map((id) => {
      if (!this.typeOf(id)) throw Error('Undefined asset ' + id + ' on ' + page);
      return id;
    });
    this.#pages.set(page, Object.freeze(props));
  }
  forPage(page) {
    const plan = page && typeof page === 'object' ? page : null;
    const scope = plan
      ? plan.effectPages
      : traitsOf(actionOf(page)).playsCycle
        ? [...this.#pages.keys()].filter((i) => i >= 18)
        : [page];
    if (!Array.isArray(scope) || !scope.length) throw Error('Empty effect route');
    const ids = new Set(!plan || plan.swap ? ['SwapEntry'] : []);
    for (const key of scope) {
      if (!this.#pages.has(key)) throw Error('No effects defined for ' + key);
      for (const id of this.#pages.get(key)) {
        if (
          plan &&
          key === 15 &&
          ((plan.follow !== 'melee' && counters.melee.includes(id)) ||
            (plan.follow !== 'ranged' && counters.ranged.includes(id)))
        )
          continue;
        if (plan?.hits === 1 && secondHit[key]?.includes(id)) continue;
        ids.add(id);
      }
    }
    return [...ids].map((id) => ({ id, type: this.typeOf(id) }));
  }
}
