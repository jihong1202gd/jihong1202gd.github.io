import { definitionOf, traitsOf } from '/docs/ako/actions.c9deae948f76b599.js';
import { registerBody } from '/docs/ako/runtime/body-passes.399e3d2062eae32a.js';
import { positionKey, headingOf, shift } from '/docs/ako/runtime/trajectory.b5a95eb391a3fc39.js';
import { trimSkin, plainMap } from '/docs/ako/runtime/skin-inputs.139abcd550ee9ab0.js';
import { legacyFormation } from '/docs/ako/runtime/formation-options.46ce6e19c1281cbd.js';
import { bladeSize as swordSize } from '/docs/ako/blood-action-catalog.3115fa00a0d357ae.js';
import * as THREE from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { applyInk } from '/docs/ako/ink.8d20cb7d6fd40592.js';
import { bodyFrameFor } from '/docs/ako/body-motion-map.fa1852ca1cba912e.js';
import { clamp, ease } from '/docs/ako/geometry.63d07759aa15242c.js';

import { patchExtraWeights } from '/docs/ako/runtime/skin-program.4444d4085eab15b5.js';
const adjustedGeometries = new WeakSet();
export function installSourceSkin(model) {
  const seen = new Set();
  const depth = new Set();
  model.traverse((mesh) => {
    if (!mesh.isSkinnedMesh) return;
    trimSkin(mesh);
    const { geometry } = mesh;
    registerBody(geometry);
    const sets = Object.keys(geometry.attributes)
      .filter((name) => /^weights_[1-9]\d*$/.test(name))
      .map((name) => Number(name.split('_')[1]))
      .filter((i) => geometry.hasAttribute('joints_' + i));
    if (!sets.length) return;
    if (!adjustedGeometries.has(geometry)) {
      const first = geometry.getAttribute('skinWeight');
      const extra = sets.map((i) => geometry.getAttribute('weights_' + i));
      for (let index = 0; index < first.count; index++) {
        let share = 1;
        for (const weights of extra)
          share -=
            weights.getX(index) + weights.getY(index) + weights.getZ(index) + weights.getW(index);
        share = Math.max(share, 0);
        first.setXYZW(
          index,
          first.getX(index) * share,
          first.getY(index) * share,
          first.getZ(index) * share,
          first.getW(index) * share
        );
      }
      first.needsUpdate = true;
      adjustedGeometries.add(geometry);
    }
    for (const material of [].concat(mesh.material)) {
      if (!seen.has(material)) patchExtraWeights(material, sets);
      seen.add(material);
    }
    const material = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    patchExtraWeights(material, sets);
    mesh.customDepthMaterial = material;
    depth.add(material);
  });
  const releaseMap = plainMap(model);
  const removeInk = applyInk(model);
  return () => {
    releaseMap();
    removeInk();
    for (const material of depth) material.dispose();
  };
}

const vec = () => new THREE.Vector3();
const up = new THREE.Vector3(0, 1, 0);
// The asset lies in the local XY plane. Its +Y marker is the tip and its
// cutting edges face along +/-X. Rotate about the measured shaft, through
// the primary grip and tip, when bringing an edge into the cutting plane.
const swordTip = new THREE.Vector3(0.00861244, 1.23191488, 0);
const lowerGrip = new THREE.Vector3(-0.02009569, -0.14574468, 0);

export function makeAuthoredPlayback(
  model,
  alignment,
  sceneRoot,
  bones,
  player,
  scale,
  ground,
  soles
) {
  const hands = ['Left', 'Right'].map((side) => ({
    wrist: bones.get('mixamorig' + side.toLowerCase() + 'hand'),
    middle: bones.get('mixamorig' + side.toLowerCase() + 'handmiddle1'),
    index: bones.get('mixamorig' + side.toLowerCase() + 'handindex1'),
    pinky: bones.get('mixamorig' + side.toLowerCase() + 'handpinky1'),
  }));
  // Exported with the source take. Sampling this node also drives the continuous mesh trail.
  const prop21 = model.getObjectByName('P21_BloodControl');
  if (!prop21) throw new Error('Outdated 1st motion GLB');
  const controller = model.getObjectByName('AKO_BloodControl');
  if (!controller) throw new Error('Integrated control keys missing');
  const hip = bones.get('mixamorighips');
  const sourceBones = [...bones.values()];
  let current, outgoingSword, planted;
  const bindOffset = alignment.position.clone();
  let historyPose;
  function sample(state, key = bodyFrameFor(state)) {
    if (!key) return null;
    if (historyPose) historyPose(key.clip, key.seconds);
    else player.sample(key.clip, key.seconds);
    return key;
  }
  function place(state) {
    const { actor, p } = state;
    // The authored clips carry their own turns, so the parent supplies only gameplay heading.
    const lift = state.imported
      ? 0
      : state.practice || traitsOf(p.actionId).keepsHeight || traitsOf(state.motionFrom?.p.actionId).firesBeam
        ? actor.y
        : 0;
    sceneRoot.position.set(actor.x, lift, actor.z);
    sceneRoot.quaternion.setFromAxisAngle(up, actor.yaw);
    alignment.position.set(0, ground, 0);
    sceneRoot.updateMatrixWorld(true);
    const center = sceneRoot.worldToLocal(hip.getWorldPosition(vec()));
    alignment.position.x = -center.x;
    alignment.position.z = -center.z;
    sceneRoot.updateMatrixWorld(true);
  }
  return {
    // A trail is a read-only visitor. Its private interpolants must not
    // trigger a second presentation of the current body or advance a mixer.
    history(state, samples, read) {
      const base = current;
      const visit = () => samples.map((s) => (this.update(s) ? read(this, s) : null));
      if (
        !base ||
        !player.visit ||
        !samples.every(
          (s) =>
            s &&
            !s.motionFrom &&
            !traitsOf(s.p.actionId).entersField &&
            (s.meleeTake || s.imported || traitsOf(s.p.actionId).waitsForBlow) &&
            bodyFrameFor(s)?.clip === base.clip
        )
      ) {
        try {
          return visit();
        } finally {
          this.update(state);
        }
      }
      const position = sceneRoot.position.clone(),
        q = sceneRoot.quaternion.clone();
      const anchor = alignment.position.clone(),
        sword = outgoingSword;
      try {
        return player.visit(base.clip, (evaluate) => {
          historyPose = evaluate;
          return visit();
        });
      } finally {
        historyPose = null;
        current = base;
        outgoingSword = sword;
        sceneRoot.position.copy(position);
        sceneRoot.quaternion.copy(q);
        alignment.position.copy(anchor);
        sceneRoot.updateMatrixWorld(true);
      }
    },
    prepareContact(state, frameAt) {
      planted = null;
      if (
        state.meleeTake ||
        !traitsOf(state.p.actionId).cutsThrice ||
        state.cycleFrame == null ||
        state.f <= 51 ||
        !frameAt
      )
        return;
      // Resolve the plant from the attack frame, even on a backward seek.
      // This actor can still yaw while the planted tip stays on the floor.
      const strike = frameAt(state.cycleFrame - state.f + 51);
      if (!traitsOf(strike?.p?.actionId).cutsThrice || strike.f !== 51 || !this.update(strike)) return;
      const start = this.sword(strike);
      if (start?.visible)
        planted = swordTip
          .clone()
          .multiplyScalar(start.scale)
          .applyQuaternion(start.quaternion)
          .add(start.position);
    },
    update(state) {
      current = null;
      outgoingSword = null;
      const body = bodyFrameFor(state);
      if (!body) {
        player.stop();
        return null;
      }
      // Use a rigid stage transform. All root, foot, grip and angular keys
      // remain in the original clip, including the exact entry and exit poses.
      const key = positionKey(body);
      if (key) {
        current = sample(state, body);
        const a = state.actor,
          theta = headingOf(a);
        const anchor =
          state.live && state.practiceClip?.label === 'idle'
            ? positionKey({ ...body, seconds: 0 })
            : key;
        const d = shift(anchor, theta);
        sceneRoot.position.set(a.x - d.x, a.groundOffset ?? 0, a.z - d.z);
        sceneRoot.quaternion.setFromAxisAngle(up, theta);
        alignment.position.copy(bindOffset);
        sceneRoot.updateMatrixWorld(true);
        return current;
      }
      // Legacy poses and release-only tails use the existing stationary anchor.
      // The dossier clock controls the transitions and hit frames. Blend poses only
      // over the existing transition window, using the preceding authored clip.
      let outgoing;
      let previous = state.motionFrom;
      let blendWeight = state.poseBlend;
      const branches = state.counter?.part;
      if (traitsOf(state.p.actionId).answersBlow && (branches === 'melee' || branches === 'ranged')) {
        const cancel = state.p.attacks[0].cancel;
        if (state.f < cancel + 6) {
          previous = { ...state, f: cancel, counter: null };
          blendWeight = ease((state.f - cancel) / 6);
        }
      }
      if (previous && blendWeight < 1) {
        current = sample(previous);
        if (current) {
          outgoing = sourceBones.map((bone) => [bone.position.clone(), bone.quaternion.clone()]);
          if (traitsOf(previous.p.actionId).spins && traitsOf(state.p.actionId).lifts) {
            place(previous);
            outgoingSword = this.sword(previous);
          }
        }
      }
      // Hand off only the outgoing first take over the existing six-frame blend.
      // Re-sample from the boundary so scrolling or seeking doesn't retain a previous world pose.
      const firstExit = traitsOf(state.p.actionId).spins && traitsOf(state.motionFrom?.p.actionId).slams && blendWeight < 1;
      if (firstExit) {
        const exit = { ...state.motionFrom, motionCycle: state.motionCycle };
        current = sample(exit);
        place(exit);
        outgoingSword = this.sword(exit);
        if (state.motionCycle)
          outgoing = sourceBones.map((bone) => [bone.position.clone(), bone.quaternion.clone()]);
      }
      // Full rotation already contains the blended body. Sample the outgoing
      // blade alone, on the same cycle clock, during the existing 6f handoff.
      // This also works when seeking directly to a frame within the handoff.
      if (
        state.motionCycle &&
        traitsOf(state.p.actionId).lifts &&
        traitsOf(state.motionFrom?.p.actionId).spins &&
        blendWeight < 1
      ) {
        const previousSword = { ...state.motionFrom, motionCycle: state.motionCycle };
        current = sample(previousSword);
        place(previousSword);
        outgoingSword = this.sword(previousSword);
      }
      current = sample(state, body);
      if (outgoing)
        sourceBones.forEach((bone, index) => {
          if (firstExit && state.motionCycle && !/RightArm|RightForeArm/.test(bone.name)) return;
          bone.position.lerp(outgoing[index][0], 1 - blendWeight);
          bone.quaternion.slerp(outgoing[index][1], 1 - blendWeight);
        });
      place(state);
      return current;
    },
    hand(index, grip = false, palmOffset = 0.011) {
      const hand = hands[index];
      const wrist = hand.wrist.getWorldPosition(vec());
      if (!grip) return wrist;
      const heading = hand.middle.getWorldPosition(vec()).sub(wrist);
      const normal = hand.pinky
        .getWorldPosition(vec())
        .sub(hand.index.getWorldPosition(vec()))
        .cross(heading)
        .normalize()
        .multiplyScalar(index ? -1 : 1);
      return wrist.addScaledVector(heading, 0.68).addScaledVector(normal, palmOffset);
    },
    sword(state) {
      const reply = traitsOf(state.p.actionId).answersBlow && state.counter?.part === 'melee';
      if (state.meleeTake || reply) {
        const { frame, blade } = reply
          ? {
            frame: state.f - state.p.attacks[0].cancel,
            blade: state.f - state.p.attacks[0].cancel < 42,
          }
          : state.meleeTake;
        if (!blade) return { visible: false };
        prop21.updateWorldMatrix(true, false);
        const position = prop21.getWorldPosition(vec()),
          quaternion = prop21.getWorldQuaternion(new THREE.Quaternion());
        const scale =
          (prop21.getWorldScale(vec()).x * swordSize) / Math.max(0.00001, prop21.scale.x);
        return { visible: true, position, quaternion, scale, bodyClock: frame };
      }
      if (traitsOf(state.p.actionId).slams) {
        const key = bodyFrameFor(state);
        const f = key.frame;
        if (f < 9 - 1e-5 || f > 76 + 1e-5) return { visible: false };
        prop21.updateWorldMatrix(true, false);
        // Sparse authored samples are linear while the hand hierarchy interpolates rotations.
        // Remove subframe translation error without overwriting authored orientation.
        const position =
          Math.abs(f - Math.round(f)) > 1e-5 ? this.hand(1, true) : prop21.getWorldPosition(vec());
        // Source clip 9/10 also animates visibility in the scale channel.
        // Divide out that channel only; preserve rig and parent dimensions.
        const worldScale = prop21.getWorldScale(vec()).x;
        const scale =
          legacyFormation || Math.abs(prop21.scale.x - swordSize) < 1e-6
            ? worldScale
            : (worldScale * swordSize) / Math.max(0.00001, prop21.scale.x);
        const quaternion = prop21.getWorldQuaternion(new THREE.Quaternion());
        return {
          visible: true,
          scale,
          position,
          quaternion,
          bodyClock: f,
          pinned: f >= 20 && f <= 49 ? 1 : 0,
        };
      }
      const { actionId } = state.p;
      const lift = traitsOf(actionId).lifts;
      const { swordHeldUntil } = definitionOf(actionId);
      if (swordHeldUntil) {
        const { f } = state;
        if (f < 0 || f >= swordHeldUntil)
          return { visible: false };
        const support = lift ? ease((f - 4) / 8) * (1 - ease((f - 28) / 7)) : 0;
        const size = swordSize * scale;
        const right = this.hand(1, true);
        const quaternion = controller.getWorldQuaternion(new THREE.Quaternion());
        if (outgoingSword?.visible && state.poseBlend < 1 && (traitsOf(actionId).takesSwordOver)) {
          quaternion.slerp(outgoingSword.quaternion, 1 - state.poseBlend);
        }
        // Translation in the take follows the authored hand. On fractional
        // times and blends transfer its residual to the current finger socket.
        const offset = lowerGrip.clone().multiplyScalar(size * support);
        const shaft = swordTip.clone().multiplyScalar(size).sub(offset);
        const dir = shaft.clone().normalize().applyQuaternion(quaternion);
        const low = clamp((0.024 - right.y) / shaft.length(), -1, 1);
        if (dir.y < low) {
          const corrected = dir
            .clone()
            .setY(0)
            .normalize()
            .multiplyScalar(Math.sqrt(1 - low * low))
            .setY(low);
          quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(dir, corrected));
        }
        if (traitsOf(actionId).cutsThrice && f > 51 && f < 60 && planted && state.cycleFrame != null) {
          const aim = planted.clone().sub(right).normalize();
          if (aim.y < low)
            aim
              .setY(0)
              .normalize()
              .multiplyScalar(Math.sqrt(1 - low * low))
              .setY(low);
          const correction = new THREE.Quaternion().setFromUnitVectors(
            shaft.normalize().applyQuaternion(quaternion),
            aim
          );
          quaternion.premultiply(new THREE.Quaternion().slerp(correction, 1 - ease((f - 56) / 4)));
        }
        const position = controller.getWorldPosition(vec());
        const exact = right.sub(offset.applyQuaternion(quaternion));
        if (position.distanceToSquared(exact) > 1e-10) position.copy(exact);
        const lost = lift ? ease((f - 36) / 6) : 0;
        if (lost > 0) {
          const side = vec().set(Math.cos(state.actor.yaw), 0, -Math.sin(state.actor.yaw));
          position.addScaledVector(side, 0.18 * lost);
          position.y -= 0.26 * lost * lost;
        }
        return {
          visible: true,
          position,
          quaternion,
          scale: size,
          support,
          space: lost ? 'free' : support === 1 ? 'grip.LR' : 'grip.R',
        };
      }
      return null;
    },
  };
}
