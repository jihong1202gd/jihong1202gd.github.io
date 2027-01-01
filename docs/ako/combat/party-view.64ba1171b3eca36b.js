import { moveOf } from '/docs/ako/moves.c350cd148c79944a.js';
// R3 data boundary. An embedding sheet owns its DOM, scene, camera and HUD.
const portraits = Object.freeze({
  ako: 'assets/portraits/ako-portrait.png',
  sanhua: 'assets/portraits/sanhua.webp',
  verina: 'assets/portraits/verina.webp',
});
const tint = { sanhua: 0x3c89b9, verina: 0x718849 };

export function partyFrame(state) {
  const { actor, owner, tick, combat } = state;
  const { residual, party } = combat;
  const entry = party.lastChange;
  const age = entry ? tick - entry.at : null;
  // R3 page 33 last cut starts at 83f.
  const fade = moveOf(residual?.id).fade?.(residual.frame) ?? 0;
  return {
    pilot: owner,
    cameraTarget: actor,
    ako: owner === 'ako' ? actor : (residual?.body ?? null),
    akoAlpha: owner === 'ako' || residual ? 1 - fade * fade * (3 - 2 * fade) : 0,
    incoming: owner === 'ako' ? null : { ...actor, color: tint[owner] },
    portraits: party.portraits.map((id) => ({
      id,
      src: portraits[id],
      control: 'party' + { ako: 1, sanhua: 2, verina: 3 }[id],
    })),
    entry: entry && { ...entry, age },
    concerto: party.concerto[owner],
  };
}
