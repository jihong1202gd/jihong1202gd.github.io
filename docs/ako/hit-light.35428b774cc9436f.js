import { traitsOf } from '/docs/ako/actions.c9deae948f76b599.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { visibleHitEnemies } from '/docs/ako/geometry.63d07759aa15242c.js';

// Project confirmed contacts onto the rendered beam in the ground plane.
// This only positions light, it never expands the combat capsule.
export function beamPoint(from, to, enemy, out) {
  const dx = to.x - from.x,
    dz = to.z - from.z;
  const t =
    ((enemy.x - from.x) * dx + (enemy.z - from.z) * dz) / Math.max(0.0001, dx * dx + dz * dz);
  return out.copy(from).lerp(to, Math.min(1, Math.max(0, t)));
}

// Camera-facing facets drawn in one batch. Seeking never inherits a previous hit.
export class HitLight {
  constructor(parent) {
    const g = new T.BufferGeometry();
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute([0, 0, 0, 0.28, 1, 0, 1, 0, 0, 0.28, -1, 0], 3)
    );
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const mat = new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.93,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      toneMapped: false,
      fog: false,
    });
    this.mesh = new T.InstancedMesh(g, mat, 208);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.mesh.name = 'Contact sparks';
    this.dummy = new T.Object3D();
    this.color = new T.Color();
    this.pos = new T.Vector3();
    this.centers = new Map();
    this.axis = new T.Vector3();
    parent.add(this.mesh);
  }
  paint(fx, state) {
    const { mesh: m, dummy: d, pos, axis } = this;
    const { p, enemies, form } = state;
    m.count = 0;
    m.visible = false;
    this.centers.clear();
    if (traitsOf(p.actionId).isCutscene || state.done) return;
    const targets = visibleHitEnemies(state);
    if (!targets.size) return;
    const cam = fx.view.camera;
    const right = fx.cameraRight,
      up = fx.cameraUp;
    const flashes = fx.view.contactBeat.hits;
    const beam = fx.modelPools.get('BloodBeam')?.find((o) => o.container.visible)?.container;
    const start = beam?.getWorldPosition(new T.Vector3());
    const end = beam?.localToWorld(new T.Vector3(1, 0, 0));
    for (const [i, e] of enemies.entries()) {
      if (!targets.has(e.id)) continue;
      if (
        state.imported && traitsOf(p.actionId).entersField &&
        e.id === state.target?.id &&
        state.f >= 25 &&
        state.f < 31
      )
        continue;
      const pulse = flashes.find((h) => h.id === e.id);
      if (!pulse && !beam) continue;
      const strength = pulse?.strength ?? 0.16;
      const life = 2.65 + strength * 2.95;
      const t = Math.min(1, (pulse?.age ?? life) / life);
      if (t >= 1 && !beam) continue;
      const k = Math.max(beam ? 0.19 : 0, (1 - t) ** 1.37);
      const h = Math.min(e.h * 0.8, Math.max(e.h * 0.29, form?.altitude ?? 1.02));
      if (beam) {
        beamPoint(start, end, e, pos);
        // Wide capsules may touch an enemy away from the visible core.
        // Keep the flash on the near surface of that target.
        const off = Math.hypot(pos.x - e.x, pos.z - e.z);
        const scale = Math.min(1, (e.r * 0.72) / Math.max(0.0001, off));
        pos.x = e.x + (pos.x - e.x) * scale;
        pos.z = e.z + (pos.z - e.z) * scale;
        pos.y = Math.max((e.y ?? 0) + e.h * 0.18, Math.min((e.y ?? 0) + e.h * 0.96, pos.y));
      } else {
        const height = state.counter?.focus?.y ?? h + (e.y ?? 0);
        pos.set(e.x, Math.max((e.y ?? 0) + 0.12, Math.min((e.y ?? 0) + e.h * 0.9, height)), e.z);
        const lash = fx.melee?.strikeLash;
        if (lash && traitsOf(p.actionId).lashes) {
          // Read the line on the impact tick, never the receding trail.
          let best = Infinity;
          const nearest = new T.Vector3(),
            probe = new T.Vector3();
          for (let j = 1; j < lash.path.length; j++) {
            beamPoint(lash.path[j - 1], lash.path[j], e, probe);
            const d = Math.hypot(probe.x - e.x, probe.z - e.z);
            if (d < best) {
              best = d;
              nearest.copy(probe);
            }
          }
          pos.lerp(nearest, Math.min(1, (e.r * 0.72) / Math.max(0.001, best)));
          pos.y = Math.max((e.y ?? 0) + e.h * 0.18, Math.min((e.y ?? 0) + e.h * 0.96, nearest.y));
        }
      }
      this.centers.set(e.id, pos.clone());
      const depth = state.counter?.part === 'rupture' ? e.r * 0.54 : e.r * 1.49 + 0.045;
      pos.addScaledVector(axis.subVectors(cam.position, pos).normalize(), depth);
      // Two long facets follow the sweep; the remaining pieces separate
      // from the hot core after contact, rather than flashing again in flight.
      const orientation = pulse ? Math.atan2(pulse.y, pulse.x) : 0.22;
      const factor = (0.44 + strength * 0.88) * (0.96 + 0.055 * Math.sin(i * 19.7));
      const axial = traitsOf(p.actionId).glintsAlongCut;
      // White four-point contact, then only a narrow glint during sustained contact.
      for (let n = 0; n < (t >= 0.95 ? 4 : 10); n++) {
        const main = n < 4;
        const a = orientation + (main ? n * Math.PI * 0.5 : (n - 4) * 2.4 + 0.35 * i + 0.26 * t);
        const reach =
          (main
            ? n % 2
              ? axial
                ? 0.21
                : 0.31
              : axial
                ? 0.6
                : 0.45
            : 0.16 + 0.09 * Math.sin(7 * n + i)) * factor;
        const offset = main
          ? 0
          : (0.09 + 0.78 * (1 - (1 - t) ** 2)) * (1 + 0.25 * Math.cos(n * 1.87)) * factor;
        const length = reach * (main ? 0.21 + 0.87 * k : 0.75 + 0.24 * Math.sin(t * Math.PI));
        d.position
          .copy(pos)
          .addScaledVector(right, offset * Math.cos(a))
          .addScaledVector(up, offset * Math.sin(a) - 0.14 * t * t * (n >= 4));
        d.quaternion.copy(cam.quaternion);
        d.rotateZ(a);
        const emit = (hex, w, l) => {
          if (m.count >= 208) return;
          d.scale.set(l, w * k, 1);
          d.updateMatrix();
          m.setMatrixAt(m.count, d.matrix);
          m.setColorAt(m.count++, this.color.setHex(hex));
        };
        emit(main ? 0xed153d : 0xc80738, main ? 0.068 : 0.032, length);
        if (!main && t < 0.53) emit(0xffebcf, 0.017, length * 0.74);
        if (n < 4) {
          emit(0xfff6e7, 0.039, length * 0.89);
          emit(0xffffff, 0.104, length * (0.34 + 0.12 * k));
        }
      }
    }
    m.visible = m.count > 0;
    if (m.visible) {
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor.needsUpdate = true;
    }
  }
  dispose() {
    const m = this.mesh;
    m.removeFromParent();
    m.material.dispose();
    m.geometry.dispose();
    m.dispose();
  }
}
