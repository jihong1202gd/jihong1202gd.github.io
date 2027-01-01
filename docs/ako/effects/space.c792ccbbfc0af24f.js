import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { clamp, ease } from '/docs/ako/geometry.4f7b3270e328f928.js';

// Directions, ramps and placements that every effect painter uses.
export const up = new T.Vector3(0, 1, 0),
  xAxis = new T.Vector3(1, 0, 0),
  zAxis = new T.Vector3(0, 0, 1);
export const v = (x, y, z) => new T.Vector3(x, y, z);
export const world = (point, y = point.y ?? 0) => v(point.x, y, point.z);
export const forward = (yaw) => v(Math.sin(yaw), 0, Math.cos(yaw));
export const yawRotation = (yaw) => new T.Quaternion().setFromAxisAngle(up, yaw);
export const sideways = (yaw) => v(Math.cos(yaw), 0, -Math.sin(yaw));
export const at = (actor, x, y, z) =>
  world(actor)
    .addScaledVector(sideways(actor.yaw), x)
    .addScaledVector(up, y)
    .addScaledVector(forward(actor.yaw), z);
export const normalizedRange = (f, a, b) => clamp((f - a) / Math.max(0.01, b - a));
export const burstPhase = (peak, age) => peak + (1 - peak) * clamp(age);
export const envelope = (t, inAt = 0.18, outAt = 0.68) =>
  ease(t / inAt) * (1 - ease((t - outAt) / (1 - outAt)));
export const unitAxis = (from, to) => to.clone().sub(from).normalize();
export const beamAxis = (heading) => new T.Quaternion().setFromUnitVectors(xAxis, heading);
export const clawMistGap = 0.32;
export function mistScratch(actor, side, u, finger = 1) {
  const lateral = side * (1.66 - 2.24 * u + 0.075 * Math.sin(Math.PI * u)) + (finger - 1) * 0.15;
  const height = 3.1 - 2.74 * ease(u);
  return at(actor, lateral, height, 2 + 2.72 * u);
}
