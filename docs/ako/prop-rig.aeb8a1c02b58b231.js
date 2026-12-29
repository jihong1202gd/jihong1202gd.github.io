import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';

// Each pooled GLB owns its bones. A new seek must not inherit the previous
// controller pose, and a material instance must never touch the GLB template.
function bone(parent, name) {
  const joint = new T.Bone();
  joint.name = name;
  parent.add(joint);
  return joint;
}
export class PropRig {
  constructor(item, name) {
    this.root = bone(item.container, 'ROOT.' + name);
    this.control = bone(this.root, 'CTRL.' + name);
    this.deform = bone(this.control, 'DEF.' + name);
    this.deform.add(item.root);
    this.name = name;
    if (name === 'BloodSword') {
      for (const [id, source] of item.sockets)
        if (id.startsWith('bloodsword')) {
          item.sockets.set(id, bone(source, 'ATT.' + source.name));
        }
    }
  }
  static attach(item, name) {
    // Flexible surfaces supply their own weighted chain and control skeleton.
    if (name !== 'BloodWhip' && name !== 'ThornTether') item.rig = new PropRig(item, name);
  }
  reset() {
    for (const n of [this.root, this.control, this.deform]) {
      n.position.set(0, 0, 0);
      n.scale.setScalar(1);
      n.quaternion.identity();
    }
  }
  drive(container, angle, space) {
    this.control.userData.space = space;
    if (this.name === 'BloodSword' || this.name === 'Boulder' || this.name === 'BloodHeart') {
      this.control.quaternion.copy(angle);
      container.quaternion.identity();
    }
  }
}
