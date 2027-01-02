import { traitsOf } from '/docs/ako/actions.c9deae948f76b599.js';
import {
  Box3,
  Group,
  Quaternion,
  Vector3,
  NoBlending,
  NormalBlending,
} from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { installSourceSkin, makeAuthoredPlayback } from '/docs/ako/authored-motion.0beb56832e7f2528.js';
import { characters } from '/docs/ako/runtime/character.caeaca1947ca4764.js';
import { clamp, ease } from '/docs/ako/geometry.63d07759aa15242c.js';
import { blinkStaging } from '/docs/ako/blink-staging.e7fe7fcf71d2f922.js';

const up = new Vector3(0, 1, 0);
const xAxis = new Vector3(1, 0, 0);
function segmentEnd(segment) {
  return up
    .clone()
    .applyQuaternion(segment.quaternion)
    .multiplyScalar(segment.scale.y / 2)
    .add(segment.position);
}

function aimBone(bone, child, end, blend = 1) {
  const start = bone.getWorldPosition(new Vector3());
  const from = child.getWorldPosition(new Vector3()).sub(start);
  const to = end.clone().sub(start);
  if (from.lengthSq() < 1e-8 || to.lengthSq() < 1e-8) return;
  const correction = new Quaternion().setFromUnitVectors(from.normalize(), to.normalize());
  const world = bone.getWorldQuaternion(new Quaternion()).premultiply(correction);
  const parent = bone.parent.getWorldQuaternion(new Quaternion());
  bone.quaternion.slerp(parent.invert().multiply(world), blend);
  bone.updateWorldMatrix(false, true);
}

function solveLimb([upper, lower, tip], target, pole) {
  const start = upper.getWorldPosition(new Vector3());
  const middle = lower.getWorldPosition(new Vector3());
  const lengthA = start.distanceTo(middle);
  const lengthB = middle.distanceTo(tip.getWorldPosition(new Vector3()));
  const direction = target.clone().sub(start);
  const distance = Math.min(
    lengthA + lengthB - 0.001,
    Math.max(Math.abs(lengthA - lengthB) + 0.001, direction.length())
  );
  direction.normalize();

  const towardPole = pole.clone().sub(start);
  const normal = towardPole.addScaledVector(direction, -towardPole.dot(direction));
  if (normal.lengthSq() < 1e-8) return;
  normal.normalize();

  const along = (lengthA ** 2 - lengthB ** 2 + distance ** 2) / (2 * distance);
  const across = Math.sqrt(Math.max(0, lengthA ** 2 - along ** 2));
  const elbow = start.clone().addScaledVector(direction, along).addScaledVector(normal, across);
  aimBone(upper, lower, elbow);
  aimBone(lower, tip, start.addScaledVector(direction, distance));
}

function posePracticeCounter(root, [upper, elbow, wrist, middle], fingers, frame, hit) {
  const raise = ease((frame - 2) / 8);
  const clench = ease((frame - hit + 5) / 5);
  const release = 1 - ease((frame - hit - 5) / 13);
  const influence = raise * release;
  if (influence === 0) return;
  const shoulder = root.worldToLocal(upper.getWorldPosition(new Vector3()));
  const outward = Math.sign(shoulder.x) || 1;
  const open = shoulder.clone().add(new Vector3(outward * 0.08, 0.09, 0.55));
  const closed = shoulder.clone().add(new Vector3(-outward * 0.11, 0.06, 0.17));
  const pose = root
    .worldToLocal(wrist.getWorldPosition(new Vector3()))
    .lerp(open.lerp(closed, clench), influence);
  const pole = shoulder.clone().add(new Vector3(outward * 0.34, -0.31, 0.04));
  solveLimb([upper, elbow, wrist], root.localToWorld(pose), root.localToWorld(pole));
  const grip = pose
    .clone()
    .add(new Vector3(-outward * 0.13 * clench, 0.11 * clench, 0.2 - 0.14 * clench));
  aimBone(wrist, middle, root.localToWorld(grip), influence);
  const palm = wrist
    .getWorldPosition(new Vector3())
    .lerp(middle.getWorldPosition(new Vector3()), 0.6);
  for (const [joint, tip] of fingers) aimBone(joint, tip, palm, 0.84 * clench * influence);
}

// Only the immutable template rest pose is shared. Never cache an animated pose.
const restBounds = new WeakMap();
function setupRig(asset, proxy, canvas) {
  const model = asset.root;
  const removeSourceSkin = installSourceSkin(model);
  const bones = new Map();
  model.traverse((node) => {
    if (node.isBone) bones.set(node.name.toLowerCase().replace(/[^a-z0-9]/g, ''), node);
    if (node.isSkinnedMesh) {
      node.frustumCulled = false;
      node.castShadow = true;
    }
  });
  const bone = (name) => {
    const joint = bones.get('mixamorig' + name.toLowerCase());
    if (!joint) throw new Error('Ako rig is missing ' + name);
    return joint;
  };
  const root = new Group();
  const alignment = new Group();
  root.add(alignment);
  alignment.add(model);
  model.updateWorldMatrix(true, true);
  const point = (joint) => joint.getWorldPosition(new Vector3());
  const legs = ['Left', 'Right'].map((side) =>
    ['UpLeg', 'Leg', 'Foot', 'ToeBase'].map((name) => bone(side + name))
  );
  const arms = ['Left', 'Right'].map((side) =>
    ['Arm', 'ForeArm', 'Hand', 'HandMiddle1'].map((name) => bone(side + name))
  );
  const counterArm = arms[0];
  const counterFingers = ['Index', 'Middle', 'Ring', 'Pinky'].map((digit) =>
    [2, 3].map((segment) => bone('LeftHand' + digit + segment))
  );
  const front = legs.reduce(
    (sum, [, , foot, toe]) => sum.add(point(toe).sub(point(foot))),
    new Vector3()
  );
  if (Math.hypot(front.x, front.z) < 0.001) throw new Error('Ako rig has no forward direction');
  alignment.rotation.y = -Math.atan2(front.x, front.z);
  alignment.updateWorldMatrix(true, true);
  let bounds = asset.template && restBounds.get(asset.template);
  if (!bounds) {
    bounds = new Box3().setFromObject(model);
    if (asset.template) restBounds.set(asset.template, bounds);
  }
  const pelvis = point(bone('Hips'));
  const height = bounds.max.y - bounds.min.y;
  if (!Number.isFinite(height) || height < 0.05) throw new Error('Ako rig has invalid bounds');
  const soles = legs.map(([, , , toe]) => ({
    toe,
    point: toe.worldToLocal(point(toe).setY(bounds.min.y)),
  }));
  const scale = 1.86 / height;
  alignment.scale.setScalar(scale);
  alignment.position.set(-pelvis.x * scale, -bounds.min.y * scale + 0.008, -pelvis.z * scale);
  alignment.updateWorldMatrix(true, true);
  const ground = alignment.position.y;
  const offset = alignment.position.clone();
  const playback = makeAuthoredPlayback(
    model,
    alignment,
    root,
    bones,
    asset.player,
    scale,
    ground,
    soles
  );
  let current;
  const spine = bone('Spine');
  const torso = bone('Spine1');
  const head = bone('Head');
  const rest = new Map(
    [spine, torso, head, ...arms.flat(), ...legs.flat()].map((joint) => [
      joint,
      joint.quaternion.clone(),
    ])
  );
  const footRotations = new Map(
    legs.map(([, , foot]) => [foot, foot.getWorldQuaternion(new Quaternion())])
  );
  const stance = legs.map(([, , foot]) => point(foot));
  arms.sort((a, b) => point(a[0]).x - point(b[0]).x);
  const orderedLegs = legs
    .map((leg, index) => ({ leg, stance: stance[index] }))
    .sort((a, b) => a.stance.x - b.stance.x);
  const originalMaterials = asset.materials.map((mat) => {
    // Opaque NormalBlending already disables blending in WebGL. Specify
    // that state explicitly so the same fragment program handles fading.
    const shareFade =
      mat.isMeshStandardMaterial &&
      !mat.transparent &&
      mat.opacity === 1 &&
      mat.blending === NormalBlending &&
      !mat.alphaToCoverage;
    if (shareFade) {
      const before = mat.onBeforeCompile,
        key = mat.customProgramCacheKey();
      mat.onBeforeCompile = function(shader, renderer) {
        before.call(this, shader, renderer);
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          '#include <opaque_fragment>\nif(opacity==1.0)gl_FragColor.a=1.0;'
        );
      };
      mat.customProgramCacheKey = () => key + '|shared-fade-v1';
      mat.blending = NoBlending;
    }
    return { mat, opacity: mat.opacity, transparent: mat.transparent, shareFade };
  });
  const topBones = ['Left', 'Right'].map((side) =>
    ['Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot'].map((n) => bone(side + n))
  );
  const topMeshes = [];
  model.traverse((o) => {
    if (o.isSkinnedMesh) topMeshes.push(o);
  });
  const hands = [new Vector3(), new Vector3()];
  const feet = [new Vector3(), new Vector3()];
  return {
    root,
    hands,
    feet,
    model,
    mapPose() {
      const coords = topBones.map((side) => side.map(point));
      return {
        source: 'rig',
        visible: root.visible && model.visible && topMeshes.some((o) => o.visible),
        head: point(head),
        hips: point(bone('Hips')),
        arms: coords.map((a) => a.slice(0, 3)),
        legs: coords.map((a) => a.slice(3)),
        feet: coords.map((a) => a[5]),
      };
    },
    sampleAuthored(state, samples, read) {
      if (!current) return [];
      return playback.history(state, samples, read);
    },
    swordPose(state) {
      return current ? playback.sword(state) : null;
    },
    grip(index) {
      return current ? playback.hand(index, true) : hands[index].clone();
    },
    fingertip(index) {
      if (!current) return hands[index].clone();
      const side = index ? 'Right' : 'Left';
      return point(bone(side + 'HandIndex3')).lerp(point(bone(side + 'HandIndex2')), -0.66);
    },
    update(state, frameAt) {
      playback.prepareContact(state, frameAt);
      const lean = proxy.torso.rotation.x;
      const invertedOrder = !traitsOf(state.p.actionId).firesBeam;
      const proxyIndex = (index) => (invertedOrder ? 1 - index : index);
      const silhouette = blinkStaging(state)?.bodyOpacity ?? 1;
      const alpha = (state.outroAlpha ?? 1) * silhouette;
      root.visible = proxy.root.visible && alpha > 0;
      for (const { mat, opacity, transparent, shareFade } of originalMaterials) {
        const blend = transparent || alpha < 0.999;
        if (mat.transparent !== blend) {
          mat.transparent = blend;
          if (shareFade) mat.blending = blend ? NormalBlending : NoBlending;
          mat.needsUpdate = true;
        }
        mat.opacity = opacity * alpha;
      }
      alignment.position.copy(offset);
      current = playback.update(state);
      if (current) {
        if (state.practice?.action === 'success' && !state.practice.following) {
          posePracticeCounter(root, counterArm, counterFingers, state.f, state.p.attacks[0].frame);
        }
        for (const i of [0, 1]) {
          hands[i].copy(playback.hand(i));
          feet[i].copy(legs[i][2].getWorldPosition(new Vector3()));
        }
        canvas.dataset.sourceMotionClip = String(current.clip);
        canvas.dataset.sourceMotionFrame = String(current.frame);
        canvas.dataset.sourceMotionLabel = current.label;
        return;
      }
      // Unsupported action branches retain their original dossier pose behavior.
      canvas.dataset.sourceMotionClip = '';
      canvas.dataset.sourceMotionFrame = '';
      canvas.dataset.sourceMotionLabel = '';
      root.position.copy(proxy.root.position);
      root.quaternion.copy(proxy.root.quaternion);
      for (const [joint, rotation] of rest) joint.quaternion.copy(rotation);
      // Convert the recoil from actor space into each torso joint's space.
      root.updateMatrixWorld(true);
      for (const joint of [spine, torso]) {
        const axis = xAxis.clone().applyQuaternion(root.quaternion);
        axis.applyQuaternion(joint.parent.getWorldQuaternion(new Quaternion()).invert());
        joint.quaternion.premultiply(new Quaternion().setFromAxisAngle(axis, lean / 2));
        joint.updateWorldMatrix(false, true);
      }

      const reach = (local) => root.localToWorld(local.clone());
      const gripBlend =
        traitsOf(state.p.actionId).firesBeam
          ? Math.min(1, clamp(state.f / 11), clamp((48 - state.f) / 7)) * 0.62
          : 0;
      if (!traitsOf(state.p.actionId).firesBeam) {
        const axis = xAxis
          .clone()
          .applyQuaternion(root.quaternion)
          .applyQuaternion(head.parent.getWorldQuaternion(new Quaternion()).invert());
        head.quaternion.premultiply(
          new Quaternion().setFromAxisAngle(axis, proxy.head.rotation.x * 0.55)
        );
        head.updateWorldMatrix(false, true);
      }
      arms.forEach((arm, index) => {
        const source = proxy.arms[proxyIndex(index)];
        solveLimb(arm, reach(source.hand.position), reach(segmentEnd(source.upper)));
        const hand = arm[2].getWorldPosition(new Vector3());
        const center = reach(new Vector3(0, 1.52, 0.59));
        if (gripBlend > 0) aimBone(arm[2], arm[3], hand.clone().lerp(center, 0.66), gripBlend);
        else {
          const reachDirection = hand.clone().sub(arm[1].getWorldPosition(new Vector3()));
          aimBone(arm[2], arm[3], hand.clone().add(reachDirection), 0.7);
        }
        hands[proxyIndex(index)].copy(hand);
      });

      orderedLegs.forEach(({ leg, stance }, index) => {
        const source = proxy.legs[proxyIndex(index)];
        const sign = index === 0 ? -1 : 1;
        const reference =
          traitsOf(state.p.actionId).firesBeam
            ? new Vector3(sign * 0.13, 0.055, 0.075)
            : new Vector3(sign * 0.13, 0.08, sign * 0.07);
        const displacement = source.shoe.position.clone().sub(reference);
        displacement.y = Math.max(-0.034, displacement.y);
        const [, , foot] = leg;
        solveLimb(leg, reach(stance.clone().add(displacement)), reach(segmentEnd(source.upper)));
        const desired = root.quaternion.clone().multiply(footRotations.get(foot));
        if (displacement.y > 0) {
          const pitch = new Quaternion().setFromAxisAngle(
            xAxis,
            Math.min(0.58, displacement.y * 1.35)
          );
          desired.premultiply(
            root.quaternion.clone().multiply(pitch).multiply(root.quaternion.clone().invert())
          );
        }
        foot.quaternion.copy(
          foot.parent.getWorldQuaternion(new Quaternion()).invert().multiply(desired)
        );
        foot.updateWorldMatrix(false, true);
        feet[proxyIndex(index)].copy(foot.getWorldPosition(new Vector3()));
      });
    },
    dispose() {
      removeSourceSkin();
      root.removeFromParent();
      asset.dispose();
    },
  };
}

import { preparingRig } from '/docs/ako/runtime/rig-barrier.e6dfd1b820d750f1.js';
export function attachAkoRig(view, isCurrent, scope = 'all', source = characters) {
  return preparingRig(view, installRig(view, isCurrent, scope, source));
}
async function installRig(view, isCurrent, scope, source) {
  const prepared = await source.prepare(scope);
  if (!isCurrent()) return false;
  const asset = prepared.create();
  try {
    const rig = setupRig(asset, view.ako, view.canvas);
    view.scene.add(rig.root);
    for (const child of view.ako.root.children) {
      if (![view.heart, view.weapon, view.prop].includes(child)) child.visible = false;
    }
    view.akoRig = rig;
    return true;
  } catch (error) {
    asset.dispose();
    throw error;
  }
}
