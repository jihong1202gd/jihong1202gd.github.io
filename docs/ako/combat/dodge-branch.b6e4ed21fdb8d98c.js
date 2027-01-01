import { moveDoes, moveOf } from '/docs/ako/moves.c350cd148c79944a.js';
import { arrivalFor } from '/docs/ako/combat/blink-rules.e2980ef73c07e71a.js';
import { facing } from '/docs/ako/combat/strike.42d488ae93cf99f1.js';

export class DodgeBranch {
  constructor(session) {
    this.s = session;
    this.clear();
  }
  clear() {
    this.pending = null;
    this.attacker = null;
    this.success = false;
  }
  begin(t, emit, input) {
    const { timeline } = this.s;
    const a = timeline.current(t);
    if (
      moveDoes(a?.id).waits &&
      (input.x || input.z) &&
      !input.commands.some((c) => c.type.startsWith('party') && a.canSwap)
    )
      timeline.interrupt(t, 'direction', emit);
    if (this.s.events.some((e) => moveDoes(e.id).waits && e.reason === 'end'))
      timeline.start('blink.expiry', t, 'ako', emit);
  }
  defense(run) {
    if (this.pending) return { invulnerable: true };
    const { invulnerableUntil } = moveOf(run?.id);
    if (invulnerableUntil) return { invulnerable: run.frame < invulnerableUntil };
    if (!moveDoes(run?.id).waits) return;
    const [lo, hi] = run.spec.window;
    if (run.frame >= lo && run.frame < hi) return { fog: this.s.catalog.practice.fogRadius };
  }
  finish(t, emit, attacker, source, retained = null) {
    const { field, timeline } = this.s;
    const a = field.actor,
      from = { x: a.x, y: a.y, z: a.z };
    const { point, kind } = arrivalFor(field, attacker);
    const yaw = kind === 'ground' ? (attacker.yaw ?? 0) + Math.PI : facing(point, attacker);
    // The capture carries a stable owner ID even when a new aim is supplied.
    this.attacker = attacker;
    this.pending = null;
    field.pursuit = null;
    const to = { x: point.x, y: 0, z: point.z };
    field.blink = {
      from,
      to,
      kind,
      owner: attacker.id,
      at: t,
      source,
      distance: Math.hypot(from.x - attacker.x, from.z - attacker.z),
      retained,
    };
    Object.assign(a, to, { yaw });
    field.teleported = true;
    timeline.start('blink.success', t, 'ako', emit);
    emit({
      type: 'blink-success',
      target: attacker.id,
      owner: 'ako',
      kind,
      source,
      distance: field.blink.distance,
      retained: !!retained,
    });
    return true;
  }
  after(t, run, emit) {
    const s = this.s,
      field = s.field;
    if (this.pending) {
      const { at, attacker, source } = this.pending;
      if (t >= at) return this.finish(t, emit, attacker, source, attacker);
      return false;
    }
    if (s.events.some((e) => e.type === 'evade-contact')) this.success = true;
    if (s.events.some((e) => e.type === 'hit')) {
      this.clear();
      if (moveDoes(run?.id).waits) {
        s.timeline.interrupt(t, 'hit', emit);
        return true;
      }
    }
    // Preserve first contact in the field's stable event order. Owner is the
    // attacking body for a melee volume and the originating body for a shot.
    const hit = s.events.find((e) => e.type === 'mist-contact');
    if (!hit || !moveDoes(run?.id).waits) return false;
    const attacker = field.enemies.find((e) => e.id === hit.owner);
    if (!attacker) return false;
    const source = hit.direct ? 'direct' : 'projectile';
    if (!attacker.loss) return this.finish(t, emit, attacker, source);
    const saved = { ...attacker };
    this.pending = { at: t + 6, attacker: saved, source };
    field.pursuit = { at: t + 6, id: saved.id, cause: saved.loss };
    if (saved.loss === 'dead') {
      field.enemies = field.enemies.filter((e) => e.id !== saved.id);
      field.timeline.delete(saved.id);
    } else {
      const dx = attacker.x + 7 + attacker.r <= field.bounds.right ? 7 : -7;
      attacker.x += dx;
      if (field.drill === 'blink') attacker.loss = 'dead';
    }
    s.timeline.interrupt(t, 'pursuit', emit);
    emit({ type: 'blink-lost', owner: 'ako', target: saved.id, last: saved, cause: saved.loss });
    return true;
  }
}
