import { moveDoes } from '/docs/ako/moves.c350cd148c79944a.js';
import { traitsOf } from '/docs/ako/actions.c9deae948f76b599.js';
import { resetPartner, entryCue } from '/docs/ako/partner.039cc9e18632a0aa.js';
import { renderSizing } from '/docs/ako/runtime/render-sizing.0581061d783fba02.js';
import { arena as practiceBounds } from '/docs/ako/combat/blink-rules.e2980ef73c07e71a.js';
import { StoryboardView } from '/docs/ako/storyboard-view.ca9510bf8153792a.js';
import { characters } from '/docs/ako/runtime/character.3d2eb83704312984.js';
import { attachAkoRig } from '/docs/ako/ako-rig.b359f3f2faa2563a.js';
import { effectResources, attachIntegratedEffects } from '/docs/ako/integrated-effects.51a9c11cd71ecbd7.js';
import { prepareCombat } from '/docs/ako/combat/r3-bindings.6e3195e0faa5be61.js';
import { disposeDash, drawDash } from '/docs/ako/combat/stage/travel-trail.45cc4e1f59c41a1b.js';
import { camera } from '/docs/ako/combat/stage/camera.af48b0eb229c0ac3.js';
import { poseDash, restoreDash } from '/docs/ako/combat/stage/travel-pose.b9edfe7df2a3f634.js';
import { Feedback } from '/docs/ako/combat/stage/feedback.bf8fc2af4404da39.js';
import { prime } from '/docs/ako/combat/stage/warmup.62f2bbb417e9b65a.js';
import { sample } from '/docs/ako/combat/stage/sampling.e821c5e2a34274b9.js';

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
function coverPractice(view) {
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
}
// host lets a page keep its own look on the shared engine:
//   look   stage colours and floor, see conti-stage
//   frame  places the camera after the default pose; it gets the take camera
//   dress  draws on top of a posed frame, before it is rendered
//   keep   particles to show even where a layer would hide them
//   size   which render-sizing rules give the drawing and label sizes
export async function loadArena(
  canvas,
  data,
  current,
  progress = () => { },
  beforeScene,
  provider,
  host = {}
) {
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
        look: host.look,
        frame: host.frame,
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
          host.dress?.(v, s, c);
          poseDash(v, s);
          drawDash(v, s, c);
          if (traitsOf(s.p.actionId).isCutscene)
            for (const obj of Object.values(feedback.handles).flatMap(Object.values))
              obj.visible = false;
        },
      },
      provider
    );
    // A page with its own look has already sized its floor.
    if (!host.look) coverPractice(view);
    feedback = new Feedback(view.scene);
    if (
      !(await attachAkoRig(view, current, instance.scope, {
        prepare: async () => ({ create: () => ({ ...instance.avatar, dispose() { } }) }),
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
    for (const name of host.keep ?? []) view.integratedEffects.layers.keep.add(name);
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
    // When the page draws an action itself, this view has no motion to take
    // the contact beat from. Keep the last few samples of the real action.
    const lensHistory = new Map();
    let lensRun;
    function followLens(s, frame) {
      const execution = s.lensCombat?.motion?.execution;
      if (lensRun !== execution) {
        lensHistory.clear();
        lensRun = execution;
      }
      if (execution == null) return;
      const source = { ...s, combat: s.lensCombat };
      const lens = sample(source, instance, data, frame.hits, 0, true);
      lensHistory.set(lens.f, lens);
      // contactBeat evaluates the last six frames, including shot entry.
      for (const f of lensHistory.keys()) if (f < lens.f - 6) lensHistory.delete(f);
      frame.lensOnly = lens;
      frame.lensAt = (f) =>
        lensHistory.get(f) ?? sample(source, instance, data, new Set(), f - lens.f, true);
    }
    function paint(s) {
      const pose = s.combat.motion ?? s.combat.outgoing;
      if (run !== pose?.execution) {
        history.clear();
        run = pose?.execution;
        rangedRelease = null;
      }
      // History and release data live only for this attack. Never re-use
      // a position from warmup, the last fight, or another target.
      if (moveDoes(pose?.id).ranged) {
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
      followLens(s, frame);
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
      const size = host.size ?? { view: 'combat', labels: 'combatLabels' };
      const { w, h } = renderSizing[size.view](clientWidth, clientHeight);
      if (renderSizing.mobile && view.enemyLabels)
        view.labelViewport = renderSizing[size.labels](clientWidth, clientHeight);
      view.resize(w, h);
      if (last) paint(last);
    }
    resize();
    return {
      view,
      // Everything is ready once it is built, and hits are all it needs to see.
      everyStep: false,
      finish: async () => { },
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
        dispose() { },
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
