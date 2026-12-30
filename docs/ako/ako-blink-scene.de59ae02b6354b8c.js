import {
  counterCamera,
  counterCue,
  waitingFog,
  threatProgress,
} from '/docs/ako/ako-blink-cues.961faf358feee830.js';
import { createPractice, arena, fogRadius } from '/docs/ako/ako-blink-practice-state.338edf898f8dd621.js';
import { actorRadius, clamp, ease } from '/docs/ako/geometry.055ec6dfa0640f65.js';
import { blinkStaging } from '/docs/ako/blink-staging.108b560f7f2e805e.js';
import { bindScene, requireFrame } from '/docs/ako/combat/reader-preparation.9e6bb10ea3a426bb.js';
import { StoryboardView } from '/docs/ako/storyboard-view.fcb388cd52835042.js';
import * as THREE from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
function makeAimMarker(view, THREE) {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.82, 1, 48),
    new THREE.MeshBasicMaterial({
      color: 0xe9942c,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  const guide = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      color: 0xc66821,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
    })
  );
  guide.rotation.order = 'YXZ';
  guide.rotation.x = -Math.PI / 2;
  view.scene.add(ring, guide);
  return (now) => {
    ring.visible = guide.visible = Boolean(now.shot);
    if (!now.shot) return;
    const { enemy, shot } = now;
    const progress = threatProgress(now);
    const size = enemy.r + 0.4 + 0.3 * progress;
    ring.position.set(enemy.x, 0.04, enemy.z);
    ring.scale.set(size, size, 1);
    ring.material.opacity = 0.6 + 0.36 * progress;
    guide.position.set((enemy.x + shot.target.x) / 2, 0.036, (enemy.z + shot.target.z) / 2);
    guide.rotation.y = shot.aim;
    guide.scale.set(
      0.12 + 0.12 * progress,
      Math.hypot(shot.target.x - enemy.x, shot.target.z - enemy.z),
      1
    );
    guide.material.opacity = 0.48 + 0.39 * progress;
  };
}

function counterPainter3d(view, THREE) {
  const color = 0xb21843;
  const shell = new THREE.Group();
  const shellMaterial = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  for (const axes of [
    [0, 0, 0],
    [Math.PI / 3, 0.45, 0],
    [-Math.PI / 3, 0.45, 0],
  ]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(1, 0.028, 8, 64), shellMaterial);
    band.rotation.set(...axes);
    shell.add(band);
  }
  const burst = new THREE.Group();
  const shockMaterial = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.79, 1, 56), shockMaterial);
  ring.rotation.x = -Math.PI / 2;
  const sparks = new THREE.BufferGeometry();
  const rays = [];
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6;
    const height = 0.2 + 0.2 * Math.sin(i * 11);
    for (const r of [0.67, 1]) {
      rays.push(Math.cos(angle) * r, height * r, Math.sin(angle) * r);
    }
  }
  sparks.setAttribute('position', new THREE.Float32BufferAttribute(rays, 3));
  const streaks = new THREE.LineSegments(
    sparks,
    new THREE.LineBasicMaterial({ color, transparent: true, depthWrite: false })
  );
  burst.add(ring, streaks);
  streaks.position.y = 1.15;
  const strands = new THREE.BufferGeometry();
  const points = new THREE.BufferAttribute(new Float32Array(18), 3);
  strands.setAttribute('position', points);
  const lines = new THREE.LineSegments(
    strands,
    new THREE.LineBasicMaterial({ color, transparent: true, depthWrite: false })
  );
  lines.frustumCulled = false;
  const fogRing = new THREE.Mesh(
    new THREE.RingGeometry(fogRadius - 0.055, fogRadius, 48),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.54,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  fogRing.rotation.x = -Math.PI / 2;
  view.scene.add(shell, burst, lines, fogRing);
  return (sample) => {
    const now = sample.practice;
    const cue = counterCue(sample);
    const connected = !!cue && !now.retainedEnemy;
    shell.visible = Boolean(connected && cue.capture < 1 && !view.integratedEffects?.extra);
    burst.visible = Boolean(connected && cue.burst !== null);
    const hand = view.akoRig?.hands[0];
    lines.visible = Boolean(connected && cue.squeeze && hand);
    fogRing.visible = now.phase === 'waiting';
    fogRing.position.set(now.actor.x, 0.035, now.actor.z);
    const enemy = now.retainedEnemy && !now.following ? now.retainedEnemy : now.enemy;
    const dummy = view.dummies.get(enemy.id);
    if (dummy) {
      const strike = now.directAge !== null && now.directAge < 9;
      dummy.root.rotation.z =
        burst.visible && !now.retainedEnemy ? 0.16 * Math.sin((1 - cue.burst) * Math.PI) : 0;
      dummy.root.rotation.x = strike ? 0.27 * (1 - now.directAge / 9) : 0;
    }
    view.canvas.dataset.counterWrist =
      cue && hand ? [hand.x, hand.y, hand.z].map((v) => v.toFixed(3)).join(',') : '';
    if (!cue) return;
    if (lines.visible) {
      const dx = enemy.x - hand.x,
        dz = enemy.z - hand.z;
      const length = Math.hypot(dx, dz) || 1;
      const sideX = dz / length,
        sideZ = -dx / length;
      for (let i = 0; i < 3; i++) {
        const spread = (i - 1) * 0.3 * (1 - cue.capture);
        points.setXYZ(i * 2, hand.x + dx * 0.08, hand.y, hand.z + dz * 0.08);
        points.setXYZ(
          i * 2 + 1,
          enemy.x - dx * 0.26 + sideX * spread,
          (enemy.y ?? 0) + enemy.h * 0.5 + spread,
          enemy.z - dz * 0.26 + sideZ * spread
        );
      }
      points.needsUpdate = true;
      lines.material.opacity = 0.18 + 0.54 * cue.capture;
    }
    if (shell.visible) {
      shell.position.set(enemy.x, (enemy.y ?? 0) + enemy.h * 0.5, enemy.z);
      const radius = enemy.r + 0.74 * (1 - ease(cue.capture));
      shell.scale.set(radius, enemy.h * 0.54 + 0.6 * (1 - cue.capture), radius);
      shell.rotation.y = cue.capture * 0.8;
    }
    if (burst.visible) {
      burst.position.set(enemy.x, (enemy.y ?? 0) + 0.08, enemy.z);
      burst.scale.setScalar(enemy.r * (1.0 + 1.15 * ease(cue.burst)));
      shockMaterial.opacity = 0.82 * (1 - cue.burst);
      streaks.material.opacity = 1 - cue.burst;
    }
  };
}

function makeWalls(view, THREE) {
  // The exercise can extend past the original grid's last row at z=36.
  // Repeat one tile section without duplicating geometry or its materials.
  const extension = [];
  for (const surface of [...view.scene.children]) {
    const grid = surface.isGridHelper || surface.type === 'GridHelper';
    const floor =
      surface.geometry?.type === 'PlaneGeometry' && surface.geometry.parameters.width === 60;
    if (!grid && !floor) continue;
    const extra = surface.clone(false);
    extra.position.z += grid ? 48 : 60;
    extra.visible = false;
    view.scene.add(extra);
    extension.push(extra);
  }
  const material = new THREE.MeshStandardMaterial({ color: 0x545d68 });
  const walls = Array.from({ length: 4 }, () => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2.4, 12), material);
    view.scene.add(mesh);
    return mesh;
  });
  return (now) => {
    for (const part of extension) part.visible = now.bounds.far > 36;
    walls.forEach((mesh, i) => {
      const wall = now.walls[i];
      mesh.visible = Boolean(wall);
      if (wall) {
        mesh.position.set(wall.x, 1.2, wall.z);
        mesh.scale.set(wall.r, 1, wall.r);
      }
    });
  };
}

function makeDamageTint(rig) {
  const materials = new Map();
  rig.root.traverse((node) => {
    if (!node.isMesh) return;
    for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
      if (material?.color && !materials.has(material)) {
        materials.set(material, {
          color: material.color.clone(),
          emissive: material.emissive?.clone(),
        });
      }
    }
  });
  let isTinted = false;
  return (flash) => {
    if (flash === isTinted) return;
    isTinted = flash;
    for (const [material, original] of materials) {
      if (flash) {
        material.color.setHex(0xff543c);
        material.emissive?.setHex(0xef200b);
      } else {
        material.color.copy(original.color);
        if (original.emissive) material.emissive.copy(original.emissive);
      }
    }
  };
}

export async function buildScene(
  canvas,
  current,
  track,
  applyCamera,
  preparePrograms,
  phase,
  provider
) {
  let isWarming = true;
  let paintCounter, paintDamage, paintWalls;
  const candidate = new StoryboardView(
    canvas,
    {
      camera: counterCamera,
      fog(view, staging, state) {
        const mist = state?.practice && waitingFog(state.practice);
        return mist ? { ...staging, fog: [...(staging?.fog ?? []), mist] } : staging;
      },
      beforeRender(view, scene, camera, sample) {
        if (!sample?.practice || !paintCounter) return;
        const now = sample.practice;
        if (!isWarming) applyCamera(camera, now);
        if (scene.fog) {
          const m = camera.matrixWorld.elements;
          const depth = (p) => (m[12] - p.x) * m[8] + (m[13] - p.y) * m[9] + (m[14] - p.z) * m[10];
          const reach = Math.max(
            depth(now.actor),
            depth(now.enemy),
            now.ally ? depth(now.ally) : 0
          );
          scene.fog.near = Math.max(18, reach - 6);
          scene.fog.far = scene.fog.near + 24;
        }
        paintCounter(sample);
        paintDamage(now.damageFlash);
        paintWalls(now);
      },
    },
    provider
  );
  candidate.setPixelRatio(1);

  track(candidate);
  candidate.camera.far = 200;
  candidate.camera.updateProjectionMatrix();
  candidate.resize(160, 90);
  phase('assets');
  await bindScene(candidate, current, 'practice', { effectPages: [15, 16, 24, 27], swap: true });
  if (!current()) return;
  const poses = [];
  const aimMarker = makeAimMarker(candidate, THREE);
  paintCounter = counterPainter3d(candidate, THREE);
  paintDamage = makeDamageTint(candidate.akoRig);
  paintWalls = makeWalls(candidate, THREE);
  // Isolated deterministic encounters warm both follow-ups. Never advance
  // the live world, its RNG, attempt history, or camera during preparation.
  for (const mode of ['melee', 'ranged']) {
    const test = createPractice(() => (mode === 'melee' ? 0 : 0.9));
    test.setMode(mode);
    const seen = new Set();
    for (let i = 0; i < 310; i++) {
      const state = test.snapshot();
      if (mode === 'melee' && state.action === 'success' && state.actionFrame === 15)
        poses.push(test.visualState(state));
      const cue = state.fourth
        ? 'fourth'
        : state.followHitAt !== null
          ? 'impact'
          : state.followReleasedAt !== null
            ? 'release'
            : state.following
              ? 'follow'
              : state.hitAt !== null
                ? 'counter'
                : state.phase;
      if (!seen.has(cue) && (mode === 'melee' || state.following)) {
        seen.add(cue);
        poses.push(test.visualState(state));
      }
      if (state.phase === 'return') break;
      test.advance({ evade: i === 97, attack: state.canFollow });
    }
  }

  phase('programs');
  function stage(sample, pass) {
    aimMarker(sample.practice);
    candidate.paint(sample, undefined, [], pass);
    return sample;
  }
  if (provider?.holdBlink) await provider.blinkTurn(current);
  if (!current()) return;
  if (preparePrograms) await preparePrograms(candidate, poses, stage, current);
  for (const pose of poses) {
    await (canvas.turn?.() ?? new Promise((done) => setTimeout(done, 0)));
    if (!current()) return;
    stage(pose, 'warm');
    requireFrame(candidate);
  }
  isWarming = false;
  phase('preview');
  return { view: candidate, aimMarker };
}
