// Only the pilot holds input. Detached attacks and concerto belong to the caster.
export const party = Object.freeze(['ako', 'sanhua', 'verina']);

export function practiceSettings(options) {
  if (options.preset === undefined) return options;
  if (options.preset !== 'cycle') throw RangeError('Unknown practice preset');
  return {
    ...options,
    owner: options.owner ?? 'sanhua',
    resources: { energy: 45, drops: 1, ...options.resources },
    allies: { ...options.allies, sanhua: 100, verina: 100 },
  };
}

export class Party {
  constructor(session, meter) {
    this.session = session;
    this.meter = meter;
    this.limit = session.catalog.resources.concertoCap;
    this.allies = { ...session.options.allies, sanhua: this.limit, verina: this.limit };
    for (const [id, n] of Object.entries(this.allies)) {
      if (!['sanhua', 'verina'].includes(id) || !Number.isInteger(n) || n < 0 || n > this.limit)
        throw RangeError('Invalid ally concerto');
    }
    this.serial = 0;
    this.entry = null;
    this.waiting = null;
  }
  gauge(owner) {
    return owner === 'ako' ? this.meter.values.concerto : this.allies[owner];
  }
  // Capture before residual hits, including hits on the swap frame itself.
  request(to, point) {
    const from = this.session.owner;
    const before = this.gauge(from);
    return { from, to, before, ready: before === this.limit, point };
  }
  commit(request, t, emit) {
    const { from, to, before, ready, point } = request;
    const swapId = ++this.serial;
    const intro = ready && !!request.target;
    const outro = ready && from === 'ako';
    const entry = (this.entry = {
      swapId,
      from,
      to,
      before,
      ready,
      intro,
      outro,
      at: t,
      effect: 'SwapEntry',
      entryMode: intro ? 'intro' : 'ordinary',
      target: request.target?.id ?? null,
      distance: request.entryDistance,
      ...(request.plan ? { partner: request.plan } : {}),
      spawn: { x: point.x, y: point.y, z: point.z },
    });
    emit({ type: 'party-change', ...entry });
    if (ready && from === 'ako') {
      emit({ type: 'concerto-spent', swapId, owner: from, amount: before });
    }
    if (outro) {
      this.waiting = { swapId, body: this.session.field.actor };
      emit({ type: 'outro-queued', owner: from, swapId });
    }
    this.session.owner = to;
    this.session.field.actor = point;
    emit({ type: 'owner', swapId, previous: from, owner: to });
    return entry;
  }
  takeOutro() {
    const item = this.waiting;
    this.waiting = null;
    return item;
  }
  snapshot(busy) {
    const active = this.session.owner;
    return {
      active,
      portraits: party.filter((id) => id !== active),
      concerto: { ako: this.gauge('ako'), ...this.allies },
      lastChange: this.entry && { ...this.entry },
      pendingOutro: this.waiting?.swapId ?? null,
      akoBusy: !!(busy || this.waiting),
    };
  }
}
