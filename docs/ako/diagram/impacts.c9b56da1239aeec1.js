import { actionOf, definitionOf, traitsOf } from '/docs/ako/actions.f64238fd4158a7df.js';
import { ease, mix } from '/docs/ako/geometry.d37008e9d44e9ef2.js';
import { impactMarks, bombSpray, closingJets } from '/docs/ako/impact-model.421b3a5a0ce6fdcb.js';

export const impactsNeeds = {
  reads: [
    'circle', 'ctx', 'effectOrb', 'fxGlint', 'fxInk', 'fxLight', 'fxRose', 'impactDot',
    'line', 'meter', 'polygon', 'screen', 'streak',
  ],
};

// What a hit leaves on the plan.
export function createImpacts(plan) {
  function drawLaunchRings({ rays }) {
    for (const [i, ray] of rays.entries()) {
      const a = plan.screen(ray[0]),
        b = plan.screen(ray[Math.floor(ray.length / 2)]);
      const x = (a[0] + b[0]) * 0.5,
        y = (a[1] + b[1]) * 0.5;
      const span = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.5;
      const rotation = Math.PI / 2 + Math.atan2(b[1] - a[1], b[0] - a[0]);
      plan.ctx.beginPath();
      plan.ctx.ellipse(x, y, Math.max(1.1, span * 0.34), span, rotation, 0, Math.PI * 2);
      plan.ctx.strokeStyle = '#e7608d5e';
      plan.ctx.lineWidth = 4.3;
      plan.ctx.stroke();
      plan.ctx.strokeStyle = i === 0 ? plan.fxInk : plan.fxRose;
      plan.ctx.lineWidth = 1.65;
      plan.ctx.stroke();
      plan.ctx.beginPath();
      plan.ctx.ellipse(x, y, Math.max(1, span * 0.34), span, rotation, -1.25, 0.64);
      plan.ctx.strokeStyle = plan.fxGlint;
      plan.ctx.lineWidth = 1;
      plan.ctx.stroke();
    }
  }
  function drawCrystalFragments({ rays }, age, page) {
    for (const [i, ray] of rays.entries()) {
      const [root, side, tip, other] = ray.map(plan.screen);
      const scale = definitionOf(actionOf(page)).diagram?.crystalReach ?? 1.3;
      const left = [mix(root[0], side[0], 0.92), mix(root[1], side[1], 0.92)];
      const peak = [mix(root[0], tip[0], scale), mix(root[1], tip[1], scale)];
      const right = [mix(root[0], other[0], 1.13), mix(root[1], other[1], 1.13)];
      plan.polygon([root, left, peak, right], i % 3 === 0 ? plan.fxRose : plan.fxInk, plan.fxLight, 0.8);
      if (i % 2 === 0) {
        const x = peak[0] + (peak[0] - root[0]) * (0.15 + age * 0.25);
        const y = peak[1] + (peak[1] - root[1]) * (0.15 + age * 0.25);
        const angle = Math.atan2(peak[1] - root[1], peak[0] - root[0]);
        plan.impactDot(x, y, angle, 1.9, 0.95, plan.fxRose);
      }
    }
  }
  function drawPetals({ rays, center }, age, page) {
    const [cx, cy] = plan.screen(center);
    for (const [i, ray] of rays.entries()) {
      const [x, y] = plan.screen(ray[2]);
      const angle = Math.atan2(y - cy, x - cx),
        turn = age * (definitionOf(actionOf(page)).diagram?.petalTurn ?? 0.16);
      const rx = cx + (x - cx) * Math.cos(turn) - (y - cy) * Math.sin(turn);
      const ry = cy + (x - cx) * Math.sin(turn) + (y - cy) * Math.cos(turn);
      const palette = [plan.fxInk, plan.fxRose, plan.fxLight];
      plan.impactDot(rx, ry, angle + turn + 0.8, 3.7 - age, 1.7, palette[i % 3]);
      plan.line(
        [
          [rx - 1.6 * Math.cos(angle + 0.8), ry - 1.6 * Math.sin(angle + 0.8)],
          [rx, ry],
        ],
        '#ffe7ee',
        0.7
      );
    }
  }
  function drawGeyserJets({ center, age }, form) {
    for (const { base, h, lean, phase } of closingJets(form, center, age)) {
      const [px, py] = plan.screen(base);
      const rise = 0.12 + 0.88 * ease(phase / 0.27);
      const lift = h * 1.45 * plan.meter * rise * (1 - 0.7 * ease((phase - 0.43) / 0.57));
      const tip = [px + lean * (0.65 + 0.35 * age), py - lift];
      const glint = [mix(px, tip[0], 0.56), py - lift * 0.68];
      plan.impactDot(px, py, 0.08, plan.meter * 0.16, plan.meter * 0.075, '#b4326362');
      plan.streak([px, py], tip, plan.meter * 0.29, plan.fxInk);
      plan.streak([px - 0.6, py - 1.6], glint, plan.meter * 0.12, plan.fxLight);
      const sideTip = [tip[0] - lean * 0.64, tip[1] + lift * 0.44];
      plan.streak([px, py - 1], sideTip, plan.meter * 0.075, plan.fxRose);
      for (const n of [-1, 1]) {
        plan.impactDot(
          tip[0] + n * (2 + age * 6),
          tip[1] + (3 + age * 9) * (n > 0 ? 1.2 : 0.42),
          n * 0.62,
          1.75,
          1.0,
          n > 0 ? plan.fxInk : plan.fxRose
        );
      }
    }
  }
  function drawFountain({ center, radius, rays }, age) {
    const [cx, cy] = plan.screen(center);
    const span = Math.max(8, radius * plan.meter);
    const crown = Array.from({ length: 33 }, (_, i) => {
      const a = (i * Math.PI) / 16;
      const wave = 0.67 + (i % 4 === 1 ? 0.26 : 0.07) + 0.045 * Math.sin(a * 3);
      return [cx + Math.cos(a) * span * wave, cy + Math.sin(a) * span * wave];
    });
    plan.polygon(crown, '#ad315337', plan.fxInk, 1.45);
    plan.circle(cx, cy, span * 0.38, '#e3507d29', null);
    for (const [i, ray] of rays.entries()) {
      const [root, tip] = ray.map(plan.screen);
      const anchor = root;
      const dx = tip[0] - anchor[0],
        dy = tip[1] - anchor[1];
      const peak = i % 3 === 0 ? [tip[0] + dx * 0.22, tip[1] + dy * 0.22] : tip;
      plan.streak(
        anchor,
        peak,
        Math.max(3.8, span * (i % 3 === 0 ? 0.15 : 0.075)),
        i % 3 === 0 ? plan.fxInk : plan.fxRose,
        true
      );
      if (i % 2 === 0) {
        plan.impactDot(
          tip[0] + dx * (0.15 + age * 0.33),
          tip[1] + dy * (0.15 + age * 0.33),
          Math.atan2(dy, dx),
          2.4,
          1.35,
          plan.fxInk
        );
      }
    }
  }
  function drawFilaments({ center, radius, rays, kind }, age, page) {
    const [x, y] = plan.screen(center);
    const span = radius * plan.meter;
    for (const [i, ray] of rays.entries()) {
      const [base, tip] = ray.map(plan.screen);
      let start = base;
      if (kind === 'pressure' || traitsOf(actionOf(page)).entersField)
        start = [mix(x, base[0], 0.35), mix(y, base[1], 0.35)];
      const width = kind === 'pressure' ? Math.max(2.6, span * 0.105) : Math.max(1.4, span * 0.07);
      plan.streak(start, tip, width, i % 3 === 0 ? plan.fxInk : plan.fxRose, true);
      if (kind === 'launch') continue;
      const dx = tip[0] - start[0],
        dy = tip[1] - start[1],
        scatter = 0.1 + age * 0.31;
      if (i % 2 === 0)
        plan.impactDot(
          tip[0] + dx * scatter,
          tip[1] + dy * scatter,
          Math.atan2(dy, dx),
          1.9,
          0.95,
          plan.fxInk
        );
    }
  }
  function drawImpacts(impacts, state) {
    for (const event of impacts) {
      const mark = impactMarks(event);
      const { center, kind, strength, radius, ring, rays } = mark;
      const { age, sourcePage } = event;
      plan.ctx.save();
      plan.ctx.globalAlpha = strength;
      switch (kind) {
        case 'rings':
          drawLaunchRings(mark);
          break;
        case 'shards':
          drawCrystalFragments(mark, age, sourcePage);
          break;
        case 'thorns':
          for (const [i, ray] of rays.entries()) {
            const [base, left, tip, right] = ray.map(plan.screen);
            plan.ctx.beginPath();
            plan.ctx.moveTo(...base);
            plan.ctx.quadraticCurveTo(...left, ...tip);
            plan.ctx.quadraticCurveTo(...right, ...base);
            plan.ctx.fillStyle = i % 2 ? plan.fxRose : plan.fxInk;
            plan.ctx.fill();
            plan.line([base, left], plan.fxLight, 0.8);
          }
          break;
        case 'stone':
          for (const [i, ray] of rays.entries()) {
            const [base, tip] = ray.map(plan.screen);
            const angle = Math.atan2(tip[1] - base[1], tip[0] - base[0]);
            const shape = Array.from({ length: 5 }, (_, j) => {
              const a = angle + j * 0.4 * Math.PI,
                reach = ((i % 3) + 1) * (0.73 + (j % 2) * 0.48);
              return [tip[0] + Math.cos(a) * reach, tip[1] + Math.sin(a) * reach];
            });
            plan.streak(base, tip, 1.7, '#a34a6b', true);
            plan.polygon(shape, '#874260', '#eaa6bc', 0.72);
          }
          break;
        case 'petals':
          drawPetals(mark, age, sourcePage);
          break;
        case 'geyser':
          if (traitsOf(actionOf(sourcePage)).erupts) drawGeyserJets(event, state.form);
          else if (event.burstRadius) {
            const jets = bombSpray(event);
            plan.ctx.globalAlpha = 1 - ease((age - 0.67) / 0.33);
            const [cx, cy] = plan.screen(center);
            if (jets.length > 1)
              plan.circle(cx, cy, plan.meter * event.burstRadius * 0.93, '#a7174018', '#9e17486b');
            for (const jet of jets) {
              const [x, y] = plan.screen(jet.point);
              const w = Math.max(3, jet.width * plan.meter * 0.31);
              if (jets.length > 1) plan.streak([cx, cy], [x, y], w * 0.7, '#ab113f68', true);
              plan.circle(x, y, w, '#a91947b0', plan.fxInk);
              plan.circle(x, y, w * 0.45, '#ffe6cb', null);
            }
          } else drawFountain(mark, age);
          break;
        case 'pool': {
          const outline = ring.map(plan.screen);
          plan.polygon(outline, '#a9395c29', plan.fxInk, 1.15);
          const [x, y] = plan.screen(center);
          for (const i of [4, 11, 21]) {
            const end = outline[i];
            const start = [mix(x, end[0], 0.14), mix(y, end[1], 0.14)];
            plan.streak(start, end, Math.min(4, radius * plan.meter * 0.095), '#be486d5e', true);
          }
          break;
        }
        case 'mist':
          for (const ray of rays) {
            const points = ray.map(plan.screen);
            plan.line(points, '#bc477e28', 7.2);
            plan.line(points, '#ae5879a3', 1.15);
          }
          break;
        default:
          plan.effectOrb(
            plan.screen(center),
            Math.max(4, radius * plan.meter * (kind === 'launch' ? 0.64 : 0.33)),
            strength * 0.72
          );
          drawFilaments(mark, age, sourcePage);
      }
      plan.ctx.restore();
    }
  }
  function drawBoulderContact(state) {
    const { form, attack, f } = state;
    if (!form?.active || attack?.type !== 'boulder') return;
    const age = f - form.latest;
    if (age < 0 || age >= 7) return;
    const [x, y] = plan.screen(form.center);
    plan.ctx.save();
    plan.ctx.globalAlpha = 1 - ease(age / 7);
    if (form.type === 'cube') {
      const r = 10 + age * 2.1;
      plan.polygon(
        [
          [x - r, y],
          [x, y - r * 0.65],
          [x + r, y],
          [x, y + r * 0.65],
        ],
        '#fff5e5',
        '#62304c',
        2
      );
      plan.circle(x, y, 2.8, '#fff', null);
    } else {
      const range = form.radius * plan.meter;
      const front = range * (0.44 + 0.53 * ease((age + 1) / 6));
      plan.circle(x, y, front, null, '#fff7e9', 6.6);
      plan.circle(x, y, front, null, '#9f244f', 2.6);
      plan.circle(x, y, front * 0.66, null, '#d75177', 1.55);
      plan.effectOrb([x, y], range * 0.22, 0.67);
    }
    plan.ctx.restore();
  }
  return { drawImpacts, drawBoulderContact };
}
