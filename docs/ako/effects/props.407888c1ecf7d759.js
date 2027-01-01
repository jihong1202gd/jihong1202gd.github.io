import { legacyFormation } from '/docs/ako/runtime/formation-options.46ce6e19c1281cbd.js';
import { ShapeProvider } from '/docs/ako/blood-formation.febe53163b31f476.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { blinkStaging } from '/docs/ako/blink-staging.a1d2a637aee55a90.js';
import { ease, blinkShotFrame } from '/docs/ako/geometry.4f7b3270e328f928.js';
import { v, world, forward, yawRotation, at, normalizedRange, burstPhase, envelope, unitAxis, beamAxis } from '/docs/ako/effects/space.c792ccbbfc0af24f.js';

// The parasol, the candelabrum and the mist around the body.
export class PropEffects {
  constructor(fx) {
    this.fx = fx;
    this.parasolMaterials = new WeakMap();
  }
  get wickGlow() {
    const item = this.fx.modelPools.get('Candelabrum')?.[0];
    if (!item?.container.visible) return 0;
    // No orphan flames when only the first flecks of metal have formed.
    return ease((this.fx.blood.coverage(item) - 0.83) / 0.17);
  }
  canopyRelease(state, source) {
    const rig = this.fx.view.akoRig,
      asset = this.fx.assets.get('AkoParasol');
    if (!asset || !rig) return;
    const placement = rig.sampleAuthored(state, [source], () => this.parasolPlacement(source))?.[0];
    if (!placement) return;
    if (!this.canopySeeds) {
      const sampler = new ShapeProvider({ container: asset.scene.clone(true) }, false);
      this.canopySeeds = sampler.sample(90);
    }
    const { scale, heading, position } = placement;
    return this.canopySeeds.map((p) =>
      p.clone().multiplyScalar(scale).applyQuaternion(heading).add(position)
    );
  }
  parasolPlacement(state) {
    const { p, f, actor } = state;
    if (p.actionId !== 'intro' || f >= p.cuts[3] || state.akoHidden) return null;
    const rig = this.fx.view.akoRig;
    const asset = this.fx.assets.get('AkoParasol');
    if (!asset || !rig?.root.visible) return null;
    if (!this.parasolAnchor) {
      const { scene } = asset;
      const grip = scene.getObjectByName('SocketParasolGrip').getWorldPosition(v(0, 0, 0));
      const tip = scene.getObjectByName('SocketParasolAxis').getWorldPosition(v(0, 0, 0));
      this.parasolAnchor = {
        grip,
        axis: tip.sub(grip).normalize(),
        bounds: new T.Box3().setFromObject(scene),
      };
    }
    const { grip, axis, bounds } = this.parasolAnchor;
    const transition = ease(normalizedRange(f, p.attacks[0].frame - 8, p.attacks[0].frame + 5));
    const desired = v(0.44 - 0.14 * transition, 1, 0.1 - 0.2 * transition).normalize();
    const heading = yawRotation(actor.yaw).multiply(
      new T.Quaternion().setFromUnitVectors(axis, desired)
    );
    const scale = 1.04;
    const palm = rig.grip(1);
    // The palm translates through the flip, but a yaw-only canopy would
    // stay upright as the arm turns upside down. Rotate around the measured
    // grip; the same placement is used for rendering and the framing bounds.
    const elbow =
      rig.root.getObjectByName('mixamorigRightForeArm') ??
      rig.root.getObjectByName('mixamorig:RightForeArm');
    if (elbow) {
      const arm = palm.clone().sub(elbow.getWorldPosition(v(0, 0, 0)));
      const weight = ease(normalizedRange(f, p.attacks[0].frame, p.cuts[2] + 8));
      if (weight > 0 && arm.lengthSq() > 1e-6) {
        const from = axis.clone().applyQuaternion(heading);
        const turn = new T.Quaternion().setFromUnitVectors(from, arm.normalize());
        heading.premultiply(new T.Quaternion().slerp(turn, weight));
      }
    }
    const position = palm.clone().sub(grip.clone().multiplyScalar(scale).applyQuaternion(heading));
    const matrix = new T.Matrix4().compose(position, heading, v(scale, scale, scale));
    const opacity = legacyFormation ? 1 - ease(normalizedRange(f, p.cuts[3] - 4, p.cuts[3])) : 1;
    return { position, heading, scale, opacity, bounds: bounds.clone().applyMatrix4(matrix) };
  }
  parasol(placement) {
    if (!placement) return;
    const { position, heading, scale, opacity } = placement;
    const instance = this.fx.orbs.liquid('palm.R', 'AkoParasol', position, heading, scale);
    if (!instance || !legacyFormation) return;
    instance.root.traverse((node) => {
      if (!node.material) return;
      for (const material of [].concat(node.material)) {
        if (!this.parasolMaterials.has(material)) {
          this.parasolMaterials.set(material, {
            opacity: material.opacity,
            transparent: material.transparent,
            depthWrite: material.depthWrite,
          });
        }
        const initial = this.parasolMaterials.get(material);
        const transparent = initial.transparent || opacity < 0.999;
        if (material.transparent !== transparent) {
          material.transparent = transparent;
          material.needsUpdate = true;
        }
        material.opacity = initial.opacity * opacity;
        material.depthWrite = initial.depthWrite && !transparent;
      }
    });
  }
  paint(state) {
    const { p, f, actor, target, form, attack, mode } = state;
    const view = this.fx.view;
    const orientation = yawRotation(actor.yaw);
    const start = at(actor, 0, 0.04, 0);
    if (p.actionId === 'ranged.5' && (f < 7 || f > mode.end - 10)) {
      const initial = f < 7;
      const collapse = initial ? ease(f / 7) : 1 - ease((f - (mode.end - 10)) / 10);
      const center = initial && state.bomb ? world(state.bomb) : at(actor, 0, 1.7, 0.32);
      for (let i = 0; i < 4; i++) {
        const idle = this.fx.orbs.standby(state, i);
        this.fx.orbs.liquid(
          'merge',
          'BloodOrbIdle',
          idle.lerp(center, collapse),
          orientation,
          0.196 * (legacyFormation ? 1 - 0.78 * collapse : 1),
          ((state.cycleFrame ?? f) % 32) / 32,
          { clock: state.cycleFrame ?? f, slot: i }
        );
      }
    }
    const blinkFog = blinkStaging(state)?.fog ?? [];
    for (const { point, phase, opacity, size } of blinkFog) {
      this.fx.sprite(
        'BloodBlinkVeil',
        world(point, (point.y ?? 0) + 0.97),
        size * 0.92,
        size * 1.08,
        phase,
        0.78 * opacity
      );
    }
    if (p.move === 'blinkSuccess' && state.counter) {
      const { focus, projectile, part } = state.counter;
      const hit = p.attacks[0].frame;
      // The Studio membrane and its rupture share the counter focus.
      if (f < hit && !state.practice?.retainedEnemy) {
        this.fx.collect(world(focus), f, p.cuts[1], hit, target.h * 0.86);
      } else if (
        f >= hit &&
        f < hit + 8 &&
        !this.fx.used.has('BloodRupture') &&
        !state.practice?.retainedEnemy
      ) {
        // Direct play supplies the live pose without the sheet's impact list.
        const u = normalizedRange(f, hit, hit + 8);
        this.fx.sprite(
          'BloodRupture',
          world(focus),
          1.7,
          1.7,
          burstPhase(0.46, u),
          0.9 * (1 - ease((u - 0.63) / 0.37))
        );
      }
      if (!legacyFormation && part === 'ranged' && f >= blinkShotFrame - 10 && f < blinkShotFrame) {
        const hand = view.akoRig?.grip(1) ?? this.fx.rigHand(state, 1);
        const aim = world(target, (target.y ?? 0) + Math.min(1.4, target.h * 0.8));
        const axis = unitAxis(hand, aim);
        this.fx.orbs.liquid(
          'palm.R',
          'BloodOrbThrown',
          this.fx.orbs.orbitRig.cast(hand, axis, 0.18),
          beamAxis(axis),
          0.38,
          0.62,
          { age: f - blinkShotFrame, release: blinkShotFrame }
        );
      }
      if (part === 'ranged' && f >= blinkShotFrame && (projectile || f < blinkShotFrame + 8)) {
        const age = f - blinkShotFrame;
        const rig = view.akoRig;
        // The authored follow-up is the right-hand third pitch.
        // Sample that exact pose even when entering by a scrub or a seek.
        const shot = { ...state, f: blinkShotFrame };
        const palm =
          rig?.sampleAuthored(state, [shot], (playback) => playback.hand(1, true))[0] ??
          this.fx.rigHand(state, 1);
        const aim = projectile?.target
          ? world(projectile.target)
          : world(target, (target.y ?? 0) + Math.min(1.4, target.h * 0.8));
        const axis = unitAxis(palm, aim);
        const origin = this.fx.orbs.orbitRig.cast(palm, axis, 0.18);
        if (projectile && !state.counter.hit) {
          const center = world(projectile.point);
          if (projectile.launch) {
            const follow = normalizedRange(age, 0, Math.min(5, projectile.duration ?? 5));
            center.addScaledVector(origin.clone().sub(world(projectile.launch)), 1 - ease(follow));
          }
          this.fx.orbs.liquid('flight', 'BloodOrbThrown', center, beamAxis(axis), 0.38, 0.62, {
            age,
            release: blinkShotFrame,
          });
          this.fx.sprite(
            'BloodLiquidTrail',
            center.clone().addScaledVector(axis, -0.12),
            0.9,
            0.46,
            0.6,
            0.83,
            { axis }
          );
          this.fx.standIns.place('glimmer', center);
        }
        if (age < 8) {
          for (const item of this.fx.spritePools.get('BloodSonicRing') ?? [])
            item.mesh.visible = false;
          this.fx.orbs.sonicBoom({ origin, axis }, age);
        }
      }
      if (part === 'ranged' && state.counter.hit) {
        const impact = state.practice?.followHitAt ?? blinkShotFrame + 12;
        const u = normalizedRange(f, impact, impact + 6);
        const center = world(target, (target.y ?? 0) + Math.min(1.4, target.h * 0.8));
        this.fx.sprite('BloodRupture', center, 1.4, 1.24, burstPhase(0.46, u), 0.91 * (1 - ease(u)));
        this.fx.standIns.replace('glimmer');
      }
    }
    if (p.actionId === 'expiry' && f >= 15 && f < 30)
      this.fx.collect(view.akoRig?.grip(1) ?? this.fx.rigHand(state, 1), f, 15, 30, 1.12);
    if (p.actionId === 'stance' && f >= 18 && f < 36) {
      const center =
        f < 34
          ? this.fx.blade.heartPoint
          : (view.akoRig?.grip(0) ?? this.fx.rigHand(state, 0))
            .lerp(view.akoRig?.grip(1) ?? this.fx.rigHand(state, 1), 0.5)
            .addScaledVector(forward(actor.yaw), 0.045);
      this.fx.collect(center, f, 18, 30, 1.32);
      if (f >= 30)
        this.fx.sprite(
          'BloodRupture',
          center,
          1.33,
          1.18,
          burstPhase(0.46, (f - 30) / 7),
          0.84 * (1 - ease((f - 33) / 3))
        );
    }
    if (p.actionId === 'melee.1' && f < 20)
      this.fx.collect(view.akoRig?.grip(1) ?? this.fx.rigHand(state, 1), f, 1, 19, 0.98);
    if (p.actionId === 'melee.5' && f < 10)
      this.fx.collect(view.akoRig?.grip(1) ?? this.fx.rigHand(state, 1), f, 0, 10, 0.66);
    if (p.actionId === 'intro' && f < 10)
      this.fx.sprite('SwapEntry', start, 1.4, 2.06, f / 10, 0.78 * (1 - f / 12));
    if (state.swapped && state.swapAge < 10 && state.swapAge >= 1) {
      const u = (state.swapAge - 1) / 9;
      this.fx.sprite('SwapEntry', world(state.incoming, 0.02), 0.89, 1.75, u, 0.68 * (1 - u));
    }
    if (this.fx.standIns.shows('prop') && p.actionId === 'liberation') {
      const hand = view.akoRig?.grip(0) ?? this.fx.rigHand(state, 0);
      const angle = this.fx.standIns.rotationOf('prop', new T.Quaternion());
      const candle = this.fx.orbs.liquid('palm.L', 'Candelabrum', hand, angle, 1);
      if (candle) {
        // Scale in the prop's own axes. Keep the gripped stem at the hand
        // and move the wick attachments with the reduced geometry.
        const dimensions = candle.bounds.getSize(v(0, 0, 0));
        const sizing = v(0.43, 0.39, 0.34);
        candle.container.scale.set(
          sizing.x / dimensions.x,
          sizing.y / dimensions.y,
          sizing.z / dimensions.z
        );
        candle.container.updateMatrixWorld(true);
        view.canvas.dataset.amplifierSize = sizing.toArray().join(',');
        const grip = candle.sockets.get('socketleftgrip');
        if (grip) {
          candle.container.position.add(hand.clone().sub(grip.getWorldPosition(v(0, 0, 0))));
          candle.container.updateMatrixWorld(true);
        }
        // The Studio pass adds delayed flame motion to these same sockets.
        if (!this.fx.extra)
          for (const wick of ['socketwickl', 'socketwickc', 'socketwickr']) {
            const node = candle.sockets.get(wick);
            if (node)
              this.fx.sprite(
                'CandleFlame',
                node.getWorldPosition(v(0, 0, 0)),
                0.12,
                0.155,
                (f % 12) / 12,
                0.83 * this.wickGlow
              );
          }
        this.fx.standIns.replace('prop');
      }
    }
    if (p.actionId === 'liberation' && f >= 70 && f < 150) {
      const u = normalizedRange(f, 70, 150);
      this.fx.sprite('BloodAura', at(actor, 0, 1, 0), 3.26, 3.13, u, 0.72 * envelope(u, 0.3, 0.8));
      if (this.fx.used.has('BloodAura')) this.fx.standIns.replace('aura');
      if (f < 104)
        this.fx.sprite(
          'BloodRupture',
          at(actor, 0, 0.93, 0),
          2,
          2,
          burstPhase(0.45, normalizedRange(f, 70, 103)),
          0.4
        );
    }
    if (p.actionId === 'liberation' && f >= 12 && f < 40) this.fx.collect(this.fx.blade.heartPoint, f, 17, 38, 0.28);
  }
}
