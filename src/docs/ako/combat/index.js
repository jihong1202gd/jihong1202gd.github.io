// The caller supplies the JSON once. No network, DOM, render loop or WebGL contexts here.
import { CombatSession, PracticeDriver, replay as playLog } from '/docs/ako/combat/engine.js';
import { practiceSettings } from '/docs/ako/combat/party.js';
import { basicPolicy } from '/docs/ako/combat/basic-combat.js';
import { actionPolicy } from '/docs/ako/combat/timeline.js';
import { InputPort } from '/docs/ako/combat/input.js';

export { CombatSession, PracticeDriver, replay } from '/docs/ako/combat/engine.js';
export { Timeline, ContactLedger, actionPolicy } from '/docs/ako/combat/timeline.js';
export { InputPort, IntentSlot } from '/docs/ako/combat/input.js';
export { contact, sweep, advanceBody, makeBody } from '/docs/ako/combat/space.js';
export { counterAdvanceAt, counterFlightFrames } from '/docs/ako/combat/counter-kinematics.js';

export function createPractice(
  catalog,
  {
    policy = actionPolicy(catalog),
    onAccept,
    maxSteps = 6,
    holdMs = catalog.tuning.holdMs,
    ...options
  } = {}
) {
  if (catalog.schema !== 1 || catalog.practice.practiceFps !== 60)
    throw Error('Incompatible combat catalog');
  return new PracticeDriver(
    new CombatSession(catalog, options, policy),
    new InputPort({ holdMs, onAccept }),
    maxSteps
  );
}

export { basicPolicy };
export function createCombat(catalog, options = {}) {
  return createPractice(catalog, { ...practiceSettings(options), policy: basicPolicy(catalog) });
}
export function replayCombat(catalog, log, observe) {
  return playLog(catalog, log, basicPolicy(catalog), observe);
}
