import { traitsOf } from '/docs/ako/actions.2714b64e72026e1c.js';
import { OrbitRig } from '/docs/ako/orbit-rig.7922068e8f453367.js';
import { legacyFormation } from '/docs/ako/runtime/formation-options.46ce6e19c1281cbd.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { clamp, ease } from '/docs/ako/geometry.eb39cfdfd1283f05.js';
import { formGeometry, formMaterial } from '/docs/ako/tripo-forms.b158f8983d6e1e4a.js';
import { up, zAxis, v, world, forward, yawRotation, sideways, normalizedRange, burstPhase, unitAxis, beamAxis } from '/docs/ako/effects/space.ceaedec7a0191e44.js';

const rangeOrbSlots = [
  [-0.77, 1.7, 0.35],
  [0.77, 1.7, 0.35],
  [-1.14, 1.18, 0.23],
  [1.14, 1.18, 0.23],
];

// Blood orbs in orbit, in the hand and in flight, with the jets and sonic bands they leave.
export class OrbEffects {
  constructor(fx) {
    this.fx = fx;
    this.orbitRig = new OrbitRig(rangeOrbSlots);
    this.rangedLaunches = new WeakMap();
    this.sonicBands = [];
  }
  liquid(owner, name, center, rotation, size, phase = 0, motion) {
    const item = this.fx.model(name, center, rotation, size, phase, motion);
    return this.orbitRig.bind(item, name, owner, motion?.slot);
  }
  standby(state, slot) {
    const clock = state.cycleFrame ?? state.f;
    const [side, height, ahead] = rangeOrbSlots[slot];
    return this.orbitRig.standby(
      state.actor,
      slot,
      side,
      height + 0.1 * Math.sin(clock * 0.15 + slot * 1.55),
      ahead + 0.075 * Math.cos(clock * 0.12 + slot * 1.22)
    );
  }
  inHand(state, palm) {
    const aim = world(state.target, (state.target.y ?? 0) + state.target.h * 0.74);
    const axis = unitAxis(palm, aim);
    // The firing hand points through the pressure orb. A thrown orb sits in the palm.
    const origin = this.orbitRig.cast(palm, axis, state.p.actionId === 'ranged.12' ? 0.18 : 0.1);
    return { origin, axis };
  }
  // Storyboards may reuse a take. Each live projectile has its own sampled
  // palm and facing, including after a reset that reuses execution numbers.
  releaseSamples(state) {
    const owner = state.live ? (state.live.rangedRelease ?? state) : state.mode;
    let samples = this.rangedLaunches.get(owner);
    if (!samples) {
      samples = new Map();
      this.rangedLaunches.set(owner, samples);
    }
    return samples;
  }
  launch(state, frameAt, attack, slot) {
    const episode = (state.cycleFrame ?? state.f) - state.f;
    const releases = this.releaseSamples(state);
    const key = [state.motionCycle ?? 'solo', episode, attack.frame, slot].join(':');
    if (releases.has(key)) return releases.get(key);
    const shot = frameAt?.(episode + attack.frame) ?? state;
    const hand = slot % 2 === 0 ? 1 : 0;
    const samples = this.fx.view.akoRig?.sampleAuthored(state, [shot], (playback) =>
      playback.hand(hand, true)
    );
    const palm = samples?.[0] ?? this.fx.view.akoRig?.grip(hand) ?? this.fx.rigHand(state, hand);
    const result = this.inHand(shot, palm);
    // A delayed paint may first see a projectile several ticks into flight.
    // Its current position must not replace the release position.
    const start = state.live?.rangedRelease?.origin;
    const proxyOrigin = start
      ? world(start)
      : shot.form
        ? world(shot.form.center, shot.form.altitude)
        : result.origin;
    result.offset = result.origin.clone().sub(proxyOrigin);
    if (samples?.[0]) releases.set(key, result);
    return result;
  }
  jet(state, launch, attack) {
    const { origin } = launch;
    const age = state.f - attack.frame;
    const phase = normalizedRange(state.f, attack.frame, attack.cancel);
    // Start at the authored palm, then converge on the unchanged shot.
    const tip = world(state.form.center, state.form.altitude).addScaledVector(
      launch.offset,
      1 - ease(age / 3)
    );
    const depth = origin.distanceTo(tip);
    const axis = depth > 0.001 ? unitAxis(origin, tip) : launch.axis;
    for (const line of this.fx.view.attackEffects.paths.slice(7, 9)) this.fx.mute(line);
    if (age < 4)
      this.fx.sprite('BloodMuzzleFlash', origin, 0.67, 0.61, normalizedRange(age, 0, 4), 0.92, {
        axis,
      });
    this.fx.view.canvas.dataset.jointFX = JSON.stringify({
      jet: age,
      origin: origin.toArray(),
      depth,
      forward: axis.dot(launch.axis),
    });
    if (depth < 0.001) return;
    const thickness = 4.4 - 2.35 * ease(phase);
    this.liquid(
      'release',
      'BloodBeam',
      origin,
      beamAxis(axis),
      v(depth, thickness, thickness),
      0.63,
      { age }
    );
    for (const n of [0.2, 0.48, 0.78]) {
      this.fx.sprite(
        'BloodLiquidTrail',
        origin.clone().lerp(tip, n),
        0.42 + depth * 0.22,
        0.36,
        ((age + n * 10) % 9) / 9,
        0.68 * (1 - 0.68 * phase),
        { axis }
      );
    }
    this.fx.droplets(origin, axis, phase, 0.72, 6);
  }
  sonicBand(index, center, axis, diameter, opacity) {
    let band = this.sonicBands[index];
    if (!band) {
      const geometry = formGeometry('ring');
      const material = formMaterial(0xec1837, opacity, 'ring');
      material.depthWrite = false;
      band = new T.Mesh(geometry, material);
      band.renderOrder = 3;
      this.fx.group.add(band);
      this.sonicBands[index] = band;
    }
    band.position.copy(center);
    band.quaternion.setFromUnitVectors(zAxis, axis);
    band.rotateZ(0.65 * index + diameter * 1.5);
    band.scale.set(diameter, diameter, 0.013 + 0.062 * opacity);
    band.material.userData.fx.clock = diameter * 3;
    band.material.userData.fx.flow = 0.74;
    band.material.opacity = opacity;
    band.visible = true;
  }
  sonicBoom(launch, age) {
    const { origin, axis } = launch;
    for (let i = 0; i < 3; i++) {
      const phase = normalizedRange(age, i, 8);
      if (age < i || phase >= 1) continue;
      const diameter = (1.05 - i * 0.22) * (1 + 1.61 * ease(phase));
      const center = origin.clone().addScaledVector(axis, 0.36 + i * 0.48 + phase * 1.18);
      const opacity = (0.95 - i * 0.1) * (1 - ease((phase - 0.28) / 0.72));
      this.sonicBand(i, center, axis, diameter, opacity);
      for (let j = 0; j < 9; j++) {
        const angle = j * 2.4 + i + 0.2 * age;
        const side = sideways(Math.atan2(axis.x, axis.z));
        const rim = side
          .multiplyScalar(Math.cos(angle))
          .addScaledVector(up, Math.sin(angle))
          .multiplyScalar(diameter * 0.52)
          .addScaledVector(axis, -phase * 0.48);
        this.fx.particles.spray.emit(
          center,
          rim.x,
          rim.y,
          rim.z,
          0.025 * diameter,
          opacity * 0.85,
          0.8
        );
      }
      this.fx.sprite(
        'BloodSonicRing',
        center,
        diameter * 1.15,
        diameter * 1.15,
        0.29 + phase * 0.5,
        0.7 * opacity,
        { normal: axis, order: 3 }
      );
    }
    const ring = this.fx.view.attackEffects.impactNodes.rings;
    this.fx.mute(ring?.strokes);
    this.fx.mute(ring?.ribbons);
    for (const flare of ring?.flares ?? []) this.fx.mute(flare);
  }
  flying(state, frameAt) {
    const { p, f, actor, ranged, mode, form } = state;
    const jet = p.actionId === 'ranged.12';
    const attacks = p.attacks.slice(0, mode.n === 2 ? 2 : 1);
    const recent = attacks.findLast((attack) => f >= attack.frame && f < attack.cancel);
    const active = ranged?.attack ?? recent;
    const id = active ? attacks.indexOf(active) : -1;
    const attackingSlot = (jet ? 0 : 2) + id;
    const clock = state.cycleFrame ?? f;
    const facing = yawRotation(actor.yaw);
    for (const slot of rangeOrbSlots.keys()) {
      const idle = this.standby(state, slot);
      let name = 'BloodOrbIdle',
        size = 0.196,
        center = idle,
        rotation = facing,
        phase = (clock % 32) / 32;
      const returned = attacks[slot - (jet ? 0 : 2)];
      if (legacyFormation && returned && f >= returned.cancel)
        size = 0.058 + 0.138 * ease(normalizedRange(f, returned.cancel, returned.cancel + 4));
      if (id >= 0 && slot === attackingSlot) {
        const age = f - active.frame;
        const prep = ranged?.start ?? 0;
        if (age < 0 && f >= prep) {
          const u = ease(normalizedRange(f, prep, jet ? active.frame - 2 : prep + 12));
          const hand = slot % 2 === 0 ? 1 : 0;
          const palm = this.fx.view.akoRig?.grip(hand) ?? this.fx.rigHand(state, hand);
          const held = this.inHand(state, palm);
          center.lerp(held.origin, u);
          rotation = facing.clone().slerp(beamAxis(held.axis), u);
          name = jet ? 'BloodOrbPressure' : 'BloodOrbThrown';
          size = 0.196 + (jet ? 0.103 : 0.156) * u;
          phase = u;
          if (!jet && u > 0.2) this.fx.collect(center, f, prep + 4, active.frame, 0.65);
        } else if (age >= 0 && f < active.cancel && form?.type === 'shot') {
          const launch = this.launch(state, frameAt, active, slot);
          const u = clamp(age / (active.cancel - active.frame));
          const { origin, axis } = launch;
          // Ease the small wrist-to-proxy offset out immediately after release.
          center = jet
            ? origin
            : world(form.center, form.altitude).addScaledVector(launch.offset, 1 - ease(age / 3));
          // Follow the released droplet's actual tangent as its palm offset
          // converges to the travelling volume. Never bridge to the next hand.
          let travel = axis;
          if (!jet && age > 0) {
            const previous = frameAt?.((state.cycleFrame ?? f) - Math.min(1, age));
            if (
              previous?.p.page === p.page &&
              previous.form?.type === 'shot' &&
              previous.form.frame === active.frame
            ) {
              const from = world(previous.form.center, previous.form.altitude).addScaledVector(
                launch.offset,
                1 - ease(Math.max(0, age - 1) / 3)
              );
              if (center.distanceToSquared(from) > 1e-6) travel = unitAxis(from, center);
            }
          }
          rotation = beamAxis(travel);
          name = jet ? 'BloodOrbPressure' : 'BloodOrbThrown';
          size = jet
            ? 0.299 - 0.226 * ease(u)
            : 0.352 * (legacyFormation ? 1 - 0.7 * ease((u - 0.63) / 0.37) : 1);
          phase = u;
          if (jet) {
            this.jet(state, launch, active);
            if (age > 0) {
              const end = world(form.center, form.altitude).addScaledVector(
                launch.offset,
                1 - ease(age / 3)
              );
              const dir = unitAxis(origin, end);
              this.fx.droplets(end.addScaledVector(dir, -0.28), dir, u, 0.4, 4);
            }
          } else {
            this.sonicBoom(launch, age);
            if (age < 8)
              this.fx.sprite(
                'BloodLiquidTrail',
                center.clone().addScaledVector(travel, -0.17),
                0.72 + 1.42 * u,
                0.45,
                u,
                0.88 * (1 - ease((u - 0.68) / 0.32)),
                { axis: travel }
              );
            if (age > 0)
              this.fx.droplets(center.clone().addScaledVector(travel, -0.22), travel, u, 0.53, 4);
          }
        }
      }
      const owner =
        name === 'BloodOrbIdle'
          ? 'orbit'
          : f < active.frame
            ? slot % 2 === 0
              ? 'palm.R'
              : 'palm.L'
            : jet
              ? 'release'
              : 'flight';
      this.liquid(owner, name, center, rotation, size, phase, {
        slot,
        clock,
        age: active ? f - active.frame : 0,
      });
    }
    this.fx.mute(this.fx.view.orb);
  }
  bombCenter(state, frameAt) {
    return this.fx.layers.anchor(state, this.center(state, frameAt));
  }
  center(state, frameAt) {
    const { bomb, f, p } = state;
    const rig = this.fx.view.akoRig;
    const reference = world(bomb);
    if (!rig) return reference;
    // The sphere rests on both animated palms, even while the torso leans back.
    function supported(left, right, radius) {
      const span = right.clone().sub(left);
      const half = span.length() * 0.5;
      span.normalize();
      const lift = up.clone().addScaledVector(span, -span.y).normalize();
      return left
        .clone()
        .lerp(right, 0.5)
        .addScaledVector(lift, Math.sqrt(Math.max(0, radius * radius - half * half)));
    }
    if (bomb.flight <= 0) {
      const contact = supported(rig.grip(0), rig.grip(1), bomb.radius);
      return reference.lerp(contact, ease(normalizedRange(f, p.cuts[1] - 6, p.cuts[1])));
    }
    // Sample the release once per distinct take, including when seeking backwards.
    // The measured offset vanishes by impact, so the target and the hit clock stay fixed.
    const episode = (state.cycleFrame ?? f) - f;
    const frame = Math.round((f - bomb.flight * p.attacks[0].frame) / (1 - bomb.flight));
    const key = [state.motionCycle ?? 'solo', episode, 'bomb', frame].join(':');
    const releases = this.releaseSamples(state);
    let offset = releases.get(key);
    if (!offset) {
      const release = frameAt?.(episode + frame);
      if (!release?.bomb) return reference;
      [offset] = rig.sampleAuthored(state, [release], (playback) =>
        supported(playback.hand(0, true), playback.hand(1, true), release.bomb.radius).sub(
          world(release.bomb)
        )
      );
      if (!offset) return reference;
      releases.set(key, offset);
    }
    return reference.addScaledVector(offset, 1 - ease(bomb.flight));
  }
  paint(state, frameAt) {
    const { p, f, form, actor, bomb } = state;
    const view = this.fx.view;
    const heading = forward(actor.yaw);
    const beam = p.move === 'beam';
    // At the 33F cut the jet stops. Only the detached spray persists;
    // sample its last world path, never the incoming attack's moving hands.
    if (state.motionCycle && (traitsOf(p.actionId).followsJet) && f < 6 && frameAt) {
      const prev = frameAt(state.cycleFrame - f - 1)?.form;
      if (prev?.type === 'capsule' && prev.active) {
        const axis = forward(prev.yaw);
        for (const fraction of [0.18, 0.65]) {
          const point = world(prev.center, prev.altitude).addScaledVector(
            axis,
            prev.depth * fraction
          );
          point.y -= 0.013 * f * f;
          this.fx.droplets(point, axis, 0.22 + (0.78 * f) / 6, 0.65, 5);
        }
      }
    }
    if (beam) {
      const hand = (index) => view.akoRig?.grip(index) ?? this.fx.rigHand(state, index);
      const origin = this.orbitRig.cast(hand(1).lerp(hand(0), 0.5), heading, 0.1);
      const start = p.attacks[0].frame;
      if (f < start) {
        this.liquid(
          'palms',
          'BloodOrbPressure',
          origin,
          beamAxis(heading),
          0.14 + 0.15 * ease(f / (start - 2)),
          f / start,
          { age: f - start }
        );
        this.fx.collect(origin, f, 4, start, 0.8);
        return;
      }
      if (!form?.active) {
        const off = p.cuts[3];
        if (f >= off && f < off + 11 && !state.done) {
          const vapor = (f - off) / 11;
          this.fx.sprite(
            'BloodFingerSmoke',
            origin.addScaledVector(heading, 0.14 * vapor),
            0.7,
            0.78,
            vapor,
            0.69
          );
        }
        return;
      }
      const tip = world(form.center, form.altitude).addScaledVector(forward(form.yaw), form.depth);
      const axis = unitAxis(origin, tip),
        length = origin.distanceTo(tip);
      // Keep the pressure core between the palms as the first jet opens.
      if (f < start + 4)
        this.liquid(
          'palms',
          'BloodOrbPressure',
          origin,
          beamAxis(axis),
          0.29 * (1 - ease((f - start) / 4)),
          1,
          { age: f - start }
        );
      const luminosity = 1 - ease((f - 34) / 8);
      const size = Math.max(0.24, form.radius * 2.8) * (0.7 + 0.3 * luminosity);
      if (
        length > 0.03 &&
        this.liquid('palms', 'BloodBeam', origin, beamAxis(axis), v(length, size, size), 0.62, {
          age: f - start,
        })
      ) {
        this.fx.mute(view.beam);
        this.fx.mute(view.halo);
        for (const { cap } of view.beamCaps) this.fx.mute(cap);
      }
      for (let n = 0; n < 3; n++) {
        const position = origin
          .clone()
          .lerp(tip, [0.13, 0.45, 0.72][n])
          .addScaledVector(up, 0.055 * Math.sin(n + f * 0.72));
        this.fx.sprite(
          'BloodLiquidTrail',
          position,
          Math.min(2.0, 0.75 + length * 0.21),
          0.36,
          ((f + n * 3) % 12) / 11,
          0.73 * (0.4 + 0.6 * luminosity),
          { axis }
        );
      }
      this.fx.droplets(origin.clone().lerp(tip, 0.18), axis, ((f - 26) % 9) / 9, 0.86, 8);
      this.fx.droplets(origin.clone().lerp(tip, 0.65), axis, ((f - 23) % 7) / 7, 0.75, 6);
      if (f < 31)
        this.fx.sprite(
          'BloodMuzzleFlash',
          origin,
          0.84,
          0.71,
          burstPhase(2 / 11, (f - 26) / 5),
          0.95,
          { axis }
        );
      if (this.fx.used.has('BloodMuzzleFlash')) {
        this.fx.mute(view.attackEffects.flash);
        this.fx.mute(view.attackEffects.glimmer);
      }
    }
    if (traitsOf(p.actionId).throwsPair) {
      this.flying(state, frameAt);
      const performanceFrame = state.phaseFrame ?? f;
      if (
        p.actionId === 'ranged.12' &&
        !state.done &&
        performanceFrame >= p.cuts[2] &&
        performanceFrame < p.cuts[3] + 11
      ) {
        const u = normalizedRange(performanceFrame, p.cuts[2], p.cuts[3] + 11);
        const last = (state.mode.n ?? 1) > 1 ? 0 : 1;
        const hand = view.akoRig?.fingertip(last) ?? this.fx.rigHand(state, last);
        this.fx.sprite('BloodFingerSmoke', hand.addScaledVector(up, 0.05 * u), 0.49, 0.6, u, 0.9);
      }
    }
    if (bomb) {
      const center = this.bombCenter(state, frameAt),
        s = bomb.radius;
      if (
        this.liquid(
          bomb.flight > 0 ? 'flight' : 'palms',
          'BloodOrbBomb',
          center,
          yawRotation(actor.yaw),
          s * 2.0,
          (f % 32) / 32
        )
      ) {
        this.fx.mute(view.orb);
        this.fx.mute(view.bombSurface);
        this.fx.mute(view.bombFragments);
      }
      if (bomb.flight > 0) {
        // The throw curves down from the sampled two-hand release. Derive
        // its tangent from the same path, including the fading release offset.
        const previous = frameAt?.((state.cycleFrame ?? f) - Math.min(1, bomb.flight * 10));
        let axis = forward(actor.yaw).setY(-0.66).normalize();
        if (previous?.p.actionId === 'ranged.5' && previous.bomb) {
          const from =
            previous.bomb.flight > 0
              ? this.bombCenter(previous, frameAt)
              : (this.fx.view.akoRig?.sampleAuthored(state, [previous], () =>
                this.bombCenter(previous, frameAt)
              )?.[0] ?? world(previous.bomb));
          if (from && center.distanceToSquared(from) > 1e-6) axis = unitAxis(from, center);
        }
        this.fx.sprite('BloodLiquidTrail', center, s * 2.6, s * 1.12, (f % 12) / 12, 0.78, { axis });
        this.fx.droplets(
          center.clone().addScaledVector(axis, -s * 0.64),
          axis,
          (f % 12) / 12,
          s * 0.73,
          8
        );
      } else this.fx.collect(center, f, 2, p.cuts[2] - 8, s * 2.5 + 0.28);
    }
    if (p.actionId === 'ranged.5' && form) {
      const [contact, burst] = p.attacks[0].ticks;
      if (f >= contact && f < burst) {
        const u = normalizedRange(f, contact, burst);
        const diameter = 3.5 * (legacyFormation ? 1 - 0.82 * ease(u) : 1);
        this.liquid(
          'contact',
          'BloodOrbBomb',
          world(form.center, (form.center.y ?? 0) + diameter * 0.5),
          yawRotation(actor.yaw),
          diameter,
          (f % 32) / 32
        );
      } else if (f >= burst && f < burst + 8) {
        const u = normalizedRange(f, burst, burst + 8);
        this.fx.sprite(
          'BloodRupture',
          world(form.center, (form.center.y ?? 0) + 0.78),
          form.radius * 2.05,
          form.radius * 1.3,
          burstPhase(6 / 11, u),
          0.98 * (1 - u)
        );
      }
    }
  }
  begin() {
    for (const band of this.sonicBands) band.visible = false;
  }
  dispose() {
    for (const band of this.sonicBands) band.material.dispose();
  }
}
