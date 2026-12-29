import { arena as practiceBounds } from '/docs/ako/combat/blink-rules.e2980ef73c07e71a.js';
import { bloodFocus } from '/docs/ako/fx/blink-center.0f61e8e2f71c1c4f.js';
import { finished } from '/docs/ako/runtime/gpu-fence.f7451c76b3bc88d5.js';
import { rockAt, volumeAt } from '/docs/ako/combat/attack-volumes.4bf71a60283d64ed.js';
import { submitPrograms } from '/docs/ako/combat/programs.ab56deb4df15dd08.js';
import { createCombat } from '/docs/ako/combat/index.0d7ad3fdfe8e0dfc.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { StoryboardView, e31Shots, introCamera32 } from '/docs/ako/storyboard-view.0b7d31ff1cf6aa1b.js';
import { characters } from '/docs/ako/runtime/character.a368c9b9ed874c10.js';
import { attachAkoRig } from '/docs/ako/ako-rig.4ce9ad04455e8cd6.js';
import { effectResources, attachIntegratedEffects } from '/docs/ako/integrated-effects.456c42dc2e26e386.js';
import { catalog } from '/docs/ako/frame-source.cbf4d70e6482cdf7.js';
import { frameState } from '/docs/ako/geometry.055ec6dfa0640f65.js';
import { prepareCombat } from '/docs/ako/combat/r3-bindings.03b3cbd61ad6e6be.js';

// Keep the live gameplay camera on the current pilot across an actor hand-off.
// All transitions use combat ticks. The outgoing attack must not drive the lens.
// The marker and collider stay on the committed contact. Move the partner's
// head, shoulders, wrists and trailing foot into that stance in local space.
const partnerHome = new WeakMap();
const entryEase = (t, a, b) => T.MathUtils.smoothstep(t, a, b);
function resetPartner(v) {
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
function entryCue(v, plan, t, pilot) {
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
function partnerLens(c, start, a, b, e, plan, t, outroF, yaw, pitch, cycle = false) {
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

const entryCameras = new WeakMap();
function handoffCamera(c, state) {
  const live = state.live;
  if (!live) return;
  // The first five intro samples are the hidden pre-entry stage. Aim the
  // camera at the target's ground position from the beginning of the cut.
  const action = live.combat.motion;
  if (action?.id === 'intro' && action.frame < 5) {
    const target = live.enemies.find((e) => e.id === action.target);
    if (target) {
      c.position.x += target.x - live.actor.x;
      c.position.z += target.z - live.actor.z;
    }
  }
  const t = live.tick,
    owner = live.owner,
    change = live.combat.party.lastChange;
  let prev = entryCameras.get(c),
    blend = prev?.blend;
  if (!prev || t <= 0 || t < prev.tick || t - prev.tick > 12) {
    prev = null;
    blend = null;
  }
  const plan = change?.to === owner ? change.partner : null;
  let shot = prev?.serial === change?.swapId ? prev?.shot : null;
  if (plan?.outro) {
    const age = Math.max(0, t - change.at);
    const trail = live.combat.outgoing;
    // Residual moves and projectiles can postpone the start of the Outro.
    const f =
      trail?.id === 'outro' ? trail.frame : live.combat.party.pendingOutro != null ? -1 : 100;
    const origin = trail || live.combat.party.pendingOutro != null ? state.actor : plan;
    const target = live.enemies.find((e) => e.id === change.target);
    shot ??= prev
      ? { position: prev.position, rotation: prev.rotation, fov: prev.fov }
      : { position: c.position.clone(), rotation: c.quaternion.clone(), fov: c.fov };
    partnerLens(c, shot, origin, live.actor, target, plan, age, f, live.view.yaw, live.view.pitch);
    blend = null;
  } else if (
    prev &&
    change &&
    prev.serial !== change.swapId &&
    change.to === owner &&
    t - change.at <= 10
  ) {
    const d = prev.position.clone().sub(c.position);
    const n = change.intro ? 10 : 7;
    blend = {
      n,
      start: change.at,
      d,
      zoom: prev.fov - c.fov,
      q: c.quaternion.clone().invert().multiply(prev.rotation),
    };
  }
  if (blend) {
    const f = Math.min(1, Math.max(0, (t - blend.start) / blend.n));
    const w = 1 - f * f * (3 - 2 * f);
    c.position.addScaledVector(blend.d, w);
    c.quaternion.multiply(blend.q.clone().slerp(blend.q.clone().identity(), 1 - w));
    c.fov += blend.zoom * w;
    if (f >= 1) blend = null;
  }
  entryCameras.set(c, {
    tick: t,
    shot,
    serial: change?.swapId ?? 0,
    owner,
    blend,
    position: c.position.clone(),
    rotation: c.quaternion.clone(),
    fov: c.fov,
  });
}
function showPartnerEntry(v, state, party) {
  const entry = party.entry;
  if (!party.incoming) return;
  // The storyboard's standalone outro hides its sample partner effect. Restore
  // the real swap's own 1..7f ripple on the incoming partner, never on Ako.
  if (entry && entry.age >= 0 && entry.age < 9) {
    v.swapEntry.position.copy(v.incoming.root.position);
    v.updateSwapEntry(18 + entry.age, true);
    v.swapRipple.material.color.copy(v.incoming.material.color);
    v.incoming.root.visible = entry.age >= 3;
  } else {
    v.swapEntry.visible = false;
    v.incoming.root.visible = true;
  }
}

// Sample the continuous take until the actual branch. A buffered click
// never changes the framing of a sample that is already on screen.

const wrap33 = (x) => Math.atan2(Math.sin(x), Math.cos(x));
const y33 = new T.Vector3(0, 1, 0);
function turn33(theta) {
  return new T.Quaternion().setFromAxisAngle(y33, theta);
}
function blinkCamera33(c, s, prev, success, counter) {
  const { tick, actor: a, blink: b } = s;
  let arc = prev?.arc;
  if (success && b && (!arc || arc.at !== b.at) && prev && prev.tick <= b.at) {
    const e = b.retained || s.enemies.find((body) => body.id === b.owner);
    if (e) {
      const dx = prev.eye.x - e.x,
        dz = prev.eye.z - e.z,
        theta = Math.atan2(dx, dz);
      arc = {
        at: b.at,
        owner: b.owner,
        x: e.x,
        z: e.z,
        theta,
        r: Math.hypot(dx, dz),
        y: prev.eye.y,
        local: turn33(-theta).multiply(prev.rotation),
        fov: prev.fov,
      };
    }
  }
  // A rapid step within the third hit is part of the technique. Follow its
  // centre over successive combat ticks instead of teleporting the lens.
  let anchor = new T.Vector3(a.x, a.y, a.z);
  if (counter && prev?.anchor) {
    const dt = Math.max(0, tick - prev.tick);
    anchor.lerp(prev.anchor, Math.pow(0.824, dt));
    c.position.x += anchor.x - a.x;
    c.position.z += anchor.z - a.z;
    c.position.y += (Math.min(2, anchor.y) - Math.min(2, a.y)) * 0.28;
  }
  if (b?.kind === 'ground' && !b.retained && (success || (counter && prev?.skyHit === b.at))) {
    const e = s.enemies.find((body) => body.id === b.owner);
    const age = Math.max(0, tick - b.at);
    if (e && e.y > 10) {
      const ordinary = c.position.clone(),
        q = c.quaternion.clone();
      const h = e.y + e.h + 0.4,
        dist = (h * 0.805) / Math.tan((c.fov * Math.PI) / 360);
      const yaw = s.view.yaw;
      const back = counter ? T.MathUtils.smoothstep(age, 33, 58) : 0;
      const aim = h * 0.472;
      c.position.set(e.x - dist * Math.sin(yaw), aim + dist * 0.115, e.z - dist * Math.cos(yaw));
      c.lookAt(e.x, aim, e.z);
      if (arc && age < 16) {
        const u = T.MathUtils.smoothstep(age, 0, 16);
        const angle = Math.atan2(c.position.x - e.x, c.position.z - e.z);
        const theta = arc.theta + wrap33(angle - arc.theta) * u;
        const r = T.MathUtils.lerp(arc.r, dist, u);
        const local = turn33(-angle).multiply(c.quaternion);
        c.quaternion.copy(turn33(theta)).multiply(arc.local.clone().slerp(local, u));
        c.position.set(
          T.MathUtils.lerp(arc.x, e.x, u) + Math.sin(theta) * r,
          T.MathUtils.lerp(arc.y, c.position.y, u),
          T.MathUtils.lerp(arc.z, e.z, u) + Math.cos(theta) * r
        );
        c.fov = T.MathUtils.lerp(arc.fov, c.fov, u);
      }
      c.position.lerp(ordinary, back);
      c.quaternion.slerp(q, back);
      return { anchor, skyHit: b.at, arc: age < 16 ? arc : null };
    }
  }
  if (!arc || tick - arc.at >= 40) return { anchor };
  const f = Math.max(0, tick - arc.at);
  if (!f) {
    c.position.copy(prev.eye);
    c.quaternion.copy(prev.rotation);
    c.fov = prev.fov;
    return { anchor, arc };
  }
  const e = b?.retained || s.enemies.find((body) => body.id === arc.owner) || arc;
  const dx = c.position.x - e.x,
    dz = c.position.z - e.z;
  const angle = Math.atan2(dx, dz);
  let delta = wrap33(angle - arc.theta);
  // Resolve a near half-turn once. Small patrol and input changes must not
  // change the chosen shoulder in the middle of a shot.
  if (arc.delta == null) {
    if (delta > Math.PI - 0.32) delta -= Math.PI * 2;
  } else delta = arc.delta + wrap33(delta - arc.delta);
  arc = { ...arc, delta };
  // Land in a side view for the burst, then complete the orbit behind Ako.
  // Keep the attacker in frame instead of lerping the eye through their body.
  const u = 0.55 * T.MathUtils.smoothstep(f, 0, 17) + 0.45 * T.MathUtils.smoothstep(f, 20, 40);
  const r = T.MathUtils.lerp(arc.r, Math.hypot(dx, dz), u);
  const t = arc.theta + delta * u;
  const local = turn33(-angle).multiply(c.quaternion);
  c.position.set(
    T.MathUtils.lerp(arc.x, e.x, u) + Math.sin(t) * r,
    T.MathUtils.lerp(arc.y, c.position.y, u) + Math.sin(Math.PI * u) * 0.68,
    T.MathUtils.lerp(arc.z, e.z, u) + Math.cos(t) * r
  );
  // Compose the pair at the side of the orbit. Leave extra room for the
  // counter's side step, then give the manual reticle its original centre.
  const lead =
    b?.kind === 'ground'
      ? 0
      : -T.MathUtils.clamp(delta / 1.4, -1, 1) * 0.208 * Math.sin(Math.PI * u);
  c.quaternion.copy(turn33(t + lead)).multiply(arc.local.clone().slerp(local, u));
  c.fov = T.MathUtils.lerp(arc.fov, c.fov, u);
  return { anchor, arc };
}

const e31LiveCameras = new WeakMap();
function e31LiveCamera(c, state) {
  const s = state.live,
    { tick, view, actor: a } = s,
    p = s.combat.motion;
  if (s.owner !== 'ako' || state.swapped) {
    e31LiveCameras.delete(c);
    return;
  }
  const token = p?.id ?? '',
    family = token.split('.')[0],
    i = Number(token.slice(-1));
  const row = i >= 1 && i <= 5 && p?.source && e31Shots[family];
  const prior = e31LiveCameras.get(c);
  const prev = tick > 0 && prior && tick >= prior.tick && tick - prior.tick <= 12 ? prior : null;
  let key = 'free',
    f = -1;
  const intro = token === 'intro' && p.source;
  if (intro) {
    key = 'intro';
    f = p.frame;
    // Handoff owns 0..10F. Join the recorded shot by 17F without a second
    // entry blend. The E31 camera retains the last pose for any later cancel.
    const u = T.MathUtils.smoothstep(f, 10, 17);
    if (f < 17) {
      // Anchor the handoff to a tall target before the hidden stage ends.
      // handoffCamera blends this correction from the previous pilot.
      const target = s.enemies.find((e) => e.id === p.target);
      if (target) c.position.y += Math.max(0, (target.y ?? 0) + target.h - 1.9);
    }
    if (u > 0)
      introCamera32(
        c,
        f,
        a,
        { x: p.source[0], z: p.source[1] },
        view.yaw,
        view.pitch,
        p.lift ?? 0,
        u
      );
  } else if (row) {
    const k = Math.max(0, Math.floor(p.frame)),
      start = row.starts[i - 1],
      next = row.starts[i];
    f = start + k;
    // A held recovery cannot roll forward into the NEXT unplayed attack.
    // The enhanced animation has no individual recovery take.
    const recovery = next != null && f >= next,
      solo = recovery && row['solo' + i];
    const index = recovery ? next : f;
    const shot = solo
      ? solo[Math.min(k, solo.length - 1)]
      : row.combo[Math.min(index, row.combo.length - 1)];
    key = recovery ? token + '.tail' : family;
    // Anchor every frame to the actual collision-limited actor. Rotate
    // the authored offsets with the current orbit, without steering gameplay.
    const [rx, rz] = p.source,
      phi = view.yaw + row.origin,
      sin = Math.sin(phi),
      cos = Math.cos(phi);
    const point = ([x, y, z], tilt) => [
      a.x + (x - rx) * cos + (z - rz) * sin,
      y + tilt * view.pitch,
      a.z + (z - rz) * cos - (x - rx) * sin,
    ];
    c.position.set(...point(shot.from, 1.65));
    c.lookAt(...point(shot.to, -0.72));
    c.fov =
      c.aspect >= 1.15
        ? shot.fov
        : (360 / Math.PI) * Math.atan((Math.tan((shot.fov * Math.PI) / 360) * 1.15) / c.aspect);
  }
  const success = token === 'blink.success',
    counter = family === 'counter';
  const reply = counter || ((i === 4 || token === 'enhanced.3') && !!(prev?.reply || prev?.arc));
  const tracking = success || counter ? blinkCamera33(c, s, prev, success, counter) : null;
  if (tracking) key = 'blink-camera';
  let blend = intro || success ? null : prev?.blend;
  // Leave the authored one-tick increments alone across on-time combo
  // boundaries. Correct a late restart, a blocked cut or a change of take
  // with a decaying *offset*, so user orbit and pitch still work every tick.
  const blocked = row && a.cutArrival && (a.travel?.limited || reply) && prev?.tick !== tick;
  const restart =
    row && prev && prev.execution !== p.execution && (f <= prev.f || f - prev.f > tick - prev.tick);
  if (!intro && !success && prev && (key !== prev.key || restart || blocked)) {
    const d = prev.eye.clone().sub(c.position),
      zoom = prev.fov - c.fov;
    const q = c.quaternion.clone().invert().multiply(prev.rotation);
    const size = Math.max(
      d.length() / 0.32,
      c.quaternion.angleTo(prev.rotation) / 0.065,
      Math.abs(zoom) / 2
    );
    blend =
      size < 0.4
        ? null
        : {
            tick,
            d,
            q,
            zoom,
            n: prev.ground ? 32 : Math.min(18, Math.max(prev.reply ? 12 : 3, Math.ceil(size))),
          };
  }
  if (blend) {
    const u = Math.min(1, (tick - blend.tick) / blend.n),
      w = 1 - u * u * (3 - 2 * u);
    c.position.addScaledVector(blend.d, w);
    c.quaternion.multiply(blend.q.clone().slerp(blend.q.clone().identity(), 1 - w));
    c.fov += w * blend.zoom;
    if (u >= 1) blend = null;
  }
  // The final ranged landing can put the feet below the viewport.
  // Leave a small margin for the feet and contact ring at the bottom.
  if (token === 'ranged.5' && p.frame >= 83 && p.frame <= 102) {
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    const foot = c.position.clone().set(a.x, a.y, a.z).project(c);
    if (foot.y < -0.9 && foot.y > -1.7 && foot.z >= -1 && foot.z <= 1 && Math.abs(foot.x) <= 1) {
      const width = c.aspect * 1000;
      c.setViewOffset(width, 1000, 0, 500 * (-0.9 - foot.y), width, 1000);
    }
  }
  e31LiveCameras.set(c, {
    tick,
    key,
    f,
    execution: p?.execution,
    blend,
    reply,
    ground: success && s.blink?.kind === 'ground',
    ...tracking,
    eye: c.position.clone(),
    rotation: c.quaternion.clone(),
    fov: c.fov,
  });
}

function camera({ camera: c }, state) {
  const {
    live: { view, actor: a },
    imported,
    swapped,
  } = state;
  const x = Math.sin(view.yaw),
    z = Math.cos(view.yaw);
  const air = state.live.airStrike;
  const lift =
    air && state.live.tick - air.at < 10
      ? air.origin.y * (1 - T.MathUtils.smoothstep(state.live.tick - air.at, 0, 10))
      : a.y;
  const carrier = air?.landAt != null ? air : state.live.travel;
  const flight = carrier?.landAt != null;
  const tilt = flight ? T.MathUtils.smoothstep(lift, 1.05, 2.85) : 0;
  const high = flight ? lift * 0.28 + Math.max(0, lift - 1.25) * 0.74 : Math.min(lift, 2) * 0.28;
  const height = 2.86 + view.pitch * 1.65 + high;
  c.clearViewOffset();
  c.fov = 36;
  if (flight) c.fov += 3 * tilt;
  c.position.set(a.x - x * 5.45 - z * 0.84, height, a.z - z * 5.45 + x * 0.84);
  c.lookAt(a.x + x * 2.2 - z * 0.84, 1.03 - view.pitch * 0.72 + high, a.z + z * 2.2 + x * 0.84);
  if (!swapped && imported && (imported.hit === 5 || imported.kind === 'sk2')) {
    const f = imported.frame,
      cast = imported.hit === 5;
    const fade = (a, b) => T.MathUtils.smoothstep(f, a, b);
    const w = cast
      ? (0.38 * fade(0, 5) + 0.62 * fade(1, 17)) * (1 - fade(55, 87))
      : 1 - fade(57, 73);
    const range = 5.45 + (cast ? 10.1 : 3.05) * w,
      side = 0.84 + (cast ? 1.37 : 0.4) * w;
    const rise = Math.min(a.y, 2) * 0.28 * (1 - w);
    c.position.set(
      a.x - x * range - z * side,
      2.86 + view.pitch * 1.65 + rise + (cast ? 3.65 : 1.72) * w,
      a.z - z * range + x * side
    );
    c.lookAt(
      a.x + x * 2.2 - z * side,
      1.03 - view.pitch * 0.72 + rise + (cast ? 3.23 : 1.31) * w,
      a.z + z * 2.2 + x * side
    );
  }
  const lag = state.live.drift;
  if (lag && !swapped) {
    const extra = (lag.pad ?? 0) + Math.max(0, x * lag.x + z * lag.z);
    c.position.x += lag.x - x * extra;
    c.position.z += lag.z - z * extra;
  }
  e31LiveCamera(c, state);
  handoffCamera(c, state);
  c.updateProjectionMatrix();
  c.updateMatrixWorld();
}
function marker(scene, geometry, color) {
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: T.DoubleSide })
  );
  scene.add(mesh);
  mesh.visible = false;
  return mesh;
}
// Mark positions at which Blink cannot materialize. They do not stop incoming shots.
function forbiddenZone(scene) {
  const zone = new T.Group();
  zone.name = 'Blink/Blocked';
  scene.add(zone);
  function part(geo, color, opacity, x, z, angle = 0) {
    const mat = new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      side: T.DoubleSide,
    });
    const p = new T.Mesh(geo, mat);
    p.rotation.order = 'YXZ';
    p.rotation.x = -Math.PI / 2;
    p.rotation.y = angle;
    p.position.set(x, 0.005 * zone.children.length, z);
    zone.add(p);
  }
  part(new T.CircleGeometry(0.99, 44), 0x6b1126, 0.38, 0, 0);
  part(new T.RingGeometry(0.94, 1, 48), 0xff6b78, 0.84, 0, 0);
  part(new T.RingGeometry(0.83, 0.848, 48), 0xffccd1, 0.66, 0, 0);
  for (const a of [-1, 1])
    part(new T.PlaneGeometry(0.08, 1.1), 0xffbdab, 0.93, 0, 0, (a * Math.PI) / 4);
  zone.visible = false;
  return zone;
}
class Feedback {
  constructor(scene) {
    this.hits = new Map();
    this.stompRings = new Set();
    this.zones = Array.from({ length: 4 }, () => forbiddenZone(scene));
    this.handles = Array.from({ length: 4 }, () => ({
      warning: marker(scene, new T.RingGeometry(0.88, 1, 48), 0xe94424),
      aim: marker(scene, new T.BoxGeometry(0.09, 0.025, 1), 0xda342b),
      bolt: marker(scene, new T.SphereGeometry(1, 12, 8), 0xd12131),
      burst: marker(scene, new T.RingGeometry(0.88, 1, 28), 0xfff2ca),
      projectile: marker(scene, new T.SphereGeometry(0.155, 12, 8), 0x990b34),
    }));
  }
  observe(s) {
    for (const e of s.events)
      if (e.type === 'strike') {
        this.hits.set(e.target, s.tick);
        const pose = s.combat.motion ?? s.combat.outgoing;
        if (e.id === 'blink.success') {
          const hit = s.blinkBody ?? s.enemies?.find((q) => q.id === e.target);
          if (hit && hit.id === e.target) {
            const { id, x, y, z, h, r } = hit;
            this.blinkStrike = { tick: s.tick, body: { id, x, y, z, h, r } };
          }
        }
        if (e.id === 'blink.success' || (e.id === 'intro' && e.target === pose?.target))
          this.stompRings.add(e.target);
        else this.stompRings.delete(e.target);
      }
    for (const [key, t] of this.hits) if (t + 9 < s.tick) this.hits.delete(key);
  }
  draw(s, c) {
    this.zones.forEach((zone, i) => {
      const wall = s.walls?.[i];
      zone.visible = !!wall && s.combat.motion?.id !== 'liberation';
      if (wall) {
        zone.position.set(wall.x, 0.016, wall.z);
        zone.scale.set(wall.r, 1, wall.r);
      }
    });
    // SK6 draws this rock. Skip only its marker before filling the four display slots.
    const pose = s.combat.motion ?? s.combat.outgoing;
    const authoredRock = pose?.id === 'enhanced.2' && pose.execution != null;
    const flights = s.combat.projectiles;
    let nextFlight = 0;
    this.handles.forEach(({ warning, aim, bolt, burst, projectile }, i) => {
      const e = s.enemies[i],
        wind = s.telegraphs[i],
        shot = s.shots[i];
      let p = flights[nextFlight++];
      while (
        authoredRock &&
        p &&
        p.execution === pose.execution &&
        p.id === pose.id &&
        p.owner === pose.owner
      )
        p = flights[nextFlight++];
      warning.visible = aim.visible = !!wind?.aim;
      if (wind?.aim) {
        const { x, z } = wind.aim;
        warning.position.set(e.x, 0.03, e.z);
        warning.rotation.x = -Math.PI / 2;
        warning.scale.setScalar(e.r + 0.15 + 0.02 * (wind.release - s.combatTick));
        aim.position.set(e.x + 3 * x, 0.035, e.z + 3 * z);
        aim.scale.z = 6;
        aim.rotation.y = Math.atan2(x, z);
      }
      bolt.visible = !!shot && !shot.direct;
      if (shot) {
        bolt.position.set(shot.x, shot.y ?? 0.92, shot.z);
        bolt.scale.setScalar(shot.r ?? 0.16);
      }
      projectile.visible = !!p?.point && (authoredRock || p.execution !== pose?.execution);
      if (projectile.visible) projectile.position.set(p.point.x, p.point.y, p.point.z);
      burst.visible = !!e && this.hits.has(e.id) && !this.stompRings.has(e.id);
      if (burst.visible) {
        const t = (s.tick - this.hits.get(e.id)) / 10;
        burst.position.set(e.x, e.y + e.h * 0.5, e.z);
        burst.quaternion.copy(c.quaternion);
        burst.scale.setScalar(0.3 + 1.05 * t);
        burst.material.opacity = 1 - t;
      }
    });
  }
}

// Prime the real skinned, transparent and FX shader variants on the same
// context. Only private samples are drawn. They never reach the input clock.
async function prime(view, data, instance, current, feedback) {
  const state = createCombat(data, {
    auto: false,
    enemies: [{ id: 'A', x: 0, z: 2.6, h: 1.9 }],
  }).session.snapshot();
  const canvas = view.canvas,
    gl = view.renderer.getContext();
  const yieldFrame = () => canvas.turn?.() ?? new Promise((r) => requestAnimationFrame(r));
  const samples = [['melee.1',20],['blink',18],['blink.success',4],['blink.success',15],['blink.success',18],
    ['skill',28],['ranged.1',22],['heavy',23],['heavy',30],['skill',37],['intro',45],['liberation',52],['liberation',121],['outro',51],['intro',21],['liberation',75],['melee.1',1],['melee.1',9],['melee.1',16],['melee.3',1],['melee.3',2],['melee.3',8],['melee.3',27],['melee.4',11],['melee.4',17],['melee.4',24],['melee.5',53],['melee.5',56],['melee.5',109],['ranged.5',66],
    ['enhanced.1',28],['enhanced.2',32],['enhanced.3',35],['enhanced.4',42],['enhanced.5',33],['outro',46],['intro',25],['melee.1',22],['ranged.1',1],['ranged.1',8],['ranged.1',16],['ranged.3',1],['ranged.3',3],['ranged.3',9],['ranged.3',0],['ranged.3',39],['ranged.5',70],
    ['enhanced.1',14],['enhanced.1',22],['enhanced.2',10],['melee.1',19,'sanhua'],
    // First frames that bring in a mesh, texture or program of their own.
    ['intro',6],['skill',6],['skill',10],['skill',18],['heavy',12],['heavy',47],['ranged.5',25],['liberation',22],['melee.2',22],['ranged.1',38],['ranged.5',6],['enhanced.3',22],['enhanced.4',38]];
  if (canvas.style) canvas.style.visibility = 'hidden';
  try {
    view.resize(144, 72);
    function stage([id, frame, owner = 'ako'], phase) {
      const spec = data.actions[id],
        clip = spec.motion.primary;
      // The live projectile supplies the boulder, not the skeleton pose.
      // Exercise its mesh and vine materials before the first lift.
      const p = spec.projectile;
      let rock;
      if (id === 'enhanced.2') {
        const [x, y, z] = p.origin;
        rock = rockAt({ start: { x, y, z }, end: { x: p.side, y, z: 2.6 } }, p, frame);
      }
      const s = {
        ...state,
        owner,
        tick: frame,
        actor: { ...state.actor, yaw: 0 },
        combat: {
          ...state.combat,
          stance: id === 'heavy' ? 'ranged' : state.combat.stance,
          motion: {
            id,
            clip: clip.id,
            clipFrame: frame + clip.offset,
            frame,
            rock,
            target: 'A',
            execution: 1,
          },
        },
      };
      instance.prepareFrame(s);
      const hitting = spec.contacts.some((c) => c.at === frame);
      feedback.hits.clear();
      feedback.stompRings.clear();
      feedback.blinkStrike = null;
      if (hitting) feedback.hits.set('A', frame);
      const q = sample(s, instance, data, new Set(feedback.hits.keys()));
      if (id === 'blink.success' && frame === 18)
        q.blinkStrike = { tick: s.tick, body: s.enemies[0] };
      view.paint(q, (t) => sample(s, instance, data, new Set(), t - q.f), [], phase);
      return q;
    }
    const linked = await submitPrograms(view, samples, stage, current);
    let lastYield = performance.now();
    for (const [index, pose] of samples.entries()) {
      if (!current()) return;
      await linked(index);
      if (!current()) return;
      stage(pose, 'warm');
      if (canvas.turn || performance.now() - lastYield > 9) {
        await yieldFrame();
        lastYield = performance.now();
      }
    }
    if (!current()) return;
    await finished(gl, { live: current, rest: yieldFrame, limit: 60000 });
  } finally {
    if (canvas.style) canvas.style.visibility = '';
  }
}

// Read a missing visual sample from the line fixed by the actual release.
// The simulated frame still uses its original collision point without rounding.
function rangedPoint(release, projectile, frame) {
  const { origin, destination } = release;
  const t = Math.min(1, Math.max(0, (frame - projectile.launch) / projectile.flightFrames));
  return {
    x: origin.x + (destination.x - origin.x) * t,
    y: origin.y + (destination.y - origin.y) * t ** (projectile.fallPower ?? 1),
    z: origin.z + (destination.z - origin.z) * t,
  };
}

// Use the specification scene for authored timing only. Combat owns targets,
// contacts, world transforms, flying objects and the sampled skeleton clip.
function sample(s, instance, data, hits, offset = 0) {
  const party = instance.party,
    pose = s.combat.motion ?? s.combat.outgoing,
    id = pose?.id;
  const spec = data.actions[id];
  const counterPages = { 'counter.melee': 23, 'counter.ranged': 27, 'counter.enhanced': 31 };
  const { p, modes } = catalog.scene(counterPages[id] ?? spec?.internal ?? 21);
  const second = /^(ranged|enhanced)\.(2|4)$/.test(id);
  const mode = (!second && modes.find((m) => m.id === 'solo')) || modes[0];
  const f = Math.max(
    0,
    Math.min(mode.end, (pose?.frame ?? 119) + (second ? p.attacks[0].cancel : 0) + offset)
  );
  const base = frameState(p, mode, f);
  const actor = { yaw: 0, ...(party.ako ?? s.actor) },
    target = s.enemies.find((e) => e.id === pose?.target) ?? s.enemies[0];
  const incoming = { yaw: 0, ...s.actor },
    swapped = !!party.incoming;
  if (s.airStrike && s.tick - s.airStrike.at < 10) {
    actor.y = actor.groundOffset = s.actor.groundOffset ?? 0;
  }
  const practiceClip = instance.locate(s, offset);
  const adjust = (pt) => {
    if (!pt) return pt;
    const a = actor.yaw - base.actor.yaw,
      dx = pt.x - base.actor.x,
      dz = pt.z - base.actor.z;
    return {
      ...pt,
      x: actor.x + dx * Math.cos(a) + dz * Math.sin(a),
      z: actor.z + dz * Math.cos(a) - dx * Math.sin(a),
      yaw: (pt.yaw ?? base.actor.yaw) + a,
    };
  };
  let proj = s.combat.projectiles.find((q) => q.execution === pose?.execution);
  const release = s.rangedRelease;
  if (release?.origin && release.execution === pose?.execution && (offset || !proj)) {
    proj = {
      ...release,
      point: rangedPoint(release, spec.projectile, pose.frame + offset),
    };
  }
  let form =
    base.form && pose
      ? {
          ...base.form,
          center: adjust(base.form.center),
          caster: adjust(base.form.caster),
          launch: adjust(base.form.launch),
          yaw: actor.yaw,
        }
      : null;
  let bomb = base.bomb && adjust(base.bomb);
  if (form && pose.volume) {
    const vol = pose.volume;
    if (vol.type === 'capsule')
      Object.assign(form, {
        center: actor,
        depth: vol.depth,
        radius: vol.radius,
        altitude: vol.center.y,
      });
    else if (vol.center) {
      form.center = vol.center;
      form.axis = vol.axis;
    }
  }
  if (form?.type === 'shot' && proj?.point) {
    form.center = proj.point;
    form.altitude = proj.point.y;
    form.launch = proj.origin;
    form.yaw = Math.atan2(proj.destination.x - proj.origin.x, proj.destination.z - proj.origin.z);
  }
  const rock = pose?.rock ?? (id === 'enhanced.2' ? proj?.point : null);
  const boulder = rock
    ? {
        ...base.boulder,
        ...rock,
        lift: Math.max(0, rock.y - spec.projectile.origin[1]),
        yaw: actor.yaw,
      }
    : null;
  const impact = id === 'enhanced.2' ? (proj?.destination ?? pose.impact) : null;
  if (form && impact && ['cube', 'boulder'].includes(form.type)) form.center = impact;
  // Prediction for wind-up and fade samples. Only the session can award a hit.
  let drillProjection = null;
  if (id === 'enhanced.3' || (id === 'enhanced.4' && pose.frame <= 25)) {
    const shot = data.actions['enhanced.3'];
    const { startAt, travelFrames } = shot.trajectory;
    const at = id === 'enhanced.3' ? Math.max(startAt, pose.frame) : Infinity;
    drillProjection =
      pose.volume?.type === 'cone'
        ? pose.volume
        : volumeAt({ spec: shot, body: actor, frame: Math.min(at, startAt + travelFrames - 1) });
  }
  // The mist contact owns its attacker. Never substitute the current aim point.
  const exit = base.counter && s.blink?.owner === pose?.target ? s.blink : null;
  const attacker = base.counter && !exit?.retained && s.enemies.find((e) => e.id === pose?.target);
  const counter =
    base.counter && attacker ? { ...base.counter, focus: bloodFocus(attacker) } : null;
  if (counter && form) form.center = attacker;

  if (bomb) {
    const center = proj?.point ?? (bomb.flight >= 1 ? target : null);
    if (center) Object.assign(bomb, { x: center.x, z: center.z, y: proj?.point?.y ?? bomb.y });
    if (form) form.center = { ...target };
  }
  // The carried bomb disappears on contact. Keep the release location for
  // its landing sphere and rupture even after the flight list is cleared.
  if (form && id === 'ranged.5' && release?.destination && f >= p.attacks[0].frame) {
    const end = release.destination;
    form.center = { ...target, x: end.x, y: end.y - spec.projectile.endHeight, z: end.z };
  }
  return {
    ...base,
    actor,
    target,
    practiceClip,
    practice: { retainedEnemy: exit?.retained },
    enemies: s.enemies,
    incoming,
    pilot: s.owner,
    swapped,
    swapAge: swapped ? (party.entry?.age ?? 80) : -1,
    live: s,
    akoHidden: !party.ako,
    outroAlpha: party.akoAlpha,
    attack: pose ? base.attack : null,
    form,
    bomb,
    boulder,
    counter,
    hits,
    impact,
    drillProjection,
    contact: { current: hits, past: new Set(), first: new Map() },
    blink: exit
      ? {
          success: true,
          from: exit.from,
          to: actor,
          attacker: attacker ?? exit.retained ?? target,
          contact: 0,
        }
      : null,
    pursuit: null,
    poseFrom: null,
  };
}

export async function loadArena(canvas, data, current, progress = () => {}, beforeScene, provider) {
  const plan = await prepareCombat(data, { characters, effectResources });
  if (!current()) return;
  if (beforeScene) await beforeScene();
  if (!current()) return;
  const instance = plan.create();
  let view, last, feedback;
  function dispose() {
    try {
      disposeDash(view);
      view?.dispose();
    } finally {
      instance.dispose();
    }
  }
  try {
    progress('scene');
    view = new StoryboardView(
      canvas,
      {
        camera,
        beforeRender(v, scene, c, s) {
          const party = instance.party;
          v.incoming.root.visible = !!party.incoming;
          if (party.incoming)
            v.incoming.root.position.set(party.incoming.x, party.incoming.y, party.incoming.z);
          if (!party.ako) {
            v.akoRig.root.visible = false;
            v.ako.root.visible = false;
            v.akoRing.visible = false;
          }
          resetPartner(v);
          showPartnerEntry(v, s, party);
          const hand = s.live.combat.party.lastChange;
          if (party.incoming && hand?.partner)
            entryCue(v, hand.partner, s.live.tick - hand.at, s.live.owner);
          else v.canvas.dataset.partnerPhase = '';
          feedback.draw(s.live, c);
          poseDash(v, s);
          drawDash(v, s, c);
          if (s.p.page === 29)
            for (const obj of Object.values(feedback.handles).flatMap(Object.values))
              obj.visible = false;
        },
      },
      provider
    );
    // Centre only the free-combat ground. Storyboards use a different origin.
    const ground = view.scene.getObjectByName('Conti ground');
    const { left, right, near, far } = practiceBounds;
    const width = right - left,
      depth = far - near;
    ground.position.x = (left + right) * 0.5;
    ground.position.z = (near + far) * 0.5;
    ground.scale.set(
      width / ground.geometry.parameters.width,
      depth / ground.geometry.parameters.height,
      1
    );
    // The third-person camera can look across the whole diagonal from behind the actor.
    view.camera.far = Math.hypot(width, depth) + 22;
    view.camera.updateProjectionMatrix();
    if (view.scene.fog) view.scene.fog.far = view.camera.far;
    feedback = new Feedback(view.scene);
    if (
      !(await attachAkoRig(view, current, instance.scope, {
        prepare: async () => ({ create: () => ({ ...instance.avatar, dispose() {} }) }),
      }))
    ) {
      dispose();
      return;
    }
    await attachIntegratedEffects(view, instance.scope, current, effectResources, instance.bundle);
    if (!current()) {
      dispose();
      return;
    }
    view.setPixelRatio(1);
    progress('programs');
    await prime(view, data, instance, current, feedback);
    feedback.hits.clear();
    feedback.stompRings.clear();
    feedback.blinkStrike = null;
    if (!current()) {
      dispose();
      return;
    }
    const history = new Map();
    let run, rangedRelease;
    function paint(s) {
      const pose = s.combat.motion ?? s.combat.outgoing;
      if (run !== pose?.execution) {
        history.clear();
        run = pose?.execution;
        rangedRelease = null;
      }
      // History and release data live only for this attack. Never re-use
      // a position from warmup, the last fight, or another target.
      if (pose?.id.startsWith('ranged.')) {
        if (!rangedRelease) {
          const shot = s.combat.projectiles.find((q) => q.execution === run && q.id === pose.id);
          const destination = shot?.destination ?? s.events.find(
            (e) => e.type === 'flight-end' && e.execution === run && e.id === pose.id
          )?.point;
          if (destination) {
            rangedRelease = { execution: run, origin: shot?.origin, destination };
          }
        }
        if (rangedRelease) s = { ...s, rangedRelease };
      }
      const frame = sample(s, instance, data, new Set(feedback.hits.keys()));
      const burst = feedback.blinkStrike;
      if (burst && s.tick >= burst.tick && s.tick - burst.tick < 16) frame.blinkStrike = burst;
      else feedback.blinkStrike = null;
      const get = (f) => {
        if (!history.has(f)) history.set(f, sample(s, instance, data, new Set(), f - frame.f));
        return history.get(f);
      };
      history.set(frame.f, frame);
      restoreDash(view);
      view.paint(frame, get);
      if (view.enemyLabels)
        view.enemyLabels.style.transform = 'scale(' + canvas.clientWidth / view.viewportWidth + ')';
      last = s;
    }
    function resize() {
      if (canvas.dimensions) {
        view.resize(...canvas.dimensions);
        if (last) paint(last);
        return;
      }
      const scale = Math.min(
        devicePixelRatio,
        1280 / canvas.clientWidth,
        780 / canvas.clientHeight
      );
      view.resize(
        Math.max(1, Math.round(canvas.clientWidth * scale)),
        Math.max(1, Math.round(canvas.clientHeight * scale))
      );
      if (last) paint(last);
    }
    resize();
    return {
      dispose,
      resize,
      receipt() {
        return { labels: last ? view.labelFrame : null, props: canvas.dataset };
      },
      lease: {
        sample: (s) => {
          restoreDash(view);
          return instance.prepareFrame(s);
        },
        get party() {
          return instance.party;
        },
        dispose() {},
      },
      observe: (s) => feedback.observe(s),
      render: paint,
      clear() {
        history.clear();
        rangedRelease = null;
        run = undefined;
        feedback.hits.clear();
        feedback.stompRings.clear();
        feedback.blinkStrike = null;
        last = null;
      },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}

// Draw-only motion between action clips. Never leave overrides in AnimationMixer:
// an unchanged channel can be skipped next time, including on an identical seek.
const dashPoses = new WeakMap();
function restoreDash(v) {
  const cache = dashPoses.get(v);
  if (!cache?.dirty) return;
  for (const entry of cache.saved) {
    entry.joint.position.copy(entry.p);
    entry.joint.quaternion.copy(entry.q);
  }
  for (let i = 0; i < 2; i++) {
    cache.rig.hands[i].copy(cache.grips[i]);
    cache.rig.feet[i].copy(cache.feet[i]);
  }
  cache.rig.root.updateWorldMatrix(true, true);
  cache.dirty = false;
}
function dashSkeleton(rig) {
  const joints = {},
    bind = {},
    skirt = [];
  const name = (b) =>
    b.name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .replace(/^mixamorig/, '');
  rig.model.traverse((o) => {
    if (!o.isSkinnedMesh || !o.skeleton) return;
    const { bones, boneInverses } = o.skeleton;
    bones.forEach((b, i) => {
      const key = name(b);
      if (joints[key]) return;
      joints[key] = b;
      const world = boneInverses[i].clone().invert();
      bind[key] = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(world));
      if (/^akoskirt.*01$/.test(key)) skirt.push(key);
    });
  });
  const back = [
    ['akolumbosacral', 0.1],
    ['spine', 0.3],
    ['akolumbarlower', 0.5],
    ['akolumbarupper', 0.7],
    ['spine1', 0.86],
    ['spine2', 0.97],
    ['akothoracicupper', 1],
  ];
  const parts = ['left', 'right'].map((side) =>
    ['upleg', 'leg', 'foot', 'toebase', 'arm', 'forearm', 'hand'].map((p) => side + p)
  );
  const keys = [
    'hips',
    ...back.map((a) => a[0]),
    'neck',
    'head',
    'leftshoulder',
    'rightshoulder',
    ...parts.flat(),
    ...skirt,
  ];
  if (!['hips', 'head', ...parts.flat()].every((k) => joints[k] && bind[k])) return null;
  const saved = [rig.root, ...keys.map((k) => joints[k]).filter(Boolean)].map((joint) => ({
    joint,
    p: new T.Vector3(),
    q: new T.Quaternion(),
    world: new T.Quaternion(),
  }));
  const source = {};
  for (const item of saved) if (item.joint !== rig.root) source[name(item.joint)] = item.world;
  return {
    rig,
    joints,
    bind,
    source,
    skirt,
    back,
    parts,
    saved,
    grips: [new T.Vector3(), new T.Vector3()],
    feet: [new T.Vector3(), new T.Vector3()],
  };
}

// Angular channels, in degrees, in the moving actor's coordinates. The
// measured clock starts at the first visible change. Each arm bends with
// the humerus, each knee with the thigh. No hand or foot uses global IK.
// time, chest pitch/yaw/bank, pelvis pitch/yaw/bank, flight,
// left thigh/knee, right thigh/knee, left upper arm/elbow, right arm/elbow,
// left/right arm abduction, left/right leg abduction, left/right foot pitch.
const runStart = [
  [0, 16, 0, 0, 5, 0, 0, 0, 20, 35, 8, 24, -12, 42, -12, 42, 12, 12, 3, 3, 0, 0],
  [3, 44, -9, -6, 14, 5, 0, 0.02, 29, 60, 20, 63, 22, 46, -46, 41, 14, 24, 4, 3, 12, 16],
  [6, 61, -19, -8, 26, 9, 4, 0.105, -8, 38, 47, 118, 48, 44, -73, 27, 17, 25, 4, 5, 30, 55],
  [10, 64, -23, -8, 30, 11, 5, 0.136, -28, 20, 63, 112, 59, 53, -91, 22, 15, 23, 2, 5, 36, 41],
  [13, 61, -18, -6, 27, 10, 3, 0.09, -23, 29, 62, 91, 49, 71, -84, 28, 13, 23, 2, 4, 38, 27],
  [16, 54, -12, -5, 22, 6, 1, 0.02, -18, 46, 44, 56, 21, 74, -72, 34, 13, 20, 4, 5, 48, 8],
  [19, 38, 0, -2, 15, 1, 0, 0, 12, 87, 28, 31, -13, 70, -44, 48, 17, 17, 4, 6, 52, 1],
  [22, 23, 8, 3, 8, -4, 0, 0, 30, 94, 19, 37, -29, 62, -7, 53, 19, 16, 4, 6, 41, 4],
  [26, 12, 2, 0, 4, 0, 0, 0, 13, 30, 5, 18, -5, 23, -5, 25, 12, 12, 3, 3, 0, 0],
];
// User's late free-fight take, 288.58 s flash, 288.73 s sweep,
// 289.08 s leg recovery, 289.14 s counter. No tutorial speed factor.
const evadeKeys = [
 [0,30,0,0,9,0,0,0,24,52,12,37,10,39,-30,51,19,15,6,6,6,15],
 [3,53,-13,-20,21,4,-8,.02,34,65,-8,49,-6,38,-61,28,41,28,9,8,13,44],
 [6,73,37,-33,44,34,-10,.105,29,78,-65,42,-23,34,-50,26,33,42,8,12,36,81],
 [9,84,69,-42,62,67,-15,.17,28,84,-104,16,-31,22,-82,16,28,53,9,14,42,100],
 [13,86,73,-41,64,71,-15,.19,24,75,-105,15,-32,17,-89,14,28,56,10,14,44,101],
 [18,85,76,-36,63,76,-12,.19,21,71,-102,16,-33,16,-90,14,28,56,10,14,39,98],
 [23,80,82,-30,58,81,-10,.145,19,71,-85,23,-31,19,-83,14,31,51,10,13,37,88],
 [28,72,91,-19,51,86,-3,.095,11,52,-72,14,-24,27,-77,17,32,44,10,11,26,68],
 [32,63,93,-12,41,80,4,.025,5,23,-53,18,-15,36,-70,20,34,29,8,12,8,54],
 [36,57,65,7,26,46,4,0,18,47,15,91,-61,32,13,62,23,23,10,9,11,60],
 [41,44,30,12,20,17,6,0,48,78,3,36,-75,22,-16,51,27,19,13,13,14,20],
 [46,32,12,6,11,4,3,0,37,64,2,24,-52,32,0,45,24,16,8,9,11,13],
 [54,12,0,0,5,0,0,0,14,24,4,16,-9,25,-6,26,11,10,3,4,0,0]
];
const airKeys = [
  [0, 13, 0, 0, 7, 0, 0, 0, 49, 79, 6, 50, 31, 45, 25, 51, 20, 22, 5, 4, 17, 27],
  [4, 27, 0, 0, 9, 0, 0, 0, 72, 101, 66, 91, 49, 64, 49, 68, 27, 28, 5, 6, 19, 17],
  [7, 10, 0, 0, 6, 0, 0, 0, 87, 91, 81, 94, 16, 39, 20, 40, 61, 63, 11, 11, 7, 13],
  [12, 5, 0, 0, 2, 0, 0, 0, 48, 77, 26, 45, -6, 14, -6, 14, 78, 78, 8, 8, 29, 19],
  [17, 7, 0, 0, 1, 0, 0, 0, 26, 59, 11, 32, -11, 12, -12, 12, 79, 80, 8, 8, 33, 19],
  [21, 23, 0, 0, 8, 0, 0, 0, 11, 55, 27, 60, -7, 26, -8, 27, 61, 58, 7, 8, 32, 28],
  [26, 20, 0, 0, 6, 0, 0, 0, 8, 37, 8, 29, 50, 77, 50, 77, 33, 33, 6, 6, 17, 10],
  [32, 12, 0, 0, 4, 0, 0, 0, 12, 23, 11, 23, -12, 33, -11, 32, 13, 13, 4, 4, 0, 0],
];
// 172.44s: hands open, shoulder roll about the line of travel, then a high
// lead knee. The backward take at 189.06s keeps a different rotation axis.
const rollKeys = [
  [0, 12, 0, 0, 5, 0, 0, 0, 47, 67, 11, 41, 22, 38, 28, 59, 21, 18, 6, 4, 9, 21],
  [4, 20, -10, 3, 10, -8, 2, 0, 71, 92, 12, 48, 41, 39, 28, 47, 28, 22, 8, 4, 10, 26],
  [7, 5, -9, -4, 0, 0, 0, 0, 11, 32, 4, 20, 12, 54, 39, 69, 20, 23, 7, 5, 24, 19],
  [11, 4, 12, -3, 2, 5, 1, 0, 57, 87, 5, 18, -15, 24, 17, 20, 48, 29, 9, 6, 23, 18],
  [15, 5, 9, 5, 2, 5, 1, 0, 23, 43, 3, 17, -25, 22, 9, 23, 40, 41, 8, 6, 24, 15],
  [19, 14, -10, 0, 4, -5, 1, 0, 72, 109, 24, 65, -29, 28, -39, 23, 24, 28, 5, 6, 16, 35],
  [24, 28, -12, 2, 12, -7, 1, 0, 77, 106, 17, 83, -42, 30, -51, 27, 19, 14, 4, 5, 28, 48],
  [31, 37, -12, 1, 17, -8, 3, 0, 57, 96, 8, 76, -46, 42, -19, 44, 18, 16, 6, 6, 27, 37],
  [37, 25, -9, 0, 8, -5, 0, 0, 45, 68, 19, 64, 32, 39, -18, 38, 27, 24, 5, 7, 12, 32],
  [44, 17, 0, 0, 8, 0, 0, 0, 35, 53, 16, 41, 32, 27, 30, 33, 20, 21, 6, 5, 3, 20],
];
function travelSample(keys, time) {
  let hi = 1;
  while (hi < keys.length - 1 && time > keys[hi][0]) hi++;
  const a = keys[hi - 1],
    b = keys[hi],
    u = T.MathUtils.clamp((time - a[0]) / (b[0] - a[0]), 0, 1);
  // Hermite interpolation with zero tangent at local extrema.
  const l = keys[Math.max(hi - 2, 0)],
    r = keys[Math.min(hi + 1, keys.length - 1)];
  return a.map((v, i) => {
    const delta = b[i] - v;
    const m = (v - l[i]) * delta <= 0 ? 0 : ((b[i] - l[i]) * (b[0] - a[0])) / (b[0] - l[0]);
    const n = (r[i] - b[i]) * delta <= 0 ? 0 : ((r[i] - a[i]) * (b[0] - a[0])) / (r[0] - a[0]);
    return v + u * u * (3 - 2 * u) * delta + u * (1 - u) * ((1 - u) * m - u * n);
  });
}
// Keep the previous rendered articulation while a counter replaces the
// recovery. Never hold back the action clock or its contact/queue windows.
function carryCounter(v, s, rig) {
  let cache = dashPoses.get(v);
  const clip = s.cameraMotion ?? s.action ?? s.combat.motion;
  // Retain the actual last rendered pose, including the current aim and
  // floor correction. This is draw state only, never a queued action.
  if (
    (clip?.id === 'melee.5' || clip?.id === 'ranged.5') &&
    s.action?.canCancel &&
    !s.combat.outgoing
  ) {
    if (!cache || cache.rig !== rig) {
      cache = dashSkeleton(rig);
      if (!cache) return;
      dashPoses.set(v, cache);
    }
    const end = cache.handoff?.fromFifth
      ? cache.handoff
      : { center: new T.Vector3(), aim: new T.Quaternion() };
    const bones = cache.joints;
    for (const rec of cache.saved) (rec.exitQ ??= new T.Quaternion()).copy(rec.joint.quaternion);
    bones.hips.getWorldPosition(end.center);
    bones.hips.getWorldQuaternion(end.aim);
    end.tick = s.tick;
    end.actor = s.actor;
    end.fromFifth = clip.id;
    end.execution = s.action.execution;
    cache.handoff = end;
    return;
  }
  if (!cache?.handoff) return;
  const p = cache.handoff,
    f = clip?.frame;
  const restarting = !!p.fromFifth;
  const valid = restarting
    ? !s.airStrike &&
      !s.combat.outgoing &&
      s.action?.execution === p.execution + 1 &&
      clip?.id === (p.fromFifth === 'melee.5' ? 'melee.1' : 'ranged.1')
    : ['counter.melee', 'counter.ranged'].includes(clip?.id);
  if (
    !valid ||
    cache.rig !== rig ||
    f < 0 ||
    f >= (restarting ? 7 : 8) ||
    s.tick - f <= p.tick ||
    s.tick - f - p.tick > 6
  ) {
    cache.handoff = null;
    return;
  }
  const { joints: B, saved, parts, root = rig.root } = cache;
  const blend = T.MathUtils.smoothstep(f + 0.4, 0, restarting ? 7 : 8);
  for (const entry of saved) {
    entry.p.copy(entry.joint.position);
    entry.q.copy(entry.joint.quaternion);
  }
  const V = () => new T.Vector3(),
    Q = () => new T.Quaternion();
  for (let i = 0; i < 2; i++) {
    cache.grips[i].copy(rig.hands[i]);
    cache.feet[i].copy(rig.feet[i]);
  }
  const after = B.hips.getWorldPosition(V()),
    goal = B.hips.getWorldQuaternion(Q());
  const initialHand = B.righthand.getWorldPosition(V());
  cache.dirty = true;
  for (const entry of saved) {
    if (entry.joint === root || entry.joint === B.hips) continue;
    entry.joint.quaternion.slerp(entry.exitQ, 1 - blend);
  }
  const hips = p.center.clone();
  hips.x += s.actor.x - p.actor.x;
  hips.z += s.actor.z - p.actor.z;
  B.hips.position.copy(B.hips.parent.worldToLocal(hips.lerp(after, blend)));
  B.hips.quaternion
    .copy(B.hips.parent.getWorldQuaternion(Q()).invert().multiply(p.aim.clone().slerp(goal, blend)))
    .normalize();
  root.updateWorldMatrix(true, true);
  for (let i = 0; i < 2; i++) {
    B[parts[i][6]].getWorldPosition(rig.hands[i]);
    B[parts[i][2]].getWorldPosition(rig.feet[i]);
  }
  const sword = v.integratedEffects?.modelPools
    ?.get('BloodSword')
    ?.find((x) => x.container.visible);
  if (sword && (clip.id === 'counter.melee' || clip.id === 'melee.1')) {
    sword.container.position.add(rig.hands[1].clone().sub(initialHand));
    sword.container.updateWorldMatrix(true, true);
  }
}
// 60 Hz side views: 4.45–5.6 ordinary stride and gather,
// 159.85–161.0 sustained sprint, 181.8–183.6 turn and take-off.
// The sole moves backwards at ground velocity through the support phase.
// The return route lifts the heel before driving the knee forward.
function runningPose(t, tick, d, e, j) {
  const carry = t?.carried,
    enter = carry?.gait && d >= 0 && d < 7;
  const g = enter ? carry.gait : t?.gait;
  if (!g || e >= 0 || j >= 0 || t.air) return null;
  const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b),
    mix = T.MathUtils.lerp;
  const age = g.release == null ? -1 : (enter ? t.at - 1 : tick) - g.release;
  const phase = g.phase,
    slow = g.slow,
    fast = g.sprint,
    turn = g.turn;
  const rejoining = enter ? 1 - smooth(d, 0, 6) : d >= 0 ? smooth(d, 16, 26) : 1;
  const force = rejoining * (1 - (t.brake ?? 0));
  if (force <= 0.00001) return null;
  const launch = d < 0 ? (1 - smooth(g.age, 0, 13)) * (1 - slow) : 0;
  const stop = smooth(age, 0, 15),
    recover = smooth(age, 5, 21);
  const u = phase * Math.PI * 2;
  const twist = Math.cos(u - 0.2),
    step = Math.sin(u - 0.45);
  const half = phase % 0.5;
  const lift = travelSample(
    [
      [0, 1.047],
      [0.09, 1.002],
      [0.163, 1.016],
      [0.237, 1.057],
      [0.32, 1.098],
      [0.39, 1.095],
      [0.47, 1.062],
      [0.5, 1.047],
    ],
    half
  )[1];
  const float = Math.max(0, Math.cos((half - 0.356) * 4 * Math.PI));
  let height = mix(
    lift + 0.046 * fast * float,
    1.06 - 0.017 * Math.cos((half - 0.105) * 4 * Math.PI),
    slow
  );
  height = mix(height, 1.062, stop) - 0.034 * Math.sin(stop * Math.PI) - 0.045 * Math.abs(turn);
  const pitch = 22 + fast * 12 - 16 * slow + launch * 11 + 2.3 * Math.cos(2 * u - 0.4);
  const spiral = (10 + 4.5 * fast - 4 * slow) * twist;
  const bank = -13 * turn;
  const pose = [
    0,
    mix(pitch, 7, recover),
    mix(spiral + turn * 21, 0, recover),
    mix(bank + step * 3, 0, stop),
    mix(6 + 4 * fast - 3 * slow, 2, stop),
    mix(-twist * (8 + fast * 2) + turn * 6, 0, stop),
    mix(step * 2 + bank * 0.33, 0, stop),
    0,
  ];
  const legs = [],
    arms = [],
    spread = [],
    targets = [];
  for (let i = 0; i < 2; i++) {
    const sign = i ? -1 : 1,
      p = (phase + i * 0.5) % 1;
    const swing = Math.cos(2 * Math.PI * (p + 0.015));
    const amount = (swing + 1) * 0.5;
    const hand = mix(-26 - 7 * fast - (33 + 17 * fast) * swing, -4 - 22 * swing, slow);
    const elbow = mix(85 - 38 * amount + fast * (15 - 10 * amount), 24 - 5 * amount, slow);
    arms.push(mix(hand, -9, stop), mix(elbow, 24, stop));
    spread.push(mix(14 + 4 * amount + 4 * fast + sign * turn * 4, 11, stop));
    // Rotation fallback during transition to an authored action.
    legs.push(17 + 32 * swing, 35 + 32 * Math.max(0, -Math.sin(2 * Math.PI * p)));
    const contact = mix(0.232 - 0.026 * fast, 0.388, slow);
    const reach = (0.345 + 0.025 * fast) * (1 - slow) + g.length * 0.185 * slow;
    const heel = reach - g.length * contact;
    let z, up, angle;
    if (p < contact) {
      const f = p / contact;
      z = reach - g.length * p;
      up = 0;
      angle = -3 * (1 - smooth(f, 0, 0.24)) + (28 + fast * 6 - 9 * slow) * smooth(f, 0.52, 1);
    } else {
      const r = (p - contact) / (1 - contact);
      const arc = travelSample(
        [
          [0, heel, 0, 28 + fast * 6 - 9 * slow],
          [0.085, -0.512 - fast * 0.025, 0.078, 41],
          [0.215, -0.564 - fast * 0.046, 0.163, 52],
          [0.375, -0.508 - fast * 0.065, 0.274, 68],
          [0.49, -0.298, 0.32, 74],
          [0.59, -0.112, 0.3, 62],
          [0.725, 0.122 + fast * 0.07, 0.185, 32],
          [0.84, 0.34 + fast * 0.066, 0.094, 6],
          [0.922, reach + 0.085, 0.043, -6],
          [1, reach, 0, -3],
        ],
        r
      );
      const small = travelSample(
        [
          [0, heel, 0, 19],
          [0.21, heel - 0.044, 0.05, 37],
          [0.51, -0.048, 0.105, 28],
          [0.83, reach + 0.035, 0.054, -8],
          [1, reach, 0, -3],
        ],
        r
      );
      z = mix(arc[1], small[1], slow);
      if (r < 0.085) z = mix(heel - g.length * (p - contact), z, smooth(r, 0, 0.085));
      if (r > 0.922) z = mix(z, reach + g.length * (1 - p), smooth(r, 0.922, 1));
      up = mix(arc[2] * (1 + 0.49 * fast), small[2], slow);
      angle = mix(arc[3], small[3], slow);
    }
    // Roll about the toe during push-off. Let a foot which was airborne
    // at key-up finish its arc before bringing the other leg underneath.
    z += 0.108 * Math.sin((angle * Math.PI) / 180) * (1 - smooth(p, contact, contact + 0.14));
    const lead = Math.cos((p - 0.105) * 2 * Math.PI) > 0;
    if (lead) {
      const load = smooth(age, 0, 4);
      up *= 1 - load;
      angle *= 1 - load;
      z = mix(z, T.MathUtils.clamp(z, -0.264, 0.32), load);
    }
    const gather = lead ? smooth(age, 6, 19) : smooth(age, 0, 13);
    const gatherLift = Math.sin(gather * Math.PI) * (lead ? 0.034 : 0.092);
    const side = sign * (0.111 + 0.016 * fast + 0.018 * slow + 0.02 * Math.abs(turn));
    targets.push({
      x: side,
      z: mix(z, lead ? 0.111 : -0.052, gather),
      pitch: mix(angle, 0, gather),
      up: mix(up, 0, gather) + gatherLift,
    });
  }
  pose.push(...legs, ...arms, ...spread, 4, 4, targets[0].pitch, targets[1].pitch);
  const result = {
    pose,
    targets,
    force,
    height,
    shift: 0.012 * Math.cos(u - 0.8) * (1 - stop),
    turn,
  };
  if (g.pickup && g.release == null) {
    const u = smooth(tick - g.pickup.at + 1, 0, 9);
    const start = runningPose({ gait: g.pickup.pose }, g.pickup.at - 1, -1, -1, -1);
    for (const key of ['height', 'shift', 'turn']) result[key] = mix(start[key], result[key], u);
    for (let i = 0; i < pose.length; i++) pose[i] = mix(start.pose[i], pose[i], u);
    for (let i = 0; i < 2; i++)
      for (const key of ['x', 'z', 'pitch', 'up'])
        targets[i][key] = mix(start.targets[i][key], targets[i][key], u);
  }
  return result;
}
// Bend both leg segments about a common hinge. Use the rig's actual lengths
// and bind directions so that short legs never get stretched to meet a mark.
function solveStride(T, cache, motion, face, pos, target, V, Q, X, Y, ax, mix) {
  const { joints: B, bind, parts } = cache;
  if (!cache.limbs) {
    const link = (k, end) => ({
      length: pos(end).distanceTo(pos(k)),
      correction: Q().setFromUnitVectors(
        B[end].position.clone().normalize().applyQuaternion(bind[k]),
        V(0, -1, 0)
      ),
    });
    cache.limbs = parts.map(([hip, knee, ankle]) => [link(hip, knee), link(knee, ankle)]);
  }
  const limb = cache.limbs;
  const origin = pos('hips'),
    local = face.clone().invert();
  const hips = parts.map(([key]) => pos(key).sub(origin).applyQuaternion(local));
  const floorHeight = (a) =>
    0.159 + 0.052 * Math.sin((Math.min(45, Math.max(0, a)) * Math.PI) / 90);
  const goals = motion.targets.map((f) => V(f.x, f.up + floorHeight(f.pitch), f.z));
  let h = motion.height;
  for (let i = 0; i < 2; i++) {
    const o = hips[i],
      f = goals[i],
      [a, b] = limb[i],
      length = a.length + b.length - 0.006;
    const span = (f.x - o.x - motion.shift) ** 2 + (f.z - o.z) ** 2;
    const limit = f.y - o.y + Math.sqrt(Math.max(0, length * length - span));
    h -= Math.max(0, h - limit) * (1 - T.MathUtils.smoothstep(motion.targets[i].up, 0.003, 0.057));
  }
  const clamp = T.MathUtils.clamp;
  for (let i = 0; i < 2; i++) {
    const [thigh, knee, ankle, toe] = parts[i],
      [a, b] = limb[i],
      sign = i ? -1 : 1;
    const hip = hips[i];
    hip.x += motion.shift;
    hip.y += h;
    const axis = goals[i].sub(hip),
      reach = Math.min(axis.length(), a.length + b.length - 0.006);
    axis.normalize();
    const outside = V(sign * 0.043, 0, 1)
      .cross(axis)
      .normalize();
    const pole = axis.clone().cross(outside).normalize();
    const along = clamp(
      (a.length * a.length + reach * reach - b.length * b.length) / (2 * reach),
      0,
      a.length
    );
    const high = axis
      .clone()
      .multiplyScalar(along)
      .addScaledVector(pole, Math.sqrt(Math.max(0, a.length * a.length - along * along)));
    const low = axis.clone().multiplyScalar(reach).sub(high).normalize();
    const orient = (dir, segment) => {
      const y = dir.clone().normalize().negate(),
        z = outside.clone().cross(y).normalize();
      const frame = Q().setFromRotationMatrix(new T.Matrix4().makeBasis(outside, y, z));
      return face.clone().multiply(frame).multiply(segment.correction);
    };
    const upper = orient(high, a),
      shin = orient(low, b);
    const pitch = (Math.atan2(-low.z, -low.y) * 180) / Math.PI;
    const angle = pitch + clamp(motion.targets[i].pitch - pitch, -25, 36);
    const foot = face
      .clone()
      .multiply(ax(Y, sign * 3))
      .multiply(ax(X, angle));
    // Read all four fallback directions before changing any parent.
    const targets = [
      upper,
      shin,
      foot,
      foot.clone().multiply(ax(X, -Math.min(11, Math.max(0, angle) * 0.34))),
    ];
    const names = [thigh, knee, ankle, toe];
    if (motion.force < 0.99999) {
      for (let j = 0; j < 4; j++) {
        const k = names[j],
          old = B[k].getWorldQuaternion(Q()).multiply(bind[k].clone().invert());
        targets[j] = old.slerp(targets[j], motion.force);
      }
    }
    for (let j = 0; j < 4; j++) target(names[j], targets[j]);
  }
  return h;
}
function poseDash(v, state) {
  restoreDash(v);
  const s = state.live,
    rig = v.akoRig;
  if (!s || !rig?.model) return;
  if (s.owner !== 'ako' || s.airStrike || s.combat?.outgoing || s.combat?.motion || s.action) {
    if (s.owner === 'ako') carryCounter(v, s, rig);
    else if (dashPoses.has(v)) dashPoses.get(v).handoff = null;
    return;
  }
  const { tick, actor } = s;
  const launch = s.takeoff;
  const t = launch ?? s.travel ?? s.dash;
  const d = t?.at != null ? (t.poseAge ?? tick - t.at) : -1;
  const ct = t?.contact ?? s.evadeFX?.at;
  const e = ct == null ? -1 : tick - ct;
  const j = s.jumpAt == null ? -1 : tick - s.jumpAt;
  const walking = t?.walk ?? 0;
  const landing = t?.landAt == null ? null : tick - t.landAt;
  if (d < 0 && j < 0 && e < 0 && walking <= 0 && !(t?.brake > 0) && landing == null) {
    if (dashPoses.has(v)) dashPoses.get(v).handoff = null;
    return;
  }
  let cache = dashPoses.get(v);
  if (!cache || cache.rig !== rig) {
    cache = dashSkeleton(rig);
    if (!cache) return;
    dashPoses.set(v, cache);
  }
  const { joints: B, bind, skirt, back, parts, saved } = cache;
  const { root } = rig;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
    Q = () => new T.Quaternion(),
    rad = Math.PI / 180;
  const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b),
    mix = T.MathUtils.lerp;
  const X = V(1),
    Y = V(0, 1),
    Z = V(0, 0, 1);
  const ax = (axis, a) => Q().setFromAxisAngle(axis, a * rad);
  const ang = (x = 0, y = 0, z = 0) =>
    Q().setFromEuler(new T.Euler(x * rad, y * rad, z * rad, 'YXZ'));
  const pos = (k) => B[k].getWorldPosition(V());
  const swing = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
  const merge = (a, b, f) => a.map((x, i) => mix(x, b[i], f));
  const duration = t?.landAt != null && s.jumpAt != null ? t.landAt - s.jumpAt : 36;
  const dash = d >= 0 && d < 26,
    success = e >= 0 && e < 54,
    jump = j >= 0 && j < duration;
  const airStart = t?.jumpAt ?? s.jumpAt,
    span = Math.min(t?.landAt != null ? 44 : 32, duration - ((t?.at ?? 0) - (airStart ?? 0)));
  const flip = !!(t?.air || t?.airborne) && d >= 0 && span >= 21 && d < span && e < 0;
  const transfer = launch ? 1 - smooth(j, 0, 7) : 0;
  const travel = walking > 0 ? Math.min(1, walking) * (launch ? transfer : 1) : 0;
  const alphaDash = dash ? smooth(d + 1, 0, 5) * (1 - smooth(d, 19, 26)) : 0;
  const alphaEvade = success ? smooth(e + 1, 0, 5) * (1 - smooth(e, 45, 54)) : 0;
  const alphaJump = jump ? smooth(j + 1, 0, 6) * (1 - smooth(j, duration - 6, duration)) : 0;
  const carried = t?.carried;
  const fromRun = carried
    ? Math.max(
        carried.walk,
        carried.brake ?? 0,
        carried.dashAge >= 0 ? 1 - smooth(carried.dashAge, 19, 26) : 0,
        carried.hitAge >= 0 ? 1 - smooth(carried.hitAge, 45, 54) : 0
      )
    : 0;
  const plant =
    landing == null || success
      ? 0
      : smooth(landing, -5, 2) * (1 - smooth(landing, 3, 12)) * (1 - travel);
  const w = Math.max(
    alphaDash,
    alphaEvade,
    alphaJump,
    plant,
    t?.brake ?? 0,
    travel,
    fromRun * (1 - smooth(d, 3, 6)),
    flip ? smooth(d + 1, 0, 5) * (1 - smooth(d, span - 5, span)) : 0
  );
  if (w <= 1e-5) {
    cache.handoff = null;
    return;
  }
  const r0 = actor.yaw ?? 0,
    theta = t?.yaw ?? r0;
  const travelYaw = t?.facing ?? theta;
  let yaw = launch ? r0 + swing(r0, travelYaw) * transfer : travelYaw;
  if (d >= 0 && d < 7)
    yaw =
      travelYaw +
      swing(travelYaw, carried?.heading ?? t?.origin?.yaw ?? 0) * (1 - smooth(d + 1, 0, 7));
  const face = Q().setFromAxisAngle(Y, yaw);
  const gait = t?.phase ?? 0;
  const phaseA = gait * 2 * Math.PI,
    run = Math.sin(phaseA),
    rise = Math.sin(phaseA * 2 - 0.8);
  const cycle = [0, 25 + 2 * rise, -13 * run, 3 * run, 8, 7 * run, 2 * run, 0.028 * (1 + rise)];
  const legs = [],
    elbows = [],
    feet = [];
  for (const z of [1, -1]) {
    const a = z * run,
      b = z * Math.cos(phaseA);
    const lift = Math.max(0, b);
    const bend = 18 + 82 * lift + 17 * Math.max(0, a);
    const thigh = 11 + 36 * a + 38 * lift;
    legs.push(thigh, bend);
    elbows.push(-23 - 37 * a, 74 - 11 * a);
    feet.push(Math.max(-7, Math.min(58, bend - thigh - 6)));
  }
  cycle.push(...legs, ...elbows, 17, 17, 4, 4, ...feet);
  const motion = runningPose(t, launch ? s.jumpAt - 1 : tick, d, e, launch ? -1 : j);
  if (launch && motion) motion.force *= transfer;
  if (motion) for (let k = 0; k < cycle.length; k++) cycle[k] = motion.pose[k];
  function groundPose(d, e, travel, slowing, air, step) {
    let action = cycle.slice();
    const dash = d >= 0 && d < 26,
      success = e >= 0 && e < 54;
    if (slowing && !success && !dash && (!motion || step?.mode === 'brake')) {
      const sink = Math.sin(travel * Math.PI);
      action[1] -= sink * 19;
      action[8] += sink * 12;
      action[9] += sink * 18;
      action[10] += sink * 12;
      action[11] += sink * 18;
      action[16] += 12 * sink;
      action[17] += 12 * sink;
    }
    if (dash) {
      const moving = travelSample(runStart, d);
      if (!air) {
        // Heel takes the brake first; hips drop behind the lead leg before
        // both feet gather. Holding a direction instead carries the run.
        const stop = 0.76 * smooth(d, 17, 21) * (1 - smooth(d, 21, 26)) * (1 - travel);
        const brake = [
          0, 1, -16, 7, -6, 14, -4, 0, 23, 87, 51, 18, -51, 32, 4, 73, 38, 24, 13, 4, 27, -13,
        ];
        action = merge(moving, brake, stop);
      } else action = moving;
      action = merge(action, cycle, smooth(d, 16, 26) * travel);
    }
    if (success) {
      const weight = smooth(e + 1, 0, 5);
      const evade = travelSample(evadeKeys, e);
      action = merge(action, evade, weight * (1 - travel * smooth(e, 36, 49)));
      const sweep = smooth(e, 3, 10) * (1 - smooth(e, 19, 32));
      action[1] += 18 * sweep;
      action[4] += 10 * sweep;
    }
    // The long release at 195.10 is a skid with one foot ahead. Choose
    // the lead from the last stride instead of swapping the feet mid-step.
    if (step?.brake > 0 && !success && !air) {
      const u = step.leadLeft ? 1 : -1;
      const brace = step.leadLeft
        ? [64, 49, -16, 50, -47, 32, 42, 42, 38, 29, 6, 7, -4, 39]
        : [-16, 50, 64, 49, 42, 42, -47, 32, 29, 38, 7, 6, 39, -4];
      action = merge(action, [0, 5, 16 * u, -3 * u, 1, -14 * u, -3 * u, 0, ...brace], step.brake);
    }
    return action;
  }
  let action = groundPose(d, e, travel, t?.slowing, t?.air || t?.airborne, t);
  if (jump && !success && (!dash || t?.air || t?.airborne)) {
    const up = t?.landAt != null ? Math.min(1, actor.y / 1.25) : Math.sin((j / 36) * Math.PI);
    const rising = [
      0,
      13,
      -9,
      5,
      4,
      7,
      3,
      0,
      19 + 38 * up,
      40 + 30 * up,
      2,
      39 + 24 * up,
      -24,
      49,
      19,
      47,
      26 + 12 * up,
      30 + 11 * up,
      6,
      7,
      8,
      24,
    ];
    action = launch
      ? merge(rising, action, transfer)
      : dash && span < 21
        ? merge(rising, action, smooth(d + 1, 0, 4) * (1 - smooth(d, 12, 21)))
        : rising;
  }
  let somersault = 0,
    rollTurn = 0;
  if (flip) {
    if (t?.backFlip === false) {
      const frame = (44 * d) / span;
      action = merge(
        action,
        travelSample(rollKeys, frame),
        smooth(frame, 0, 4) * (1 - smooth(frame, 36, 44))
      );
      somersault = travelSample(
        [
          [0, 0],
          [4, 12],
          [7, 42],
          [11, 53],
          [15, 49],
          [19, 32],
          [24, 10],
          [28, 0],
          [44, 0],
        ],
        frame
      )[1];
      rollTurn =
        360 *
        travelSample(
          [
            [0, 0],
            [4, 0.015],
            [7, 0.18],
            [10, 0.47],
            [13, 0.75],
            [16, 0.94],
            [20, 1],
            [44, 1],
          ],
          frame
        )[1];
    } else {
      const frame = (32 * d) / span;
      action = merge(
        action,
        travelSample(airKeys, frame),
        smooth(frame, 0, 4) * (1 - smooth(frame, 24, 32))
      );
      somersault =
        -360 *
        travelSample(
          [
            [0, 0],
            [2, 0.04],
            [7, 0.425],
            [10, 0.5],
            [14, 0.56],
            [18, 0.72],
            [23, 0.945],
            [26, 1],
            [32, 1],
          ],
          frame
        )[1];
    }
  }
  if (landing != null && landing < 0 && !success) {
    // Open the shoulders as the body comes out of the roll. One foot
    // reaches first, then both knees take the weight after touchdown.
    const open = smooth(landing, -17, -10) * (1 - smooth(landing, -4, 0));
    const raise = smooth(landing, -13, -5);
    action = merge(
      action,
      [
        0,
        13 - 11 * raise,
        -11,
        3,
        7,
        5,
        2,
        0,
        50 - 27 * raise,
        68 - 32 * raise,
        -9,
        73,
        78 + 34 * raise,
        29,
        45 + 47 * raise,
        43,
        31 + 12 * raise,
        39 + 9 * raise,
        7,
        6,
        11,
        56,
      ],
      open
    );
  }
  if (plant > 0) {
    const sink = smooth(landing, -4, 2);
    action = merge(
      action,
      [
        0,
        15 + 16 * sink,
        -9,
        4,
        9,
        6,
        1,
        0,
        24 + 21 * sink,
        36 + 31 * sink,
        10 + 9 * sink,
        28 + 29 * sink,
        -29,
        37,
        -12,
        51,
        32,
        28,
        7,
        6,
        3,
        12,
      ],
      plant
    );
  }
  if (carried && d >= 0 && d < 7) {
    const prior = groundPose(
      carried.dashAge,
      carried.hitAge,
      carried.walk,
      carried.slowing,
      false,
      carried
    );
    action = merge(action, prior, 1 - smooth(d, 0, 6));
  }
  const sweep = success ? smooth(e, 3, 10) * (1 - smooth(e, 19, 32)) : 0;
  const [, lean, twist, roll, hip, hipYaw, hipRoll, fly] = action;
  root.updateWorldMatrix(true, true);
  for (const entry of saved) {
    entry.p.copy(entry.joint.position);
    entry.q.copy(entry.joint.quaternion);
    entry.joint.getWorldQuaternion(entry.world);
  }
  for (let i = 0; i < 2; i++) {
    cache.grips[i].copy(rig.hands[i]);
    cache.feet[i].copy(rig.feet[i]);
  }
  cache.dirty = true;
  const originalHips = pos('hips');
  root.position.y = actor.y ?? 0;
  // Apply a turn to the actor parent once. Keep the pelvis in local
  // alignment instead of winding it by 180 degrees to fight the parent.
  root.quaternion.premultiply(Q().setFromAxisAngle(Y, swing(r0, yaw)));
  root.updateWorldMatrix(true, true);
  const qTurn = face.clone().multiply(ax(X, somersault)).multiply(ax(Y, rollTurn));
  const target = (key, world) => {
    const bone = B[key];
    if (!bone) return;
    bone.quaternion
      .copy(bone.parent.getWorldQuaternion(Q()).invert().multiply(world).multiply(bind[key]))
      .normalize();
    bone.updateWorldMatrix(false, false);
  };
  const pelvis = qTurn.clone().multiply(ang(hip, hipYaw, hipRoll));
  const chest = qTurn.clone().multiply(ang(lean, twist, roll));
  target('hips', pelvis);
  for (const [key, f] of back) target(key, pelvis.clone().slerp(chest, f));
  target(
    'neck',
    qTurn.clone().multiply(ang(lean * (0.69 + 0.15 * sweep), twist * 0.92, roll * 0.57))
  );
  target(
    'head',
    qTurn
      .clone()
      .multiply(
        ang(
          lean * (0.4 + 0.27 * sweep),
          twist * (motion ? 0.42 : 0.85) + (motion?.turn ?? 0) * 12,
          roll * 0.4
        )
      )
  );
  for (let i = 0; i < 2; i++) {
    const sign = i ? -1 : 1,
      [thigh, knee, foot, toe, arm, fore, hand] = parts[i];
    const pitch = action[8 + i * 2],
      bend = action[9 + i * 2];
    const base = qTurn.clone().multiply(ang(0, hipYaw + sign * 4, sign * action[18 + i]));
    const up = base.clone().multiply(ax(X, -pitch)),
      low = up.clone().multiply(ax(X, bend));
    target(thigh, up);
    target(knee, low);
    const ankle = T.MathUtils.clamp(action[20 + i] + pitch - bend, -26, 39);
    const sole = low.clone().multiply(ax(X, ankle));
    target(foot, sole);
    target(toe, sole.clone().multiply(ax(X, -Math.min(12, Math.max(0, action[20 + i]) * 0.45))));
    const armSwing = action[12 + i * 2],
      flex = action[13 + i * 2];
    const yawArm = mix(hipYaw, twist, 0.66);
    const shoulder = qTurn.clone().multiply(ang(lean * 0.82, yawArm, roll * 0.7));
    target(i ? 'rightshoulder' : 'leftshoulder', shoulder);
    const upper = qTurn.clone().multiply(ang(-armSwing, yawArm, sign * (action[16 + i] - 90)));
    const lower = upper.clone().multiply(ax(Y, -sign * flex));
    target(arm, upper);
    target(fore, lower);
    target(hand, lower.clone().multiply(ax(Y, -sign * 4)));
  }
  let gaitHeight = 0;
  if (motion) gaitHeight = solveStride(T, cache, motion, face, pos, target, V, Q, X, Y, ax, mix);
  for (const name of skirt) {
    const i = /r01$/.test(name) ? 1 : 0,
      spread = Math.max(0, action[8 + i * 2] - 5);
    const sweep = name.includes('front')
      ? -Math.max(9, 0.82 * spread)
      : name.includes('back')
        ? 17 + Math.max(0, -action[10]) * 0.5
        : -spread * 0.2;
    target(name, pelvis.clone().multiply(ax(X, sweep - hip * 0.65)));
  }
  // Blend local rotations only after the entire goal chain has been solved.
  // The elbow and knee stay on their local hinge, even when the torso rolls.
  for (const b of saved) {
    if (b.joint === root || b.joint === B.hips) continue;
    if (w < 0.99999) b.joint.quaternion.slerp(b.q, 1 - w);
  }
  const h = saved.find((b) => b.joint === B.hips);
  if (w < 0.99999) {
    const input = h.world.clone().premultiply(Q().setFromAxisAngle(Y, swing(r0, yaw)));
    B.hips.quaternion.copy(
      B.hips.parent
        .getWorldQuaternion(Q())
        .invert()
        .multiply(input.slerp(pelvis.clone().multiply(bind.hips), w))
    );
  }
  root.updateWorldMatrix(true, true);
  const center = pos('hips');
  let low = Infinity;
  for (const side of parts) {
    const f = pos(side[2]),
      toe = pos(side[3]);
    low = Math.min(low, f.y - 0.144, toe.y - 0.047);
  }
  let height = mix(originalHips.y - (actor.y ?? 0), center.y - low + 0.012 + fly, w);
  if (jump || flip) height = mix(height, 1.055, Math.max(alphaJump, flip ? 1 : 0));
  const min = 1.104 - Math.max(0, actor.y ?? 0) * 0.93;
  if (flip && somersault < -90 && somersault > -280) height = Math.max(height, min);
  if (motion) height = mix(height, gaitHeight, w * motion.force);
  const aim = V(actor.x, (actor.y ?? 0) + height, actor.z);
  if (motion) aim.addScaledVector(X.clone().applyQuaternion(face), motion.shift * w * motion.force);
  if (!flip && (!jump || launch))
    aim.y = Math.max(aim.y, center.y - low + (motion ? 0.015 : 0.007));
  if (w < 0.99999) {
    aim.x = mix(originalHips.x, aim.x, w);
    aim.z = mix(originalHips.z, aim.z, w);
  }
  B.hips.position.copy(B.hips.parent.worldToLocal(aim));
  root.updateWorldMatrix(true, true);
  for (let i = 0; i < 2; i++) {
    rig.hands[i].copy(pos(parts[i][6]));
    rig.feet[i].copy(pos(parts[i][2]));
  }
  if (success && e >= 21) {
    for (const b of saved) (b.exitQ ??= Q()).copy(b.joint.quaternion);
    cache.handoff = { tick, center: pos('hips'), aim: B.hips.getWorldQuaternion(Q()), actor };
  } else cache.handoff = null;
}

import { Ghosts as DashSkin } from '/docs/ako/fx/ghosts.86568adc87c4cce3.js';
// All trails are sampled from committed motion. Each view owns its buffers,
// while character geometry and skeletons remain on loan from the active rig.
const dashViews = new WeakMap();
function disposeDash(v) {
  const o = dashViews.get(v);
  if (!o) return;
  const { layer, skin, brush } = o;
  layer.removeFromParent();
  for (const b of brush) {
    b.geometry.dispose();
    b.material.dispose();
  }
  skin.fog.dispose();
  skin.mat.dispose();
  skin.depth.dispose();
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
function drawDash(v, state, c) {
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
  const { layer, skin: g, brush } = dashViews.get(v) ?? dashLayer(v);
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
    v.akoRig.root.updateWorldMatrix(true, true);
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
      if (v.airModel) v.airModel.visible = false;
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
