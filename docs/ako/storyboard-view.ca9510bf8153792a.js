import { traitsOf } from '/docs/ako/actions.c9deae948f76b599.js';
import { resetPartner } from '/docs/ako/partner.039cc9e18632a0aa.js';
import { withAttack } from '/docs/ako/skilltakes/attack-clock.c16dcac43735edf9.js';
import { poseState } from '/docs/ako/performance/melee-clock.4e69ec0b58c6dd84.js';
import { makeLabels } from '/docs/ako/runtime/enemy-labels.7384fbc0af32e898.js';
import * as THREE from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { renderers } from '/docs/ako/runtime/renderer-provider.cdd2a0c343b81058.js';
import { AkoBackView } from '/docs/ako/view3d.da00e3b52c3ea048.js';
import { createOptics } from '/docs/ako/conti-optics.3e26d7c97596254d.js';
import { contactBeat, impactLens } from '/docs/ako/impact-response.2946250dcac3c9eb.js';
import { wetFloor } from '/docs/ako/conti-reflection.f270a90b7300e4ed.js';
import { visibleHitEnemies } from '/docs/ako/geometry.63d07759aa15242c.js';
import { AttackEffects } from '/docs/ako/attack-effects.150ea26d942b8f28.js';
import { swordOutline, swordRidge } from '/docs/ako/scene/lenses.d91cdd1cbe276c82.js';
import { ProxyActor } from '/docs/ako/scene/proxy-actor.86d7eb746fb5e52d.js';
import { AttackVolumes } from '/docs/ako/scene/volumes.0591fdf14e8a2567.js';
import { SceneCamera } from '/docs/ako/scene/camera.bce8c18337212382.js';
import { SceneReport } from '/docs/ako/scene/report.8e64f164abccfca2.js';

function material(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    side: THREE.DoubleSide,
    depthWrite: opacity === 1,
  });
}
function bloodSword() {
  const shape = new THREE.Shape();
  swordOutline.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  const sword = new THREE.Group();
  const blade = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelSize: 0.011,
      bevelThickness: 0.009,
      bevelSegments: 1,
      steps: 1,
    }),
    material(0x86253e)
  );
  blade.position.z = -0.023;
  sword.add(blade);
  const ridge = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(
      swordRidge.map(([x, y]) => new THREE.Vector3(x, y, 0.028))
    ),
    new THREE.LineBasicMaterial({ color: 0xec859b })
  );
  sword.add(ridge);
  return sword;
}

export class StoryboardView extends AkoBackView {
  constructor(canvas, hooks = {}, provider = renderers) {
    super(canvas, provider, hooks.look);
    this.proxy = new ProxyActor(this);
    this.volumes = new AttackVolumes(this);
    this.shot = new SceneCamera(this);
    this.report = new SceneReport(this);
    try {
      this.#buildStoryboard(canvas, hooks);
    } catch (error) {
      this.passes.dispose();
      throw error;
    }
  }
  #buildStoryboard(canvas, hooks) {
    this.resize(500, 180);
    this.optics = this.passes.optics = createOptics(this.renderer);
    this.hooks = hooks;
    this.passes.reflection = wetFloor(this.renderer, this.scene, () => [
      this.akoRig?.root,
      this.integratedEffects?.group,
      this.incoming?.root,
    ]);
    this.beam.visible = this.halo.visible = this.aimLine.visible = false;
    this.halo.geometry.dispose();
    this.halo.geometry = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true);
    this.beamCaps = [1, -1].map((sign) => {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(1, 24, 12, 0, 2 * Math.PI, 0, Math.PI / 2),
        this.halo.material
      );
      cap.visible = false;
      this.scene.add(cap);
      return { cap, sign };
    });
    this.drillAura = new THREE.Mesh(
      new THREE.ConeGeometry(1, 1, 24),
      new THREE.MeshBasicMaterial({
        color: 0xcd426e,
        transparent: true,
        opacity: 0.17,
        depthWrite: false,
      })
    );
    this.drillAura.visible = false;
    this.scene.add(this.drillAura);
    this.attackEffects = new AttackEffects(this.scene);
    this.proxy.motionTraces = new WeakMap();
    this.weapon = bloodSword();
    this.ako.root.add(this.weapon);
    this.prop = new THREE.Group();
    this.prop.add(
      new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.09, 0.48, 12), material(0x716660))
    );
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.2, 0.06, 20),
      material(0x716660)
    );
    plate.position.y = 0.25;
    this.prop.add(plate);
    for (let i = 0; i < 3; i++) {
      const wick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.028, 0.12, 8),
        material(0xe09ca7)
      );
      wick.position.set((i - 1) * 0.106, 0.33, 0);
      this.prop.add(wick);
    }
    this.ako.root.add(this.prop);
    this.aura = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), material(0x9f274e, 0.22));
    this.scene.add(this.aura);
    this.bombFragments = new THREE.Group();
    for (let i = 0; i < 12; i++) {
      this.bombFragments.add(
        new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), material(0xbd385d, 0.72))
      );
    }
    this.scene.add(this.bombFragments);
    this.boulder = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), material(0x6c3d4e, 0.62));
    this.scene.add(this.boulder);
    this.whip = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xb63059 })
    );
    this.scene.add(this.whip);
    this.volumes.blinkClouds = [];
    this.volumes.blinkFogTexture = null;
    this.orb = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), material(0xba3151, 0.65));
    this.scene.add(this.orb);
    this.drill = new THREE.Mesh(new THREE.ConeGeometry(0.5, 3, 24), material(0xa93358, 0.78));
    this.scene.add(this.drill);
    this.bombSurface = new THREE.Group();
    for (const [i, tilt] of [0.52, 1.63, 2.7].entries()) {
      const radial = new THREE.TorusGeometry(1, 0.009, 6, 48, Math.PI * (1.45 + i * 0.13));
      const arc = new THREE.Mesh(radial, material(i === 1 ? 0xba4767 : 0x963344, 0.5));
      arc.rotation.set(tilt, i * 0.65, i * 0.96);
      this.bombSurface.add(arc);
    }
    this.scene.add(this.bombSurface);
    this.shock = new THREE.LineLoop(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xb9315b, transparent: true })
    );
    this.scene.add(this.shock);
    this.groundArea = new THREE.Mesh(new THREE.BufferGeometry(), material(0xb9315b, 0.17));
    this.scene.add(this.groundArea);
    this.heightEdges = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xb9315b, transparent: true })
    );
    this.scene.add(this.heightEdges);
    this.proxy.actorMaterials = new Map();
    this.ako.root.traverse((node) => {
      if (node.material)
        this.proxy.actorMaterials.set(node.material, {
          opacity: node.material.opacity,
          transparent: node.material.transparent,
        });
    });
    if (typeof document !== 'undefined') this.enemyLabels = makeLabels(canvas);
  }
  releaseDummy(d) {
    this.scene.remove(d.root);
    const surfaces = new Set();
    d.root.traverse((obj) => {
      obj.geometry?.dispose();
      if (obj.material) surfaces.add(obj.material);
    });
    for (const material of surfaces) {
      material.map?.dispose();
      material.dispose();
    }
  }
  resetActors() {
    for (const d of this.dummies.values()) this.releaseDummy(d);
    this.dummies.clear();
    this.enemyLabels?.replaceChildren();
  }

  placeIncoming(state) {
    const { incoming } = state;
    const action = state.incomingAction ?? 0;
    const stride = Math.sin(action * Math.PI);
    this.incoming.root.position.set(
      incoming.x,
      0,
      incoming.z + (state.cycleFrame === undefined ? 0.7 * action : 0)
    );
    this.incoming.root.rotation.y = incoming.yaw + 0.8 * stride;
    this.incoming.root.scale.set(1 - 0.06 * stride, 1 - 0.12 * stride, 1 + 0.12 * stride);
    this.incoming.material.color.setHex(state.pilot === 'verina' ? 0x718849 : 0x3c89b9);
    this.incoming.footprint.material.color.copy(this.incoming.material.color);
  }
  placeEnemies(state, highlighted, cutsceneActive) {
    const { p, actor, f, enemies, contact } = state;
    for (const e of enemies) {
      let dummy = this.dummies.get(e.id);
      // An ID can be reused by a different opponent when the same view is leased.
      if (!dummy || dummy.radius !== e.r || dummy.height !== e.h) {
        if (dummy) this.releaseDummy(dummy);
        dummy = this.makeDummy(e.r, e.h, '');
        dummy.radius = e.r;
        this.dummies.set(e.id, dummy);
        this.scene.add(dummy.root);
      }
      dummy.root.visible = !cutsceneActive;
      dummy.root.position.set(
        e.x,
        (e.y ?? 0) + (highlighted.has(e.id) && state.form?.active ? 0.035 * Math.sin(f * 0.73) : 0),
        e.z
      );
      dummy.root.rotation.y =
        e.yaw ??
        (state.blink?.attacker.id === e.id
          ? state.blink.attacker.yaw
          : Math.PI + actor.yaw);
      if (e.id === 'A') {
        const stride = traitsOf(p.actionId).firesBeam ? Math.sin((f * Math.PI) / 20) * 0.1 : 0;
        dummy.limbs[0].rotation.x = stride;
        dummy.limbs[1].rotation.x = -stride;
      }
      const hit = highlighted.has(e.id),
        past = contact?.past.has(e.id);
      dummy.material.color.setHex(hit ? 0xb85a70 : past ? 0x92799d : 0x98a0a9);
      const cue = this.contactBeat.hits.find((h) => h.id === e.id);
      dummy.material.emissive.setHex(hit ? 0x38101b : 0);
      if (hit && cue) {
        const peak = [0.97, 0.76, 0.28, 0.11, 0.04, 0][Math.floor(cue.age)];
        dummy.material.emissive.lerp(
          (this.impactTint ??= new THREE.Color(0xcc454b)),
          peak * (0.38 + 0.6 * cue.strength)
        );
      }
      dummy.footprint.material.color.copy(dummy.material.color);
    }
  }
  paint(state, frameAt, impacts = [], phase = 'present') {
    resetPartner(this);
    this.integratedEffects?.layers?.resetCamera();
    state = withAttack(poseState(state));
    this.topState = state.live ? null : state;
    if (this.akoRig) this.akoRig.top = this.topState ? { strokes: [] } : null;
    if (state.imported && traitsOf(state.p.actionId).entersField) {
      // A seek to 8F must resolve exactly the same start as a normal replay.
      const combat = state.live?.combat,
        first = combat ? null : state.f === 0 ? state : frameAt?.(0);
      const from =
        (combat?.motion ?? combat?.outgoing)?.entryFrom ??
        (state.cycleFrame != null ? first?.incoming : first?.actor);
      state = { ...state, entryFrom: from && { x: from.x, z: from.z } };
    }
    if ((state.imported || state.meleeTake) && frameAt) {
      const get = frameAt;
      frameAt = (f) => withAttack(poseState(get(f)));
    }
    if (!this.lease.current()) return;
    const { p, swapped, swapAge, enemies } = state;
    if (this.contactBeat?.zoom > 1) this.camera.updateProjectionMatrix();
    this.contactBeat = contactBeat(state, frameAt);
    const highlighted = visibleHitEnemies(state);
    const cutsceneActive = traitsOf(p.actionId).isCutscene && !state.done;
    const ids = enemies.map((e) => e.id);
    if ([...this.dummies.keys()].some((id) => !ids.includes(id))) this.resetActors();
    this.proxy.pose(state);
    this.placeIncoming(state);
    if (state.akoHidden) {
      this.ako.root.visible = false;
      this.akoRing.visible = false;
    }
    const entryMotion = traitsOf(p.actionId).entersField;
    if (entryMotion) this.akoRig?.update(state);
    const parasol =
      entryMotion && !state.imported ? this.integratedEffects?.props.parasolPlacement(state) : null;
    this.swapEntry.position.copy(this.incoming.root.position);
    this.updateSwapEntry(swapAge + 18, swapped);
    if (state.entrySupport) {
      this.incoming.root.visible = true;
      this.swapEntry.visible = false;
    }
    if (traitsOf(p.actionId).leavesField) {
      this.incoming.root.visible = true;
      this.swapEntry.visible = false;
    }
    this.placeEnemies(state, highlighted, cutsceneActive);
    this.shot.frame(state, frameAt, parasol, cutsceneActive);
    // An action drawn by the page itself still shakes this lens on contact.
    impactLens(this, state.lensOnly ? contactBeat(state.lensOnly, state.lensAt) : this.contactBeat);
    const display = this.integratedEffects?.presentation?.(state);
    if (display?.volumeOnly) impacts = [];
    this.volumes.paint(state, display);
    if (state.meleeTake) this.weapon.visible = state.meleeTake.blade;
    else if (state.live && state.practiceClip?.label === 'idle') this.weapon.visible = false;
    this.attackEffects.strike(state, this, frameAt, display);
    if (state.imported && state.imported.kind !== 'ranged') {
      this.prop.visible = this.heart.visible = this.weapon.visible = this.orb.visible = false;
      if (traitsOf(p.actionId).isCutscene) this.aura.visible = false;
      if (display?.volumeOnly) {
        this.boulder.visible =
          this.drill.visible =
          this.drillAura.visible =
          this.aura.visible =
          false;
        if (this.attackEffects.drillRibbon) this.attackEffects.drillRibbon.visible = false;
        if (this.attackEffects.stone) this.attackEffects.stone.visible = false;
      }
      if (traitsOf(p.actionId).firesBeam && this.beam.visible) {
        // Keep the range trace throughout active contact, including the tail of the jet.
        this.beam.material.opacity *= 0.24;
      }
      for (const line of this.attackEffects.paths) line.visible = false;
      for (const mesh of [this.attackEffects.glimmer, this.attackEffects.flash])
        if (mesh) mesh.visible = false;
    }
    if (state.imported && traitsOf(state.p.actionId).entersField) {
      // The imported heel contact already paints the crown, star and spray.
      // Top view reads the original attack form, history and contact sets.
      this.attackEffects.cylinder.visible = false;
      this.shock.visible = this.groundArea.visible = this.heightEdges.visible = false;
      this.canvas.dataset.volume = '';
      impacts = impacts.filter((e) => e.kind !== 'splash');
    }
    this.attackEffects.paintImpacts(state.meleeTake ? [] : impacts);
    if (!entryMotion) this.akoRig?.update(state, frameAt);
    this.integratedEffects?.paint(state, impacts, frameAt, parasol);
    if (phase === 'stage') return;
    this.passes.draw(state, phase === 'warm');
    if (phase === 'warm') return;
    this.report.publish(state, highlighted, cutsceneActive);
  }
}
