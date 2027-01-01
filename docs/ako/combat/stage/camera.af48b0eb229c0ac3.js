import { traitsOf } from '/docs/ako/actions.c9deae948f76b599.js';
import { moveDoes, moveOf } from '/docs/ako/moves.c350cd148c79944a.js';
import { partnerLens } from '/docs/ako/partner.039cc9e18632a0aa.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { e31Shots, introCamera32 } from '/docs/ako/scene/lenses.d91cdd1cbe276c82.js';

// The live camera: its authored takes, the blink and the handover between two members.

// Keep the live gameplay camera on the current pilot across an actor hand-off.
// All transitions use combat ticks. The outgoing attack must not drive the lens.

const entryCameras = new WeakMap();
function handoffCamera(c, state) {
  const live = state.live;
  if (!live) return;
  // The first five intro samples are the hidden pre-entry stage. Aim the
  // camera at the target's ground position from the beginning of the cut.
  const action = live.combat.motion;
  if (moveDoes(action?.id).landsOnTarget && action.frame < 5) {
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
      moveDoes(trail?.id).leaves ? trail.frame : live.combat.party.pendingOutro != null ? -1 : 100;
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
// motion: the action to frame, when the page draws it itself. false lets go
// of the last shot, so the next one starts without a blend. Returns the shot.
function e31LiveCamera(c, state, motion = state.live.combat.motion) {
  const s = state.live,
    { tick, view, actor: a } = s,
    p = motion;
  if (motion === false || s.owner !== 'ako' || state.swapped) {
    e31LiveCameras.delete(c);
    return;
  }
  const does = moveDoes(p?.id);
  const token = p?.id ?? '',
    family = token.split('.')[0],
    i = Number(token.slice(-1));
  const row = i >= 1 && i <= 5 && p?.source && e31Shots[family];
  const prior = e31LiveCameras.get(c);
  const prev = tick > 0 && prior && tick >= prior.tick && tick - prior.tick <= 12 ? prior : null;
  let key = 'free',
    f = -1;
  const intro = does.landsOnTarget && p.source;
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
  const success = does.answers,
    counter = does.counters;
  const reply = counter || (does.mayFollowReply && !!(prev?.reply || prev?.arc));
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
  const { footRoom } = moveOf(token);
  if (footRoom && p.frame >= footRoom[0] && p.frame <= footRoom[1]) {
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    const foot = c.position.clone().set(a.x, a.y, a.z).project(c);
    if (foot.y < -0.9 && foot.y > -1.7 && foot.z >= -1 && foot.z <= 1 && Math.abs(foot.x) <= 1) {
      const width = c.aspect * 1000;
      c.setViewOffset(width, 1000, 0, 500 * (-0.9 - foot.y), width, 1000);
    }
  }
  const shot = {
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
  };
  e31LiveCameras.set(c, shot);
  return shot;
}
export function camera({ camera: c, hooks }, state) {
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
  if (!swapped && imported && (imported.hit === 5 || traitsOf(state.p.actionId).entersField)) {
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
  if (hooks.frame) hooks.frame(c, state, e31LiveCamera);
  else e31LiveCamera(c, state);
  handoffCamera(c, state);
  c.updateProjectionMatrix();
  c.updateMatrixWorld();
}
