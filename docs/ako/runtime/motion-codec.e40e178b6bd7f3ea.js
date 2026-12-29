// Read-only input. Each track owns its values and shares an immutable time table.
// AKM1 consists of magic, LE header length, JSON metadata, time tables and value planes.
const text = new TextDecoder('utf-8', { fatal: true });
const fail = (reason) => {
  throw new Error('AKM1: ' + reason);
};
const integer = (v, max) => Number.isSafeInteger(v) && v > 0 && v <= max;
export function unpackMotion(buffer, T) {
  const bytes = new Uint8Array(buffer);
  if (bytes.byteLength < 8 || new DataView(buffer).getUint32(0) !== 0x414b4d31) fail('bad version');
  const size = new DataView(buffer).getUint32(4, true);
  if (!integer(size, 1048576) || 8 + size > bytes.length) fail('bad header');
  const [method, name, duration, mode, userData, counts, desc] = JSON.parse(
    text.decode(bytes.subarray(8, 8 + size))
  );
  const types = new Map([
    ['number', T.NumberKeyframeTrack],
    ['vector', T.VectorKeyframeTrack],
    ['quaternion', T.QuaternionKeyframeTrack],
  ]);
  if (
    method !== 1 ||
    typeof name !== 'string' ||
    !name ||
    !Number.isFinite(duration) ||
    duration <= 0 ||
    !Array.isArray(counts) ||
    !integer(counts.length, 4096) ||
    !Array.isArray(desc) ||
    !integer(desc.length, 4096)
  )
    fail('bad metadata');
  let at = 8 + size;
  const v = new DataView(buffer);
  const times = counts.map((length) => {
    if (!integer(length, 1000000) || at + length * 4 > bytes.length) fail('bad timeline length');
    const table = new Float32Array(length);
    for (let i = 0; i < length; i++, at += 4) {
      const t = v.getFloat32(at, true);
      if (!Number.isFinite(t) || t < 0 || (i && t < table[i - 1])) fail('bad time');
      table[i] = t;
    }
    return table;
  });
  const tracks = desc.map(([key, type, idx, width, interpolation]) => {
    const Track = types.get(type);
    if (
      !Track ||
      typeof key !== 'string' ||
      !key ||
      !Number.isInteger(idx) ||
      !times[idx] ||
      !integer(width, 512) ||
      (type === 'vector' && width !== 3) ||
      (type === 'quaternion' && width !== 4) ||
      ![2300, 2301, 2302].includes(interpolation)
    )
      fail('bad track');
    const n = counts[idx],
      stride = n * width;
    if (at + stride * 4 > bytes.length) fail('short track');
    const bits = new Uint32Array(stride);
    for (let c = 0; c < width; c++) {
      let prior = 0;
      for (let i = 0; i < n; i++) {
        const a = at + c * n + i;
        prior ^=
          bytes[a] |
          (bytes[a + stride] << 8) |
          (bytes[a + 2 * stride] << 16) |
          (bytes[a + 3 * stride] << 24);
        bits[i * width + c] = prior;
      }
    }
    at += stride * 4;
    const values = new Float32Array(bits.buffer);
    for (let i = 0; i < stride; i++) if (!Number.isFinite(values[i])) fail('non-finite value');
    const track = new Track(key, times[idx], values, interpolation);
    if (track.getInterpolation() !== interpolation) fail('unsupported interpolation');
    return track;
  });
  if (at !== bytes.length) fail('unexpected trailing data');
  const clip = new T.AnimationClip(name, duration, tracks, mode);
  clip.userData = userData;
  return clip;
}
