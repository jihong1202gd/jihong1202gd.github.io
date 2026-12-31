import { actionOf } from '/docs/ako/actions.2714b64e72026e1c.js';
import { bindCapture } from '/docs/ako/fx/blink-center.0f61e8e2f71c1c4f.js';
import { actorRadius, clamp, ease, ringPoints, drillEnvelope, visibleHitEnemies } from '/docs/ako/geometry.eb39cfdfd1283f05.js';
import { blinkStaging } from '/docs/ako/blink-staging.2a555e8c169cc392.js';
import { blinkChainPhase } from '/docs/ako/frame-source.c5e8ac0fea39b53e.js';
import { createInk } from '/docs/ako/diagram/ink.094bdba10a4b98e6.js';
import { createPieces } from '/docs/ako/diagram/pieces.80b80fa153c655fc.js';
import { createImpacts } from '/docs/ako/diagram/impacts.48105f375d90fa0f.js';
import { createStrikes } from '/docs/ako/diagram/strikes.43b121c84eb0aeff.js';
import { createCues } from '/docs/ako/diagram/cues.553e35bac51fd591.js';
import { createBlinkMarks } from '/docs/ako/diagram/blink.d0f3c2e68d5d3799.js';

export function createDiagramPresenter({ canvas, panel, font, $, query, trace, markBlinkOutcome }) {
  // The parts below share this plan: its canvas, its scale and the route on show.
  const plan = { font, trace, actionFrame };
  // Keep path rasterization out of the live WebGL queue.
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  let route,
    visibleImpacts = [];
  const readFrame = (f) => route.read(f);
  const playbackStart = () => route.first;
  plan.meter = 36;
  let plotX = 235;
  const plotY = 175;
  const screen = (point) => [plotX + point.z * plan.meter, plotY - point.x * plan.meter];

  function drawMovement(state) {
    if (!actorOnField(state)) return;
    const f = transportFrame(state),
      start = playbackStart();
    const previous = readFrame(Math.max(start, f - 1));
    const distance = Math.hypot(state.actor.x - previous.actor.x, state.actor.z - previous.actor.z);
    if (distance > 0.001 && actorOnField(previous) && !state.actor.cutArrival) {
      // A dissolve changes locations without travelling along the chord.
      const trail = [];
      for (let lag = 0; lag <= 6 && f - start >= lag; lag++) {
        const next = lag === 0 ? state : lag === 1 ? previous : readFrame(f - lag);
        if (!actorOnField(next)) break;
        if (lag % 2 === 0) trail.unshift(screen(next.actor));
        if (next.actor.cutArrival) break;
      }
      ctx.save();
      ctx.globalAlpha = 0.54;
      for (const [x, y] of trail.slice(0, -1)) plan.circle(x, y, 2.4, '#e0e4e8', '#606773', 1);
      plan.arrowPath(trail, '#606773', 1.85, true);
      ctx.restore();
    }
    if (state.actor.y > 0.05) {
      const [x, y] = screen(state.actor);
      const radius = plan.meter * (0.39 + 0.13 * clamp(state.actor.y / 2));
      ctx.save();
      ctx.setLineDash([2, 3]);
      plan.circle(x, y, radius, null, plan.swift.motion, 1.4);
      ctx.restore();
    }
  }

  function transportFrame(state) {
    return state.chainFrame !== undefined
      ? state.chainFrame - route.blinkChain.prefix
      : (state.cycleFrame ?? state.f);
  }

  function actionFrame(state, localFrame) {
    return readFrame(transportFrame(state) - state.f + localFrame);
  }

  function actorOnField(state) {
    return (
      !state.akoHidden &&
      !(state.p.move === 'outro' && state.done) &&
      (blinkStaging(state)?.bodyOpacity ?? 1) > 0
    );
  }

  function drawDiagram(state, pose, trails = []) {
    const { p, actor, target, enemies, form, contact, swapped, done, counter } = state;
    const incoming = pose?.incoming ?? state.incoming;
    plan.mapNames.length = 0;
    const on = actorOnField(state) && pose?.visible !== false;
    const impactPulse = plan.attackPulse(state);
    if (p.move === 'blinkSuccess' && !route.blinkChain)
      plan.meter = Math.min(30, 560 / (Math.abs(target.z) + 1));
    ctx.setTransform(ctx.canvas.width / 840, 0, 0, ctx.canvas.height / 360, 0, 0);
    ctx.fillStyle = '#fafbfc';
    ctx.fillRect(0, 0, 840, 360);
    const cell = plan.meter * 2;
    for (let x = plotX % cell; x < 840; x += cell)
      plan.line(
        [
          [x, 0],
          [x, 360],
        ],
        x === plotX ? '#aab3bf' : '#cbd2db',
        x === plotX ? 1.2 : 1
      );
    for (let y = plotY % cell; y < 360; y += cell)
      plan.line(
        [
          [0, y],
          [840, y],
        ],
        y === plotY ? '#aab3bf' : '#cbd2db',
        y === plotY ? 1.2 : 1
      );
    if (state.bomb?.formed) {
      const center = screen(state.bomb),
        size = state.bomb.radius * plan.meter;
      plan.circle(...center, size, '#ad60832c', '#8a5470', 1.5);
      plan.effectOrb(center, size * 0.9, 0.76);
      plan.drawBombSwirl(state.bomb, state.f);
    }
    if (on && !state.blink?.success) drawMovement(state);
    plan.drawBlinkFog(state);
    plan.drawBlinkAttack(state);
    plan.drawEnvelope(state);
    if (state.boulder) {
      const [x, y] = screen(state.boulder),
        size = plan.meter * 1.34 * (state.boulder.formation ?? 1);
      const points = Array.from({ length: 7 }, (_, i) => {
        const angle = (i * Math.PI * 2) / 7 + state.f * 0.043;
        const r = size * (0.82 + (i % 3) * 0.09);
        return [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
      });
      plan.polygon(points, '#9e657d8f', '#74435f', 1.8);
      plan.line([points[1], [x, y], points[3], points[5], [x, y]], '#f5c7d7bb', 1.4);
    }
    if (form?.active && form.type !== 'target') plan.drawHitbox(state, impactPulse);
    plan.drawStrikeTrails(state, trails, pose);
    plan.drawAccessories(state, pose);
    plan.drawImpacts(visibleImpacts, state);
    plan.drawBoulderContact(state);
    if (p.move === 'liberation' && state.f >= 110 && state.f < 150) {
      const age = state.f - 110;
      plan.effectOrb(
        screen(actor),
        plan.meter * (0.48 + 1.06 * ease(age / 22)),
        0.66 * (1 - ease((age - 27) / 13))
      );
    }
    if (
      on &&
      !form?.active &&
      (!done || swapped) &&
      !['outro', 'heading', 'blinkWait', 'blinkExpiry', 'liberation'].includes(p.move) &&
      p.actionId !== 'enhanced.5'
    ) {
      if (p.move !== 'beam' || state.f < p.attacks[0].frame) {
        const distance = Math.hypot(target.x - actor.x, target.z - actor.z);
        const aim =
          p.move === 'beam'
            ? {
              x: actor.x + distance * Math.sin(actor.yaw),
              z: actor.z + distance * Math.cos(actor.yaw),
            }
            : target;
        plan.line([screen(actor), screen(aim)], plan.swift.aim, 1.55, [5, 5]);
      }
    }
    const blinkAttacker = state.blink?.attacker ?? (p.move === 'blinkSuccess' ? target : null);
    if (state.blink?.success || p.move === 'blinkSuccess') plan.drawBlinkFacing(actor, blinkAttacker);
    const showingHit = state.counter ? state.counter.hit : Boolean(form?.active);
    const highlighted = visibleHitEnemies(state);
    const contacts = p.move === 'beam' ? contact.first : null;
    const twoQuickHits = plan.quickTripleHit(state);
    for (const e of enemies) {
      const hit = highlighted.has(e.id);
      const past = contact?.past.has(e.id);
      const contactFrame = contacts?.get(e.id);
      const age = state.f - (contactFrame ?? form?.latest);
      const pulse = contacts ? (contactFrame === undefined ? 0 : 1 - ease(age / 4)) : impactPulse;
      const showMiss =
        !(form?.launch || counter?.projectile || form?.type === 'drill' || p.move === 'beam') &&
        showingHit &&
        (state.counter ? state.counter.active : form?.active);
      const name = hit ? e.id + ' ✓' : past ? e.id + ' ○' : showMiss ? e.id + ' ×' : e.id;
      if (past) {
        ctx.save();
        ctx.setLineDash([3, 3]);
        plan.circle(...screen(e), e.r * plan.meter + 3, null, plan.swift.past, 1.6);
        ctx.restore();
      }
      if (hit && pulse > 0.02) {
        const [x, y] = screen(e);
        const contact = contacts || twoQuickHits;
        const radius = e.r * plan.meter + (contact ? 4.5 + Math.max(0, age) * 2.5 : 3.1);
        ctx.save();
        ctx.globalAlpha = (contact ? 0.82 : 0.75) * pulse;
        plan.circle(x, y, radius, null, '#9e2248', contact ? 2.6 : 1.65);
        ctx.restore();
      }
      const isAttacker = e.id === blinkAttacker?.id;
      plan.pawn(
        isAttacker ? { ...e, yaw: blinkAttacker.yaw } : e,
        hit ? plan.swift.hit : past ? plan.swift.past : plan.swift.idle,
        isAttacker ? name + ' 공격자' : name,
        { above: true, heading: isAttacker, impact: hit ? pulse * 0.58 : 0 }
      );
    }
    if (p.move === 'liberation' && !done) {
      ctx.fillStyle = '#4a4b5012';
      ctx.fillRect(0, 0, 840, 360);
    }
    if (on) {
      ctx.save();
      ctx.globalAlpha =
        (state.outroAlpha ?? 1) * (blinkStaging(state)?.bodyOpacity ?? 1) * (pose?.opacity ?? 1);
      const ranged = state.ranged;
      const charging = ranged && state.f >= ranged.start + 7 && state.f < ranged.attack.frame;
      const released = form?.hand && state.f - form.latest < 3;
      const activeHand = charging ? ranged.hand : released ? form.hand : undefined;
      plan.pawn({ ...actor, r: actorRadius }, plan.swift.ako, '아코', { heading: true, pose, activeHand });
      ctx.restore();
    }
    plan.drawActionDetails(state, pose);
    if (state.partner) {
      plan.drawPartner(state, incoming);
    } else if (state.entrySupport || (swapped && (state.swapAge >= 3 || p.move === 'outro'))) {
      const verina = state.pilot === 'verina';
      const color = verina ? '#657d36' : plan.swift.incoming;
      const age = state.entrySupport ? state.f : state.swapAge - (p.move === 'outro' ? 0 : 3);
      if (age < 8) {
        ctx.save();
        ctx.globalAlpha = 0.65 * (1 - ease(age / 8));
        plan.circle(...screen(incoming), 0.38 * plan.meter + 4 + age, color + '12', color, 1.6);
        ctx.restore();
      }
      plan.pawn({ ...incoming, r: 0.38 }, color, verina ? '벨리나' : '산화', { heading: true });
      if (swapped) {
        const pos = screen(incoming),
          r = 0.38 * plan.meter + 3;
        ctx.save();
        ctx.globalAlpha = 0.62;
        plan.circle(...pos, r, null, color, 1.35);
        ctx.restore();
      }
    }
    plan.placeNames(state, pose, trails);
    plan.drawHeightMiss(state);
    plan.drawDiagramCue(state);
  }

  function syncDiagram(state, pose) {
    const { p, actor, incoming, enemies, form, hits, contact, heightMisses, swapped } = state;
    $('hitContactLabel').textContent = contact ? '현재 접촉' : '판정 범위에 닿은 적';
    $('pastContactLegend').hidden = !contact;
    panel.dataset.contactNow = contact ? [...contact.current].join(',') : '';
    panel.dataset.contactPast = contact ? [...contact.past].join(',') : '';
    panel.dataset.heightMisses = heightMisses.map((enemy) => enemy.id).join(',');
    panel.dataset.boulderFormation = state.boulder?.formation ?? (state.boulder ? 1 : '');
    if (form?.type === 'drill' && form.active) {
      const { center, radius, depth } = drillEnvelope(form);
      panel.dataset.drillEnvelope = JSON.stringify({ center, radius, depth });
    } else panel.dataset.drillEnvelope = '';
    const highlighted = visibleHitEnemies(state);
    panel.dataset.enemyFootprints = JSON.stringify(
      enemies.map((e) => ({
        id: e.id,
        xy: screen(e),
        r: e.r * plan.meter,
        hit: highlighted.has(e.id),
        past: Boolean(contact?.past.has(e.id)),
      }))
    );
    panel.dataset.projection = JSON.stringify({ x: plotX, y: plotY, meter: plan.meter });
    panel.dataset.cue = plan.diagramCue(state);
    canvas.setAttribute('aria-label', '탑뷰 · ' + panel.dataset.cue);
    const arrival = state.partner ? plan.partnerTiming(state) : null;
    const capture = bindCapture(state);
    panel.dataset.partnerPhase = arrival?.phase ?? '';
    panel.dataset.partnerLanding = state.partner?.landing ?? '';
    panel.dataset.partnerReady = state.partner?.ready ?? '';
    panel.dataset.incomingVisible = String(
      arrival
        ? arrival.visible
        : !!(state.entrySupport || (swapped && (state.swapAge >= 3 || p.move === 'outro')))
    );
    panel.dataset.envelopeOwner = capture?.age < 0 ? capture.enemy.id : '';
    panel.dataset.envelopeFrame = capture?.age < 0 ? state.f : '';
    panel.dataset.blinkContact = state.blink?.contact ?? '';
    panel.dataset.blinkSuccess = String(Boolean(state.blink?.success));
    panel.dataset.blinkAttacker = state.blink?.attacker.id ?? '';
    const staging = blinkStaging(state);
    panel.dataset.blinkBodyOpacity = staging?.bodyOpacity.toFixed(3) ?? '';
    panel.dataset.blinkVisibleFog = staging?.fog.map((item) => item.kind).join(',') ?? '';
    panel.dataset.enemyProjectile = state.blink?.projectile
      ? JSON.stringify(state.blink.projectile.center)
      : '';
    if (p.move === 'blinkWait') {
      if (route.p.actionId === 'wait') markBlinkOutcome(state);
      query('.legend .aim-line').parentElement.hidden = !state.blink?.success;
    } else if (route.blinkChain) {
      query('.legend .aim-line').parentElement.hidden = p.move !== 'blinkSuccess';
    }
    panel.dataset.hitPolygon = JSON.stringify(
      form?.active ? ringPoints(form.type === 'drill' ? drillEnvelope(form) : form).map(screen) : []
    );
    const attachedBlink = route.p.actionId === 'wait' || route.blinkChain;
    if (attachedBlink) {
      $('blinkHostileLegend').hidden =
        route.p.actionId !== 'wait' && !state.prelude && !state.blink?.projectile;
      panel.dataset.blinkChainFrame = Math.floor(state.chainFrame ?? state.f);
      panel.dataset.blinkLocalFrame = state.prelude ? '' : Math.floor(state.f);
      panel.dataset.blinkChainPhase = blinkChainPhase(state);
    }
    Object.assign(panel.dataset, {
      page: route.p.page,
      frame: Math.floor(state.cycleFrame ?? state.f),
      mode: route.mode.id,
      hitStarted: String(Boolean(form)),
      hitOn: String(state.counter ? state.counter.hit : Boolean(form?.active)),
      hitboxDepth: form?.depth ?? '',
      hitboxWidth: form?.width ?? '',
      hitboxHeight: form?.height ?? '',
      hitboxKind: form?.type ?? '',
      latestHit: form?.latest ?? '',
      launchHand: form?.active ? (form.hand ?? '') : '',
      launchX: form?.active && form.launch ? form.launch.x.toFixed(4) : '',
      launchZ: form?.active && form.launch ? form.launch.z.toFixed(4) : '',
      casterX: actor.x.toFixed(4),
      casterZ: actor.z.toFixed(4),
      incomingX: (pose?.incoming ?? incoming).x.toFixed(4),
      incomingZ: (pose?.incoming ?? incoming).z.toFixed(4),
      aimDegrees: ((actor.yaw * 180) / Math.PI).toFixed(3),
      hitEnemies: [...hits].join(','),
      missedEnemies: form
        ? enemies
          .filter((e) => !hits.has(e.id))
          .map((e) => e.id)
          .join(',')
        : '',
      control: swapped ? 'incoming' : 'ako',
      cut: String(state.cut),
      actorVisible: String(actorOnField(state) && pose?.visible !== false),
      topPose: pose?.source ?? 'fallback',
      topBlade: String(!!pose?.sword),
      topFrame: pose?.frame ?? '',
      topWhip: pose?.lash?.length ?? 0,
      topStrokes: pose?.strokes?.length ?? 0,
      topFlow: pose?.flow?.age ?? '',
      topOrbs: pose?.orbs?.length ?? 0,
      topParasol: String(!!pose?.parasol),
      topTray: String(!!pose?.tray),
    });
  }
  Object.assign(plan, { ctx, readFrame, screen });
  Object.assign(plan, createInk(plan));
  Object.assign(plan, createPieces(plan));
  Object.assign(plan, createImpacts(plan));
  Object.assign(plan, createStrikes(plan));
  Object.assign(plan, createCues(plan));
  Object.assign(plan, createBlinkMarks(plan));

  return {
    setPage(page) {
      plan.meter =
        {
          rotation: 25,
          wait: 30,
          counter: 30,
          expiry: 30,
          intro: 30,
          resonance: 38,
          stance: 30,
          'melee.3': 32,
          'melee.4': 30,
          'melee.5': 32,
          'ranged.12': 30,
          'ranged.34': 28,
          'ranged.5': 26,
          liberation: 30,
          'enhanced.12': 28,
          'enhanced.34': 29,
          'enhanced.5': 20,
        }[actionOf(page)] ?? 36;
      plotX =
        { rotation: 165, intro: 234, resonance: 141, stance: 340, 'melee.2': 278, 'ranged.5': 280, 'enhanced.5': 386, outro: 312 }[actionOf(page)] ?? 250;
    },
    cue: plan.diagramCue,
    present(packet, { state, pose, trails, impacts, interpolating }) {
      route = packet.route;
      visibleImpacts = impacts;
      drawDiagram(pose?.source === 'rig' ? packet.state : state, pose, trails);
      if (!interpolating) syncDiagram(packet.state, pose);
    },
  };
}
