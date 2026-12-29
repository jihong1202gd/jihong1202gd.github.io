import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';

const point = () => new T.Vector3();
const up = new T.Vector3(0, 1, 0),
  forward = new T.Vector3(1, 0, 0);
function joint(parent, name) {
  const bone = new T.Bone();
  bone.name = name;
  if (parent) parent.add(bone);
  return bone;
}

// The studio layer writes its roll to the two groups inside the liquid pass.
// Move it to two independent bones after phase sampling. Neither the rotating
// skin nor the counter-rotating highlights ever steer the projectile.
function rotationalDrive(node, name) {
  const bone = joint(node.parent, name);
  bone.add(node);
  return () => {
    bone.quaternion.copy(node.quaternion);
    node.quaternion.identity();
  };
}
const propSockets = {
  AkoParasol: ['socketparasolgrip', 'socketparasolaxis'],
  Candelabrum: [
    'socketleftgrip',
    'socketrightsupport',
    'socketwickl',
    'socketwickc',
    'socketwickr',
  ],
  BloodBeam: ['socketend'],
};
class LiquidAttachment {
  constructor(item, name) {
    this.item = item;
    this.drives = [];
    const { root, sockets } = item;
    if (root.name === 'LiquidPass_' + name) {
      const [surface, film] = root.children;
      this.drives.push(rotationalDrive(surface, 'DEF.' + name + '.Flow'));
      this.drives.push(rotationalDrive(film, 'DEF.' + name + '.Veil'));
    }
    // Follow the source sockets even when animated by the authored clip.
    for (const id of propSockets[name] ?? []) {
      const source = sockets.get(id);
      if (source) sockets.set(id, joint(source, 'ATT.' + source.name));
    }
    if (name === 'Candelabrum' || name === 'AkoParasol') {
      const grip = sockets.get(propSockets[name][0]);
      if (grip) this.pivot = root.worldToLocal(grip.getWorldPosition(point()));
    }
  }
  drive(owner, slot) {
    for (const apply of this.drives) apply();
    const { rig, container } = this.item;
    // A held prop pivots on its grip, not the arbitrary GLB origin.
    if (this.pivot) {
      rig.control.position.copy(this.pivot);
      rig.deform.position.copy(this.pivot).negate();
    }
    rig.control.userData.space = owner;
    rig.control.userData.slot = slot ?? null;
    container.updateMatrixWorld(true);
  }
}

// Frames are solved without a playback history. Standby sockets rotate with
// the character. A release samples a fresh vector, never a live hand reference.
export class OrbitRig {
  constructor(slots) {
    this.frames = new WeakMap();
    this.body = joint(null, 'CTRL.Orbit');
    this.satellites = slots.map((_, i) => joint(this.body, 'ATT.Orbit.' + i));
    this.palm = joint(null, 'CTRL.Cast');
    this.outlet = joint(this.palm, 'ATT.Cast');
  }
  standby(actor, slot, x, y, z) {
    this.body.position.set(actor.x, actor.y ?? 0, actor.z);
    this.body.quaternion.setFromAxisAngle(up, actor.yaw);
    const socket = this.satellites[slot];
    socket.position.set(x, y, z);
    return socket.getWorldPosition(point());
  }
  cast(palm, axis, distance) {
    this.palm.position.copy(palm);
    this.palm.quaternion.setFromUnitVectors(forward, axis);
    this.outlet.position.set(distance, 0, 0);
    return this.outlet.getWorldPosition(point());
  }
  bind(item, name, owner, slot) {
    if (!item) return;
    let frame = this.frames.get(item);
    if (!frame) {
      frame = new LiquidAttachment(item, name);
      this.frames.set(item, frame);
    }
    frame.drive(owner, slot);
    return item;
  }
}
