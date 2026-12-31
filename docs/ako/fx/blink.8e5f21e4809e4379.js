import { Matrix4, Vector3 } from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { blinkPose, isWaiting, since, part } from '/docs/ako/runtime/idle-clock.43381ba273d0f3f3.js';
import { LocalStage } from '/docs/ako/fx/local-stage.aa4c123457f07504.js';
import { makeFx } from '/docs/ako/fx/blink-art.a9fb9e55d7c8769b.js';
import { blinkWaitingPosition } from '/docs/ako/geometry.eb39cfdfd1283f05.js';

// Presentation follows the actual evasion. The demonstration's staged travel
// never feeds back into collision, facing or the first counter frame.
const end = blinkWaitingPosition(10).z;
const wait = (t, b) => {
  const a = blinkWaitingPosition(t, b);
  return new Vector3(a.x, 0, a.z);
};
const path = { at: (f) => wait(since(f), part(f)) };

export async function attachBlink(view, create = makeFx) {
  const { model } = view.akoRig;
  const layer = await new LocalStage('Blink/Waiting').mount(view.scene, (root) =>
    create(root, path, { destination: end }, { model })
  );
  const { fx, root } = layer;
  const prior = new Map();
  const inv = new Matrix4();
  const point = new Vector3();
  function leave(s, branch) {
    const store = fx.stash;
    const id = [
      s.live?.combat?.motion?.execution ?? s.practice?.startedAt,
      root.position.x.toFixed(3),
      root.position.z.toFixed(3),
      root.rotation.y.toFixed(3),
    ].join(':');
    if (prior.get(branch) === id && store.sets[branch]) return;
    if (store.sets[branch]) {
      for (const skeleton of store.sets[branch].skeletons) skeleton.dispose();
      delete store.sets[branch];
    }
    const p = point.copy(wait(7, branch)).applyMatrix4(root.matrixWorld);
    const body = {
      ...s,
      actor: { ...s.actor, x: p.x, z: p.z },
      f: 7,
      motionFrom: null,
      poseBlend: 1,
    };
    view.akoRig.sampleAuthored(s, [body], () => store.keep(branch));
    const set = store.sets[branch];
    if (!set) return;
    inv.copy(root.matrixWorld).invert();
    set.mid.applyMatrix4(inv);
    for (const dot of set.dots) dot.applyMatrix4(inv);
    prior.set(branch, id);
  }
  let isActive = false;
  return {
    before(s) {
      root.visible = false;
      isActive = isWaiting(s);
      view.canvas.dataset.blinkTake = '';
    },
    allows(name) {
      return !isActive || name !== 'BloodBlinkVeil';
    },
    draw(s) {
      if (!isWaiting(s) || s.akoHidden) return;
      const branch = s.mode?.branch === 1 ? 1 : 0,
        clock = blinkPose(s.f, branch);
      const a = s.actor;
      root.visible = true;
      root.rotation.set(0, a.stageYaw ?? a.yaw, 0);
      root.position.copy(wait(s.f, branch)).negate().applyQuaternion(root.quaternion);
      root.position.x += a.x;
      root.position.z += a.z;
      root.position.y = a.groundOffset ?? 0;
      root.updateMatrixWorld(true);
      if (s.f >= 7 && s.f < 31) leave(s, branch);
      fx.clear();
      fx.paint(clock.frame, view.camera, view.canvas.height || 380);
      view.canvas.dataset.blinkTake = (branch ? 'B' : 'A') + '@' + clock.frame;
    },
    dispose() {
      prior.clear();
      layer.dispose();
    },
  };
}
