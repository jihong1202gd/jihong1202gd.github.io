import { moveDoes } from '/docs/ako/moves.c350cd148c79944a.js';
import { idleNames, idlePose, blinkPose } from '/docs/ako/runtime/idle-clock.d24b6aede44ac843.js';
import { prepareEffects } from '/docs/ako/runtime/effect-sources.4618819ec7d8a68f.js';
import { actionById, sourceKey } from '/docs/ako/runtime/attack-book.1bb9b67636a31f1b.js';
import { attackId } from '/docs/ako/skilltakes/attack-clock.c16dcac43735edf9.js';
import { combatId } from '/docs/ako/performance/melee-clock.4e69ec0b58c6dd84.js';
import { partyFrame } from '/docs/ako/combat/party-view.64ba1171b3eca36b.js';

// Inject the current reader's instances. Never import a case-specific release path.
export function planForCombat(catalog, motionPlan) {
  const byName = new Map([...motionPlan.forScope('all')].map(([slot, id]) => [id, slot]));
  const clips = new Set(idleNames),
    pages = new Set();
  for (const spec of Object.values(catalog.actions)) {
    if (!spec.motion) continue;
    pages.add(spec.internal);
    const alt = actionById(spec.id)?.reverse;
    if (alt) clips.add(alt);
    for (const clip of Object.values(spec.motion))
      if (clip.id) clips.add(attackId(spec.id, clip.id) ?? combatId(spec.id, clip.id));
  }
  const slots = [...clips].map((id) => {
    if (!byName.has(id)) throw Error('Missing R3 motion ' + id);
    return byName.get(id);
  });
  return { slots, effectPages: [...pages], swap: true };
}

// One preparation per active generation. The existing reader owns byte retries,
// decoded resources and their lifetime. This adapter only leases an instance.
export async function prepareCombat(catalog, { characters, effectResources: fx }) {
  const scope = planForCombat(catalog, characters.plan);
  const ids = characters.plan.forScope(scope);
  const slots = new Map([...ids].map(([slot, id]) => [id, slot]));
  const [actor, bundle] = await Promise.all([characters.prepare(scope), prepareEffects(scope, fx)]);
  const { assets, forms, melee, studio } = bundle;
  return {
    scope,
    create() {
      const avatar = actor.create();
      let release;
      try {
        for (const a of Object.values(catalog.actions)) {
          if (!a.motion || !scope.effectPages.includes(a.internal)) continue;
          for (const [kind, clip] of Object.entries(a.motion)) {
            if (!clip.id) continue;
            const row = actionById(a.id);
            const limit = kind === 'linked' ? a.cancel : (a.motion.recoveryMap?.at(-1)[1] ?? a.end);
            const last = row?.sequence ? sourceKey(row, limit) : clip.offset + limit;
            if (
              last >
              Math.round(
                avatar.player.clips.get(
                  slots.get(attackId(a.id, clip.id) ?? combatId(a.id, clip.id))
                ).duration * 60
              )
            )
              throw Error('Truncated pose ' + clip.id);
          }
        }
        release = bundle.retain();
      } catch (e) {
        avatar.dispose();
        throw e;
      }
      let isDisposed = false;
      return {
        avatar,
        assets,
        forms,
        melee,
        studio,
        bundle,
        scope,
        slots,
        party: null,
        // Prepare the actor and party without mutating the animation mixer.
        // Scene hosts let the final view evaluate the pose including blends.
        prepareFrame(state) {
          if (isDisposed) throw Error('Closed combat instance');
          this.party = partyFrame(state);
          avatar.root.visible = state.owner === 'ako' || !!state.combat.outgoing;
          return this.party;
        },
        locate(state, offset = 0) {
          const { motion, outgoing, stance } = state.combat;
          const pose = motion ?? outgoing;
          if (!pose)
            return { ...idlePose(stance === 'melee' ? 0 : 1, 0, state.tick % 60), label: 'idle' };
          if (moveDoes(pose.id).waits)
            return { ...blinkPose(pose.frame + offset), label: 'blink', variant: pose.clip };
          const id =
            attackId(pose.id, pose.clip, stance, pose.frame, pose.initialStance) ??
            combatId(pose.id, pose.clip);
          const clip = slots.get(id),
            duration = avatar.player.clips.get(clip).duration;
          const row = actionById(pose?.id);
          const local = pose.clipFrame + offset;
          const key = row?.sequence ? sourceKey(row, pose.frame + offset) : local;
          const seconds = Math.max(0, Math.min(duration, key / 60));
          return {
            clip,
            seconds,
            frame: row?.sequence ? Math.max(0, local) : Math.round(seconds * 60),
            variant: pose?.clip,
            label: pose?.id ?? 'idle',
          };
        },
        sample(state) {
          this.prepareFrame(state);
          if (!avatar.root.visible) return;
          const { clip, seconds } = this.locate(state);
          avatar.player.sample(clip, seconds);
        },
        dispose() {
          if (isDisposed) return;
          isDisposed = true;
          try {
            avatar.dispose();
          } finally {
            release();
          }
        },
      };
    },
  };
}
