import { moveDoes } from '/docs/ako/moves.c350cd148c79944a.js';
// Resource time excludes cutscenes. Only the owner of an execution receives its grant.
const checked = (n, max) => {
  if (!Number.isInteger(n) || n < 0 || n > max) throw RangeError('Invalid initial resource value');
  return n;
};
export class Resources {
  constructor(catalog, { drops = 0, energy = 0, concerto = 0 } = {}) {
    this.catalog = catalog;
    const cfg = catalog.resources;
    this.limits = { drops: cfg.dropCap, energy: cfg.liberationCost, concerto: cfg.concertoCap };
    this.values = {
      drops: checked(drops, cfg.dropCap) || cfg.noncombatDropsIfEmpty,
      energy: checked(energy, this.limits.energy),
      concerto: checked(concerto, cfg.concertoCap),
    };
    this.readyAt = { skill: 0, liberation: 0 };
    this.world = 0;
    this.until = null;
    this.cinematicEnd = null;
  }
  get enhanced() {
    return this.until !== null;
  }
  begin(tick, world, emit) {
    this.world = world;
    if (tick === this.cinematicEnd) {
      this.cinematicEnd = null;
      this.until = world + this.catalog.resources.enhancedTicks;
      emit({ type: 'mist-start', owner: 'ako', until: this.until });
    }
    if (this.enhanced && world >= this.until) this.finish('timeout', emit);
  }
  finish(reason, emit) {
    if (!this.enhanced) return;
    this.until = null;
    emit({ type: 'mist-end', owner: 'ako', reason });
  }
  ready(id) {
    if (this.world < this.readyAt[id]) return false;
    return this.values.energy >= (this.catalog.actions[id]?.resources?.energyCost ?? 0);
  }
  receive(e, emit) {
    if (e.owner !== 'ako') return;
    if (e.type === 'finish' && moveDoes(e.id).endsEnhanced) this.finish('fifth', emit);
    let change;
    if (e.type === 'concerto-spent') change = { concerto: -e.amount };
    if (e.type === 'start' && Object.hasOwn(this.readyAt, e.id)) {
      const a = this.catalog.actions[e.id];
      this.readyAt[e.id] = this.world + a.resources.cooldown;
      if (moveDoes(e.id).isFilm) {
        this.cinematicEnd = e.tick + a.end;
        change = { energy: -a.resources.energyCost, drops: -this.values.drops };
      }
    }
    if (e.type === 'first-hit' || e.type === 'resource-due') change = e.grant;
    if (!change) return;
    const delta = {};
    for (const key of Object.keys(this.values)) {
      const n = this.values[key];
      this.values[key] = Math.min(this.limits[key], n + (change[key] ?? 0));
      delta[key] = this.values[key] - n;
    }
    emit({
      type: 'resources',
      owner: e.owner,
      id: e.id,
      execution: e.execution,
      cause: e.type,
      swapId: e.swapId,
      delta,
      values: { ...this.values },
    });
  }
  snapshot() {
    return {
      ...this.values,
      enhanced: this.enhanced,
      remaining: this.enhanced ? this.until - this.world : 0,
      invulnerable: this.cinematicEnd !== null,
      cooldowns: {
        skill: Math.max(0, this.readyAt.skill - this.world),
        liberation: Math.max(0, this.readyAt.liberation - this.world),
      },
    };
  }
}
