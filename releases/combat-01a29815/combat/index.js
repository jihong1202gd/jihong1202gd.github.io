// The caller supplies the JSON once. No network, DOM, render loop or WebGL contexts here.
import {CombatSession, PracticeDriver, replay as playLog} from './engine.js';
import {practiceSettings} from './party.js';
import {basicPolicy} from './basic-combat.js';
import {actionPolicy} from './timeline.js';
import {InputPort} from './input.js';

export {CombatSession, PracticeDriver, replay} from './engine.js';
export {Timeline, ContactLedger, actionPolicy} from './timeline.js';
export {InputPort, IntentSlot} from './input.js';
export {contact, sweep, advanceBody, makeBody} from './space.js';
export {counterAdvanceAt,counterFlightFrames} from './counter-kinematics.js';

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
