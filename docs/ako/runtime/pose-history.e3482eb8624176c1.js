import { PropertyBinding } from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';

// The visible player and history use the same decoded tracks. Only the current
// clip's bindings are retained. Neither previous blends nor historic requests
// are allowed to change the mixer's internal time, action or property cache.
// Track timestamps are Float32, including the authored half frames.
// Snap only exact authored keys, leaving arbitrary sub-frame seeks untouched.
export function sampleTime(t, clip) {
  const tick = t * 120;
  return Math.min(Math.abs(tick - Math.round(tick)) < 1e-8 ? Math.fround(t) : t, clip.duration);
}
export class PoseHistory {
  constructor(root) {
    this.root = root;
  }
  visit(slot, clip, read) {
    if (this.busy) throw Error('Nested pose read');
    if (this.clip !== clip) {
      this.close();
      this.channels = clip.tracks.map((t) => {
        const binding = PropertyBinding.create(this.root, t.name);
        const value = new Float64Array(t.getValueSize());
        const curve = t.createInterpolant(new Float64Array(t.getValueSize()));
        return { binding, value, curve };
      });
      this.clip = clip;
    }
    const channels = this.channels;
    for (const ch of channels) ch.binding.getValue(ch.value, 0);
    this.busy = true;
    try {
      return read((index, time) => {
        if (slot !== index) throw Error('Cross-clip history');
        const t = sampleTime(time, clip);
        for (const ch of channels) ch.binding.setValue(ch.curve.evaluate(t), 0);
      });
    } finally {
      for (const ch of channels) ch.binding.setValue(ch.value, 0);
      this.busy = false;
    }
  }
  close() {
    for (const ch of this.channels ?? []) ch.binding.unbind();
    this.clip = this.channels = null;
  }
}
