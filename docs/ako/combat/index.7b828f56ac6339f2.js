// The caller supplies the JSON once. No network, DOM, render loop or WebGL contexts here.
import {CombatSession, PracticeDriver, replay as playLog} from '/docs/ako/combat/engine.6ccaaf50c89d5726.js';
import {practiceSettings} from '/docs/ako/combat/party.a10157b699cd6618.js';
import {basicPolicy} from '/docs/ako/combat/basic-combat.eac17ef09f22296c.js';
import {actionPolicy} from '/docs/ako/combat/timeline.216f4f8fd6cde16f.js';
import {InputPort} from '/docs/ako/combat/input.d278efbf8d37204b.js';

export {CombatSession, PracticeDriver, replay} from '/docs/ako/combat/engine.6ccaaf50c89d5726.js';
export {Timeline, ContactLedger, actionPolicy} from '/docs/ako/combat/timeline.216f4f8fd6cde16f.js';
export {InputPort, IntentSlot} from '/docs/ako/combat/input.d278efbf8d37204b.js';
export {contact, sweep, advanceBody, makeBody} from '/docs/ako/combat/space.a8dab8e00b4e75eb.js';
export {counterAdvanceAt,counterFlightFrames} from '/docs/ako/combat/counter-kinematics.974292ddff6a1215.js';

export function createPractice(catalog,{policy=actionPolicy(catalog),onAccept,
  maxSteps=6,holdMs=catalog.tuning.holdMs,...options}={}){
  if(catalog.schema!==1||catalog.practice.practiceFps!==60)throw Error('Incompatible combat catalog');
  return new PracticeDriver(new CombatSession(catalog,options,policy),
    new InputPort({holdMs,onAccept}),maxSteps);
}

export {basicPolicy};
export function createCombat(catalog,options={}){
  return createPractice(catalog,{...practiceSettings(options),policy:basicPolicy(catalog)});
}
export function replayCombat(catalog,log,observe){
  return playLog(catalog,log,basicPolicy(catalog),observe);
}
