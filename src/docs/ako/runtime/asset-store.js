// Cache lifetime is document-wide. A caller's lease never owns another
// caller's result. A pending read cannot resurrect an evicted record.
export class AssetStore {
  #records = new Map();
  #owners = new WeakMap();
  #closed = false;
  #requests = 0;
  #failures = 0;
  load({ id, revision, usage, options = '' }, read, dispose = () => {}) {
    if (this.#closed) return Promise.reject(new Error('Closed asset store'));
    if (!id || !revision || !usage) throw TypeError('Incomplete asset identity');
    const key = JSON.stringify([id, revision, usage, options]);
    const hit = this.#records.get(key);
    if (hit) return hit.pending;
    const record = { key, id, usage, count: 0, dispose, ready: false, retired: false };
    this.#requests++;
    this.#records.set(key, record);
    record.pending = Promise.resolve()
      .then(read)
      .then((value) => {
        record.value = value;
        record.ready = true;
        if (this.#closed || this.#records.get(key) !== record) {
          this.#retire(record);
          throw new DOMException('Expired source ' + id, 'AbortError');
        }
        for (const part of [value, value?.scene])
          if (part && typeof part === 'object') this.#owners.set(part, record);
        return value;
      })
      .catch((err) => {
        this.#failures++;
        if (this.#records.get(key) === record) this.#records.delete(key);
        throw err;
      });
    return record.pending;
  }
  retain(...values) {
    const held = new Set();
    if (this.#closed) throw new DOMException('Closed asset store', 'AbortError');
    for (const value of values) {
      const r = this.#owners.get(value);
      if (!r) continue;
      if (this.#records.get(r.key) !== r || r.retired)
        throw new DOMException('Expired resource', 'AbortError');
      held.add(r);
    }
    for (const r of held) r.count++;
    return () => {
      for (const r of held) {
        r.count--;
        if (this.#closed) this.#retire(r);
      }
      held.clear();
    };
  }
  #retire(r) {
    if (!r.ready || r.count || r.retired) return;
    r.retired = true;
    if (this.#records.get(r.key) === r) this.#records.delete(r.key);
    r.dispose(r.value);
  }
  // The uploads are gone with their context. Read everything again on demand.
  forget() {
    this.#records.clear();
  }
  stats() {
    return {
      requests: this.#requests,
      failures: this.#failures,
      assets: [...this.#records.values()].map(({ id, usage, count, ready }) => ({
        id,
        usage,
        count,
        ready,
      })),
    };
  }
  close() {
    if (this.#closed) return;
    this.#closed = true;
    for (const r of this.#records.values()) this.#retire(r);
  }
}
export const sources = new AssetStore();
