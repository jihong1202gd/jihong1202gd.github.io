import { bindCapture } from '/docs/ako/fx/blink-center.0f61e8e2f71c1c4f.js';
import { clamp, ease, mix, ringPoints, drillEnvelope } from '/docs/ako/geometry.4f7b3270e328f928.js';

export const piecesNeeds = {
  reads: [
    'circle', 'ctx', 'effectOrb', 'font', 'label', 'line', 'meter', 'polygon', 'screen',
    'swift',
  ],
};

// The people on the plan: names, pawns, props and the partner.
export function createPieces(plan) {
  // Keep names outside the occupied footprints. Resolve from current coordinates
  // so pausing, reverse stepping, direct seeking and the worker all agree.
  const mapNames = [];
  function placeNames(state, pose, trails) {
    const taken = [];
    const points = mapNames.flatMap((m) => (m.markerY === m.y ? [m] : [m, { ...m, y: m.markerY }]));
    for (const orb of pose?.orbs ?? []) {
      const [x, y] = plan.screen(orb.at);
      points.push({ x, y, r: 5 });
    }
    const ink = [];
    for (const chain of [
      pose?.sword,
      pose?.lash,
      ...(trails ?? []).map((t) => t.points),
      ...(pose?.strokes ?? []).map((t) => t.points),
    ]) {
      if (!chain?.length) continue;
      let prev = plan.screen(chain[0]);
      for (const p of chain.slice(1)) {
        const xy = plan.screen(p),
          n = Math.max(1, Math.ceil(Math.hypot(xy[0] - prev[0], xy[1] - prev[1]) / 9));
        for (let j = 1; j <= n; j++)
          ink.push({ x: mix(prev[0], xy[0], j / n), y: mix(prev[1], xy[1], j / n), r: 2 });
        prev = xy;
      }
    }
    // Keep the contact outline readable behind the sign for each target.
    const edges = [];
    if (state.form?.active && state.form.type !== 'target') {
      const f = state.form,
        ring = ringPoints(f.type === 'drill' ? drillEnvelope(f) : f).map(plan.screen);
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i],
          b = ring[(i + 1) % ring.length];
        const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8));
        for (let j = 0; j < n; j++)
          edges.push({ x: mix(a[0], b[0], j / n), y: mix(a[1], b[1], j / n), r: 1 });
      }
    }
    const overlaps = (a, b) =>
      Math.abs(a.x - b.x) < a.w + b.w + 3 && Math.abs(a.y - b.y) < a.h + b.h + 2;
    const rectHit = (box, m) => {
      const dx = Math.max(0, Math.abs(m.x - box.x) - box.w),
        dy = Math.max(0, Math.abs(m.y - box.y) - box.h);
      return dx * dx + dy * dy < (m.r + 3) ** 2;
    };
    plan.ctx.save();
    plan.ctx.lineJoin = 'round';
    plan.ctx.textAlign = 'center';
    plan.ctx.textBaseline = 'middle';
    // Actor and partner have priority. Leave room for a hit tick even before contact.
    for (const m of mapNames.slice().sort((a, b) => Number(a.above) - Number(b.above))) {
      if (m.alpha <= 0.02) continue;
      const size = m.above ? 14 : 15;
      plan.ctx.font = '700 ' + size + 'px ' + plan.font;
      const w = Math.max(plan.ctx.measureText(m.name).width / 2 + 2, m.above ? 15 : 16),
        h = 8;
      const up = m.markerY - m.r - h - 4,
        down = m.y + m.r + h + 5;
      const side = m.r + w + 5,
        mid = m.markerY;
      let best,
        cost = Infinity;
      const choices = [
        [0, m.above ? up : down],
        [0, m.above ? down : up],
        [0, m.above ? up - 15 : down + 15],
        [0, m.above ? down + 15 : up - 15],
        [-side, mid],
        [side, mid],
        [-w - 5, up - 3],
        [w + 5, up - 3],
        [-w - 5, down + 3],
        [w + 5, down + 3],
        [-side - 6, mid - 15],
        [side + 6, mid - 15],
        [-side - 6, mid + 15],
        [side + 6, mid + 15],
        [0, up - 19],
        [0, down + 19],
        [-side - 19, mid],
        [side + 19, mid],
      ];
      for (let i = 0; i < choices.length; i++) {
        const [dx, y] = choices[i],
          box = { x: m.x + dx, y, w, h };
        let score = i;
        if (box.x - w < 4 || box.x + w > 836 || y - h < 3 || y + h > 356) score += 500;
        if (y < 49 && box.x - w < 180) score += 28;
        for (const old of taken) if (overlaps(box, old)) score += 140;
        for (const p of points) if (rectHit(box, p)) score += 85;
        if (edges.some((p) => rectHit(box, p))) score += 9;
        if (ink.some((p) => rectHit(box, p))) score += 16;
        if (score < cost) {
          cost = score;
          best = box;
        }
        if (cost === 0) break;
      }
      const { x, y } = best;
      taken.push(best);
      plan.ctx.globalAlpha = m.alpha;
      if (Math.abs(x - m.x) > m.r + 4 || y < up - 6 || y > down + 6) {
        const dx = x - m.x,
          dy = y - m.markerY,
          l = Math.hypot(dx, dy) || 1;
        plan.line(
          [
            [m.x + (dx * (m.r + 1)) / l, m.markerY + (dy * (m.r + 1)) / l],
            [x, y],
          ],
          m.color + 'a8',
          1.05
        );
      }
      plan.ctx.strokeStyle = '#fafbfc';
      plan.ctx.lineWidth = 4.1;
      plan.ctx.strokeText(m.name, x, y);
      plan.ctx.fillStyle = m.color;
      plan.ctx.fillText(m.name, x, y);
    }
    plan.ctx.restore();
  }
  function drawParasol(points) {
    const [grip, tip] = points;
    plan.line([grip, tip], '#94475c', 1.7);
    const r = plan.meter * 0.47;
    const ring = Array.from({ length: 8 }, (_, i) => [
      tip[0] + r * Math.cos((i * Math.PI) / 4),
      tip[1] + r * Math.sin((i * Math.PI) / 4),
    ]);
    plan.polygon(ring, '#e4a2b58c', '#87384e', 1.4);
    for (const corner of ring) plan.line([tip, corner], '#9f455eaa', 0.9);
  }
  function drawAccessories(state, pose) {
    if (!pose) return;
    plan.ctx.save();
    for (const { points, kind, alpha } of pose.strokes ?? []) {
      const path = points.map(plan.screen);
      plan.ctx.save();
      plan.ctx.globalAlpha = clamp(alpha);
      if (kind === 'pool') {
        plan.line(path, '#a9385b22', plan.meter * 0.72);
        plan.line(path, '#8b3c5744', plan.meter * 0.32);
      } else if (kind === 'vine') {
        plan.line(path, '#fff8', 3.7);
        plan.line(path, '#903552da', 1.9);
        for (let i = 3; i < path.length - 1; i += 4) {
          const [x, y] = path[i],
            [u, v] = path[i - 1];
          const n = Math.hypot(x - u, y - v);
          if (n < 1) continue;
          plan.line(
            [
              [u, v],
              [x - ((v - y) * 3.4) / n, y + ((u - x) * 3.4) / n],
              [x, y],
            ],
            '#8a334e',
            1.05
          );
        }
      } else {
        plan.line(path, '#8a305133', kind === 'cut' ? 4.6 : 3.4);
        plan.line(path, '#8a2547', kind === 'cut' ? 2.15 : 1.8);
      }
      plan.ctx.restore();
    }
    if (pose.flow) {
      const { points, age } = pose.flow;
      const tail = clamp((age - 5) / 8),
        front = clamp((age - 1) / 7);
      const sample = (u) => {
        const n = u * (points.length - 1),
          i = Math.min(points.length - 2, Math.floor(n)),
          a = points[i],
          b = points[i + 1];
        return plan.screen({ x: mix(a.x, b.x, n - i), z: mix(a.z, b.z, n - i) });
      };
      const start = sample(0),
        finish = sample(1);
      plan.ctx.save();
      plan.ctx.globalAlpha = 1 - ease((age - 8) / 6);
      plan.circle(...start, plan.meter * 0.39, '#a9325636', '#a23d5bc9', 1.75);
      plan.circle(...start, plan.meter * 0.21, '#91294c96');
      if (front > tail) {
        const path = Array.from({ length: 18 }, (_, i) => sample(mix(tail, front, i / 17)));
        plan.line(path, '#af284e48', 7.5);
        plan.line(path, '#8e2747', 2.6);
        for (let i = 3; i < path.length; i += 5)
          plan.circle(...path[i], 2.45, '#ae395a', '#fafbfc', 0.8);
      }
      if (age >= 5) {
        plan.ctx.setLineDash([3, 3]);
        plan.circle(...finish, plan.meter * 0.39, null, '#91294c', 1.55);
        plan.ctx.setLineDash([]);
      }
      plan.ctx.restore();
    }
    if (pose.lash?.length > 1) {
      const path = pose.lash.map(plan.screen);
      plan.line(path, '#fffc', 5.5);
      plan.line(path, '#892845', 3.5);
      plan.line(path, '#e7899d', 1.2);
      plan.circle(...path.at(-1), 2.9, '#fff1f6', '#8d3349', 1.3);
    }
    for (const orb of pose.orbs ?? []) {
      const [x, y] = plan.screen(orb.at),
        r = orb.idle ? 3.4 : 4.5;
      plan.circle(x, y, r + 1.1, '#ffffffea');
      plan.circle(x, y, r, orb.idle ? '#ab425e' : '#971b44', '#742036', 0.9);
      plan.circle(x - r * 0.26, y - r * 0.31, r * 0.32, '#ffced9');
    }
    plan.ctx.restore();
  }
  function pawn(
    point,
    color,
    name,
    { above = false, heading = false, impact = 0, pose, activeHand } = {}
  ) {
    const [x, y] = plan.screen(point),
      r = point.r * plan.meter;
    const lift = heading ? Math.min(34, Math.max(0, point.y ?? 0) * 15) : 0;
    const markerY = y - lift;
    plan.circle(x, y, r, lift ? '#e7ebf0c0' : '#ffffffec', color, 1.85);
    if (lift > 1) {
      plan.line(
        [
          [x, y],
          [x, markerY],
        ],
        color,
        1.2,
        [2, 4]
      );
      plan.circle(x, markerY, r * 0.78, '#fffffff5', color, 1.55);
    }
    if (impact > 0) {
      plan.ctx.save();
      plan.ctx.globalAlpha = impact * 0.86;
      plan.circle(x, y, r * 0.79, '#f2c3d1', color, 1.4);
      plan.ctx.restore();
    }
    if (pose) {
      const project = (p) => {
        const [px, py] = plan.screen(p);
        return [px, py - lift];
      };
      const head = project(pose.head),
        hips = project(pose.hips);
      plan.line([hips, head], '#fff', 5.2);
      const shoulders = pose.arms.map((arm) => project(arm[0]));
      const neck = [
        (shoulders[0][0] + shoulders[1][0]) / 2,
        (shoulders[0][1] + shoulders[1][1]) / 2,
      ];
      plan.line([hips, neck, head], color, 3.3);
      plan.line(shoulders, color, 2.3);
      for (const [i, arm] of pose.arms.entries()) {
        const points = arm.map(project);
        const ready = activeHand === (i === 0 ? 'left' : 'right');
        plan.line(points, color, ready ? 3.1 : 2.3);
        if (ready) plan.effectOrb(points.at(-1), 7, 0.76);
        plan.circle(...points.at(-1), ready ? 3.6 : 2.4, ready ? '#f5b6cd' : '#fff', color, 1.45);
      }
      if (pose.legs) {
        for (const joints of pose.legs) plan.line([hips, ...joints.map(project)], color, 2.15);
      } else for (const foot of pose.feet) plan.line([hips, project(foot)], color, 2);
      if (pose.parasol) drawParasol(pose.parasol.map(project));
      if (pose.blade) {
        const perimeter = pose.blade.perimeter.map(project);
        plan.line([...perimeter, perimeter[0]], '#fff', 3.3);
        plan.polygon(perimeter, '#a04461', '#66243c', 1.35);
        if (pose.sword) plan.line(pose.sword.map(project), '#66243c', 1.45);
        plan.line(pose.blade.ridge.map(project), '#ecafc3', 1.05);
      }
      if (pose.tray) {
        plan.polygon(pose.tray.rim.map(project), '#dcc3b0', '#76574a', 1.25);
        for (const candle of pose.tray.candles)
          plan.circle(...project(candle), plan.meter * 0.047, '#c84e65', '#773747', 0.8);
      }
      plan.circle(...head, Math.max(2.65, r * 0.23), '#fff', color, 1.65);
    } else {
      plan.ctx.save();
      plan.ctx.translate(x, markerY);
      plan.ctx.scale(r / 17, r / 17);
      plan.circle(0, -8.4, 2.7, color);
      plan.line(
        [
          [0, -5.7],
          [0, 3.4],
        ],
        color,
        3.1
      );
      plan.line(
        [
          [-4.0, -0.7],
          [0, -3.5],
          [4.0, -0.7],
        ],
        color,
        1.8
      );
      plan.line(
        [
          [-3.1, 9.0],
          [0, 2.3],
          [3.1, 9.0],
        ],
        color,
        2.0
      );
      plan.ctx.restore();
    }
    const angle = point.torsoYaw ?? (pose ? pose.facing : point.yaw);
    if (heading && angle !== null) {
      const reach = r + 7,
        dx = Math.cos(angle),
        dy = -Math.sin(angle);
      const tip = [x + dx * reach, markerY + dy * reach];
      plan.line(
        [
          [tip[0] - dx * 4 - dy * 2.5, tip[1] - dy * 4 + dx * 2.5],
          tip,
          [tip[0] - dx * 4 + dy * 2.5, tip[1] - dy * 4 - dx * 2.5],
        ],
        color,
        1.9
      );
    }
    mapNames.push({ x, y, markerY, r, name, color, above, alpha: plan.ctx.globalAlpha });
  }
  // entryCue in the 3D view uses the same fixed landing point throughout.
  // Arrival, control and camera hand-off are separate events.
  function partnerTiming({ partner, swapAge: t }) {
    const { intro, landing, ready } = partner;
    const show = intro ? 3 : 2;
    const phase =
      t < show
        ? 'mark'
        : t < landing - 1
          ? 'appear'
          : t < landing + 2
            ? 'plant'
            : t < ready
              ? 'windup'
              : 'ready';
    const visible = t >= show;
    const opacity = visible ? 0.28 + 0.72 * ease((t - show) / (landing + 1 - show)) : 0;
    return { phase, visible, opacity };
  }
  function drawPartner(state, incoming) {
    const { partner, swapAge: t, pilot } = state;
    const { landing, ready } = partner;
    const { phase, visible, opacity } = partnerTiming(state);
    const verina = pilot === 'verina',
      color = verina ? '#657d36' : plan.swift.incoming;
    const [x, y] = plan.screen(incoming),
      r = 0.38 * plan.meter;
    if (t < ready) {
      const rise = ease(t / landing),
        fade = ease((t - landing + 1) / (ready - landing + 1));
      plan.ctx.save();
      plan.ctx.globalAlpha = (0.4 + 0.48 * rise) * (1 - fade);
      if (!visible) plan.ctx.setLineDash([3, 3]);
      plan.circle(x, y, r * (1 + 0.54 * rise + 0.47 * fade) + 2, color + '19', color, 1.8);
      plan.ctx.restore();
    }
    if (!visible) {
      plan.circle(x, y, 2.6, color);
      return;
    }
    plan.ctx.save();
    plan.ctx.globalAlpha = opacity;
    pawn({ ...incoming, r: 0.38 }, color, verina ? '벨리나' : '산화', { heading: true });
    // Keep the existing outline on the controlled character. It remains
    // independent of the short ripple during the plant and camera shift.
    plan.ctx.globalAlpha = 0.62 * opacity;
    plan.circle(x, y, r + 3, null, color, phase === 'plant' ? 2.6 : 1.35);
    plan.ctx.restore();
  }
  // A translucent film over the existing enemy marker keeps its silhouette,
  // heading and label readable even when the compressed shape fits inside it.
  function tintCapturedEnemy(state) {
    if (!state.counter || state.counter.part !== 'compress') return;
    const capture = bindCapture(state);
    if (!capture) return;
    const { enemy, focus, pressure } = capture;
    const [x, y] = plan.screen(focus);
    const r =
      Math.max(enemy.r * 1.13, Math.min(enemy.h * 0.436, enemy.r + 0.58)) *
      plan.meter *
      (1.065 - 0.226 * pressure);
    plan.ctx.save();
    plan.ctx.globalAlpha = ease((state.f - 11) / 2.9);
    const film = plan.ctx.createRadialGradient(x - r * 0.18, y - r * 0.24, 0, x, y, r);
    film.addColorStop(0, '#ff9c9f22');
    film.addColorStop(0.66, '#b61d4138');
    film.addColorStop(1, '#8316376d');
    plan.circle(x, y, r, film, '#8b2343', 1.55);
    plan.ctx.beginPath();
    plan.ctx.arc(x, y, r * 0.86, 3.7, 4.58);
    plan.ctx.strokeStyle = '#fff3ed';
    plan.ctx.lineWidth = 1.8;
    plan.ctx.stroke();
    plan.ctx.restore();
  }
  function drawHeightMiss({ form, heightMisses }) {
    if (!heightMisses.length) return;
    const enemy = heightMisses[0];
    const distance = Math.hypot(enemy.x - form.center.x, enemy.z - form.center.z);
    const radius = form.radius,
      low = enemy.y ?? 0;
    const scale = Math.min(
      60 / (Math.max(form.altitude + radius, low + enemy.h) + 0.1),
      126 / (radius + distance + enemy.r)
    );
    const x = 45 + radius * scale,
      floor = 340,
      enemyX = x + distance * scale;
    plan.ctx.fillStyle = '#fffffff5';
    plan.ctx.fillRect(14, 230, 214, 119);
    plan.ctx.strokeStyle = '#bac4ce';
    plan.ctx.lineWidth = 1;
    plan.ctx.strokeRect(14, 230, 214, 119);
    plan.label(enemy.id + ' · 옆면', 121, 244, plan.swift.ink, 16);
    plan.label('높이 차이로 빗나감', 121, 263, plan.swift.past, 16);
    plan.line(
      [
        [24, floor],
        [218, floor],
      ],
      '#a1aab2',
      1
    );
    plan.circle(x, floor - form.altitude * scale, radius * scale, '#fae6eb', '#a04968', 1.5);
    plan.ctx.strokeStyle = plan.swift.past;
    plan.ctx.lineWidth = 2;
    plan.ctx.strokeRect(
      enemyX - enemy.r * scale,
      floor - (low + enemy.h) * scale,
      2 * enemy.r * scale,
      enemy.h * scale
    );
    plan.label(enemy.id, enemyX, floor - (low + enemy.h) * scale - 8, plan.swift.past);
  }
  return { mapNames, placeNames, drawAccessories, pawn, partnerTiming, drawPartner, tintCapturedEnemy, drawHeightMiss };
}
