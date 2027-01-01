// Rigid attachments use the same CTRL / DEF hierarchy as the other props.
// Everything below samples the local pose, never the previous rendered frame.
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { ease, clamp } from '/docs/ako/geometry.4f7b3270e328f928.js';

const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const X = vec(1),
  Y = vec(0, 1),
  Z = vec(0, 0, 1);
const turn = (axis, a) => new T.Quaternion().setFromAxisAngle(axis, a);
const aim = (a, b) => new T.Quaternion().setFromUnitVectors(Y, b.clone().sub(a).normalize());
const world = (node) => node.getWorldPosition(vec());

// Solve the shoulder/elbow from the body gesture, but the claws belong to
// the giant projection. During the cut the centre nail is the locked effector.
export function mistArm(caster, shoulder, target, hand, palm, index, size, f, hit) {
  const sign = index === 0 ? 1 : -1;
  const side = X.clone().applyAxisAngle(Y, caster.yaw).multiplyScalar(sign);
  const ahead = Z.clone().applyAxisAngle(Y, caster.yaw);
  const lift = ease((f - 5) / (hit - 12)),
    swing = ease((f - hit + 9) / 9);
  const recoil = ease((f - hit - 2) / 6);
  const sweep = Math.sin(swing * Math.PI);
  const reach = palm ? palm.clone().sub(shoulder).clampLength(0, 1.4) : vec();
  shoulder
    .addScaledVector(reach, 0.2 * (1 - swing))
    .addScaledVector(side, 0.14 * lift - 0.26 * swing + 0.07 * recoil)
    .addScaledVector(Y, 0.18 * lift - 0.45 * swing + 0.13 * recoil)
    .addScaledVector(ahead, 0.31 * swing - 0.07 * recoil);
  target
    .addScaledVector(reach, 0.32 * (1 - ease((f - 5) / (hit - 12))))
    .addScaledVector(Y, 0.28 * recoil)
    .addScaledVector(ahead, -0.41 * recoil);
  const wristRoll = sign * (0.31 - 0.57 * ease((f - hit + 5) / 7) + 0.16 * recoil);
  const rotation = aim(shoulder, target).multiply(turn(Y, wristRoll));
  const attach = target
    .clone()
    .sub(hand.tips[1].clone().multiplyScalar(size).applyQuaternion(rotation));
  const elbow = shoulder
    .clone()
    .lerp(attach, 0.53)
    .addScaledVector(side, 0.19 + 0.27 * lift + 0.18 * sweep - 0.21 * swing)
    .addScaledVector(Y, 0.26 * lift - 0.38 * swing + 0.12 * recoil)
    .addScaledVector(ahead, -0.26 * sweep);
  return { shoulder, elbow, attach, rotation, target };
}
export function bindPaw(instance, arm, name) {
  const { shoulder, elbow, attach, rotation } = arm;
  const {
    container,
    rig: { root, control, deform },
  } = instance;
  const a = aim(shoulder, elbow),
    b = aim(elbow, attach);
  container.position.copy(shoulder);
  container.quaternion.identity();
  root.quaternion.copy(a);
  control.position.subVectors(elbow, shoulder).applyQuaternion(a.invert()).divide(container.scale);
  control.quaternion.copy(a).multiply(b);
  deform.position.subVectors(attach, elbow).applyQuaternion(b.invert()).divide(container.scale);
  deform.quaternion.copy(b).multiply(rotation);
  // Each side in the paired GLB has its own offset from the common origin.
  const socket = instance.root.getObjectByName(name + '_ATTACH');
  const correction = deform.worldToLocal(world(socket)).applyQuaternion(deform.quaternion);
  deform.position.sub(correction);
  container.updateMatrixWorld(true);
  instance.mistArm = arm;
}

// Keep the GLB's anisotropic fit on the model side of the axle. A simple
// twist below a non-uniform scale would make the silhouette breathe.
export function rotor(instance, pivot, phase, axis = 'y') {
  const {
    container,
    rig: { root, control, deform },
  } = instance;
  root.position.copy(pivot);
  root.scale.set(1, 1, 1).divide(container.scale);
  control.quaternion.setFromAxisAngle(axis === 'x' ? X : Y, phase);
  deform.scale.copy(container.scale);
  deform.position.copy(pivot).multiply(container.scale).negate();
  container.updateMatrixWorld(true);
}
export function drillLift(wrist, actor, axis, charge, growth) {
  const tail = wrist.clone();
  const pull = Math.sin(Math.PI * charge);
  tail.y += (Math.max(actor.y + 2.42, wrist.y + 0.48) - wrist.y) * ease(growth / 0.6);
  return tail.addScaledVector(axis, -0.17 * pull).addScaledVector(Y, 0.07 * pull);
}

// In the 4th strike both cuts are generated from the same floor anchor.
// The source strip, rising edge, lead and retreating tail share local axes.
export class FloorStroke {
  constructor(sign) {
    this.base = new T.Bone();
    this.head = new T.Bone();
    this.tail = new T.Bone();
    this.base.name = 'CTRL.FloorCut.' + sign;
    this.head.name = 'DEF.LeadingEdge.' + sign;
    this.tail.name = 'DEF.RecedingEdge.' + sign;
    this.base.add(this.head, this.tail);
    this.sign = sign;
  }
  sample(actor, second, amount, trail) {
    const x = this.sign * (second ? 1.62 : 1.44);
    this.base.position.set(actor.x, actor.y, actor.z);
    this.base.quaternion.setFromAxisAngle(Y, actor.yaw);
    const local = (t) =>
      vec(
        x * (1 - 2 * t),
        0.05 + (second ? 3.17 : 2.72) * t,
        4.52 + (second ? 1 : -1) * this.sign * 0.23 + Math.sin(t * Math.PI) * 0.84
      );
    this.head.position.copy(local(amount));
    this.tail.position.copy(local(trail));
    this.base.updateMatrixWorld(true);
    return (t) =>
      t === amount
        ? world(this.head)
        : t === trail
          ? world(this.tail)
          : local(t).applyMatrix4(this.base.matrixWorld);
  }
}
export function twistVines(instance, f, beats, outro) {
  // The neck follows the shoulder turn, overshoots between beats and
  // returns to the authored heading at each contact.
  const { control, deform } = instance.rig;
  const hit = beats[0],
    interval = beats[1] - hit || 6;
  const u = (f - hit) / interval;
  const twist = outro
    ? -0.14 * Math.sin(u * Math.PI) * ease((f - hit + 10) / 10)
    : -0.09 * Math.sin(Math.PI * clamp(f / hit));
  control.quaternion.setFromAxisAngle(Y, twist);
  deform.quaternion.setFromAxisAngle(X, 0.32 * twist);
  instance.container.updateMatrixWorld(true);
}

// Bend around the stem, then restore the socket exactly to the animated
// guide, shrub tip or left hand. Shared instances can switch roles on a seek.
export function blossom(instance, pin, open, lean = 0, roll = 0) {
  const stem = instance?.sockets.get('socketstem');
  if (!stem) return;
  const {
    container,
    rig: { control, deform },
  } = instance;
  const spring = Math.sin(Math.PI * open) * (0.26 - 0.14 * open);
  control.quaternion.setFromAxisAngle(X, lean + spring);
  deform.quaternion.setFromAxisAngle(Z, roll - 0.11 * Math.sin(2 * Math.PI * open));
  container.position.add(pin.clone().sub(world(stem)));
  container.updateMatrixWorld(true);
}
export function handRose(instance, hand, rig, f) {
  const elbow =
    rig?.root.getObjectByName('mixamorigLeftForeArm') ??
    rig?.root.getObjectByName('mixamorig:LeftForeArm');
  const arm = elbow ? hand.clone().sub(world(elbow)).normalize() : Y;
  const u = clamp((f - 56) / 10);
  blossom(
    instance,
    hand,
    u,
    0.28 * arm.y - 0.18 * ease(u),
    0.32 * arm.x + 0.14 * Math.sin(u * Math.PI)
  );
}
