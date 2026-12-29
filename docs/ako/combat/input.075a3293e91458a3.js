// Normalized input events use a shared monotonic millisecond clock.
// The host owns pointer lock and screen rotation. world axes: +X left, +Z forward.
import { due } from '/docs/ako/combat/clock.c5910321f604ca24.js';
const keys = {
  KeyW: 'forward',
  KeyS: 'back',
  KeyA: 'left',
  KeyD: 'right',
  ShiftLeft: 'evade',
  ShiftRight: 'evade',
  Space: 'jump',
  KeyE: 'skill',
  KeyR: 'liberation',
  Digit1: 'party1',
  Digit2: 'party2',
  Digit3: 'party3',
  Escape: 'exit',
};
const allowed = new Set([...Object.values(keys), 'attack', 'stick', 'look']);
const finite = (v) => {
  if (!Number.isFinite(v)) throw new TypeError('Non-finite input');
  return v;
};
const clip = (x) => Math.max(-1, Math.min(1, x));
// Source time is independent of the last simulated frame. Break ties by receipt.
const order = (a, b) => a.at - b.at || a.seq - b.seq;

export class InputPort {
  #held = new Map();
  #queue = [];
  #serial = 0;
  #ownerEdge = null;
  #attackEdge = null;
  #clock = -Infinity;
  #active = true;
  #yaw = 0;
  #pitch = 0;
  constructor({ holdMs = 300, onAccept = () => {} } = {}) {
    if (finite(holdMs) <= 0) throw new RangeError('holdMs');
    this.holdMs = holdMs;
    this.onAccept = onAccept;
  }
  key(code, down, at, repeat = false) {
    return !repeat && keys[code]
      ? this.send('key:' + code, keys[code], down ? 'down' : 'up', at)
      : false;
  }
  mouse(button, down, at) {
    const name = button === 0 ? 'attack' : button === 2 ? 'evade' : null;
    return name ? this.send('mouse:' + button, name, down ? 'down' : 'up', at) : false;
  }
  // A pointer keeps its original role through move/up, even outside the button.
  touch(pointer, control, phase, at, x = 0, z = 0) {
    return this.send('touch:' + pointer, control, phase, at, x, z);
  }
  look(dx, dy, at) {
    return this.send('mouse:look', 'look', 'delta', at, dx, dy);
  }
  send(source, control, phase, at, x = 0, z = 0) {
    if (!this.#active || !['down', 'move', 'up', 'cancel', 'delta'].includes(phase)) return false;
    if ((phase === 'down' && !allowed.has(control)) || (phase === 'delta' && control !== 'look'))
      return false;
    const event = {
      source,
      control,
      phase,
      at: finite(at),
      x: finite(x),
      z: finite(z),
      seq: ++this.#serial,
    };
    if (this.#stale(event)) return false;
    // Usually an append. Only reorder uncommitted events, never published ticks.
    let i = this.#queue.length;
    while (i > 0 && order(event, this.#queue[i - 1]) < 0) i--;
    this.#queue.splice(i, 0, event);
    if (phase === 'down') this.onAccept({ ...event });
    return true;
  }
  #stale(e) {
    return (
      (this.#ownerEdge && order(e, this.#ownerEdge) <= 0) ||
      (e.control === 'attack' && this.#attackEdge && order(e, this.#attackEdge) <= 0)
    );
  }
  // The live driver can wait one input delivery interval at an unresolved
  // threshold. Explicit drain() still consumes the supplied batch immediately.
  pendingHold(now) {
    const undecided = (h) =>
      h.control === 'attack' &&
      !h.fired &&
      !h.filmTap &&
      due(h.at + this.holdMs, now) &&
      !this.#queue.some(
        (e) =>
          e.source === h.source && order(h, e) < 0 && (e.phase === 'up' || e.phase === 'cancel')
      );
    for (const h of this.#held.values()) if (undecided(h)) return true;
    for (const e of this.#queue) {
      if (!due(e.at + this.holdMs, now)) break;
      if (e.phase === 'down' && undecided(e)) return true;
    }
    return false;
  }
  drain(now, airborne = false, evadeOpen = false, filmOpen = false) {
    if (!due(this.#clock, finite(now))) throw new RangeError('Input clock moved backwards');
    this.#clock = now = Math.max(now, this.#clock);
    const commands = [];
    // Sample the direction at the button edge, before later events of this tick.
    const emit = (e, type, at = e.at) =>
      commands.push(
        type === 'evade'
          ? { type, at, seq: e.seq, direction: this.#direction() }
          : { type, at, seq: e.seq }
      );
    const holds = (until) => {
      for (const h of this.#held.values()) {
        if (h.control === 'attack' && !h.fired && due(h.at + this.holdMs, until)) {
          h.fired = true;
          if (h.filmTap) {
            if (filmOpen)
              commands.push({ type: 'heavy', at: h.at + this.holdMs, seq: h.seq, upgrade: true });
          } else if (!h.evadeTap || evadeOpen) emit(h, 'heavy', h.at + this.holdMs);
        }
      }
    };
    let count = 0;
    for (const e of this.#queue) {
      if (!due(e.at, now)) break;
      count++;
      if (this.#stale(e)) continue;
      holds(e.at);
      const h = this.#held.get(e.source);
      if (h && order(e, h) < 0) continue;
      if (e.phase === 'delta' || (e.phase === 'move' && h?.control === 'look')) {
        this.#yaw += e.x;
        this.#pitch = clip(this.#pitch + e.z);
      } else if (e.phase === 'down' && !h) {
        this.#held.set(e.source, { ...e });
        if (e.control === 'attack' && filmOpen === 'open') {
          this.#held.get(e.source).filmTap = true;
          emit(e, 'attack');
        } else if (
          e.control === 'attack' &&
          (airborne || commands.some((c) => c.type === 'jump'))
        ) {
          this.#held.get(e.source).fired = true;
          emit(e, 'air-press');
        } else if (evadeOpen === 'closed' && e.control === 'attack') {
          // A fresh press is required when buffering opens. Holding or
          // releasing an earlier press does not turn it into a counter.
          this.#held.get(e.source).fired = true;
        } else if (evadeOpen && e.control === 'attack') {
          // Date a tap by its down edge. While it is queued, a long hold
          // can supersede it; releasing the key never fires a second attack.
          this.#held.get(e.source).evadeTap = true;
          emit(e, 'attack');
        } else if (
          evadeOpen === 'open' &&
          (['left', 'right', 'forward', 'back'].includes(e.control) ||
            (e.control === 'stick' && Math.hypot(e.x, e.z) > 0.1))
        )
          emit(e, 'evade-overwrite');
        if (!['attack', 'look', 'stick', 'left', 'right', 'forward', 'back'].includes(e.control))
          emit(e, e.control);
      } else if (e.phase === 'move' && h?.control === 'stick') {
        if (evadeOpen === 'open' && Math.hypot(h.x, h.z) <= 0.1 && Math.hypot(e.x, e.z) > 0.1)
          emit(e, 'evade-overwrite');
        h.x = e.x;
        h.z = e.z;
      } else if (h && (e.phase === 'up' || e.phase === 'cancel')) {
        if (e.phase === 'up' && h.control === 'attack' && !h.fired && !h.evadeTap && !h.filmTap)
          emit(e, 'attack');
        if (e.phase === 'cancel' && h.filmTap && filmOpen && !h.fired) emit(h, 'cancel-film-tap');
        if (evadeOpen && h.evadeTap && e.phase === 'cancel') emit(e, 'evade-overwrite');
        this.#held.delete(e.source);
      }
    }
    this.#queue.splice(0, count);
    holds(now);
    return { commands, ...this.#direction(), yaw: this.#yaw, pitch: this.#pitch };
  }
  #direction() {
    let x = 0,
      z = 0;
    for (const h of this.#held.values()) {
      if (h.control === 'stick') {
        x += h.x;
        z += h.z;
      }
      if (h.control === 'forward') z++;
      if (h.control === 'back') z--;
      if (h.control === 'left') x++;
      if (h.control === 'right') x--;
    }
    const len = Math.max(1, Math.hypot(x, z)),
      cos = Math.cos(this.#yaw),
      sin = Math.sin(this.#yaw);
    return { x: (x * cos + z * sin) / len, z: (z * cos - x * sin) / len };
  }
  releaseOwner(edge) {
    if (edge) this.#ownerEdge = edge;
    for (const [source, h] of this.#held) {
      if (!edge || order(h, edge) <= 0) this.#held.delete(source);
    }
  }
  cancelAttack(edge) {
    if (edge) this.#attackEdge = edge;
    for (const [source, h] of this.#held) {
      // A late up from before the dodge will be filtered as stale. Do not
      // leave the pointer occupied and swallow the next down from this source.
      if (h.control === 'attack' && (!edge || order(h, edge) <= 0)) this.#held.delete(source);
    }
  }
  clear() {
    this.#queue = [];
    this.#held.clear();
    this.#clock = -Infinity;
    this.#ownerEdge = this.#attackEdge = null;
  }
  suspend() {
    this.clear();
    this.#active = false;
  }
  resume(view) {
    this.clear();
    // ESC cancels the entire uncommitted packet, including camera motion.
    if (view) {
      this.#yaw = finite(view.yaw);
      this.#pitch = clip(finite(view.pitch));
    }
    this.#active = true;
  }
  reset() {
    this.resume();
    this.#serial = this.#pitch = this.#yaw = 0;
  }
}

export class IntentSlot {
  #value = null;
  get value() {
    return this.#value && { ...this.#value };
  }
  put(cmd, execution) {
    this.#value = { ...cmd, execution };
  }
  due(tick) {
    return this.#value !== null && tick >= (this.#value.readyAt ?? 0);
  }
  take(execution) {
    const last = this.#value;
    this.clear();
    return last?.execution === execution ? last : null;
  }
  clear() {
    this.#value = null;
  }
}
