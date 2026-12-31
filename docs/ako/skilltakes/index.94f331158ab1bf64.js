import { EffectGroup } from '/docs/ako/runtime/effect-group.1b9149d44190bfc8.js';
import { localMesh, releaseLocal } from '/docs/ako/runtime/owned-visuals.311a35030215a51a.js';
// Each view owns its instances. The common library owns decoded meshes.
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { release } from '/docs/ako/fx/blood-fx.d44dcf729781ef57.js';
import { trayBlood, lamp } from '/docs/ako/skilltakes/lib-stage.62e98c97a9541805.js';

const definitions = [
  [
    18,
    'sk2',
    ['AkoParasol'],
    () =>
      Promise.all([
        import('/docs/ako/skilltakes/sk2-fx.980ff801dd45d278.js'),
        import('/docs/ako/skilltakes/sk2-track.0f6981369f377f57.js'),
      ]),
  ],
  [
    19,
    'sk1',
    ['BloodOrbPressure', 'BloodBeam'],
    () =>
      Promise.all([
        import('/docs/ako/skilltakes/sk1-fx.c7859e7f1d252bdb.js'),
        import('/docs/ako/skilltakes/sk1-track.fb1eb55e758059a9.js'),
      ]),
  ],
  [
    20,
    'sk5',
    ['BloodOrbIdle'],
    () =>
      Promise.all([
        import('/docs/ako/skilltakes/sk5-fx.958a2e8cb8e823d1.js'),
        import('/docs/ako/skilltakes/sk5-track.7a4db23e2d3ead9f.js'),
      ]),
  ],
  [
    29,
    'lib',
    ['Candelabrum'],
    () =>
      Promise.all([
        import('/docs/ako/skilltakes/lib-fx.1fa4b7682c57c1f0.js'),
        import('/docs/ako/skilltakes/lib-track.a29d1d27787fc37c.js'),
      ]),
  ],
  [
    33,
    'sk3',
    ['BloodRose'],
    () =>
      Promise.all([
        import('/docs/ako/skilltakes/sk3-fx.55bd964200bce94d.js'),
        import('/docs/ako/skilltakes/sk3-track.44bd3289b23aa928.js'),
      ]),
  ],
];
const V = () => new T.Vector3();
const curve = (data) => {
  const index = (f) =>
    Math.max(0, Math.min((data.end - data.start) / data.step, (f - data.start) / data.step));
  const number = (a, f) => {
    const t = index(f),
      i = t | 0;
    return T.MathUtils.lerp(a[i], a[Math.ceil(t)], t - i);
  };
  return {
    at(f, k) {
      const t = index(f),
        i = t | 0,
        a = data.keep[k];
      return V()
        .fromArray(a[i])
        .lerp(V().fromArray(a[Math.ceil(t)]), t - i);
    },
    yaw: (f) => number(data.yaw, f),
    fire: (f) => number(data.fire, f),
    matrix(f) {
      const t = index(f),
        i = t | 0,
        a = data.matrix,
        m = new T.Matrix4().fromArray(a[i]);
      if (i === t) return m;
      const x = V(),
        y = V(),
        p = new T.Quaternion(),
        q = new T.Quaternion(),
        u = V(),
        v = V();
      m.decompose(x, p, u);
      m.fromArray(a[i + 1]).decompose(y, q, v);
      return m.compose(x.lerp(y, t - i), p.slerp(q, t - i), u.lerp(v, t - i));
    },
  };
};
const fade = new WeakMap();
function opacity(obj, value) {
  obj.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) {
      if (!fade.has(m))
        fade.set(m, { alpha: m.opacity, transparent: m.transparent, depth: m.depthWrite });
      const info = fade.get(m),
        blend = value < 0.999 || info.transparent;
      if (m.transparent !== blend) {
        m.transparent = blend;
        m.needsUpdate = true;
      }
      m.opacity = info.alpha * value;
      m.depthWrite = value < 0.999 ? false : info.depth;
    }
  });
}
export async function attachSkills(view, fx) {
  const layers = new Map(),
    stages = [],
    owned = [],
    bones = new Map(),
    inverse = new T.Matrix4();
  const direction = new T.Quaternion(),
    local = new T.PerspectiveCamera(),
    camera = view.camera;
  const chosen = (fx.definitions ?? definitions).filter(([page]) => fx.skillPages.includes(page));
  let projection,
    isDisposed = false;
  const releaseProjection = () => {
    if (!projection) return;
    Object.assign(camera, projection);
    camera.updateProjectionMatrix();
    projection = null;
  };
  function dispose() {
    if (isDisposed) return;
    isDisposed = true;
    releaseProjection();
    for (const { art } of layers.values()) release(art.group);
    for (const root of stages) releaseLocal(root);
    for (const model of owned) model.dispose();
    const buffers = new Set(),
      materials = new Set();
    for (const root of stages) {
      root.removeFromParent();
      root.traverse((o) => {
        if (o.isInstancedMesh) o.dispose();
        if (o.geometry && !o.isInstancedMesh) buffers.add(o.geometry);
        if (o.material) for (const m of [].concat(o.material)) materials.add(m);
      });
    }
    for (const buffer of buffers) buffer.dispose();
    for (const material of materials) material.dispose();
    layers.clear();
  }
  try {
    const ids = [...new Set(chosen.flatMap((t) => t[2]))];
    const modules = await Promise.all(chosen.map((t) => t[3]()));
    const topProps = [];
    const instance = (name) => {
      if (!ids.includes(name)) throw Error('Undeclared skill model ' + name);
      const model = fx.instance(name);
      owned.push(model);
      if (name === 'AkoParasol' || name === 'BloodOrbIdle')
        topProps.push({ kind: name, container: model.container, sockets: model.sockets });
      return model;
    };
    view.akoRig.model.traverse((b) => {
      if (b.isBone) bones.set(b.name.toLowerCase().replace(/[^a-z0-9]/g, ''), b);
    });
    const bone = (n) => bones.get('mixamorig' + n.toLowerCase());
    const a = { bones: {} };
    for (const n of [
      'RightHand',
      'RightHandPinky1',
      'RightHandIndex1',
      'RightHandMiddle1',
      'RightHandMiddle2',
    ])
      a.bones[n] = { getWorldPosition: (v) => bone(n).getWorldPosition(v).applyMatrix4(inverse) };
    for (const [i, [page, key]] of chosen.entries()) {
      const [mod, { default: data }] = modules[i],
        path = curve(data);
      const root = new EffectGroup();
      stages.push(root);
      root.name = 'Take/' + key;
      root.visible = false;
      root.userData.instance = instance;
      root.userData.available = (name) => ids.includes(name);
      root.userData.stages = new Set(fx.skillPages);
      const art = await mod.makeFx(root, path, {}, a);
      const layer = { root, art, path, data, topProps };
      layers.set(key, layer);
      if (key === 'lib') {
        const obj = instance('Candelabrum'),
          candle = obj.container,
          bowl = localMesh(root, trayBlood());
        root.add(candle);
        candle.add(bowl);
        candle.matrixAutoUpdate = false;
        Object.assign(layer, { candle, bowl, dimensions: obj.bounds.getSize(V()) });
      }
    }
    view.scene.add(...stages);
  } catch (e) {
    dispose();
    throw e;
  }
  const hip = bones.get('mixamorighips');
  return {
    restore: releaseProjection,
    dispose,
    draw(s) {
      for (const stage of stages) stage.visible = false;
      const take = s.imported,
        layer = layers.get(take?.kind);
      if (!layer || s.akoHidden) return;
      const { root, art, path, data, candle, bowl } = layer,
        f = take.takeFrame;
      const height = Math.max(1, view.canvas.height || 380);
      const top = view.akoRig.top;
      if (top) top.props = layer.topProps;
      // Copy only the principal strokes of a skill. The scene supplies its own
      // exact curves and visibility. No samples are taken in free combat.
      root.topCurve = top
        ? (kind, curve, alpha = 1) => {
            if (alpha < 0.03) return;
            const points = [];
            for (let i = 0; i <= 12; i++)
              points.push(
                curve(i / 12)
                  .clone()
                  .applyMatrix4(root.matrixWorld)
              );
            top.strokes.push({ kind, points, alpha });
          }
        : null;
      root.visible = true;
      root.rotation.y = s.actor.stageYaw ?? s.actor.yaw;
      root.position
        .copy(hip.getWorldPosition(V()))
        .sub(path.at(f, 'Hips').applyQuaternion(root.quaternion));
      root.updateMatrixWorld(true);
      inverse.copy(root.matrixWorld).invert();
      if (candle) {
        const j = Math.round(f * 2);
        candle.visible = f > 43.5 && data.presence[j];
        candle.matrix.copy(path.matrix(f));
        candle.matrixWorldNeedsUpdate = true;
        if (candle.visible)
          view.canvas.dataset.amplifierSize = layer.dimensions
            .clone()
            .multiply(V().setFromMatrixScale(candle.matrix))
            .toArray()
            .map((k) => k.toFixed(3))
            .join(',');
        bowl.material.uniforms.full.value = T.MathUtils.smoothstep(f, 48, 53);
        lamp.sFire.value.copy(path.at(f, 'wickC')).applyMatrix4(root.matrixWorld);
        if (candle.visible && top) {
          const wicks = ['wickL', 'wickC', 'wickR'].map((key) =>
            path.at(f, key).applyMatrix4(root.matrixWorld)
          );
          top.lamp = {
            center: wicks[1],
            wicks,
            span: Math.max(0.17, wicks[0].distanceTo(wicks[2]) * 0.77),
          };
        }
        lamp.sAmb.value.setRGB(0.51, 0.42, 0.43);
        lamp.sRimC.value.setRGB(0.5, 0.09, 0.13);
        lamp.sFireC.value.setRGB(1.25, 0.5, 0.35).multiplyScalar(path.fire(f));
        if (!s.done) {
          projection = { fov: camera.fov, zoom: camera.zoom };
          const c = data.camera[Math.round(f)],
            rad = Math.PI / 180;
          camera.fov =
            (2 * Math.atan(Math.tan(c.fov * rad * 0.5) * Math.max(1, 16 / 9 / camera.aspect))) /
            rad;
          camera.zoom = 1;
          camera.clearViewOffset();
          camera.position.fromArray(c.from).applyMatrix4(root.matrixWorld);
          camera.lookAt(V().fromArray(c.to).applyMatrix4(root.matrixWorld));
          camera.rotateZ((c.roll || 0) * rad);
          camera.updateProjectionMatrix();
        }
        art.sparks.mesh.material.uniforms.h.value = height * 0.5;
      }
      camera.updateMatrixWorld(true);
      local.copy(camera, false);
      local.position.applyMatrix4(inverse);
      local.quaternion.premultiply(direction.copy(root.quaternion).invert());
      local.updateMatrixWorld(true);
      art.clear(art.group);
      if (candle) art.paint(f, local);
      else art.paint(f, local, height, take, fx.project?.(s, take, inverse));
      for (const [obj, alpha] of art.ghosts?.() ?? []) opacity(obj, alpha);
      root.updateMatrixWorld(true);
      view.canvas.dataset.skillTake = take.kind + '@' + f;
    },
  };
}
