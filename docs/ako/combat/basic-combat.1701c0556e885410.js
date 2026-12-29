import { endTravel } from '/docs/ako/runtime/route-travel.91decf604ddb646d.js';
import { ContactLedger } from '/docs/ako/combat/timeline.1ab2c9a15d3b89de.js';
import { Flights } from '/docs/ako/combat/flights.214b9224fefa243a.js';
import { Resources } from '/docs/ako/combat/resources.68fed82e8e97d29f.js';
import { DodgeBranch } from '/docs/ako/combat/dodge-branch.515fda21989d7d6d.js';
import { volumeAt, touches, rockAt, rockPath, clawPaths } from '/docs/ako/combat/attack-volumes.4bf71a60283d64ed.js';
import { offset, facing } from '/docs/ako/combat/strike.42d488ae93cf99f1.js';
import { moveAttack, nextPath, playback } from '/docs/ako/combat/attack-movement.30eae1295d1423fd.js';

import { Party, party } from '/docs/ako/combat/party.f90b65ac374daf48.js';
import { land } from '/docs/ako/combat/intro.eb6f08a7d1bd94d4.js';
export { party };
const supported = (id) =>
  ['heavy', 'skill', 'liberation', 'counter.melee', 'counter.ranged'].includes(id) ||
  /^(melee|ranged|enhanced)\.[1-5]$/.test(id);
// Page 19. The entering Ako uses the selected live target within 12 metres.
// Only the departing pilot's gauge at the request tick can enable an intro.
// Partners are practice stand-ins. They share the acquisition range and use
// a ground entry near the target. They do not gain an attack or reward.
const introRange = 12;
// Ground contact is chosen once, in world space. The camera and mesh do not
// feed their later offsets back into targeting, hit tests or steering.
function partnerSeat(a, e, yaw, stick, valid, charged) {
  const sn = Math.sin(yaw),
    cs = Math.cos(yaw),
    dist = (u, v) => Math.hypot(u.x - v.x, u.z - v.z);
  const axis = charged && e ? Math.atan2(e.x - a.x, e.z - a.z) : yaw;
  const side = stick.x * cs - stick.z * sn,
    front = stick.x * sn + stick.z * cs;
  const across = (q) => (q.x - a.x) * cs - (q.z - a.z) * sn;
  const z = (q) => (q.x - a.x) * sn + (q.z - a.z) * cs;
  const center = charged && e ? e : a;
  const range = charged && e ? Math.max(1.44, (e.r || 0.45) + 1.07) : 1.68;
  let best = null,
    cost = Infinity;
  // Prefer the open shoulder in the existing view. A lateral command
  // dominates the tie breaker, including on the exact swap tick.
  for (const dr of [0, 0.45, 0.94, 1.42]) {
    for (const angle of [
      65, -65, 48, -48, 83, -83, 32, -32, 100, -100, 15, -15, 0, 120, -120, 145, -145, 180,
    ]) {
      const phi = axis + (angle * Math.PI) / 180,
        r = range + dr;
      const q = { x: center.x + Math.sin(phi) * r, z: center.z + Math.cos(phi) * r };
      if (!valid(q)) continue;
      const gap = dist(a, q),
        lat = across(q),
        rel = lat - (e ? across(e) : 0);
      const nearEnemy = charged && e ? Math.max(0, 1.28 - Math.abs(rel)) : 0;
      const wanted = side > 0.08 ? 1 : side < -0.08 ? -1 : e && across(e) > 0.08 ? -1 : 1;
      const wrong = wanted * lat < 0.08;
      const heading =
        charged && e
          ? Math.abs(Math.abs(angle) - (front > 0.23 ? 92 : front < -0.23 ? 43 : 65))
          : Math.abs(Math.abs(angle) - 72);
      const score =
        dr * 0.65 +
        heading * 0.012 +
        0.52 * Math.abs(Math.min(gap, 2.05) - 2.05) +
        Math.max(0, 1.52 - Math.abs(lat)) * 2.9 +
        nearEnemy * 1.1 +
        Math.max(0, 1.6 - gap) * 5 +
        (wrong ? (Math.abs(side) > 0.08 ? 8 : 0.23) : 0) -
        (0.13 * (side * lat + front * z(q))) / Math.max(gap, 0.1);
      if (score < cost) {
        cost = score;
        best = q;
      }
    }
  }
  return best;
}
// The two partners are practice actors. Their wind-up is a visual cue,
// never an extra attack, an input lock, or a new damage event.
function partnerPlan(a, b, yaw, intro, outro) {
  const gap = Math.hypot(b.x - a.x, b.z - a.z);
  const landing = intro ? Math.min(14, 9 + Math.round(0.53 * gap)) : 5;
  const ready = intro ? landing + 9 : outro ? 13 : 8;
  return {
    x: a.x,
    z: a.z,
    dx: b.x - a.x,
    dz: b.z - a.z,
    yaw,
    landing,
    ready,
    mid: intro ? Math.min(9, landing - 2) : 4,
    side: (b.x - a.x) * Math.cos(yaw) - (b.z - a.z) * Math.sin(yaw) >= 0 ? 1 : -1,
    strength: intro ? 1 : outro ? 0.62 : 0.38,
    intro,
    outro,
  };
}

function selectEntry(session, team, to) {
  const field = session.field,
    origin = field.actor;
  const request = team.request(to, null);
  const target = targetFor(field, session.options.targetId);
  const distance = target ? Math.hypot(target.x - origin.x, target.z - origin.z) : Infinity;
  request.target = request.ready && distance <= introRange + 1e-9 ? target : null;
  request.approach = request.target ? facing(origin, target) : (origin.yaw ?? 0);
  request.entryDistance = target ? distance : null;
  request.eyeYaw = session.view.yaw;
  return request;
}
function entryPoint(field, request, remaining) {
  const a = field.actor,
    b = field.bounds;
  // Never pass the departing character's root track, altitude, facing override
  // or collision markers to the new actor.
  const body = { id: a.id, x: a.x, z: a.z, y: 0, r: a.r, h: a.h, floorY: 0, yaw: a.yaw ?? 0 };
  const r = body.r,
    target = request.target;
  function valid(p, other, space) {
    if (p.x < b.left + r || p.x > b.right - r || p.z < b.near + r || p.z > b.far - r) return false;
    if (other && Math.hypot(other.x - p.x, other.z - p.z) < r + other.r - 0.000001) return false;
    return field.enemies.every(
      (e) => e.y >= body.h || Math.hypot(e.x - p.x, e.z - p.z) >= r + e.r + space - 1e-8
    );
  }
  function place(p) {
    return { ...body, x: p.x, z: p.z, yaw: target ? facing(p, target) : body.yaw };
  }
  // Ako's authored stomp supplies the active transform. This point is her
  // safe return if the stomp is interrupted above a blocked landing area.
  if (request.from === 'ako' && request.to !== 'ako' && (target || remaining)) {
    const safe = (p) =>
      valid(p, remaining, 0.15) &&
      (field.walls || []).every((w) => Math.hypot(p.x - w.x, p.z - w.z) >= (w.r || 0) + r + 0.06);
    const seat = partnerSeat(
      a,
      target,
      request.eyeYaw,
      field.steering || { x: 0, z: 0 },
      safe,
      !!target
    );
    if (seat) return place(seat);
  }
  if (target && request.to !== 'ako') {
    const yaw = request.approach;
    const distance = target.r + r + 0.15;
    for (const extra of [0, 0.45, 0.9, 1.35]) {
      for (let i = 0; i < 13; i++) {
        const aim = yaw + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 12;
        const p = offset({ ...target, yaw: aim }, 0, 0, -(distance + extra));
        if (valid(p, remaining, 0.15)) return place(p);
      }
    }
  }
  // Ordinary idle swaps stay in place. A continuing outgoing action needs
  // distinct space. Start on its 5 o'clock side, then check other angles.
  if (valid(body, remaining, 0)) return place(body);
  for (const radius of [1.2, 2.4, 3.6]) {
    for (let i = 0; i < 12; i++) {
      const angle = ((i - 5) * Math.PI) / 6;
      const p = offset(body, Math.sin(angle) * radius, 0, Math.cos(angle) * radius);
      if (valid(p, remaining, 0)) return place(p);
    }
  }
  // If a crowd filled the landing area, keep the nearest safe position.
  for (let i = 1; i <= 96; i++) {
    for (let k = 0; k < 32; k++) {
      const p = offset(
        body,
        Math.sin((k * Math.PI) / 16) * i * 0.5,
        0,
        Math.cos((k * Math.PI) / 16) * i * 0.5
      );
      if (valid(p, remaining, 0)) return place(p);
    }
  }
  return null;
}
function targetFor(field, id) {
  if (id !== undefined) return field.enemies.find((e) => e.id === id);
  const a = field.actor;
  const dist = (e) => Math.hypot(e.x - a.x, e.z - a.z);
  return field.enemies.reduce((best, e) => (!best || dist(e) < dist(best) ? e : best), null);
}
function connect(run, index, target, emit) {
  const { execution, id, owner, spec, ledger } = run;
  if (!ledger.contact(index, target.id)) return false;
  emit({
    type: 'strike',
    owner,
    id,
    execution,
    index,
    target: target.id,
    kind: spec.contacts[index].kind === 'launch' ? 'projectile' : spec.contacts[index].kind,
  });
  if (spec.resources?.firstHit && ledger.award('firstHit'))
    emit({ type: 'first-hit', id, execution, owner, grant: spec.resources.firstHit });
  return true;
}
export function basicPolicy(catalog) {
  let restingLink, session, stance, run, swap, residual, flights, previous, meter, dodge, team;
  function pose(r) {
    if (!r) return null;
    const { motion, next, effects } = r.spec;
    const linked = motion.linked && session.timeline.pending?.id === next && r === run;
    const clip = linked ? motion.linked : motion.primary;
    const map = motion.recoveryMap;
    const frame =
      map && r.frame >= map[0][0]
        ? map[0][1] + ((r.frame - map[0][0]) * (map[1][1] - map[0][1])) / (map[1][0] - map[0][0])
        : r.frame;
    return {
      id: r.id,
      initialStance: r.initialStance,
      owner: r.owner,
      execution: r.execution,
      frame: r.frame,
      ...(r.entryFrom ? { entryFrom: r.entryFrom } : {}),
      clip: clip.id,
      clipFrame: clip.offset + frame,
      effects,
      volume: r.volume,
      claws: clawPaths(r),
      rock: r.lifting,
      aim: r.aim && { ...r.aim },
      ...playback(r),
      ...(r.rock ? { impact: { ...r.rock.end } } : {}),
      target: r.target?.id,
    };
  }
  function update(run, a, emit) {
    if (run.id === 'blink.success' && session.field.blink) {
      const b = session.field.blink;
      run.target = b.retained ?? session.field.enemies.find((e) => e.id === b.owner) ?? run.target;
    }
    run.frame = a.frame;
    run.linked = Boolean(
      run.spec.motion.linked &&
        session.timeline.pending?.id === run.spec.next &&
        a.owner === session.owner
    );
    if (run.id === 'outro') {
      run.anchor ??= { x: run.body.x, z: run.body.z, yaw: run.body.yaw ?? 0 };
      moveAttack(run, a.frame, session.field);
      Object.assign(run.body, run.anchor, { y: 0 });
      delete run.body.travel;
      delete run.body.restricted;
      delete run.body.cutArrival;
    } else {
      const air = session.airStrike;
      // Start the normal route on the press. Pin the player's position during
      // the two silhouettes. Keep authored heading, keys and the attack clock.
      if (air && a.frame === 0 && run.body === session.field.actor) run.airOrigin = air.origin;
      moveAttack(run, a.frame, session.field);
      if (air && run.body === session.field.actor && a.frame < 10) {
        const b = run.body,
          p = air.origin;
        b.x = p.x;
        b.z = p.z;
        b.y = a.frame < 6 ? p.y : 0;
        // Cast effects follow a continuous descent across the invisible cut.
        // The character silhouette itself uses the instantaneous body height.
        const u = a.frame / 9;
        b.groundOffset = p.y * (1 - u * u * (3 - 2 * u));
      }
    }
    run.volume = volumeAt(run);
    const p = run.spec.projectile;
    if (p?.trajectory === 'cycloid' && a.frame >= p.liftFrom && a.frame <= p.launch) {
      run.rock = rockPath(run, session.field);
      run.lifting = a.frame < p.launch ? rockAt(run.rock, p, a.frame) : null;
    }
    if (p?.launch === a.frame) flights.fire(run, session.combatTick, session.field.bounds, emit);
    if (run.spec.resources?.switchModeAt === a.frame) {
      stance = stance === 'melee' ? 'ranged' : 'melee';
      emit({ type: 'stance', stance, id: a.id, owner: a.owner, execution: a.execution });
    }
  }
  function hit(run, emit) {
    const { id, spec, volume, frame, execution, owner } = run;
    if (spec.projectile) return;
    const sustained = volume?.type === 'capsule';
    spec.contacts.forEach(({ at, shape, emission }, index) => {
      if (emission ? !sustained || index !== volume.index : at !== frame) return;
      const end = emission ? (spec.contacts[index + 1]?.at ?? emission[1]) - 1 : at;
      // A missing owner never turns into the nearest surviving opponent.
      if (id === 'blink.success' && session.field.blink?.retained) {
        if (frame === end)
          emit({ type: 'strike-miss', owner, id, execution, index, reason: 'target-lost' });
        return;
      }
      session.field.enemies.forEach((enemy, i) => {
        if (touches(run, shape, previous[i], enemy) && connect(run, index, enemy, emit))
          run.landed.add(index);
      });
      if (frame === end && !run.landed.has(index))
        emit({ type: 'strike-miss', owner, id, execution, index });
    });
  }
  function select(cmd, active) {
    if (cmd.type !== 'attack')
      return ['skill', 'liberation', 'heavy'].includes(cmd.type) ? cmd.type : null;
    const enhanced = meter.enhanced && active?.id !== 'enhanced.5';
    if (cmd.air) return (enhanced ? 'enhanced' : stance) + '.1';
    if (active?.id === 'blink.success' || (!active && dodge.success && session.evadeFX))
      return enhanced ? 'enhanced.3' : 'counter.' + stance;
    const family = enhanced ? 'enhanced' : stance;
    const next = catalog.actions[active?.id]?.next;
    return next?.startsWith(family + '.') ? next : family + '.1';
  }
  function createRun(a, inherit, body = session.field.actor) {
    const { field } = session;
    body.yaw ??= session.view.yaw;
    return {
      id: a.id,
      initialStance: stance,
      execution: a.execution,
      owner: a.owner,
      body,
      spec: catalog.actions[a.id],
      target: inherit ?? targetFor(field, session.options.targetId),
      ledger: new ContactLedger(),
      landed: new Set(),
    };
  }
  function startOutro(t, emit) {
    if (!team.waiting || residual || flights.active) return;
    const { swapId, body } = team.takeOutro();
    const a = session.timeline.detached('outro', t, 'ako', swapId, emit);
    body.y = 0;
    residual = createRun(a, null, body);
    residual.action = a;
    update(residual, a, emit);
  }
  function requiredEnd(spec) {
    // Blink waiting contains no attack. Intro, in contrast, still owes its landing.
    if (spec.id === 'blink') return 0;
    return spec.movement.landAt ?? spec.actionEnd;
  }
  return {
    replayId: 'ako-party-v1',
    reset(s) {
      session = s;
      stance = s.options.stance ?? 'melee';
      if (!['melee', 'ranged'].includes(stance) || !party.includes(s.owner))
        throw RangeError('Unknown stance or owner');
      restingLink = run = residual = swap = previous = null;
      flights = new Flights();
      meter = new Resources(catalog, s.options.resources);
      dodge = new DodgeBranch(s);
      team = new Party(s, meter);
    },
    resolve: select,
    reselect: (cmd, a) => (cmd.type === 'attack' ? select(cmd, a) : cmd.id),
    eligible: (id) => session.owner === 'ako' && supported(id) && meter.ready(id),
    onEvent(e, emit) {
      if (e.type === 'finish' && e.id === 'intro' && run?.execution === e.execution)
        land(run, session.field);
      meter.receive(e, emit);
      if (['owner', 'start', 'dodge', 'jump'].includes(e.type)) dodge.success = false;
    },
    defense: () => dodge.defense(run),
    neutralDodge(t, emit) {
      session.timeline.start('blink', t, session.owner, emit);
    },
    cinematic(t, a) {
      if (a.frame === 0) {
        if (run?.path && run.body === session.field.actor)
          moveAttack(run, run.frame + 1, session.field);
        session.field.actor.y = 0;
        run = createRun(a);
      }
      run.frame = a.frame;
      moveAttack(run, a.frame, session.field);
    },
    canEvade: () => session.owner === 'ako',
    acceptSwap(cmd) {
      const owner = party[Number(cmd.type.at(-1)) - 1];
      if (
        !owner ||
        owner === session.owner ||
        session.dash ||
        session.jumpAt !== null ||
        (owner === 'ako' && (residual || team.waiting))
      )
        return false;
      const request = selectEntry(session, team, owner);
      request.point = entryPoint(session.field, request, null);
      if (!request.point) return false;
      swap = request;
      return true;
    },
    beginFrame(t, emit) {
      meter.begin(t, session.combatTick, emit);

      if (residual) {
        const a = residual.action;
        const frame = t - a.started;
        if (frame >= requiredEnd(residual.spec)) {
          if (residual.id === 'intro') land(residual, session.field);
          if (frame === residual.spec.movement.recoilEnd)
            moveAttack(residual, frame, session.field);
          emit({ type: 'finish', ...a, frame, reason: 'residual-end' });
          residual = null;
        } else {
          residual.action = {
            ...a,
            frame,
            phase: frame < residual.spec.actionEnd ? 'action' : 'performance',
            canCancel: false,
            canSwap: false,
          };
          const grant = residual.spec.resources?.atFrame;
          if (grant?.frame === frame) emit({ type: 'resource-due', ...residual.action, grant });
          session.timeline.signals(residual.action, emit);
        }
      }
      startOutro(t, emit);
    },
    afterBegin(t, emit, input) {
      dodge.begin(t, emit, input);
    },
    beforeField(t, a, emit) {
      const field = session.field;
      let inherit,
        carry,
        isBlinkChain = false;
      if (restingLink) {
        if (
          !run &&
          a &&
          t <= restingLink.until &&
          restingLink.next === a.id &&
          session.owner === restingLink.owner &&
          (session.options.targetId === undefined ||
            session.options.targetId === restingLink.target?.id)
        ) {
          carry = restingLink.carry;
          inherit = restingLink.target;
        }
        if (
          a ||
          swap ||
          session.dash ||
          session.jumpAt !== null ||
          t > restingLink.until ||
          !session.timeline.linkAt(t)
        )
          restingLink = null;
      }
      if (run && run.execution !== a?.execution) {
        const done = session.events.find(
          (e) => e.type === 'finish' && e.execution === run.execution
        );
        if (
          run.path &&
          run.id !== 'intro' &&
          done &&
          ['replace', 'end'].includes(done.reason) &&
          !session.dash &&
          session.jumpAt === null
        ) {
          if (a) {
            if (run.spec.next === a.id && run.spec.motion?.linked && done.frame === run.spec.cancel)
              run.linked = true;
            if (run.id === 'ranged.4' && a.id === 'ranged.5' && done.frame === run.spec.cancel)
              run.joinedEndpoint = a.id;
            moveAttack(run, done.frame, field);
          }
        }
        if (
          !a &&
          done &&
          run.spec.next &&
          session.timeline.linkAt(t)?.execution === run.execution
        ) {
          restingLink = {
            owner: run.owner,
            next: run.spec.next,
            target: run.target,
            carry: nextPath(run),
            until: session.timeline.linkUntil(done),
          };
        }
        if (a && run.id === 'blink.success') inherit = run.target;
        if (
          a &&
          run.spec.next === a.id &&
          (session.options.targetId === undefined || run.target?.id === session.options.targetId)
        ) {
          inherit = run.target;
          carry = nextPath(run);
        }
        if (a && run.blinkChain && run.spec.next === a.id) {
          inherit = run.target;
          carry = nextPath(run);
        }
        isBlinkChain = !!(a && run.id === 'blink.success' && !field.blink?.retained);
        endTravel(run.body);
        if (!session.dash && session.jumpAt === null) run.body.y = 0;
        run = null;
      }
      if (a) {
        if (!run) {
          run = createRun(a, inherit);
          run.carry = carry;
          run.blinkChain = isBlinkChain;
        }
        update(run, a, emit);
      }
      if (residual && residual.frame !== residual.action.frame)
        update(residual, residual.action, emit);
      if (swap) {
        const old = session.timeline.detach(t);
        // A final approach on the swap tick may have shifted the outgoing body.
        const stays = old && old.frame < requiredEnd(run.spec);
        const leaving = stays || (swap.from === 'ako' && swap.ready) ? field.actor : residual?.body;
        swap.point = entryPoint(field, swap, leaving) ?? swap.point;
        if (old && old.frame < requiredEnd(run.spec)) {
          residual = run;
          residual.action = { ...old, canCancel: false, canSwap: false };
        } else if (old) emit({ type: 'finish', ...old, reason: 'swap' });
        run = null;
        const entryFrom = swap.to === 'ako' ? { x: field.actor.x, z: field.actor.z } : null;
        const relay =
          swap.from !== 'ako' && swap.to !== 'ako' && !!(team.waiting || residual?.id === 'outro');
        if ((swap.from === 'ako' || relay) && swap.to !== 'ako') {
          swap.plan = partnerPlan(
            field.actor,
            swap.point,
            swap.eyeYaw,
            !!swap.target,
            relay || swap.ready
          );
          swap.plan.relay = relay;
        }
        const entry = team.commit(swap, t, emit);
        if (entry.intro && entry.to === 'ako') {
          session.timeline.start('intro', t, 'ako', emit);
          const a = session.timeline.current(t);
          run = createRun(a, swap.target);
          run.approach = swap.approach;
          run.entryFrom = entryFrom;
          update(run, a, emit);
        }
        swap = null;
        startOutro(t, emit);
      }
      const swing = (r) =>
        r && !r.spec.projectile && (r.volume || r.spec.contacts.some((c) => c.at === r.frame));
      if (flights.active || swing(run) || swing(residual))
        previous = field.enemies.map((e) => ({ ...e }));
    },
    afterField(t, emit) {
      if (dodge.after(t, run, emit)) {
        const a = session.timeline.current(t);
        run = a ? createRun(a, dodge.attacker) : null;
        if (run) update(run, a, emit);
      }
      if (run) hit(run, emit);
      if (residual) hit(residual, emit);
      if (flights.active)
        flights.step(session.combatTick, session.field.enemies, previous, connect, emit);
    },
    presentation() {
      return {
        combat: {
          stance,
          party: team.snapshot(residual),
          resources: meter.snapshot(),
          cameraOwner: session.owner,
          motion: pose(run),
          outgoing: pose(residual),
          projectiles: flights.snapshot(),
          residual: residual && { ...residual.action, body: { ...residual.body } },
        },
      };
    },
  };
}
