import {
  whip as lashCurve,
  left as lashLength,
  orbAt as lashOrb,
} from '/docs/ako/performance/four-fx.49714c8719848b08.js';
import { EffectGroup } from '/docs/ako/runtime/effect-group.1b9149d44190bfc8.js';
// A live attack owns its position. Imported local stage points follow the very same normalized hip as its grip.
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { makeExtra, at } from '/docs/ako/performance/extra-fx.7551a22527934a8a.js';
import { makeVanish, event, EVENTS } from '/docs/ako/performance/vanish.83c3e6f6b0f65916.js';
import { positionKey, headingOf } from '/docs/ako/runtime/trajectory.778bffe7af5eaf0a.js';
const y = new T.Vector3(0, 1, 0);
function place(transform, s) {
  const point = positionKey(s.meleeTake),
    a = s.actor;
  const theta = headingOf(a);
  transform.rotation.y = theta;
  transform.position.set(-point.x, a.groundOffset ?? 0, -point.z).applyAxisAngle(y, theta);
  transform.position.x += a.x;
  transform.position.z += a.z;
  transform.updateMatrixWorld(true);
}
// During the first four frames Claude keeps the outgoing edge, even for a direct seek.
function outgoingEdge(s, read, fx, anchor) {
  const { hit, frame } = s.meleeTake;
  if (frame >= 4 || (hit !== 3 && hit !== 4) || !fx.assets.has('BloodSlash')) return;
  const start = read?.(0);
  if (!start?.meleeTake) return;
  place(anchor, start);
  const [index, base, end, decay, width, hold] =
    hit === 3 ? [1, 47, 59, 4.5, 0.5, 8.5] : [2, 83, 90, 11, 0.36, 7];
  const x = Math.min(1, ((hit === 3 ? 1 : 6) + frame) / decay),
    fade = x * x * (3 - 2 * x);
  if (fade === 1) return;
  const point = (f) => ({
    f,
    point: at(index, f, 'tip').applyMatrix4(anchor.matrixWorld),
    handle: at(index, f, 'grip').applyMatrix4(anchor.matrixWorld),
  });
  const all = Array.from({ length: (end - base) * 2 + 1 }, (_, i) => point(base + i / 2));
  const left = Math.max(base, end - hold * (1 - 0.93 * fade));
  const edge = [point(left), ...all.filter((p) => p.f > left + 0.001)];
  if (edge.length < 2) return;
  edge.full = all;
  let advance = 0;
  for (let i = 1; i < all.length && all[i].f <= left; i++)
    advance += all[i].point.distanceTo(all[i - 1].point);
  fx.melee.ribbon(fx, edge, width, 1 - fade, advance, 21 + index, 0);
}
export async function attachMelee(view, fx) {
  const ref = new EffectGroup(),
    anchor = new T.Group();
  ref.name = 'Melee performance';
  fx.group.add(ref);
  let melt,
    wasDrawn = false,
    current = null,
    serial,
    undo;
  const stageInverse = new T.Matrix4();
  const proxy = {
    paint(...args) {
      melt?.paint(...args, stageInverse);
    },
  };
  const art = await makeExtra(ref, view.camera, proxy, fx);
  ref.visible = false;
  const data = view.canvas.dataset;
  function reset() {
    undo?.();
    undo = null;
    if (!wasDrawn) return;
    ref.visible = false;
    wasDrawn = false;
    melt.reset();
    data.meleeTake = '';
    data.meleeFrame = '';
    data.meleeBlade = '';
    data.meleeLayer = '';
    data.meleeMist = '';
  }
  return {
    draw(s, source) {
      const base = (s.cycleFrame ?? s.f) - s.f;
      const read = base && source ? (f) => source(base + f) : source;
      undo?.();
      undo = null;
      if (!s.meleeTake || !view.akoRig || s.akoHidden) {
        reset();
        return;
      }
      wasDrawn = true;
      if (!melt) melt = makeVanish(view);
      const { hit, frame, chain, blade } = s.meleeTake;
      if (hit === 4 && view.akoRig.top)
        view.akoRig.top.whip = () => {
          const n = frame;
          const orb =
            n >= 5 && n < 17.2
              ? lashOrb(Math.min(14, n)).clone().applyMatrix4(ref.matrixWorld)
              : null;
          const end = lashLength(n);
          if (n < 14 || n >= 30.3 || end <= 0.14) return { orb };
          const c = lashCurve(n);
          return {
            orb,
            line: Array.from({ length: 25 }, (_, i) =>
              c.getPointAt((end * i) / 24).applyMatrix4(ref.matrixWorld)
            ),
          };
        };
      const pose = s.live?.combat?.motion ?? s.live?.combat?.outgoing;
      const generation = pose?.execution;
      if (current !== hit || generation !== serial) {
        current = hit;
        serial = generation;
        melt.clearStored();
      }
      // Only the private adapter addresses the author's separated FX sections.
      const token = chain ? frame : hit * 1000 + frame,
        e = event(token);
      if (e >= 0 && !melt.clouds[e][8] && read) {
        const k = EVENTS[e] % 1000;
        const samples = [2, 8].map((n) => read(k + n));
        if (samples.every((p) => p?.meleeTake?.hit === hit)) {
          let j = 0;
          view.akoRig.sampleAuthored(s, samples, (_, p) => {
            place(anchor, p);
            melt.capture(e, [2, 8][j++], anchor);
          });
        }
      }
      if (e >= 0) {
        place(anchor, s);
        stageInverse.copy(anchor.matrixWorld).invert();
      }
      ref.position.setScalar(0);
      ref.rotation.y = 0;
      ref.visible = true;
      ref.updateMatrixWorld(true);
      // Spatters and the grip share an origin. Ground rings get the transform at contact.
      undo = melt.body(token);
      melt.after(token);
      art.paint(token);
      place(ref, s);
      outgoingEdge(s, read, fx, anchor);
      let inverse,
        locked = -1;
      art.ground(hit, chain, (m, f) => {
        if (!m.visible || !read || frame <= f) return;
        if (f !== locked) {
          const p = read(f);
          if (p?.meleeTake?.hit !== hit) return;
          place(anchor, p);
          locked = f;
        }
        inverse ??= ref.matrixWorld.clone().invert();
        m.position.applyMatrix4(anchor.matrixWorld).applyMatrix4(inverse);
        m.rotation.y += anchor.rotation.y - ref.rotation.y;
      });
      if (hit === 4) {
        for (const line of view.attackEffects.paths) if (line.visible) fx.mute(line);
        view.whip.visible = false;
      }
      data.meleeTake = String(hit);
      data.meleeFrame = String(frame);
      data.meleeBlade = blade ? 'grip' : 'off';
      data.meleeLayer =
        hit === 4 && frame >= 14 && frame < 30.3
          ? 'whip'
          : hit === 5
            ? 'spouts'
            : hit === 4 && frame < 14
              ? 'orb'
              : 'slash';
      data.meleeMist = String(e);
    },
    dispose() {
      reset();
      melt?.dispose();
      art.dispose();
      ref.removeFromParent();
    },
  };
}
