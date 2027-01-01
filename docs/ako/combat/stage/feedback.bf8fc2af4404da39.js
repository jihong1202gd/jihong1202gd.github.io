import { moveDoes } from '/docs/ako/moves.c350cd148c79944a.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';

// Marks on the floor and on the targets.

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
export class Feedback {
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
        const does = moveDoes(e.id);
        if (does.answers) {
          const hit = s.blinkBody ?? s.enemies?.find((q) => q.id === e.target);
          if (hit && hit.id === e.target) {
            const { id, x, y, z, h, r } = hit;
            this.blinkStrike = { tick: s.tick, body: { id, x, y, z, h, r } };
          }
        }
        if (does.answers || (does.landsOnTarget && e.target === pose?.target))
          this.stompRings.add(e.target);
        else this.stompRings.delete(e.target);
      }
    for (const [key, t] of this.hits) if (t + 9 < s.tick) this.hits.delete(key);
  }
  draw(s, c) {
    this.zones.forEach((zone, i) => {
      const wall = s.walls?.[i];
      zone.visible = !!wall && !moveDoes(s.combat.motion?.id).isFilm;
      if (wall) {
        zone.position.set(wall.x, 0.016, wall.z);
        zone.scale.set(wall.r, 1, wall.r);
      }
    });
    // SK6 draws this rock. Skip only its marker before filling the four display slots.
    const pose = s.flightPose ?? s.combat.motion ?? s.combat.outgoing;
    const authoredRock = moveDoes(pose?.id).throwsRock && pose.execution != null;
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
