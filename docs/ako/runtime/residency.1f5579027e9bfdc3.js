// A large composite scene can take several times as long to rebuild as
// a single action. Give one exceptional scene a short grace period, never
// an additional slot. A sustained move away always falls back to LRU.
export class Residency {
  #last = new WeakMap();
  #turn = 0;
  #current;
  touch(slot) {
    if (slot !== this.#current) this.#turn++;
    this.#current = slot;
    this.#last.set(slot, this.#turn);
  }
  victim(candidates, readCost, limit) {
    const [oldest, ...others] = candidates;
    if (!others.length || this.#turn - (this.#last.get(oldest) ?? 0) > 2 * limit) return oldest;
    const cost = readCost(oldest);
    const next = Math.max(...others.map(readCost));
    if (next > 0 && cost >= next * 2) return others[0];
    return oldest;
  }
}
