import { traitsOf } from '/docs/ako/actions.4e2439afa1e7c65c.js';
import { bindCapture } from '/docs/ako/fx/blink-center.0f61e8e2f71c1c4f.js';
import { actorRadius, boulderFlightFrames, clamp, ease, mix, ringPoints, drillEnvelope, drillSpiral } from '/docs/ako/geometry.56b6da59b7253094.js';
import { meleeWindows } from '/docs/ako/impact-model.a706a6a071c83eff.js';

export const strikesNeeds = {
  reads: [
    'actionFrame', 'arrowPath', 'circle', 'ctx', 'effectOrb', 'effectStroke', 'fxGlint',
    'fxInk', 'fxLight', 'fxRose', 'impactDot', 'line', 'meter', 'polygon',
    'projectileEffect', 'readFrame', 'screen', 'streak', 'swift', 'tintCapturedEnemy',
    'trace',
  ],
};

// The reach and the path of an attack.
export function createStrikes(plan) {
  function drawHeartGather(state) {
    const { actor, f } = state;
    const [x, y] = plan.screen({
      x: actor.x + Math.sin(actor.yaw) * 0.43,
      z: actor.z + Math.cos(actor.yaw) * 0.43,
    });
    const progress = ease((f - 20) / 10);
    const fade = 1 - ease((f - 26) / 6);
    const angle = -actor.yaw;
    const offset = (side, forward) => [
      x + forward * Math.cos(angle) - side * Math.sin(angle),
      y + forward * Math.sin(angle) + side * Math.cos(angle),
    ];
    plan.ctx.save();
    plan.ctx.globalAlpha = 0.82 * fade;
    for (const sign of [-1, 1]) {
      for (const [i, base] of [0.48, 0.68, 0.88].entries()) {
        const outer = mix(base, 0.16, progress) * plan.meter;
        plan.streak(
          offset(sign * outer, -plan.meter * (0.18 + i * 0.11)),
          offset(sign * outer * 0.25, plan.meter * 0.07),
          2.3,
          i === 1 ? plan.fxRose : plan.fxInk,
          true
        );
      }
    }
    plan.effectOrb([x, y], plan.meter * 0.29, 0.78 * fade);
    plan.ctx.restore();
  }
  function drawBombSwirl(bomb, frame) {
    const [x, y] = plan.screen(bomb),
      r = bomb.radius * plan.meter;
    plan.ctx.save();
    plan.ctx.beginPath();
    plan.ctx.arc(x, y, r, 0, Math.PI * 2);
    plan.ctx.clip();
    for (const [i, scale] of [0.49, 0.69, 0.91].entries()) {
      const rotation = frame * 0.12 + bomb.flight * 2.6 + i * 1.9;
      plan.ctx.beginPath();
      plan.ctx.ellipse(x, y, r * scale, r * scale * 0.51, rotation, -1.1, 3.68);
      plan.ctx.strokeStyle = '#c32f6087';
      plan.ctx.lineWidth = 3.1;
      plan.ctx.stroke();
      plan.ctx.strokeStyle = '#ffe2eece';
      plan.ctx.lineWidth = 0.85;
      plan.ctx.stroke();
    }
    plan.ctx.restore();
  }
  function drawDrill(form, frame) {
    const { center, axis, depth, radius } = form;
    const along = (t) => ({
      x: center.x + axis.x * depth * (t - 0.5),
      z: center.z + axis.z * depth * (t - 0.5),
    });
    const horizontal = Math.hypot(axis.x, axis.z);
    const side = { x: axis.z / horizontal, z: -axis.x / horizontal };
    const band = (point, span) =>
      [-1, 1].map((sign) =>
        plan.screen({ x: point.x + sign * side.x * span, z: point.z + sign * side.z * span })
      );
    const tip = plan.screen(along(1));
    plan.polygon([...band(along(0), radius), tip], '#d15d7747', '#9e3455', 1.5);
    plan.ctx.save();
    plan.ctx.globalAlpha = clamp(0.52 + 0.55 * form.alpha);
    for (const strand of drillSpiral(form, frame)) {
      const rim = strand.map(([outer]) => plan.screen(outer));
      const inner = strand.map(([, edge]) => plan.screen(edge)).reverse();
      plan.polygon([...rim, ...inner], '#bb346779', '#a6335d', 1);
      plan.line(rim, '#ed80a1', 2.6);
      plan.line(rim, '#fff0f5', 0.8);
    }
    plan.ctx.restore();
    const coil = Array.from({ length: 43 }, (_, i) => {
      const t = i / 42;
      const wave = Math.sin(t * Math.PI * 7 - form.age * Math.PI * 4) * (1 - t) * radius * 0.79;
      const point = along(t);
      return plan.screen({ x: point.x + side.x * wave, z: point.z + side.z * wave });
    });
    plan.line(coil, plan.fxInk, 2.4);
    plan.line(coil, plan.fxLight, 1.05);
    plan.effectStroke([plan.screen(along(0)), tip], plan.meter * 0.074, clamp(0.34 + form.alpha));
  }
  function drawBramble(path, index, opacity, blooming) {
    plan.ctx.save();
    plan.ctx.globalAlpha = opacity * 0.83;
    plan.line(path, plan.fxRose + '50', 4.8);
    plan.line(path, plan.fxInk, 1.5);
    for (let i = (index % 2) + 2; i < path.length - 1; i += 3) {
      const [x, y] = path[i],
        next = path[i + 1];
      const dx = next[0] - x,
        dy = next[1] - y,
        length = Math.hypot(dx, dy);
      const thorn = i % 2 === 0 ? 1 : -1;
      if (length > 1)
        plan.line(
          [[x + (dy / length) * 3.4 * thorn, y - (dx / length) * 3.4 * thorn], [x, y], next],
          plan.fxInk,
          0.93
        );
    }
    if (blooming && index % 2 === 0) {
      const end = path.at(-1);
      plan.impactDot(...end, 0.42, 0.3 * plan.meter * 0.42, 2.8, plan.fxRose);
      plan.impactDot(...end, -0.6, 2.4, 1.35, plan.fxLight);
    }
    plan.ctx.restore();
  }
  function swordTipPath(state, start, end, visibleFrom = start) {
    const frames = plan.trace(state, plan.readFrame, start, end, 'sword') ?? [];
    return frames
      .filter((sample) => sample.frame >= visibleFrom && sample.frame <= state.f)
      .map((sample) => sample.diagram);
  }
  function drawRisingSlash(state) {
    const { p, f } = state;
    const hit = p.attacks[0].frame;
    const [start, , fade] = meleeWindows(p.page, p.attacks[0])[0];
    if (f >= hit + fade) return;
    if (f < start) {
      const last = Math.floor(f * 2) / 2;
      const scrape = swordTipPath(state, 0, start, Math.max(0, last - 3)).map(plan.screen);
      if (!scrape.length) return;
      plan.line(scrape, '#7b5366', 2.4, [4, 3]);
      const [x, y] = scrape.at(-1);
      plan.line(
        [
          [x - 6, y + 2],
          [x, y],
          [x + 4, y - 4],
        ],
        plan.fxRose,
        1.7
      );
      return;
    }
    const tip = swordTipPath(state, start, hit);
    if (tip.length < 2) return;
    const ground = tip.map(plan.screen);
    const path = tip.map((point, i) => [
      ground[i][0],
      ground[i][1] - Math.max(0, point.y - tip[0].y) * 29,
    ]);
    const strength = 1 - ease((f - hit) / fade);
    plan.ctx.save();
    plan.ctx.globalAlpha = 0.45 * strength;
    plan.line(ground, '#7b5366', 1.8, [4, 4]);
    plan.line([ground.at(-1), path.at(-1)], '#7b5366', 1.6, [3, 3]);
    plan.ctx.restore();
    plan.effectStroke(path, plan.meter * 0.27, strength * 0.85);
    plan.ctx.save();
    plan.ctx.globalAlpha = strength;
    plan.arrowPath(path, plan.swift.motion, 2.4);
    plan.circle(...path.at(-1), 2.7, plan.fxGlint, plan.fxInk, 1.3);
    plan.ctx.restore();
  }
  function drawStrikeTrails(state, trails, pose) {
    const { p, f, actor, form, counter, bomb, attack } = state;
    const landed = attack?.type === 'boulder' && f >= attack.frame;
    const traces = p.move === 'liberation' || p.move === 'beam' || landed ? [] : trails;
    if (p.actionId === 'melee.3' && pose?.source !== 'rig') {
      drawRisingSlash(state);
      return;
    }
    for (const [i, trace] of traces.entries()) {
      const points = trace.points.map(plan.screen);
      const end = points.at(-1);
      if (!end) continue;
      // A vertical strike shares the same ground position.
      const vertical = points.every(([x, y]) => Math.hypot(x - end[0], y - end[1]) < 2);
      const cross = p.actionId === 'enhanced.34' && attack?.type === 'box' && i < 2;
      let path = points;
      if (cross) {
        // Separate the two rising strokes along the attack axis, at their authored origin.
        const forwardX = Math.cos(actor.yaw),
          forwardY = -Math.sin(actor.yaw);
        path = points.map(([x, y], j) => {
          const lift = Math.max(0, trace.points[j].y - 0.2) * 7.2;
          return [x + lift * forwardX, y + lift * forwardY];
        });
      } else if (vertical) {
        path = points.map(([x, y], j) => [x, y - Math.max(0, trace.points[j].y) * 15]);
      }
      const drillCharge = p.actionId === 'enhanced.34' && !attack;
      const width =
        p.move === 'whip' || drillCharge
          ? plan.meter * 0.13
          : traces.length >= 5
            ? plan.meter * 0.16
            : p.actionId === 'melee.2'
              ? plan.meter * 0.28
              : p.actionId === 'melee.5' && state.form?.latest === 51
                ? plan.meter * 0.31
                : 7.8;
      if (p.actionId === 'enhanced.5') {
        drawBramble(path, i, trace.opacity, f < p.cuts[1]);
        continue;
      }
      if (traitsOf(p.actionId).marksTip) plan.line(path, plan.fxInk + '66', width * 1.18);
      plan.effectStroke(path, width, trace.opacity);
      plan.ctx.save();
      plan.ctx.globalAlpha = clamp(0.38 + trace.opacity * 0.54);
      plan.arrowPath(
        path,
        plan.swift.motion,
        1.9,
        p.actionId !== 'melee.1' && !drillCharge && (traces.length < 4 || i === 0 || i === 3)
      );
      if (traitsOf(p.actionId).marksTip && i === 0 && path.length >= 2) {
        plan.circle(...path.at(-1), 2.8, '#fff8fb', plan.fxInk, 1.2);
      }
      plan.ctx.restore();
    }
    if (p.actionId === 'melee.1' || (pose?.source === 'rig' && traitsOf(p.actionId).rigDrawsBlade)) return;
    if (p.actionId === 'stance' && f >= p.cuts[1] && f < 32) drawHeartGather(state);
    if (p.move === 'beam' && f >= p.attacks[0].frame && f < 41) {
      const along = (d) =>
        plan.screen({ x: actor.x + Math.sin(actor.yaw) * d, z: actor.z + Math.cos(actor.yaw) * d });
      const source = along(0.62),
        energy = clamp((41 - f) / 4);
      if (form?.depth > 1) {
        const end = along(form.depth);
        plan.ctx.save();
        plan.ctx.globalAlpha = energy;
        plan.streak(source, end, plan.meter * 0.31, plan.fxInk, true);
        plan.ctx.restore();
        plan.effectStroke([source, end], 7.1, energy);
        plan.arrowPath([source, end], plan.swift.motion, 1.85);
        const pulse = 0.62 + ((form.depth - 0.62) * ((f - p.attacks[0].frame) % 7)) / 7;
        plan.line([along(Math.max(0.62, pulse - 0.55)), along(pulse)], '#fff0f6', 2.2);
      }
      plan.effectOrb(source, 14, energy);
      plan.circle(...source, 2.2, '#fff5f9', plan.swift.motion, 1.2);
      return;
    }
    if (counter?.projectile) {
      const { launch, point } = counter.projectile;
      plan.projectileEffect(plan.screen(launch), plan.screen(point), plan.meter * 0.34, 0.92);
      plan.arrowPath([plan.screen(launch), plan.screen(point)], plan.swift.motion, 1.8);
      return;
    }
    if (form?.active && form.launch) {
      const start = plan.screen(form.launch),
        end = plan.screen(form.center);
      const strength = clamp(0.42 + form.alpha);
      if (p.move === 'shot') {
        const tail = [
          mix(start[0], end[0], form.age * 0.45),
          mix(start[1], end[1], form.age * 0.45),
        ];
        plan.ctx.save();
        plan.ctx.globalAlpha = strength;
        plan.streak(tail, end, plan.meter * 0.15, plan.fxInk, true);
        plan.effectStroke([tail, end], plan.meter * 0.11, strength);
        plan.effectOrb(end, plan.meter * 0.24, strength);
        plan.ctx.restore();
      } else plan.projectileEffect(start, end, plan.meter * 0.46, strength);
      plan.arrowPath([start, end], plan.swift.motion, 1.75);
      plan.circle(...start, 2.8, '#fff', plan.swift.motion, 1.35);
      if (f - form.frame < 3) {
        plan.ctx.save();
        plan.ctx.globalAlpha = 0.85 * (1 - ease((f - form.frame) / 3));
        plan.circle(...start, 6.5, null, plan.fxRose, 1.55);
        plan.ctx.restore();
      }
      return;
    }
    if (form?.active && form.type === 'drill') {
      const start = plan.actionFrame(state, attack.frame).form.center;
      const path = [start, ringPoints(form)[0]].map(plan.screen);
      drawDrill(form, f);
      plan.arrowPath(path, plan.swift.motion, 1.9);
      return;
    }
    if (p.move === 'bomb' && bomb?.flight > 0) {
      const release = p.attacks[0].frame - 10;
      const origin = plan.actionFrame(state, release).bomb;
      if (origin) {
        const path = [plan.screen(origin), plan.screen(bomb)];
        plan.projectileEffect(...path, 13, 0.86);
        plan.arrowPath(path, plan.swift.motion, 1.9);
      }
      return;
    }
    if (attack?.type === 'boulder') {
      if (!landed && state.boulder?.age > 0) {
        const release = plan.actionFrame(state, attack.frame - boulderFlightFrames).boulder;
        if (release) plan.arrowPath([release, state.boulder].map(plan.screen), plan.swift.motion, 1.65);
      }
      return;
    }
    if (
      !traces.length &&
      !pose?.strokes?.length &&
      form?.active &&
      ['box', 'v', 'fan'].includes(form.type) &&
      !traitsOf(p.actionId).drawsOwnVolume
    ) {
      const depth = (form.depth ?? form.radius) * 0.64;
      const far = {
        x: form.center.x + Math.sin(form.yaw) * depth,
        z: form.center.z + Math.cos(form.yaw) * depth,
      };
      const path = [form.center, far].map(plan.screen);
      plan.effectStroke(path, 5.2, form.alpha);
      plan.arrowPath(path, plan.swift.motion, 1.8);
    }
  }
  function quickTripleHit({ p, form }) {
    return p.actionId === 'melee.5' && form?.latest < p.attacks[0].ticks[2];
  }
  function attackPulse(state) {
    const { form, counter, f } = state;
    if (counter?.part === 'rupture') return 1 - ease((f - state.attack.frame) / 6);
    if (counter?.hit && counter.swing) return 1 - ease((f - 51) / 6);
    if (counter?.hit && counter.projectile) return 1;
    const twoQuickHits = quickTripleHit(state);
    return form?.active ? 1 - ease((f - form.latest) / (twoQuickHits ? 3 : 7)) : 0;
  }
  function drawHitbox(state, pulse) {
    const { form, p } = state;
    const points = ringPoints(form.type === 'drill' ? drillEnvelope(form) : form).map(plan.screen);
    const strength = clamp(form.alpha / 0.85);
    plan.ctx.save();
    plan.ctx.beginPath();
    points.forEach(([x, y], i) => (i ? plan.ctx.lineTo(x, y) : plan.ctx.moveTo(x, y)));
    plan.ctx.closePath();
    const twoQuickHits = quickTripleHit(state);
    const fill = twoQuickHits ? 0.049 * strength + 0.22 * pulse : 0.14 * strength + 0.098 * pulse;
    plan.ctx.fillStyle = 'rgba(162,47,85,' + fill + ')';
    if (p.move === 'beam') {
      const [x, y] = plan.screen(form.center);
      const far = plan.screen({
        x: form.center.x + Math.sin(form.yaw) * form.depth,
        z: form.center.z + Math.cos(form.yaw) * form.depth,
      });
      const flow = plan.ctx.createLinearGradient(x, y, ...far);
      flow.addColorStop(0, 'rgba(188,59,93,' + 0.1 * strength + ')');
      flow.addColorStop(0.74, 'rgba(188,59,93,' + 0.17 * strength + ')');
      flow.addColorStop(1, 'rgba(188,59,93,' + 0.23 * strength + ')');
      plan.ctx.fillStyle = flow;
    }
    plan.ctx.fill();
    plan.ctx.globalAlpha = clamp(0.44 + 0.47 * strength + 0.09 * pulse);
    plan.ctx.setLineDash([6, 3]);
    plan.ctx.lineWidth = 2.35 + 0.65 * pulse;
    plan.ctx.strokeStyle = plan.swift.hit;
    plan.ctx.stroke();
    plan.ctx.restore();
  }
  // Plan projection of the rising sheets. Use the 3D fan profiles, held at
  // the capsule centre, without changing the size of the enemy or hit test.
  const bloodFans = [
    [3.14, 2.18, 1.19, 0.48, 0.02, 0.08],
    [0.18, 1.74, 1.16, -0.66, 0.18, 0.17],
    [1.6, 1.16, 0.9, 0.94, 0.11, 0.01],
    [4.83, 1.37, 0.92, -0.83, 0.24, 0.04],
  ];
  function drawEnvelope(state) {
    const capture = bindCapture(state);
    if (!capture) return;
    const { enemy, focus, age, pressure: tight } = capture;
    const f = state.f,
      [x, y] = plan.screen(focus);
    const pt = (a, r) => [x + Math.cos(a) * r, y - Math.sin(a) * r];
    const size = Math.max(enemy.r * 1.13, Math.min(enemy.h * 0.436, enemy.r + 0.58)) * plan.meter;
    plan.ctx.save();
    if (age < 0) {
      const grow = ease((f + 0.8) / 11.1),
        close = ease((f - 13.7) / 3.7);
      const width = size * (1.21 - 0.17 * grow - 0.29 * tight - 0.08 * close);
      const merge = ease((f - 12) / 4.8);
      for (const [j, [yaw, peak, span, bend, wait, seed]] of bloodFans.entries()) {
        const rise = ease(((f + 1) / 12.2 - wait) / (1 - wait));
        if (rise <= 0) continue;
        const base = yaw + 0.19 * Math.sin(0.23 * f + j) + 0.19 * tight - 0.66 * bend;
        const phase = f * 0.183 + seed * 27 + j;
        // Follow the broadest part of the billow as it curls towards the top.
        const t = Math.min(1, 0.95 / (0.18 + rise * (peak - 0.18))),
          v = rise * t;
        const throat = 1 - 0.67 * Math.sin(Math.PI * Math.min(1, v) * 0.93);
        const wide = 0.76 + 0.2 * Math.cos(v * 5.4 + j) + 0.24 * throat;
        const rim = [],
          inside = [];
        for (let i = 0; i <= 20; i++) {
          const q = i * 0.1 - 1,
            g = Math.sin(3.7 * q + phase * 0.48);
          const rag =
            0.115 * Math.sin(7.4 * q + 0.9 * j + phase * 0.37) +
            0.083 * Math.sin(13 * q + phase * 0.48) +
            0.054 * Math.sin(21 * q + 0.6 * g + phase * 0.35);
          const top =
            0.15 +
            (peak - 0.15) *
            (0.48 + 0.51 * Math.sqrt(Math.max(0, 1 - q * q)) + 0.118 * g + 0.74 * rag);
          const climb = 0.035 + t * (0.18 + rise * (top - 0.18));
          const angle =
            base +
            q * span * wide +
            v * (bend + 0.58 * Math.sin(3.45 * v + 0.84 * j)) +
            0.12 * g * v;
          const billow =
            0.11 * Math.cos(v * 7 + j) +
            0.085 * Math.sin(6 * q + v * 6 + phase) +
            0.048 * Math.sin(q * 13 - v * 3 + phase * 0.74);
          const open =
            0.4 +
            0.72 * Math.sin(Math.min(1.92, climb) * 1.32) +
            0.23 * (1 - rise) * t +
            billow +
            rag * t * t -
            0.12 * tight * v -
            0.18 * close * t * t;
          const radius = width * mix(Math.max(0.19, open), 1.08, merge * 0.91);
          rim.push(pt(angle, radius));
          inside.unshift(pt(angle, radius * (0.75 + 0.21 * q * q)));
        }
        plan.ctx.globalAlpha = (0.45 + 0.55 * rise) * (1 - 0.7 * merge);
        plan.polygon([...rim, ...inside], '#a7224999', '#8e244b', 1);
        plan.line(rim.slice(4, 14), '#ffe1da', 1.35);
        if (rise > 0.22 && merge < 0.66) {
          const [u, w] = rim[7 + j * 2],
            k = 1 + 0.22 * rise;
          plan.line(
            [
              [u, w],
              [x + (u - x) * k, y + (w - y) * k],
            ],
            '#982245',
            1.55
          );
          plan.circle(x + (u - x) * k, y + (w - y) * k, 1.95, '#ad274b');
        }
      }
      if (f > 11) {
        plan.ctx.globalAlpha = ease((f - 11) / 2.9);
        plan.circle(x, y, size * (1.065 - 0.226 * tight), '#bf264933', '#892448', 1.9);
      }
    } else {
      // The pressure pulse belongs to drawImpacts. Only the six pieces of
      // shell are added here, travelling outwards for the same eight frames.
      const drift = 1 - (1 - age / 8) ** 2;
      plan.ctx.globalAlpha = 1 - ease((age / 8 - 0.27) / 0.73);
      for (let i = 0; i < 6; i++) {
        const a = 0.23 + Math.min(12, f) * 0.062 + tight * 0.19 + (i * Math.PI) / 3;
        const h = 0.56 * Math.sin(a * 3 + 0.73) + 0.155 * Math.sin(a);
        const r = capture.xz * plan.meter * Math.sqrt(1 - h * h) * (0.91 + 0.94 * drift);
        const arc = 0.23 * (1 - 0.77 * drift);
        plan.polygon(
          [pt(a - arc, r), pt(a + 0.02, r * 1.12), pt(a + arc, r * 0.97), pt(a, r * 0.92)],
          '#ae264cbe',
          '#8b1f44',
          1.15
        );
      }
    }
    plan.ctx.restore();
  }
  function drawActionDetails(state, pose) {
    const { p, f, target, actor, counter } = state;
    plan.tintCapturedEnemy(state);
    if (p.actionId === 'intro' && f >= 25 && f < 27) {
      const [x, y] = plan.screen(target);
      const size = 7 + f - 25;
      plan.polygon(
        [
          [x - size, y],
          [x, y - size],
          [x + size, y],
          [x, y + size],
        ],
        '#fff7eb',
        '#872b52',
        1.4
      );
    }
    if (p.actionId === 'intro' && f >= 69 && f < 74) {
      plan.ctx.save();
      plan.ctx.globalAlpha = 1 - ease((f - 69) / 5);
      plan.circle(...plan.screen(actor), actorRadius * plan.meter + 5 + (f - 69), null, '#77818c', 1.4);
      plan.ctx.restore();
    }
    if (p.move === 'blinkExpiry' && f >= 15 && f < 35 && pose?.blade) {
      const grip = plan.screen(pose.blade.perimeter[0]);
      plan.effectOrb(grip, 9, Math.sin((Math.PI * (f - 15)) / 20) * 0.77);
    }
  }
  return { drawBombSwirl, drawStrikeTrails, quickTripleHit, attackPulse, drawHitbox, drawEnvelope, drawActionDetails };
}
