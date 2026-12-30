import { renderSizing } from '/docs/ako/runtime/render-sizing.a2e254839f588cef.js';
import { arena as practiceBounds } from '/docs/ako/combat/blink-rules.e2980ef73c07e71a.js';
import { bloodFocus } from '/docs/ako/fx/blink-center.0f61e8e2f71c1c4f.js';
import { finished } from '/docs/ako/runtime/gpu-fence.f7451c76b3bc88d5.js';
import { rockAt, volumeAt } from '/docs/ako/combat/attack-volumes.4bf71a60283d64ed.js';
import { submitPrograms } from '/docs/ako/combat/programs.ab56deb4df15dd08.js';
import { createCombat } from '/docs/ako/combat/index.6b1dbb3bdad49ba1.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { StoryboardView, e31Shots, introCamera32 } from '/docs/ako/storyboard-view.fcb388cd52835042.js';
import { characters } from '/docs/ako/runtime/character.a368c9b9ed874c10.js';
import { attachAkoRig } from '/docs/ako/ako-rig.875bec6c648e95de.js';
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
      if (view.enemyLabels) {
        const width = view.labelViewport?.w ?? view.viewportWidth;
        view.enemyLabels.style.transform = 'scale(' + canvas.clientWidth / width + ')';
      }
      last = s;
    }
    function resize() {
      if (canvas.dimensions) {
        view.resize(...canvas.dimensions);
        if (last) paint(last);
        return;
      }
      const { clientWidth, clientHeight } = canvas;
      const { w, h } = renderSizing.combat(clientWidth, clientHeight);
      if (renderSizing.mobile && view.enemyLabels)
        view.labelViewport = renderSizing.combatLabels(clientWidth, clientHeight);
      view.resize(w, h);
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

// Ground keys follow the visible launch. The evade clock begins at contact.
// Frame, chest and pelvis (pitch/yaw/bank), hip height, paired thigh/knee,
// upper arm/elbow, arm and leg spread, foot pitch and arm plane offsets.
// Air keys append rotation around the transverse and longitudinal axes.
const runStart = [
  [0, 18.2, 2.7, 2.2, 13.8, 3.9, 3.1, 1.04, 48.3, 70.6, 17.8, 98.4, -27, 73.6, -46.8, 61.5, 5, 13.2, -3.9, 1.7, 5, 24, 0.5, -0.6],
  [2, 31.8, -3.9, -3, 21.5, 9, 7.5, 0.99, 32, 76.4, 23.7, 114, -9, 59.3, -71.2, 58.8, 5, 14.4, -1.2, 3, 23, 60, -1.1, 0.1],
  [4, 45.6, -12.7, -6.9, 31.2, 13.4, 8.6, 0.92, 2.4, 81.8, 31.2, 130.7, 22.2, 49.4, -100.4, 50.3, 5.9, 15, 1, 4.6, 42, 80, -2.9, 0],
  [6, 50, -19.1, -8.8, 35.3, 14, 8.1, 0.89, -23.3, 63.4, 34, 138, 41.4, 44.6, -111.5, 40.4, 8.9, 15.9, 0.1, 5.3, 55, 67, -3.8, -1.8],
  [9, 52.3, -22.4, -7.3, 34.5, 13.9, 6.9, 0.94, -45, 35.6, 41.9, 138, 52.5, 48.6, -111.5, 26.9, 12.2, 16.3, 1.1, 5.5, 61, 69, -4.3, -2.9],
  [13, 52.3, -23.1, -7.3, 33, 13.2, 5.2, 0.96, -44.6, 32.6, 58.3, 132.8, 54.7, 57.2, -108.1, 20.8, 11.9, 13.3, 2.3, 4.7, 57, 43, -6.4, -4.9],
  [16, 50.9, -22.1, -8.6, 31.5, 11.7, 3.1, 0.95, -27.8, 60.9, 69.1, 117.6, 50.9, 56.9, -104.6, 23.5, 9.7, 9.6, 2.5, 2.6, 65, 28, -8.3, -7.4],
  [19, 52, -19.8, -9.4, 29.5, 8.7, -0.4, 0.918, -1.9, 95.6, 69.5, 88.7, 40.8, 44.7, -99.9, 33, 9.3, 6.3, 3.5, 1.1, 74, 7, -6.3, -9.5],
  [21, 51.8, -17.3, -9.2, 26.9, 6.9, -1.7, 0.896, 17.6, 109.9, 63, 69.2, 30.9, 33.1, -93.3, 42.6, 8.5, 5.2, 3.8, 0.6, 68, 0, -4.2, -9.6],
  [23, 49.7, -13.5, -8, 23.6, 3, -2.1, 0.91, 35.8, 106.8, 48.4, 66.5, 22.8, 23.3, -82.8, 53.7, 8.5, 5, 5.1, 1.2, 54, 4, -2.1, -8.6],
  [26, 40.2, -7.1, -4.6, 17.6, -2, -1.8, 0.943, 50.3, 78.4, 27.3, 66.7, 7.1, 16.6, -61.4, 69.1, 7.7, 5, 4.3, 1.7, 33, 18, 0, -6.4],
  [29, 26.4, 2.5, -2.5, 10.7, -4.8, -2, 0.982, 48.4, 38.6, 13.6, 57.9, -12.9, 18.8, -37.3, 79.4, 7.3, 5.9, 4.8, 3.9, 1, 18, 1.2, -2.5],
  [32, 16.3, 10.1, -1.8, 6.2, -5.1, -1.7, 1.02, 43.1, 33.9, 2.9, 50.9, -27.8, 25.9, -18.5, 85.8, 8.5, 6.8, 5.3, 6.2, 0, 16, 1.7, 0.5],
  [37, 8.1, 10.6, -4.8, 3.7, -7.6, -0.9, 1.026, 38.8, 42.2, -3, 42.4, -31.6, 31.6, -2.3, 93.2, 11.5, 8.8, 5.5, 5.3, 0, 16, 0.9, 1.7],
  [43, 6, 8.2, -6.6, 4.2, -10.9, 0.1, 1.04, 33.4, 45.3, -9.8, 29.4, -30.9, 28, 7.8, 86.9, 13.5, 10.4, 6.3, 5.3, 0, 16, 0.3, 1.2],
];
const evadeKeys = [
  [0, 34.4, -18, -0.7, 15.6, 0.5, 0, 1.02, 21.1, 44.5, 10.5, 74.3, 5.5, 34.7, -28.4, 43.3, 18.1, 20.2, 3.3, 5.1, 10, 45, -0.4, -0.6],
  [2, 59.6, -24.8, -16.9, 29.4, -1, -6, 0.962, 27, 59.6, -11.3, 62.3, -8.1, 29, -46, 31.7, 25.4, 41.3, 3.8, 7.8, 20, 50, 0.5, 2.7],
  [4, 80.5, 0, -33.4, 45.7, 20.2, -12.2, 0.938, 21, 64.3, -38.3, 49.8, -21.4, 24.9, -62.3, 22.9, 30.7, 57.7, 5.1, 9.7, 31, 60, 2.2, 8],
  [6, 90.3, 38.9, -42.7, 63.2, 48.8, -19.7, 1.056, 3, 52.9, -69.7, 40.5, -32.6, 19, -87.3, 14.9, 28.9, 69.3, 9.7, 10.5, 48, 88, 5.1, 16.2],
  [9, 93.9, 70.4, -41.5, 84.4, 76.4, -17.1, 1.238, -24.3, 33.4, -116.1, 35, -43.2, 10.6, -123.5, 9, 27.8, 66.2, 10.9, 8.1, 67, 113, 8.2, 27],
  [12, 91.6, 70.7, -35.6, 88, 77.7, -14.8, 1.316, -42.1, 26.9, -118.7, 33.5, -42.6, 9, -128, 9, 28, 59.5, 13, 7.3, 70, 112, 7.1, 23.4],
  [15, 86.1, 68.9, -28.1, 87.6, 74.7, -11.6, 1.36, -60.2, 22.1, -108.5, 39.8, -37.6, 9, -127.9, 9.1, 25.1, 53.1, 14.2, 8.1, 76, 111, 6.1, 18],
  [19, 80.6, 69, -19.8, 84.9, 71.8, -7.8, 1.376, -73.2, 14.1, -85.5, 62.3, -24.1, 9, -119, 9, 22.1, 47.7, 12.7, 9.8, 88, 104, 3.7, 11.5],
  [21, 77, 69.1, -13.8, 80.2, 74, -4.7, 1.346, -79.3, 11.6, -67.5, 77.7, -15.2, 9, -112.5, 9, 18.7, 44.9, 10.9, 9.8, 94, 97, 1.8, 9],
  [23, 71.7, 69.7, -7.4, 73.9, 80.1, -1.2, 1.297, -86, 9, -49, 90.5, -6.1, 10, -106, 9.5, 13.8, 41.6, 8.7, 8.2, 98, 92, 0.2, 7.4],
  [25, 67.7, 71, -1.5, 67, 86.6, 2.9, 1.242, -91.6, 9, -30.1, 88.2, 2, 12, -98.3, 10.9, 8.7, 37.8, 7.2, 7.7, 98, 89, -1.4, 5.8],
  [27, 66.1, 72.9, 3.5, 62.6, 88.6, 7.7, 1.156, -94.2, 11.4, -12.6, 71.5, 8.1, 14.1, -91, 10.6, 6, 34.4, 7.6, 8, 98, 70, -2.6, 4.4],
  [29, 65.9, 73.7, 7.6, 59.7, 85, 12.1, 1.079, -92, 16.7, -1.3, 48.1, 13.3, 16.9, -85.2, 10.4, 7.1, 33.3, 8.1, 7.1, 92, 34, -3.2, 3],
  [31, 63.4, 72.6, 9.3, 53.7, 79.6, 13.6, 1.012, -86.8, 28.7, 16.8, 34.1, 18.6, 23, -78.2, 12.1, 11.4, 33.4, 7.6, 6.3, 83, 14, -2.9, 2.2],
  [34, 57.3, 66.1, 6.7, 38.3, 63.1, 8.8, 0.927, -54.9, 49.2, 35.4, 46.4, 18.1, 33, -64.4, 18.4, 19.4, 32.9, 7.6, 7.9, 70, 13, -1.5, 1],
  [38, 47.6, 45.9, 5.2, 25, 38.7, 5.2, 0.913, -3.7, 71.3, 44.2, 52.4, 2.4, 43.5, -45.6, 28.1, 24.1, 30.4, 6.3, 9.3, 46, 6, -0.5, 0.3],
  [43, 35.5, 18.9, 5.1, 14.3, 15.3, 2.3, 0.974, 20.6, 57.6, 30.7, 40.9, -25.6, 38.6, -14.2, 40.4, 22.6, 22.5, 8.7, 8.8, 14, 5, -0.1, 0.1],
  [48, 21.4, 6.1, 2.2, 8.1, 0.8, 0.2, 1.031, 23, 44.9, 17.8, 28.6, -27.7, 31, -6, 37.1, 17.3, 15.5, 7, 7.9, 7, 2, 0, 0],
  [54, 11.8, -0.4, 0, 4.9, -0.5, 0, 1.06, 15.1, 24.7, 4.1, 15.9, -11.4, 25.1, -4.5, 27.3, 11.1, 9.9, 3, 4, 0, 0, 0, 0],
];
const rollKeys = [
  [0, 16.1, -3, -1.6, 7.3, -11.5, 0.4, 1.055, 66.4, 110.3, 14.3, 61.2, 59.7, 53.1, 72.3, 23.6, 25, 18.3, 6.2, 6.5, 27, 31, 3, 2.6, 5.9, 0],
  [2, 13, 3.3, -2, 6.6, -6.2, 1.1, 1.055, 46.3, 82.1, 14.8, 53.3, 23, 39, 46.9, 29.8, 31.6, 22.2, 6.2, 5.9, 36, 36, 3.1, 4.3, 22.3, 32.5],
  [4, 9.3, 9.9, -2.5, 5.8, -0.2, 0.4, 1.055, 20.1, 45.7, 24.6, 55.7, -5.3, 26.8, 34.7, 35.3, 40.3, 27.9, 6.7, 5.7, 17, 21, 4.5, 6.6, 40.9, 80],
  [6, 8.3, 15.4, -1.7, 6.2, 2.4, -1.5, 1.055, 11.6, 25.5, 53.1, 77.9, -18.4, 18.4, 33.2, 35.6, 49.6, 38.7, 6.7, 7.6, 24, 19, 7.1, 8, 52.2, 130.6],
  [9, 8.5, 16.1, 2.6, 6.6, -1.8, -0.9, 1.055, 21.1, 31.7, 85.6, 107.8, -25.6, 9, 24.6, 28.6, 66, 55.3, 7.3, 10.2, 21, 18, 8.8, 6.4, 53.7, 189.6],
  [11, 7.7, 9, 3.9, 5.9, -4.8, 1.2, 1.055, 37, 49.7, 69.7, 89.6, -29.2, 9, 10.5, 22.6, 65.7, 58.3, 3.9, 5.8, 24, 24, 5.6, 3.4, 52.4, 226.8],
  [13, 7.1, 1, 1.5, 4.3, -0.2, 5.3, 1.055, 86.9, 84.9, 39, 52.4, -33.3, 10.4, -11.9, 17.3, 61.3, 55.3, 2.5, 3.3, 20, 27, 2.3, 0.4, 44.7, 273.7],
  [15, 8.6, -7.2, -1.5, 4.8, -1.1, 4, 1.055, 105.8, 109.4, 31.8, 49.9, -35.6, 15.7, -37.5, 14.6, 47.5, 48.7, 2.4, 3.8, 19, 28, -0.1, -1.3, 39.5, 310.9],
  [17, 11.6, -10.7, -3.3, 7.1, -3, 2, 1.055, 101.1, 116.9, 32.6, 73.6, -35.3, 20.9, -58.5, 15.5, 34.6, 38.9, 3.4, 5.4, 22, 48, -1.4, -1.6, 30.9, 340],
  [20, 18.7, -12, -2.6, 10.7, -6.5, 2, 1.055, 89.8, 110.5, 34.8, 98.3, -40.9, 24.4, -75.5, 17, 22.7, 28.5, 4.4, 6.8, 26, 52, -1.1, -1.6, 17.7, 360],
  [23, 24.8, -10.4, -3, 13.6, -7.9, -0.2, 1.055, 81.4, 96.9, 35.8, 111.9, -43.1, 28.6, -69.8, 19.9, 18.6, 24.3, 4.2, 6.9, 25, 58, -0.5, -1.9, 11, 360],
  [27, 25.2, -7, -1.9, 14.8, -5.5, -0.3, 1.055, 72.2, 77.8, 50.2, 119.5, -26, 32.8, -22.4, 34.9, 19, 26.9, 4.9, 6.3, 18, 54, -0.2, -1.7, 0, 360],
  [31, 21.7, -3.6, -0.5, 10.3, -4.6, -0.2, 1.055, 61.9, 60.5, 62.5, 124.2, 20.9, 36.7, 39.7, 35.7, 24.8, 31.8, 5.6, 8, 21, 43, 0, -1.4, 0, 360],
  [35, 14.1, 0.1, -1.8, 8.1, -1, -1.4, 1.055, 53.7, 51.4, 65.9, 114.1, 55.1, 36.3, 93.9, 26.5, 33.1, 34, 4.4, 6.9, 19, 34, 0, -1.7, 0, 360],
  [40, 7.2, 4.1, -3.2, 5.4, 1, -2, 1.055, 49, 53.3, 55.4, 84.9, 84.6, 36.6, 116.3, 16.1, 32.7, 31.6, 3.2, 4.8, 13, 32, 0, 0, 0, 360],
  [44, 5.8, 3.1, -4.6, 4.1, 1.1, -2.1, 1.055, 41.3, 51.7, 44.7, 57.1, 96.3, 35.5, 123.5, 17.5, 33.1, 30.5, 3.1, 5.7, 7, 9, 0, 1.2, 0, 360],
];
const airKeys = [
  [0, 11.5, 9.6, 3.3, 4.8, 3.2, -1.6, 1.055, 69.6, 122.5, 47.2, 75.5, 58.2, 47.6, 62.5, 77.5, 34.8, 22.1, 6.2, 6.4, 35, 31, 12.5, -0.5, -6.9, 0],
  [2, 11.9, 4.8, 3, 6.3, -0.6, 0.3, 1.055, 69.4, 125, 28.3, 70.1, 86.3, 37.5, 53.8, 66.4, 36.7, 31.3, 6.7, 5.9, 26, 30, 5.2, -1, -36.6, 2.7],
  [4, 7.8, 2.9, 1.8, 3.7, -5.6, 1.6, 1.055, 65.5, 128.6, 11.7, 71, 90.9, 27.7, 37.1, 52.4, 49, 41.4, 7.8, 7.6, 31, 21, 3.5, -1.3, -87.2, -3.9],
  [6, 1.2, 2.2, 1, 1.2, -6.6, 0.8, 1.055, 52.2, 121, 13, 78.8, 71, 24.9, 20.5, 41.1, 68.8, 56.8, 8, 10.4, 31, 20, 4, -0.9, -138.8, -6.6],
  [8, -0.4, 0.7, 0.2, 1, -6.3, 1, 1.055, 38.6, 111.2, 18, 82.4, 44, 25.5, 9.5, 30.5, 81.8, 67.4, 8.8, 11.9, 36, 27, 2.5, -0.5, -161.4, -7.2],
  [11, 2.8, -1.8, -0.7, 2.5, -2.5, 2.1, 1.055, 39.8, 98.4, 16.6, 64.4, 12.3, 27.3, 3.3, 22.5, 87.5, 73.2, 10.3, 11.1, 29, 25, -2.1, -0.2, -183.8, -5.3],
  [14, 10.3, -4.4, -1.9, 5.2, 0, 3.3, 1.055, 56, 92.2, 19.1, 50.8, -5.9, 26.8, -0.9, 20.1, 83.2, 76.5, 10.8, 9.5, 28, 19, -7.1, 0, -203.9, -5.2],
  [17, 17, -6.2, -3.1, 7.9, 2.5, 2.9, 1.055, 64.9, 92.4, 31.6, 56.6, -14.1, 23.4, -5.7, 19.7, 72.4, 77.1, 11.1, 8.4, 29, 24, -11.7, 0.3, -223.4, -4.2],
  [20, 25.8, -5.6, -4.5, 10.3, 4.6, -0.6, 1.055, 71, 91.1, 53, 77.9, -18.4, 19.5, -7.2, 21.9, 61.2, 75.9, 10.6, 8.6, 30, 21, -11.9, 0.9, -252.6, -1],
  [23, 29.1, -0.9, -5.4, 10.6, 3.3, -1.4, 1.055, 71, 91.3, 66.4, 97.1, -22.7, 20.8, 0.3, 23.4, 49.7, 74.6, 10.2, 9.1, 37, 28, -6.3, 2.2, -273, 3.1],
  [26, 23.2, 6.1, -5.5, 5.2, 2.1, 0.4, 1.055, 66, 86.8, 70, 90.6, -26.3, 28.6, 21.3, 23.6, 45.3, 68.3, 10.1, 8, 34, 37, 0.7, 3.9, -306, 10],
  [29, 20.2, 12.3, -3.6, 5.3, 0.3, 0.8, 1.055, 58.1, 75.6, 70.3, 94.4, -24.3, 41, 51, 20.9, 47.7, 57.8, 8.6, 8, 27, 34, 9.4, 5.6, -336.9, 15.1],
  [32, 16.4, 13.5, -1, 6.9, -0.8, 0.8, 1.055, 50.6, 65.6, 69.6, 99, -6.5, 62.6, 74.1, 16.2, 56, 43.9, 6.7, 7.4, 23, 38, 15.4, 3.5, -347.3, 15.3],
  [35, 10.9, 13.6, 0.1, 5.9, -0.4, 0.4, 1.055, 42.7, 57.9, 65.4, 92.3, 25.2, 60.6, 90.4, 20.9, 53.8, 34.8, 6.5, 6.1, 19, 36, 18.8, 0.6, -360, 15.8],
  [39, 5.1, 10.5, 1, 4.7, -1, -0.1, 1.055, 36.5, 51.6, 56.9, 83.9, 70, 42.5, 99, 45.8, 40.4, 31.6, 5.6, 5.8, 17, 34, 11.6, -1, -360, 8.1],
  [44, 3.8, 8.4, 2.3, 4.6, -0.4, -0.1, 1.055, 32.6, 44, 44.5, 71, 131.5, 9, 101.1, 63.3, 28.6, 28.6, 3.9, 6.8, 12, 24, 6.1, -0.2, -360, 0],
];
const sprintKeys = [
  [22, 44.9, -0.7, 0, 22.5, 19, 0.6, 0.936, 21.6, 111.8, 51.8, 65, -13, 59.4, -43.4, 35.2, 6.3, 17.2, 5.8, 4.4, 62, 5, 3.3, 1.6],
  [24, 36.3, 15.8, 1.9, 15.4, 12, -0.3, 1.006, 42.4, 90.7, 23.9, 75, -58.4, 46.6, 1.6, 55.1, 14.3, 15.4, 6.7, 6, 37, 49, 4.1, 0.2],
  [26, 28.15, 23.65, 4.15, 13.16, 3.25, 2.75, 1.11, 52.84, 74.82, -19.49, 37.09, -80.13, 36.1, 4.62, 106.22, 22.65, 16.25, 5.1, 3.4, 25.93, 52.5, 1.65, -4.45],
  [52, 28.41, 16.5, 5.2, 14.49, 11.3, 1.6, 1.088, 28.67, 124.12, 3.69, 40.46, -70.37, 35.25, -14.92, 93.5, 19.8, 16, 7.5, 1.4, 59.25, 38.58, 2.3, -1.9],
  [54, 29.27, 20.6, 5.1, 13.7, 5.6, 3.1, 1.123, 45.43, 103.08, -10.52, 37.06, -77.44, 34.42, -2.36, 101.65, 22, 16.3, 6.4, 1.3, 41.68, 49.9, 1.3, -5.6],
  [56, 28.15, 23.65, 4.15, 13.16, 3.25, 2.75, 1.11, 52.84, 74.82, -19.49, 37.09, -80.13, 36.1, 4.62, 106.22, 22.65, 16.25, 5.1, 3.4, 25.93, 52.5, 1.65, -4.45],
  [58, 22.7, 22.7, 3.9, 11.3, 9.5, 5, 1.074, 57.2, 57.4, 10.2, 77, -72.6, 25.1, 16.2, 50.7, 26.2, 19.6, 7.1, 1.3, 9, 55, -0.1, -4],
  [60, 16.1, 21.5, 3.3, 8, 12.8, 4.8, 1.013, 52.7, 27.8, 24.1, 94.7, -67.2, 20.3, 24.1, 37.7, 25.7, 23.1, 7.2, 1.7, -11, 51, 0.3, -2.2],
  [62, 4.8, 18.3, 5.1, 1.7, 12.6, 3.6, 0.943, 49.2, 15.6, 37.8, 102.8, -63.3, 17.4, 29.3, 47.4, 22.3, 27, 7.3, 3.2, -9, 62, 1.6, -1.7],
  [64, -2.7, 13.5, 7.9, -0.8, 10.2, 3.1, 0.901, 49.5, 12.1, 45.7, 106, -58.8, 24, 23.5, 58.9, 16.7, 27.4, 6.6, 4.6, -7, 66, 2.9, -1.5],
  [66, -4.1, 8.2, 11.2, 0, 7.2, 3, 0.859, 53.6, 12.9, 54.5, 106.1, -52.8, 44.5, 15.1, 64.5, 10.6, 26, 5.7, 5.9, -6, 64, 3.5, -1.5],
  [68, -3.7, 3.8, 13.2, 0.3, 4.2, 3, 0.836, 57.3, 18.5, 61.9, 105.5, -43.9, 68.4, 5.5, 63.6, 7.1, 24.3, 5.2, 7.5, -4, 53, 3, -1.1],
  [72, -4.4, -4.7, 12.9, -0.7, 0, 3.7, 0.808, 64.3, 36.3, 71.1, 108.7, -29.6, 95.1, -16.4, 50.8, 7, 22.4, 4.2, 7.7, -2, 43, 0.6, -0.3],
  [78, -2.1, -10.1, 11.7, -0.3, 0.8, 4, 0.82, 70.2, 50.7, 71.4, 113.3, -2.3, 89, -40.1, 40.8, 10.1, 22.9, 4.4, 7.2, 0, 46, -0.8, 0.4],
  [86, 1.4, -13.4, 11.3, -0.5, 2, 4, 0.855, 68.5, 64.7, 67.5, 108.9, 6.8, 82.4, -50.9, 42.4, 10.9, 27, 3.7, 8.2, 2, 44, -0.8, 1.5],
  [97, 4.9, -14.1, 10.3, 1.9, 5.7, 3.2, 0.947, 57.2, 74.3, 36, 89.4, 7.7, 78.9, -51.2, 31.9, 9, 23.7, 3.1, 6.5, 8, 35, -2.8, -0.8],
];
const sprintCycle = [
  [24, 36.26, 24.1, 8.2, 15.14, 5, 5.5, 1.123, 53.35, 81.62, -24.8, 33.01, -80.92, 37.98, 8.2, 105.02, 23.1, 10.4, 4.2, -2.4, 40.43, 49.78, 0.9, 4.2],
  [26, 26.51, 33.9, 11.5, 14.93, -5.4, 5.2, 1.11, 49.41, 68.9, -22.93, 33.72, -79.99, 38.83, 10.7, 105.69, 20, 10.6, -3.1, 1.6, 26.28, 51.36, 4.6, 0.4],
  [28, 24.88, 33.5, 11.2, 17.9, -3.6, 3.6, 1.112, 40.73, 36.33, -22.27, 54.48, -79.38, 49.05, 7.1, 76.93, 19, 10.1, -0.8, 1.5, 11.68, 56.48, 4, 0.5],
  [30, 25.36, 31.9, 10.5, 21.36, -0.1, 3, 1.053, 33.03, 20.11, -16.52, 86.22, -75.86, 60.77, -1.96, 49.86, 17.6, 9.6, 1.9, 0.5, -4.36, 64.38, 3.3, 0.9],
  [32, 26.37, 27.5, 9.2, 22.63, 4.1, 3.8, 1.017, 27.03, 27.79, -6.69, 114.96, -68.86, 73.03, -16.26, 35.06, 15.8, 9.6, 3.2, -0.3, 1.26, 70.06, 2.5, 1],
  [34, 26.88, 19.7, 7, 20.49, 8.6, 4.5, 1.008, 17.5, 38.19, 7.54, 130.09, -55.08, 87.15, -37.03, 30.5, 13.9, 11, 3.1, -0.6, 12.68, 74.57, 1.4, 0.6],
  [36, 27.32, 9.9, 4, 16.76, 13.7, 4.3, 1.038, 4.48, 39.75, 23.4, 128.75, -37.04, 100.92, -54.1, 32.37, 12.3, 14.2, 3.3, -0.2, 27.25, 72.14, 0.3, 0.3],
  [38, 28.94, 0.3, 0.7, 14.15, 18.7, 3.4, 1.087, -10.23, 33.56, 40.88, 109.01, -21.01, 109.86, -66.19, 36.78, 11.4, 18.4, 4.4, 0.8, 41.64, 58.61, -0.8, 0.4],
  [40, 30.34, -7, -1.7, 13.26, 22.6, 2.5, 1.125, -23.29, 29.51, 52.65, 81.97, -10.0, 114.38, -72.08, 41.42, 11.3, 22.6, 5.1, 1.7, 50.79, 40.95, -1.5, 1.1],
  [42, 27.19, -11.3, -2.5, 13.27, 25, 2.4, 1.127, -24.12, 33.59, 49.65, 57.52, -4.9, 111.51, -70.21, 45.17, 11.7, 25.9, 4.9, 1.3, 52.14, 24.72, -1.7, 2],
  [44, 25.92, -12, -1.6, 14.2, 26, 2.6, 1.105, -23.03, 55.52, 43.17, 34.77, -8.5, 94.77, -62.42, 51.75, 12.5, 27.8, 4.1, -0.2, 58.21, 8.95, -1.5, 3.2],
  [46, 25.94, -9.4, 0.4, 15.84, 26.2, 2.1, 1.05, -16.68, 90.78, 36.27, 26.39, -21.14, 75.14, -49.34, 58.33, 13.6, 27.9, 3.3, -1.8, 67.37, -1.89, -0.8, 4.4],
  [48, 26.53, -3.8, 2.7, 17.07, 25.1, 1.2, 1.014, -7.61, 120.24, 29.47, 34.31, -38.04, 59.24, -37.14, 64.87, 15.2, 25.9, 3.1, -3, 70.88, 3.73, 0, 5.1],
  [50, 28.12, 3.7, 4.6, 17.21, 22.4, 0.7, 1.006, 5.06, 131.81, 19.9, 41.91, -58.77, 46.3, -23.82, 74.05, 17.1, 21.9, 4.1, -3.6, 74.18, 13.07, 0.8, 5.2],
  [52, 30.18, 12, 6, 16.24, 17.7, 1.5, 1.038, 21.8, 126.95, 5.92, 41.95, -72.1, 39.23, -8.96, 85.38, 19.1, 17.3, 5.4, -3.8, 71.23, 27.81, 1.2, 4.9],
  [54, 33.16, 19, 7.2, 15.35, 11.6, 3.4, 1.091, 40.72, 107.69, -10.67, 36.84, -78.51, 37.62, 1.71, 96.54, 21.2, 13.4, 5.4, -3.4, 56.14, 39.49, 1.2, 4.6],
  [56, 36.26, 24.1, 8.2, 15.14, 5, 5.5, 1.123, 53.35, 81.62, -24.8, 33.01, -80.92, 37.98, 8.2, 105.02, 23.1, 10.4, 4.2, -2.4, 40.43, 49.78, 0.9, 4.2],
  [58, 26.51, 33.9, 11.5, 14.93, -5.4, 5.2, 1.11, 49.41, 68.9, -22.93, 33.72, -79.99, 38.83, 10.7, 105.69, 20, 10.6, -3.1, 1.6, 26.28, 51.36, 4.6, 0.4],
  [60, 24.88, 33.5, 11.2, 17.9, -3.6, 3.6, 1.112, 40.73, 36.33, -22.27, 54.48, -79.38, 49.05, 7.1, 76.93, 19, 10.1, -0.8, 1.5, 11.68, 56.48, 4, 0.5],
];
// Two sprint contacts span 32 frames. Brake into the current lead foot on release.
function driveWeight(step, tick) {
  if (step.stop) return 1 - T.MathUtils.smoothstep(tick - step.stop.at, 0, 9);
  const pickup = step.gait?.pushOff;
  return pickup
    ? 1 - (1 - T.MathUtils.smoothstep(tick - pickup.at + 1, 0, 10)) *
        T.MathUtils.smoothstep(pickup.age, 0, 9)
    : 1;
}

function sprintPose(step, tick) {
  const phase = step.gait.phase;
  const at = ((32 * phase + 4) % 32) + 26;
  const pose = travelSample(sprintCycle, at);
  if (!step.stop) {
    const pickup = step.gait.pushOff;
    if (!pickup) return pose;
    const u = T.MathUtils.smoothstep(tick - pickup.at + 1, 0, 10);
    const skid = travelSample(sprintKeys, 54 + pickup.age);
    if (!pickup.left) oppositeStride(skid);
    const carry = (1 - u) * T.MathUtils.smoothstep(pickup.age, 0, 8);
    return pose.map((v, i) => T.MathUtils.lerp(v, skid[i], carry));
  }
  const age = tick - step.stop.at;
  const stop = travelSample(sprintKeys, 54 + age);
  if (!step.leadLeft) oppositeStride(stop);
  const weight = T.MathUtils.smoothstep(age, 0, 8);
  return pose.map((v, i) => T.MathUtils.lerp(v, stop[i], weight));
}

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
const departKeys = [
  [0, 9.5, 6.3, -2.1, 5.1, 5.8, 1, 1.052, 14.9, 37.4, 11.7, 40.4, -39.8, 9, 24.9, 36.7, 10, 16.3, 4.4, 5.9, 5, 10, 4.7, 1.6],
  [2, 10.4, 4, -3.7, 5.6, 6.1, 0, 1.036, 12.4, 34.7, 15.2, 46.9, -33, 20.8, 14.3, 41.8, 11.3, 14.8, 3.8, 5.8, 6, 12, 3.4, 1.5],
  [4, 11.3, 0.7, -4.7, 7.2, 7.5, -1.3, 1.024, 9, 31.6, 18.5, 54, -25.5, 35.1, 1.2, 44.2, 12.1, 13.1, 2.6, 6, 8, 14, 1.9, 1],
  [6, 12.2, -3, -4.9, 8.5, 12.2, -1.8, 1.016, 4.1, 28.8, 22.1, 63.1, -19.9, 52.3, -15.3, 44.6, 11.9, 11.9, 0.8, 6.8, 19, 19, 0.9, 0],
  [8, 14.1, -6.9, -3.8, 9.8, 19.1, -1.3, 1.018, -2.7, 27.9, 26.2, 69.5, -17.7, 69.7, -31.5, 43.3, 10.4, 11.7, -2.4, 7.6, 26, 18, 0.4, -1.1],
  [10, 15.7, -9.4, -3.8, 10.4, 22.4, -0.7, 1.046, -11.2, 26.4, 30.8, 60, -17.4, 81, -45.1, 41.6, 8.8, 12.1, -2.6, 5.3, 37, 11, 0, -2.1],
  [12, 16.6, -10.7, -3.5, 10.2, 22.6, -0.3, 1.076, -17, 27.1, 32.9, 47.1, -18.7, 86.6, -52.9, 43.3, 7.7, 12.3, -0.9, 2.4, 36, 12, -0.2, -2.6],
  [14, 16.6, -10.2, -3.8, 9.7, 21.5, -0.1, 1.109, -17.3, 34.3, 32.7, 33.6, -21.1, 88.4, -55.7, 48.5, 7.2, 12.2, 0.4, 0.7, 43, 6, -0.4, -2.6],
  [16, 16.3, -8.8, -4.7, 9.4, 20.5, -0.1, 1.091, -12, 48.9, 31.3, 22.6, -24.4, 87.8, -53.2, 55.1, 7.6, 11.6, 1.2, -0.6, 55, -5, -0.4, -2.2],
  [18, 15.87, -7.32, -3.34, 8.62, 17.4, -0.54, 1.029, -7.51, 66.07, 30.56, 16.6, -26.07, 79.6, -48.11, 58.26, 9.12, 10.94, 3.4, -0.17, 62, -5, -0.54, -1.91],
];
const jogKeys = [
  [-1, 16.38, -10.78, -1.88, 8.2, 14.97, -1.11, 1.064, -15.13, 52.6, 29.95, 15.02, -19.16, 79.14, -53.05, 51.42, 9.81, 11.36, 5.05, 1.08, 55.53, -5.66, -1.47, -2.84],
  [0, 15.87, -7.32, -3.34, 8.62, 17.4, -0.54, 1.029, -7.51, 66.07, 30.56, 16.6, -26.07, 79.6, -48.11, 58.26, 9.12, 10.94, 3.4, -0.17, 62, -5, -0.54, -1.91],
  [2, 15.41, -3.08, -2.74, 8.59, 16.88, -0.2, 1.002, 0.87, 85.17, 31.06, 21.16, -33.6, 70.84, -38.82, 63.53, 9.71, 10.28, 3.5, -0.63, 70, 0, 0.16, -0.59],
  [4, 15.14, 1.52, -1.5, 8.78, 15.0, 0.41, 0.994, 10.05, 100.35, 29.26, 29.48, -40.31, 59.78, -26.89, 67.41, 10.47, 9.99, 3.16, -0.96, 72, 6, 0.6, 1.37],
  [6, 15.2, 6.94, -0.27, 8.95, 11.34, 0.59, 1.003, 19.19, 110.39, 24.95, 36.69, -45.89, 48.53, -15.16, 69.51, 11.13, 10.16, 3.03, -0.97, 72, 13, 1.1, 3.45],
  [8, 15.39, 11.53, 0.9, 8.94, 6.41, 0.89, 1.018, 26.86, 111.29, 17.56, 38.57, -49.92, 39.87, -6.11, 71.87, 11.49, 10.82, 2.53, -0.41, 64, 22, 1.54, 4.58],
  [10, 15.72, 14.66, 1.97, 9.01, 1.4, 1.32, 1.035, 33.14, 101.06, 8.38, 34.63, -52.81, 35.32, -0.89, 73.81, 11.72, 11.85, 1.75, 1.18, 52, 30, 1.97, 4.85],
  [12, 16.29, 15.71, 1.75, 10.17, -7.91, 1.07, 1.048, 32.99, 76.93, -5.6, 28.64, -50.91, 36.87, -4.58, 78.68, 12.3, 11.45, 0.61, 1.2, 28.69, 35.79, 2.0, 4.68],
  [14, 16.91, 17.15, 1.9, 9.97, -11.94, 1.36, 1.075, 33.73, 56.36, -14.83, 23.75, -55.53, 37.27, -5.21, 84.0, 12.0, 11.32, -0.6, 2.51, 13.15, 38.15, 2.71, 3.99],
  [16, 17.13, 16.89, 1.7, 9.65, -14.3, 1.59, 1.102, 32.87, 36.09, -19.95, 25.42, -57.53, 40.22, -7.69, 86.51, 11.82, 10.72, -0.13, 3.74, 8.34, 40.49, 3.0, 3.34],
  [18, 16.62, 14.52, 1.58, 8.66, -15.13, 1.42, 1.102, 31.01, 21.37, -19.83, 35.13, -56.79, 45.53, -12.68, 85.39, 11.64, 9.91, 0.61, 4.83, -3.79, 50.32, 2.99, 2.51],
  [20, 16.38, 10.78, 1.88, 8.2, -14.97, 1.11, 1.064, 29.95, 15.02, -15.13, 52.6, -53.05, 51.42, -19.16, 79.14, 11.36, 9.81, 1.08, 5.05, -5.66, 55.53, 2.84, 1.47],
  [21, 15.87, 7.32, 3.34, 8.62, -17.4, 0.54, 1.029, 30.56, 16.6, -7.51, 66.07, -48.11, 58.26, -26.07, 79.6, 10.94, 9.12, -0.17, 3.4, -5, 62, 1.91, 0.54],
  [23, 15.41, 3.08, 2.74, 8.59, -16.88, 0.2, 1.002, 31.06, 21.16, 0.87, 85.17, -38.82, 63.53, -33.6, 70.84, 10.28, 9.71, -0.63, 3.5, 0, 70, 0.59, -0.16],
];
const gatherKeys = [
  [0, 15.8, -0.2, -1.6, 7.2, -5.3, -1.4, 0.994, 28.8, 27.9, 4.7, 95.4, -32.9, 62.2, -38.4, 48.3, 12.1, 11, 2.6, 5.8, 6, 72, 1.8, -0.8],
  [1, 15, -4.3, -3.1, 6.9, -1.7, -2.5, 1.003, 23.5, 32.6, 15.3, 106.5, -20.9, 67, -44.5, 41.6, 12.6, 10.8, 2.2, 5.8, 13, 72, 1.1, -1.5],
  [3, 14.6, -7.9, -4.4, 6.7, 2.1, -3.4, 1.018, 16.9, 32.3, 25.8, 106.8, -10.8, 69.1, -48.6, 37.1, 13, 10.5, 2.1, 5.9, 22, 64, 0.7, -2.2],
  [5, 14.6, -10.3, -5.6, 6.9, 5.2, -3.7, 1.035, 10.1, 28.1, 33.8, 96.7, -3.4, 68.2, -50.9, 34.4, 13.5, 10.2, 2.5, 6.3, 30, 52, 0.5, -2.7],
  [7, 14.4, -10.9, -6.4, 7.4, 6.6, -3.8, 1.056, 4.6, 23.4, 37.5, 80.8, 1.3, 64.1, -51.2, 33.1, 14.1, 9.8, 2.5, 6.6, 38, 36, 0.5, -3.1],
  [9, 12, -9.7, -6.9, 7.5, 6.2, -3.6, 1.016, 4.5, 22.3, 37.4, 65, 4.2, 57.4, -48.9, 32.4, 14.9, 9.1, 1.8, 6.3, 18, 11, 0.7, -3.4],
  [12, 9.1, -8.3, -7.6, 7.8, 6, -4.4, 1.023, 8, 28.6, 36.5, 51.4, 5.2, 49.8, -44.8, 31.2, 15.9, 7.6, 1.5, 6.1, 12, 6, 0.9, -3.6],
  [16, 8.1, -6.8, -7.7, 7.9, 5.7, -5.1, 1.031, 10.8, 43.1, 33.7, 44, 3.8, 42.9, -36.2, 27.4, 16.1, 6.3, 0.6, 6.4, 18, 5, 0.9, -3],
  [20, 7.4, -3.9, -7.1, 7.3, 4.8, -5.5, 1.045, 9.6, 46.1, 29.3, 39.5, 0.2, 37, -22.7, 22, 14.6, 5.6, -0.5, 6.6, 16, 6, 0.6, -1.9],
  [26, 7.5, 0, -5.7, 7.1, 2.8, -4.9, 1.057, 9.4, 38.2, 23.2, 34.3, -6.5, 29.5, -6.4, 15.6, 12.7, 6.2, -0.5, 6.6, 10, 4, 0.2, -0.6],
  [30, 7.6, 2.5, -5.4, 7.5, 1.6, -5.1, 1.062, 9.8, 30, 19.6, 32.7, -9.5, 22.8, 1.8, 13, 12, 7, -1, 6.7, 5, 2, 0.1, 0.1],
];
// The trunk twists against the pelvis. Drive that pair from the support
// phase, not the camera yaw or the current length of the movement vector.
function shapeRun(pose, gait, strength, sprint, turn) {
  const mix = T.MathUtils.lerp;
  const u = gait.phase * 2 * Math.PI;
  const drive = Math.cos(u + 0.4);
  const tilt = Math.cos(u - 0.67);
  const speed = sprint ? 1 : 0.65 + 0.35 * gait.strideScale;
  const torso = (sprint ? 16 : 12) * drive * speed;
  const hip = -(sprint ? 12.5 : 9.5) * Math.cos(u + 0.28) * speed;
  pose[2] = mix(pose[2], torso + 13 * turn, strength);
  pose[3] = mix(pose[3], -(sprint ? 4 : 3) * tilt - 10 * turn, strength);
  pose[5] = mix(pose[5], hip + 4 * turn, strength);
  pose[6] = mix(pose[6], (sprint ? 3.4 : 2.7) * tilt - 2.5 * turn, strength);
  for (let i = 0; i < 2; i++) {
    const sign = i ? -1 : 1;
    const arm = pose[12 + i * 2];
    const elbow = pose[13 + i * 2];
    const rad = Math.PI / 180;
    const reach = 0.236 * Math.sin(arm * rad) + 0.26 * Math.sin((arm + elbow) * rad);
    // Tuck the returning wrist toward the ribs. A backswing stays on
    // the same side instead of following the full rotation of the chest.
    // Lift the hand just as it passes the flared hem. Keep its forward
    // reach and let the wrist come back inside on the leading swing.
    const close = 1 - T.MathUtils.smoothstep(Math.abs(reach), 0.045, 0.38);
    const tuck = strength * close * T.MathUtils.clamp(76 - elbow, 0, 20);
    pose[12 + i * 2] -= tuck * (0.50 - 0.43 * reach);
    pose[13 + i * 2] += tuck;
    const plane = sign * mix(0, -13, T.MathUtils.smoothstep(reach, -0.25, 0.30));
    const spread = (sprint ? 8.0 : 7.1) + 9 * close + 1.3 * sign * turn;
    pose[16 + i] = mix(pose[16 + i], spread, strength);
    pose[18 + i] = mix(pose[18 + i], sprint ? -6.45 : -6, strength);
    pose[22 + i] = mix(pose[22 + i], plane - mix(pose[5], pose[2], 0.66), strength);
  }
}

// A cycle starts on the left foot. The second half mirrors the keyed side
// so both contacts have the same cadence. Articulation remains in actor space.
function oppositeStride(pose) {
  for (const i of [2, 3, 5, 6]) pose[i] *= -1;
  for (const [a, b] of [[8, 10], [9, 11], [12, 14], [13, 15], [16, 17], [18, 19], [20, 21], [22, 23]]) {
    [pose[a], pose[b]] = [pose[b], pose[a]];
  }
  pose[22] *= -1;
  pose[23] *= -1;
  return pose;
}

// The source camera runs at 60 Hz. Median foot exchanges are 21 ticks
// for an ordinary run and 16 for sustained movement after a dash.
function runningPose(t, tick, d, e, j) {
  const carry = t?.carried;
  const enter = carry?.gait && d >= 0 && d < 7;
  const g = enter ? carry.gait : t?.gait;
  if (!g || (e >= 0 && e < 30) || j >= 0 || t.air) return null;
  const smooth = T.MathUtils.smoothstep;
  const mix = T.MathUtils.lerp;
  const age = g.release == null ? -1 : (enter ? t.at - 1 : tick) - g.release;
  const rejoining = enter ? 1 - smooth(d, 0, 5) : e >= 30
    ? smooth(e, 31, 46)
    : d >= 0 ? smooth(d, 20, 29) : 1;
  const force = rejoining * (1 - (t.brake ?? 0));
  if (force <= 0.00001) return null;

  const phase = g.phase;
  const stride = g.strideScale ?? 1;
  const turn = g.turn;
  const right = phase >= 0.5;
  const pose = travelSample(jogKeys, (phase % 0.5) * 42);
  if (!right) oppositeStride(pose);
  const launch = d < 0 && g.departing && age < 0 ? 1 - smooth(g.age, 5, 18) : 0;
  if (launch > 0) {
    const start = travelSample(departKeys, g.age);
    for (let i = 1; i < pose.length; i++) pose[i] = mix(pose[i], start[i], launch);
  }
  // On key-up let the unloaded foot finish its swing. Support stays on
  // the same side through the gather instead of freezing both knees.
  const leftLead = Math.cos((phase - 0.11) * Math.PI * 2) >= 0;
  const gather = smooth(age, 0, 12);
  if (age >= 0) {
    const release = travelSample(gatherKeys, age);
    if (!leftLead) oppositeStride(release);
    for (let i = 1; i < pose.length; i++) {
      const leg = (i >= 8 && i <= 11) || i === 20 || i === 21;
      pose[i] = mix(pose[i], release[i], leg ? gather : smooth(age, 0, 9));
    }
  }
  // A partly deflected stick shortens the same running stride.
  const energy = 0.5 + stride * 0.5;
  pose[1] *= energy;
  pose[2] = pose[2] * energy + 19 * turn;
  pose[3] -= 12 * turn;
  pose[5] += 5 * turn;
  pose[6] -= 3 * turn;
  pose[7] = mix(1.061, pose[7], energy) - 0.034 * Math.abs(turn);
  shapeRun(pose, g, (1 - smooth(age, 0, 12)) * smooth(g.age + 1, 0, 9), false, turn);
  const targets = [];
  for (let i = 0; i < 2; i++) {
    const sign = i ? -1 : 1;
    const thigh = 8 + i * 2;
    const arm = 12 + i * 2;
    pose[thigh] = mix(14, pose[thigh], energy);
    pose[thigh + 1] = mix(37, pose[thigh + 1], energy);
    pose[arm] = mix(-22, pose[arm], 0.80 + stride * 0.20);
    pose[arm + 1] = mix(69, pose[arm + 1], 0.80 + stride * 0.20);
    pose[16 + i] += sign * turn * 5;
    // The heel moves back by exactly the distance the actor advanced.
    // Weight fades before the free knee passes the supporting foot.
    const p = ((phase + i * 0.5 + 0.25) % 1) - 0.25;
    const short = 1 - smooth(stride, 0.5, 0.94);
    const heel = smooth(p, -0.031, 0.015);
    const prepare = short * smooth(p, -0.25, -0.123);
    const toe = smooth(p, 0.255, 0.421);
    let weight = (heel + (1 - heel) * prepare) * (1 - toe);
    let pitch = -4 * (1 - smooth(p, 0, 0.062)) + 49 * smooth(p, 0.115, 0.287);
    const reachPhase = mix(Math.min(p, 0.264), T.MathUtils.clamp(p, -0.066, 0.264), short);
    let z = (0.38 - 3.57 * reachPhase) * stride + 0.114 * Math.sin(pitch * Math.PI / 180);
    let up = 0.278 * energy * smooth(p, 0.17, 0.392);
    if (p < 0) up += 0.132 * short * smooth(-p, 0, 0.175);
    if (age >= 0) {
      const leading = leftLead === (i === 0);
      const load = smooth(age, 0, leading ? 6 : 12);
      const settle = leading ? smooth(age, 8, 23) : smooth(age, 1, 15);
      const finish = leading ? 0.103 : -0.1;
      const latch = T.MathUtils.clamp(z, -0.24, 0.32);
      z = mix(mix(z, latch, load), finish, settle);
      pitch = mix(pitch, 0, load);
      up = Math.sin(settle * Math.PI) * (leading ? 0.021 : 0.065);
      weight = mix(weight, 1, load);
    }
    targets.push({ x: sign * (0.049 + 0.023 * Math.abs(turn)), z, up, pitch, weight });
  }
  const result = {
    pose, targets, force, height: pose[7],
    shift: 0.013 * Math.cos((phase - 0.115) * Math.PI * 2) * (1 - gather), turn,
  };
  if (g.pickup && g.release == null) {
    const u = smooth(tick - g.pickup.at + 1, 0, 9);
    const start = runningPose({ gait: g.pickup.pose }, g.pickup.at - 1, -1, -1, -1);
    for (const key of ['height', 'shift', 'turn']) result[key] = mix(start[key], result[key], u);
    for (let i = 0; i < pose.length; i++) pose[i] = mix(start.pose[i], pose[i], u);
    for (let i = 0; i < 2; i++) {
      for (const key of ['x', 'z', 'pitch', 'up', 'weight']) {
        targets[i][key] = mix(start.targets[i][key], targets[i][key], u);
      }
    }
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
    const support = motion.targets[i].weight ?? 1;
    h -= Math.max(0, h - limit) * support * (1 - T.MathUtils.smoothstep(motion.targets[i].up, 0.003, 0.057));
  }
  const clamp = T.MathUtils.clamp;
  for (let i = 0; i < 2; i++) {
    if (motion.targets[i].weight === 0) continue;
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
    const influence = motion.force * (motion.targets[i].weight ?? 1);
    if (influence < 0.99999) {
      for (let j = 0; j < 4; j++) {
        const k = names[j],
          old = B[k].getWorldQuaternion(Q()).multiply(bind[k].clone().invert());
        targets[j] = old.slerp(targets[j], influence);
      }
    }
    for (let j = 0; j < 4; j++) target(names[j], targets[j]);
  }
  return h;
}
// Use the ankle arc until a support foot reaches the floor. The support
// target travels backwards at ground speed while the trailing knee is free.
function supportFeet(t, d, e, tick, action, motion, launch) {
  if (!t || launch || t.air || e >= 0 || d < 0 || t.landAt != null) return motion;
  const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b);
  const sprint = t.gait?.sprint ?? 0;
  const rolling = t.mode === 'run' || t.mode === 'brake';
  const stopping = t.mode === 'settle';
  if (!stopping && (!rolling || sprint < 0.94)) return motion;
  if (d < 16 || action[7] < 0.5) return motion;
  const mixTrack = stopping ? 0.122 : T.MathUtils.lerp(0.122, 0.04, smooth(d, 19, 28));
  const targets = [1, -1].map((sign, i) => {
    const free = { x: sign * mixTrack, z: 0, pitch: 0, up: 0.2, weight: 0 };
    if (d < 26 && !i) return free;
    if (i && (stopping || d < 26)) {
      const z = travelSample([
        [16, 0.61], [19, 0.416], [21, 0.16], [23, -0.06], [25, -0.236],
        [28, -0.398], [33, -0.44], [38, -0.431], [45, -0.22],
      ], d)[1];
      const weight = smooth(d, 17.3, 19.4) * (1 - smooth(d, stopping ? 33 : 22, stopping ? 39 : 26));
      return { ...free, z, up: 0, pitch: 22 * smooth(d, 21, 28), weight };
    }
    if (stopping) {
      return { ...free, z: 0.362 + 0.09 * (1 - smooth(d, 28, 33)), up: 0,
        weight: smooth(d, 26, 29) * (1 - smooth(d, 35, 43)) };
    }
    if (t.stop && tick - t.stop.at > 6) return free;
    const phase = ((t.gait.phase + 0.5 * i + 0.25) % 1) - 0.25;
    const fade = t.stop ? 1 - smooth(tick - t.stop.at, 1, 6) : driveWeight(t, tick);
    const weight = fade * smooth(phase, -0.031, 0.016) * (1 - smooth(phase, 0.211, 0.335));
    const roll = smooth(phase, 0.1, 0.232);
    const lift = smooth(phase, 0.137, 0.325);
    const distance = Math.min(phase, 0.226);
    return { ...free, z: 0.37 - t.gait.length * distance + 0.075 * roll,
      up: 0.277 * lift, weight, pitch: -4 + 52 * roll };
  });
  return { force: 1, height: action[7], shift: 0, targets };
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
  const merge = (a, b, f) => a.map((x, i) => mix(x, b[i] ?? 0, f));
  const duration = t?.landAt != null && s.jumpAt != null ? t.landAt - s.jumpAt : 36;
  const dash = d >= 0 && d < 48 && landing == null,
    success = e >= 0 && e < 54,
    jump = j >= 0 && j < duration;
  const airStart = t?.jumpAt ?? s.jumpAt,
    span = Math.min(t?.landAt != null ? 44 : 32, duration - ((t?.at ?? 0) - (airStart ?? 0)));
  const flip = !!(t?.air || t?.airborne) && d >= 0 && span >= 21 && (d < span || (landing != null && landing < 0)) && e < 0;
  const transfer = launch ? 1 - smooth(j, 0, 7) : 0;
  const travel = walking > 0 ? Math.min(1, walking) * (launch ? transfer : 1) : 0;
  const alphaDash = dash ? smooth(d + 1.6, 0, 4) * (1 - smooth(d, 39, 48)) : 0;
  const alphaEvade = success ? smooth(e + 1, 0, 5) * (1 - smooth(e, 45, 54)) : 0;
  const alphaJump = jump ? smooth(j + 1, 0, 6) * (1 - smooth(j, duration - 6, duration)) : 0;
  const carried = t?.carried;
  const fromRun = carried
    ? Math.max(
        carried.walk,
        carried.brake ?? 0,
        carried.dashAge >= 0 ? 1 - smooth(carried.dashAge, 35, 48) : 0,
        carried.hitAge >= 0 ? 1 - smooth(carried.hitAge, 45, 54) : 0
      )
    : 0;
  const w = Math.max(
    alphaDash,
    alphaEvade,
    alphaJump,
    (t?.brake ?? 0) * (launch ? transfer : 1),
    travel,
    fromRun * (1 - smooth(d, 3, 6)),
    flip ? smooth(d + 1, 0, 4) : 0,
    landing == null || success ? 0 : smooth(landing, -7, -3) * (1 - smooth(landing, 3, 12))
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
      swing(travelYaw, carried?.heading ?? t?.origin?.yaw ?? 0) * (1 - smooth(d + 1, 0, 5));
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
  cycle.push(...legs, ...elbows, 17, 17, 4, 4, ...feet, 0, 0);
  let motion = runningPose(t, launch ? s.jumpAt - 1 : tick, d, e, launch ? -1 : j);
  if (launch && motion) motion.force *= transfer * (1 - smooth(t.gait?.sprint ?? 0, 0.55, 0.94));
  if (motion) {
    for (let k = 0; k < motion.pose.length; k++) cycle[k] = motion.pose[k];
    cycle[7] = motion.height;
  }
  function groundPose(d, e, travel, slowing, air, step) {
    let action = cycle.slice();
    const dash = d >= 0 && d < 48,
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
    if (dash && !air && !launch) {
      const moving = travelSample(runStart, d);
      action = merge(moving, cycle, smooth(d, 20, 29) * travel);
    }
    if (success) {
      const evade = travelSample(evadeKeys, e);
      const recover = smooth(e, 31, 46) * travel;
      action = merge(action, evade, smooth(e + 1, 0, 4) * (1 - recover));
    }
    if (!success && !air && step?.gait?.sprint && (step.mode === 'run' || step.mode === 'brake')) {
      const weight = (launch ? 1 : smooth(d, 19, 25)) * smooth(step.gait.sprint, 0.55, 0.94);
      if (weight > 0) {
        const stride = !launch && !step.stop && d < 26
          ? travelSample(sprintKeys, d)
          : sprintPose(step, launch ? s.jumpAt - 1 : tick);
        const damp = driveWeight(step, launch ? s.jumpAt - 1 : tick);
        shapeRun(stride, step.gait, damp, true, step.gait.turn);
        action = merge(action, stride, weight);
        if (d >= 20 && d < 26) {
          action[7] = mix(travelSample(runStart, d)[7], stride[7], weight);
        }
      }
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
    rising.push(0, 0);
    action = launch
      ? merge(rising, action, transfer)
      : dash && span < 21
        ? merge(rising, action, smooth(d + 1, 0, 4) * (1 - smooth(d, 12, 21)))
        : rising;
  }
  let somersault = 0,
    rollTurn = 0;
  if (flip) {
    const frame = Math.min(44, (44 * d) / span);
    const airborne = travelSample(t.backFlip ? airKeys : rollKeys, frame);
    action = merge(action, airborne, smooth(frame + 1, 0, 4));
    somersault = airborne[24];
    rollTurn = airborne[25];
  }
  // Keep the arms open until the feet actually reach the floor.
  if (landing != null && !success && (landing >= 0 || flip)) {
    const arrival = travelSample(t.backFlip ? airKeys : rollKeys, 44);
    const sink = smooth(landing, -2, 5);
    const brace = [0, 31, -9, 4, 15, 6, 1, 0, 50, 76, 26, 61,
      -26, 39, -11, 49, 34, 29, 7, 6, 4, 13, 0, 0];
    const catchPose = merge(arrival, brace, sink);
    action = merge(action, catchPose, smooth(landing, -5, 0) * (1 - travel));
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
    const overlap = carried.gait ? 5 : 6;
    action = merge(action, prior, 1 - smooth(d, 0, overlap));
  }
  motion = supportFeet(t, d, e, tick, action, motion, launch);
  const sweep = success ? smooth(e, 3, 10) * (1 - smooth(e, 19, 32)) : 0;
  const [, lean, twist, roll, hip, hipYaw, hipRoll, altitude] = action;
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
  // Let each hip swing forward without sweeping its knee across the
  // midline. Preserve the authored planes on jumps, dodges and attacks.
  const gaitWeight = t?.gait ? (launch ? transfer : success ? smooth(e, 31, 46)
    : d >= 0 ? smooth(d, 19, 26) : 1) : 0;
  const align = gaitWeight ? gaitWeight * driveWeight(t, launch ? s.jumpAt - 1 : tick) : 0;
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
    const lane = mix(hipYaw + sign * 4, -0.6 * sign, align);
    const base = qTurn.clone().multiply(ang(0, lane, sign * action[18 + i]));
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
    const shoulder = qTurn.clone().multiply(ang(lean * 0.82, mix(yawArm, twist, align), roll * 0.7));
    target(i ? 'rightshoulder' : 'leftshoulder', shoulder);
    const plane = yawArm + (action[22 + i] ?? 0);
    const upper = qTurn.clone().multiply(ang(-armSwing, plane, sign * (action[16 + i] - 90)));
    const lower = upper.clone().multiply(ax(Y, -sign * flex));
    target(arm, upper);
    target(fore, lower);
    const wrist = lower.clone().multiply(ax(Y, -sign * 4));
    if (align) wrist.multiply(ax(Z, sign * 19 * align));
    target(hand, wrist);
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
    const panel = /l01$/.test(name) ? 1 : /r01$/.test(name) ? -1 : 0;
    const fold = name.includes('side') ? 22 : 10;
    // The centre panel clears either knee, including the right lead.
    const lift = name.includes('front')
      ? Math.max(0, (panel ? action[8 + i * 2] : Math.max(action[8], action[10])) - 15)
      : 0;
    const hem = panel ? sweep - 0.2 * lift : Math.min(sweep, -0.97 * lift - 8);
    const fall = pelvis.clone().multiply(ax(X, mix(sweep, lift ? hem : sweep, align) - hip * 0.65));
    if (align && panel) fall.multiply(ax(Z, -panel * fold * align));
    target(name, fall);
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
  // Keep a continuous pelvis arc as the feet trade places. Ground clearance
  // is a lower bound, not the source of height in the airborne split.
  const underfoot = center.y - low + 0.012;
  const tracked = !jump && !flip && landing == null && altitude > 0.5;
  const goal = tracked ? altitude : underfoot;
  let height = mix(originalHips.y - (actor.y ?? 0), goal, w);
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
