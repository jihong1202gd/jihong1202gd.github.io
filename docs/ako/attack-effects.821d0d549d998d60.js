import { bindCapture } from '/docs/ako/fx/blink-center.0f61e8e2f71c1c4f.js';
import { updateGeometry } from '/docs/ako/runtime/geometry-stream.ed8b2117bf18b8a9.js';
import * as THREE from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import {
  clamp,
  ease,
  mix,
  ringPoints,
  drillSpiral,
  rangedWrist,
  blinkShotFrame,
} from '/docs/ako/geometry.055ec6dfa0640f65.js';

const ink = 0x9c2f50;
const tint = 0xd85677;
const up = new THREE.Vector3(0, 1, 0);

import { createImpactModel } from '/docs/ako/impact-model.3071b1dbfb02cb3b.js';
const point = (x, y, z) => new THREE.Vector3(x, y, z);
const {
  at,
  position,
  direction,
  slamContact,
  meleeWindows,
  whipHead,
  closingJets,
  bombSpray,
  whipPhase,
  whipReach,
  impactStyle,
  impactEvents,
  heldImpacts,
  impactMarks,
} = createImpactModel(point);
export {
  slamContact,
  meleeWindows,
  whipHead,
  closingJets,
  bombSpray,
  whipPhase,
  whipReach,
  impactStyle,
  impactEvents,
  heldImpacts,
  impactMarks,
};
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
    const windows = [22, 23, 25].includes(p.page)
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
        .motionTrace(state, frameAt, start, Math.min(end, mode.end), 'sword')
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
    const { p, f, actor, target, form, mode, attack } = state;
    this.nodes.forEach((node) => (node.visible = false));
    const vec = (point, y) => new THREE.Vector3(point.x, y, point.z);
    let kind = '';
    if (form?.active && form.type !== 'target') {
      const r = form.radius;
      const strength = 0.035 + 0.08 * form.alpha;
      if (p.page === 22 || p.page === 32) {
        const node = p.page === 22 ? this.dome : this.fullDome;
        this.show(node, vec(form.center, 0), [r, r, r], strength);
        node.rotation.y = form.yaw + Math.PI / 2;
        kind = p.page === 22 ? 'forward-dome' : 'dome';
      } else if (form.type === 'circle' && form.height) {
        this.show(this.cylinder, vec(form.center, form.height / 2), [r, form.height, r], strength);
        kind = 'cylinder';
      } else if (p.page === 28 || form.type === 'shot') {
        this.show(this.sphere, vec(form.center, form.altitude), [r, r, r], strength);
        kind = p.page === 28 ? 'blast-sphere' : 'moving-sphere';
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
    if (p.page === 19 && f === 26) {
      const source = at(actor, 0, 1.42, 0.62);
      this.show(this.flash, source, [0.22, 0.22, 0.25], 0.76);
      this.show(this.glimmer, source, [0.09, 0.09, 0.1], 0.95);
      this.path(0, [source, at(actor, 0, 1.42, 1.02)], 0.9, 0xfa658e);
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
    if (p.page === 20 && f >= 20 && f < 30) {
      const t = ease((f - 20) / 10);
      this.path(
        1,
        [
          at(actor, -0.46, 1.1, 0.22),
          at(actor, -0.2, 1.35, 0.37),
          at(actor, 0, 1.48, 0.48),
          at(actor, 0.2, 1.35, 0.37),
          at(actor, 0.46, 1.1, 0.22),
        ],
        0.92 * (1 - t)
      );
    }
    if (p.page === 21) {
      const strike = p.attacks[0].frame;
      const age = f - strike;
      const [start, end, fade] = meleeWindows(21, p.attacks[0])[0];
      if (f > start && f < end + fade) {
        const origin = form?.caster ?? actor;
        const ground = at(origin, slamContact.side - 0.012, 0.035, slamContact.forward);
        const top = 2.65;
        const strength = 0.92 * (1 - ease(age / fade));
        const from = ground.clone().setY(mix(top, 0.52, ease(age / fade)));
        const to = ground.clone().setY(mix(top, ground.y, ease((f - start) / (end - start))));
        this.path(0, [from, to], strength);
      }
    }
    this.swordTrails(state, rig, frameAt);
    if (p.page === 24 && f > 4 && f < 42) {
      const { reverse, progress } = whipPhase(f, p.attacks[0].ticks);
      const heading = reverse ? mix(-1.08, 1.08, progress) : mix(1.08, -1.08, progress);
      const height = (target.y ?? 0) + target.h * 0.73;
      const wrist = rig.ako.arms[0].hand.getWorldPosition(new THREE.Vector3());
      const reach = whipReach(f);
      const points = [wrist];
      for (let j = 1; j <= 32; j++) {
        const t = j / 32,
          angle = heading + Math.sin(t * Math.PI * 2) * 0.14,
          dist = mix(0.58, p.attacks[0].radius, t);
        const point = at(
          actor,
          Math.sin(angle) * dist,
          mix(1.16, height - actor.y, t) + 0.14 * Math.sin(t * Math.PI * 2),
          Math.cos(angle) * dist
        );
        points.push(wrist.clone().lerp(point, reach));
      }
      this.path(0, points, 0.94 * reach);
      for (const [index, [start, end, decay, , hold]] of meleeWindows(
        p.page,
        p.attacks[0]
      ).entries()) {
        if (f <= start || f >= end + decay) continue;
        const head = Math.min(f, end),
          fade = ease((f - end) / decay);
        const from = mix(Math.max(start, head - hold), head, 0.93 * fade);
        const tail = Array.from({ length: 22 }, (_, i) =>
          whipHead({ ...state, f: mix(from, head, i / 21) })
        );
        this.path(1 + index, tail, 0.76 * (1 - fade), tint);
      }
    }
    if (!display?.volumeOnly) {
      if (p.page === 30) {
        const hit = p.attacks[0].frame;
        if (f > hit - 7 && f < hit + 8) {
          for (const index of [0, 1]) {
            const samples = rig
              .motionTrace(state, frameAt, hit - 7, hit, index)
              .filter((sample) => sample.frame <= f);
            if (samples.length < 2) continue;
            const direction = index === 0 ? 1 : -1;
            for (let i = 0; i < 3; i++) {
              const points = samples.map(({ frame, point }) => {
                const progress = ease((frame - hit + 7) / 7);
                return point
                  .clone()
                  .add(
                    at(
                      { ...actor, x: 0, y: 0, z: 0 },
                      direction * (i * 0.3 + progress * 0.76),
                      mix(0.48, 0.04, progress),
                      progress * 5.76
                    )
                  );
              });
              this.path(index * 3 + i, points, 0.82 * (1 - ease((f - hit) / 8)));
            }
          }
        } else if (state.boulder) {
          const { age, y, formation = 1 } = state.boulder;
          const stone = vec(state.boulder, y);
          this.show(
            this.stone,
            stone,
            [1.32, 1.5, 1.43].map((size) => size * formation),
            (0.52 + 0.16 * age) * formation
          );
          this.stone.rotation.set(f * 0.13 * age, f * 0.082 * age, 0.32);
          const w = rig.ako.arms[0].hand.getWorldPosition(new THREE.Vector3());
          const hand = w.clone();
          this.path(
            0,
            Array.from({ length: 24 }, (_, i) => {
              const t = i / 23,
                v = hand.clone().lerp(stone, t);
              v.x += 0.2 * Math.sin(t * 10 + f * 0.14) * Math.sin(t * Math.PI);
              v.y += 0.27 * Math.sin(t * 5) * Math.sin(t * Math.PI);
              return v;
            }),
            0.81 * formation
          );
        }
      }
      if (p.page === 31 && !state.attack && f > 6 && frameAt) {
        const release = frameAt((state.cycleFrame ?? f) - f + p.attacks[0].frame).form;
        if (release?.type === 'drill') {
          const turn = actor.yaw - release.caster.yaw;
          const center = vec(release.center, release.center.y)
            .sub(vec(release.caster, release.caster.y))
            .applyAxisAngle(up, turn)
            .add(vec(actor, actor.y));
          const forward = new THREE.Vector3(
            release.axis.x,
            release.axis.y,
            release.axis.z
          ).applyAxisAngle(up, turn);
          const tangent = new THREE.Vector3().crossVectors(up, forward).normalize();
          const normal = new THREE.Vector3().crossVectors(forward, tangent);
          const growth = ease((f - 6) / (p.attacks[0].frame - 6));
          const points = Array.from({ length: 28 }, (_, i) => {
            const t = i / 27,
              angle = t * 5 * Math.PI - f * 0.39;
            const radius = release.radius * (1 - t) * growth;
            return center
              .clone()
              .addScaledVector(forward, release.depth * (t - 0.5) * growth)
              .addScaledVector(tangent, Math.cos(angle) * radius)
              .addScaledVector(normal, Math.sin(angle) * radius);
          });
          this.path(0, points, 0.24 + 0.6 * growth, tint);
        }
      }
      if (form?.type === 'drill' && form.active) {
        const sheet = [];
        const strength = clamp(0.43 + 0.58 * form.alpha);
        for (const [index, strand] of drillSpiral(form, f).entries()) {
          const band = strand.map((pair) => pair.map((point) => vec(point, point.y)));
          for (let i = 1; i < band.length; i++) {
            const [aft, aftInside] = band[i - 1],
              [fore, foreInside] = band[i];
            sheet.push(aft, aftInside, fore, fore, aftInside, foreInside);
          }
          this.path(
            index,
            band.map(([rim]) => rim),
            strength * 0.83,
            0xffb3cc
          );
        }
        updateGeometry(this.drillRibbon, { points: sheet });
        this.drillRibbon.material.opacity = strength * 0.62;
        this.drillRibbon.visible = true;
      }
      if (p.page === 31 && f >= p.cuts[3] && f <= 90 && mode.n === 2) {
        const tick = p.attacks[1].ticks.findLast((frame) => frame <= f);
        const a = ease((f - tick + 1) / 4);
        const tail = 1 - ease((f - tick - 2) / 6);
        this.path(2, [at(actor, 0, 0.045, 0.4), at(actor, 0, 0.055, 4.55)], tail * 0.85);
        for (let j = 0; j < 2; j++) {
          const v = j === 0 ? 1 : -1;
          const points = Array.from({ length: 18 }, (_, i) => {
            const t = i / 17;
            return at(
              actor,
              mix(-1.45, 1.45, t) * v,
              mix(0.2, 2.6, t),
              4.5 + 0.25 * Math.sin(t * Math.PI)
            );
          });
          this.path(j, points.slice(0, Math.max(2, Math.ceil(18 * a))), tail * 0.92);
        }
      }
      if (p.page === 32 && f >= p.cuts[0] && f < 48) {
        const hit = p.attacks[0].frame;
        const burst = ease((f - hit) / 9);
        if (f >= hit)
          this.show(
            this.flash,
            at(actor, 0, 0.28, 0),
            [mix(0.45, 3.4, burst), mix(0.28, 1.1, burst), mix(0.45, 3.4, burst)],
            0.51 * (1 - burst)
          );
        for (let j = 0; j < 6; j++) {
          const a = (j * Math.PI) / 3,
            d = f < hit ? mix(0.5, 2.8, ease(f / hit)) : mix(2.8, 6, ease((f - hit) / 15));
          const stem = Array.from({ length: 12 }, (_, i) => {
            const t = i / 11,
              s = t * d,
              k = a + t * 0.26;
            return at(actor, Math.sin(k) * s, 0.08 + Math.sin(t * Math.PI) * 0.34, Math.cos(k) * s);
          });
          this.path(j, stem, 0.69 * (1 - ease((f - 34) / 14)));
        }
      }
    }
    if (p.page === 33 && f >= p.cuts[1] && f < p.cuts[3]) {
      for (let j = 0; j < 3; j++) {
        const points = Array.from({ length: 50 }, (_, i) => {
          const t = i / 49,
            a = t * Math.PI * 3 + rig.ako.root.rotation.y - actor.yaw + j * 2.1,
            d = mix(0.38, 1.92, t);
          return at(actor, Math.sin(a) * d, 0.11 + 1.78 * t, Math.cos(a) * d);
        });
        this.path(j, points, 0.62 * mix(0.28, 1, ease((f - p.cuts[1]) / (p.cuts[2] - p.cuts[1]))));
      }
    }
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
    if (p.move === 'liberation' && f >= 40 && f < 150) {
      const origin = { ...actor, yaw: rig.ako.root.rotation.y };
      for (let j = 0; j < 6; j++) {
        const r =
          f < 110 ? mix(0.27, 1.5, ease((f - 40) / 70)) : mix(0.55, 2.85, ease((f - 110) / 25));
        const points = Array.from({ length: 44 }, (_, i) => {
          const t = i / 43,
            a = t * Math.PI * 4 + f * 0.13 + j;
          return at(
            origin,
            r * Math.sin(a) * (0.41 + t * 0.59),
            mix(0.12, 2.25, t),
            r * Math.cos(a) * (0.41 + t * 0.59)
          );
        });
        this.path(j, points, 0.44 * (1 - ease((f - 139) / 11)), j % 2 ? tint : ink);
      }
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
