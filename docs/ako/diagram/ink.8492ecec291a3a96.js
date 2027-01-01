import { clamp, mix } from '/docs/ako/geometry.4f7b3270e328f928.js';

export const inkNeeds = {
  reads: ['ctx', 'font'],
};

// Lines, dots and strokes. Nothing here knows the fight.
export function createInk(plan) {
  const swift = {
    ako: '#ad4161',
    incoming: '#3477aa',
    idle: '#707b88',
    past: '#765c82',
    hit: '#ab3553',
    aim: '#887041',
    motion: '#842746',
    ink: '#353b44',
  };
  function line(points, color, width = 1, dash = []) {
    plan.ctx.beginPath();
    points.forEach(([x, y], i) => (i ? plan.ctx.lineTo(x, y) : plan.ctx.moveTo(x, y)));
    plan.ctx.setLineDash(dash);
    plan.ctx.lineWidth = width;
    plan.ctx.strokeStyle = color;
    plan.ctx.lineJoin = 'round';
    plan.ctx.lineCap = 'round';
    plan.ctx.stroke();
    plan.ctx.setLineDash([]);
  }
  function circle(x, y, r, fill, stroke, width = 1) {
    plan.ctx.beginPath();
    plan.ctx.arc(x, y, r, 0, 2 * Math.PI);
    if (fill) {
      plan.ctx.fillStyle = fill;
      plan.ctx.fill();
    }
    if (stroke) {
      plan.ctx.strokeStyle = stroke;
      plan.ctx.lineWidth = width;
      plan.ctx.stroke();
    }
  }
  function polygon(points, fill, stroke, width) {
    if (!points.length) return;
    plan.ctx.beginPath();
    points.forEach(([x, y], i) => (i ? plan.ctx.lineTo(x, y) : plan.ctx.moveTo(x, y)));
    plan.ctx.closePath();
    plan.ctx.fillStyle = fill;
    plan.ctx.fill();
    plan.ctx.strokeStyle = stroke;
    plan.ctx.lineWidth = width;
    plan.ctx.stroke();
  }
  function label(value, x, y, color = swift.ink, size = 13) {
    plan.ctx.font = '700 ' + size + 'px ' + plan.font;
    plan.ctx.textAlign = 'center';
    plan.ctx.textBaseline = 'middle';
    plan.ctx.fillStyle = color;
    plan.ctx.fillText(value, x, y);
  }
  function arrowPath(points, color, width, arrow = true) {
    if (points.length < 2) return;
    const [x, y] = points.at(-1);
    const prior = points.findLast(([px, py]) => Math.hypot(x - px, y - py) >= 5);
    if (!prior) return;
    line(points, color, width);
    if (!arrow) return;
    const length = Math.hypot(x - prior[0], y - prior[1]);
    const vx = (x - prior[0]) / length,
      vy = (y - prior[1]) / length;
    line(
      [
        [x - vx * 6 - vy * 3, y - vy * 6 + vx * 3],
        [x, y],
        [x - vx * 6 + vy * 3, y - vy * 6 - vx * 3],
      ],
      color,
      width
    );
  }
  function effectStroke(points, width, strength) {
    const first = points[0],
      last = points.at(-1);
    if (!first || !last || strength <= 0) return;
    const far = points.find(([x, y]) => Math.hypot(x - first[0], y - first[1]) > 2);
    if (!far) return;
    const end = Math.hypot(last[0] - first[0], last[1] - first[1]) > 2 ? last : far;
    const ribbon = plan.ctx.createLinearGradient(...first, ...end);
    ribbon.addColorStop(0, '#d93b6a35');
    ribbon.addColorStop(0.63, '#e64073d9');
    ribbon.addColorStop(1, '#ff8aaa');
    plan.ctx.save();
    plan.ctx.globalAlpha = clamp(strength);
    line(points, '#ef407532', width * 1.82);
    line(points, ribbon, width);
    line(points, '#fff1f8b3', Math.max(1, width * 0.23));
    plan.ctx.restore();
  }
  function effectOrb([x, y], radius, strength) {
    if (strength <= 0) return;
    const light = plan.ctx.createRadialGradient(x - radius * 0.16, y - radius * 0.2, 0, x, y, radius);
    light.addColorStop(0, '#fff8f9');
    light.addColorStop(0.3, '#ff9dba');
    light.addColorStop(0.58, '#ed3b76');
    light.addColorStop(1, '#ce2c6000');
    plan.ctx.save();
    plan.ctx.globalAlpha = clamp(strength);
    circle(x, y, radius, light);
    plan.ctx.restore();
  }
  function projectileEffect(from, to, radius, strength) {
    const dx = to[0] - from[0],
      dy = to[1] - from[1],
      length = Math.hypot(dx, dy);
    const fraction = length > 0 ? Math.min(1, (radius * 3.2) / length) : 0;
    const tail = [to[0] - dx * fraction, to[1] - dy * fraction];
    effectStroke([tail, to], Math.max(4, radius * 0.58), strength);
    effectOrb(to, radius, strength);
  }
  const fxInk = '#8e234d',
    fxRose = '#c63c68',
    fxLight = '#ff9eb7',
    fxGlint = '#fff6f8';
  function streak(base, tip, width, color, highlight = false) {
    const dx = tip[0] - base[0],
      dy = tip[1] - base[1];
    const length = Math.hypot(dx, dy);
    if (length < 2) return;
    const nx = -dy / length,
      ny = dx / length;
    const px = mix(base[0], tip[0], 0.45),
      py = mix(base[1], tip[1], 0.45);
    plan.ctx.beginPath();
    plan.ctx.moveTo(...base);
    plan.ctx.quadraticCurveTo(px + nx * width, py + ny * width, ...tip);
    plan.ctx.quadraticCurveTo(px - nx * width * 0.54, py - ny * width * 0.54, ...base);
    plan.ctx.fillStyle = color;
    plan.ctx.fill();
    if (highlight) line([base, [px, py]], fxLight, 0.85);
  }
  function impactDot(x, y, angle, length, width, color) {
    plan.ctx.beginPath();
    plan.ctx.ellipse(x, y, Math.max(0.8, length), Math.max(0.55, width), angle, 0, Math.PI * 2);
    plan.ctx.fillStyle = color;
    plan.ctx.fill();
  }
  return { swift, line, circle, polygon, label, arrowPath, effectStroke, effectOrb, projectileEffect, fxInk, fxRose, fxLight, fxGlint, streak, impactDot };
}
