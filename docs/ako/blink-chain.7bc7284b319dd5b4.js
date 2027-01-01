import { traitsOf } from '/docs/ako/actions.f64238fd4158a7df.js';
import { pages } from '/docs/ako/pages-data.1e22df3f6d687c59.js';
import { blinkAttackPreview, enemiesAt, frameState, modesFor } from '/docs/ako/geometry.d37008e9d44e9ef2.js';

const wait = pages[14];

// The scene clock starts at neutral dodge. The page clock reaches zero only
// when the live attack connects (success) or the wait expires (expiry).
export function createBlinkChain(page, mode, sharedBranch = 0) {
  const success = traitsOf(page.actionId).answersBlow;
  if (!success && !traitsOf(page.actionId).lapses) return null;

  const encounter = blinkAttackPreview(success ? 'direct' : 'across');
  const prefix = success ? encounter.contact : wait.end;
  if (prefix == null) return null;

  const preludePage = success
    ? { ...wait, blinkPreview: encounter, field: [encounter.attacker] }
    : { ...wait, blinkPreview: encounter };
  const waitModes = modesFor(preludePage);
  const preludeMode =
    waitModes.find(
      (item) => item.swap === undefined && item.branch === (mode.branch ?? sharedBranch)
    ) ?? waitModes[0];
  const terminal = frameState(preludePage, preludeMode, prefix);
  const after = success
    ? page
    : {
      ...page,
      field: (frame) => enemiesAt(page, prefix + frame),
      anchor: { ...page.anchor, x: terminal.actor.x, z: terminal.actor.z },
    };
  const contact = success
    ? { ...terminal.blink, start: encounter.start - prefix, contact: 0 }
    : null;

  function read(localFrame) {
    const prelude = localFrame < 0;
    const chainFrame = localFrame + prefix;
    const state = prelude
      ? frameState(preludePage, preludeMode, Math.max(0, chainFrame))
      : frameState(after, mode, localFrame);
    if (!prelude && contact && localFrame < 19) {
      state.blink = { ...contact, projectile: localFrame === 0 ? contact.projectile : null };
    }
    return { ...state, chainFrame, prelude, chainEncounter: encounter };
  }

  return { prefix, read };
}
