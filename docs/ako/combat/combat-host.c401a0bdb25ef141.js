import { createCombat } from '/docs/ako/combat/index.885094d77bbf5ba2.js';
import { prepareCombat } from '/docs/ako/combat/r3-bindings.6e3195e0faa5be61.js';

// Composed once at the document's existing 'practice' route. No document,
// RAF, interval, download queue, synthetic clock or renderer owned here.
export class CombatHost {
  #epoch = 0;
  #pending = null;
  #instance = null;
  #game;
  #closed = false;
  constructor(
    catalog,
    {
      services,
      prepare = () => prepareCombat(catalog, services),
      options = {},
      feedback = () => {},
      observe = () => {},
      present = () => {},
    }
  ) {
    this.prepare = prepare;
    this.observe = observe;
    this.present = present;
    this.#game = createCombat(catalog, { ...options, onAccept: feedback });
    this.#game.pause();
  }
  get ready() {
    return !!this.#instance;
  }
  get active() {
    return this.ready && !this.#game.session.paused;
  }
  get snapshot() {
    return this.#game.session.snapshot();
  }
  enter() {
    if (this.#closed) throw Error('Closed combat host');
    if (this.#pending) return this.#pending;
    if (this.ready) {
      if (!this.active) this.#game.resume();
      return Promise.resolve(true);
    }
    const epoch = ++this.#epoch;
    this.#pending = Promise.resolve()
      .then(() => this.prepare())
      .then((plan) => {
        if (epoch !== this.#epoch) return false;
        this.#instance = plan.create();
        this.#game.resume();
        return true;
      })
      .catch((err) => {
        if (epoch !== this.#epoch) return false;
        throw err;
      })
      .finally(() => {
        if (epoch === this.#epoch) this.#pending = null;
      });
    return this.#pending;
  }
  advance(now) {
    if (!this.active) return 0;
    let last;
    // Leave room for rAF timestamp rounding on the first frame after resume.
    const stamp = this.#game.origin === null ? Math.max(0, now - 1) : now;
    const n = this.#game.advance(stamp, (s) => {
      last = s;
      this.observe(s);
    });
    if (last && this.active) {
      this.#instance.sample(last);
      this.present(last, this.#instance);
    }
    return n;
  }
  input(method, ...args) {
    if (!this.active || !['key', 'mouse', 'touch', 'look'].includes(method)) return false;
    if (method === 'key' && args[0] === 'Escape' && args[1]) {
      this.leave();
      return true;
    }
    return this.#game.input[method](...args);
  }
  // Pass the previous practice handler here at composition time, not a second bind.
  route(fallback = () => false) {
    return (event) => {
      if (!this.active) return fallback(event);
      if (event.repeat) {
        if (!/^(Key[WASDER]|ShiftLeft|ShiftRight|Digit[123]|Space|Escape)$/.test(event.code))
          return false;
      } else if (!this.input('key', event.code, true, event.timeStamp, false)) return false;
      event.preventDefault();
      return true;
    };
  }
  suspend() {
    if (this.#pending) {
      ++this.#epoch;
      this.#pending = null;
    }
    this.#game.pause();
  }
  reset() {
    const active = this.active;
    this.#game.reset();
    if (!active) this.#game.pause();
  }
  leave() {
    this.suspend();
    const old = this.#instance;
    this.#instance = null;
    try {
      old?.dispose();
    } finally {
      this.reset();
    }
  }
  dispose() {
    if (!this.#closed) {
      this.#closed = true;
      this.leave();
    }
  }
}
