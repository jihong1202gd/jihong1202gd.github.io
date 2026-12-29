import { paintBlinkBreak } from '/docs/ako/fx/blink-impact.124b4132d2255447.js';
import { EffectGroup } from '/docs/ako/runtime/effect-group.1b9149d44190bfc8.js';
import { requireRig } from '/docs/ako/runtime/rig-barrier.e6dfd1b820d750f1.js';
import { prepareEffects } from '/docs/ako/runtime/effect-sources.4618819ec7d8a68f.js';
import { EffectLayers } from '/docs/ako/runtime/effect-layers.ae55f99a91291501.js';
import { effectLayers } from '/docs/ako/fx/registry.ed88a77e0e58fe1f.js';
import { updateGeometry } from '/docs/ako/runtime/geometry-stream.ed8b2117bf18b8a9.js';
import { PropRig } from '/docs/ako/prop-rig.aeb8a1c02b58b231.js';
import { OrbitRig } from '/docs/ako/orbit-rig.7922068e8f453367.js';
import { EffectCatalog } from '/docs/ako/effect-catalog.4f84b8a96d5c5e20.js';
import { assetKind } from '/docs/ako/asset-library.8d64c86a438119c8.js';
import { legacyFormation } from '/docs/ako/runtime/formation-options.46ce6e19c1281cbd.js';
import { sources } from '/docs/ako/runtime/asset-store.ac747bd79abd8ebf.js';
import { incomingRanged, bladeSize } from '/docs/ako/blood-action-catalog.1f4b79a05527e4a2.js';
import { BloodPresenter, ShapeProvider } from '/docs/ako/blood-formation.26fc7f01521e2b7d.js';

import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { blinkStaging } from '/docs/ako/blink-staging.108b560f7f2e805e.js';
import { whipReach, bombSpray, closingJets } from '/docs/ako/attack-effects.821d0d549d998d60.js';
import {
  clamp,
  ease,
  drillEnvelope,
  boulderFlightFrames,
  boulderLiftFrames,
  blinkShotFrame,
} from '/docs/ako/geometry.055ec6dfa0640f65.js';
import { instantiateModel, loadModel, loadTexture } from '/docs/ako/integrated-assets.00f5622950ae0f4f.js';
import { formGeometry, formMaterial, loadForms } from '/docs/ako/tripo-forms.9daf517588d5dcee.js';
import { BattleLight } from '/docs/ako/scene-light.beb3aeda024457f3.js';
import {
  mistArm,
  bindPaw,
  rotor,
  drillLift,
  FloorStroke,
  twistVines,
  blossom,
  handRose,
} from '/docs/ako/special-rig.64f3be3fa06cf129.js';
import { HitLight } from '/docs/ako/hit-light.0a34ec6cb152cbf5.js';
import { ParticleForms } from '/docs/ako/particle-forms.a3d2baa0c078a70f.js';
import { fitTendril, disposeTendril } from '/docs/ako/tendril-forms.0249b5ca83cc4327.js';
import { ShapeSweeps } from '/docs/ako/shape-sweeps.60b0cafaa33a7c03.js';
import { MeleeTrails } from '/docs/ako/melee-trails.4c865cea9ff6d588.js';
import { loadMeleeForms, StudioMelee } from '/docs/ako/tripo-melee.f4462d9c6ebb51be.js';
import { loadStudio, StudioFX } from '/docs/ako/studio-fx.fcb5291bf193afc7.js';

// Swap an individual model, a texture or a whole set of effect forms here.
// Page code only requests a set of resources, never a specific GLB or loader.
export const effectResources = {
  catalog: new EffectCatalog(assetKind, legacyFormation),
  forms: loadForms,
  melee: loadMeleeForms,
  studio: loadStudio,
  model: loadModel,
  texture: loadTexture,
  instantiate: instantiateModel,
  retain: (...objects) => sources.retain(...objects),
};
const pivots = {
  BloodDroplet: [0.5213, 0.5],
  BloodLiquidTrail: [0.7624, 0.5],
  BloodMuzzleFlash: [0.3, 0.5],
  BloodFingerSmoke: [0.48, 0.84],
  BloodFloorLink: [0.5, 0.89],
  SwapEntry: [0.5, 0.82],
  CandleFlame: [0.5, 0.84],
  FelineAura: [0.5, 0.89],
  BloodGeyser: [0.5, 0.926],
};
const up = new T.Vector3(0, 1, 0),
  xAxis = new T.Vector3(1, 0, 0),
  zAxis = new T.Vector3(0, 0, 1);
const v = (x, y, z) => new T.Vector3(x, y, z);
const world = (point, y = point.y ?? 0) => v(point.x, y, point.z);
const forward = (yaw) => v(Math.sin(yaw), 0, Math.cos(yaw));
const yawRotation = (yaw) => new T.Quaternion().setFromAxisAngle(up, yaw);
const sideways = (yaw) => v(Math.cos(yaw), 0, -Math.sin(yaw));
const at = (actor, x, y, z) =>
  world(actor)
    .addScaledVector(sideways(actor.yaw), x)
    .addScaledVector(up, y)
    .addScaledVector(forward(actor.yaw), z);
const normalizedRange = (f, a, b) => clamp((f - a) / Math.max(0.01, b - a));
const burstPhase = (peak, age) => peak + (1 - peak) * clamp(age);
const envelope = (t, inAt = 0.18, outAt = 0.68) =>
  ease(t / inAt) * (1 - ease((t - outAt) / (1 - outAt)));
const unitAxis = (from, to) => to.clone().sub(from).normalize();
const beamAxis = (heading) => new T.Quaternion().setFromUnitVectors(xAxis, heading);
const zero = v(0, 0, 0);

const clawFingerCount = 3;
const clawMistGap = 0.32;
const rangeOrbSlots = [
  [-0.77, 1.7, 0.35],
  [0.77, 1.7, 0.35],
  [-1.14, 1.18, 0.23],
  [1.14, 1.18, 0.23],
];

function mistScratch(actor, side, u, finger = 1) {
  const lateral = side * (1.66 - 2.24 * u + 0.075 * Math.sin(Math.PI * u)) + (finger - 1) * 0.15;
  const height = 3.1 - 2.74 * ease(u);
  return at(actor, lateral, height, 2 + 2.72 * u);
}

function felineMistMaterial(paw) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    toneMapped: false,
    uniforms: { strength: { value: 0 }, time: { value: 0 }, paw: { value: paw ? 1 : 0 } },
    vertexShader: `
      varying vec2 coord;
      void main(){
        coord=uv*2.0-1.0;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }`,
    fragmentShader: `
      varying vec2 coord;
      uniform float strength,time,paw;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float fog(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
          mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
      }
      float ellipse(vec2 p,vec2 c,vec2 r){return 1.0-length((p-c)/r);}
      float edge(vec2 p,vec2 a,vec2 b){
        vec2 d=b-a,v=p-a;
        return (d.x*v.y-d.y*v.x)/length(d);
      }
      void main(){
        float n=fog(coord*7.0+vec2(time*.12,-time*.45));
        float detail=fog(coord*19.0+vec2(-time*.16,time*.37));
        vec2 p=coord+vec2(n-.5,detail-.5)*.075;
        vec2 mirror=vec2(abs(p.x),p.y);
        vec2 a=vec2(.12,.39),b=vec2(.38,.33),c=vec2(.35,.86);
        float ears=min(edge(mirror,a,b),min(edge(mirror,b,c),edge(mirror,c,a)))*3.1;
        float head=ellipse(p,vec2(0,.28),vec2(.40,.30));
        float chest=ellipse(p,vec2(0,-.25),vec2(.59,.60));
        float arm=ellipse(p,vec2(0,-.02),vec2(.88,.95));
        float shape=mix(max(max(ears,head),chest),arm,paw);
        float mist=smoothstep(-.18,.32,shape+n*.15-.07);
        float grain=mix(.3,1.0,n*.68+detail*.32);
        float rim=(1.0-smoothstep(.05,.26,abs(shape)))*smoothstep(.36,.73,detail);
        float eye=smoothstep(0.0,.52,ellipse(mirror,vec2(.18,.31-.42*(mirror.x-.18)),vec2(.11,.033)))*(1.0-paw);
        vec3 tint=mix(vec3(.27,.016,.043),vec3(.88,.051,.15),detail*.6+rim*.4);
        tint=mix(tint,vec3(1.0,.54,.42),eye*.82);
        gl_FragColor=vec4(tint,strength*mist*(grain*.78+rim*.19+eye*.15));
      }`,
  });
}

function clawRibbonMaterial() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    toneMapped: false,
    uniforms: { strength: { value: 1 } },
    vertexShader: [
      'varying vec2 coord;',
      'void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    ].join('\n'),
    fragmentShader: [
      'varying vec2 coord; uniform float strength;',
      'void main(){',
      '  float d=abs(coord.y*2.0-1.0);',
      '  float taper=smoothstep(0.0,0.16,coord.x);',
      '  float core=1.0-smoothstep(0.02,0.30,d);',
      '  float hot=1.0-smoothstep(0.0,0.11,d);',
      '  float detail=sin(coord.x*103.0+sin(coord.x*41.0)*2.0)*0.08;',
      '  vec3 blood=mix(vec3(0.36,0.008,0.048),vec3(0.98,0.10,0.18),core+detail*(1.0-d));',
      '  vec3 light=mix(blood,vec3(1.0,0.86,0.76),hot*(0.74+0.26*coord.x));',
      '  gl_FragColor=vec4(light,strength*taper*(1.0-smoothstep(0.17,1.0,d)));',
      '}',
    ].join('\n'),
  });
}

function graphicMaterial(texture) {
  return new T.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    toneMapped: false,
    alphaTest: 0.008,
  });
}
function spriteNode(texture, name) {
  const [x, y] = pivots[name] ?? [0.5, 0.5];
  const plane = new T.PlaneGeometry(1, 1);
  // World-space meshes retain the artist's marked launch or attachment point.
  plane.translate(0.5 - x, y - 0.5, 0);
  const mesh = new T.Mesh(plane, graphicMaterial(texture));
  mesh.visible = false;
  const original = plane.attributes.uv.array.slice();
  let tile = -1;
  return {
    mesh,
    atPhase(phase) {
      const next = Math.round(clamp(phase) * 11);
      if (next === tile) return;
      tile = next;
      const ux = tile % 4,
        uy = 2 - Math.floor(tile / 4),
        attr = plane.attributes.uv;
      const xPadding = 0.5 / texture.image.width,
        yPadding = 0.5 / texture.image.height;
      for (let i = 0; i < attr.count; i++) {
        attr.setXY(
          i,
          ux / 4 + xPadding + original[i * 2] * (0.25 - 2 * xPadding),
          uy / 3 + yPadding + original[i * 2 + 1] * (1 / 3 - 2 * yPadding)
        );
      }
      attr.needsUpdate = true;
    },
    dispose() {
      mesh.removeFromParent();
      plane.dispose();
      mesh.material.dispose();
    },
  };
}

class IntegratedEffects {
  constructor(view, resources, studioForms, fullForms, instantiate) {
    this.layers = new EffectLayers();
    this.instantiate = instantiate;
    this.view = view;
    this.assets = resources;
    this.group = new EffectGroup();
    this.blood = new BloodPresenter(this.group);
    this.light = new BattleLight(this.group);
    this.hitLight = new HitLight(this.group);
    this.particles = new ParticleForms(this.group);
    this.sweeps = new ShapeSweeps(this.group);
    this.melee = new MeleeTrails(this.group);
    this.studioMelee = studioForms ? new StudioMelee(this.group, studioForms) : null;
    this.extra = fullForms ? new StudioFX(this.group, fullForms) : null;
    this.modelPools = new Map();
    this.spritePools = new Map();
    this.counts = new Map();
    this.used = new Set();
    this.ribbonPool = [];
    this.orbitRig = new OrbitRig(rangeOrbSlots);
    this.rangedLaunches = new WeakMap();
    this.swordTraces = new WeakMap();
    this.bladeContacts = new WeakMap();
    this.felineMist = [];
    this.sonicBands = [];
    this.clawRibbons = [];
    this.claws = null;
    this.floorStrokes = [new FloorStroke(-1), new FloorStroke(1)];
    this.parasolMaterials = new WeakMap();
    this.muted = new Set();
    view.scene.add(this.group);
  }
  begin() {
    this.clawLines = [];
    this.heartPoint = null;
    this.extra?.begin();
    this.particles.begin();
    this.sweeps.begin();
    this.melee.begin();
    this.studioMelee?.begin();
    this.counts.clear();
    this.used.clear();
    for (const material of this.muted) material.visible = true;
    this.muted.clear();
    for (const pool of this.modelPools.values())
      for (const item of pool) item.container.visible = false;
    for (const pool of this.spritePools.values())
      for (const item of pool) item.mesh.visible = false;
    for (const ribbon of this.ribbonPool) ribbon.visible = false;
    for (const ribbon of this.clawRibbons) ribbon.visible = false;
    for (const cloud of this.felineMist) cloud.visible = false;
    for (const band of this.sonicBands) band.visible = false;
    this.ribbonCount = 0;
    delete this.view.canvas.dataset.amplifierSize;
    delete this.view.canvas.dataset.jointFX;
    delete this.view.canvas.dataset.whipFX;
    delete this.view.canvas.dataset.thornFX;
    this.view.camera.updateMatrixWorld();
    this.cameraRight = xAxis.clone().applyQuaternion(this.view.camera.quaternion);
    this.cameraUp = up.clone().applyQuaternion(this.view.camera.quaternion);
  }
  mute(object) {
    object?.traverse((node) => {
      for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
        if (!material || material.visible === false) continue;
        this.muted.add(material);
        material.visible = false;
      }
    });
  }
  next(name, pools, factory) {
    if (!this.assets.has(name)) return;
    if (!pools.has(name)) pools.set(name, []);
    const pool = pools.get(name),
      index = this.counts.get(name) ?? 0;
    this.counts.set(name, index + 1);
    if (!pool[index]) pool[index] = factory(this.assets.get(name));
    this.used.add(name);
    return pool[index];
  }
  model(name, position, angle, scale, phase = 0, motion, path) {
    const instance = this.next(name, this.modelPools, (asset) => {
      const result = this.instantiate(asset);
      PropRig.attach(result, name);
      this.group.add(result.container);
      return result;
    });
    if (!instance) return;
    const node = instance.container;
    node.matrixAutoUpdate = true;
    node.position.copy(position);
    node.quaternion.copy(angle);
    typeof scale === 'number' ? node.scale.setScalar(scale) : node.scale.copy(scale);
    instance.rig?.reset();
    instance.rig?.drive(
      node,
      angle,
      motion?.space ??
        (name === 'BloodSword' ? 'grip.R' : name === 'Boulder' ? 'ballistic' : 'actor')
    );
    instance.setPhase(phase, this.frame, motion);
    node.visible = true;
    node.updateMatrixWorld(true);
    if (['BloodWhip', 'ThornTether', 'DrillSpiral', 'RoseThornSpiral'].includes(name))
      fitTendril(instance, name, phase, this.frame, path);
    this.blood.bind(name, instance, motion);
    return instance;
  }
  align(instance, offset, point) {
    instance.container.position.add(
      point.clone().sub((instance.rig?.deform ?? instance.container).localToWorld(offset.clone()))
    );
    instance.container.updateMatrixWorld(true);
  }
  sprite(name, position, width, height, phase, opacity = 0.85, options = {}) {
    if (opacity < 0.012 || width < 0.012 || height < 0.012) return;
    const result = this.next(name, this.spritePools, (texture) => {
      const s = spriteNode(texture, name);
      this.group.add(s.mesh);
      return s;
    });
    if (!result) return;
    const { mesh } = result;
    result.atPhase(phase);
    mesh.position.copy(position);
    mesh.scale.set(width, height, 1);
    if (options.floor) {
      mesh.rotation.set(-Math.PI / 2, 0, options.yaw ?? 0);
    } else if (options.normal) {
      mesh.quaternion.setFromUnitVectors(zAxis, options.normal);
    } else {
      mesh.quaternion.copy(this.view.camera.quaternion);
      if (options.axis) {
        const roll = Math.atan2(
          options.axis.dot(this.cameraUp),
          options.axis.dot(this.cameraRight)
        );
        mesh.rotateZ(roll);
      }
    }
    mesh.material.opacity = Math.min(1, opacity);
    mesh.renderOrder = options.order ?? 2;
    mesh.visible = true;
    if (this.layers.accepts(name, options))
      this.particles.paint(name, mesh, position, width, height, phase, opacity, options);
    return mesh;
  }
  swipe(path, pivot, contact, width, trace) {
    const texture = this.assets.get('BloodSlash');
    const attribute = path?.geometry.getAttribute('position');
    if (!texture || !path.visible || !attribute || attribute.count < 2) return;
    let ribbon = this.ribbonPool[this.ribbonCount];
    if (!ribbon) {
      ribbon = new T.Mesh(new T.BufferGeometry(), graphicMaterial(texture));
      ribbon.renderOrder = 3;
      ribbon.frustumCulled = false;
      this.ribbonPool[this.ribbonCount] = ribbon;
      this.group.add(ribbon);
    }
    this.ribbonCount++;
    const log =
      trace ??
      Array.from({ length: attribute.count }, (_, i) =>
        v(0, 0, 0).fromBufferAttribute(attribute, i)
      );
    const tip = contact?.clone() ?? log.at(-1);
    if (contact) tip.y = 0.055;
    const mid = log[Math.floor(log.length / 2)];
    const control = mid
      .clone()
      .multiplyScalar(2)
      .addScaledVector(log[0], -0.5)
      .addScaledVector(tip, -0.5);
    // A stroke is one continuous sweep. Keep the leading edge attached to
    // the sampled tip while filtering out small wrist reversals behind it.
    const smooth = trace && log.length >= 4 && width >= 0.24;
    const n = log.length - 1;
    const handle = (index) => {
      const j = Math.round(index * n);
      return log[j]
        .clone()
        .multiplyScalar(0.5)
        .addScaledVector(log[j - 1], 0.25)
        .addScaledVector(log[j + 1], 0.25);
    };
    const curve = contact
      ? new T.QuadraticBezierCurve3(log[0], control, tip)
      : smooth
        ? new T.CubicBezierCurve3(log[0], handle(0.3), handle(0.7), tip)
        : new T.CatmullRomCurve3(log);
    let normal = control.clone().sub(log[0]).cross(tip.clone().sub(log[0]));
    if (normal.lengthSq() < 0.00001) normal = this.cameraRight.clone().cross(this.cameraUp);
    normal.normalize();
    if (curve.getTangent(0.5).cross(normal).dot(mid.clone().sub(pivot)) < 0) normal.negate();
    const coords = [],
      uv = [],
      indices = [];
    for (let i = 0; i <= 45; i++) {
      const u = i / 45;
      const center = curve.getPoint(u);
      const radial = curve.getTangent(u).cross(normal).normalize();
      const depth = width * (0.3 + 0.7 * Math.sin(u * Math.PI) ** 0.73);
      for (let j = 0; j <= 2; j++) {
        const point = center.clone().addScaledVector(radial, (j * 0.5 - 0.82) * depth);
        coords.push(...point);
        uv.push(u, j * 0.5);
        if (i && j) {
          const a = i * 3 + j;
          indices.push(a - 4, a - 3, a - 1, a - 1, a - 3, a);
        }
      }
    }
    updateGeometry(ribbon, { positions: coords, uv, indices });
    const density = clamp(path.material.opacity * 1.15);
    this.sweeps.blade(curve, normal, width, density);
    if (density > 0.16) {
      for (let i = 0; i < 8; i++) {
        const a = (0.67 + i * 0.381966 + this.frame * 0.093) % 1,
          t = 0.22 + 0.77 * a;
        const at = curve.getPoint(t),
          vel = curve.getTangent(t);
        const lift = (0.028 + 0.055 * (1 - a)) * Math.cos(i * 2.4);
        this.particles.spray.emit(
          at,
          vel.x * 0.12 + normal.x * lift,
          vel.y * 0.12 + normal.y * lift - 0.035,
          vel.z * 0.12 + normal.z * lift,
          0.012 + 0.014 * a,
          density * 0.87,
          0.25 + 0.7 * a
        );
      }
    }
    ribbon.material.opacity = density * 0.55;
    ribbon.visible = true;
    this.used.add('BloodSlash');
    this.mute(path);
  }
  scatter(base, yaw, t, scale) {
    for (let i = 0; i < 9; i++) {
      const dir = yaw + 1.42 * Math.sin(i * 2.4);
      const r = (0.12 + 0.7 * t) * (0.6 + 0.38 * Math.cos(5 * i)) * scale;
      const y = (0.24 + 0.23 * Math.sin(i * 1.77)) * 4 * t * (1 - t) * scale;
      this.particles.spray.emit(
        base,
        r * Math.sin(dir),
        y,
        r * Math.cos(dir),
        scale * (0.036 - 0.022 * t),
        1 - t * t,
        0.85
      );
    }
  }
  collect(center, frame, start, end, size = 1) {
    if (frame < start || frame >= end) return;
    const phase = normalizedRange(frame, start, end);
    this.sprite('BloodGather', center, size, size, phase, 0.82 * envelope(phase, 0.15, 0.74));
  }
  droplets(origin, direction, age, scale, n = 10) {
    const cross = direction.clone().cross(up).normalize();
    for (let i = 0; i < n; i++) {
      const elapsed = clamp(age - 0.032 * (i % 5));
      const a = i * 2.39996;
      const radial = scale * (0.08 + elapsed * (0.44 + 0.14 * (i % 5)));
      const path = direction
        .clone()
        .multiplyScalar(scale * (0.11 + 0.23 * (i % 4) + elapsed * 0.36))
        .addScaledVector(up, radial * Math.sin(a) - 0.18 * elapsed * elapsed * scale)
        .addScaledVector(cross, radial * Math.cos(a));
      const size = (0.052 + 0.014 * (i % 4)) * scale;
      this.sprite(
        'BloodDroplet',
        origin.clone().add(path),
        size * 2.05,
        size * 1.18,
        (elapsed + i * 0.077) % 1,
        0.84 * (1 - ease((elapsed - 0.58) / 0.42)),
        { axis: direction }
      );
    }
  }
  rigHand(state, index) {
    const rig = this.view.akoRig;
    return rig?.hands[index].clone() ?? this.view.ako.arms[index].hand.getWorldPosition(v(0, 0, 0));
  }
  bladeContact(state, event, frameAt) {
    const rig = this.view.akoRig,
      blade = this.assets.get('BloodSword');
    if (
      event.sourcePage === 24 &&
      event.kind === 'thorns' &&
      event.tick != null &&
      frameAt &&
      rig
    ) {
      const sample = frameAt(event.tick);
      const strike = this.melee.lash(this, state, frameAt, sample);
      if (strike) {
        this.melee.strikeLash = strike;
        // Only the enemy flash uses the closest point. Spines break free
        // outside the bend and travel along the outgoing tangent.
        const prev = this.melee.lash(this, state, frameAt, frameAt(event.tick - 0.5));
        const age = clamp(event.age ?? 0);
        const lead = strike.path[36],
          slide = unitAxis(prev.path[36], lead);
        const outward = unitAxis(strike.handle, lead);
        const fade = 1 - ease((age - 0.37) / 0.63);
        const anchor = lead
          .clone()
          .addScaledVector(slide, 0.83 * age)
          .addScaledVector(outward, 0.22 * age)
          .addScaledVector(up, -0.38 * age * age);
        const pieces = [];
        for (let i = 0; i < 8; i++) {
          const k = 29 + ((i * 7) % 12),
            a = i * 2.39996 + strike.f;
          const travel = unitAxis(prev.path[k], strike.path[k])
            .addScaledVector(outward, 0.25 + 0.48 * Math.sin(a))
            .addScaledVector(up, 0.47 * Math.cos(a))
            .normalize();
          const t = age + 0.068 + (i % 3) * 0.03;
          const at = strike.path[k]
            .clone()
            .addScaledVector(travel, t * (0.72 + 0.31 * Math.sin(6.8 * i)))
            .addScaledVector(up, -0.53 * t * t);
          const length = (0.19 + 0.1 * Math.sin(a * 3)) * (0.36 + 0.64 * fade);
          const q = new T.Quaternion().setFromUnitVectors(xAxis, travel);
          const thorn = this.particles.put(
            'vine',
            at,
            q,
            length,
            0.05,
            0.043,
            0xc10637,
            fade * 0.97,
            t
          );
          if (thorn) pieces.push(at.toArray());
          this.particles.spray.emit(at, travel.x * 0.08, 0.04, travel.z * 0.08, 0.032, fade, 0.9);
        }
        this.view.canvas.dataset.thornFX = JSON.stringify(
          { strike: strike.f, contact: strike.contact.toArray(), edge: lead.toArray(), pieces },
          (_, v) => (typeof v === 'number' ? +v.toFixed(4) : v)
        );
        return anchor;
      }
    }
    if (
      !frameAt ||
      !rig ||
      !blade ||
      event.tick == null ||
      ![21, 23, 25].includes(event.sourcePage)
    )
      return event.center;
    const strike = frameAt(event.tick);
    const contactTick =
      event.sourcePage === 25
        ? event.tick
        : event.tick - strike.f + (event.sourcePage === 21 ? strike.p.attacks[0].frame : 17);
    let points = this.bladeContacts.get(strike.mode);
    if (!points) {
      points = new Map();
      this.bladeContacts.set(strike.mode, points);
    }
    if (!points.has(contactTick)) {
      const marker = blade.scene.getObjectByName('BloodSword_TIP');
      if (!marker) return event.center;
      const [point] = rig.sampleAuthored(state, [frameAt(contactTick)], (player, cut) => {
        const pose = player.sword(cut);
        if (!pose?.visible) return null;
        return marker
          .getWorldPosition(v(0, 0, 0))
          .multiplyScalar(pose.scale)
          .applyQuaternion(pose.quaternion)
          .add(pose.position)
          .setY(event.center.y);
      });
      if (point) points.set(contactTick, point);
    }
    return points.get(contactTick) ?? event.center;
  }
  impacts(state, impacts, frameAt) {
    const { p, actor, f } = state;
    const map = {
      shards: 'BloodCrystals',
      thorns: 'BloodCrystals',
      rings: 'BloodSonicRing',
      stone: 'BloodImpact',
      petals: 'BloodPetalBurst',
      pool: 'BloodPool',
      pressure: 'BloodRupture',
      splash: p.page === 18 ? 'BloodStepImpact' : 'BloodImpact',
      mist: 'FelineAura',
    };
    for (const event of impacts) {
      const { kind, size, yaw } = event;
      const center = this.bladeContact(state, event, frameAt);
      if (
        kind === 'rings' &&
        ((p.page === 27 && event.sourcePage === 27) ||
          (p.page === 15 && state.mode?.id === 'ranged'))
      )
        continue;
      if (p.page === 30 && kind === 'mist') continue;
      // The transport emits global ticks on a cycle and local ticks on a sheet.
      const age =
        event.tick === undefined || (['shards', 'thorns'].includes(kind) && event.age != null)
          ? clamp(event.age ?? 0.3)
          : normalizedRange(
              state.cycleFrame ?? f,
              event.tick,
              event.tick + (kind === 'geyser' ? 10 : 8)
            );
      if (kind === 'geyser') {
        const alpha = 1 - ease((age - 0.66) / 0.34);
        if (event.burstRadius) {
          const jets = bombSpray({ ...event, age });
          const open = jets.length > 1;
          const spread = open ? event.burstRadius * 1.87 : size * 0.68;
          const t = open ? 0.36 + 0.6 * clamp((age * 10 - event.burstDelay) / 5) : age + 0.17;
          this.sprite('BloodImpact', center.clone().setY(0.037), spread, spread, t, alpha, {
            floor: true,
            yaw,
          });
          for (const jet of jets)
            this.sprite('BloodGeyser', jet.point, jet.width, jet.height, jet.phase, alpha, {
              yaw,
              side: Math.sign(jet.point.x - center.x),
              crown: open,
            });
          continue;
        }
        const show = this.sprite(
          'BloodImpact',
          center.clone().setY(0.037),
          size * 1.35,
          size * 1.35,
          age,
          alpha,
          { floor: true, yaw }
        );
        // Sample at contact: the cycle can advance while the plume is still falling.
        const cast = event.sourcePage === 25 ? (frameAt?.(event.tick)?.form ?? state.form) : null;
        if (show && cast?.caster) {
          for (const [index, { base, h, phase }] of closingJets(cast, center, age).entries()) {
            const width = size * h * [0.67, 0.6, 0.68, 0.72][index];
            const height = size * h * [1.22, 1.38, 1.41, 1.39][index];
            const side = [0, -1, 1, -0.5][index];
            const foot = base
              .clone()
              .addScaledVector(sideways(cast.yaw), side * 0.074 * cast.width);
            this.sprite('BloodGeyser', foot, width, height, phase, alpha, { yaw: cast.yaw, side });
            if (alpha >= 0.012)
              this.studioMelee?.geyser(foot, width, height, phase, alpha, index, this.particles);
          }
          // Ground fingers run from the actual blade contact towards the outer jets.
          this.particles.runoff(center, cast, age, alpha);
          for (const [side, advance, delay, scale] of [
            [0.79, 0.18, 0.17, 0.43],
            [-0.86, 0.79, 0.31, 0.57],
          ]) {
            const u = clamp((age - delay) / (1 - delay));
            if (u <= 0 || u >= 1) continue;
            const flank = world(cast.caster, 0.034)
              .addScaledVector(forward(cast.yaw), cast.depth * advance)
              .addScaledVector(sideways(cast.yaw), 0.5 * cast.width * side);
            this.sprite('BloodGeyser', flank, size * 0.32, size * scale, u, alpha * 0.85, {
              yaw: cast.yaw,
              side,
            });
          }
          continue;
        }
        if (show) {
          for (const [j, [s, d, h]] of [
            [-0.14, 0.06, 1.15],
            [-0.66, 0.44, 0.86],
            [0.61, 0.43, 0.94],
            [0.16, 0.98, 0.73],
          ].entries()) {
            const delay = event.sourcePage === 25 ? j * 0.16 : 0;
            if (age < delay) continue;
            const point = center
              .clone()
              .setY(0.025)
              .addScaledVector(sideways(yaw), size * 0.43 * s)
              .addScaledVector(forward(yaw), size * 0.43 * d);
            this.sprite(
              'BloodGeyser',
              point,
              size * h * 1.04,
              size * h * 1.2,
              clamp(age - delay),
              alpha
            );
          }
        }
        continue;
      }
      const sprite = map[kind];
      if (!sprite) continue;
      const floor = ['splash', 'pool', 'stone'].includes(kind);
      const extent = kind === 'thorns' ? size * 0.43 : size;
      const point = center.clone();
      if (floor && !(kind === 'splash' && p.page === 18)) point.y = Math.max(0.027, point.y);
      const baseAlpha =
        kind === 'pool' ? 0.65 : kind === 'mist' ? 0.69 : 0.9 * (1 - ease((age - 0.63) / 0.37));
      const phase = ['splash', 'stone', 'petals', 'pressure'].includes(kind)
        ? burstPhase(0.46, age)
        : age;
      this.sprite(sprite, point, extent, extent, phase, baseAlpha, {
        floor: floor && p.page !== 18,
        yaw,
        axis: kind === 'rings' ? forward(actor.yaw) : undefined,
        order: kind === 'mist' ? 1 : 2,
      });
    }
    // Paint only the 3D layer. The original event meshes still drive the top view.
    for (const type of Object.keys(this.view.attackEffects.impactNodes)) {
      const sprite = type === 'geyser' ? 'BloodGeyser' : map[type];
      if (
        !this.used.has(sprite) &&
        !(
          ['shards', 'thorns'].includes(type) &&
          this.assets.has(sprite) &&
          impacts.some((event) => event.kind === type)
        )
      )
        continue;
      const old = this.view.attackEffects.impactNodes[type];
      this.mute(old.strokes);
      this.mute(old.ribbons);
      for (const flare of old.flares) this.mute(flare);
    }
  }
  swordTrace(state, frameAt, prop, attackIndex) {
    const { p, f, mode, cycleFrame } = state;
    const rig = this.view.akoRig;
    if (!prop || !rig || !frameAt) return null;
    const hits =
      p.page === 15
        ? mode.events
            .filter((event) => event.additional && event.kind === 'hit')
            .map((event) => event.frame)
        : p.attacks.flatMap((attack) => attack.ticks ?? [attack.frame]);
    const hit = hits[attackIndex];
    if (hit === undefined) return null;
    const tip = prop.sockets.get('bloodswordtip'),
      grip = prop.sockets.get('bloodswordgripprimary');
    if (!tip || !grip) return null;
    let traces = this.swordTraces.get(mode);
    if (!traces) {
      traces = new Map();
      this.swordTraces.set(mode, traces);
    }
    const origin = (cycleFrame ?? f) - f;
    const key = origin + ':' + p.page + ':' + attackIndex;
    if (!traces.has(key)) {
      const samples = [];
      const lead = p.page === 25 ? (attackIndex === 2 ? 8 : 3) : p.page === 22 ? 5 : 8;
      const start = hit - lead;
      const end = hit + (p.page === 22 ? 15 : 0);
      for (let frame = start; frame <= end; frame += 0.5) {
        const sample = frameAt(origin + frame);
        if (sample.p !== p || sample.f !== frame) break;
        samples.push(sample);
      }
      const local = (node) => prop.container.worldToLocal(node.getWorldPosition(v(0, 0, 0)));
      const bladeTip = local(tip);
      const points = rig
        .sampleAuthored(state, samples, (playback, sample) => {
          const pose = playback.sword(sample);
          if (!pose?.visible) return null;
          const offset = bladeTip
            .clone()
            .multiplyScalar(pose.scale)
            .applyQuaternion(pose.quaternion);
          return { frame: sample.f, point: offset.add(pose.position) };
        })
        .filter(Boolean);
      traces.set(key, points);
    }
    const samples = traces.get(key).filter((sample) => sample.frame <= f);
    return samples.length >= 2 ? samples.map((sample) => sample.point) : null;
  }
  whipTransition(state, frameAt) {
    const { f } = state,
      rig = this.view.akoRig;
    if (!rig) return;
    // A few late beads come from the flick, not a new sweep or another hit.
    if (f >= 42) {
      if (f < 53 && frameAt) {
        const release = (state.cycleFrame ?? f) - f + 42;
        const prev = frameAt(release - 2),
          next = frameAt(release);
        const [before, after] = rig.sampleAuthored(state, [prev, next], (player) =>
          player.hand(0, true)
        );
        if (before && after) {
          const dt = (f - 41) / 12,
            axis = unitAxis(before, after);
          for (let i = 0; i < 6; i++) {
            const distance = dt * (0.31 + 0.085 * i);
            this.particles.spray.emit(
              after,
              (axis.x + 0.33 * Math.cos(5 * i)) * distance,
              axis.y * distance + 0.085 * dt - 0.68 * dt * dt,
              axis.z * distance,
              0.035 - 0.002 * i,
              0.91 * (1 - dt * dt),
              0.94
            );
          }
        }
      }
      return;
    }
    const wrist = rig.grip(0),
      right = rig.grip(1);
    if (f < 10) {
      const blade = rig.swordPose(state);
      const remaining = 1 - ease(f / 10);
      if (blade?.visible) {
        const s = blade.scale;
        this.model(
          'BloodSword',
          blade.position,
          blade.quaternion,
          legacyFormation ? v(s * remaining ** 1.6, s * Math.sqrt(remaining), s * remaining) : s,
          0,
          { sink: wrist }
        );
      }
    }
    if (f > 0 && f < 14) {
      const progress = ease(f / 14),
        axis = unitAxis(right, wrist);
      const midpoint = right.clone().lerp(wrist, progress);
      const span = right.distanceTo(wrist) * Math.sin(progress * Math.PI);
      this.sprite(
        'BloodLiquidTrail',
        midpoint,
        span + 0.09,
        0.17,
        progress,
        0.88 * envelope(progress),
        { axis }
      );
      this.collect(wrist, f, 2, 14, 0.48);
    }
    if (f <= 4) return;
    // The same pair of sweeps drives the tip, trail and two thorn bursts.
    // Reconstruct the held/retracting pose independently of the previous seek.
    const lash = this.melee.lash(this, state, frameAt);
    if (!lash) return;
    this.melee.liveLash = lash;
    const thickness = 0.78 * (legacyFormation ? whipReach(f) : 1);
    const whip = this.model(
      'BloodWhip',
      wrist,
      new T.Quaternion(),
      thickness,
      normalizedRange(f, 14, 32),
      undefined,
      lash.path
    );
    if (!whip) return;
    for (const path of this.view.attackEffects.paths.slice(0, 3)) if (path.visible) this.mute(path);
    this.melee.paint(this, state, frameAt, whip);
    const path = lash.path;
    const curve = path.reduce((s, p, i) => (i ? s + p.distanceTo(path[i - 1]) : 0), 0);
    const direct = wrist.distanceTo(lash.point);
    const { target } = state;
    const arc = this.melee.opticalArc;
    this.view.canvas.dataset.whipFX = JSON.stringify(
      {
        root: wrist.toArray(),
        mid: path[20].toArray(),
        tip: lash.point.toArray(),
        meshRoot: whip.joints?.[0].distanceTo(wrist),
        meshTip: whip.joints?.[1].distanceTo(lash.point),
        curvature: curve - direct,
        reach: direct,
        contact: Math.hypot(lash.contact.x - target.x, lash.contact.z - target.z),
        trail: arc ? arc.at(-1).distanceTo(lash.point) : null,
        strike: this.melee.strikeLash?.f,
      },
      (_, x) => (typeof x === 'number' ? +x.toFixed(5) : x)
    );
  }
  swordAndHeart(state, impacts, frameAt) {
    const { p, f, actor, mode } = state;
    const view = this.view;
    const identity = yawRotation(actor.yaw);
    let sword;
    if (view.weapon.visible && this.assets.has('BloodSword')) {
      const old = view.weapon;
      const authored = view.akoRig?.swordPose(state);
      this.mute(old);
      if (authored?.visible) {
        sword = this.model(
          'BloodSword',
          authored.position,
          authored.quaternion,
          authored.scale,
          0,
          { bodyClock: authored.bodyClock, space: authored.space }
        );
      } else if (!authored) {
        const [height, width] = p.page === 16 ? [1.66, 0.33] : [1.6, 0.37];
        const scale = legacyFormation && p.page === 16 ? old.scale.y : 1;
        const grip = view.akoRig?.grip(1) ?? this.rigHand(state, 1);
        const rotation = old.getWorldQuaternion(new T.Quaternion());
        sword = this.model('BloodSword', grip, rotation, 1);
        const dimensions = sword.bounds.getSize(v(0, 0, 0));
        sword.container.scale.set(
          (width / dimensions.x) * scale,
          (height / dimensions.y) * scale,
          Math.min(0.93, width / 0.36) * scale
        );
      }
    }
    if ([21, 22, 23, 25].includes(p.page)) {
      for (const line of view.attackEffects.paths.slice(0, 3)) if (line.visible) this.mute(line);
      this.melee.paint(this, state, frameAt, sword);
    } else if (p.page === 15 && state.counter?.part === 'melee') {
      if (sword && frameAt) {
        for (const line of view.attackEffects.paths.slice(0, 3)) if (line.visible) this.mute(line);
        this.melee.paint(this, state, frameAt, sword);
      }
    }
    const showHeart =
      (view.heart.visible && p.page !== 19) ||
      (p.page === 19 && f < 26) ||
      (p.page === 26 && state.cut === p.sections.length - 1 && !state.done);
    if (showHeart) {
      const hand = this.rigHand(state, 1).lerp(this.rigHand(state, 0), 0.5);
      // A hand heart follows both palms. The liberation wink is a small
      // floating accent on the face, independent of the prop's wrist.
      const rig = view.akoRig;
      let anchor = view.heart.getWorldPosition(v(0, 0, 0)),
        size = 0.46,
        phase = clamp(f / 26);
      if (p.page === 19) anchor = hand.addScaledVector(forward(actor.yaw), 0.14);
      if (p.page === 26) {
        const t = state.phaseFrame ?? f,
          bloom = ease(normalizedRange(t, 104, 116));
        const back = view.camera
          .getWorldDirection(v(0, 0, 0))
          .setY(0)
          .normalize();
        identity.copy(yawRotation(Math.atan2(back.x, back.z)));
        anchor = at(actor, 0, 0.97 + 0.11 * bloom, 0).addScaledVector(back, 0.5);
        size =
          (0.42 + 1.28 * bloom) *
          (legacyFormation ? 1 - 0.91 * ease(normalizedRange(t, 138, 145)) : 1);
        phase = normalizedRange(t, 105, 144);
      }
      if (p.page === 20) {
        const palms = rig ? rig.grip(0).lerp(rig.grip(1), 0.5) : hand;
        anchor = palms.addScaledVector(forward(actor.yaw), 0.045);
        size = legacyFormation
          ? 0.2 * ease(normalizedRange(f, 2, 15)) * (1 - ease(normalizedRange(f, 30, 34)))
          : 0.2;
        phase = normalizedRange(f, 10, 30);
      }
      if (p.page === 29) {
        const head =
          rig?.root.getObjectByName('mixamorigHead') ?? rig?.root.getObjectByName('mixamorig:Head');
        if (head) {
          const face = head.getWorldPosition(v(0, 0, 0));
          anchor = face
            .addScaledVector(this.cameraRight, 0.145)
            .addScaledVector(this.cameraUp, 0.08)
            .addScaledVector(forward(actor.yaw), 0.12);
        }
        size = legacyFormation ? 0.078 * (1 - ease(normalizedRange(f, 28, 40))) : 0.078;
        phase = normalizedRange(f, 12, 39);
      }
      this.heartPoint = anchor;
      if (
        this.liquid(
          p.page === 29 ? 'head' : p.page === 26 ? 'gesture' : 'palms',
          'BloodHeart',
          anchor,
          p.page === 29 ? view.camera.quaternion : identity,
          size,
          phase
        )
      )
        this.mute(view.heart);
    }
    if (p.page === 24 && !state.meleeTake) this.whipTransition(state, frameAt);
    if (p.page === 20 && !legacyFormation) this.stanceTransition(state);
  }
  stanceTransition(state) {
    const { actor, f } = state;
    const fromRange = incomingRanged(state);
    const phase = f < 13 ? 'absorb' : f >= 30 ? 'reform' : null;
    if (!phase) return;
    const forming = phase === 'reform';
    const u = forming ? ease(normalizedRange(f, 30, 40)) : 1 - ease(normalizedRange(f, 0, 13));
    const rig = this.view.akoRig;
    const grip = rig?.grip(1) ?? this.rigHand(state, 1);
    const origin =
      this.heartPoint ?? grip.clone().lerp(rig?.grip(0) ?? this.rigHand(state, 0), 0.5);
    const facing = yawRotation(actor.yaw);
    if (fromRange !== forming) {
      for (let slot = 0; slot < 4; slot++) {
        const center = origin.clone().lerp(this.orbStandby(state, slot), u);
        this.liquid('stance', 'BloodOrbIdle', center, facing, 0.196, (f % 32) / 32, {
          slot,
          clock: f,
        });
      }
    } else {
      const blade = rig?.swordPose(state);
      const direction =
        blade?.quaternion ?? facing.multiply(new T.Quaternion().setFromAxisAngle(xAxis, 1.44));
      const size = bladeSize * (rig?.model.getWorldScale(v(0, 0, 0)).x ?? 1);
      this.model('BloodSword', grip, direction, blade?.scale ?? size, 0, { sink: origin });
    }
  }
  liquid(owner, name, center, rotation, size, phase = 0, motion) {
    const item = this.model(name, center, rotation, size, phase, motion);
    return this.orbitRig.bind(item, name, owner, motion?.slot);
  }
  orbStandby(state, slot) {
    const clock = state.cycleFrame ?? state.f;
    const [side, height, ahead] = rangeOrbSlots[slot];
    return this.orbitRig.standby(
      state.actor,
      slot,
      side,
      height + 0.1 * Math.sin(clock * 0.15 + slot * 1.55),
      ahead + 0.075 * Math.cos(clock * 0.12 + slot * 1.22)
    );
  }
  orbInHand(state, palm) {
    const aim = world(state.target, (state.target.y ?? 0) + state.target.h * 0.74);
    const axis = unitAxis(palm, aim);
    // The firing hand points through the pressure orb. A thrown orb sits in the palm.
    const origin = this.orbitRig.cast(palm, axis, state.p.page === 26 ? 0.18 : 0.1);
    return { origin, axis };
  }
  // Storyboards may reuse a take. Each live projectile has its own sampled
  // palm and facing, including after a reset that reuses execution numbers.
  releaseSamples(state) {
    const owner = state.live ? (state.live.rangedRelease ?? state) : state.mode;
    let samples = this.rangedLaunches.get(owner);
    if (!samples) {
      samples = new Map();
      this.rangedLaunches.set(owner, samples);
    }
    return samples;
  }
  rangedLaunch(state, frameAt, attack, slot) {
    const episode = (state.cycleFrame ?? state.f) - state.f;
    const releases = this.releaseSamples(state);
    const key = [state.motionCycle ?? 'solo', episode, attack.frame, slot].join(':');
    if (releases.has(key)) return releases.get(key);
    const shot = frameAt?.(episode + attack.frame) ?? state;
    const hand = slot % 2 === 0 ? 1 : 0;
    const samples = this.view.akoRig?.sampleAuthored(state, [shot], (playback) =>
      playback.hand(hand, true)
    );
    const palm = samples?.[0] ?? this.view.akoRig?.grip(hand) ?? this.rigHand(state, hand);
    const result = this.orbInHand(shot, palm);
    // A delayed paint may first see a projectile several ticks into flight.
    // Its current position must not replace the release position.
    const start = state.live?.rangedRelease?.origin;
    const proxyOrigin = start
      ? world(start)
      : shot.form
        ? world(shot.form.center, shot.form.altitude)
        : result.origin;
    result.offset = result.origin.clone().sub(proxyOrigin);
    if (samples?.[0]) releases.set(key, result);
    return result;
  }
  paintBloodJet(state, launch, attack) {
    const { origin } = launch;
    const age = state.f - attack.frame;
    const phase = normalizedRange(state.f, attack.frame, attack.cancel);
    // Start at the authored palm, then converge on the unchanged shot.
    const tip = world(state.form.center, state.form.altitude).addScaledVector(
      launch.offset,
      1 - ease(age / 3)
    );
    const depth = origin.distanceTo(tip);
    const axis = depth > 0.001 ? unitAxis(origin, tip) : launch.axis;
    for (const line of this.view.attackEffects.paths.slice(7, 9)) this.mute(line);
    if (age < 4)
      this.sprite('BloodMuzzleFlash', origin, 0.67, 0.61, normalizedRange(age, 0, 4), 0.92, {
        axis,
      });
    this.view.canvas.dataset.jointFX = JSON.stringify({
      jet: age,
      origin: origin.toArray(),
      depth,
      forward: axis.dot(launch.axis),
    });
    if (depth < 0.001) return;
    const thickness = 4.4 - 2.35 * ease(phase);
    this.liquid(
      'release',
      'BloodBeam',
      origin,
      beamAxis(axis),
      v(depth, thickness, thickness),
      0.63,
      { age }
    );
    for (const n of [0.2, 0.48, 0.78]) {
      this.sprite(
        'BloodLiquidTrail',
        origin.clone().lerp(tip, n),
        0.42 + depth * 0.22,
        0.36,
        ((age + n * 10) % 9) / 9,
        0.68 * (1 - 0.68 * phase),
        { axis }
      );
    }
    this.droplets(origin, axis, phase, 0.72, 6);
  }
  sonicBand(index, center, axis, diameter, opacity) {
    let band = this.sonicBands[index];
    if (!band) {
      const geometry = formGeometry('ring');
      const material = formMaterial(0xec1837, opacity, 'ring');
      material.depthWrite = false;
      band = new T.Mesh(geometry, material);
      band.renderOrder = 3;
      this.group.add(band);
      this.sonicBands[index] = band;
    }
    band.position.copy(center);
    band.quaternion.setFromUnitVectors(zAxis, axis);
    band.rotateZ(0.65 * index + diameter * 1.5);
    band.scale.set(diameter, diameter, 0.013 + 0.062 * opacity);
    band.material.userData.fx.clock = diameter * 3;
    band.material.userData.fx.flow = 0.74;
    band.material.opacity = opacity;
    band.visible = true;
  }
  paintSonicBoom(launch, age) {
    const { origin, axis } = launch;
    for (let i = 0; i < 3; i++) {
      const phase = normalizedRange(age, i, 8);
      if (age < i || phase >= 1) continue;
      const diameter = (1.05 - i * 0.22) * (1 + 1.61 * ease(phase));
      const center = origin.clone().addScaledVector(axis, 0.36 + i * 0.48 + phase * 1.18);
      const opacity = (0.95 - i * 0.1) * (1 - ease((phase - 0.28) / 0.72));
      this.sonicBand(i, center, axis, diameter, opacity);
      for (let j = 0; j < 9; j++) {
        const angle = j * 2.4 + i + 0.2 * age;
        const side = sideways(Math.atan2(axis.x, axis.z));
        const rim = side
          .multiplyScalar(Math.cos(angle))
          .addScaledVector(up, Math.sin(angle))
          .multiplyScalar(diameter * 0.52)
          .addScaledVector(axis, -phase * 0.48);
        this.particles.spray.emit(
          center,
          rim.x,
          rim.y,
          rim.z,
          0.025 * diameter,
          opacity * 0.85,
          0.8
        );
      }
      this.sprite(
        'BloodSonicRing',
        center,
        diameter * 1.15,
        diameter * 1.15,
        0.29 + phase * 0.5,
        0.7 * opacity,
        { normal: axis, order: 3 }
      );
    }
    const ring = this.view.attackEffects.impactNodes.rings;
    this.mute(ring?.strokes);
    this.mute(ring?.ribbons);
    for (const flare of ring?.flares ?? []) this.mute(flare);
  }
  paintRangedOrbs(state, frameAt) {
    const { p, f, actor, ranged, mode, form } = state;
    const jet = p.page === 26;
    const attacks = p.attacks.slice(0, mode.n === 2 ? 2 : 1);
    const recent = attacks.findLast((attack) => f >= attack.frame && f < attack.cancel);
    const active = ranged?.attack ?? recent;
    const id = active ? attacks.indexOf(active) : -1;
    const attackingSlot = (jet ? 0 : 2) + id;
    const clock = state.cycleFrame ?? f;
    const facing = yawRotation(actor.yaw);
    for (const slot of rangeOrbSlots.keys()) {
      const idle = this.orbStandby(state, slot);
      let name = 'BloodOrbIdle',
        size = 0.196,
        center = idle,
        rotation = facing,
        phase = (clock % 32) / 32;
      const returned = attacks[slot - (jet ? 0 : 2)];
      if (legacyFormation && returned && f >= returned.cancel)
        size = 0.058 + 0.138 * ease(normalizedRange(f, returned.cancel, returned.cancel + 4));
      if (id >= 0 && slot === attackingSlot) {
        const age = f - active.frame;
        const prep = ranged?.start ?? 0;
        if (age < 0 && f >= prep) {
          const u = ease(normalizedRange(f, prep, jet ? active.frame - 2 : prep + 12));
          const hand = slot % 2 === 0 ? 1 : 0;
          const palm = this.view.akoRig?.grip(hand) ?? this.rigHand(state, hand);
          const held = this.orbInHand(state, palm);
          center.lerp(held.origin, u);
          rotation = facing.clone().slerp(beamAxis(held.axis), u);
          name = jet ? 'BloodOrbPressure' : 'BloodOrbThrown';
          size = 0.196 + (jet ? 0.103 : 0.156) * u;
          phase = u;
          if (!jet && u > 0.2) this.collect(center, f, prep + 4, active.frame, 0.65);
        } else if (age >= 0 && f < active.cancel && form?.type === 'shot') {
          const launch = this.rangedLaunch(state, frameAt, active, slot);
          const u = clamp(age / (active.cancel - active.frame));
          const { origin, axis } = launch;
          // Ease the small wrist-to-proxy offset out immediately after release.
          center = jet
            ? origin
            : world(form.center, form.altitude).addScaledVector(launch.offset, 1 - ease(age / 3));
          // Follow the released droplet's actual tangent as its palm offset
          // converges to the travelling volume. Never bridge to the next hand.
          let travel = axis;
          if (!jet && age > 0) {
            const previous = frameAt?.((state.cycleFrame ?? f) - Math.min(1, age));
            if (
              previous?.p.page === p.page &&
              previous.form?.type === 'shot' &&
              previous.form.frame === active.frame
            ) {
              const from = world(previous.form.center, previous.form.altitude).addScaledVector(
                launch.offset,
                1 - ease(Math.max(0, age - 1) / 3)
              );
              if (center.distanceToSquared(from) > 1e-6) travel = unitAxis(from, center);
            }
          }
          rotation = beamAxis(travel);
          name = jet ? 'BloodOrbPressure' : 'BloodOrbThrown';
          size = jet
            ? 0.299 - 0.226 * ease(u)
            : 0.352 * (legacyFormation ? 1 - 0.7 * ease((u - 0.63) / 0.37) : 1);
          phase = u;
          if (jet) {
            this.paintBloodJet(state, launch, active);
            if (age > 0) {
              const end = world(form.center, form.altitude).addScaledVector(
                launch.offset,
                1 - ease(age / 3)
              );
              const dir = unitAxis(origin, end);
              this.droplets(end.addScaledVector(dir, -0.28), dir, u, 0.4, 4);
            }
          } else {
            this.paintSonicBoom(launch, age);
            if (age < 8)
              this.sprite(
                'BloodLiquidTrail',
                center.clone().addScaledVector(travel, -0.17),
                0.72 + 1.42 * u,
                0.45,
                u,
                0.88 * (1 - ease((u - 0.68) / 0.32)),
                { axis: travel }
              );
            if (age > 0)
              this.droplets(center.clone().addScaledVector(travel, -0.22), travel, u, 0.53, 4);
          }
        }
      }
      const owner =
        name === 'BloodOrbIdle'
          ? 'orbit'
          : f < active.frame
            ? slot % 2 === 0
              ? 'palm.R'
              : 'palm.L'
            : jet
              ? 'release'
              : 'flight';
      this.liquid(owner, name, center, rotation, size, phase, {
        slot,
        clock,
        age: active ? f - active.frame : 0,
      });
    }
    this.mute(this.view.orb);
  }
  bombCenter(state, frameAt) {
    return this.layers.anchor(state, this.orbCenter(state, frameAt));
  }
  orbCenter(state, frameAt) {
    const { bomb, f, p } = state;
    const rig = this.view.akoRig;
    const reference = world(bomb);
    if (!rig) return reference;
    // The sphere rests on both animated palms, even while the torso leans back.
    function supported(left, right, radius) {
      const span = right.clone().sub(left);
      const half = span.length() * 0.5;
      span.normalize();
      const lift = up.clone().addScaledVector(span, -span.y).normalize();
      return left
        .clone()
        .lerp(right, 0.5)
        .addScaledVector(lift, Math.sqrt(Math.max(0, radius * radius - half * half)));
    }
    if (bomb.flight <= 0) {
      const contact = supported(rig.grip(0), rig.grip(1), bomb.radius);
      return reference.lerp(contact, ease(normalizedRange(f, p.cuts[1] - 6, p.cuts[1])));
    }
    // Sample the release once per distinct take, including when seeking backwards.
    // The measured offset vanishes by impact, so the target and the hit clock stay fixed.
    const episode = (state.cycleFrame ?? f) - f;
    const frame = Math.round((f - bomb.flight * p.attacks[0].frame) / (1 - bomb.flight));
    const key = [state.motionCycle ?? 'solo', episode, 'bomb', frame].join(':');
    const releases = this.releaseSamples(state);
    let offset = releases.get(key);
    if (!offset) {
      const release = frameAt?.(episode + frame);
      if (!release?.bomb) return reference;
      [offset] = rig.sampleAuthored(state, [release], (playback) =>
        supported(playback.hand(0, true), playback.hand(1, true), release.bomb.radius).sub(
          world(release.bomb)
        )
      );
      if (!offset) return reference;
      releases.set(key, offset);
    }
    return reference.addScaledVector(offset, 1 - ease(bomb.flight));
  }
  ranged(state, frameAt) {
    const { p, f, form, actor, bomb } = state;
    const view = this.view;
    const heading = forward(actor.yaw);
    const beam = p.move === 'beam';
    // At the 33F cut the jet stops. Only the detached spray persists;
    // sample its last world path, never the incoming attack's moving hands.
    if (state.motionCycle && (p.page === 21 || p.page === 26) && f < 6 && frameAt) {
      const prev = frameAt(state.cycleFrame - f - 1)?.form;
      if (prev?.type === 'capsule' && prev.active) {
        const axis = forward(prev.yaw);
        for (const fraction of [0.18, 0.65]) {
          const point = world(prev.center, prev.altitude).addScaledVector(
            axis,
            prev.depth * fraction
          );
          point.y -= 0.013 * f * f;
          this.droplets(point, axis, 0.22 + (0.78 * f) / 6, 0.65, 5);
        }
      }
    }
    if (beam) {
      const hand = (index) => view.akoRig?.grip(index) ?? this.rigHand(state, index);
      const origin = this.orbitRig.cast(hand(1).lerp(hand(0), 0.5), heading, 0.1);
      const start = p.attacks[0].frame;
      if (f < start) {
        this.liquid(
          'palms',
          'BloodOrbPressure',
          origin,
          beamAxis(heading),
          0.14 + 0.15 * ease(f / (start - 2)),
          f / start,
          { age: f - start }
        );
        this.collect(origin, f, 4, start, 0.8);
        return;
      }
      if (!form?.active) {
        const off = p.cuts[3];
        if (f >= off && f < off + 11 && !state.done) {
          const vapor = (f - off) / 11;
          this.sprite(
            'BloodFingerSmoke',
            origin.addScaledVector(heading, 0.14 * vapor),
            0.7,
            0.78,
            vapor,
            0.69
          );
        }
        return;
      }
      const tip = world(form.center, form.altitude).addScaledVector(forward(form.yaw), form.depth);
      const axis = unitAxis(origin, tip),
        length = origin.distanceTo(tip);
      // Keep the pressure core between the palms as the first jet opens.
      if (f < start + 4)
        this.liquid(
          'palms',
          'BloodOrbPressure',
          origin,
          beamAxis(axis),
          0.29 * (1 - ease((f - start) / 4)),
          1,
          { age: f - start }
        );
      const luminosity = 1 - ease((f - 34) / 8);
      const size = Math.max(0.24, form.radius * 2.8) * (0.7 + 0.3 * luminosity);
      if (
        length > 0.03 &&
        this.liquid('palms', 'BloodBeam', origin, beamAxis(axis), v(length, size, size), 0.62, {
          age: f - start,
        })
      ) {
        this.mute(view.beam);
        this.mute(view.halo);
        for (const { cap } of view.beamCaps) this.mute(cap);
      }
      for (let n = 0; n < 3; n++) {
        const position = origin
          .clone()
          .lerp(tip, [0.13, 0.45, 0.72][n])
          .addScaledVector(up, 0.055 * Math.sin(n + f * 0.72));
        this.sprite(
          'BloodLiquidTrail',
          position,
          Math.min(2.0, 0.75 + length * 0.21),
          0.36,
          ((f + n * 3) % 12) / 11,
          0.73 * (0.4 + 0.6 * luminosity),
          { axis }
        );
      }
      this.droplets(origin.clone().lerp(tip, 0.18), axis, ((f - 26) % 9) / 9, 0.86, 8);
      this.droplets(origin.clone().lerp(tip, 0.65), axis, ((f - 23) % 7) / 7, 0.75, 6);
      if (f < 31)
        this.sprite(
          'BloodMuzzleFlash',
          origin,
          0.84,
          0.71,
          burstPhase(2 / 11, (f - 26) / 5),
          0.95,
          { axis }
        );
      if (this.used.has('BloodMuzzleFlash')) {
        this.mute(view.attackEffects.flash);
        this.mute(view.attackEffects.glimmer);
      }
    }
    if (p.page === 26 || p.page === 27) {
      this.paintRangedOrbs(state, frameAt);
      const performanceFrame = state.phaseFrame ?? f;
      if (
        p.page === 26 &&
        !state.done &&
        performanceFrame >= p.cuts[2] &&
        performanceFrame < p.cuts[3] + 11
      ) {
        const u = normalizedRange(performanceFrame, p.cuts[2], p.cuts[3] + 11);
        const last = (state.mode.n ?? 1) > 1 ? 0 : 1;
        const hand = view.akoRig?.fingertip(last) ?? this.rigHand(state, last);
        this.sprite('BloodFingerSmoke', hand.addScaledVector(up, 0.05 * u), 0.49, 0.6, u, 0.9);
      }
    }
    if (bomb) {
      const center = this.bombCenter(state, frameAt),
        s = bomb.radius;
      if (
        this.liquid(
          bomb.flight > 0 ? 'flight' : 'palms',
          'BloodOrbBomb',
          center,
          yawRotation(actor.yaw),
          s * 2.0,
          (f % 32) / 32
        )
      ) {
        this.mute(view.orb);
        this.mute(view.bombSurface);
        this.mute(view.bombFragments);
      }
      if (bomb.flight > 0) {
        // The throw curves down from the sampled two-hand release. Derive
        // its tangent from the same path, including the fading release offset.
        const previous = frameAt?.((state.cycleFrame ?? f) - Math.min(1, bomb.flight * 10));
        let axis = forward(actor.yaw).setY(-0.66).normalize();
        if (previous?.p.page === 28 && previous.bomb) {
          const from =
            previous.bomb.flight > 0
              ? this.bombCenter(previous, frameAt)
              : (this.view.akoRig?.sampleAuthored(state, [previous], () =>
                  this.bombCenter(previous, frameAt)
                )?.[0] ?? world(previous.bomb));
          if (from && center.distanceToSquared(from) > 1e-6) axis = unitAxis(from, center);
        }
        this.sprite('BloodLiquidTrail', center, s * 2.6, s * 1.12, (f % 12) / 12, 0.78, { axis });
        this.droplets(
          center.clone().addScaledVector(axis, -s * 0.64),
          axis,
          (f % 12) / 12,
          s * 0.73,
          8
        );
      } else this.collect(center, f, 2, p.cuts[2] - 8, s * 2.5 + 0.28);
    }
    if (p.page === 28 && form) {
      const [contact, burst] = p.attacks[0].ticks;
      if (f >= contact && f < burst) {
        const u = normalizedRange(f, contact, burst);
        const diameter = 3.5 * (legacyFormation ? 1 - 0.82 * ease(u) : 1);
        this.liquid(
          'contact',
          'BloodOrbBomb',
          world(form.center, (form.center.y ?? 0) + diameter * 0.5),
          yawRotation(actor.yaw),
          diameter,
          (f % 32) / 32
        );
      } else if (f >= burst && f < burst + 8) {
        const u = normalizedRange(f, burst, burst + 8);
        this.sprite(
          'BloodRupture',
          world(form.center, (form.center.y ?? 0) + 0.78),
          form.radius * 2.05,
          form.radius * 1.3,
          burstPhase(6 / 11, u),
          0.98 * (1 - u)
        );
      }
    }
  }
  get wickGlow() {
    const item = this.modelPools.get('Candelabrum')?.[0];
    if (!item?.container.visible) return 0;
    // No orphan flames when only the first flecks of metal have formed.
    return ease((this.blood.coverage(item) - 0.83) / 0.17);
  }
  canopyRelease(state, source) {
    const rig = this.view.akoRig,
      asset = this.assets.get('AkoParasol');
    if (!asset || !rig) return;
    const placement = rig.sampleAuthored(state, [source], () => this.parasolPlacement(source))?.[0];
    if (!placement) return;
    if (!this.canopySeeds) {
      const sampler = new ShapeProvider({ container: asset.scene.clone(true) }, false);
      this.canopySeeds = sampler.sample(90);
    }
    const { scale, heading, position } = placement;
    return this.canopySeeds.map((p) =>
      p.clone().multiplyScalar(scale).applyQuaternion(heading).add(position)
    );
  }
  parasolPlacement(state) {
    const { p, f, actor } = state;
    if (p.page !== 18 || f >= p.cuts[3] || state.akoHidden) return null;
    const rig = this.view.akoRig;
    const asset = this.assets.get('AkoParasol');
    if (!asset || !rig?.root.visible) return null;
    if (!this.parasolAnchor) {
      const { scene } = asset;
      const grip = scene.getObjectByName('SocketParasolGrip').getWorldPosition(v(0, 0, 0));
      const tip = scene.getObjectByName('SocketParasolAxis').getWorldPosition(v(0, 0, 0));
      this.parasolAnchor = {
        grip,
        axis: tip.sub(grip).normalize(),
        bounds: new T.Box3().setFromObject(scene),
      };
    }
    const { grip, axis, bounds } = this.parasolAnchor;
    const transition = ease(normalizedRange(f, p.attacks[0].frame - 8, p.attacks[0].frame + 5));
    const desired = v(0.44 - 0.14 * transition, 1, 0.1 - 0.2 * transition).normalize();
    const heading = yawRotation(actor.yaw).multiply(
      new T.Quaternion().setFromUnitVectors(axis, desired)
    );
    const scale = 1.04;
    const palm = rig.grip(1);
    // The palm translates through the flip, but a yaw-only canopy would
    // stay upright as the arm turns upside down. Rotate around the measured
    // grip; the same placement is used for rendering and the framing bounds.
    const elbow =
      rig.root.getObjectByName('mixamorigRightForeArm') ??
      rig.root.getObjectByName('mixamorig:RightForeArm');
    if (elbow) {
      const arm = palm.clone().sub(elbow.getWorldPosition(v(0, 0, 0)));
      const weight = ease(normalizedRange(f, p.attacks[0].frame, p.cuts[2] + 8));
      if (weight > 0 && arm.lengthSq() > 1e-6) {
        const from = axis.clone().applyQuaternion(heading);
        const turn = new T.Quaternion().setFromUnitVectors(from, arm.normalize());
        heading.premultiply(new T.Quaternion().slerp(turn, weight));
      }
    }
    const position = palm.clone().sub(grip.clone().multiplyScalar(scale).applyQuaternion(heading));
    const matrix = new T.Matrix4().compose(position, heading, v(scale, scale, scale));
    const opacity = legacyFormation ? 1 - ease(normalizedRange(f, p.cuts[3] - 4, p.cuts[3])) : 1;
    return { position, heading, scale, opacity, bounds: bounds.clone().applyMatrix4(matrix) };
  }
  paintParasol(placement) {
    if (!placement) return;
    const { position, heading, scale, opacity } = placement;
    const instance = this.liquid('palm.R', 'AkoParasol', position, heading, scale);
    if (!instance || !legacyFormation) return;
    instance.root.traverse((node) => {
      if (!node.material) return;
      for (const material of [].concat(node.material)) {
        if (!this.parasolMaterials.has(material)) {
          this.parasolMaterials.set(material, {
            opacity: material.opacity,
            transparent: material.transparent,
            depthWrite: material.depthWrite,
          });
        }
        const initial = this.parasolMaterials.get(material);
        const transparent = initial.transparent || opacity < 0.999;
        if (material.transparent !== transparent) {
          material.transparent = transparent;
          material.needsUpdate = true;
        }
        material.opacity = initial.opacity * opacity;
        material.depthWrite = initial.depthWrite && !transparent;
      }
    });
  }
  propsAndState(state) {
    const { p, f, actor, target, form, attack, mode } = state;
    const view = this.view;
    const orientation = yawRotation(actor.yaw);
    const start = at(actor, 0, 0.04, 0);
    if (p.page === 28 && (f < 7 || f > mode.end - 10)) {
      const initial = f < 7;
      const collapse = initial ? ease(f / 7) : 1 - ease((f - (mode.end - 10)) / 10);
      const center = initial && state.bomb ? world(state.bomb) : at(actor, 0, 1.7, 0.32);
      for (let i = 0; i < 4; i++) {
        const idle = this.orbStandby(state, i);
        this.liquid(
          'merge',
          'BloodOrbIdle',
          idle.lerp(center, collapse),
          orientation,
          0.196 * (legacyFormation ? 1 - 0.78 * collapse : 1),
          ((state.cycleFrame ?? f) % 32) / 32,
          { clock: state.cycleFrame ?? f, slot: i }
        );
      }
    }
    const blinkFog = blinkStaging(state)?.fog ?? [];
    for (const { point, phase, opacity, size } of blinkFog) {
      this.sprite(
        'BloodBlinkVeil',
        world(point, (point.y ?? 0) + 0.97),
        size * 0.92,
        size * 1.08,
        phase,
        0.78 * opacity
      );
    }
    if ([12, 13, 17].includes(p.page) && f >= 10 && f < 32) {
      this.sprite(
        'BloodBlinkVeil',
        at(actor, 0, 0.94, 0),
        2.05,
        2.2,
        normalizedRange(f, 10, 34),
        0.79
      );
    }
    if (p.move === 'blinkSuccess' && state.counter) {
      const { focus, projectile, part } = state.counter;
      const hit = p.attacks[0].frame;
      // The Studio membrane and its rupture share the counter focus.
      if (f < hit && !state.practice?.retainedEnemy) {
        this.collect(world(focus), f, p.cuts[1], hit, target.h * 0.86);
      } else if (
        f >= hit &&
        f < hit + 8 &&
        !this.used.has('BloodRupture') &&
        !state.practice?.retainedEnemy
      ) {
        // Direct play supplies the live pose without the sheet's impact list.
        const u = normalizedRange(f, hit, hit + 8);
        this.sprite(
          'BloodRupture',
          world(focus),
          1.7,
          1.7,
          burstPhase(0.46, u),
          0.9 * (1 - ease((u - 0.63) / 0.37))
        );
      }
      if (!legacyFormation && part === 'ranged' && f >= blinkShotFrame - 10 && f < blinkShotFrame) {
        const hand = view.akoRig?.grip(1) ?? this.rigHand(state, 1);
        const aim = world(target, (target.y ?? 0) + Math.min(1.4, target.h * 0.8));
        const axis = unitAxis(hand, aim);
        this.liquid(
          'palm.R',
          'BloodOrbThrown',
          this.orbitRig.cast(hand, axis, 0.18),
          beamAxis(axis),
          0.38,
          0.62,
          { age: f - blinkShotFrame, release: blinkShotFrame }
        );
      }
      if (part === 'ranged' && f >= blinkShotFrame && (projectile || f < blinkShotFrame + 8)) {
        const age = f - blinkShotFrame;
        const rig = view.akoRig;
        // The authored follow-up is the right-hand third pitch.
        // Sample that exact pose even when entering by a scrub or a seek.
        const shot = { ...state, f: blinkShotFrame };
        const palm =
          rig?.sampleAuthored(state, [shot], (playback) => playback.hand(1, true))[0] ??
          this.rigHand(state, 1);
        const aim = projectile?.target
          ? world(projectile.target)
          : world(target, (target.y ?? 0) + Math.min(1.4, target.h * 0.8));
        const axis = unitAxis(palm, aim);
        const origin = this.orbitRig.cast(palm, axis, 0.18);
        if (projectile && !state.counter.hit) {
          const center = world(projectile.point);
          if (projectile.launch) {
            const follow = normalizedRange(age, 0, Math.min(5, projectile.duration ?? 5));
            center.addScaledVector(origin.clone().sub(world(projectile.launch)), 1 - ease(follow));
          }
          this.liquid('flight', 'BloodOrbThrown', center, beamAxis(axis), 0.38, 0.62, {
            age,
            release: blinkShotFrame,
          });
          this.sprite(
            'BloodLiquidTrail',
            center.clone().addScaledVector(axis, -0.12),
            0.9,
            0.46,
            0.6,
            0.83,
            { axis }
          );
          view.attackEffects.glimmer.position.copy(center);
        }
        if (age < 8) {
          for (const item of this.spritePools.get('BloodSonicRing') ?? [])
            item.mesh.visible = false;
          this.paintSonicBoom({ origin, axis }, age);
        }
      }
      if (part === 'ranged' && state.counter.hit) {
        const impact = state.practice?.followHitAt ?? blinkShotFrame + 12;
        const u = normalizedRange(f, impact, impact + 6);
        const center = world(target, (target.y ?? 0) + Math.min(1.4, target.h * 0.8));
        this.sprite('BloodRupture', center, 1.4, 1.24, burstPhase(0.46, u), 0.91 * (1 - ease(u)));
        this.mute(view.attackEffects.glimmer);
      }
    }
    if (p.page === 16 && f >= 15 && f < 30)
      this.collect(view.akoRig?.grip(1) ?? this.rigHand(state, 1), f, 15, 30, 1.12);
    if (p.page === 20 && f >= 18 && f < 36) {
      const center =
        f < 34
          ? this.heartPoint
          : (view.akoRig?.grip(0) ?? this.rigHand(state, 0))
              .lerp(view.akoRig?.grip(1) ?? this.rigHand(state, 1), 0.5)
              .addScaledVector(forward(actor.yaw), 0.045);
      this.collect(center, f, 18, 30, 1.32);
      if (f >= 30)
        this.sprite(
          'BloodRupture',
          center,
          1.33,
          1.18,
          burstPhase(0.46, (f - 30) / 7),
          0.84 * (1 - ease((f - 33) / 3))
        );
    }
    if (p.page === 21 && f < 20)
      this.collect(view.akoRig?.grip(1) ?? this.rigHand(state, 1), f, 1, 19, 0.98);
    if (p.page === 25 && f < 10)
      this.collect(view.akoRig?.grip(1) ?? this.rigHand(state, 1), f, 0, 10, 0.66);
    if (p.page === 18 && f < 10)
      this.sprite('SwapEntry', start, 1.4, 2.06, f / 10, 0.78 * (1 - f / 12));
    if (state.swapped && state.swapAge < 10 && state.swapAge >= 1) {
      const u = (state.swapAge - 1) / 9;
      this.sprite('SwapEntry', world(state.incoming, 0.02), 0.89, 1.75, u, 0.68 * (1 - u));
    }
    if (view.prop.visible && p.page === 29) {
      const hand = view.akoRig?.grip(0) ?? this.rigHand(state, 0);
      const angle = view.prop.getWorldQuaternion(new T.Quaternion());
      const candle = this.liquid('palm.L', 'Candelabrum', hand, angle, 1);
      if (candle) {
        // Scale in the prop's own axes. Keep the gripped stem at the hand
        // and move the wick attachments with the reduced geometry.
        const dimensions = candle.bounds.getSize(v(0, 0, 0));
        const sizing = v(0.43, 0.39, 0.34);
        candle.container.scale.set(
          sizing.x / dimensions.x,
          sizing.y / dimensions.y,
          sizing.z / dimensions.z
        );
        candle.container.updateMatrixWorld(true);
        view.canvas.dataset.amplifierSize = sizing.toArray().join(',');
        const grip = candle.sockets.get('socketleftgrip');
        if (grip) {
          candle.container.position.add(hand.clone().sub(grip.getWorldPosition(v(0, 0, 0))));
          candle.container.updateMatrixWorld(true);
        }
        // The Studio pass adds delayed flame motion to these same sockets.
        if (!this.extra)
          for (const wick of ['socketwickl', 'socketwickc', 'socketwickr']) {
            const node = candle.sockets.get(wick);
            if (node)
              this.sprite(
                'CandleFlame',
                node.getWorldPosition(v(0, 0, 0)),
                0.12,
                0.155,
                (f % 12) / 12,
                0.83 * this.wickGlow
              );
          }
        this.mute(view.prop);
      }
    }
    if (p.page === 29 && f >= 70 && f < 150) {
      const u = normalizedRange(f, 70, 150);
      this.sprite('BloodAura', at(actor, 0, 1, 0), 3.26, 3.13, u, 0.72 * envelope(u, 0.3, 0.8));
      if (this.used.has('BloodAura')) this.mute(view.aura);
      if (f < 104)
        this.sprite(
          'BloodRupture',
          at(actor, 0, 0.93, 0),
          2,
          2,
          burstPhase(0.45, normalizedRange(f, 70, 103)),
          0.4
        );
    }
    if (p.page === 29 && f >= 12 && f < 40) this.collect(this.heartPoint, f, 17, 38, 0.28);
  }
  clawOffsets() {
    if (this.claws) return this.claws;
    const scene = this.assets.get('BloodClaws')?.scene;
    if (!scene) return null;
    this.claws = ['R', 'L'].map((side) => {
      const name = 'Claw_' + side;
      const attachment = scene.getObjectByName(name + '_ATTACH').position;
      const tips = Array.from({ length: clawFingerCount }, (_, i) =>
        scene
          .getObjectByName(name + '_TIP_' + (i + 1))
          .position.clone()
          .sub(attachment)
      );
      return { name, tips };
    });
    return this.claws;
  }
  mistPlane(index, position, rotation, width, height, opacity, clock) {
    let mesh = this.felineMist[index];
    if (!mesh) {
      mesh = new T.Mesh(new T.PlaneGeometry(), felineMistMaterial(index > 1));
      mesh.frustumCulled = false;
      mesh.renderOrder = 1;
      this.group.add(mesh);
      this.felineMist[index] = mesh;
    }
    mesh.position.copy(position);
    mesh.quaternion.copy(rotation);
    mesh.scale.set(width, height, 1);
    mesh.material.uniforms.strength.value = opacity * (index < 2 ? 0.54 : 0.86);
    mesh.material.uniforms.time.value = clock * 0.13;
    if (index === 0) this.sweeps.feline(position, rotation, width, height, opacity, clock);
    mesh.visible = true;
  }
  paintMistPaw(caster, hand, tip, index, size, opacity, frame, hit) {
    const { name, tips } = hand;
    const side = index === 0 ? 1 : -1;
    const shoulder = at(caster, side * 0.88, 2.37, 0.51);
    const handPoint = this.view.akoRig?.grip(1 - index);
    const arm = mistArm(caster, shoulder, tip, hand, handPoint, index, size, frame, hit);
    const { attach, rotation } = arm;
    const midpoint = shoulder.clone().lerp(attach, 0.5);
    const length = shoulder.distanceTo(attach);
    const axis = unitAxis(shoulder, attach);
    const lateral = axis.clone().cross(this.view.camera.position.clone().sub(midpoint)).normalize();
    const plane = new T.Quaternion().setFromRotationMatrix(
      new T.Matrix4().makeBasis(lateral, axis, lateral.clone().cross(axis))
    );
    this.mistPlane(index + 2, midpoint, plane, 1.33, length * 1.25 + 0.42, opacity, frame);
    const claws = this.model('BloodClaws', attach, rotation, size, 0, { index });
    if (!claws) return;
    for (const offset of this.claws)
      claws.root.getObjectByName(offset.name).visible = offset === hand;
    if (size > 0) bindPaw(claws, arm, name);
  }
  drawClawRibbon(index, points, opacity) {
    const curve = new T.CatmullRomCurve3(points);
    const camera = this.view.camera;
    const divisions = Math.max(2, (points.length - 1) * 2);
    const centerline = curve.getPoints(divisions);
    const positions = [],
      uvs = [],
      indices = [];
    for (const [i, point] of centerline.entries()) {
      const u = i / divisions;
      const tangent = centerline[Math.min(i + 1, divisions)]
        .clone()
        .sub(centerline[Math.max(0, i - 1)]);
      const side = tangent.cross(camera.position.clone().sub(point)).normalize();
      const halfWidth = 0.012 + 0.045 * Math.sin(u * Math.PI) ** 0.7;
      positions.push(
        ...point.clone().addScaledVector(side, -halfWidth),
        ...point.clone().addScaledVector(side, halfWidth)
      );
      uvs.push(u, 0, u, 1);
      if (i) {
        const p = i * 2;
        indices.push(p - 2, p - 1, p, p - 1, p + 1, p);
      }
    }
    let mesh = this.clawRibbons[index];
    if (!mesh) {
      mesh = new T.Mesh(new T.BufferGeometry(), clawRibbonMaterial());
      mesh.frustumCulled = false;
      mesh.renderOrder = 3;
      this.group.add(mesh);
      this.clawRibbons[index] = mesh;
    }
    updateGeometry(mesh, { positions, uv: uvs, indices });
    this.sweeps.scratch(centerline, index, opacity);
    mesh.material.uniforms.strength.value = opacity * 0.4;
    mesh.visible = true;
    return centerline;
  }
  paintClaws(state, frameAt) {
    const { p, f, actor } = state;
    const offsets = this.clawOffsets();
    if (!offsets) return;
    const strike = p.attacks[0].frame;
    const start = strike - 7,
      stop = strike + 2,
      fade = strike + 8;
    const origin = (state.cycleFrame ?? f) - f;
    const caster = f < start ? actor : (frameAt?.(origin + start)?.actor ?? actor);
    const setup = ease(normalizedRange(f, 5, start));
    const progress = normalizedRange(f, start, stop);
    const decay = 1 - ease(normalizedRange(f, stop, fade));
    const opacity = setup * decay;
    const body = at(caster, 0, 1.88, 0.6);
    this.mistPlane(0, body, yawRotation(caster.yaw), 3.85, 4.1, 0.93 * opacity, f);
    this.mistPlane(
      1,
      body.clone().addScaledVector(forward(caster.yaw), -0.31),
      this.view.camera.quaternion,
      3.67,
      4.0,
      0.25 * opacity,
      f + 5
    );
    this.used.add('FelineMist');
    this.mute(this.view.orb);
    const original = this.view.attackEffects.impactNodes.mist;
    this.mute(original?.strokes);
    this.mute(original?.ribbons);
    for (const flare of original?.flares ?? []) this.mute(flare);
    for (const [i, hand] of offsets.entries()) {
      const side = i === 0 ? 1 : -1;
      const tip = at(caster, 0.55 * side, 1.62, 0.78)
        .lerp(mistScratch(caster, side, progress), setup)
        .addScaledVector(forward(caster.yaw), -clawMistGap);
      this.paintMistPaw(
        caster,
        hand,
        tip,
        i,
        legacyFormation ? 0.54 * opacity : 0.54,
        opacity,
        f,
        strike
      );
    }
    if (progress <= 0 || decay <= 0) return;
    const samples = Math.max(2, Math.ceil(progress * 25));
    for (let i = 0; i < 2 * clawFingerCount; i++) {
      const side = i < clawFingerCount ? 1 : -1;
      const points = Array.from({ length: samples + 1 }, (_, j) =>
        mistScratch(caster, side, (progress * j) / samples, i % clawFingerCount)
      );
      const line = this.drawClawRibbon(i, points, 0.96 * decay);
      this.clawLines[i] = line;
      this.view.attackEffects.path(i, line, 0.96 * decay, 0xb62b42, line);
      this.mute(this.view.attackEffects.paths[i]);
    }
  }
  heavyOpacity(instance, opacity) {
    if (!instance) return;
    if (!instance.fadeMaterials) {
      instance.fadeMaterials = new Map();
      instance.root.traverse((node) => {
        if (!node.material) return;
        for (const mat of [].concat(node.material)) {
          instance.fadeMaterials.set(mat, {
            opacity: mat.opacity,
            transparent: mat.transparent,
            depthWrite: mat.depthWrite,
          });
        }
      });
    }
    for (const [mat, initial] of instance.fadeMaterials) {
      const transparent = opacity < 1 || initial.transparent;
      if (mat.transparent !== transparent) {
        mat.transparent = transparent;
        mat.needsUpdate = true;
      }
      mat.opacity = initial.opacity * opacity;
      mat.depthWrite = opacity < 1 ? false : initial.depthWrite;
    }
  }
  heavy(state, frameAt) {
    const { p, f, actor, attack, form, mode, boulder } = state;
    const view = this.view;
    const heading = forward(actor.yaw);
    const q = yawRotation(actor.yaw);
    if (p.page === 30) {
      if (f >= 5 && f < p.cuts[2]) {
        this.paintClaws(state, frameAt);
      }
      if (boulder) {
        const center = world(boulder);
        const rock = this.model('Boulder', center, yawRotation(boulder.yaw), 1);
        if (rock) {
          rock.rig.deform.rotation.x = boulder.roll;
          this.align(rock, rock.bounds.getCenter(v(0, 0, 0)), center);
          const contact = 1 - ease(boulder.lift / 0.32);
          if (contact) {
            const bounds = new T.Box3().setFromObject(rock.container);
            const liftFromGround = boulder.lift - bounds.min.y;
            rock.container.position.y += Math.max(liftFromGround * contact, -bounds.min.y);
            rock.container.updateMatrixWorld(true);
          }
          this.mute(view.boulder);
          this.mute(view.attackEffects.stone);
          view.attackEffects.paths[0].visible = false;
        }
        const release = p.attacks[1].frame - boulderFlightFrames;
        if (mode.n > 1 && f < release + 5) {
          const loose = f >= release;
          const bind = p.attacks[0].cancel;
          const lift = release - boulderLiftFrames;
          const unwind = normalizedRange(f, release, release + 5);
          const u = loose ? 0.64 + unwind * 0.36 : normalizedRange(f, bind, lift) * 0.64;
          const from = view.akoRig?.grip(0) ?? this.rigHand(state, 0),
            end = center.clone();
          const prior = loose ? frameAt?.((state.cycleFrame ?? f) - f + release)?.boulder : null;
          if (prior) {
            const base = world(prior);
            this.scatter(base, Math.atan2(base.x - from.x, base.z - from.z), unwind, 1.5);
            // Let the free coil finish the outward gesture before recoiling.
            const next = frameAt?.((state.cycleFrame ?? f) - f + release + 1)?.boulder;
            if (next) base.addScaledVector(world(next).sub(base), 1.6 * Math.sin(Math.PI * unwind));
            end.copy(base).lerp(from, ease(unwind * unwind));
          }
          if (rock && !loose)
            end.copy(new T.Box3().setFromObject(rock.container).getCenter(v(0, 0, 0)));
          // The uncoiled mesh extends past Socket.Target. Feed it out from the sleeve
          // before closing both coils, then retract the free end after release.
          if (f < lift) end.lerp(from, 1 - ease(normalizedRange(f, bind - 1, lift - 2)));
          const vine = this.model(
            'ThornTether',
            from,
            q,
            1,
            u,
            { release },
            { from, end, unwind, wrap: ease(u / 0.52) * (1 - ease(unwind)) }
          );
          if (vine) {
            if (!vine.tendrilRig) {
              const wrap = ease(u / 0.52) * (1 - ease(unwind));
              const verticalScale = 0.42 + 1.04 * wrap;
              const reach = end
                .clone()
                .sub(from)
                .addScaledVector(up, -0.2 * verticalScale)
                .multiplyScalar(1 / 1.84);
              const depth = reach
                .clone()
                .cross(up)
                .normalize()
                .multiplyScalar(0.4 + 1.28 * wrap);
              const base = from.clone().addScaledVector(up, -0.15 * verticalScale);
              vine.container.matrixAutoUpdate = false;
              vine.container.matrix
                .makeBasis(reach, up.clone().multiplyScalar(verticalScale), depth)
                .setPosition(base);
              vine.container.updateMatrixWorld(true);
            }
            const line = [from, end];
            view.attackEffects.path(
              0,
              line,
              loose ? 0.64 * (1 - ease((f - release) / 5)) : 0.66,
              0xaf3a52,
              line
            );
            this.mute(view.attackEffects.paths[0]);
          }
        }
      }
    }
    if (p.page === 31) {
      const start = p.attacks[0].frame;
      const wrist = view.akoRig?.grip(1) ?? this.rigHand(state, 1);
      this.collect(wrist, f, 9, start, 1.3);
      const active = form?.type === 'drill' && form.active;
      const charging = f >= 9 && f < start;
      const geometry = active
        ? form
        : charging
          ? frameAt?.((state.cycleFrame ?? f) - f + start)?.form
          : null;
      if (geometry?.type === 'drill') {
        const growth = active ? 1 : ease(normalizedRange(f, 9, start));
        const fade = 1 - ease(normalizedRange(f, p.attacks[0].cancel, p.attacks[0].cancel + 10));
        const turn = active ? 0 : actor.yaw - geometry.caster.yaw;
        const axis = world(geometry.axis).applyAxisAngle(up, turn).normalize();
        const center = active
          ? world(geometry.center)
          : world(geometry.center)
              .sub(world(geometry.caster))
              .applyAxisAngle(up, turn)
              .add(world(actor));
        const bounds = drillEnvelope(geometry);
        const size = legacyFormation ? Math.max(0.03, growth) : 1;
        if (charging) {
          // During the wind-up the rear of the cone rides just above the right
          // arm. Finish on the authored launch axis as the palm thrusts forward.
          const handTail = drillLift(wrist, actor, axis, normalizedRange(f, 9, start), growth);
          const held = handTail.addScaledVector(axis, geometry.depth * 0.5 * size);
          center.lerp(held, 1 - ease(normalizedRange(f, start - 9, start)));
        }
        // Charge and flight share angular velocity at release. The four
        // contacts modulate the light only, never the spin or travel.
        const charge = normalizedRange(f, 9, start);
        const spinTime = charging
          ? 0.5 * (start - 9) * charge * charge
          : 0.5 * (start - 9) + f - start;
        const roll = spinTime * 0.65;
        const coilPhase = (spinTime + start - 0.5 * (start - 9)) * 0.74;
        this.drillCoilPhase = coilPhase;
        const drillRotation = new T.Quaternion().setFromUnitVectors(up, axis);
        const body = this.model('BloodDrill', center, drillRotation, 1);
        if (body) {
          const shape = body.bounds.getSize(v(0, 0, 0));
          body.container.scale
            .set(
              (geometry.radius * 1.45) / shape.x,
              geometry.depth / shape.y,
              (geometry.radius * 1.45) / shape.z
            )
            .multiplyScalar(size);
          // The authored spin axis runs through the two markers. The asymmetric
          // helix makes the bounding-box midpoint wobble as the drill rotates.
          const head = body.root.getObjectByName('BloodDrill_TIP');
          const tail = body.root.getObjectByName('BloodDrill_LAUNCH');
          const pivot =
            head && tail
              ? head.position.clone().lerp(tail.position, 0.5)
              : body.bounds.getCenter(v(0, 0, 0));
          this.align(body, pivot, center);
          rotor(body, pivot, roll);
          if (legacyFormation) this.heavyOpacity(body, fade);
          this.mute(view.drill);
        }
        const tip = center.clone().addScaledVector(axis, geometry.depth * 0.5 * size);
        const spiralSize = v(
          bounds.depth / 1.555,
          bounds.radius / 0.956,
          bounds.radius / 0.956
        ).multiplyScalar(size);
        // Match drillSpiral's world-space helix without adding a second,
        // independently looping rotation from the asset.
        const tangent = up.clone().cross(axis).normalize();
        const normal = axis.clone().cross(tangent);
        const spiralRotation = new T.Quaternion().setFromRotationMatrix(
          new T.Matrix4().makeBasis(axis, tangent, normal)
        );
        const wrap = this.model('DrillSpiral', tip, spiralRotation, spiralSize, 0);
        if (wrap) {
          const socket = wrap.sockets.get('socketdrilltip');
          rotor(
            wrap,
            socket ? wrap.container.worldToLocal(socket.getWorldPosition(v(0, 0, 0))) : zero,
            -coilPhase,
            'x'
          );
          if (socket) {
            wrap.container.position.add(tip.clone().sub(socket.getWorldPosition(v(0, 0, 0))));
            wrap.container.updateMatrixWorld(true);
          }
          if (legacyFormation) this.heavyOpacity(wrap, fade);
          this.mute(view.drillAura);
          this.mute(view.attackEffects.drillRibbon);
          this.mute(view.attackEffects.paths[0]);
          if (charging) {
            const strand = Array.from({ length: 28 }, (_, i) => {
              const t = i / 27,
                angle = t * 5 * Math.PI - coilPhase;
              const radius = geometry.radius * (1 - t) * growth;
              return center
                .clone()
                .addScaledVector(axis, geometry.depth * (t - 0.5) * size)
                .addScaledVector(tangent, Math.cos(angle) * radius)
                .addScaledVector(normal, Math.sin(angle) * radius);
            });
            view.attackEffects.path(0, strand, 0.24 + 0.6 * growth, 0xb62b42, strand);
          } else this.mute(view.attackEffects.paths[1]);
        }
      }
      const cross = p.attacks[1];
      if (mode.n > 1 && f >= p.cuts[2] && f < cross.cancel) {
        // The strip texture grows from its bottom edge. In the floor plane
        // its local +Y must point forward, toward the two slash tracks.
        const trail = normalizedRange(f, p.cuts[2], cross.frame);
        this.sprite(
          'BloodFloorLink',
          at(actor, 0, 0.038, 0.09),
          2.34,
          5.45,
          trail,
          0.94 * (1 - ease(normalizedRange(f, cross.cancel - 4, cross.cancel))),
          { floor: true, yaw: Math.PI + actor.yaw }
        );
        const tick = cross.ticks.findLast((value) => value <= f);
        if (tick !== undefined && f < tick + 8) {
          const age = f - tick;
          if (age < 5) this.scatter(at(actor, 0, 0.22, 4.5), actor.yaw, age / 5, 1.15);
          for (const line of view.attackEffects.paths.slice(0, 3)) this.mute(line);
        }
      }
    }
  }
  roses(state) {
    const { p, f, actor } = state;
    if (p.page !== 32 && p.page !== 33) return;
    const outro = p.page === 33;
    const beats = p.attacks[0].ticks ?? [p.attacks[0].frame];
    const ratio = outro ? normalizedRange(f, 15, 60) : normalizedRange(f, 0, 35);
    const growth = (p.page === 32 && f < 34) || (p.page === 33 && f >= 15 && f < 59);
    const rig = this.view.akoRig;
    if (outro && f < 24) {
      const phase = normalizedRange(f, 0, 24);
      this.sprite(
        'BloodAura',
        at(actor, 0, 0.82, 0.06),
        2.9,
        1.76,
        phase,
        0.35 * envelope(phase, 0.18, 0.62)
      );
    }
    if (growth) {
      const root = at(actor, 0, 0.019, 0);
      // Follow the torso turn from the animated shoulder line. Keep the
      // foot centre and the animation's intrinsic winding independent.
      const angle = yawRotation(actor.yaw);
      let beat = 0;
      if (outro) {
        const left =
          rig?.root.getObjectByName('mixamorigLeftArm') ??
          rig?.root.getObjectByName('mixamorig:LeftArm');
        const right =
          rig?.root.getObjectByName('mixamorigRightArm') ??
          rig?.root.getObjectByName('mixamorig:RightArm');
        if (left && right) {
          const shoulder = left
            .getWorldPosition(v(0, 0, 0))
            .sub(right.getWorldPosition(v(0, 0, 0)));
          angle.setFromAxisAngle(up, Math.atan2(-shoulder.z, shoulder.x));
        }
        this.departureAngle = 2 * Math.atan2(angle.y, angle.w);
        for (const hit of beats) beat = Math.max(beat, 1 - ease(Math.abs(f - hit) / 3));
      }
      const size = outro ? 1.04 + 0.12 * beat : 0.84;
      const spiral = this.model('RoseThornSpiral', root, angle, size, ratio);
      if (spiral) twistVines(spiral, f, beats, outro);
      const sockets = spiral ? [...spiral.sockets.values()] : [];
      for (const [order, index] of [1, 4, 7, 10, 13].entries()) {
        const start = 0.14 + order * 0.13;
        const open = ease(normalizedRange(ratio, start, start + 0.21));
        if (!sockets[index] || open <= 0) continue;
        const atBlossom = sockets[index].getWorldPosition(v(0, 0, 0));
        const rose = this.model(
          'BloodRose',
          atBlossom,
          angle.clone().multiply(yawRotation(index)),
          (legacyFormation ? 0.1 + 0.68 * open : 0.78) * size,
          open,
          { index, start: outro ? 15 + 45 * start : 35 * start }
        );
        blossom(rose, atBlossom, open, 0.11 * Math.sin(index + ratio * 4), -0.19 * beat);
      }
      this.sprite(
        'BloodAura',
        at(actor, 0, 0.82, 0),
        3.48,
        2.38,
        ratio,
        0.72 * envelope(ratio, 0.26, 0.82),
        { order: 1 }
      );
      if (outro && beat > 0) {
        this.sprite(
          'BloodAura',
          at(actor, 0, 0.96, 0),
          3.55 + 0.42 * beat,
          2.12,
          0.48 + 0.21 * beat,
          0.43 * beat,
          { order: 1 }
        );
      }
    }
    if (p.page === 32 && f >= 33 && f < 49) {
      const u = normalizedRange(f, 33, 49);
      const reach = state.form?.radius ?? p.attacks[0].radius;
      this.sprite(
        'BloodBloom',
        at(actor, 0, 1.05, 0),
        reach * 1.65,
        reach * 1.02,
        burstPhase(6 / 11, u),
        0.94 * (1 - ease((u - 0.53) / 0.47))
      );
    }
    if (p.page === 32 && f >= 56 && !state.done) {
      const hand = rig?.grip(0) ?? this.rigHand(state, 0);
      const rose = this.model('BloodRose', hand, yawRotation(actor.yaw), 0.83, 0);
      handRose(rose, hand, rig, f);
    }
    if (p.page === 33 && f >= 82 && f < 100) {
      this.sprite(
        'BloodFade',
        at(actor, 0, 1.07, 0),
        2.21,
        2.31,
        normalizedRange(f, 82, 100),
        0.65 * (state.outroAlpha ?? 1)
      );
    }
  }
  presentation(state) {
    return this.layers.presentation(state);
  }
  paint(state, impacts, frameAt, parasol) {
    this.view.canvas.dataset.skillTake = '';
    this.layers.begin(state);
    this.frame = state.f;
    this.begin();
    this.blood.begin(state);
    const special = state.imported && state.imported.kind !== 'ranged';
    if (!special) this.paintParasol(parasol);
    this.view.meleeActive = !!state.meleeTake;
    if (state.p.page !== 29 && !state.meleeTake) this.impacts(state, impacts, frameAt);
    if (!special) this.swordAndHeart(state, impacts, frameAt);
    this.melee.release(this, state, frameAt);
    if (!special) this.ranged(state, frameAt);
    if ([19, 26].includes(state.p.page) && this.assets.has('BloodMuzzleFlash')) {
      const old = this.view.attackEffects.impactNodes.launch;
      if (old) {
        this.mute(old.strokes);
        this.mute(old.ribbons);
        for (const flare of old.flares) this.mute(flare);
      }
      if (state.p.page === 19 && state.form?.active) this.mute(this.view.attackEffects.paths[0]);
    }
    if (!special) this.propsAndState(state);
    if (!special) this.heavy(state, frameAt);
    if (!special) this.roses(state);
    this.blood.finish(this.view, frameAt, this.assets.get('BloodSword'), (event, source) => {
      if (event.anchor === 'canopy') return this.canopyRelease(state, source);
      if (event.anchor === 'paw') {
        const caster =
          frameAt?.((state.cycleFrame ?? state.f) - state.f + source.p.attacks[0].frame - 7)
            ?.actor ?? source.actor;
        return mistScratch(caster, event.id === 'paw-0' ? 1 : -1, 1).addScaledVector(
          forward(caster.yaw),
          -clawMistGap
        );
      }
      if (event.anchor === 'lash') return this.melee.lash(this, state, frameAt, source)?.point;
      if (event.anchor === 'boulder') return source.boulder && world(source.boulder);
      if (event.anchor === 'stem') return at(source.actor, 0, 0.85, 0);
      if (event.anchor === 'center') return source.form?.center && world(source.form.center, 1.4);
      if (event.anchor === 'drill') return source.form?.center && world(source.form.center);
    });
    this.light.paint(this, state, impacts);
    this.hitLight.paint(this, state);
    paintBlinkBreak(this, state);
    if (!special && !state.meleeTake) this.studioMelee?.paint(this, state, frameAt);
    if (!special && !state.meleeTake) this.extra?.paint(this, state, impacts, frameAt);
    this.layers.draw(state, frameAt);
    if (state.imported)
      this.used.add((state.imported.kind === 'sk6' ? 'v68/' : 'v67/') + state.imported.kind);
    this.view.canvas.dataset.attackTake = state.imported ? JSON.stringify(state.imported) : '';
    const { dataset } = this.view.canvas;
    const activeSword = this.modelPools.get('BloodSword')?.find((o) => o.container.visible);
    if (activeSword && this.view.akoRig) {
      const tip = activeSword.sockets.get('bloodswordtip')?.getWorldPosition(v(0, 0, 0));
      const trails = this.melee.pool.filter((o) => o.visible).map((o) => o.userData);
      const newest = trails.at(-1);
      dataset.jointFX = JSON.stringify(
        {
          grip: this.view.akoRig.grip(1).toArray(),
          base: activeSword.container.position.toArray(),
          tip: tip?.toArray(),
          flow: newest?.flow,
          trail: newest?.end === state.f && tip ? tip.distanceTo(v(...newest.tip)) : null,
        },
        (_, x) => (typeof x === 'number' ? +x.toFixed(5) : x)
      );
    }
    dataset.akoRigVisible = String(Boolean(this.view.akoRig?.root.visible));
    dataset.visualAssets = [...this.used].sort().join(',');
    dataset.tripoFx = String(
      this.group.children.filter(
        (n) =>
          n.visible &&
          (n.name.startsWith('AkoFX/') ||
            n.name.startsWith('Flow/') ||
            n.children[0]?.name.startsWith('Tripo_'))
      ).length
    );
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.layers.dispose();
    this.blood.dispose();
    this.light.dispose();
    this.blinkBreak?.dispose();
    this.hitLight.dispose();
    for (const material of this.muted) material.visible = true;
    this.particles.dispose();
    this.sweeps.dispose();
    this.melee.dispose();
    this.studioMelee?.dispose();
    this.extra?.dispose();
    for (const pool of this.modelPools.values())
      for (const item of pool) {
        disposeTendril(item);
        item.dispose();
      }
    for (const pool of this.spritePools.values()) for (const item of pool) item.dispose();
    for (const band of this.sonicBands) band.material.dispose();
    for (const mesh of [...this.ribbonPool, ...this.clawRibbons, ...this.felineMist]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.group.removeFromParent();
    this.releaseAssets?.();
  }
}

export async function attachIntegratedEffects(
  view,
  scope,
  isCurrent,
  provider = effectResources,
  prepared
) {
  const pages =
    scope?.effectPages ?? (scope === 8 ? Array.from({ length: 16 }, (_, i) => 18 + i) : [scope]);
  let bundle;
  try {
    bundle = prepared ?? (await prepareEffects(scope, provider));
  } catch (err) {
    if (!isCurrent()) return false;
    view.canvas.dataset.effectAssetsMissing = err.missing?.join(',') ?? '';
    throw err;
  }
  if (!isCurrent() || !(await requireRig(view, isCurrent))) return false;
  const data = view.canvas.dataset;
  data.effectAssetsReady = String(bundle.assets.size);
  data.effectAssetsMissing = '';
  const release = prepared ? null : bundle.retain();
  let fx;
  try {
    fx = new IntegratedEffects(
      view,
      bundle.assets,
      bundle.melee,
      bundle.studio,
      bundle.instantiate
    );
    fx.releaseAssets = release;
    view.integratedEffects = fx;
    {
      const ok = await fx.layers.open(
        effectLayers(provider),
        { view, fx, pages, sources: bundle, provider, scope },
        isCurrent
      );
      if (!ok) {
        fx.dispose();
        return false;
      }
    }
    return true;
  } catch (error) {
    if (fx) fx.dispose();
    else release?.();
    throw error;
  }
}
