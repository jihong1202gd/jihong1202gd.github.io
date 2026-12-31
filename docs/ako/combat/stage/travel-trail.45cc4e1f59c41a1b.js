import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { Ghosts as DashSkin } from '/docs/ako/fx/ghosts.70d8324e36b03a25.js';

// The ink a dash leaves behind.

// All trails are sampled from committed motion. Each view owns its buffers,
// while character geometry and skeletons remain on loan from the active rig.
const dashViews = new WeakMap();
export function disposeDash(v) {
  const o = dashViews.get(v);
  if (!o) return;
  const { layer, skin, brush } = o;
  layer.removeFromParent();
  for (const b of brush) {
    b.geometry.dispose();
    b.material.dispose();
  }
  for (const g of [skin, o.guest]) {
    g?.fog.dispose();
    g?.mat.dispose();
    g?.depth.dispose();
  }
  layer.clear();
  dashViews.delete(v);
}
function brushLayer(layer, glow) {
  const cap = 3072,
    geo = new T.BufferGeometry(),
    points = new Float32Array(cap * 3),
    colors = new Float32Array(cap * 4);
  const attribute = (name, data, n) =>
    geo.setAttribute(name, new T.BufferAttribute(data, n).setUsage(T.DynamicDrawUsage));
  attribute('position', points, 3);
  attribute('color', colors, 4);
  const idx = [];
  for (let i = 0; i < cap; i += 4) idx.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
  geo.setIndex(idx);
  geo.setDrawRange(0, 0);
  const mat = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: glow ? T.AdditiveBlending : T.NormalBlending,
  });
  mat.forceSinglePass = true;
  const o = new T.Mesh(geo, mat);
  o.name = glow ? 'Dodge glint' : 'Motion trails';
  o.frustumCulled = false;
  o.renderOrder = glow ? 35 : 31;
  layer.add(o);
  let used = 0;
  o.begin = () => (used = 0);
  o.draw = (fn, width, tint, alpha, n = 7) => {
    if (alpha < 0.003 || width <= 0 || used + n * 4 > cap) return;
    let a = fn(0);
    for (let i = 0; i < n; i++) {
      const b = fn((i + 1) / n),
        side = b.clone().sub(a).cross(o.eye).normalize();
      for (let j = 0; j <= 1; j++) {
        const p = j ? b : a,
          k = (i + j) / n,
          f = Math.sin(k * Math.PI),
          w = width * Math.sqrt(Math.max(0, f)) * (0.55 + 0.7 * k);
        for (const sign of [-1, 1]) {
          const d = sign * w;
          points.set([p.x + side.x * d, p.y + side.y * d, p.z + side.z * d], 3 * used);
          colors.set([tint[0], tint[1], tint[2], alpha * Math.pow(f, 0.48)], 4 * used++);
        }
      }
      a = b;
    }
  };
  o.end = () => {
    o.visible = used > 0;
    if (!used) return;
    geo.setDrawRange(0, used * 1.5);
    for (const a of Object.values(geo.attributes)) {
      a.clearUpdateRanges?.();
      a.addUpdateRange?.(0, used * a.itemSize);
      a.needsUpdate = true;
    }
  };
  return o;
}
function dashLayer(v) {
  const layer = new T.Group(),
    meshes = [];
  layer.name = 'Ako locomotion';
  v.scene.add(layer);
  v.akoRig.model.traverse((o) => {
    if (o.isSkinnedMesh && o.skeleton) meshes.push(o);
  });
  const skin = new DashSkin(layer, v.akoRig.model, meshes);
  const out = { layer, skin, brush: [brushLayer(layer, false), brushLayer(layer, true)] };
  dashViews.set(v, out);
  return out;
}
export function drawDash(v, state, c) {
  const s = state.live;
  if (!s) return;
  const { tick, actor: a, dash: d, airStrike: air, evadeFX: ev } = s,
    ako = s.owner === 'ako';
  const age = air ? tick - air.at : -1,
    e = ev ? tick - ev.at : -1;
  const data = v.canvas.dataset;
  data.akoLocomotion = !ako
    ? ''
    : air
      ? age < 5
        ? 'dissolve'
        : age < 7
          ? 'hidden'
          : age < 12
            ? 'reform'
            : 'reveal'
      : ev
        ? 'evade'
        : d
          ? 'dash'
          : s.jumpAt != null
            ? 'jump'
            : '';
  data.airAge = air ? String(age) : '';
  data.akoAirSkin = air
    ? age < 5
      ? 'leaving'
      : age < 7
        ? 'hidden'
        : age < 12
          ? 'silhouette'
          : 'materializing'
    : '';
  data.evadeAge = ev ? String(e) : '';
  const visible = ako && (air || ev || d);
  if (!visible) {
    const old = dashViews.get(v);
    if (old) old.layer.visible = false;
    return;
  }
  const store = dashViews.get(v) ?? dashLayer(v);
  const { layer, brush } = store;
  // The page may have drawn this body with its own model.
  if (v.guestModel && !store.guest) {
    const parts = [];
    v.guestModel.traverse((o) => {
      if (o.isSkinnedMesh && o.skeleton) parts.push(o);
    });
    store.guest = new DashSkin(layer, v.guestModel, parts);
  }
  const g = v.guestModel ? store.guest : store.skin;
  const rest = g === store.skin ? store.guest : store.skin;
  rest?.hide();
  rest?.fog.end();
  layer.visible = true;
  const [ink, light] = brush,
    eye = c.getWorldDirection(new T.Vector3()),
    right = new T.Vector3().setFromMatrixColumn(c.matrixWorld, 0);
  for (const b of brush) {
    b.begin();
    b.eye = eye;
  }
  const vec = (...args) => new T.Vector3(...args),
    ease = T.MathUtils.smoothstep,
    pi = Math.PI;
  const rnd = (i) => {
    let m = Math.sin(i * 31.71 + 42) * 14783;
    return m - Math.floor(m);
  };
  const scarlet = [0.88, 0.013, 0.044],
    rose = [1, 0.34, 0.29],
    ivory = [1, 0.89, 0.72],
    pearl = [0.55, 0.93, 1];
  const p = vec(a.x, a.y ?? 0, a.z);
  g.hide();
  const fog = (point, r, alpha, i, t) => g.fog.add(point, r, alpha, rnd(i + 37), t * 0.15);
  // Animate a real skin through a noise threshold rather than reducing whole-rig opacity.
  const shell = (melt, opacity, shift = null, overlay = false) => {
    g.model.updateWorldMatrix(true, true);
    for (const mat of [g.mat, g.depth]) {
      mat.uniforms.melt.value = melt;
      mat.uniforms.alpha.value = opacity;
      mat.uniforms.seed.value = 6.72;
      mat.depthWrite = !shift && !overlay;
      mat.polygonOffset = overlay;
      mat.polygonOffsetFactor = -1;
      mat.polygonOffsetUnits = -1;
    }
    g.parts.forEach((o, j) => {
      const source = g.meshes[j >> 1];
      o.visible = j % 2 === 1 || (!shift && !overlay);
      if (!o.visible) return;
      o.skeleton = source.skeleton;
      o.matrixWorld.copy(source.matrixWorld);
      o.bindMatrixInverse.copy(source.matrixWorld).invert();
      if (air && age < 10) o.matrixWorld.elements[13] += a.y - (a.groundOffset ?? 0);
      if (shift)
        o.matrixWorld.setPosition(vec().setFromMatrixPosition(source.matrixWorld).add(shift));
      if (source.morphTargetInfluences)
        o.morphTargetInfluences = source.morphTargetInfluences.slice();
    });
  };
  if (d) {
    const t = tick - d.at,
      dir = vec(Math.sin(d.yaw), 0, Math.cos(d.yaw)),
      side = vec(dir.z, 0, -dir.x);
    const reach = Math.hypot(a.x - d.origin.x, a.z - d.origin.z);
    const force = Math.sin(((t + 0.5) * pi) / 12);
    for (let i = 0; i < 5; i++) {
      const base = p.clone().addScaledVector(side, (i % 2 ? 1 : -1) * (0.1 + 0.18 * rnd(i)));
      base.y += 0.17 + 0.67 * rnd(26 + i);
      const path = (k) =>
        base
          .clone()
          .addScaledVector(
            dir,
            -(0.07 + (1 - k) * Math.min(0.94, reach + 0.16) * (0.56 + 0.52 * rnd(i + 8)))
          )
          .addScaledVector(side, Math.sin(k * pi) * 0.055)
          .add(vec(0, (1 - k) * (0.18 * rnd(i + 12) - 0.13), 0));
      ink.draw(path, i ? 0.019 : 0.044, scarlet, force * 0.68);
      light.draw(path, 0.005, i % 2 ? rose : ivory, force * 0.73);
    }
    if (!a.y)
      for (let i = 0; i < 15; i++) {
        const k = rnd(i + 80),
          r = p
            .clone()
            .addScaledVector(dir, -reach * k)
            .addScaledVector(side, (rnd(i + 99) - 0.5) * 0.45);
        r.y = 0.04 + 0.14 * rnd(i + 31) * k;
        fog(r, 0.09 + k * 0.16, force * 0.31, i, t);
      }
  }
  if (ev && e >= 0 && e < 22) {
    const dir = vec(Math.sin(ev.yaw), 0, Math.cos(ev.yaw)),
      side = vec(dir.z, 0, -dir.x);
    const base = vec(ev.point.x, ev.point.y + 0.78, ev.point.z);
    if (e < 13 && !s.combat.motion) {
      const slip = dir.clone().multiplyScalar(-0.16 - 0.045 * e);
      shell(0.055 + 0.066 * e, 0.32 * (1 - e / 13), slip);
    }
    // A short camera-facing glint at the avoided hit. Only the remaining
    // curved tracer and detached sparks follow through the recovery.
    const flash = 1 - ease(e, 2, 10);
    const up = vec().setFromMatrixColumn(c.matrixWorld, 1);
    const wave = ease(e + 0.3, 0, 9) * (1 - ease(e, 10, 21));
    if (wave > 0.001)
      for (let i = 0; i < 5; i++) {
        const radius = 0.43 + ease(e, 0, 17) * 0.74 + i * 0.025;
        const path = (u) => {
          const angle = i * 1.257 + u * 1.35 + e * 0.019;
          return base
            .clone()
            .addScaledVector(right, Math.cos(angle) * radius)
            .addScaledVector(up, Math.sin(angle) * radius);
        };
        light.draw(path, 0.105, pearl, 0.12 * wave, 14);
        light.draw(path, 0.014, pearl, 0.33 * wave, 14);
      }
    const line = (k) => base.clone().addScaledVector(right, (k - 0.5) * (2.15 + e * 0.36));
    light.draw(line, 0.104, pearl, 0.21 * flash, 14);
    light.draw(line, 0.014, ivory, flash, 14);
    light.draw(
      (k) =>
        base
          .clone()
          .addScaledVector(right, (k - 0.56) * 0.54)
          .add(vec(0, (k - 0.5) * 0.84, 0)),
      0.013,
      pearl,
      flash,
      8
    );
    for (let i = 0; i < 3; i++) {
      const path = (k) => {
        const angle = -2.55 + k * (2.85 + 0.18 * i) + e * 0.177;
        return base
          .clone()
          .addScaledVector(side, Math.sin(angle) * (0.6 + i * 0.08))
          .addScaledVector(dir, Math.cos(angle) * 0.51 + 0.045 * e)
          .add(vec(0, -0.36 + (0.38 + 0.12 * i) * (1 - Math.cos(angle + 0.87)), 0));
      };
      const f = Math.sin((pi * (e + 1)) / 22);
      light.draw(path, i === 0 ? 0.025 : 0.008, i ? pearl : ivory, 0.86 * f, 13);
      if (!i) light.draw(path, 0.083, pearl, 0.17 * f, 13);
    }
    for (let i = 0; i < 21; i++) {
      const r = vec(rnd(i + 90) - 0.5, rnd(i + 2) - 0.46, rnd(i + 16) - 0.5).normalize();
      const path = (k) =>
        base
          .clone()
          .addScaledVector(r, (0.11 + e * 0.086 + k * 0.17) * (0.41 + rnd(72 + i)))
          .add(vec(0, -e * e * 0.0016, 0));
      light.draw(path, 0.005 + 0.008 * rnd(i), i % 4 ? pearl : rose, 1 - ease(e, 3, 16), 3);
    }
  }
  if (air) {
    const h = air.origin.y,
      high = Math.max(0.16, h),
      rise = age >= 6,
      t = Math.min(1, age / 12);
    const leaving = age < 5,
      vanished = age === 5 || age === 6;
    const dissolve = leaving
      ? [0.01, 0.09, 0.24, 0.5, 0.79][age]
      : age < 12
        ? [0.58, 0.25, 0.055, 0, 0][age - 7]
        : 0;
    if (age < 12) {
      if (!vanished) shell(dissolve, 1);
      if (v.guestModel) v.guestModel.visible = false;
      v.akoRig.root.visible = false;
      v.ako.root.visible = false;
    } else {
      shell(0, 1 - ease(age, 11, 17), null, true);
    }
    const force = age < 12 ? Math.sin(t * pi) : 0;
    // Particles descend along the actor's own vertical axis even while the
    // gameplay body snaps to the floor between the two invisible frames.
    const mote = (i, u) => {
      const r = 0.09 + 0.24 * rnd(42 + i) + 0.19 * Math.sin(u * pi);
      const ang = 2 * pi * rnd(i) + u * (1.8 + 1.2 * rnd(i + 18));
      return vec(
        a.x + Math.cos(ang) * r,
        0.04 + (1 - u) * high + (0.16 + 1.27 * rnd(i + 30)) * (0.81 + 0.17 * Math.cos(u * pi * 2)),
        a.z + Math.sin(ang) * r
      );
    };
    if (age < 12)
      for (let i = 0; i < 82; i++) {
        const path = (k) =>
          mote(
            i,
            Math.max(
              0,
              Math.min(
                1,
                t + (k - 0.5) * (0.04 + 0.155 * rnd(101 + i)) + (rnd(i + 43) - 0.5) * 0.23
              )
            )
          );
        const size = 0.006 + 0.022 * rnd(i + 95);
        if (i % 4 === 0) light.draw(path, size * 0.61, rose, force * 0.92, 4);
        else ink.draw(path, size, scarlet, force * 0.93, 4);
        fog(path(0.5), 0.11 + 0.23 * rnd(410 + i), force * 0.42, i, age);
      }
    if (rise && age < 12) {
      for (let i = 0; i < 4; i++) {
        const path = (k) => {
          const theta = 0.5 * pi * i + 0.42 * age + k * 1.43,
            r = 0.6 - (age - 6) * 0.072;
          return vec(a.x + r * Math.cos(theta), 0.034 + k * k * 0.25, a.z + r * Math.sin(theta));
        };
        ink.draw(path, 0.036, scarlet, 0.91 * force, 10);
        light.draw(path, 0.009, rose, 0.79 * force, 10);
      }
    }
  }
  g.fog.end();
  for (const b of brush) b.end();
}
