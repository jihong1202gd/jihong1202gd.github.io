// The caller supplies the JSON once. No network, DOM, render loop or WebGL contexts here.
import { CombatSession, PracticeDriver, replay as playLog } from '/docs/ako/combat/engine.9c829d10c695c844.js';
import { practiceSettings } from '/docs/ako/combat/party.f90b65ac374daf48.js';
import { basicPolicy } from '/docs/ako/combat/basic-combat.1701c0556e885410.js';
import { actionPolicy } from '/docs/ako/combat/timeline.1ab2c9a15d3b89de.js';
import { InputPort } from '/docs/ako/combat/input.075a3293e91458a3.js';

export { CombatSession, PracticeDriver, replay } from '/docs/ako/combat/engine.9c829d10c695c844.js';
export { Timeline, ContactLedger, actionPolicy } from '/docs/ako/combat/timeline.1ab2c9a15d3b89de.js';
export { InputPort, IntentSlot } from '/docs/ako/combat/input.075a3293e91458a3.js';
export { contact, sweep, advanceBody, makeBody } from '/docs/ako/combat/space.7fe3fc6f829044f4.js';
export { counterAdvanceAt, counterFlightFrames } from '/docs/ako/combat/counter-kinematics.5b31202a5122d0c6.js';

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
