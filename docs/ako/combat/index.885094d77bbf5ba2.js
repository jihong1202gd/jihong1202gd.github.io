// The caller supplies the JSON once. No network, DOM, render loop or WebGL contexts here.
import { CombatSession, PracticeDriver, replay as playLog } from '/docs/ako/combat/engine.4bcfe29ac6510558.js';
import { practiceSettings } from '/docs/ako/combat/party.f90b65ac374daf48.js';
import { basicPolicy } from '/docs/ako/combat/basic-combat.99131473c9e1fd16.js';
import { actionPolicy } from '/docs/ako/combat/timeline.2b321684398df0ed.js';
import { InputPort } from '/docs/ako/combat/input.075a3293e91458a3.js';

export { CombatSession, PracticeDriver, replay } from '/docs/ako/combat/engine.4bcfe29ac6510558.js';
export { Timeline, ContactLedger, actionPolicy } from '/docs/ako/combat/timeline.2b321684398df0ed.js';
export { InputPort, IntentSlot } from '/docs/ako/combat/input.075a3293e91458a3.js';
export { contact, sweep, advanceBody, makeBody } from '/docs/ako/combat/space.7fe3fc6f829044f4.js';
export { counterAdvanceAt, counterFlightFrames } from '/docs/ako/combat/counter-kinematics.8ed319e8af263347.js';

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
