// How a teammate arrives, shared by the storyboard and the live arena.
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';

// The marker and collider stay on the committed contact. Move the partner's
// head, shoulders, wrists and trailing foot into that stance in local space.
const partnerHome = new WeakMap();
const entryEase = (t, a, b) => T.MathUtils.smoothstep(t, a, b);
export function resetPartner(v) {
  const d = v.incoming,
    home = partnerHome.get(d);
  if (!home || !home.dirty) return;
  home.nodes.forEach(([m, x, q, s]) => {
    m.position.copy(x);
    m.quaternion.copy(q);
    m.scale.copy(s);
  });
  d.material.emissive.copy(home.color);
  d.material.opacity = home.opacity;
  d.material.transparent = home.transparent;
  d.material.depthWrite = home.depth;
  home.dirty = false;
}
export function entryCue(v, plan, t, pilot) {
  const d = v.incoming,
    { root, material } = d,
    el = v.canvas.dataset;
  if (!plan || t < 0) {
    el.partnerPhase = '';
    return;
  }
  const { landing, ready, side, strength: k, intro } = plan;
  const reveal = intro ? 3 : 2;
  el.partnerPhase =
    t < reveal
      ? 'mark'
      : t < landing - 1
        ? 'appear'
        : t < landing + 2
          ? 'plant'
          : t < ready
            ? 'windup'
            : 'ready';
  el.partnerLanding = String(landing);
  el.partnerReady = String(ready);
  if (t >= ready + (intro ? 63 : 8)) return;
  if (!partnerHome.has(d))
    partnerHome.set(d, {
      nodes: root.children
        .slice(0, 9)
        .map((m) => [m, m.position.clone(), m.quaternion.clone(), m.scale.clone()]),
      color: material.emissive.clone(),
      opacity: material.opacity,
      depth: material.depthWrite,
      transparent: material.transparent,
    });
  const home = partnerHome.get(d);
  home.dirty = true;
  const u = entryEase(t, reveal, landing),
    vivid = entryEase(t, reveal, landing + 1);
  const step = 1 - u,
    brace = entryEase(t, landing - 3, landing + 1) * (1 - entryEase(t, landing + 1, ready));
  const guard = intro ? 0.37 * (1 - entryEase(t, ready + 40, ready + 63)) : 0;
  const hold =
    entryEase(t, landing - 2, ready - 2) * (1 - (1 - guard) * entryEase(t, ready + 1, ready + 8));
  const stance = k * (0.39 * step + brace + 0.79 * hold),
    lean = k * (0.48 * step + 0.13 * brace);
  const h = d.height || 1.75;
  root.visible = t >= reveal;
  root.scale.setScalar(1);
  // A flash at the edge precedes the weight transfer. The old footprint
  // remains on the floor even when the trailing leg is still in the air.
  if (t < landing + 2) {
    material.transparent = true;
    material.depthWrite = vivid > 0.58;
    material.opacity = 0.28 + 0.72 * vivid;
    material.emissive
      .setHex(pilot === 'verina' ? 0x9effca : 0x93e7ff)
      .multiplyScalar((1 - vivid) * 1.75);
  }
  v.swapEntry.position.copy(root.position);
  v.swapEntry.visible = t >= 0 && t < ready;
  const pulse = entryEase(t, 0, landing),
    tail = 1 - entryEase(t, landing - 1, ready);
  v.swapRipple.visible = true;
  v.swapRipple.scale.setScalar(0.54 + pulse * 0.94 + (1 - tail) * 0.65);
  v.swapRipple.material.color.setHex(pilot === 'verina' ? 0x89ecba : 0x79d2ff);
  v.swapRipple.material.opacity = (0.21 + 0.64 * pulse) * tail;
  v.swapStreaks.forEach((s, i) => {
    s.position.y = 0.12 + (1 - pulse) * (1.53 + 0.12 * (i % 2)) + 0.18 * Math.sin(Math.PI * pulse);
    s.scale.y = 0.12 + Math.sin(Math.PI * pulse) * 0.78;
    s.material.opacity = tail * (1 - pulse) * 0.78;
  });
  const [head, body, neck, armL, legL, footL, armR, legR, footR] = root.children;
  const drop = k * (0.18 * brace + 0.06 * hold - 0.07 * step),
    sway = -side * lean * 0.37;
  const down = new T.Vector3(0, 1, 0);
  const bone = (m, a, b) => {
    const p = new T.Vector3(...a),
      q = new T.Vector3(...b);
    m.position.copy(p).lerp(q, 0.5);
    m.scale.y = p.distanceTo(q);
    m.quaternion.setFromUnitVectors(down, q.sub(p).normalize());
  };
  const tilt = k * (0.29 * step + 0.33 * brace + 0.12 * hold);
  body.position.set(sway, h * 0.68 - drop, -lean * 0.45);
  body.rotation.set(tilt, side * k * (step * 0.48 - 0.32 * hold), side * 0.16 * stance);
  neck.position.set(sway * 1.25, h * 0.84 - drop, -lean * 0.45 + 0.26 * tilt);
  head.position.set(sway * 1.38, h * 0.92 - drop, -lean * 0.45 + 0.38 * tilt);
  for (const sign of [-1, 1]) {
    const front = sign === side,
      arm = sign === -1 ? armL : armR,
      leg = sign === -1 ? legL : legR,
      foot = sign === -1 ? footL : footR;
    const reach = front ? 1 : -1;
    foot.position.set(
      sign * (0.098 + 0.125 * stance),
      h * 0.0225 + (front ? 0.06 : 0.31) * step * k,
      0.0315 + reach * stance * 0.2 - (front ? 0.09 : 0.46) * step * k
    );
    bone(
      leg,
      [sway * 0.7 + sign * 0.084, h * 0.52 - drop, -lean * 0.55],
      [foot.position.x, foot.position.y + 0.031, -0.0315 + foot.position.z]
    );
    bone(
      arm,
      [sway + sign * 0.1575, h * 0.8 - drop, -lean * 0.45 + 0.19 * tilt],
      [
        sway + sign * (0.217 + 0.19 * stance),
        h * 0.47 - drop + k * (0.25 * step + (front ? 0.5 : 0.15) * hold + 0.16 * brace),
        reach * k * (0.28 * step + 0.36 * hold + 0.19 * brace) - lean * 0.45,
      ]
    );
  }
  root.updateMatrixWorld(true);
  el.incomingVisible = String(root.visible);
  el.swapEffectVisible = String(v.swapEntry.visible);
}

// The controls belong to the new pilot from tick zero. This clock is for
// the shot only: shared centre first, then full follow on the ready pose.
// Keep the thorn circle in the frustum by adjusting boom and bearing, not
// by taking control back from the new actor when the damage fires.
export function partnerLens(c, start, a, b, e, plan, t, outroF, yaw, pitch, cycle = false) {
  const { mid, ready, side, intro, outro } = plan;
  const arrive = entryEase(t, 0, mid),
    take = entryEase(t, mid + 1, ready);
  const pivotWeight = 0.5 + 0.5 * take;
  const release = outro ? entryEase(outroF, 67, 100) : entryEase(t, ready, ready + 9);
  const extra = cycle ? 0 : release;
  if (extra === 1) return;
  const dx = b.x - a.x,
    dz = b.z - a.z,
    gap = Math.hypot(dx, dz);
  const scale = T.MathUtils.clamp(gap / 8, 0, 1);
  const ratio = Math.abs(
    (plan.dx * Math.cos(plan.yaw) - plan.dz * Math.sin(plan.yaw)) /
      Math.max(Math.hypot(plan.dx, plan.dz), 0.1)
  );
  const swing =
    (0.09 + 0.56 * (1 - ratio) + 0.23 * scale) *
    side *
    (plan.dx * Math.sin(plan.yaw) + plan.dz * Math.cos(plan.yaw) < 0 ? -1 : 1);
  const angle =
    yaw - swing * (0.4 + 0.6 * entryEase(t, 0, ready + 6)) * (cycle ? 1 - 0.56 * release : 1);
  const sn = Math.sin(angle),
    cs = Math.cos(angle);
  const elev = 0.305 + 0.117 * scale + 0.063 * entryEase(t, 8, 37) + 0.25 * pitch;
  const cp = Math.cos(elev),
    sp = Math.sin(elev);
  // At the end of the preparation, all panning follows the incoming body.
  // After the foot plants, frame space on the action side of the pilot.
  // This offset is from the committed vector, not a second tracking target.
  const weight =
    (0.24 + 0.17 * Math.min(1, Math.hypot(plan.dx, plan.dz) / 9)) *
    take *
    (1 - 0.68 * release) *
    (0.47 + 0.53 * entryEase(t, ready - 3, ready + 19));
  const lead = take * 0.25;
  const px =
    (plan.relay ? plan.x : a.x) * (1 - pivotWeight) +
    b.x * pivotWeight +
    sn * lead -
    plan.dx * weight;
  const pz =
    (plan.relay ? plan.z : a.z) * (1 - pivotWeight) +
    b.z * pivotWeight +
    cs * lead -
    plan.dz * weight;
  const py = 1.06 + (b.y || 0) * pivotWeight + 0.12 * scale;
  const fov = cycle ? 42 : Math.max(38, c.fov);
  const slope = Math.tan((fov * Math.PI) / 360);
  let radius = 5.35;
  function fit(x, y, z, pad = 0) {
    const u = (x - px) * sn + (z - pz) * cs,
      h = y - py;
    const zc = u * cp - h * sp;
    const xclip = (Math.abs((x - px) * cs - (z - pz) * sn) + pad) / (0.79 * c.aspect * slope);
    const yclip = (Math.abs(u * sp + h * cp) + pad) / (0.79 * slope);
    radius = Math.max(radius, Math.max(xclip, yclip) - zc);
  }
  function body(o, h, pad) {
    const y = o.y || 0;
    fit(o.x, y, o.z, 0.1);
    fit(o.x, y + h, o.z, pad);
  }
  body(b, 1.78, 0.12);
  if (outro || intro) body(a, 2, 0.12);
  if (e && intro) body(e, Math.min(e.h || 1.95, 4), 0.1);
  if (outro) {
    const extent = 2 * (cycle ? 1 - 0.55 * release : 1);
    for (let i = 0; i < 16; i++) {
      const theta = (i * Math.PI) / 8;
      fit(a.x + extent * Math.sin(theta), 0.02, a.z + extent * Math.cos(theta), 0.08);
    }
    fit(a.x, 2.9, a.z, 0.16);
  }
  const end = c.position
    .clone()
    .set(px - sn * cp * radius, py + sp * radius, pz - cs * cp * radius);
  const target = c.position.clone().set(px, py, pz);
  const normal = c.position.clone(),
    q = c.quaternion.clone(),
    zoom = c.fov;
  c.clearViewOffset();
  c.position.copy(end);
  c.lookAt(target);
  if (arrive < 1) {
    c.position.lerp(start.position, 1 - arrive);
    c.quaternion.slerp(start.rotation, 1 - arrive);
  }
  c.fov = T.MathUtils.lerp(start.fov, fov, arrive);
  if (extra > 0) {
    c.position.lerp(normal, extra);
    c.quaternion.slerp(q, extra);
    c.fov = T.MathUtils.lerp(c.fov, zoom, extra);
  }
  c.updateProjectionMatrix();
  c.updateMatrixWorld(true);
}
