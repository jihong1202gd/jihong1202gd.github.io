import { traitsOf } from '/docs/ako/actions.68a332502da2f5af.js';
import { paintBlinkBreak } from '/docs/ako/fx/blink-impact.3403c8da40561e18.js';
import { EffectGroup } from '/docs/ako/runtime/effect-group.1b9149d44190bfc8.js';
import { requireRig } from '/docs/ako/runtime/rig-barrier.e6dfd1b820d750f1.js';
import { prepareEffects } from '/docs/ako/runtime/effect-sources.4618819ec7d8a68f.js';
import { EffectLayers } from '/docs/ako/runtime/effect-layers.6af3ac8d2d4f6c13.js';
import { effectLayers } from '/docs/ako/fx/registry.612cee265b4f78d7.js';
import { updateGeometry } from '/docs/ako/runtime/geometry-stream.ed8b2117bf18b8a9.js';
import { PropRig } from '/docs/ako/prop-rig.aeb8a1c02b58b231.js';
import { EffectCatalog } from '/docs/ako/effect-catalog.ef6c4043187fbeb6.js';
import { assetKind } from '/docs/ako/asset-library.5637fbac6f498b36.js';
import { legacyFormation } from '/docs/ako/runtime/formation-options.46ce6e19c1281cbd.js';
import { sources } from '/docs/ako/runtime/asset-store.ac747bd79abd8ebf.js';
import { BloodPresenter } from '/docs/ako/blood-formation.febe53163b31f476.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { clamp, ease } from '/docs/ako/geometry.4f7b3270e328f928.js';
import { instantiateModel, loadModel, loadTexture } from '/docs/ako/integrated-assets.76636ebc82be3cf4.js';
import { loadForms } from '/docs/ako/tripo-forms.b158f8983d6e1e4a.js';
import { BattleLight } from '/docs/ako/scene-light.d55c950f419bec2a.js';
import { HitLight } from '/docs/ako/hit-light.1964ee4c533bd701.js';
import { ParticleForms } from '/docs/ako/particle-forms.6d507188ac124fd1.js';
import { fitTendril, disposeTendril } from '/docs/ako/tendril-forms.df925484590cba9d.js';
import { ShapeSweeps } from '/docs/ako/shape-sweeps.30d19a1efae9488f.js';
import { MeleeTrails } from '/docs/ako/melee-trails.7754c5369322ac62.js';
import { loadMeleeForms, StudioMelee } from '/docs/ako/tripo-melee.41e1228e9a491440.js';
import { loadStudio, StudioFX } from '/docs/ako/studio-fx.3070d33f1ccb5dd2.js';
import { up, xAxis, zAxis, v, world, forward, at, normalizedRange, envelope, clawMistGap, mistScratch } from '/docs/ako/effects/space.c792ccbbfc0af24f.js';
import { BladeEffects } from '/docs/ako/effects/blade.75ead5b66a190984.js';
import { OrbEffects } from '/docs/ako/effects/orbs.7985f225acf08d30.js';
import { PropEffects } from '/docs/ako/effects/props.7a76c430d70557a3.js';
import { EnhancedEffects } from '/docs/ako/effects/enhanced.6de4f4258c276af7.js';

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
    this.blade = new BladeEffects(this);
    this.orbs = new OrbEffects(this);
    this.props = new PropEffects(this);
    this.enhanced = new EnhancedEffects(this);
    this.roles = [this.blade, this.orbs, this.props, this.enhanced];
    this.muted = new Set();
    view.scene.add(this.group);
  }
  begin() {
    for (const role of this.roles) role.begin?.();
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
    if (!special) this.props.parasol(parasol);
    this.view.meleeActive = !!state.meleeTake;
    if (state.p.actionId !== 'liberation' && !state.meleeTake) this.blade.impacts(state, impacts, frameAt);
    if (!special) this.blade.paint(state, impacts, frameAt);
    this.melee.release(this, state, frameAt);
    if (!special) this.orbs.paint(state, frameAt);
    if (traitsOf(state.p.actionId).flashesMuzzle && this.assets.has('BloodMuzzleFlash')) {
      const old = this.view.attackEffects.impactNodes.launch;
      if (old) {
        this.mute(old.strokes);
        this.mute(old.ribbons);
        for (const flare of old.flares) this.mute(flare);
      }
      if (state.p.actionId === 'resonance' && state.form?.active) this.mute(this.view.attackEffects.paths[0]);
    }
    if (!special) this.props.paint(state);
    if (!special) this.enhanced.heavy(state, frameAt);
    if (!special) this.enhanced.roses(state);
    this.blood.finish(this.view, frameAt, this.assets.get('BloodSword'), (event, source) => {
      if (event.anchor === 'canopy') return this.props.canopyRelease(state, source);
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
    for (const role of this.roles) role.dispose?.();
    for (const mesh of this.ribbonPool) {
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
