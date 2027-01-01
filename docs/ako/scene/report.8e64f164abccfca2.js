import { traitsOf } from '/docs/ako/actions.c9deae948f76b599.js';
import { placeLabels } from '/docs/ako/runtime/enemy-labels.7384fbc0af32e898.js';
import * as THREE from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { blinkStaging } from '/docs/ako/blink-staging.e7fe7fcf71d2f922.js';
import { ease, blinkShotFrame } from '/docs/ako/geometry.63d07759aa15242c.js';

// Labels and measurements of the picture that was just drawn.
export class SceneReport {
  constructor(view) {
    this.view = view;
  }
  // What the document, the labels and the checks read from this frame.
  publish(state, highlighted, cutsceneActive) {
    const { p, actor, f, swapAge, enemies, hits, contact } = state;
    this.view.labelFrame = { hidden: cutsceneActive, points: [] };
    const labels = [];
    this.view.canvas.dataset.enemyFootprints = JSON.stringify(
      enemies.map((e) => {
        const dummy = this.view.dummies.get(e.id);
        const { x, z } = dummy.root.getWorldPosition(new THREE.Vector3());
        const ring = dummy.footprint.geometry.parameters;
        const altitude = e.y ?? 0;
        const screen = new THREE.Vector3(x, altitude + dummy.height / 2, z).project(this.view.camera);
        const atHeel = state.imported && traitsOf(p.actionId).entersField && state.target?.id === e.id && state.f < 55;
        const tag = new THREE.Vector3(x, altitude + dummy.height + 0.1, z);
        if (atHeel) {
          const shift = 1 - ease((state.f - 42) / 13);
          // Keep the tag at the near shoulder. The next enemy is aligned
          // immediately to the right of the heel in the recorded shot.
          tag.add(
            new THREE.Vector3(-(e.r + 0.025) * shift, -0.49 * shift, 0).applyQuaternion(
              this.view.camera.quaternion
            )
          );
        }
        tag.project(this.view.camera);
        const onScreen =
          !cutsceneActive && Math.abs(screen.x) < 1 && Math.abs(screen.y) < 1 && screen.z < 1;
        const hit = highlighted.has(e.id),
          past = Boolean(contact?.past.has(e.id));
        labels.push({
          tag: { x: tag.x, y: tag.y },
          onScreen,
          id: e.id,
          hit,
          past,
          contact: !!contact,
        });
        return {
          id: e.id,
          x,
          z,
          r: (ring.innerRadius + ring.outerRadius) / 2,
          hit,
          past,
          onScreen,
        };
      })
    );
    this.view.labelFrame.points = labels;
    if (this.view.enemyLabels)
      placeLabels(
        this.view.enemyLabels,
        this.view.labelFrame,
        this.view.labelViewport?.w ?? this.view.viewportWidth,
        this.view.labelViewport?.h ?? this.view.viewportHeight
      );
    this.view.canvas.dataset.contactNow = contact ? [...contact.current].join(',') : '';
    this.view.canvas.dataset.contactPast = contact ? [...contact.past].join(',') : '';
    this.view.canvas.dataset.boulderFormation = state.boulder?.formation ?? (state.boulder ? 1 : '');
    this.view.canvas.dataset.hitPolygon = JSON.stringify(
      this.view.shock.visible ? Array.from(this.view.shock.geometry.attributes.position.array) : []
    );
    this.view.canvas.dataset.beamLength = traitsOf(p.actionId).firesBeam ? (state.form?.depth ?? 0) : '';
    this.view.canvas.dataset.beamVisible = String(this.view.beam.visible);
    this.view.canvas.dataset.beamRadius =
      traitsOf(p.actionId).firesBeam && state.form?.active ? state.form.radius : '';
    this.view.canvas.dataset.drillAura = String(this.view.drillAura.visible);
    if (this.view.drillAura.visible) {
      const { x, y, z } = this.view.drillAura.position;
      this.view.canvas.dataset.drillEnvelope = JSON.stringify({
        center: { x, y, z },
        radius: this.view.drillAura.scale.x,
        depth: this.view.drillAura.scale.y,
      });
    } else this.view.canvas.dataset.drillEnvelope = '';
    this.view.canvas.dataset.drillTip = this.view.drill.visible
      ? JSON.stringify(
        new THREE.Vector3(0, this.view.drill.geometry.parameters.height / 2, 0)
          .applyQuaternion(this.view.drill.quaternion)
          .add(this.view.drill.position)
          .toArray()
      )
      : '';
    this.view.canvas.dataset.actorX = actor.x.toFixed(4);
    this.view.canvas.dataset.actorZ = actor.z.toFixed(4);
    const staging = blinkStaging(state);
    this.view.canvas.dataset.blinkBodyOpacity = staging?.bodyOpacity.toFixed(3) ?? '';
    this.view.canvas.dataset.blinkVisibleFog = staging?.fog.map((item) => item.kind).join(',') ?? '';
    this.view.canvas.dataset.incomingX = this.view.incoming.root.position.x.toFixed(4);
    this.view.canvas.dataset.incomingZ = this.view.incoming.root.position.z.toFixed(4);
    this.view.canvas.dataset.aimDegrees = ((actor.yaw * 180) / Math.PI).toFixed(3);
    const counterPitch = state.counter?.part === 'ranged';
    const launch = state.form?.hand && state.form.active ? state.form : null;
    const wrist =
      launch &&
      this.view.ako.arms[launch.hand === 'left' ? 0 : 1].hand.getWorldPosition(new THREE.Vector3());
    Object.assign(this.view.canvas.dataset, {
      bombPose: state.bomb ? JSON.stringify(state.bomb) : '',
      outroAlpha: state.outroAlpha.toFixed(3),
      activeHand: counterPitch ? 'right' : (state.ranged?.hand ?? ''),
      launchHand: counterPitch && f === blinkShotFrame ? 'right' : (launch?.hand ?? ''),
      launchErrorM:
        wrist && f === launch.frame ? wrist.distanceTo(this.view.orb.position).toFixed(4) : '',
    });
    Object.assign(this.view.canvas.dataset, {
      frame: Math.floor(state.cycleFrame ?? f),
      localFrame: f,
      page: p.page,
      swapAge,
      liftM: actor.y.toFixed(2),
      actorVisible: String(this.view.ako.root.visible),
      hitEnemies: [...hits].join(','),
    });
  }
}
