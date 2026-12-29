import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { GLTFLoader } from '/docs/ako/assets/vendor/GLTFLoader.0d8fe9a5577a013d.js';
import { sources } from '/docs/ako/runtime/asset-store.ac747bd79abd8ebf.js';
import { assetResponse, checkedResponse, hasAsset } from '/docs/ako/runtime/reader-bytes.1e2cf2a19a8afff5.js';
import { floatAttributes } from '/docs/ako/runtime/float-attributes.a523532b9f09a0e7.js';
import { resources } from '/docs/ako/resource-catalog.9989162a0cf1ee92.js';
const urls = (kind) =>
  Object.fromEntries(resources.entries(kind).map(({ id, href }) => [id, new URL(href)]));
const modelURLs = urls('model');
const textureURLs = {
  ...urls('texture'),
  jet: new URL(
    '/docs/ako/conti/page-26/page-26-cut-01.view.9d6cea4dea0fd358.webp',
    import.meta.url
  ),
  charge: new URL(
    '/docs/ako/conti/page-28/page-28-cut-01.view.b2e348c0cd30f285.webp',
    import.meta.url
  ),
  cast: new URL(
    '/docs/ako/conti/page-28/page-28-cut-02.view.e8835eb0db94216c.webp',
    import.meta.url
  ),
};
const unpackedSize = new Map(
  resources
    .entries('model')
    .filter((a) => a.decodedBytes !== undefined)
    .map((a) => [a.href, a.decodedBytes])
);

// Accept either raw gzip bytes or a response already decoded by the host.
// A short first chunk never counts as a corrupt header on its own.
async function decodedStream(body) {
  if (!body) throw new Error('Missing model stream');
  const input = body.getReader();
  const start = [];
  let n = 0;
  try {
    while (n < 2) {
      const { done, value } = await input.read();
      if (done) throw new Error('Truncated model header');
      if (value.byteLength) {
        start.push(value);
        n += value.byteLength;
      }
    }
    const gzip = start[0][0] === 31 && (start[0][1] ?? start[1]?.[0]) === 139;
    const pending = new ReadableStream({
      start(c) {
        for (const v of start) c.enqueue(v);
      },
      async pull(c) {
        try {
          const { value, done } = await input.read();
          if (done) {
            input.releaseLock();
            c.close();
          } else c.enqueue(value);
        } catch (e) {
          input.releaseLock();
          throw e;
        }
      },
      async cancel(reason) {
        try {
          await input.cancel(reason);
        } finally {
          input.releaseLock();
        }
      },
    });
    return gzip ? pending.pipeThrough(new DecompressionStream('gzip')) : pending;
  } catch (e) {
    await input.cancel(e).catch(() => {});
    input.releaseLock();
    throw e;
  }
}

export class PackedModelReader {
  constructor(reader = new GLTFLoader(), sizes = unpackedSize, get = assetResponse) {
    this.reader = reader;
    this.sizes = sizes;
    this.get = get;
  }
  async loadAsync(url) {
    const size = this.sizes.get(url);
    if (size === undefined && !hasAsset(url)) return this.reader.loadAsync(url);
    const response = await checkedResponse(await this.get(url), url);
    if (size === undefined) {
      return this.reader.parseAsync(
        await response.arrayBuffer(),
        T.LoaderUtils.extractUrlBase(url)
      );
    }
    const stream = await decodedStream(response.body);
    const input = stream.getReader();
    let offset = 0;
    try {
      const data = new Uint8Array(size);
      while (true) {
        const { value, done } = await input.read();
        if (done) break;
        if (offset + value.byteLength > size) throw new Error('Oversized GLB');
        data.set(value, offset);
        offset += value.byteLength;
      }
      const h = new DataView(data.buffer);
      if (
        offset !== size ||
        size < 12 ||
        h.getUint32(0, true) !== 0x46546c67 ||
        h.getUint32(4, true) !== 2 ||
        h.getUint32(8, true) !== size
      ) {
        throw new Error('Invalid GLB ' + url);
      }
      return this.reader.parseAsync(data.buffer, T.LoaderUtils.extractUrlBase(url));
    } catch (e) {
      await input.cancel(e).catch(() => {});
      throw e;
    } finally {
      input.releaseLock();
    }
  }
}

export function assetKind(name) {
  if (Object.hasOwn(modelURLs, name)) return 'model';
  if (Object.hasOwn(textureURLs, name)) return 'texture';
}
// A worker keeps one renderer for the life of its models. After the upload the
// decoded picture is a second copy nobody reads, so only its size is kept.
const sampling = (t) =>
  [
    t.wrapS,
    t.wrapT,
    t.magFilter,
    t.minFilter,
    t.anisotropy,
    t.internalFormat,
    t.format,
    t.type,
    t.generateMipmaps,
    t.premultiplyAlpha,
    t.flipY,
    t.unpackAlignment,
    t.colorSpace,
  ].join();
function texturesOf(value) {
  const found = new Set(value?.isTexture ? [value] : []);
  value?.scene?.traverse((node) => {
    for (const mat of [].concat(node.material || []))
      for (const slot of Object.values(mat)) if (slot?.isTexture) found.add(slot);
  });
  return found;
}
function handOverPictures(value) {
  const sources = new Map();
  for (const texture of texturesOf(value)) {
    if (!sources.has(texture.source)) sources.set(texture.source, []);
    sources.get(texture.source).push(texture);
  }
  for (const users of sources.values()) {
    // The same picture sampled in two ways is uploaded twice.
    if (new Set(users.map(sampling)).size > 1) continue;
    for (const texture of users) {
      // One page closing must not take the upload from the others.
      texture.userData.free = texture.dispose;
      texture.dispose = () => {};
      texture.onUpdate = () => {
        const picture = texture.image;
        if (typeof ImageBitmap === 'undefined' || !(picture instanceof ImageBitmap)) return;
        texture.image = { width: picture.width, height: picture.height };
        picture.close();
      };
    }
  }
  return value;
}
const handOver = typeof document === 'undefined' ? handOverPictures : (value) => value;
function releaseSource(value) {
  const resources = new Set();
  if (value.isTexture) resources.add(value);
  value.scene?.traverse((node) => {
    if (node.geometry) resources.add(node.geometry);
    if (node.skeleton) resources.add(node.skeleton);
    for (const mat of [].concat(node.material || [])) {
      resources.add(mat);
      for (const slot of Object.values(mat)) if (slot?.isTexture) resources.add(slot);
    }
  });
  for (const asset of resources) {
    (asset.userData?.free ?? asset.dispose).call(asset);
    if (asset.isTexture) asset.image?.close?.();
  }
}
// The reader keeps the whole unpacked file for lookups that end with loading.
function withoutReader(model) {
  delete model.parser;
  return model;
}
// The parsed template belongs to the store. Instances borrow it and own their
// pose and material state. The path is the revision, including URL overrides.
class BitmapTextures {
  async loadAsync(url) {
    const image = await createImageBitmap(
      await (await checkedResponse(await fetch(url), url)).blob(),
      { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }
    );
    const texture = new T.Texture(image);
    texture.flipY = false;
    texture.needsUpdate = true;
    return texture;
  }
}
export class AssetLibrary {
  constructor({
    models = modelURLs,
    textures = textureURLs,
    store = sources,
    modelReader = new PackedModelReader(),
    textureReader = typeof document === 'undefined' ? new BitmapTextures() : new T.TextureLoader(),
    release = releaseSource,
  } = {}) {
    Object.assign(this, { models, textures, store, modelReader, textureReader, release });
  }
  model(id) {
    const url = this.models[id]?.href;
    if (!url) throw Error('Unknown model ' + id);
    return this.store.load(
      { id, revision: url, usage: 'model', options: 'gltf' },
      async () => handOver(floatAttributes(withoutReader(await this.modelReader.loadAsync(url)))),
      this.release
    );
  }
  texture(id, usage = 'sprite') {
    const url = this.textures[id]?.href;
    if (!url) throw Error('Unknown texture ' + id);
    return this.store.load(
      { id, revision: url, usage, options: 'srgb' },
      async () => {
        // Use the same verified bytes as the index. Keep the original Three
        // texture decoder and release the object URL even on decode failure.
        let source = url;
        if (hasAsset(url)) {
          const bytes = await (await assetResponse(url)).blob();
          source = URL.createObjectURL(bytes.slice(0, bytes.size, 'image/png'));
        }
        let map;
        try {
          map = await this.textureReader.loadAsync(source);
        } finally {
          if (source !== url) URL.revokeObjectURL(source);
        }
        map.colorSpace = T.SRGBColorSpace;
        if (usage === 'sprite') {
          map.minFilter = T.LinearFilter;
          map.generateMipmaps = false;
        }
        return handOver(map);
      },
      this.release
    );
  }
  collection(id, prepare) {
    return this.store.load(
      { id, revision: this.models[id].href, usage: 'forms', options: 'studio' },
      prepare
    );
  }
}
export const library = new AssetLibrary();
export const gltf = (id) => library.model(id);
export const texture = (id, usage) => library.texture(id, usage);
export const collection = (id, prepare) => library.collection(id, prepare);
