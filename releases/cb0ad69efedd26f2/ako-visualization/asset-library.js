
import * as T from './assets/vendor/three.module.min.js';
import { GLTFLoader } from './assets/vendor/GLTFLoader.js';
import {sources} from './runtime/asset-store.js';
import {assetResponse, checkedResponse, hasAsset} from '../assets/portfolio-index/byte-store.js';
const modelURLs = {
  "TripoFlux":new URL("./assets/integrated/Models/TripoFlux-b3c78d9eace32227.glb",import.meta.url),
  "TripoMelee":new URL("./assets/integrated/Models/TripoMelee-5a97ac4b5f86bcff.glb",import.meta.url),
  "TripoSuite":new URL("./assets/integrated/Models/TripoSuite-d996cd11cb7652e0.glb.gz",import.meta.url),
  "AkoRig":new URL("./assets/integrated/Models/ako-body-5f0cf49093c126b0.glb.gz",import.meta.url),
  "AkoParasol":new URL("./assets/integrated/Models/AkoParasol-d3e24cabe1b1204d.glb.gz",import.meta.url),
  "BloodSword":new URL("./assets/integrated/Models/BloodSword-4eb3a6ece7430313.glb",import.meta.url),
  "BloodClaws":new URL("./assets/integrated/Models/BloodClaws-4adbb665ca09094a.glb",import.meta.url),
  "Boulder":new URL("./assets/integrated/Models/Boulder-4dcac47bff9f8ffe.glb.gz",import.meta.url),
  "BloodDrill":new URL("./assets/integrated/Models/BloodDrill-b42147e2af327352.glb.gz",import.meta.url),
  "BloodOrb":new URL("./assets/integrated/Models/BloodOrb.glb",import.meta.url),
  "BloodOrbIdle":new URL("./assets/integrated/Models/BloodOrbIdle-ac84b779a93a2563.glb",import.meta.url),
  "BloodOrbPressure":new URL("./assets/integrated/Models/BloodOrbPressure-ae63a42036c3fa81.glb",import.meta.url),
  "BloodOrbThrown":new URL("./assets/integrated/Models/BloodOrbThrown-c65cb00f4a7b2e86.glb",import.meta.url),
  "BloodOrbBomb":new URL("./assets/integrated/Models/BloodOrbBomb-8a8585dbbc2cd102.glb.gz",import.meta.url),
  "BloodBeam":new URL("./assets/integrated/Models/BloodBeam-dcd737deac899831.glb",import.meta.url),
  "BloodWhip":new URL("./assets/integrated/Models/BloodWhip-2f7141edcb7ad7d6.glb",import.meta.url),
  "BloodHeart":new URL("./assets/integrated/Models/BloodHeart-fee02c53fe7a4010.glb",import.meta.url),
  "BlinkEnclosure":new URL("./assets/integrated/Models/BlinkEnclosure.glb",import.meta.url),
  "Candelabrum":new URL("./assets/integrated/Models/Candelabrum.glb",import.meta.url),
  "ClawTrails":new URL("./assets/integrated/Models/ClawTrails.glb",import.meta.url),
  "ThornTether":new URL("./assets/integrated/Models/ThornTether.glb",import.meta.url),
  "DrillSpiral":new URL("./assets/integrated/Models/DrillSpiral-4743b216e373cc5a.glb",import.meta.url),
  "BloodCrossCut":new URL("./assets/integrated/Models/BloodCrossCut.glb",import.meta.url),
  "RoseThornSpiral":new URL("./assets/integrated/Models/RoseThornSpiral.glb",import.meta.url),
  "BloodRose":new URL("./assets/integrated/Models/BloodRose.glb",import.meta.url)
};
const textureURLs = {
  "jet":new URL("../conti/page-26/page-26-cut-01.png",import.meta.url),
  "charge":new URL("../conti/page-28/page-28-cut-01.png",import.meta.url),
  "cast":new URL("../conti/page-28/page-28-cut-02.png",import.meta.url),
  "BloodDroplet":new URL("./assets/integrated/Textures/BloodDroplet.png",import.meta.url),
  "BloodLiquidTrail":new URL("./assets/integrated/Textures/BloodLiquidTrail.png",import.meta.url),
  "BloodMuzzleFlash":new URL("./assets/integrated/Textures/BloodMuzzleFlash.png",import.meta.url),
  "BloodFingerSmoke":new URL("./assets/integrated/Textures/BloodFingerSmoke.png",import.meta.url),
  "BloodGather":new URL("./assets/integrated/Textures/BloodGather.png",import.meta.url),
  "BloodRupture":new URL("./assets/integrated/Textures/BloodRupture.png",import.meta.url),
  "BloodBlinkVeil":new URL("./assets/integrated/Textures/BloodBlinkVeil.png",import.meta.url),
  "SwapEntry":new URL("./assets/integrated/Textures/SwapEntry.png",import.meta.url),
  "BloodStepImpact":new URL("./assets/integrated/Textures/BloodStepImpact.png",import.meta.url),
  "BloodCrystals":new URL("./assets/integrated/Textures/BloodCrystals.png",import.meta.url),
  "BloodSonicRing":new URL("./assets/integrated/Textures/BloodSonicRing.png",import.meta.url),
  "BloodAura":new URL("./assets/integrated/Textures/BloodAura.png",import.meta.url),
  "FelineAura":new URL("./assets/integrated/Textures/FelineAura.png",import.meta.url),
  "BloodBloom":new URL("./assets/integrated/Textures/BloodBloom.png",import.meta.url),
  "BloodPetalBurst":new URL("./assets/integrated/Textures/BloodPetalBurst.png",import.meta.url),
  "BloodPool":new URL("./assets/integrated/Textures/BloodPool.png",import.meta.url),
  "BloodFloorLink":new URL("./assets/integrated/Textures/BloodFloorLink.png",import.meta.url),
  "BloodFade":new URL("./assets/integrated/Textures/BloodFade.png",import.meta.url),
  "CandleFlame":new URL("./assets/integrated/Textures/CandleFlame.png",import.meta.url),
  "BloodSlash":new URL("./assets/integrated/Textures/blood-slash.png",import.meta.url),
  "BloodImpact":new URL("./assets/integrated/Textures/blood-impact.png",import.meta.url),
  "BloodGeyser":new URL("./assets/integrated/Textures/blood-geyser.png",import.meta.url)
};

// Size is the decoded GLB length. Only compressed resources need a streaming adapter.
const unpackedSize = new Map([[modelURLs["TripoSuite"].href,2954736],[modelURLs["AkoRig"].href,132019256],[modelURLs["AkoParasol"].href,4748096],[modelURLs["Boulder"].href,590884],[modelURLs["BloodDrill"].href,469588],[modelURLs["BloodOrbBomb"].href,1214648]]);

// Accept either raw gzip bytes or a response already decoded by the host.
// A short first chunk never counts as a corrupt header on its own.
async function decodedStream(body) {
  if (!body) throw new Error('Missing model stream');
  const input = body.getReader();
  const start = [];
  let n = 0;
  try {
    while (n < 2) {
      const {done, value} = await input.read();
      if (done) throw new Error('Truncated model header');
      if (value.byteLength) {start.push(value); n += value.byteLength;}
    }
    const gzip = start[0][0] === 31 && (start[0][1] ?? start[1]?.[0]) === 139;
    const pending = new ReadableStream({
      start(c) { for (const v of start) c.enqueue(v); },
      async pull(c) {
        try {
          const {value, done} = await input.read();
          if (done) { input.releaseLock(); c.close(); }
          else c.enqueue(value);
        } catch (e) {input.releaseLock(); throw e;}
      },
      async cancel(reason) {
        try {await input.cancel(reason);} finally {input.releaseLock();}
      }
    });
    return gzip ? pending.pipeThrough(new DecompressionStream('gzip')) : pending;
  } catch (e) { await input.cancel(e).catch(()=>{}); input.releaseLock(); throw e; }
}

export class PackedModelReader {
  constructor(reader = new GLTFLoader(), sizes = unpackedSize, get = assetResponse) {
    this.reader = reader; this.sizes = sizes; this.get = get;
  }
  async loadAsync(url) {
    const size = this.sizes.get(url);
    if (size === undefined && !hasAsset(url)) return this.reader.loadAsync(url);
    const response = await checkedResponse(await this.get(url), url);
    if (size === undefined) {
      return this.reader.parseAsync(await response.arrayBuffer(), T.LoaderUtils.extractUrlBase(url));
    }
    const stream = await decodedStream(response.body);
    const input = stream.getReader();
    let offset = 0;
    try {
      const data = new Uint8Array(size);
      while (true) {
        const {value, done} = await input.read();
        if (done) break;
        if (offset + value.byteLength > size) throw new Error('Oversized GLB');
        data.set(value, offset);
        offset += value.byteLength;
      }
      const h = new DataView(data.buffer);
      if (offset !== size || size < 12 || h.getUint32(0,true) !== 0x46546c67 ||
          h.getUint32(4,true) !== 2 || h.getUint32(8,true) !== size) {
        throw new Error('Invalid GLB ' + url);
      }
      return this.reader.parseAsync(data.buffer, T.LoaderUtils.extractUrlBase(url));
    } catch (e) { await input.cancel(e).catch(()=>{}); throw e; }
    finally { input.releaseLock(); }
  }
}


export function assetKind(name){
  if(Object.hasOwn(modelURLs,name))return 'model';
  if(Object.hasOwn(textureURLs,name))return 'texture';
}
function releaseSource(value){
  const resources=new Set();
  if(value.isTexture)resources.add(value);
  value.scene?.traverse(node=>{
    if(node.geometry)resources.add(node.geometry);
    if(node.skeleton)resources.add(node.skeleton);
    for(const mat of [].concat(node.material||[])){
      resources.add(mat);
      for(const slot of Object.values(mat))if(slot?.isTexture)resources.add(slot);
    }
  });
  for(const asset of resources){
    asset.dispose();
    if(asset.isTexture)asset.image?.close?.();
  }
}
// The parsed template belongs to the store. Instances borrow it and own their
// pose and material state. The path is the revision, including URL overrides.
export class AssetLibrary {
  constructor({models=modelURLs,textures=textureURLs,store=sources,
    modelReader=new PackedModelReader(),textureReader=new T.TextureLoader(),release=releaseSource}={}){
    Object.assign(this,{models,textures,store,modelReader,textureReader,release});
  }
  model(id){
    const url=this.models[id]?.href;
    if(!url)throw Error('Unknown model '+id);
    return this.store.load({id,revision:url,usage:'model',options:'gltf'},
      ()=>this.modelReader.loadAsync(url),this.release);
  }
  texture(id,usage='sprite'){
    const url=this.textures[id]?.href;
    if(!url)throw Error('Unknown texture '+id);
    return this.store.load({id,revision:url,usage,options:'srgb'},async()=>{
      const map=await this.textureReader.loadAsync(url);
      map.colorSpace=T.SRGBColorSpace;
      if(usage==='sprite'){map.minFilter=T.LinearFilter;map.generateMipmaps=false}
      return map;
    },this.release);
  }
  collection(id,prepare){
    return this.store.load({id,revision:this.models[id].href,usage:'forms',options:'studio'},prepare);
  }
}
export const library=new AssetLibrary();
export const gltf=id=>library.model(id);
export const texture=(id,usage)=>library.texture(id,usage);
export const collection=(id,prepare)=>library.collection(id,prepare);
