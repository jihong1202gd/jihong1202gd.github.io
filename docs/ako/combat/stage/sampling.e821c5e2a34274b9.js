import { moveDoes, moveOf } from '/docs/ako/moves.c350cd148c79944a.js';
import { bloodFocus } from '/docs/ako/fx/blink-center.217cc464571c9fe6.js';
import { volumeAt } from '/docs/ako/combat/attack-volumes.6dead86dafe429f6.js';
import { catalog } from '/docs/ako/frame-source.2181f535fd432696.js';
import { frameState } from '/docs/ako/geometry.63d07759aa15242c.js';

// Turns a combat state into the frame a scene can draw.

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
export function sample(s, instance, data, hits, offset = 0, lensOnly = false) {
  const party = instance.party,
    pose = s.combat.motion ?? s.combat.outgoing,
    id = pose?.id;
  const spec = data.actions[id];
  const { drawnAs, drill } = moveOf(id);
  const does = moveDoes(id);
  const { p, modes } = catalog.scene(drawnAs ?? spec?.internal ?? 21);
  const second = does.continuesTake;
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
  const practiceClip = lensOnly ? undefined : instance.locate(s, offset);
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
  const rock = pose?.rock ?? (does.throwsRock ? proj?.point : null);
  const boulder = rock
    ? {
      ...base.boulder,
      ...rock,
      lift: Math.max(0, rock.y - spec.projectile.origin[1]),
      yaw: actor.yaw,
    }
    : null;
  const impact = does.throwsRock ? (proj?.destination ?? pose.impact) : null;
  if (form && impact && ['cube', 'boulder'].includes(form.type)) form.center = impact;
  // Prediction for wind-up and fade samples. Only the session can award a hit.
  let drillProjection = null;
  const shot = drill && data.actions[drill.of];
  const at = drill?.frame(pose.frame, shot.trajectory.startAt) ?? null;
  if (at !== null) {
    const { startAt, travelFrames } = shot.trajectory;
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
  if (form && does.dropsBomb && release?.destination && f >= p.attacks[0].frame) {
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
    poseFrom: null,
  };
}
