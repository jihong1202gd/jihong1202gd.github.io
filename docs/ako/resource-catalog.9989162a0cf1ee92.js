import { registration, workerURL, assetPath } from '/common/document-resources.2b33799fa6e1773d.js';
const { files, paths: portfolioIntegrated } = registration;
const stem = (path) =>
  path
    .split('/')
    .at(-1)
    .replace(/(?:-[a-f0-9]{16})?\.(?:glb|json|bin|png)(?:\.gz)?$/i, '');
const kindByFolder = Object.freeze({ Models: 'model', Motions: 'motion', Textures: 'texture' });
const idByStem = Object.freeze({
  'ako-body': 'AkoRig',
  'blood-gel': 'BloodGel',
  'blood-slash': 'BloodSlash',
  'blood-impact': 'BloodImpact',
  'blood-geyser': 'BloodGeyser',
});

export class ResourceCatalog {
  #maps = new Map();
  constructor(entries, base) {
    for (const [path, spec] of Object.entries(entries)) {
      const type = kindByFolder[path.split('/')[0]];
      if (!type) continue;
      const name = stem(path);
      const id = idByStem[name] ?? name;
      const [bytes, sha256, decodedBytes, decodedSha256] = spec;
      const assets = this.#maps.get(type) ?? new Map();
      if (assets.has(id) || !Number.isInteger(bytes) || !/^[a-f0-9]{64}$/.test(sha256)) {
        throw new TypeError('Invalid resource catalog entry ' + path);
      }
      const member = portfolioIntegrated[path];
      assets.set(
        id,
        Object.freeze({
          id,
          href: new URL(member, base).href,
          path,
          bytes,
          sha256,
          decodedBytes,
          decodedSha256,
        })
      );
      this.#maps.set(type, assets);
    }
  }
  get(type, id) {
    const entry = this.#maps.get(type)?.get(id);
    if (!entry) throw new RangeError('Unknown ' + type + ' ' + id);
    return entry;
  }
  entries(type) {
    return [...(this.#maps.get(type)?.values() ?? [])];
  }
}

export const resources = new ResourceCatalog(files, import.meta.url);
