import { PoseHistory, sampleTime } from '/docs/ako/runtime/pose-history.e3482eb8624176c1.js';
import { AnimationMixer, LoopOnce } from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';

// One local action clock per body. The timeline owns time, including reverse seeks.
export class PosePlayer {
  constructor(root, clips, mixer = new AnimationMixer(root)) {
    Object.assign(this, { root, clips, mixer });
  }
  sample(slot, seconds) {
    const clip = this.clips.get(slot);
    if (!clip) throw Error('Motion not prepared for slot ' + slot);
    if (this.action?.getClip() !== clip) {
      this.stop();
      this.action = this.mixer.clipAction(clip).reset().setLoop(LoopOnce, 1).play();
      this.action.clampWhenFinished = true;
    }
    this.action.enabled = true;
    this.action.paused = false;
    this.action.time = sampleTime(seconds, clip);
    this.mixer.update(0);
  }
  visit(slot, read) {
    const clip = this.clips.get(slot);
    if (!clip) throw Error('Unknown trail clip ' + slot);
    return (this.history ??= new PoseHistory(this.root)).visit(slot, clip, read);
  }
  stop() {
    if (this.action) this.mixer.stopAllAction();
    this.action = null;
  }
  dispose() {
    this.stop();
    this.history?.close();
    this.mixer.uncacheRoot(this.root);
  }
}
