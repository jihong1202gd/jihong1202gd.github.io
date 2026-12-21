import { arena,fogRadius } from '../../ako-01a27a39/assets/ako-blink-practice-state.js?v=recharge1';
import { actorRadius,clamp,ease } from '../../ako-01a27a39/ako-visualization/geometry.js?v=01a2253f';
import {blinkStaging} from '../../ako-01a27a39/ako-visualization/blink-staging.js';
function waitingFog(now) {
  if(now.phase!=='waiting')return null;
  return {point:now.actor,kind:'mist',opacity:.57,size:2.15,phase:0};
}

function threatProgress(now) {
  return (now.tick-now.shot.start)/(now.shot.release-now.shot.start);
}

function counterCue(sample) {
  const now=sample.practice;
  if(now.action!=='success')return null;
  const hit=sample.p.attacks[0].frame;
  const capture=clamp(sample.f/hit);
  const age=sample.f-hit;
  return {capture, burst:age>=0&&age<13?age/13:null, squeeze:sample.f>=8&&age<3};
}

function counterCamera(view,sample){
  const now=sample?.practice;
  const reach=(now?.bounds.far??arena.far)-arena.far;
  const lift=now?.enemy.y??0;
  const stagingEye=[-9-reach*.32,13.2+reach*.43+lift*.92,-9-reach*.32];
  const stagingFocus=[.15,.85+lift*.42,6+reach*.43];
  const blend=now?.action==='success'?ease((sample.f+2)/10)*(1-ease((sample.f-sample.mode.end+15)/15)):0;
  if(blend>0){
    const {actor,enemy}=now;
    const gap=Math.hypot(actor.x-enemy.x,actor.z-enemy.z);
    const rearX=gap?(actor.x-enemy.x)/gap:0;
    const rearZ=gap?(actor.z-enemy.z)/gap:1;
    const distance=Math.max(9,Math.hypot(actor.x-enemy.x,actor.z-enemy.z)*1.15);
    const middle=[(actor.x+enemy.x)/2,1.35,(actor.z+enemy.z)/2];
    const eye=[middle[0]-distance*rearZ+2.2*rearX,5.4+distance*.12,middle[2]+distance*rearX+2.2*rearZ];
    view.camera.position.set(...stagingEye.map((v,i)=>v+(eye[i]-v)*blend));
    view.camera.lookAt(...stagingFocus.map((v,i)=>v+(middle[i]-v)*blend));
  }else{
    view.camera.position.set(...stagingEye);
    view.camera.lookAt(...stagingFocus);
  }
  view.camera.updateMatrixWorld();
  view.canvas.dataset.practiceCamera=blend>.8?'rear-counter':blend>0?'transition':'field';
}

export {counterCamera,counterCue,waitingFog,threatProgress};
