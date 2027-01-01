import { traitsOf } from '/docs/ako/actions.c9deae948f76b599.js';
import { updateGeometry } from '/docs/ako/runtime/geometry-stream.ed8b2117bf18b8a9.js';
import * as THREE from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { blinkStaging } from '/docs/ako/blink-staging.e7fe7fcf71d2f922.js';
import { clamp, ease, mix, ringPoints, drillEnvelope } from '/docs/ako/geometry.63d07759aa15242c.js';
import { vertical } from '/docs/ako/scene/lenses.d91cdd1cbe276c82.js';

function makeBlinkFog() {
  const canvas =
    typeof document === 'undefined'
      ? new OffscreenCanvas(160, 160)
      : document.createElement('canvas');
  canvas.width = canvas.height = 160;
  const ctx = canvas.getContext('2d');
  for (const [x, y, r, opacity] of [
    [84, 82, 57, 0.93],
    [57, 69, 39, 0.6],
    [104, 62, 42, 0.65],
    [54, 99, 34, 0.56],
    [103, 105, 43, 0.58],
    [79, 42, 30, 0.48],
  ]) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, 'rgba(150,26,59,' + opacity + ')');
    gradient.addColorStop(0.47, 'rgba(194,56,82,' + opacity * 0.64 + ')');
    gradient.addColorStop(1, 'rgba(223,116,135,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Where an attack reaches: the beam, the drill, the bomb and the mist of the blink.
export class AttackVolumes {
  constructor(view) {
    this.view = view;
  }
  beam({ form, actor, target, f }) {
    const direction = new THREE.Vector3(Math.sin(actor.yaw), 0, Math.cos(actor.yaw));
    if (form?.active) {
      const { center, altitude, depth, radius } = form;
      const origin = new THREE.Vector3(center.x, altitude, center.z);
      const length = depth - 2 * radius;
      this.view.halo.visible = length > 0.001;
      this.view.halo.position.copy(origin).addScaledVector(direction, depth / 2);
      this.view.halo.scale.set(radius, Math.max(0.001, length), radius);
      this.view.halo.quaternion.setFromUnitVectors(vertical, direction);
      this.view.halo.material.opacity = (0.32 * form.alpha) / 0.84;
      for (const { cap, sign } of this.view.beamCaps) {
        cap.visible = true;
        cap.position.copy(this.view.halo.position).addScaledVector(direction, (sign * length) / 2);
        cap.scale.setScalar(radius);
        cap.quaternion.setFromUnitVectors(vertical, direction.clone().multiplyScalar(sign));
      }
      this.view.beam.visible = true;
      this.view.beam.position.copy(this.view.halo.position);
      this.view.beam.scale.set(1, depth, 1);
      this.view.beam.quaternion.copy(this.view.halo.quaternion);
      this.view.beam.material.opacity = (0.92 * form.alpha) / 0.84;
    }
    this.view.aimLine.visible = f < 26;
    if (this.view.aimLine.visible) {
      const start = new THREE.Vector3(actor.x, 0.025, actor.z);
      const distance = Math.hypot(target.x - actor.x, target.z - actor.z);
      this.view.aimLine.geometry.setFromPoints([
        start,
        start.clone().addScaledVector(direction, distance),
      ]);
      this.view.aimLine.computeLineDistances();
    }
  }
  blinkFog(stage) {
    const fog = stage?.fog;
    for (const sprite of this.blinkClouds) sprite.visible = false;
    if (!fog?.length) return;
    this.blinkFogTexture ??= makeBlinkFog();
    fog.forEach(({ point, kind, opacity, size, phase }, index) => {
      if (!this.blinkClouds[index]) {
        const sprite = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: this.blinkFogTexture,
            transparent: true,
            depthWrite: false,
            toneMapped: false,
          })
        );
        this.blinkClouds[index] = sprite;
        this.view.scene.add(sprite);
      }
      const sprite = this.blinkClouds[index];
      sprite.position.set(point.x, (point.y ?? 0) + 1 + phase * 0.16, point.z);
      sprite.scale.set(size, size * (kind === 'arrival' ? 1.2 : 1.05), 1);
      sprite.material.opacity = opacity;
      sprite.material.rotation = (index === 0 ? 1 : -1) * phase * 0.28;
      sprite.visible = opacity > 0.012;
    });
  }
  paint(state, display) {
    const { p, form, actor, target, attack, f } = state;
    this.view.beam.visible = this.view.halo.visible = this.view.aimLine.visible = false;
    for (const { cap } of this.view.beamCaps) cap.visible = false;
    this.view.drillAura.visible = false;
    if (traitsOf(p.actionId).firesBeam) this.beam(state);
    this.view.orb.visible = false;
    this.view.boulder.visible = false;
    this.view.whip.visible = false;
    const enemyShot = state.blink?.projectile;
    this.view.orb.material.color.setHex(enemyShot ? 0xb56a30 : 0xba3151);
    if (enemyShot) {
      this.view.orb.visible = true;
      this.view.orb.scale.setScalar(enemyShot.radius);
      this.view.orb.position.set(enemyShot.center.x, enemyShot.altitude, enemyShot.center.z);
      this.view.orb.material.opacity = 0.78;
    }
    this.view.drill.visible = false;
    this.view.bombSurface.visible = false;
    this.view.aura.visible = traitsOf(p.actionId).isCutscene && f >= 110 && f < 150;
    if (this.view.aura.visible) {
      this.view.aura.position.set(actor.x, 1, actor.z);
      const growth = ease((f - 110) / 22);
      this.view.aura.scale.set(mix(0.25, 1.45, growth), mix(0.8, 2.1, growth), mix(0.25, 1.45, growth));
      this.view.aura.material.opacity = 0.3 * (1 - ease((f - 137) / 13));
    }
    const stage = blinkStaging(state);
    const wisps = stage?.authoredMist && this.view.integratedEffects?.layers.accepts('BloodBlinkVeil') === false
      ? { ...stage, fog: [] }
      : stage;
    this.blinkFog(this.view.hooks.fog ? this.view.hooks.fog(this.view, wisps, state) : wisps);
    const bomb = state.bomb;
    if (bomb) {
      this.view.orb.visible = true;
      this.view.orb.scale.setScalar(bomb.radius);
      this.view.orb.position.set(bomb.x, bomb.y, bomb.z);
      this.view.orb.material.opacity = bomb.formed ? 0.25 : 0.16;
      this.view.bombSurface.visible = true;
      this.view.bombSurface.position.copy(this.view.orb.position);
      this.view.bombSurface.scale.setScalar(bomb.radius + 0.007);
      this.view.bombSurface.rotation.set(f * 0.038, f * 0.052, f * 0.026);
    }
    const impact = traitsOf(p.actionId).lobsBomb && form?.active && f < form.frame + 8;
    this.view.bombFragments.visible = Boolean(bomb || impact);
    if (this.view.bombFragments.visible) {
      const t = impact ? clamp((f - form.frame) / 8) : 0;
      const center = bomb ?? form.center;
      this.view.bombFragments.children.forEach((part, i) => {
        const a = (i * Math.PI) / 6 + f * 0.16;
        const r = bomb ? bomb.radius * (1.06 + Math.sin(f * 0.16 + i) * 0.17) : mix(1.3, 3.8, t);
        const y = bomb
          ? bomb.y + 0.74 * r * Math.sin(a + i)
          : 0.18 + 2.1 * Math.sin(Math.PI * t + 0.32) * (1 - (i % 3) * 0.2);
        part.position.set(
          center.x + r * Math.cos(a),
          Math.max(0.08, y),
          center.z + r * Math.sin(a)
        );
        part.scale.setScalar(bomb ? 0.52 : 1.6 * (1 - t) + 0.25);
        part.rotation.set(f * 0.07, a, 0);
        part.material.opacity = bomb ? 0.58 : 0.72 * (1 - t);
      });
    }
    if (!display?.volumeOnly && form?.type === 'cube' && form.active) {
      this.view.boulder.visible = true;
      this.view.boulder.position.set(form.center.x, form.center.y, form.center.z);
      this.view.boulder.rotation.y = actor.yaw + form.age;
      this.view.boulder.material.opacity = (1 - form.age) * 0.14;
    }
    if (!display?.volumeOnly && form?.type === 'drill' && form.active) {
      this.view.drill.visible = true;
      this.view.drill.position.set(form.center.x, form.center.y, form.center.z);
      const forward = new THREE.Vector3(form.axis.x, form.axis.y, form.axis.z);
      this.view.drill.quaternion.setFromUnitVectors(vertical, forward);
      this.view.drill.rotateY(f * 0.28);
      this.view.drill.material.opacity = form.alpha;
      const envelope = drillEnvelope(form);
      this.view.drillAura.visible = true;
      this.view.drillAura.position.set(envelope.center.x, envelope.center.y, envelope.center.z);
      this.view.drillAura.quaternion.copy(this.view.drill.quaternion);
      this.view.drillAura.scale.set(envelope.radius, envelope.depth, envelope.radius);
      this.view.drillAura.material.opacity = (0.24 * form.alpha) / 0.85;
    }
    if (form?.type === 'shot' && form.active) {
      this.view.orb.visible = true;
      const size = form.hand
        ? mix(0.16, form.radius * 0.48, ease(form.age / 0.55))
        : form.radius * 0.68;
      this.view.orb.scale.setScalar(size);
      this.view.orb.position.set(form.center.x, form.altitude ?? 1.34, form.center.z);
      this.view.orb.material.opacity = form.alpha;
    }
    const windup = state.ranged;
    const charging = windup && f >= windup.start + 7 && f < windup.attack.frame;
    if (charging || (!attack && traitsOf(p.actionId).hurlsBoulder && f > 5)) {
      const wrist = this.view.ako.arms[windup?.hand === 'left' ? 0 : 1].hand.getWorldPosition(
        new THREE.Vector3()
      );
      const local = f - (windup?.start ?? 0);
      this.view.orb.visible = true;
      this.view.orb.scale.setScalar((traitsOf(p.actionId).shoots ? 0.13 : 0.33) * ease(local / 20));
      this.view.orb.position.copy(wrist);
      this.view.orb.material.opacity = 0.48;
    }
    this.view.shock.visible =
      Boolean(form?.active) &&
      !traitsOf(p.actionId).firesBeam &&
      !['shot', 'drill', 'target'].includes(form?.type);
    this.view.groundArea.visible = this.view.shock.visible;
    this.view.heightEdges.visible = this.view.shock.visible && Boolean(form?.height) && form.type === 'box';
    if (!this.view.shock.visible) return;
    const points = ringPoints(form);
    const ground = points.map((v) => new THREE.Vector3(v.x, 0.035, v.z));
    updateGeometry(this.view.shock, { points: ground });
    this.view.shock.material.opacity = form.alpha;
    const faces = THREE.ShapeUtils.triangulateShape(
      points.map((v) => new THREE.Vector2(v.x, v.z)),
      []
    );
    updateGeometry(this.view.groundArea, { points: ground, indices: faces.flat() });
    this.view.groundArea.material.opacity = 0.135 * form.alpha;
    if (this.view.heightEdges.visible) {
      const top = points.map((v) => new THREE.Vector3(v.x, form.height, v.z));
      const edges = top.flatMap((v, i) => [ground[i], v, v, top[(i + 1) % top.length]]);
      updateGeometry(this.view.heightEdges, { points: edges });
      this.view.heightEdges.material.opacity = 0.48 * form.alpha;
    }
  }
}
