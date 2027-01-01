import { traitsOf } from '/docs/ako/actions.68a332502da2f5af.js';
import { bindCapture } from '/docs/ako/fx/blink-center.0f61e8e2f71c1c4f.js';
import { updateGeometry } from '/docs/ako/runtime/geometry-stream.ed8b2117bf18b8a9.js';
import * as THREE from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { ease, mix, rangedWrist } from '/docs/ako/geometry.4f7b3270e328f928.js';
import { at, position, meleeWindows, impactStyle, impactMarks } from '/docs/ako/impact-tools.8635fa31eea275ac.js';
import { ink, tint, strokes } from '/docs/ako/effects/strokes.91391c4844e88464.js';

const point = (x, y, z) => new THREE.Vector3(x, y, z);

export const toSceneImpacts = (impacts) =>
  impacts.map((event) => ({
    ...event,
    center: new THREE.Vector3().copy(event.center),
  }));
function mesh(scene, geometry, color, opacity) {
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const node = new THREE.Mesh(geometry, mat);
  node.visible = false;
  scene.add(node);
  return node;
}
export class AttackEffects {
  constructor(scene) {
    this.sphere = mesh(scene, new THREE.SphereGeometry(1, 27, 16), tint, 0.15);
    this.dome = mesh(
      scene,
      new THREE.SphereGeometry(1, 27, 12, -Math.PI / 2, Math.PI, 0, Math.PI / 2),
      tint,
      0.16
    );
    this.fullDome = mesh(
      scene,
      new THREE.SphereGeometry(1, 27, 13, 0, 2 * Math.PI, 0, Math.PI / 2),
      tint,
      0.16
    );
    this.cylinder = mesh(scene, new THREE.CylinderGeometry(1, 1, 1, 30, 2, true), tint, 0.16);
    this.stone = mesh(scene, new THREE.DodecahedronGeometry(1, 1), 0x743a44, 0.74);
    this.flash = mesh(scene, new THREE.SphereGeometry(1, 20, 14), 0xf84572, 0.7);
    this.glimmer = mesh(scene, new THREE.SphereGeometry(1, 16, 12), 0xfbe3e8, 0.96);
    this.drillRibbon = mesh(scene, new THREE.BufferGeometry(), 0xde416f, 0.7);
    for (const [obj, half, hemisphere] of [
      [this.sphere, false, false],
      [this.dome, true, true],
      [this.fullDome, false, true],
      [this.cylinder, false, false],
    ]) {
      const color = new THREE.LineBasicMaterial({
        color: ink,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      });
      const arc = (points) =>
        obj.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), color));
      if (obj === this.cylinder) {
        for (const y of [-0.5, 0.5])
          arc(
            Array.from(
              { length: 45 },
              (_, i) =>
                new THREE.Vector3(Math.cos((i * Math.PI) / 22), y, Math.sin((i * Math.PI) / 22))
            )
          );
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          arc([
            new THREE.Vector3(Math.cos(a), -0.5, Math.sin(a)),
            new THREE.Vector3(Math.cos(a), 0.5, Math.sin(a)),
          ]);
        }
        continue;
      }
      const base = half ? -Math.PI / 2 : 0,
        span = half ? Math.PI : 2 * Math.PI;
      const make = (phi, theta) =>
        new THREE.Vector3(
          -Math.cos(phi) * Math.sin(theta),
          Math.cos(theta),
          Math.sin(phi) * Math.sin(theta)
        );
      for (const theta of hemisphere
        ? [Math.PI / 2, Math.PI / 4]
        : [Math.PI / 2, Math.PI / 4, (Math.PI * 3) / 4])
        arc(Array.from({ length: 49 }, (_, i) => make(base + (span * i) / 48, theta)));
      for (let i = 0; i <= 6; i++)
        arc(
          Array.from({ length: 25 }, (_, j) =>
            make(base + (span * i) / 6, ((hemisphere ? Math.PI / 2 : Math.PI) * j) / 24)
          )
        );
    }
    this.paths = Array.from({ length: 9 }, () => {
      const line = new THREE.Line(
        new THREE.BufferGeometry(),
        new THREE.LineBasicMaterial({ color: ink, transparent: true, depthWrite: false })
      );
      line.visible = false;
      scene.add(line);
      return line;
    });
    this.nodes = [
      this.sphere,
      this.dome,
      this.fullDome,
      this.cylinder,
      this.stone,
      this.flash,
      this.glimmer,
      this.drillRibbon,
      ...this.paths,
    ];
    this.impactNodes = Object.fromEntries(
      Object.entries(impactStyle).map(([kind, { color }]) => {
        const strokes = new THREE.LineSegments(
          new THREE.BufferGeometry(),
          new THREE.LineBasicMaterial({
            color: 0xffffff,
            vertexColors: true,
            transparent: true,
            opacity: 0.97,
            depthWrite: false,
          })
        );
        scene.add(strokes);
        const ribbons = mesh(scene, new THREE.BufferGeometry(), 0xffffff, 0.56);
        ribbons.material.vertexColors = true;
        return [kind, { strokes, ribbons, color: new THREE.Color(color), flares: [] }];
      })
    );
    this.scene = scene;
  }
  paintImpacts(events) {
    const byKind = Object.groupBy(events, (event) => event.kind);
    for (const [kind, { strokes, ribbons, color, flares }] of Object.entries(this.impactNodes)) {
      const list = byKind[kind] ?? [];
      strokes.visible = list.length > 0;
      for (const flare of flares) flare.visible = false;
      ribbons.visible = false;
      if (!strokes.visible) continue;
      const geometry = [],
        colors = [],
        sheets = [],
        sheetColors = [];
      const push = (points, light) => {
        for (let i = 1; i < points.length; i++) {
          geometry.push(points[i - 1], points[i]);
          colors.push(light.r, light.g, light.b, light.r, light.g, light.b);
        }
      };
      list.forEach((event, i) => {
        const { center, radius, strength, ring, rays } = impactMarks(event);
        if (!flares[i]) {
          flares[i] = mesh(this.scene, new THREE.SphereGeometry(1, 10, 8), color, 0.5);
        }
        const scale = radius * 0.32;
        this.show(
          flares[i],
          center,
          [scale, kind === 'pool' ? scale * 0.12 : scale, scale],
          strength * 0.54
        );
        const light = new THREE.Color(0xffebf0).lerp(color, strength);
        push(ring, light);
        rays.forEach((ray, j) => {
          const edge = j % 3 === 0 ? light.clone().lerp(new THREE.Color(0xfcd0df), 0.38) : light;
          push(ray, edge);
          if (['shards', 'petals', 'thorns'].includes(kind)) {
            sheets.push(ray[0], ray[1], ray[2], ray[2], ray[3], ray[0]);
          } else if (['splash', 'geyser', 'stone'].includes(kind)) {
            const [root, tip] = ray;
            const width = point(tip.z - root.z, 0, root.x - tip.x)
              .normalize()
              .multiplyScalar(radius * 0.08);
            sheets.push(root.clone().add(width), root.clone().sub(width), tip);
          } else return;
          const added = ['shards', 'petals', 'thorns'].includes(kind) ? 6 : 3;
          for (let k = 0; k < added; k++) sheetColors.push(edge.r, edge.g, edge.b);
        });
      });
      updateGeometry(strokes, { points: geometry, colors: colors });
      if (sheets.length) {
        ribbons.visible = true;
        updateGeometry(ribbons, { points: sheets, colors: sheetColors });
      }
    }
  }
  path(i, points, opacity = 0.82, color = ink, diagramPoints = null) {
    const line = this.paths[i];
    updateGeometry(line, { points: points });
    line.material.color.setHex(color);
    line.material.opacity = opacity;
    line.visible = true;
    line.userData.diagramPoints = diagramPoints;
  }
  show(node, point, scale, opacity) {
    node.position.copy(point);
    node.scale.set(...scale);
    node.material.opacity = opacity;
    node.visible = opacity > 0;
  }
  swordTrails(state, rig, frameAt) {
    const { p, f, mode } = state;
    const windows = traitsOf(p.actionId).trailsSword
      ? meleeWindows(p.page, p.attacks[0])
      : p.move === 'blinkSuccess' && mode.follow === 'melee'
        ? [[44, 51, 7]]
        : [];
    for (const [i, [start, end, fade, , memory]] of windows.entries()) {
      if (f <= start || f >= end + fade) continue;
      const head = Math.min(f, end);
      const tail = memory ? Math.max(start, head - memory) : start;
      const from = memory ? mix(tail, head, 0.93 * ease((f - end) / fade)) : start;
      const samples = rig
        .proxy.motionTrace(state, frameAt, start, Math.min(end, mode.end), 'sword')
        .filter((sample) => sample.frame <= f && sample.frame >= Math.floor(from));
      if (samples.length < 2) continue;
      const strength = (i === 2 ? 0.94 : 0.81) * (1 - ease((f - end) / fade));
      this.path(
        i,
        samples.map((v) => v.point),
        strength,
        ink,
        samples.map((v) => v.diagram)
      );
    }
  }
  strike(state, rig, frameAt, display) {
    const { p, f, target, form, attack } = state;
    this.nodes.forEach((node) => (node.visible = false));
    const vec = (point, y) => new THREE.Vector3(point.x, y, point.z);
    let kind = '';
    if (form?.active && form.type !== 'target') {
      const r = form.radius;
      const strength = 0.035 + 0.08 * form.alpha;
      if (traitsOf(p.actionId).dome) {
        const node = p.actionId === 'melee.2' ? this.dome : this.fullDome;
        this.show(node, vec(form.center, 0), [r, r, r], strength);
        node.rotation.y = form.yaw + Math.PI / 2;
        kind = p.actionId === 'melee.2' ? 'forward-dome' : 'dome';
      } else if (form.type === 'circle' && form.height) {
        this.show(this.cylinder, vec(form.center, form.height / 2), [r, form.height, r], strength);
        kind = 'cylinder';
      } else if (p.actionId === 'ranged.5' || form.type === 'shot') {
        this.show(this.sphere, vec(form.center, form.altitude), [r, r, r], strength);
        kind = p.actionId === 'ranged.5' ? 'blast-sphere' : 'moving-sphere';
      } else if (form.type === 'cube') {
        kind = 'cube';
      }
    }
    if (p.move === 'shot' && form?.active && form.launch && f < attack.frame + 8) {
      const muzzle = position(form.launch, form.caster.y + rangedWrist[p.move][1]);
      const tip = position(form.center, form.altitude);
      const tail = muzzle.clone().lerp(tip, ease((f - attack.frame) / 8) * 0.58);
      if (tail.distanceToSquared(tip) > 0.005) {
        const strength = 1 - ease((f - attack.frame) / 8);
        this.path(7, [tail, tip], strength, 0xab2858);
        this.path(
          8,
          [tail.clone().add(point(0, 0.038, 0)), tip.clone().add(point(0, 0.038, 0))],
          strength,
          0xf277a5
        );
      }
    }
    if (p.guide && f >= 25 && f <= 32) {
      const v = 1 - ease((f - 25) / 7);
      this.show(
        this.flash,
        vec(target, target.h + (target.y ?? 0)),
        [0.3 + 0.15 * (1 - v), 0.18, 0.3],
        v * 0.85
      );
      this.path(0, [vec(target, target.h + 0.7), vec(target, target.h)], v * 0.85, 0xd4466e);
    }
    this.swordTrails(state, rig, frameAt);
    strokes[p.actionId]?.(this, state, { rig, frameAt, volumeOnly: display?.volumeOnly });
    const { counter } = state;
    if (counter) {
      const { part, focus, projectile } = counter;
      if (part === 'catch' || part === 'compress') {
        const cap = bindCapture(state);
        if (cap && !rig.integratedEffects?.extra)
          this.show(
            this.sphere,
            vec(focus, focus.y),
            [cap.xz, cap.y, cap.xz],
            0.06 + 0.14 * cap.catchUp
          );
      } else if (part === 'rupture' && counter.hit && !rig.integratedEffects?.extra) {
        const scale = mix(1.28, 2.85, ease((f - 18) / 6));
        this.show(
          this.flash,
          vec(focus, focus.y),
          [scale, scale * 0.7, scale],
          0.44 * (1 - ease((f - 18) / 6))
        );
      } else if (projectile) {
        const { point } = projectile;
        this.show(this.glimmer, vec(point, point.y), [0.24, 0.24, 0.24], 0.86);
      }
    }
    if (state.pursuit?.direction === 'side') {
      const z = state.pursuit.distance + 2.25;
      this.path(
        2,
        [
          new THREE.Vector3(-1.2, 0.04, z),
          new THREE.Vector3(-1.2, 1.75, z),
          new THREE.Vector3(1.2, 1.75, z),
          new THREE.Vector3(1.2, 0.04, z),
          new THREE.Vector3(-1.2, 0.04, z),
        ],
        0.78,
        0x687384
      );
    }
    if (state.pursuit?.height > 0 && f >= 12) {
      this.path(0, [vec(target, 0.08), vec(target, state.pursuit.height + 0.08)], 0.72, 0x967444);
      this.show(this.glimmer, vec(target, 0.06), [0.57, 0.045, 0.57], 0.62);
    }
    if (state.pursuit?.projectile && f < 12) {
      const t = 1 - f / 12;
      this.show(
        this.glimmer,
        vec({ x: 0, z: state.pursuit.distance * t }, 1.08),
        [0.16, 0.16, 0.16],
        0.9
      );
    }
    const part = state.incomingAction ?? 0;
    if (part > 0 && part < 1) {
      const here = state.incoming;
      const start = {
        ...here,
        z: here.z + (state.cycleFrame === undefined ? 0.7 * part : 0),
        y: 0,
      };
      const heal = state.pilot === 'verina';
      const color = heal ? 0x718849 : 0x2a80b4;
      const center = at(start, 0, heal ? 0.6 : 1.04, heal ? 0 : 0.56);
      this.path(
        8,
        Array.from({ length: 24 }, (_, i) => {
          const a = (i / 23) * Math.PI * (heal ? 2 : 1.24);
          return at(
            start,
            Math.cos(a) * (heal ? 0.95 : 1.47),
            heal ? 0.12 : mix(1.49, 0.57, i / 23),
            Math.sin(a) * (heal ? 0.95 : 1.47)
          );
        }),
        0.88 * Math.sin(part * Math.PI),
        color
      );
      this.show(this.glimmer, center, [0.16, 0.22, 0.2], 0.66 * Math.sin(part * Math.PI));
    }
    rig.canvas.dataset.volume = kind;
  }
}
