// This module has no DOM or rendering dependencies. A live world only advances
// on simulation ticks. A replay can only query a sealed copy of an attempt.
import { actionOf, traitsOf } from '/docs/ako/actions.c9deae948f76b599.js';
export class PracticeSession {
  #last;
  #debt = 0;
  #elapsed = 0;
  #sample;
  #paused = false;

  constructor(world, input, attempts, fps = 60) {
    this.world = world;
    this.input = input;
    this.attempts = attempts;
    this.tickMs = 1000 / fps;
    this.#sample = world.snapshot();
  }
  snapshot() {
    return this.#sample;
  }
  present(state = this.#sample) {
    return this.world.visualState(state);
  }
  reset(scenario) {
    this.suspend();
    this.attempts.clear();
    if (scenario !== undefined) this.world.setScenario(scenario);
    else this.world.reset();
    this.#elapsed = 0;
    this.#sample = this.world.snapshot();
    this.resume();
  }
  setMode(mode) {
    this.world.setMode(mode);
    this.#sample = this.world.snapshot();
  }
  suspend() {
    this.#paused = true;
    this.#last = undefined;
    this.#debt = 0;
    this.input.clear();
  }
  resume() {
    this.#paused = false;
  }
  advance(time) {
    if (this.#paused) return 0;
    const first = this.#last === undefined;
    const elapsed = first ? 0 : Math.max(0, time - this.#last);
    this.#elapsed += elapsed;
    this.#debt += first ? this.tickMs : Math.min(elapsed, 100);
    this.#last = time;
    const count = Math.floor(this.#debt / this.tickMs);
    for (let i = 0; i < count; i++) {
      this.world.advance(this.input.take(), this.#elapsed);
      this.#sample = this.world.snapshot();
      this.attempts.observe(this.#sample);
    }
    this.#debt -= count * this.tickMs;
    return count;
  }
}

export class PracticeInput {
  keyboard = new Map();
  pointers = new Map();
  actions = new Set();
  tap = null;
  constructor(stick, cameraAxes) {
    this.stick = stick;
    this.cameraAxes = cameraAxes;
  }
  clear() {
    this.keyboard.clear();
    this.pointers.clear();
    this.actions.clear();
    this.tap = null;
  }
  take() {
    const held = new Set([...this.keyboard.values(), ...this.pointers.values(), this.tap]);
    this.tap = null;
    const stick = this.stick();
    let x = Number(held.has('left')) - Number(held.has('right')) + (stick?.x ?? 0);
    let z = Number(held.has('forward')) - Number(held.has('back')) + (stick?.z ?? 0);
    const axes = this.cameraAxes();
    if ((x || z) && axes) {
      const length = Math.hypot(axes[8], axes[10]);
      if (length > 0.001) {
        const fx = -axes[8] / length,
          fz = -axes[10] / length;
        [x, z] = [x * fz + z * fx, -x * fx + z * fz];
      }
    }
    return {
      x,
      z,
      evade: this.actions.delete('evade'),
      attack: this.actions.delete('attack'),
      jump: this.actions.delete('jump'),
      swap: this.actions.delete('swap'),
    };
  }
}

function immutable(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  for (const item of Object.values(value)) immutable(item);
  return Object.freeze(value);
}

export class AttemptStore {
  #serial = 0;
  #capture = false;
  #last = null;
  #approach = [];
  #damage = false;
  #revision = 0;
  #archive = null;
  clear() {
    this.#capture = false;
    this.#damage = false;
    this.#last = null;
    this.#archive = null;
    this.#approach.length = 0;
    this.#revision++;
  }
  observe(now) {
    const begin = now.actionFrame === 0 && (now.action === 'blink' || now.action === 'dodge');
    const hit = now.damageActive && !this.#damage;
    if (begin || (!this.#last && hit)) {
      this.#capture = true;
      this.#last = {
        attemptId: ++this.#serial,
        scenario: now.scenario,
        airborne: now.airborne,
        branch: now.branch,
        swapped: false,
        kind: begin ? (now.action === 'blink' ? 'waiting' : 'dodge') : 'contact',
        frames: begin ? [] : this.#approach.slice(),
      };
    }
    if (this.#capture) {
      const r = this.#last;
      if (now.action === 'success') r.kind = 'success';
      else if (now.action === 'expiry') r.kind = 'expiry';
      else if (now.outcome === 'expiryCancel') r.cancelled = true;
      else if (now.outcome === 'cancel') r.kind = 'cancel';
      else if (now.action === 'blink' && now.refreshCount) r.kind = 'refresh';
      else if (hit && r.kind !== 'success' && r.kind !== 'expiry') r.kind = 'contact';
      r.swapped ||= now.allyActive;
      r.followKind = now.followKind ?? r.followKind;
      r.contactAt = now.contactAt ?? r.contactAt;
      r.returnPath = now.returnPath ?? r.returnPath;
      r.encounter = now.encounter ?? r.encounter;
      r.refreshCount = now.refreshCount;
      if (now.action === 'return' && !now.canFollow) this.#capture = false;
      else {
        r.frames.push(now);
        if (now.action === 'idle' && !now.damageActive) this.#capture = false;
      }
      this.#revision++;
    }
    this.#approach.push(now);
    if (this.#approach.length > 90) this.#approach.shift();
    this.#damage = now.damageActive;
  }
  // UI reads small metadata only. Snapshot storage never leaks to a presenter.
  summary() {
    if (!this.#last) return null;
    const { frames, encounter, ...fields } = this.#last;
    return { ...fields, count: frames.length };
  }
  latest() {
    if (!this.#last) return null;
    if (this.#archive?.revision !== this.#revision)
      this.#archive = { revision: this.#revision, value: immutable(structuredClone(this.#last)) };
    return this.#archive.value;
  }
  command(page, record) {
    if (!record || record.attemptId !== this.#last?.attemptId || !traitsOf(actionOf(page)).blink)
      return null;
    return Object.freeze({
      attemptId: record.attemptId,
      page,
      branch: record.branch,
      swap: record.swapped,
      hit: record.kind === 'success',
      follow: record.followKind,
    });
  }
}

export class ReplaySession {
  #take = null;
  #offset = 0;
  index = 0;
  playing = false;
  constructor(fps = 60) {
    this.fps = fps;
  }
  get attemptId() {
    return this.#take?.attemptId;
  }
  get last() {
    return (this.#take?.frames.length ?? 0) - 1;
  }
  load(take) {
    if (!take?.frames.length) throw new Error('Empty practice replay');
    this.#take = take;
    this.index = 0;
    this.playing = false;
  }
  seek(frame) {
    if (!this.#take) return null;
    this.index = Math.max(0, Math.min(Math.floor(frame), this.last));
    return this.#take.frames[this.index];
  }
  play(time) {
    if (!this.#take) return;
    if (this.index === this.last) this.index = 0;
    this.#offset = time - (this.index * 1000) / this.fps;
    this.playing = true;
  }
  advance(time) {
    if (!this.playing) return null;
    const next = Math.floor(((time - this.#offset) * this.fps) / 1000);
    const state = next > this.index ? this.seek(next) : null;
    if (this.index === this.last) this.pause();
    return state;
  }
  pause() {
    this.playing = false;
  }
  dispose() {
    this.pause();
    this.#take = null;
    this.index = 0;
  }
}
