import { IntentSlot } from '/docs/ako/combat/input.075a3293e91458a3.js';

// Generic timeline. The injected character controller resolves action IDs and spatial hit policy.
// Only a new normal string waits for the fifth attack's authored recovery.
// 60 Hz local ticks. Melee has both feet down at 89, ranged lands at 90
// and the framing settles by 107, enhanced resolves at the end of the clip.
const nextStringFrame = Object.freeze({ 'melee.5': 90, 'ranged.5': 108, 'enhanced.5': 66 });
function restartTick(a) {
  const f = a && nextStringFrame[a.id];
  return f ? a.started + f : 0;
}

export class Timeline {
  #slot = new IntentSlot();
  #current = null;
  #serial = 0;
  #paidFor = null;
  #link = null;
  // A short gap after an attack may contain ordinary movement.
  // The single command slot never contains two future actions.
  linkAt(tick) {
    const prev = this.#link;
    return prev && tick <= prev.until ? prev.action : null;
  }
  linkUntil(a) {
    return a.started + this.catalog.actions[a.id].cancel + 16;
  }
  isString(a) {
    return !!a && /^(melee|ranged|enhanced|counter)\./.test(a.id);
  }
  constructor(
    catalog,
    {
      leadFrames = catalog.tuning.leadFrames,
      resolve = () => null,
      eligible = () => true,
      reselect = null,
    } = {}
  ) {
    if (!Number.isInteger(leadFrames) || leadFrames < 0) throw new RangeError('leadFrames');
    this.catalog = catalog;
    this.lead = leadFrames;
    this.resolve = resolve;
    this.eligible = eligible;
    this.reselect = reselect;
  }
  current(tick) {
    const a = this.#current;
    if (!a) return null;
    const frame = tick - a.started;
    const spec = this.catalog.actions[a.id];
    if (frame >= spec.end) return null;
    return {
      ...a,
      frame,
      phase: frame < spec.actionEnd ? 'action' : 'performance',
      canSwap: spec.swap !== null && frame >= spec.swap,
      canCancel: spec.cancel !== null && frame >= spec.cancel,
    };
  }
  get pending() {
    return this.#slot.value;
  }
  clearInput() {
    this.#slot.clear();
    this.#link = null;
  }
  reset() {
    this.clearInput();
    this.#current = null;
    this.#serial = 0;
    this.#paidFor = null;
  }
  interrupt(tick, reason, emit) {
    const current = this.current(tick) ?? this.#current;
    const finish = restartTick(current);
    const saveLink =
      (reason === 'walk' || reason === 'end') &&
      this.isString(current) &&
      this.catalog.actions[current.id].next &&
      tick <= this.linkUntil(current);
    if (current) emit({ type: 'finish', ...current, frame: tick - current.started, reason });
    this.#current = null;
    // A natural cinematic end and the final tick of enhanced 5 can
    // transfer the same reservation to idle without creating a second slot.
    const last = this.#slot.value;
    if (
      reason === 'end' &&
      current?.id === 'liberation' &&
      last?.gate === 'liberation' &&
      last.readyAt === tick
    )
      this.#link = null;
    else if (
      reason === 'end' &&
      finish === tick &&
      last?.type === 'attack' &&
      last.execution === current?.execution &&
      last.readyAt === finish
    ) {
      this.#slot.put(last, 0);
      this.#link = null;
    } else this.clearInput();
    if (saveLink) this.#link = { action: current, until: this.linkUntil(current) };
    // Stepping out of recovery remains possible on the original movement
    // cancel tick. Remember only the timing, never invent an attack input.
    if (reason === 'walk' && finish > tick) this.#link = { action: current, until: finish - 1 };
  }
  detached(id, tick, owner, swapId, emit) {
    const action = { id, execution: ++this.#serial, started: tick, owner, swapId };
    emit({ type: 'start', ...action });
    return { ...action, frame: 0, phase: 'action', canCancel: false, canSwap: false };
  }
  start(id, tick, owner, emit) {
    if (!Object.hasOwn(this.catalog.actions, id)) throw new RangeError('Unknown action ' + id);
    if (this.#current) this.interrupt(tick, 'replace', emit);
    this.#link = null;
    this.#current = { id, execution: ++this.#serial, started: tick, owner };
    emit({ type: 'start', ...this.#current });
  }
  // A due grant belongs to the outgoing execution, even if interrupted.
  begin(tick, emit) {
    const a = this.current(tick);
    if (!a) {
      if (this.#current) this.interrupt(tick, 'end', emit);
      return;
    }
    const grant = this.catalog.actions[a.id].resources?.atFrame;
    if (grant?.frame === a.frame && a.execution !== this.#paidFor) {
      this.#paidFor = a.execution;
      emit({ type: 'resource-due', ...a, grant });
    }
  }
  acceptsFromIdle(cmd) {
    const id = this.resolve(cmd, null);
    return !!id && this.eligible(id, cmd, null);
  }
  // One reservation per pilot, including any special transition. The target
  // is resolved against the stance and enhanced state at the release tick.
  defer(cmd, gate, readyAt) {
    if (!Number.isInteger(readyAt)) throw RangeError('release tick');
    this.#slot.put({ ...cmd, gate, readyAt }, 0);
  }
  clearGate(gate) {
    if (this.#slot.value?.gate === gate) this.#slot.clear();
  }
  step(tick, owner, commands, emit) {
    this.begin(tick, emit);
    const a = this.current(tick);
    const spec = a && this.catalog.actions[a.id];
    const tie = a && a.frame === spec.cancel && a.frame === spec.actionEnd;
    const basic = this.isString(a);
    const chain = a
      ? a.phase === 'action' || tie || (basic && a.canCancel && tick <= this.linkUntil(a))
        ? a
        : null
      : this.linkAt(tick);
    const canStart = !a || a.canCancel;
    const queueFrom = spec?.reservation?.[0] ?? (spec?.cancel ?? 0) - this.lead;
    const queueUntil = spec?.reservation?.[1] ?? spec?.cancel;
    const canQueue = a && spec.cancel !== null && a.frame >= queueFrom && a.frame < queueUntil;
    for (const cmd of commands) {
      // The three regular actions can replace one another. Keep the local
      // cancel windows for intro, Blood Blink success and expiry.
      const regular = cmd.type === 'attack' || cmd.type === 'heavy' || cmd.type === 'skill';
      const advance =
        regular &&
        a &&
        spec.cancel != null &&
        a.frame < spec.cancel &&
        (basic || a.id === 'skill' || a.id === 'heavy');
      if (!canStart && !canQueue && !advance) {
        emit({ type: 'blocked', input: cmd.type, reason: 'window' });
        continue;
      }
      const id = this.resolve(cmd, chain);
      if (!id) {
        emit({ type: 'intent', input: cmd.type, seq: cmd.seq });
        continue;
      }
      if (!this.eligible(id, cmd, chain)) {
        emit({ type: 'blocked', input: cmd.type, reason: 'condition' });
        continue;
      }
      const source = a ?? this.linkAt(tick);
      const readyAt = cmd.type === 'attack' && !cmd.air ? restartTick(source) : 0;
      // Repeated taps update the one intent, not the absolute deadline.
      // A replacement skill or heavy uses the original cancel window.
      const held = readyAt > tick ? { readyAt, restartFrom: source.started } : null;
      this.#slot.put({ ...cmd, id, ...held }, a?.execution ?? 0);
    }
    // Read once, after the last accepted command of this simulation tick.
    if (canStart && this.#slot.due(tick)) {
      const next = this.#slot.take(a?.execution ?? 0);
      if (next?.gate) next.id = this.resolve(next, chain);
      else if (next && this.reselect) next.id = this.reselect(next, chain);
      if (next?.id && this.eligible(next.id, next, chain)) this.start(next.id, tick, owner, emit);
      else if (next) emit({ type: 'blocked', input: next.type, reason: 'expired' });
    }
    const current = this.current(tick);
    if (current) this.signals(current, emit);
  }
  // Transfer the existing execution without restarting or copying its input.
  detach(tick) {
    const outgoing = this.current(tick);
    this.#current = null;
    this.clearInput();
    return outgoing;
  }
  signals(current, emit) {
    const definition = this.catalog.actions[current.id];
    const { frame } = current;
    if (frame === definition.actionEnd) emit({ type: 'recovery', ...current });
    definition.contacts.forEach((event, index) => {
      if (event.at === frame) emit({ type: 'opportunity', ...current, index, event });
    });
    for (const event of definition.events ?? []) {
      if (event.at === frame) emit({ ...current, type: event.kind, event });
    }
  }
}

// Lifetime is one execution including any projectiles still in flight.
export class ContactLedger {
  #targets = new Map();
  #awards = new Set();
  contact(index, id) {
    if (!this.#targets.has(index)) this.#targets.set(index, new Set());
    const targets = this.#targets.get(index);
    if (targets.has(id)) return false;
    targets.add(id);
    return true;
  }
  award(kind) {
    if (this.#awards.has(kind)) return false;
    this.#awards.add(kind);
    return true;
  }
}

// Only original factory callbacks are eligible for automatic restoration.
// A shallow copy can still carry the word "default" after a callback changes.
const defaults = new WeakMap();
export function isDefaultPolicy(policy, catalog) {
  const known = defaults.get(policy);
  return (
    known?.catalog === catalog &&
    known?.resolve === policy.resolve &&
    known?.eligible === policy.eligible &&
    policy.replayId === 'default' &&
    Object.getPrototypeOf(policy) === Object.prototype &&
    Reflect.ownKeys(policy).length === 3
  );
}

// Opt-in, data-only rule selector. Resolves an ID, never launches a visual clip.
// The host supplies mode, costs and counters in subsequent stages.
export function actionPolicy(catalog, selectFamily = () => 'melee', eligible = () => true) {
  const replayId = arguments.length === 1 ? 'default' : 'custom';
  const policy = {
    replayId,
    eligible,
    resolve({ type }, current) {
      if (type === 'attack') {
        const family = selectFamily();
        const before = current && catalog.actions[current.id];
        if (before?.branches?.[family]) return before.branches[family];
        const next = before?.next;
        return next?.startsWith(family + '.') ? next : family + '.1';
      }
      return ['heavy', 'skill', 'liberation'].includes(type) ? type : null;
    },
  };
  if (replayId === 'default') defaults.set(policy, { catalog, resolve: policy.resolve, eligible });
  return policy;
}
