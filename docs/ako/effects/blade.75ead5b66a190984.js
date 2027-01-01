import { actionOf, traitsOf } from '/docs/ako/actions.68a332502da2f5af.js';
import { legacyFormation } from '/docs/ako/runtime/formation-options.46ce6e19c1281cbd.js';
import { incomingRanged } from '/docs/ako/actions/material.c4689841b38e2e60.js';
import { bladeSize } from '/docs/ako/blood-action-catalog.da07edd4f313df2f.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { whipReach, bombSpray, closingJets } from '/docs/ako/impact-tools.8635fa31eea275ac.js';
import { clamp, ease } from '/docs/ako/geometry.4f7b3270e328f928.js';
import { up, xAxis, v, world, forward, yawRotation, sideways, at, normalizedRange, burstPhase, envelope, unitAxis } from '/docs/ako/effects/space.c792ccbbfc0af24f.js';

// The sword and whip: contacts, trails, and the heart that forms between swings.
export class BladeEffects {
  constructor(fx) {
    this.fx = fx;
    this.swordTraces = new WeakMap();
    this.bladeContacts = new WeakMap();
  }
  contact(state, event, frameAt) {
    const rig = this.fx.view.akoRig,
      blade = this.fx.assets.get('BloodSword');
    if (
      actionOf(event.sourcePage) === 'melee.4' &&
      event.kind === 'thorns' &&
      event.tick != null &&
      frameAt &&
      rig
    ) {
      const sample = frameAt(event.tick);
      const strike = this.fx.melee.lash(this.fx, state, frameAt, sample);
      if (strike) {
        this.fx.melee.strikeLash = strike;
        // Only the enemy flash uses the closest point. Spines break free
        // outside the bend and travel along the outgoing tangent.
        const prev = this.fx.melee.lash(this.fx, state, frameAt, frameAt(event.tick - 0.5));
        const age = clamp(event.age ?? 0);
        const lead = strike.path[36],
          slide = unitAxis(prev.path[36], lead);
        const outward = unitAxis(strike.handle, lead);
        const fade = 1 - ease((age - 0.37) / 0.63);
        const anchor = lead
          .clone()
          .addScaledVector(slide, 0.83 * age)
          .addScaledVector(outward, 0.22 * age)
          .addScaledVector(up, -0.38 * age * age);
        const pieces = [];
        for (let i = 0; i < 8; i++) {
          const k = 29 + ((i * 7) % 12),
            a = i * 2.39996 + strike.f;
          const travel = unitAxis(prev.path[k], strike.path[k])
            .addScaledVector(outward, 0.25 + 0.48 * Math.sin(a))
            .addScaledVector(up, 0.47 * Math.cos(a))
            .normalize();
          const t = age + 0.068 + (i % 3) * 0.03;
          const at = strike.path[k]
            .clone()
            .addScaledVector(travel, t * (0.72 + 0.31 * Math.sin(6.8 * i)))
            .addScaledVector(up, -0.53 * t * t);
          const length = (0.19 + 0.1 * Math.sin(a * 3)) * (0.36 + 0.64 * fade);
          const q = new T.Quaternion().setFromUnitVectors(xAxis, travel);
          const thorn = this.fx.particles.put(
            'vine',
            at,
            q,
            length,
            0.05,
            0.043,
            0xc10637,
            fade * 0.97,
            t
          );
          if (thorn) pieces.push(at.toArray());
          this.fx.particles.spray.emit(at, travel.x * 0.08, 0.04, travel.z * 0.08, 0.032, fade, 0.9);
        }
        this.fx.view.canvas.dataset.thornFX = JSON.stringify(
          { strike: strike.f, contact: strike.contact.toArray(), edge: lead.toArray(), pieces },
          (_, v) => (typeof v === 'number' ? +v.toFixed(4) : v)
        );
        return anchor;
      }
    }
    if (
      !frameAt ||
      !rig ||
      !blade ||
      event.tick == null ||
      !traitsOf(actionOf(event.sourcePage)).shattersFloor
    )
      return event.center;
    const strike = frameAt(event.tick);
    const contactTick =
      actionOf(event.sourcePage) === 'melee.5'
        ? event.tick
        : event.tick - strike.f + (actionOf(event.sourcePage) === 'melee.1' ? strike.p.attacks[0].frame : 17);
    let points = this.bladeContacts.get(strike.mode);
    if (!points) {
      points = new Map();
      this.bladeContacts.set(strike.mode, points);
    }
    if (!points.has(contactTick)) {
      const marker = blade.scene.getObjectByName('BloodSword_TIP');
      if (!marker) return event.center;
      const [point] = rig.sampleAuthored(state, [frameAt(contactTick)], (player, cut) => {
        const pose = player.sword(cut);
        if (!pose?.visible) return null;
        return marker
          .getWorldPosition(v(0, 0, 0))
          .multiplyScalar(pose.scale)
          .applyQuaternion(pose.quaternion)
          .add(pose.position)
          .setY(event.center.y);
      });
      if (point) points.set(contactTick, point);
    }
    return points.get(contactTick) ?? event.center;
  }
  impacts(state, impacts, frameAt) {
    const { p, actor, f } = state;
    const map = {
      shards: 'BloodCrystals',
      thorns: 'BloodCrystals',
      rings: 'BloodSonicRing',
      stone: 'BloodImpact',
      petals: 'BloodPetalBurst',
      pool: 'BloodPool',
      pressure: 'BloodRupture',
      splash: p.actionId === 'intro' ? 'BloodStepImpact' : 'BloodImpact',
      mist: 'FelineAura',
    };
    for (const event of impacts) {
      const { kind, size, yaw } = event;
      const center = this.contact(state, event, frameAt);
      if (
        kind === 'rings' &&
        ((p.actionId === 'ranged.34' && actionOf(event.sourcePage) === 'ranged.34') ||
          (p.actionId === 'counter' && state.mode?.id === 'ranged'))
      )
        continue;
      if (p.actionId === 'enhanced.12' && kind === 'mist') continue;
      // The transport emits global ticks on a cycle and local ticks on a sheet.
      const age =
        event.tick === undefined || (['shards', 'thorns'].includes(kind) && event.age != null)
          ? clamp(event.age ?? 0.3)
          : normalizedRange(
            state.cycleFrame ?? f,
            event.tick,
            event.tick + (kind === 'geyser' ? 10 : 8)
          );
      if (kind === 'geyser') {
        const alpha = 1 - ease((age - 0.66) / 0.34);
        if (event.burstRadius) {
          const jets = bombSpray({ ...event, age });
          const open = jets.length > 1;
          const spread = open ? event.burstRadius * 1.87 : size * 0.68;
          const t = open ? 0.36 + 0.6 * clamp((age * 10 - event.burstDelay) / 5) : age + 0.17;
          this.fx.sprite('BloodImpact', center.clone().setY(0.037), spread, spread, t, alpha, {
            floor: true,
            yaw,
          });
          for (const jet of jets)
            this.fx.sprite('BloodGeyser', jet.point, jet.width, jet.height, jet.phase, alpha, {
              yaw,
              side: Math.sign(jet.point.x - center.x),
              crown: open,
            });
          continue;
        }
        const show = this.fx.sprite(
          'BloodImpact',
          center.clone().setY(0.037),
          size * 1.35,
          size * 1.35,
          age,
          alpha,
          { floor: true, yaw }
        );
        // Sample at contact: the cycle can advance while the plume is still falling.
        const cast = actionOf(event.sourcePage) === 'melee.5' ? (frameAt?.(event.tick)?.form ?? state.form) : null;
        if (show && cast?.caster) {
          for (const [index, { base, h, phase }] of closingJets(cast, center, age).entries()) {
            const width = size * h * [0.67, 0.6, 0.68, 0.72][index];
            const height = size * h * [1.22, 1.38, 1.41, 1.39][index];
            const side = [0, -1, 1, -0.5][index];
            const foot = base
              .clone()
              .addScaledVector(sideways(cast.yaw), side * 0.074 * cast.width);
            this.fx.sprite('BloodGeyser', foot, width, height, phase, alpha, { yaw: cast.yaw, side });
            if (alpha >= 0.012)
              this.fx.studioMelee?.geyser(foot, width, height, phase, alpha, index, this.fx.particles);
          }
          // Ground fingers run from the actual blade contact towards the outer jets.
          this.fx.particles.runoff(center, cast, age, alpha);
          for (const [side, advance, delay, scale] of [
            [0.79, 0.18, 0.17, 0.43],
            [-0.86, 0.79, 0.31, 0.57],
          ]) {
            const u = clamp((age - delay) / (1 - delay));
            if (u <= 0 || u >= 1) continue;
            const flank = world(cast.caster, 0.034)
              .addScaledVector(forward(cast.yaw), cast.depth * advance)
              .addScaledVector(sideways(cast.yaw), 0.5 * cast.width * side);
            this.fx.sprite('BloodGeyser', flank, size * 0.32, size * scale, u, alpha * 0.85, {
              yaw: cast.yaw,
              side,
            });
          }
          continue;
        }
        if (show) {
          for (const [j, [s, d, h]] of [
            [-0.14, 0.06, 1.15],
            [-0.66, 0.44, 0.86],
            [0.61, 0.43, 0.94],
            [0.16, 0.98, 0.73],
          ].entries()) {
            const delay = actionOf(event.sourcePage) === 'melee.5' ? j * 0.16 : 0;
            if (age < delay) continue;
            const point = center
              .clone()
              .setY(0.025)
              .addScaledVector(sideways(yaw), size * 0.43 * s)
              .addScaledVector(forward(yaw), size * 0.43 * d);
            this.fx.sprite(
              'BloodGeyser',
              point,
              size * h * 1.04,
              size * h * 1.2,
              clamp(age - delay),
              alpha
            );
          }
        }
        continue;
      }
      const sprite = map[kind];
      if (!sprite) continue;
      const floor = ['splash', 'pool', 'stone'].includes(kind);
      const extent = kind === 'thorns' ? size * 0.43 : size;
      const point = center.clone();
      if (floor && !(kind === 'splash' && p.actionId === 'intro')) point.y = Math.max(0.027, point.y);
      const baseAlpha =
        kind === 'pool' ? 0.65 : kind === 'mist' ? 0.69 : 0.9 * (1 - ease((age - 0.63) / 0.37));
      const phase = ['splash', 'stone', 'petals', 'pressure'].includes(kind)
        ? burstPhase(0.46, age)
        : age;
      this.fx.sprite(sprite, point, extent, extent, phase, baseAlpha, {
        floor: floor && p.actionId !== 'intro',
        yaw,
        axis: kind === 'rings' ? forward(actor.yaw) : undefined,
        order: kind === 'mist' ? 1 : 2,
      });
    }
    // Paint only the 3D layer. The original event meshes still drive the top view.
    for (const type of Object.keys(this.fx.view.attackEffects.impactNodes)) {
      const sprite = type === 'geyser' ? 'BloodGeyser' : map[type];
      if (
        !this.fx.used.has(sprite) &&
        !(
          ['shards', 'thorns'].includes(type) &&
          this.fx.assets.has(sprite) &&
          impacts.some((event) => event.kind === type)
        )
      )
        continue;
      const old = this.fx.view.attackEffects.impactNodes[type];
      this.fx.mute(old.strokes);
      this.fx.mute(old.ribbons);
      for (const flare of old.flares) this.fx.mute(flare);
    }
  }
  trace(state, frameAt, prop, attackIndex) {
    const { p, f, mode, cycleFrame } = state;
    const rig = this.fx.view.akoRig;
    if (!prop || !rig || !frameAt) return null;
    const hits =
      p.actionId === 'counter'
        ? mode.events
          .filter((event) => event.additional && event.kind === 'hit')
          .map((event) => event.frame)
        : p.attacks.flatMap((attack) => attack.ticks ?? [attack.frame]);
    const hit = hits[attackIndex];
    if (hit === undefined) return null;
    const tip = prop.sockets.get('bloodswordtip'),
      grip = prop.sockets.get('bloodswordgripprimary');
    if (!tip || !grip) return null;
    let traces = this.swordTraces.get(mode);
    if (!traces) {
      traces = new Map();
      this.swordTraces.set(mode, traces);
    }
    const origin = (cycleFrame ?? f) - f;
    const key = origin + ':' + p.page + ':' + attackIndex;
    if (!traces.has(key)) {
      const samples = [];
      const lead = p.actionId === 'melee.5' ? (attackIndex === 2 ? 8 : 3) : p.actionId === 'melee.2' ? 5 : 8;
      const start = hit - lead;
      const end = hit + (p.actionId === 'melee.2' ? 15 : 0);
      for (let frame = start; frame <= end; frame += 0.5) {
        const sample = frameAt(origin + frame);
        if (sample.p !== p || sample.f !== frame) break;
        samples.push(sample);
      }
      const local = (node) => prop.container.worldToLocal(node.getWorldPosition(v(0, 0, 0)));
      const bladeTip = local(tip);
      const points = rig
        .sampleAuthored(state, samples, (playback, sample) => {
          const pose = playback.sword(sample);
          if (!pose?.visible) return null;
          const offset = bladeTip
            .clone()
            .multiplyScalar(pose.scale)
            .applyQuaternion(pose.quaternion);
          return { frame: sample.f, point: offset.add(pose.position) };
        })
        .filter(Boolean);
      traces.set(key, points);
    }
    const samples = traces.get(key).filter((sample) => sample.frame <= f);
    return samples.length >= 2 ? samples.map((sample) => sample.point) : null;
  }
  whipTransition(state, frameAt) {
    const { f } = state,
      rig = this.fx.view.akoRig;
    if (!rig) return;
    // A few late beads come from the flick, not a new sweep or another hit.
    if (f >= 42) {
      if (f < 53 && frameAt) {
        const release = (state.cycleFrame ?? f) - f + 42;
        const prev = frameAt(release - 2),
          next = frameAt(release);
        const [before, after] = rig.sampleAuthored(state, [prev, next], (player) =>
          player.hand(0, true)
        );
        if (before && after) {
          const dt = (f - 41) / 12,
            axis = unitAxis(before, after);
          for (let i = 0; i < 6; i++) {
            const distance = dt * (0.31 + 0.085 * i);
            this.fx.particles.spray.emit(
              after,
              (axis.x + 0.33 * Math.cos(5 * i)) * distance,
              axis.y * distance + 0.085 * dt - 0.68 * dt * dt,
              axis.z * distance,
              0.035 - 0.002 * i,
              0.91 * (1 - dt * dt),
              0.94
            );
          }
        }
      }
      return;
    }
    const wrist = rig.grip(0),
      right = rig.grip(1);
    if (f < 10) {
      const blade = rig.swordPose(state);
      const remaining = 1 - ease(f / 10);
      if (blade?.visible) {
        const s = blade.scale;
        this.fx.model(
          'BloodSword',
          blade.position,
          blade.quaternion,
          legacyFormation ? v(s * remaining ** 1.6, s * Math.sqrt(remaining), s * remaining) : s,
          0,
          { sink: wrist }
        );
      }
    }
    if (f > 0 && f < 14) {
      const progress = ease(f / 14),
        axis = unitAxis(right, wrist);
      const midpoint = right.clone().lerp(wrist, progress);
      const span = right.distanceTo(wrist) * Math.sin(progress * Math.PI);
      this.fx.sprite(
        'BloodLiquidTrail',
        midpoint,
        span + 0.09,
        0.17,
        progress,
        0.88 * envelope(progress),
        { axis }
      );
      this.fx.collect(wrist, f, 2, 14, 0.48);
    }
    if (f <= 4) return;
    // The same pair of sweeps drives the tip, trail and two thorn bursts.
    // Reconstruct the held/retracting pose independently of the previous seek.
    const lash = this.fx.melee.lash(this.fx, state, frameAt);
    if (!lash) return;
    this.fx.melee.liveLash = lash;
    const thickness = 0.78 * (legacyFormation ? whipReach(f) : 1);
    const whip = this.fx.model(
      'BloodWhip',
      wrist,
      new T.Quaternion(),
      thickness,
      normalizedRange(f, 14, 32),
      undefined,
      lash.path
    );
    if (!whip) return;
    for (const path of this.fx.view.attackEffects.paths.slice(0, 3)) if (path.visible) this.fx.mute(path);
    this.fx.melee.paint(this.fx, state, frameAt, whip);
    const path = lash.path;
    const curve = path.reduce((s, p, i) => (i ? s + p.distanceTo(path[i - 1]) : 0), 0);
    const direct = wrist.distanceTo(lash.point);
    const { target } = state;
    const arc = this.fx.melee.opticalArc;
    this.fx.view.canvas.dataset.whipFX = JSON.stringify(
      {
        root: wrist.toArray(),
        mid: path[20].toArray(),
        tip: lash.point.toArray(),
        meshRoot: whip.joints?.[0].distanceTo(wrist),
        meshTip: whip.joints?.[1].distanceTo(lash.point),
        curvature: curve - direct,
        reach: direct,
        contact: Math.hypot(lash.contact.x - target.x, lash.contact.z - target.z),
        trail: arc ? arc.at(-1).distanceTo(lash.point) : null,
        strike: this.fx.melee.strikeLash?.f,
      },
      (_, x) => (typeof x === 'number' ? +x.toFixed(5) : x)
    );
  }
  paint(state, impacts, frameAt) {
    const { p, f, actor, mode } = state;
    const view = this.fx.view;
    const identity = yawRotation(actor.yaw);
    let sword;
    if (view.weapon.visible && this.fx.assets.has('BloodSword')) {
      const old = view.weapon;
      const authored = view.akoRig?.swordPose(state);
      this.fx.mute(old);
      if (authored?.visible) {
        sword = this.fx.model(
          'BloodSword',
          authored.position,
          authored.quaternion,
          authored.scale,
          0,
          { bodyClock: authored.bodyClock, space: authored.space }
        );
      } else if (!authored) {
        const [height, width] = p.actionId === 'expiry' ? [1.66, 0.33] : [1.6, 0.37];
        const scale = legacyFormation && p.actionId === 'expiry' ? old.scale.y : 1;
        const grip = view.akoRig?.grip(1) ?? this.fx.rigHand(state, 1);
        const rotation = old.getWorldQuaternion(new T.Quaternion());
        sword = this.fx.model('BloodSword', grip, rotation, 1);
        const dimensions = sword.bounds.getSize(v(0, 0, 0));
        sword.container.scale.set(
          (width / dimensions.x) * scale,
          (height / dimensions.y) * scale,
          Math.min(0.93, width / 0.36) * scale
        );
      }
    }
    if (traitsOf(p.actionId).swingsSword) {
      for (const line of view.attackEffects.paths.slice(0, 3)) if (line.visible) this.fx.mute(line);
      this.fx.melee.paint(this.fx, state, frameAt, sword);
    } else if (p.actionId === 'counter' && state.counter?.part === 'melee') {
      if (sword && frameAt) {
        for (const line of view.attackEffects.paths.slice(0, 3)) if (line.visible) this.fx.mute(line);
        this.fx.melee.paint(this.fx, state, frameAt, sword);
      }
    }
    const showHeart =
      (view.heart.visible && p.actionId !== 'resonance') ||
      (p.actionId === 'resonance' && f < 26) ||
      (p.actionId === 'ranged.12' && state.cut === p.sections.length - 1 && !state.done);
    if (showHeart) {
      const hand = this.fx.rigHand(state, 1).lerp(this.fx.rigHand(state, 0), 0.5);
      // A hand heart follows both palms. The liberation wink is a small
      // floating accent on the face, independent of the prop's wrist.
      const rig = view.akoRig;
      let anchor = view.heart.getWorldPosition(v(0, 0, 0)),
        size = 0.46,
        phase = clamp(f / 26);
      if (p.actionId === 'resonance') anchor = hand.addScaledVector(forward(actor.yaw), 0.14);
      if (p.actionId === 'ranged.12') {
        const t = state.phaseFrame ?? f,
          bloom = ease(normalizedRange(t, 104, 116));
        const back = view.camera
          .getWorldDirection(v(0, 0, 0))
          .setY(0)
          .normalize();
        identity.copy(yawRotation(Math.atan2(back.x, back.z)));
        anchor = at(actor, 0, 0.97 + 0.11 * bloom, 0).addScaledVector(back, 0.5);
        size =
          (0.42 + 1.28 * bloom) *
          (legacyFormation ? 1 - 0.91 * ease(normalizedRange(t, 138, 145)) : 1);
        phase = normalizedRange(t, 105, 144);
      }
      if (p.actionId === 'stance') {
        const palms = rig ? rig.grip(0).lerp(rig.grip(1), 0.5) : hand;
        anchor = palms.addScaledVector(forward(actor.yaw), 0.045);
        size = legacyFormation
          ? 0.2 * ease(normalizedRange(f, 2, 15)) * (1 - ease(normalizedRange(f, 30, 34)))
          : 0.2;
        phase = normalizedRange(f, 10, 30);
      }
      if (p.actionId === 'liberation') {
        const head =
          rig?.root.getObjectByName('mixamorigHead') ?? rig?.root.getObjectByName('mixamorig:Head');
        if (head) {
          const face = head.getWorldPosition(v(0, 0, 0));
          anchor = face
            .addScaledVector(this.fx.cameraRight, 0.145)
            .addScaledVector(this.fx.cameraUp, 0.08)
            .addScaledVector(forward(actor.yaw), 0.12);
        }
        size = legacyFormation ? 0.078 * (1 - ease(normalizedRange(f, 28, 40))) : 0.078;
        phase = normalizedRange(f, 12, 39);
      }
      this.heartPoint = anchor;
      if (
        this.fx.orbs.liquid(
          p.actionId === 'liberation' ? 'head' : p.actionId === 'ranged.12' ? 'gesture' : 'palms',
          'BloodHeart',
          anchor,
          p.actionId === 'liberation' ? view.camera.quaternion : identity,
          size,
          phase
        )
      )
        this.fx.mute(view.heart);
    }
    if (p.actionId === 'melee.4' && !state.meleeTake) this.whipTransition(state, frameAt);
    if (p.actionId === 'stance' && !legacyFormation) this.stanceTransition(state);
  }
  stanceTransition(state) {
    const { actor, f } = state;
    const fromRange = incomingRanged(state);
    const phase = f < 13 ? 'absorb' : f >= 30 ? 'reform' : null;
    if (!phase) return;
    const forming = phase === 'reform';
    const u = forming ? ease(normalizedRange(f, 30, 40)) : 1 - ease(normalizedRange(f, 0, 13));
    const rig = this.fx.view.akoRig;
    const grip = rig?.grip(1) ?? this.fx.rigHand(state, 1);
    const origin =
      this.heartPoint ?? grip.clone().lerp(rig?.grip(0) ?? this.fx.rigHand(state, 0), 0.5);
    const facing = yawRotation(actor.yaw);
    if (fromRange !== forming) {
      for (let slot = 0; slot < 4; slot++) {
        const center = origin.clone().lerp(this.fx.orbs.standby(state, slot), u);
        this.fx.orbs.liquid('stance', 'BloodOrbIdle', center, facing, 0.196, (f % 32) / 32, {
          slot,
          clock: f,
        });
      }
    } else {
      const blade = rig?.swordPose(state);
      const direction =
        blade?.quaternion ?? facing.multiply(new T.Quaternion().setFromAxisAngle(xAxis, 1.44));
      const size = bladeSize * (rig?.model.getWorldScale(v(0, 0, 0)).x ?? 1);
      this.fx.model('BloodSword', grip, direction, blade?.scale ?? size, 0, { sink: origin });
    }
  }
  begin() {
    this.heartPoint = null;
  }
}
