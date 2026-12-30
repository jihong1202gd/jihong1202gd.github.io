import { InputPort } from '/docs/ako/combat/input.075a3293e91458a3.js';
import { due } from '/docs/ako/combat/clock.c5910321f604ca24.js';
import { Timeline } from '/docs/ako/combat/timeline.1ab2c9a15d3b89de.js';
import { Field } from '/docs/ako/combat/field.1cf6139b13cd195d.js';
import { advanceBody } from '/docs/ako/combat/space.7fe3fc6f829044f4.js';
import { encodeReplay, resolveReplayPolicy, decisionTrace } from '/docs/ako/combat/recording.5e0b3ca645201ff5.js';

import { arena, setupDrill } from '/docs/ako/combat/blink-rules.e2980ef73c07e71a.js';
// Movement measured in the owner's 60 Hz capture, in field units.
// Integer HUD coordinates constrain totals. The timings between steps
// follow the changing ground flow. These tables are cumulative distances,
// never absolute positions, so a wall can't store up a later jump.
function travelCurve(keys) {
  const slopes = keys.slice(1).map(([t, d], i) => (d - keys[i][1]) / (t - keys[i][0]));
  const v = keys.map((_, i) => {
    const a = slopes[i - 1],
      b = slopes[i];
    return !a || !b || Math.sign(a) !== Math.sign(b) ? 0 : (2 * a * b) / (a + b);
  });
  const data = [0];
  for (let i = 0; i < slopes.length; i++) {
    const [t, d] = keys[i],
      [end, to] = keys[i + 1],
      span = end - t;
    for (let k = 1; k <= span; k++) {
      const u = k / span;
      data.push(
        d + (to - d) * u * u * (3 - 2 * u) + span * u * (1 - u) * ((1 - u) * v[i] - u * v[i + 1])
      );
    }
  }
  return data;
}
// 8.50..9.07 and the next two direction changes. The 12F flag
// belongs to projectile contact, not to the duration of the step.
const quickStep = travelCurve([
  [0, 0],
  [3, 0.16],
  [6, 0.68],
  [9, 1.29],
  [12, 1.91],
  [16, 2.61],
  [20, 3.2],
  [24, 3.68],
  [28, 3.98],
  [31, 4.1],
  [34, 4.12],
]);
// The free fight at 288.58: continue from the flash, then plant for a reply.
const contactStep = travelCurve([
  [0, 0],
  [3, 0.17],
  [7, 0.59],
  [12, 1.06],
  [18, 1.48],
  [24, 1.79],
  [30, 2.0],
  [36, 2.12],
  [41, 2.15],
]);
// 179.15 and 189.10: a second lift, a short hang, then a faster descent.
const flipStep = travelCurve([
  [0, 0],
  [3, 0.63],
  [7, 1.64],
  [12, 2.47],
  [18, 3.18],
  [24, 3.77],
  [30, 4.25],
  [36, 4.66],
  [41, 4.91],
  [46, 5],
]);
const liftStep = travelCurve([
  [0, 0],
  [3, 0.44],
  [7, 0.87],
  [11, 0.99],
  [14, 1],
]);
const fallStep = travelCurve([
  [0, 0],
  [6, 0.025],
  [12, 0.12],
  [18, 0.27],
  [23, 0.46],
  [28, 0.77],
  [31, 0.97],
  [32, 1],
]);
function flightHeight(path, t) {
  const f = t - path.at + 1;
  return f <= 14
    ? path.from + (path.top - path.from) * liftStep[f]
    : path.top * (1 - fallStep[Math.min(f - 14, fallStep.length - 1)]);
}
const stepDelta = (curve, i) => (i >= 0 && i + 1 < curve.length ? curve[i + 1] - curve[i] : 0);
const easeStep = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
// A direction held through the push-off gives way to an interruptible
// run. Its release uses 195.10..195.6, not a new dash or a second charge.
const runSpeed = 7.1 / 60,
  brakeLength = 26;
function nextFootfall(s, t, x, z) {
  const p = s.travel;
  if (p?.at == null || s.owner !== 'ako') return null;
  const f = t - p.at,
    age = p.contact == null ? -1 : t - p.contact;
  const leg = (yaw, step, mode, stop = null) => ({
    yaw,
    step,
    mode,
    stop,
    room: stop
      ? 1 - easeStep((t - stop.at - 34) / 22)
      : mode === 'settle'
        ? 1 - easeStep((f - 34) / 14)
        : mode === 'evade'
          ? 1 - easeStep((age - 36) / 18)
          : 1,
  });
  if (p.air) {
    if (!s.airPath) return null;
    return leg(p.yaw, s.airPath.interrupted ? 0 : stepDelta(flipStep, f), 'air');
  }
  if (age >= 0) {
    if (p.mode === 'free' || (age >= 30 && (x || z))) return null;
    return leg(p.yaw, stepDelta(contactStep, age - 1), 'evade');
  }
  if (s.dash) return leg(p.yaw, stepDelta(quickStep, f), 'push');
  if (x || z) {
    if (p.mode === 'settle' && f >= quickStep.length - 1) return null;
    const theta = Math.atan2(x, z),
      speed = Math.hypot(x, z);
    // Turn and blend out of the launch over the first running steps.
    const a = easeStep((f - 11) / 8);
    return leg(theta, (stepDelta(quickStep, f) * (1 - a) + runSpeed * a) * speed, 'run');
  }
  if (p.mode === 'run' || p.mode === 'brake') {
    const stop = p.stop ?? {
      at: t,
      yaw: p.stepYaw,
      v: p.speed,
      left: Math.sin(p.phase * 2 * Math.PI) >= 0,
    };
    const k = t - stop.at;
    if (k >= 56) return null;
    return leg(stop.yaw, stop.v * (1 - easeStep((k + 1) / brakeLength)), 'brake', stop);
  }
  if (f >= 48) return null;
  return leg(p.yaw, stepDelta(quickStep, f), 'settle');
}
function settleCamera(prior, body, from, foot, view) {
  const follow = !!foot;
  if (!follow && !prior) return null;
  const dx = follow ? from.x - body.x : 0,
    dz = follow ? from.z - body.z : 0;
  const x = ((prior?.x ?? 0) + dx) * 0.763,
    z = ((prior?.z ?? 0) + dz) * 0.763;
  const r = Math.hypot(x, z),
    scale = r > 0.53 ? 0.53 / r : 1;
  // Retreat puts the extended shoe closer to the lens than the hips.
  // Reserve space for the step, then ease it out before returning to idle.
  const reverse = follow ? Math.max(0, -Math.cos(foot.yaw - view.yaw)) : 0;
  const target = reverse * reverse * 0.72 * (foot?.room ?? 0);
  const pad = (prior?.pad ?? 0) * 0.79 + 0.21 * target;
  return r < 0.0005 && pad < 0.001 ? null : { x: x * scale, z: z * scale, pad };
}

// A full running cycle spans two contacts. Use only the distance accepted
// by the field, so pushing against a wall does not keep cycling the feet.
function nextGait(prior, t, mode, running, dist, heading, walkStep) {
  const prev = prior?.gait;
  if (!running) {
    if (!prev || (mode !== 'free' && mode !== 'brake')) return null;
    if (mode === 'brake') {
      return {
        ...prev,
        phase: (prev.phase + dist / prev.length) % 1,
        turn: prev.turn * 0.76,
        skid: true,
      };
    }
    if (prev.skid) return null;
    const release = prev.release ?? t;
    if (t - release >= 30) return null;
    return { ...prev, release, turn: prev.turn * 0.75, grip: prev.grip ?? prior.walk };
  }
  const speed = Math.min(1, dist / walkStep),
    fast = mode === 'run';
  const approach = (a, b, step) => (a == null ? b : a + Math.min(step, Math.max(-step, b - a)));
  const strideScale = approach(prev?.strideScale, Math.max(0.15, speed ** 0.66), 0.105);
  const sprint = approach(
    prev?.sprint,
    fast ? easeStep((dist - walkStep) / (runSpeed - walkStep)) : 0,
    0.16
  );
  // Short inputs retain the running action. The dash has its own faster cycle.
  const len = approach(prev?.length, fast ? 32 * runSpeed : 42 * walkStep * strideScale, 0.22);
  const phase = ((prev?.phase ?? (fast ? 0.361 : 2 / 42)) + dist / len) % 1;
  const visualAge = prev && prev.release == null ? Math.min(40, prev.age + 1) : 0;
  const pickup =
    prev?.release != null
      ? { at: t, pose: { ...prev, pickup: null } }
      : prev?.pickup && t - prev.pickup.at < 9
        ? prev.pickup
        : null;
  return {
    phase,
    length: len,
    strideScale,
    sprint,
    age: visualAge,
    pushOff: prev?.skid && prior.stop
      ? { at: t, age: t - 1 - prior.stop.at, left: prior.leadLeft }
      : prev?.pushOff && t - prev.pushOff.at < 10 ? prev.pushOff : null,
    departing: prev ? !!(prev.departing && prev.release == null) : !fast,
    release: null,
    pickup,
    turn: (prev?.turn ?? 0) * 0.66 + Math.max(-1, Math.min(1, heading / 0.34)) * 0.34,
  };
}

const empty = { x: 0, z: 0, yaw: 0, pitch: 0, commands: [] };
// Contact is frame zero. A normal attack can interrupt at 30, through 54 inclusive.
const evadeFirst = 20,
  evadeCancel = 30,
  evadeLast = 54,
  liberationLead = 60;
// Preserve the winning command even when an earlier request was rejected.
const inputEdge = ({ at, seq }) => ({ at, seq });
const freeze = (value) => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
};

// Mode/skill rules are provided by the character. The engine never picks a
// forced rotation, infers a hit from an animation, or calculates damage.
export class CombatSession {
  constructor(catalog, options = {}, policy = {}) {
    this.catalog = freeze(catalog);
    if (options.drill) options = { ...options, ...setupDrill(options.drill) };
    this.options = freeze(
      structuredClone({
        auto: true,
        enemies: [{ id: 'A', z: 4.2 }],
        actor: {},
        ...options,
        bounds: { ...arena, ...options.bounds },
      })
    );
    this.policy = policy;
    this.timeline = new Timeline(catalog, { ...policy, leadFrames: options.leadFrames });
    this.reset();
  }
  reset() {
    this.tick = 0;
    this.combatTick = 0;
    this.view = { yaw: 0, pitch: 0 };
    this.timeline.reset();
    const c = this.catalog.practice;
    this.field = new Field({ ...this.options, practice: c });
    this.charges = c.maxDodgeStacks;
    this.rechargeAt = null;
    this.flashUntil = 0;
    this.dash = null;
    this.travel = null;
    this.drift = null;
    this.takeoff = null;
    this.airPath = null;
    this.jumpAt = null;
    this.evadeFX = null;
    this.airStrike = null;
    this.paused = false;
    this.events = [];
    this.owner = this.options.owner ?? 'ako';
    this.record = [];
    this.policy.reset?.(this);
  }
  suspend() {
    if (this.options.record && !this.paused) this.record.push({ control: 'pause' });
    this.paused = true;
    this.releaseInput();
  }
  resume() {
    if (this.options.record && this.paused) this.record.push({ control: 'resume' });
    this.paused = false;
  }
  // Called only after a character policy accepts an actual change of owner.
  releaseInput() {
    this.timeline.clearInput();
    this.evadeFX = null;
  }
  landingTick() {
    return (
      this.airPath?.landAt ??
      (this.jumpAt === null ? -1 : this.jumpAt + this.catalog.practice.jumpFrames)
    );
  }
  snapshot() {
    return freeze({
      tick: this.tick - 1,
      owner: this.owner,
      view: { ...this.view },
      ...this.field.snapshot(),
      ...this.policy.presentation?.(),
      combatTick: this.combatTick,
      action: this.timeline.current(this.tick - 1),
      pending: this.timeline.pending,
      link: this.timeline.linkAt(this.tick - 1)?.id,
      charges: this.charges,
      rechargeAt: this.rechargeAt,
      jumpAt: this.jumpAt,
      travel: this.travel,
      drift: this.drift,
      takeoff:
        this.jumpAt !== null && !this.airPath && this.tick - 1 - this.jumpAt < 7
          ? this.takeoff
          : null,
      evadeFX: this.evadeFX,
      airStrike: this.airStrike,
      evadeWindow: !this.evadeFX
        ? ''
        : this.tick - 1 - this.evadeFX.at < evadeFirst
          ? 'closed'
          : this.tick - 1 - this.evadeFX.at >= evadeCancel
            ? 'ready'
            : this.timeline.pending?.gate === 'evade'
              ? 'queued'
              : 'buffer',
      dash: this.dash && { ...this.dash },
      flashUntil: this.flashUntil,
      events: this.events.slice(),
    });
  }
  #commit() {
    const state = this.snapshot();
    if (this.options.record) {
      const packet = this.record.at(-1);
      const result = decisionTrace(state, packet);
      if (result !== undefined) packet.result = result;
    }
    return state;
  }
  step(packet = {}) {
    if (this.paused) return this.snapshot();
    const input = { ...empty, ...this.view, ...packet };
    if (
      !Number.isFinite(input.x) ||
      !Number.isFinite(input.z) ||
      !Number.isFinite(input.yaw) ||
      !Number.isFinite(input.pitch) ||
      !Array.isArray(input.commands)
    )
      throw TypeError('Invalid input');
    if (this.options.record) {
      const { x, z, yaw, pitch, commands } = input;
      this.record.push(structuredClone({ x, z, yaw, pitch, commands }));
    }
    // Suspend before committing any part of a tick. Resume at this same boundary.
    if (input.commands.some((cmd) => cmd.type === 'exit')) {
      this.paused = true;
      this.releaseInput();
      this.events = [{ type: 'exit', tick: this.tick }];
      return this.#commit();
    }
    this.view = { yaw: input.yaw, pitch: input.pitch };
    const t = this.tick,
      world = this.combatTick,
      c = this.catalog.practice,
      body = this.field.actor;
    const previous = { ...body };
    this.field.teleported = false;
    this.field.attackLimits = null;
    if (this.field.pursuit) {
      input.x = 0;
      input.z = 0;
      input.commands = [];
    }
    const length = Math.hypot(input.x, input.z);
    const x = input.x / Math.max(1, length),
      z = input.z / Math.max(1, length);
    this.events = [];
    const emit = (e) => {
      const event = { ...e, tick: t };
      this.events.push(event);
      this.policy.onEvent?.(event, emit);
    };
    this.policy.beginFrame?.(t, emit, input);
    this.timeline.begin(t, emit);
    this.policy.afterBegin?.(t, emit, input);
    const wait = Math.round((c.dodgeRechargeMs * c.practiceFps) / 1000);
    const active = this.timeline.current(t);
    const frozen =
      active &&
      active.frame < this.catalog.actions[active.id].end &&
      this.catalog.actions[active.id].flags?.includes('stop-world');
    if (!frozen && world === this.rechargeAt) {
      this.charges++;
      this.rechargeAt = this.charges < c.maxDodgeStacks ? world + wait : null;
      emit({ type: 'recharge', count: this.charges });
    }
    if (this.dash && t >= this.dash.at + c.ordinaryDodgeFrames) this.dash = null;
    if (this.evadeFX && (t - this.evadeFX.at > evadeLast || this.owner !== 'ako')) {
      this.evadeFX = null;
      this.timeline.clearGate('evade');
    }
    if (this.jumpAt !== null && t >= this.landingTick()) {
      this.jumpAt = this.airPath = null;
      body.y = 0;
      emit({ type: 'land' });
    }
    const intents = [];
    if (this.airStrike && t - this.airStrike.at >= 17) this.airStrike = null;
    let wasInterrupted = false,
      isSwapped = false;
    const isSwap = (cmd) => /^party[123]$/.test(cmd.type);
    const transferLocked = this.airStrike && t - this.airStrike.at < 7;
    const locked = this.catalog.actions[active?.id]?.flags?.includes('uncancellable');
    // The swap portfolio assigns an eligible liberation the highest priority.
    // Keep the existing airborne and dissolve locks. No command in its start
    // packet can also start a jump, spend an evade charge, or survive the cut.
    const ultimate =
      !frozen &&
      !transferLocked &&
      !locked &&
      this.owner === 'ako' &&
      this.jumpAt === null &&
      input.commands.find((cmd) => cmd.type === 'liberation' && this.timeline.acceptsFromIdle(cmd));
    if (ultimate) {
      this.timeline.interrupt(t, 'liberation', emit);
      this.dash = this.evadeFX = this.airStrike = null;
      intents.push(ultimate);
    }
    const commands = ultimate
      ? []
      : active?.id === 'blink' && active.canSwap && input.commands.some(isSwap)
        ? [...input.commands.filter(isSwap), ...input.commands.filter((cmd) => !isSwap(cmd))]
        : input.commands;
    for (let cmd of commands) {
      if (wasInterrupted && !(cmd.type === 'air-press' && this.jumpAt !== null)) continue;
      if (cmd.upgrade || cmd.type === 'cancel-film-tap') {
        const stored = this.timeline.pending;
        if (stored?.gate === 'liberation' && stored.seq === cmd.seq) {
          if (cmd.upgrade) this.timeline.defer(cmd, stored.gate, stored.readyAt);
          else this.timeline.clearGate('liberation');
        }
        continue;
      }
      if (frozen) {
        const end = active.started + this.catalog.actions[active.id].end;
        if (end - t <= liberationLead && ['attack', 'heavy', 'skill'].includes(cmd.type))
          this.timeline.defer(cmd, 'liberation', end);
        continue;
      }
      if (transferLocked && cmd.type !== 'attack') {
        emit({ type: 'blocked', input: cmd.type, reason: 'air-transfer' });
        continue;
      }
      if (this.evadeFX) {
        if (cmd.type === 'attack' && this.jumpAt === null) {
          if (t - this.evadeFX.at >= evadeFirst)
            this.timeline.defer(cmd, 'evade', this.evadeFX.at + evadeCancel);
          continue;
        }
        this.timeline.clearGate('evade');
        this.evadeFX = null;
      }
      if (cmd.type === 'evade-overwrite') continue;
      if (cmd.type === 'air-press') {
        if (this.owner === 'ako' && this.jumpAt !== null && !this.timeline.current(t)) {
          this.dash = null;
          const stance = this.policy.presentation?.().combat?.stance;
          this.airStrike = {
            at: t,
            jumpAt: this.jumpAt,
            origin: { ...body },
            stance,
            landAt: this.airPath?.landAt ?? null,
          };
          this.airPath = null;
          this.timeline.clearInput();
          this.jumpAt = this.evadeFX = null;
          emit({ type: 'air-attack', owner: 'ako', stance, edge: inputEdge(cmd) });
          intents.length = 0;
          intents.push({ ...cmd, type: 'attack', air: true });
          wasInterrupted = false;
          continue;
        }
        cmd = { ...cmd, type: 'attack' };
      }
      if (cmd.type === 'jump') {
        // Jump and evade pre-empt an ordinary attack without waiting for
        // its combo cancel. Only an accepted interruption clears the slot.
        if (this.jumpAt === null && !this.dash && !locked && (!active || this.owner === 'ako')) {
          this.timeline.interrupt(t, 'jump', emit);
          this.evadeFX = null;
          this.takeoff = this.travel?.gait
            ? { ...this.travel, at: null, poseAge: -1, contact: null, carried: null }
            : null;
          this.travel = null;
          this.jumpAt = t;
          wasInterrupted = true;
          emit({ type: 'jump', edge: inputEdge(cmd) });
        } else emit({ type: 'blocked', input: 'jump', reason: 'busy' });
      } else if (cmd.type === 'evade') {
        const active = this.timeline.current(t);
        if (
          !this.charges ||
          this.dash ||
          this.catalog.actions[active?.id]?.flags?.includes('uncancellable') ||
          this.policy.canEvade?.(active) === false
        ) {
          emit({ type: 'blocked', input: 'evade' });
          continue;
        }
        this.evadeFX = null;
        this.airStrike = null;
        this.charges--;
        this.rechargeAt ??= world + wait;
        this.timeline.interrupt(t, 'evade', emit);
        const dir = cmd.direction ?? { x, z };
        const moving = Math.hypot(dir.x, dir.z) > 0;
        if (moving || this.jumpAt !== null) {
          const facing = body.yaw ?? 0;
          const yaw = moving
            ? Math.atan2(dir.x, dir.z)
            : this.owner === 'ako'
              ? facing + Math.PI
              : facing;
          this.dash = { at: t, yaw, origin: { ...body } };
          if (this.owner === 'ako' && this.jumpAt !== null) {
            this.airPath = {
              at: t,
              from: body.y,
              top: Math.max(4, body.y),
              landAt: t + flipStep.length - 1,
              backFlip: !moving,
              face: moving ? yaw : facing,
            };
          }
          const previousStep = this.travel;
          const carried =
            previousStep && !previousStep.air && this.jumpAt === null
              ? {
                  dashAge:
                    previousStep.poseAge ??
                    (previousStep.at == null ? -1 : t - 1 - previousStep.at),
                  hitAge: previousStep.contact == null ? -1 : t - 1 - previousStep.contact,
                  walk: previousStep.walk,
                  slowing: previousStep.slowing,
                  heading: previousStep.facing,
                  brake: previousStep.brake,
                  leadLeft: previousStep.leadLeft,
                  gait: previousStep.gait,
                  mode: previousStep.mode,
                  stop: previousStep.stop,
                }
              : null;
          this.travel = {
            ...this.dash,
            contact: null,
            facing: this.airPath?.face ?? yaw,
            air: this.jumpAt !== null,
            carried,
            jumpAt: this.jumpAt,
            walk: 0,
            phase: this.travel?.phase ?? 0,
          };
          emit({ type: 'dodge', edge: inputEdge(cmd) });
        } else {
          this.policy.neutralDodge?.(t, emit);
          emit({ type: 'blink-request', edge: inputEdge(cmd) });
        }
        wasInterrupted = true;
      } else if (isSwap(cmd)) {
        const active = this.timeline.current(t);
        const open = !active || active.canSwap;
        emit({ type: 'swap-request', slot: Number(cmd.type.at(-1)), open });
        if (open && this.policy.acceptSwap?.(cmd, active)) {
          this.releaseInput();
          this.airStrike = null;
          if (this.airPath) {
            this.airPath = this.jumpAt = this.dash = null;
            body.y = 0;
          }
          isSwapped = true;
          emit({ type: 'swap-accepted', edge: inputEdge(cmd) });
          wasInterrupted = true;
        }
      } else if (!this.dash && this.jumpAt === null) intents.push(cmd);
      else if (
        cmd.type === 'attack' &&
        (!this.dash || this.dash.at + c.ordinaryDodgeFrames - t <= 10) &&
        (this.jumpAt === null || this.landingTick() - t <= 10)
      ) {
        const end = Math.max(
          this.dash ? this.dash.at + c.ordinaryDodgeFrames : 0,
          this.landingTick()
        );
        this.timeline.defer(cmd, this.jumpAt === null ? 'dash' : 'landing', end);
      } else emit({ type: 'blocked', input: cmd.type, reason: 'air-or-dodge' });
    }
    this.timeline.step(t, this.owner, wasInterrupted ? [] : intents, emit);
    let playing = this.timeline.current(t);
    if (playing || isSwapped || this.airStrike) {
      this.travel = null;
      this.evadeFX = null;
    }
    if (
      this.airStrike &&
      (!playing ||
        playing.frame !== t - this.airStrike.at ||
        !['melee.1', 'ranged.1', 'enhanced.1'].includes(playing.id))
    )
      this.airStrike = null;
    // Commit a queued link before releasing recovery to a directional step.
    if (length && !isSwapped && !wasInterrupted && playing?.canCancel && !this.timeline.pending) {
      const m = this.catalog.actions[playing.id].movement;
      if (
        this.timeline.isString(playing) ||
        playing.id === 'heavy' ||
        (playing.id === 'skill' && playing.frame >= m.recoilEnd) ||
        (playing.phase === 'performance' && playing.id.startsWith('blink.'))
      ) {
        this.timeline.interrupt(t, 'walk', emit);
        playing = null;
      }
    }
    this.field.steering = {
      x: this.airStrike ? 0 : x,
      z: this.airStrike ? 0 : z,
      pin: this.options.targetId,
      execution: isSwapped ? null : playing?.execution,
    };
    if (playing && this.catalog.actions[playing.id].flags?.includes('stop-world')) {
      this.drift = null;
      this.policy.cinematic?.(t, playing, emit);
      this.tick++;
      return this.#commit();
    }
    const foot = nextFootfall(this, t, x, z);
    if (this.airPath) body.y = flightHeight(this.airPath, t);
    else if (this.jumpAt !== null)
      body.y = c.jumpHeight * Math.sin((Math.PI * (t - this.jumpAt)) / c.jumpFrames);
    if (this.airStrike) {
      if (t - this.airStrike.at === 6) {
        this.field.teleported = true;
        emit({ type: 'air-return', owner: 'ako' });
        emit({ type: 'land' });
      }
    } else if (foot) {
      body.yaw = this.airPath?.face ?? foot.yaw;
      advanceBody(
        body,
        Math.sin(foot.yaw) * foot.step,
        Math.cos(foot.yaw) * foot.step,
        this.field.enemies,
        this.field.bounds
      );
    } else if (this.dash && this.owner !== 'ako') {
      const ease = (v) => v * v * (3 - 2 * v);
      const n = t - this.dash.at,
        frames = c.ordinaryDodgeFrames;
      const distance = 1.35 * (ease((n + 1) / frames) - ease(n / frames));
      body.yaw = this.dash.yaw;
      advanceBody(
        body,
        Math.sin(body.yaw) * distance,
        Math.cos(body.yaw) * distance,
        this.field.enemies,
        this.field.bounds
      );
    } else if (length && !isSwapped && !this.timeline.current(t)) {
      advanceBody(body, x * c.walkStep, z * c.walkStep, this.field.enemies, this.field.bounds);
      const aim = this.field.enemies.find((e) => e.id === this.options.targetId);
      body.yaw = aim ? Math.atan2(aim.x - body.x, aim.z - body.z) : Math.atan2(x, z);
    }
    this.policy.beforeField?.(t, playing, emit);
    // A replacement character did not sweep through the gap between appearances.
    this.field.update(
      world,
      this.field.actor === body && !this.field.teleported ? previous : { ...this.field.actor },
      this.dash,
      emit,
      this.policy.defense?.()
    );
    this.policy.afterField?.(t, emit);
    if (this.dash && this.owner === 'ako' && !this.evadeFX && this.travel?.contact == null) {
      const contact = this.events.find((e) => e.type === 'evade-contact');
      if (contact) this.timeline.clearInput();
      if (contact)
        this.evadeFX = {
          at: t,
          owner: contact.owner,
          origin: { ...this.dash.origin },
          point: { ...body },
          yaw: this.dash.yaw,
        };
    }
    if (this.events.some((e) => e.type === 'hit' || e.type === 'owner')) {
      if (this.evadeFX) this.timeline.clearGate('evade');
      this.evadeFX = null;
      if (this.airPath) {
        // Keep the vertical route until landing, discard forward momentum.
        this.dash = null;
        this.airPath = { ...this.airPath, interrupted: true };
      } else this.travel = null;
    }
    // Ground contact, the mesh and the camera all consume the same result
    // of the collision sweep. Never integrate a second movement in a view.
    const locomotion =
      this.owner === 'ako' && !this.timeline.current(t) && !isSwapped && !this.airStrike;
    const broken =
      this.field.teleported || this.field.actor !== body || isSwapped || this.owner !== 'ako';
    this.drift = broken
      ? null
      : settleCamera(this.drift, body, previous, locomotion ? foot : null, this.view);
    if (locomotion) {
      const prior = this.travel,
        dist = Math.hypot(body.x - previous.x, body.z - previous.z);
      const progress = prior?.at == null ? -1 : t - prior.at;
      const contact = this.evadeFX?.at ?? prior?.contact ?? null;
      const mode = foot?.mode ?? 'free';
      const retain = contact != null ? t - contact < 54 : !!foot;
      const landed = this.airPath?.landAt ?? prior?.landAt;
      const landAt = landed != null && t - landed < 12 ? landed : null;
      const landing = landAt != null && t >= landAt && t - landAt < 12;
      const stride = mode === 'run' || (mode === 'free' && length > 0 && this.jumpAt === null);
      const braking = mode === 'brake',
        running = stride && dist > 0.0001;
      const weight = prior?.walk ?? 0;
      const activeGait =
        this.jumpAt === null &&
        (contact == null || t - contact >= evadeCancel) &&
        (mode === 'free' || mode === 'brake' || mode === 'run');
      const turnGoal =
        (running || braking) && dist > 0.0001
          ? Math.atan2(body.x - previous.x, body.z - previous.z)
          : (body.yaw ?? 0);
      const oldYaw = prior?.facing ?? previous.yaw ?? 0;
      const delta = Math.atan2(Math.sin(turnGoal - oldYaw), Math.cos(turnGoal - oldYaw));
      const gait = activeGait ? nextGait(prior, t, mode, running, dist, delta, c.walkStep) : null;
      const walk =
        gait?.release != null
          ? gait.grip * (1 - easeStep((t - gait.release - 13) / 17))
          : braking
            ? Math.min(weight, 1 - easeStep((t - foot.stop.at + 1) / brakeLength))
            : Math.min(1, Math.max(0, weight + (running ? 0.143 : -0.143)));
      const brake = braking
        ? easeStep((t - foot.stop.at + 1) / 13) *
          (1 - easeStep((t - foot.stop.at - 34) / 22)) *
          Math.min(1, foot.stop.v / runSpeed)
        : Math.max(0, (prior?.brake ?? 0) - 0.17);
      if (retain || walk > 0 || landing || brake > 0) {
        const theta = turnGoal;
        const limit = gait?.release != null ? 0.28 : 0.36;
        const facing = oldYaw + Math.max(-limit, Math.min(limit, delta));
        // Releasing movement changes the recovery, never the frame clock.
        const poseAge = progress;
        this.travel = {
          at: retain ? prior?.at : null,
          origin: prior?.origin ?? previous,
          yaw: prior?.yaw ?? theta,
          contact: retain ? contact : null,
          facing,
          air: !!(retain && prior?.air && this.airPath),
          jumpAt: prior?.jumpAt ?? null,
          walk,
          landAt,
          mode,
          stepYaw: foot?.yaw ?? theta,
          stop: foot?.stop ?? null,
          backFlip: !!(this.airPath?.backFlip ?? (landing && prior?.backFlip)),
          brake,
          leadLeft: foot?.stop?.left ?? prior?.leadLeft,
          speed: dist,
          poseAge: retain ? poseAge : -1,
          carried: progress >= 0 && progress < 7 ? (prior?.carried ?? null) : null,
          slowing: !running && walk > 0,
          gait,
          phase: gait
            ? (gait.phase + 0.25) % 1
            : ((prior?.phase ?? 0) + (running || braking ? dist / 2.89 : 0)) % 1,
        };
      } else this.travel = null;
    } else this.travel = null;
    if (this.events.some((e) => e.type === 'hit')) this.flashUntil = world + c.hitFlashDuration;
    this.combatTick++;
    this.tick++;
    return this.#commit();
  }
  exportReplay() {
    if (!this.options.record) throw Error('Replay capture disabled');
    return encodeReplay(this.catalog, this.options, this.record, this.policy);
  }
}

export function replay(catalog, log, policy, observe = () => {}) {
  policy = resolveReplayPolicy(catalog, log, policy);
  const game = new CombatSession(catalog, { ...log.options, record: false }, policy);
  for (const packet of log.packets) {
    if (packet.control === 'pause') {
      game.suspend();
      continue;
    }
    if (packet.control === 'resume') {
      game.resume();
      continue;
    }
    const state = game.step(packet);
    if (decisionTrace(state, packet) !== packet.result)
      throw Error('Replay decision mismatch at tick ' + state.tick);
    observe(state);
  }
  return game.snapshot();
}

// Clock time is supplied by the host. Drain timestamped inputs at tick boundaries.
// Catch-up work is bounded per call. Outstanding ticks are never silently skipped.
export class PracticeDriver {
  constructor(session, port = new InputPort(session.catalog.tuning), maxSteps = 6) {
    if (!Number.isInteger(maxSteps) || maxSteps < 1) throw RangeError('maxSteps');
    this.session = session;
    this.input = port;
    this.fps = session.catalog.practice.practiceFps;
    this.maxSteps = maxSteps;
    this.origin = null;
  }
  advance(ms, observe = () => {}) {
    if (!Number.isFinite(ms)) throw RangeError('Time');
    if (this.session.paused) return 0;
    this.origin ??= ms - (this.session.tick * 1000) / this.fps;
    let n = 0;
    while (n < this.maxSteps && !this.session.paused) {
      const at = this.origin + (this.session.tick * 1000) / this.fps;
      if (!due(at, ms)) break;
      // Keep the original simulation tick and commit only once. A short
      // release that arrives one callback late must not follow a published heavy.
      if (!due(at + 1000 / this.fps, ms) && this.input.pendingHold?.(at)) break;
      const current = this.session.timeline.current(this.session.tick);
      // A press from 132F reaches the existing 300ms threshold exactly
      // at 150F. Resolve that hold before the slot is read for the last time.
      const filmOpen =
        current?.id === 'liberation' &&
        this.session.catalog.actions[current.id].end - current.frame <= liberationLead
          ? 'open'
          : this.session.timeline.pending?.gate === 'liberation'
            ? 'release'
            : false;
      const state = this.session.step(
        this.input.drain(
          at,
          this.session.owner === 'ako' &&
            this.session.jumpAt !== null &&
            this.session.tick < this.session.landingTick(),
          this.session.evadeFX && this.session.tick - this.session.evadeFX.at <= evadeLast
            ? this.session.tick - this.session.evadeFX.at < evadeFirst
              ? 'closed'
              : 'open'
            : false,
          filmOpen
        )
      );
      for (const event of state.events) {
        if (event.type === 'swap-accepted') this.input.releaseOwner(event.edge);
        // Contacts are resolved after input on the same tick. Retire any
        // pending down edge on frame zero so its up cannot leak into 20F.
        if (event.type === 'evade-contact' && state.evadeFX?.at === state.tick)
          this.input.cancelAttack({ at, seq: Number.MAX_SAFE_INTEGER });
        if (event.type === 'dodge' || event.type === 'jump' || event.type === 'blink-request')
          this.input.cancelAttack(event.edge);
      }
      const cut = this.session.catalog.actions[state.action?.id];
      if (cut?.flags?.includes('stop-world') && cut.end - state.action.frame > liberationLead)
        this.input.cancelAttack();
      if (this.session.paused) this.input.suspend();
      observe(state);
      n++;
    }
    return n;
  }
  pause() {
    this.session.suspend();
    this.input.suspend();
    this.origin = null;
  }
  resume() {
    this.input.resume(this.session.view);
    this.session.resume();
    this.origin = null;
  }
  reset() {
    this.session.reset();
    this.input.reset();
    this.origin = null;
  }
}
