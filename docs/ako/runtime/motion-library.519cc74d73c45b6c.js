import {
  AnimationClip,
  MathUtils,
  PropertyBinding,
} from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { assetResponse } from '/docs/ako/runtime/reader-bytes.1e2cf2a19a8afff5.js';

import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { unpackMotion } from '/docs/ako/runtime/motion-codec.e40e178b6bd7f3ea.js';

// A worker can receive either a checked raw packet or the compressed response.
// Do not re-fetch or retry here. The document owns transfer integrity and retries.
export async function fetchClip(url) {
  const response = await assetResponse(url);
  if (!response.ok) throw Error('Motion transport failed: ' + response.status);
  const buffer = await response.arrayBuffer(),
    b = new Uint8Array(buffer);
  const raw =
    b[0] === 31 && b[1] === 139
      ? await new Response(
          new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))
        ).arrayBuffer()
      : buffer;
  if (/\.bin(?:\.gz)?(?:[?#]|$)/i.test(url)) return raw;
  return JSON.parse(new TextDecoder().decode(raw));
}
export function decodeMotion(data) {
  return data instanceof ArrayBuffer
    ? unpackMotion(data, T)
    : AnimationClip.parse({ ...data, uuid: MathUtils.generateUUID() });
}

export class MotionLibrary {
  constructor({ store, files, base, read = fetchClip, decode = decodeMotion }) {
    Object.assign(this, { store, files, base, read, decode });
  }
  load(id) {
    const meta = this.files[id];
    if (!meta?.file) throw Error('Missing motion file for ' + id);
    const url = new URL(meta.file, this.base).href;
    return this.store.load({ id, revision: url, usage: 'animation' }, async () => {
      // The mixer indexes actions by UUID. Exports omit volatile IDs, so allocate one per cached take.
      const clip = await this.decode(await this.read(url), id);
      if (
        clip.name !== (meta.clipName ?? id) ||
        !Number.isFinite(clip.duration) ||
        Math.abs(clip.duration - meta.duration) > 0.00001
      )
        throw Error('Motion identity or timing mismatch: ' + id);
      const tracks = new Set(clip.tracks.map((t) => t.name));
      if (!tracks.size || tracks.size !== clip.tracks.length || !clip.validate())
        throw Error('Invalid motion tracks: ' + id);
      // A missing body or facial channel otherwise silently leaves the rest pose.
      if (
        !clip.tracks.some((t) => t.name.toLowerCase().includes('hips.')) ||
        !clip.tracks.some((t) => t.name.endsWith('.morphTargetInfluences'))
      )
        throw Error('Incomplete body motion: ' + id);
      for (const name of meta.controls) {
        if (!tracks.has(name)) throw Error(id + ' missing control ' + name);
      }
      return clip;
    });
  }
}

// Validate once for each template/clip pair. Never mark a failed binding valid.
export class RigBindings {
  #checked = new WeakMap();
  check(root, clip) {
    let memo = this.#checked.get(root);
    if (!memo) {
      const nodes = new Map();
      root.traverse((node) => nodes.set(node.name, node));
      memo = { nodes, clips: new WeakSet() };
      this.#checked.set(root, memo);
    }
    if (memo.clips.has(clip)) return;
    for (const t of clip.tracks) {
      const { nodeName, propertyName } = PropertyBinding.parseTrackName(t.name);
      const target = memo.nodes.get(nodeName)?.[propertyName];
      const size = target?.isQuaternion ? 4 : target?.isVector3 ? 3 : target?.length;
      if (!target || (typeof size === 'number' && size !== t.getValueSize()))
        throw Error(clip.name + ' incompatible binding ' + t.name);
    }
    memo.clips.add(clip);
  }
}
