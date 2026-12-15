import {updateGeometry} from './runtime/geometry-stream.js';
import * as THREE from './assets/vendor/three.module.min.js';
import {renderers} from './runtime/renderer-provider.js';
import { blinkStaging } from './blink-staging.js';
import { AkoBackView } from './view3d.js?v=01a21a86';
import {createOptics} from './conti-optics.js';
import {contactBeat,impactLens} from './impact-response.js';
import {wetFloor} from './conti-reflection.js';
import { boulderFlightFrames, clamp, ease, mix, ringPoints, drillEnvelope, visibleHitEnemies, rangedWrist } from './geometry.js?v=01a2253f';

import { AttackEffects, slamContact, whipPhase } from './attack-effects.js?v=01a2253f';

function makeBlinkFog() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=160;
  const ctx=canvas.getContext('2d');
  for(const [x,y,r,opacity] of [[84,82,57,.93],[57,69,39,.60],[104,62,42,.65],[54,99,34,.56],[103,105,43,.58],[79,42,30,.48]]){
    const gradient=ctx.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,'rgba(150,26,59,'+opacity+')');
    gradient.addColorStop(.47,'rgba(194,56,82,'+(opacity*.64)+')');
    gradient.addColorStop(1,'rgba(223,116,135,0)');
    ctx.fillStyle=gradient;
    ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  return texture;
}

const vertical = new THREE.Vector3(0,1,0);
const hipPivot = new THREE.Vector3(0,.95,0);
const plantedSword = new THREE.Vector3(slamContact.side,.68,slamContact.forward);
const plantedRotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),-Math.PI);
const poses = {
// [left hand, right hand, torso pitch, knee lift]
  dragSword:[[-.33,.71,.12],[.00,.64,.19],.29,.05],
  risingBlade:[[.24,1.77,.50],[.47,1.95,.51],-.24,.15],
  shoulder:[[-.25,.99,.22],[.35,1.49,.08],.17,0],
  heavyReady:[[-.28,1.15,.19],[.43,1.86,-.31],-.18,.03],
  heavyDrop:[[-.19,1.07,.39],[.36,.66,.73],.43,.14],
  whipReady:[[-.35,1.26,.07],[.42,1.40,-.27],-.04,.03],
  whipRight:[[-.33,1.12,.31],[.58,1.26,.38],.15,.02],
  whipLeft:[[-.19,1.06,.05],[-.36,1.36,.62],.12,.04],
  contempt:[[-.25,1.04,.13],[.20,1.02,.32],-.12,0],
  afraid:[[-.09,1.42,.15],[.08,1.42,.17],.34,.06],
  frustrated:[[-.33,1.27,.29],[.34,1.74,.09],.11,.02],
  relieved:[[-.13,1.35,.34],[.12,1.48,.30],.03,0],
  takeProp:[[-.37,1.35,.55],[.19,1.10,.16],.13,0],
  roar:[[-.48,1.61,.30],[.57,1.64,.17],-.31,.04],
  idle:[[-.20,1.03,.18],[.20,1.03,.18],0,0],
  overhead:[[-.25,1.9,.24],[.25,1.9,.24],-.18,.04],
  slam:[[-.2,.88,.68],[.21,.78,.72],.42,.14],
  recover:[[-.29,.93,.28],[.16,.88,.45],.30,0],
  service:[[-.15,1.07,.35],[.24,1.62,.27],-.04,0],
  spinReady:[[-.37,1.10,.06],[.41,1.28,-.42],-.05,.02],
  spin:[[-.42,1.19,.16],[.58,1.28,.18],.06,.10],
  turn:[[-.48,1.15,.04],[.45,1.24,.05],-.03,.03],
  heart:[[-.08,1.48,.42],[.08,1.48,.42],-.03,0],
  charge:[[-.09,1.40,.52],[.09,1.40,.52],.06,0],
  stompReady:[[-.57,1.28,.09],[.57,1.28,.09],0,.35],
  stomp:[[-.43,1.05,.02],[.42,1.05,.02],.14,.05],
  flipTuck:[[-.24,1.19,.39],[.24,1.19,.39],.13,.28],
  stompLand:[[-.31,1.09,.27],[.31,1.09,.27],.24,.01],
  shotReady:[[-.25,1.06,.16],[.29,1.55,.30],-.09,.08],
  shotRight:[[-.18,1.1,.19],rangedWrist.shot,-.09,0],
  blow:[[-.17,1.08,.10],[.07,1.65,.31],0,0],
  pitchReady:[[-.27,1.31,.19],[.4,1.67,-.40],-.16,.04],
  pitch:[[-.37,1.21,.16],rangedWrist.pitch,.28,.10],
  pitchLeft:[[-.14,1.28,.75],[.38,1.03,.13],.16,.09],
  curtsy:[[-.32,.88,.08],[.31,.88,.08],.11,.01],
  adjust:[[-.24,1.76,.21],[.24,1.76,.21],.05,0],
  arch:[[-.41,1.68,-.47],[.41,1.68,-.47],-.36,.07],
  lookHand:[[-.21,1.63,.41],[.31,1.07,.12],.05,0],
  claw:[[-.43,.85,.7],[.43,.85,.7],.36,.13],
  boulderBind:[[-.51,1.29,.30],[.26,1.08,.11],.09,.045],
  boulderDraw:[[-.58,1.55,-.33],[.31,1.24,.17],-.16,.075],
  boulderFollow:[[.04,1.16,.51],[.36,1.10,-.13],.25,.11],
  drillReady:[[-.22,1.35,.41],[.33,1.74,-.39],-.13,.04],
  drill:[[-.32,1.24,.07],[.26,1.47,.72],.11,.08],
  menace:[[-.31,1.08,.17],[.32,1.04,.11],-.08,0],
  brace:[[-.13,.92,.34],[.13,.92,.34],.16,0],
  bow:[[-.07,.98,.17],[.07,.98,.17],.31,0],
  deepBow:[[-.06,.86,.32],[.06,.86,.32],.58,0],
};
function setBone(mesh,a,b){
  const start=new THREE.Vector3(...a), end=new THREE.Vector3(...b);
  const direction=end.clone().sub(start);
  mesh.position.copy(start).addScaledVector(direction,.5);
  mesh.scale.y=direction.length();
  mesh.quaternion.setFromUnitVectors(vertical,direction.normalize());
}
function interpolate(a,b,t){
  return a.map((value,i)=>Array.isArray(value)?value.map((v,j)=>mix(v,b[i][j],t)):mix(value,b[i],t));
}
function boulderThrowPose(frame,claw,attack){
  const bind=claw.cancel+10;
  const start=attack.frame-boulderFlightFrames-3;
  if(frame<bind){
    return interpolate(poses.claw,poses.boulderBind,ease((frame-claw.cancel)/(bind-claw.cancel)));
  }
  if(frame<start){
    return interpolate(poses.boulderBind,poses.boulderDraw,ease((frame-bind)/(start-bind)));
  }
  if(frame<=attack.frame){
    const t=ease((frame-start)/(attack.frame-start));
    const u=1-t;
    const pose=interpolate(poses.boulderDraw,poses.boulderFollow,t);
    const from=poses.boulderDraw[0],to=poses.boulderFollow[0];
    const sweepOut=[-.73,1.80,-.27],sweepForward=[-.45,1.76,.72];
    pose[0]=from.map((c,j)=>u**3*c+3*u*u*t*sweepOut[j]+3*u*t*t*sweepForward[j]+t**3*to[j]);
    return pose;
  }
  return interpolate(poses.boulderFollow,poses.idle,ease((frame-attack.frame)/(attack.cancel-attack.frame)));
}

// Solve the elbow in the outward, downward plane while keeping both bones fixed.
function boulderArm(shoulder,elbow,wrist,side,weight){
  const root=new THREE.Vector3(...shoulder);
  const aim=new THREE.Vector3(...wrist).sub(root);
  const upper=.30, forearm=.32;
  const reach=clamp(aim.length(),.10,upper+forearm-.006);
  aim.normalize();
  const pole=new THREE.Vector3(side*.88,-.82,-.27);
  pole.addScaledVector(aim,-pole.dot(aim)).normalize();
  const along=(upper**2-forearm**2+reach**2)/(2*reach);
  const bend=Math.sqrt(Math.max(0,upper**2-along**2));
  const joint=root.clone().addScaledVector(aim,along).addScaledVector(pole,bend);
  const hand=root.addScaledVector(aim,reach);
  return [new THREE.Vector3(...elbow).lerp(joint,weight).toArray(),
    new THREE.Vector3(...wrist).lerp(hand,weight).toArray()];
}

function mirrorPose([left,right,pitch,knee]){
  return [[-right[0],right[1],right[2]],[-left[0],left[1],left[2]],pitch,-knee];
}
function rangedPose(state,fallback){
  const {p,ranged,f,mode}=state;
  const gun=p.move==='shot';
  const ready=gun?poses.shotReady:poses.pitchReady;
  const release=gun?poses.shotRight:poses.pitch;
  if(!ranged){
    const last=p.attacks[mode.n-1];
    const end=gun&&mode.soloEnd?mode.soloEnd:last.cancel;
    const previous=mode.n===2?mirrorPose(release):release;
    return interpolate(previous,fallback,ease((f-end)/6));
  }
  const {attack,start,end,hand}=ranged;
  const from=hand==='left'?mirrorPose(ready):ready;
  const to=hand==='left'?mirrorPose(release):release;
  if(gun&&hand==='left')to[3]=-.33;
  if(f<start+7){
    return interpolate(start?release:poses.idle,from,ease((f-start)/7));
  }
  const swing=gun?7:12;
  if(f<=attack.frame)return interpolate(from,to,ease((f-attack.frame+swing)/swing));
  const settle=gun?.55:.82;
  return interpolate(to,poses.recover,settle*ease((f-attack.frame-2)/(end-attack.frame-2)));
}
function material(color,opacity=1){
  return new THREE.MeshBasicMaterial({color,transparent:opacity<1,opacity,side:THREE.DoubleSide,depthWrite:opacity===1});
}
const swordOutline=[
  [-.036,-.51],[.036,-.51],[.038,-.24],[.115,-.24],[.086,.44],
  [.012,.68],[-.079,.47],[-.105,-.24],[-.036,-.24],
];
const swordRidge=[[0,-.22],[.015,.46],[.012,.68]];
// Display proportions estimated from the storyboard cuts, in metres.
const diagramSwordSizes={15:[1.60,.37],16:[1.66,.33],21:[1.82,.35],22:[1.82,.35],23:[1.70,.43],25:[1.91,.52]};
function bloodSword(){
  const shape=new THREE.Shape();
  swordOutline.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));
  shape.closePath();
  const sword=new THREE.Group();
  const blade=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.045,bevelEnabled:true,bevelSize:.011,bevelThickness:.009,bevelSegments:1,steps:1}),material(0x86253e));
  blade.position.z=-.023;sword.add(blade);
  const ridge=new THREE.Line(new THREE.BufferGeometry().setFromPoints(
    swordRidge.map(([x,y])=>new THREE.Vector3(x,y,.028)),
  ),new THREE.LineBasicMaterial({color:0xec859b}));
  sword.add(ridge);
  return sword;
}
export class StoryboardView extends AkoBackView {
  constructor(canvas, hooks={}, provider=renderers){
    super(canvas,provider);
    try{this.#buildStoryboard(canvas,hooks);}
    catch(error){this.passes.dispose();throw error;}
  }
  #buildStoryboard(canvas,hooks){
    this.resize(500,180);
    this.optics=this.passes.optics=createOptics(this.renderer);
    this.hooks=hooks;
    this.passes.reflection=wetFloor(this.renderer,this.scene,()=>[this.akoRig?.root,this.integratedEffects?.group,this.incoming?.root]);
    this.beam.visible=this.halo.visible=this.aimLine.visible=false;
    this.halo.geometry.dispose();
    this.halo.geometry=new THREE.CylinderGeometry(1,1,1,24,1,true);
    this.beamCaps=[1,-1].map(sign=>{
      const cap=new THREE.Mesh(new THREE.SphereGeometry(1,24,12,0,2*Math.PI,0,Math.PI/2),this.halo.material);
      cap.visible=false;
      this.scene.add(cap);
      return {cap,sign};
    });
    this.drillAura=new THREE.Mesh(new THREE.ConeGeometry(1,1,24),new THREE.MeshBasicMaterial({
      color:0xcd426e,transparent:true,opacity:.17,depthWrite:false,
    }));
    this.drillAura.visible=false;
    this.scene.add(this.drillAura);
    this.attackEffects=new AttackEffects(this.scene);
    this.motionTraces=new WeakMap();
    this.weapon=bloodSword();
    this.ako.root.add(this.weapon);
    this.prop=new THREE.Group();
    this.prop.add(new THREE.Mesh(new THREE.CylinderGeometry(.065,.09,.48,12),material(0x716660)));
    const plate=new THREE.Mesh(new THREE.CylinderGeometry(.28,.20,.06,20),material(0x716660));
    plate.position.y=.25;this.prop.add(plate);
    for(let i=0;i<3;i++){
      const wick=new THREE.Mesh(new THREE.CylinderGeometry(.025,.028,.12,8),material(0xe09ca7));
      wick.position.set((i-1)*.106,.33,0);this.prop.add(wick);
    }
    this.ako.root.add(this.prop);
    this.aura=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),material(0x9f274e,.22));
    this.scene.add(this.aura);
    this.bombFragments=new THREE.Group();
    for(let i=0;i<12;i++){
      this.bombFragments.add(new THREE.Mesh(new THREE.OctahedronGeometry(.13,0),material(0xbd385d,.72)));
    }
    this.scene.add(this.bombFragments);
    this.boulder=new THREE.Mesh(new THREE.BoxGeometry(4,4,4),material(0x6c3d4e,.62));
    this.scene.add(this.boulder);
    this.whip=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xb63059}));
    this.scene.add(this.whip);
    this.blinkClouds=[];
    this.blinkFogTexture=null;
    this.orb=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),material(0xba3151,.65));
    this.scene.add(this.orb);
    this.drill=new THREE.Mesh(new THREE.ConeGeometry(.5,3,24),material(0xa93358,.78));
    this.scene.add(this.drill);
    this.bombSurface=new THREE.Group();
    for(const [i,tilt] of [.52,1.63,2.70].entries()){
      const radial=new THREE.TorusGeometry(1,.009,6,48,Math.PI*(1.45+i*.13));
      const arc=new THREE.Mesh(radial,material(i===1?0xba4767:0x963344,.50));
      arc.rotation.set(tilt,i*.65,i*.96);
      this.bombSurface.add(arc);
    }
    this.scene.add(this.bombSurface);
    this.shock=new THREE.LineLoop(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xb9315b,transparent:true}));
    this.scene.add(this.shock);
    this.groundArea = new THREE.Mesh(new THREE.BufferGeometry(),material(0xb9315b,.17));
    this.scene.add(this.groundArea);
    this.heightEdges = new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xb9315b,transparent:true}));
    this.scene.add(this.heightEdges);
    this.actorMaterials=new Map();
    this.ako.root.traverse(node=>{
      if(node.material)this.actorMaterials.set(node.material,{opacity:node.material.opacity,transparent:node.material.transparent});
    });
    this.enemyLabels=document.createElement('div');
    this.enemyLabels.className='combat-enemy-labels';
    this.enemyLabels.setAttribute('aria-hidden','true');
    canvas.after(this.enemyLabels);
  }
  resetActors(){
    for(const d of this.dummies.values()){
      this.scene.remove(d.root);
      d.root.traverse(obj=>{
        obj.geometry?.dispose();
        if(obj.material){obj.material.map?.dispose();obj.material.dispose();}
      });
    }
    this.dummies.clear();
    this.enemyLabels.replaceChildren();
  }
  diagramBladePoint(page,[x,y]){
    const {weapon}=this;
    const [length,width]=diagramSwordSizes[page]??[1.19,.22];
    const growth=page===16?weapon.scale.y:this.diagramGrowth??1;
    return weapon.localToWorld(new THREE.Vector3(
      x*width*growth/(.22*weapon.scale.x),-.40+(y+.40)*length*growth/(1.19*weapon.scale.y),0));
  }
  motionTrace(state,frameAt,from,to,anchor){
    if(!frameAt)return [];
    let cached=this.motionTraces.get(state.mode);
    if(!cached){cached=new Map();this.motionTraces.set(state.mode,cached);}
    const origin=(state.cycleFrame??state.f)-state.f;
    const key=origin+':'+from+':'+to+':'+anchor;
    if(cached.has(key))return cached.get(key);
    const points=[];
    for(let frame=from;frame<=to;frame+=.5){
      const sample=frameAt(origin+frame);
      if(sample.p!==state.p||sample.f!==frame)break;
      this.pose(sample,false);
      if(anchor==='sword'){
        if(!this.weapon.visible)break;
        points.push({frame,
          point:this.weapon.localToWorld(new THREE.Vector3(.012,.68,0)),
          diagram:this.diagramBladePoint(state.p.page,[.012,.68]),
        });
      }else{
        points.push({frame,point:this.ako.arms[anchor].hand.getWorldPosition(new THREE.Vector3())});
      }
    }
    this.pose(state,false);
    cached.set(key,points);
    return points;
  }
  diagramPose(sample,page=sample?.p.page) {
    if(sample)this.pose(sample,false);
    const {root,head,arms,legs}=this.ako;
    const local=(object,x,y,z)=>object.localToWorld(new THREE.Vector3(x,y,z));
    const forward=new THREE.Vector3(0,0,1).applyQuaternion(root.quaternion);
    const weapon=this.weapon;
    let blade=null,tray=null;
    if(weapon.visible&&this.diagramGrowth!==0){
      const outlinePoint=point=>this.diagramBladePoint(page,point);
      blade={perimeter:swordOutline.map(outlinePoint),ridge:swordRidge.map(outlinePoint)};
    }else if(page===24&&this.transferScale>0){
      const hand=arms[1].hand;
      const point=([x,y])=>local(hand,x*.42*this.transferScale,(y+.40)*this.transferScale,(y+.40)*this.transferScale);
      blade={perimeter:swordOutline.map(point),ridge:swordRidge.map(point)};
    }
    if(this.prop.visible){
      const radius=.37;
      tray={
        rim:Array.from({length:20},(_,i)=>{
          const angle=i*Math.PI/10;
          return local(this.prop,radius*Math.cos(angle),.25,radius*Math.sin(angle));
        }),
        candles:[-.14,0,.14].map(x=>local(this.prop,x,.38,0)),
      };
    }
    return {
      facing:Math.hypot(forward.x,forward.z)>.20?Math.atan2(forward.x,forward.z):null,
      head:head.getWorldPosition(new THREE.Vector3()),
      hips:local(root,0,.96,0),
      arms:arms.map(({upper,hand})=>[local(upper,0,-.5,0),local(upper,0,.5,0),hand.getWorldPosition(new THREE.Vector3())]),
      feet:legs.map(({shoe})=>shoe.getWorldPosition(new THREE.Vector3())),
      sword:weapon.visible?[local(weapon,0,-.40,0),local(weapon,.012,.68,0)]:null,
      blade,tray,
    };
  }
  diagramTrails() {
    // The final path belongs to the incoming character.
    return this.attackEffects.paths.slice(0,-1).flatMap(path=>{
      if(!path.visible||path.material.opacity<=.04)return [];
      if(path.userData.diagramPoints)return [{points:path.userData.diagramPoints,opacity:path.material.opacity}];
      const vertices=path.geometry.getAttribute('position'),points=[];
      for(let i=0;i<vertices.count;i++)points.push({
        x:vertices.getX(i),y:vertices.getY(i),z:vertices.getZ(i),
      });
      return [{points,opacity:path.material.opacity}];
    });
  }
  pose(state,report=true) {
    if(!state.poseFrom){
      this.applyPose(state,report);
      return;
    }
    const {root,torso,skirt,head,arms,legs}=this.ako;
    const bones=[torso,skirt,head,...arms.flatMap(({upper,fore,hand,cuff})=>[upper,fore,hand,cuff]),
      ...legs.flatMap(({upper,lower,shoe})=>[upper,lower,shoe])];
    this.applyPose(state.poseFrom,false);
    const rotation=root.quaternion.clone();
    const from=bones.map(bone=>[bone.position.clone(),bone.quaternion.clone(),bone.scale.clone()]);
    this.applyPose(state,report);
    const carry=1-state.poseBlend;
    root.quaternion.slerp(rotation,carry);
    bones.forEach((bone,i)=>{
      const [position,quaternion,scale]=from[i];
      bone.position.lerp(position,carry);
      bone.quaternion.slerp(quaternion,carry);
      bone.scale.lerp(scale,carry);
    });
  }
  applyPose(state,report) {
    const {p,actor,cut,phaseFrame,done,mode}=state;
    const fade=state.outroAlpha*(blinkStaging(state)?.bodyOpacity??1);
    for(const [m,base] of this.actorMaterials){
      const transparent=base.transparent||fade<1;
      if(transparent!==m.transparent){m.transparent=transparent;m.needsUpdate=true;}
      m.opacity=base.opacity*fade;
    }
    if(p.move==='beam'){
      const body=this.ako;
      body.root.position.set(actor.x,actor.y,actor.z);
      body.root.rotation.set(0,actor.yaw,0);
      body.head.rotation.x=0;
      body.root.visible=true;
      this.updateAko(state.f,-actor.yaw);
      this.akoRing.visible=true;
      this.akoRing.position.set(actor.x,.012,actor.z);
      this.akoRing.material.opacity=state.swapped?.48:.9;
      this.prop.visible=false;
      this.weapon.visible=false;
      return;
    }
    const index=state.mode.soloEnd&&state.f>=state.mode.soloEnd&&!state.mode.performance?p.poses.length-1:cut;
    const fromSolo=mode.soloEnd&&mode.performance&&state.f>=mode.soloEnd&&p.cuts[index]===mode.from;
    const priorIndex=fromSolo?p.solo[2]:Math.max(0,index-1);
    const a=poses[p.poses[index]],previous=poses[p.poses[priorIndex]];
    let pose=interpolate(previous,a,ease((phaseFrame-p.cuts[index]+4)/7));
    if(mode.branch!==undefined){
      const base=poses[p.poses[mode.branch]];
      if(p.move==='blinkWait')pose=interpolate(poses.idle,base,ease((state.f-28)/7));
      else pose=interpolate(state.f<35?poses.charge:base,state.f<35?base:poses.idle,state.f<35?0:ease((state.f-70)/20));
    }
    if(p.page===21&&state.f>=p.attacks[0].frame-3&&state.f<p.cuts[2]){
      const hit=p.attacks[0].frame;
      pose=interpolate(poses.overhead,poses.slam,ease((state.f-hit+3)/3));
    }
    if(p.move==='whip'&&state.f>=p.attacks[0].frame-7&&state.f<p.cuts[3]){
      const {reverse,progress}=whipPhase(state.f,p.attacks[0].ticks);
      pose=interpolate(reverse?poses.whipRight:poses.whipReady,
        reverse?poses.whipLeft:poses.whipRight,progress);
    }
    let throwArmBlend=0;
    if(p.move==='boulder'){
      const [claw,throwAttack]=p.attacks;
      const frame=state.f;
      if(frame<claw.cancel){
        pose=interpolate(poses.overhead,poses.claw,ease((frame-claw.frame+7)/7));
      }else if(mode.n>1){
        pose=boulderThrowPose(frame,claw,throwAttack);
        throwArmBlend=ease((frame-claw.cancel)/8)*(1-ease((frame-throwAttack.cancel)/(mode.end-throwAttack.cancel)));
      }
    }
    if(p.move==='rising'&&state.f<42){
      const swing=ease((state.f-19)/8);
      pose=interpolate(poses.dragSword,poses.risingBlade,swing);
    }
    if(p.move==='triple'&&state.f<60){
      const f=state.f;
      // Two short cycles and a longer third wind-up follow the timed impacts.
      const hit=f<=29?27:f<=42?33:51;
      const lead=hit===51?8:3;
      const slash=f<=hit?ease((f-hit+lead)/lead):1-ease((f-hit)/(hit===51?9:3));
      pose=interpolate(poses.heavyReady,poses.heavyDrop,slash);
    }
    if(Object.hasOwn(rangedWrist,p.move))pose=rangedPose(state,pose);
    if(p.move==='bomb'&&state.f<75){
      const f=state.f;
      pose=f<15?interpolate(poses.idle,poses.overhead,ease((f+3)/18)):
        f<56?interpolate(poses.overhead,poses.arch,ease((f-15)/31)):
        f<66?interpolate(poses.arch,poses.slam,ease((f-56)/10)):
        interpolate(poses.slam,poses.recover,ease((f-66)/9));
    }
    const intro=p.move==='stomp';
    const flipStart=intro?p.cuts[3]:0;
    const landAt=intro?p.cuts[4]:0;
    const flipProgress=intro?clamp((state.f-flipStart)/(landAt-flipStart)):0;
    if(intro&&state.f>=flipStart&&state.f<landAt){
      pose=interpolate(poses.turn,poses.flipTuck,Math.sin(Math.PI*flipProgress)**2);
    }else if(intro&&state.f>=landAt&&state.f<landAt+6){
      pose=interpolate(poses.stompLand,pose,ease((state.f-landAt)/6));
    }
    if(p.move==='blinkWait'&&state.f>=30&&mode.branch===1){
      const tremor=Math.sin(state.f*1.72)*.022;
      pose=pose.map((value,i)=>i<2?[value[0]+tremor,value[1],value[2]]:value);
    }
    if(p.move==='blinkSuccess'){
      const f=state.f;
      if(mode.follow==='melee'&&f>=24)pose=interpolate(poses.dragSword,poses.risingBlade,ease((f-44)/7));
      else if(mode.follow==='ranged'&&f>=24)pose=interpolate(poses.pitchReady,poses.pitch,ease((f-51)/12));
      else if(f>=39)pose=f<64?poses.blow:f<99?poses.adjust:poses.service;
      else pose=interpolate(poses.charge,poses.lookHand,ease((f-12)/6));
    }
    if(done)pose=p.page===20?poses.contempt:poses.idle;
    const [poseLeft,poseRight,pitch,knee]=pose;
    const left=[-poseLeft[0],poseLeft[1],poseLeft[2]];
    const right=[-poseRight[0],poseRight[1],poseRight[2]];
    const body=this.ako, f=state.f;
    body.torso.rotation.x=pitch; body.skirt.rotation.x=pitch*.32;
    body.head.rotation.x=pitch*.56; body.head.rotation.y=0; body.head.position.z=.26*pitch;
    for(const [i,poseWrist] of [left,right].entries()){
      const side=i?-1:1, shoulder=[side*.165,1.49,pitch*.09], arm=body.arms[i];
      let wrist=poseWrist;
      let elbow=[mix(shoulder[0],wrist[0],.55)+side*.059,mix(shoulder[1],wrist[1],.56)-.048,mix(shoulder[2],wrist[2],.55)-.043];
      if(throwArmBlend>0)[elbow,wrist]=boulderArm(shoulder,elbow,wrist,side,throwArmBlend);
      setBone(arm.upper,shoulder,elbow);setBone(arm.fore,elbow,wrist);
      arm.hand.position.fromArray(wrist);arm.cuff.position.fromArray(wrist);
      const swing=Math.abs(knee);
      const lift=(knee<0?i===0:i===1)?swing:swing*.28, foot=[side*.13,.08+lift,side*.07+lift*.50], leg=body.legs[i];
      const hip=[side*.13,.95,0], mid=[side*.13,.48+lift*.62,lift*.64];
      setBone(leg.upper,hip,mid);setBone(leg.lower,mid,foot);leg.shoe.position.fromArray(foot);
    }
    const attack=p.attacks[mode.n>1&&f>=p.attacks[0].cancel?1:0];
    const turning=p.page===22||p.page===33;
    const spin=turning?2*Math.PI*ease((f-(attack?.frame??0)+5)/20):0;
    let rotation=actor.yaw+spin;
    if(p.move==='shot'&&state.ranged?.hand==='left'){
      const progress=clamp((f-state.ranged.start)/(state.ranged.attack.frame-state.ranged.start));
      rotation+=Math.PI*Math.sin(Math.PI*progress)**2;
    }
    if(p.move==='liberation')rotation=2*Math.PI*ease((f-70)/40);
    body.root.rotation.set(0,rotation,0);
    const flipAngle=-2*Math.PI*ease(flipProgress);
    if(flipProgress>0&&flipProgress<1)body.root.rotateX(flipAngle);
    this.prop.visible=p.move==='liberation'&&f>=40&&!state.done;
    this.prop.position.set(left[0],left[1]+.14,left[2]+.12);
    this.prop.rotation.z=f>=70?.13:-.23;
    const wink=p.move==='liberation'&&f>=15&&f<27||p.move==='blinkSuccess'&&f>=102&&f<111||
      [18,21,26,27,28,32].includes(p.page)&&!done&&cut===p.sections.length-1&&(f%36)<9;
    body.eyes[0].scale.y=wink?.10:p.move==='blinkWait'&&mode.branch===0?.42:.75;
    body.root.position.set(actor.x,actor.y,actor.z);
    if(flipProgress>0&&flipProgress<1){
      // Keep the pelvis over the shared actor position while the rig turns around it.
      body.root.position.add(hipPivot).sub(hipPivot.clone().applyQuaternion(body.root.quaternion));
    }
    if(report&&intro){
      const head=body.head.getWorldPosition(new THREE.Vector3());
      const feet=body.legs.map(leg=>leg.shoe.getWorldPosition(new THREE.Vector3()).y);
      Object.assign(this.canvas.dataset,{
        introFlipDegrees:(flipAngle*180/Math.PI).toFixed(3),
        introHeadY:head.y.toFixed(3),
        introHeadForward:((head.x-actor.x)*Math.sin(rotation)+(head.z-actor.z)*Math.cos(rotation)).toFixed(3),
        introLowFootY:Math.min(...feet).toFixed(3),
        introHighFootY:Math.max(...feet).toFixed(3),
      });
    }else if(report){
      for(const key of ['introFlipDegrees','introHeadY','introHeadForward','introLowFootY','introHighFootY'])delete this.canvas.dataset[key];
    }
    body.root.visible=fade>0;
    this.akoRing.visible=body.root.visible;
    this.akoRing.position.set(actor.x,.012,actor.z);
    this.akoRing.material.opacity=state.swapped?.48:.9;
    this.heart.visible=p.page===20&&f<34||p.move==='liberation'&&f>=12&&f<40;
    this.heart.position.set(p.move==='liberation'?.20:0,p.move==='liberation'?1.88:1.44,.53); this.heart.scale.setScalar(mix(.38,1.05,ease(f/19)));
    this.charge.visible=p.page===20&&f>=20;
    const rising=p.move==='rising', triple=p.move==='triple';
    const reform=p.move==='blinkExpiry'&&f>=15&&f<90;
    this.transferScale=p.page===24?Math.sqrt(1-ease(f/10)):0;
    this.diagramGrowth=p.page===25?.25+.75*ease(f/9):p.page===21?(f<9?0:.28+.72*ease((f-9)/6)):1;
    this.weapon.visible=(p.page===21&&f<77||p.page===22&&f<=p.segments.find(s=>s.performance).start)
      ||rising&&f<42||triple&&f<60||reform||p.move==='blinkSuccess'&&mode.follow==='melee'&&f>=24;
    this.weapon.traverse(o=>{
      if(o.material){
        const opacity=reform?ease((f-15)/20):1;
        if(o.material.transparent!==(opacity<1)){o.material.transparent=opacity<1;o.material.needsUpdate=true;}
        o.material.opacity=opacity;
      }
    });
    if(rising||triple){
      const grip=new THREE.Vector3(...right);
      const blade=new THREE.Vector3(rising?-mix(-.48,.53,ease((f-19)/8)):-.28,triple?mix(.72,-.90,ease((1.86-right[1])/1.2)):mix(-.85,.72,ease((f-19)/8)),.54).normalize();
      this.weapon.position.copy(grip).addScaledVector(blade,.40*(triple?1.46:1.2));
      this.weapon.quaternion.setFromUnitVectors(vertical,blade);
      this.weapon.scale.set(1.35,triple?1.46:1.2,1.15);
    }else{
      this.weapon.scale.set(1,1,1);
      this.weapon.rotation.set(pitch*1.8+.72,0,p.page===22?1.12:.19);
      const grip=new THREE.Vector3(...right);
      const handOffset=new THREE.Vector3(0,-.43,0).applyQuaternion(this.weapon.quaternion);
      this.weapon.position.copy(grip).sub(handOffset);
      if(p.page===21&&f>=p.attacks[0].frame-3&&f<36){
        const drop=ease((f-p.attacks[0].frame+3)/3);
        this.weapon.position.lerp(plantedSword,drop);
        this.weapon.quaternion.slerp(plantedRotation,drop);
      }
      if(reform)this.weapon.scale.setScalar(mix(.14,1,ease((f-15)/20)));
    }
  }
  beamEffects({form,actor,target,f}) {
    const direction=new THREE.Vector3(Math.sin(actor.yaw),0,Math.cos(actor.yaw));
    if(form?.active){
      const {center,altitude,depth,radius}=form;
      const origin=new THREE.Vector3(center.x,altitude,center.z);
      const length=depth-2*radius;
      this.halo.visible=length>.001;
      this.halo.position.copy(origin).addScaledVector(direction,depth/2);
      this.halo.scale.set(radius,Math.max(.001,length),radius);
      this.halo.quaternion.setFromUnitVectors(vertical,direction);
      this.halo.material.opacity=.32*form.alpha/.84;
      for(const {cap,sign} of this.beamCaps){
        cap.visible=true;
        cap.position.copy(this.halo.position).addScaledVector(direction,sign*length/2);
        cap.scale.setScalar(radius);
        cap.quaternion.setFromUnitVectors(vertical,direction.clone().multiplyScalar(sign));
      }
      this.beam.visible=true;
      this.beam.position.copy(this.halo.position);
      this.beam.scale.set(1,depth,1);
      this.beam.quaternion.copy(this.halo.quaternion);
      this.beam.material.opacity=.92*form.alpha/.84;
    }
    this.aimLine.visible=f<26;
    if(this.aimLine.visible){
      const start=new THREE.Vector3(actor.x,.025,actor.z);
      const distance=Math.hypot(target.x-actor.x,target.z-actor.z);
      this.aimLine.geometry.setFromPoints([start,start.clone().addScaledVector(direction,distance)]);
      this.aimLine.computeLineDistances();
    }
  }
  paintBlinkFog(stage) {
    const fog=stage?.fog;
    for(const sprite of this.blinkClouds)sprite.visible=false;
    if(!fog?.length)return;
    this.blinkFogTexture??=makeBlinkFog();
    fog.forEach(({point,kind,opacity,size,phase},index)=>{
      if(!this.blinkClouds[index]){
        const sprite=new THREE.Sprite(new THREE.SpriteMaterial({
          map:this.blinkFogTexture,transparent:true,depthWrite:false,toneMapped:false,
        }));
        this.blinkClouds[index]=sprite;
        this.scene.add(sprite);
      }
      const sprite=this.blinkClouds[index];
      sprite.position.set(point.x,(point.y??0)+1+phase*.16,point.z);
      sprite.scale.set(size,size*(kind==='arrival'?1.20:1.05),1);
      sprite.material.opacity=opacity;
      sprite.material.rotation=(index===0?1:-1)*phase*.28;
      sprite.visible=opacity>.012;
    });
  }
  effects(state) {
    const {p,form,actor,target,attack,f}=state;
    this.beam.visible=this.halo.visible=this.aimLine.visible=false;
    for(const {cap} of this.beamCaps)cap.visible=false;
    this.drillAura.visible=false;
    if(p.move==='beam')this.beamEffects(state);
    this.orb.visible=false;this.boulder.visible=false;this.whip.visible=false;
    const enemyShot=state.blink?.projectile;
    this.orb.material.color.setHex(enemyShot?0xb56a30:0xba3151);
    if(enemyShot){
      this.orb.visible=true;
      this.orb.scale.setScalar(enemyShot.radius);
      this.orb.position.set(enemyShot.center.x,enemyShot.altitude,enemyShot.center.z);
      this.orb.material.opacity=.78;
    }
    this.drill.visible=false;this.bombSurface.visible=false;
    this.aura.visible=p.move==='liberation'&&f>=110&&f<150;
    if(this.aura.visible){
      this.aura.position.set(actor.x,1,actor.z);
      const growth=ease((f-110)/22);
      this.aura.scale.set(mix(.25,1.45,growth),mix(.8,2.1,growth),mix(.25,1.45,growth));
      this.aura.material.opacity=.30*(1-ease((f-137)/13));
    }
    const stage=blinkStaging(state);
    this.paintBlinkFog(this.hooks.fog ? this.hooks.fog(this,stage,state) : stage);
    const bomb=state.bomb;
    if(bomb){
      this.orb.visible=true;
      this.orb.scale.setScalar(bomb.radius);
      this.orb.position.set(bomb.x,bomb.y,bomb.z);
      this.orb.material.opacity=bomb.formed?.25:.16;
      this.bombSurface.visible=true;this.bombSurface.position.copy(this.orb.position);
      this.bombSurface.scale.setScalar(bomb.radius+.007);
      this.bombSurface.rotation.set(f*.038,f*.052,f*.026);
    }
    const impact=p.move==='bomb'&&form?.active&&f<form.frame+8;
    this.bombFragments.visible=Boolean(bomb||impact);
    if(this.bombFragments.visible){
      const t=impact?clamp((f-form.frame)/8):0;
      const center=bomb??form.center;
      this.bombFragments.children.forEach((part,i)=>{
        const a=i*Math.PI/6+f*.16;
        const r=bomb?bomb.radius*(1.06+Math.sin(f*.16+i)*.17):mix(1.3,3.8,t);
        const y=bomb?bomb.y+.74*r*Math.sin(a+i):.18+2.1*Math.sin(Math.PI*t+.32)*(1-i%3*.20);
        part.position.set(center.x+r*Math.cos(a),Math.max(.08,y),center.z+r*Math.sin(a));
        part.scale.setScalar(bomb?.52:1.6*(1-t)+.25);
        part.rotation.set(f*.07,a,0);
        part.material.opacity=bomb?.58:.72*(1-t);
      });
    }
    if(form?.type==='cube'&&form.active){
      this.boulder.visible=true;this.boulder.position.set(form.center.x,form.center.y,form.center.z);
      this.boulder.rotation.y=actor.yaw+form.age;this.boulder.material.opacity=(1-form.age)*.14;
    }
    if(form?.type==='drill'&&form.active){
      this.drill.visible=true;
      this.drill.position.set(form.center.x,form.center.y,form.center.z);
      const forward=new THREE.Vector3(form.axis.x,form.axis.y,form.axis.z);
      this.drill.quaternion.setFromUnitVectors(vertical,forward);
      this.drill.rotateY(f*.28);
      this.drill.material.opacity=form.alpha;
      const envelope=drillEnvelope(form);
      this.drillAura.visible=true;
      this.drillAura.position.set(envelope.center.x,envelope.center.y,envelope.center.z);
      this.drillAura.quaternion.copy(this.drill.quaternion);
      this.drillAura.scale.set(envelope.radius,envelope.depth,envelope.radius);
      this.drillAura.material.opacity=.24*form.alpha/.85;
    }
    if(form?.type==='shot'&&form.active){
      this.orb.visible=true;
      const size=form.hand?mix(.16,form.radius*.48,ease(form.age/.55)):form.radius*.68;
      this.orb.scale.setScalar(size);
      this.orb.position.set(form.center.x,form.altitude??1.34,form.center.z);
      this.orb.material.opacity=form.alpha;
    }
    const windup=state.ranged;
    const charging=windup&&f>=windup.start+7&&f<windup.attack.frame;
    if(charging||!attack&&p.move==='boulder'&&f>5){
      const wrist=this.ako.arms[windup?.hand==='left'?0:1].hand.getWorldPosition(new THREE.Vector3());
      const local=f-(windup?.start??0);
      this.orb.visible=true;
      this.orb.scale.setScalar((p.move==='shot'?.13:.33)*ease(local/20));
      this.orb.position.copy(wrist);this.orb.material.opacity=.48;
    }
    this.shock.visible=Boolean(form?.active)&&p.move!=='beam'&&!['shot','drill','target'].includes(form?.type);
    this.groundArea.visible=this.shock.visible;
    this.heightEdges.visible=this.shock.visible&&Boolean(form?.height)&&form.type==='box';
    if(!this.shock.visible)return;
    const points=ringPoints(form);
    const ground=points.map(v=>new THREE.Vector3(v.x,.035,v.z));
    updateGeometry(this.shock,{points:ground});
    this.shock.material.opacity=form.alpha;
    const faces=THREE.ShapeUtils.triangulateShape(points.map(v=>new THREE.Vector2(v.x,v.z)),[]);
    updateGeometry(this.groundArea,{points:ground,indices:faces.flat()});
    this.groundArea.material.opacity=.135*form.alpha;
    if(this.heightEdges.visible){
      const top=points.map(v=>new THREE.Vector3(v.x,form.height,v.z));
      const edges=top.flatMap((v,i)=>[ground[i],v,v,top[(i+1)%top.length]]);
      updateGeometry(this.heightEdges,{points:edges});
      this.heightEdges.material.opacity=.48*form.alpha;
    }

  }
  cutsceneCamera(f,actor={x:0,z:0}) {
    const camera=this.camera;
    camera.clearViewOffset();
    let p,look;
    if(f<40){
      p=[.05,1.81,1.10];look=[0,1.65,0];
    }else if(f<70){
      const t=ease((f-40)/16);
      p=[mix(.05,.23,t),mix(1.81,1.72,t),mix(1.10,3.1,t)];
      look=[0,mix(1.65,1.28,t),0];
    }else if(f<110){
      const t=ease((f-70)/40);
      p=[mix(1.05,3.10,t),mix(1.92,2.24,t),mix(4.75,5.20,t)];
      look=[0,.98,0];
    }else{
      const t=ease((f-133)/17);
      p=[mix(-4.55,-3.4,t),mix(2.45,2.6,t),mix(-3.75,-6.8,t)];
      look=[.08,1.05,mix(.24,1.10,t)];
    }
    camera.position.set(p[0]+actor.x,p[1],p[2]+actor.z);
    camera.lookAt(look[0]+actor.x,look[1],look[2]+actor.z);
    Object.assign(this.canvas.dataset,{cameraOwner:'cutscene',cameraShot:String(f<40?1:f<70?2:f<110?3:4)});
  }
  setBlinkFieldCamera({from,to}) {
    // Frame the start, attacker and destination together through the counter.
    const center=new THREE.Vector3((from.x+to.x)/2,1.10,(from.z+to.z)/2);
    const span=Math.hypot(to.x-from.x,to.z-from.z);
    const distance=Math.max(11,span*.66/this.camera.aspect/Math.tan(this.camera.fov*Math.PI/360));
    this.camera.clearViewOffset();
    this.camera.position.copy(center).add(new THREE.Vector3(-distance,distance*.38,0));
    this.camera.lookAt(center);
    this.camera.updateMatrixWorld();
    this.reportBlinkCamera('blink-field');
  }
  reportBlinkCamera(shot) {
    const {x,y,z}=this.camera.position;
    Object.assign(this.canvas.dataset,{cameraOwner:'ako',cameraShot:shot,
      cameraX:x.toFixed(3),cameraY:y.toFixed(3),cameraZ:z.toFixed(3)});
  }
  blendBlinkCamera(encounter,frame) {
    const target=this.camera.position.clone();
    const orientation=this.camera.quaternion.clone();
    const view=this.camera.view?.enabled?{...this.camera.view}:null;
    this.setBlinkFieldCamera(encounter);
    if(frame===0)return;
    const progress=ease(frame/16);
    this.camera.position.lerp(target,progress);
    this.camera.quaternion.slerp(orientation,progress);
    if(view)this.camera.setViewOffset(view.fullWidth,view.fullHeight,view.offsetX*progress,view.offsetY*progress,view.width,view.height);
    this.camera.updateMatrixWorld();
    this.reportBlinkCamera('blink-transition');
  }

  paint(state,frameAt,impacts=[],phase="present") {
    if(!this.lease.current())return;
    const {p,actor,f,incoming,swapped,swapAge,enemies,hits,contact}=state;
    if(this.contactBeat?.zoom>1)this.camera.updateProjectionMatrix();
    this.contactBeat=contactBeat(state,frameAt);
    const highlighted=visibleHitEnemies(state);
    const cutsceneActive=p.move==='liberation'&&!state.done;
    const ids=enemies.map(e=>e.id);
    if([...this.dummies.keys()].some(id=>!ids.includes(id)))this.resetActors();
    this.pose(state);
    const action=state.incomingAction??0;
    const stride=Math.sin(action*Math.PI);
    this.incoming.root.position.set(incoming.x,0,incoming.z+(state.cycleFrame===undefined?.70*action:0));
    this.incoming.root.rotation.y=incoming.yaw+.8*stride;
    this.incoming.root.scale.set(1-.06*stride,1-.12*stride,1+.12*stride);
    this.incoming.material.color.setHex(state.pilot==='verina'?0x718849:0x3c89b9);
    this.incoming.footprint.material.color.copy(this.incoming.material.color);
    if(state.akoHidden){this.ako.root.visible=false;this.akoRing.visible=false;}
    const entryMotion=p.page===18;
    if(entryMotion)this.akoRig?.update(state);
    const parasol=entryMotion?this.integratedEffects?.parasolPlacement(state):null;
    this.swapEntry.position.copy(this.incoming.root.position);
    this.updateSwapEntry(swapAge+18,swapped);
    if(state.entrySupport){
      this.incoming.root.visible=true;
      this.swapEntry.visible=false;
    }
    if(p.move==='outro'){
      this.incoming.root.visible=true;
      this.swapEntry.visible=false;
    }
    for(const e of enemies){
      let dummy=this.dummies.get(e.id);
      if(!dummy){
        dummy=this.makeDummy(e.r,e.h,'');
        dummy.marker=document.createElement('span');dummy.marker.textContent=e.id;
        this.enemyLabels.append(dummy.marker);
        this.dummies.set(e.id,dummy);this.scene.add(dummy.root);
      }
      dummy.root.visible=!cutsceneActive;
      dummy.root.position.set(e.x,(e.y??0)+(highlighted.has(e.id)&&state.form?.active?.035*Math.sin(f*.73):0),e.z);
      dummy.root.rotation.y=e.yaw??(state.blink?.attacker.id===e.id?state.blink.attacker.yaw:
        state.pursuit?Math.PI:Math.PI+actor.yaw);
      if(e.id==='A'){
        const stride=p.move==='beam'?Math.sin(f*Math.PI/20)*.10:0;
        dummy.limbs[0].rotation.x=stride;dummy.limbs[1].rotation.x=-stride;
      }
      const hit=highlighted.has(e.id), past=contact?.past.has(e.id);
      dummy.material.color.setHex(hit?0xb85a70:past?0x92799d:0x98a0a9);
      const cue=this.contactBeat.hits.find(h=>h.id===e.id);
      dummy.material.emissive.setHex(hit?0x38101b:0);
      if(hit&&cue){
        const peak=[.97,.76,.28,.11,.04,0][Math.floor(cue.age)];
        dummy.material.emissive.lerp(this.impactTint??=new THREE.Color(0xcc454b),peak*(.38+.6*cue.strength));
      }
      dummy.footprint.material.color.copy(dummy.material.color);
    }
    const bounds=enemies.map(e=>new THREE.Box3(
      new THREE.Vector3(e.x-e.r,e.y??0,e.z-e.r),
      new THREE.Vector3(e.x+e.r,(e.y??0)+e.h+.40,e.z+e.r),
    ));
    if(state.bomb){
      const b=state.bomb,r=b.radius;
      bounds.push(new THREE.Box3(new THREE.Vector3(b.x-r,b.y-r,b.z-r),new THREE.Vector3(b.x+r,b.y+r,b.z+r)));
    }
    if(cutsceneActive)this.cutsceneCamera(f,actor);
    else if(state.counter&&(state.target.y??0)>3){
      const target=state.target;
      const top=target.y+target.h+.40;
      const center=new THREE.Vector3((actor.x+target.x)/2,(actor.y+top)/2,(actor.z+target.z)/2);
      const distance=(top-actor.y)/(2*Math.tan(this.camera.fov*Math.PI/360))*1.25;
      this.camera.clearViewOffset();
      this.camera.position.copy(center).add(new THREE.Vector3(-distance,distance*.12,-distance*.28));
      this.camera.lookAt(center);this.camera.updateMatrixWorld();
      this.canvas.dataset.cameraOwner='ako';this.canvas.dataset.cameraShot='counter-height';
    }
    else if(p.move==='blinkWait'&&state.blink&&f>=state.blink.start&&!swapped&&!this.hooks.camera){
      this.setBlinkFieldCamera(state.blink);
    }
    else if(state.pursuit){
      const h=state.pursuit.height,d=state.pursuit.distance;
      const center=new THREE.Vector3(actor.x/2,h*.48+.52,d/2);
      const spread=Math.max(10,d*.74,h*1.65);
      this.camera.clearViewOffset();
      this.camera.position.copy(center).add(new THREE.Vector3(-spread,spread*.27,-spread*.34));
      this.camera.lookAt(center);this.camera.updateMatrixWorld();
      this.canvas.dataset.cameraOwner='ako';this.canvas.dataset.cameraShot='pursuit';
    }
    else{
      const bomb=state.bomb;
      const rise=bomb?ease(bomb.radius/1.75)*(1-bomb.flight):0;
      const portrait=p.move==='blinkWait'||p.move==='blinkExpiry';
      const counterView=state.blink?.success||p.move==='blinkSuccess';
      const profile=counterView?{side:-2.15,back:-3.35,height:2.35,yaw:actor.yaw}:state.cycleFrame!==undefined?{side:-3.85,back:-2.8,height:2.40}:p.page===18||p.guide?{side:-4.05,back:-1.65,height:2.75}:portrait?{side:-3.9,back:2.8,height:1.99}:
        p.page===19?{side:-4.55,back:-2.4,height:2.50}:
        p.page===28&&state.form?.active?{side:-4.3,back:-4.4,height:3.2}:
        [22,23,24,25,26,27,29,30,31].includes(p.page)?{side:-3.85,back:-2.65,height:2.24}:{};
      if(p.move==='boulder'&&state.mode.n>1&&f>=36&&f<74){
        const reveal=ease((f-36)/12)*(1-ease((f-62)/12));
        profile.side=mix(profile.side??-3.85,-1.95,reveal);
        profile.back=mix(profile.back??-2.65,-4.18,reveal);
      }
      const shape=state.form;
      if(shape?.active&&(p.page===28||p.page===32)){
        const r=shape.radius,{x,z}=shape.center,h=p.page===32?r:r*2;
        bounds.push(new THREE.Box3(new THREE.Vector3(x-r,0,z-r),new THREE.Vector3(x+r,h,z+r)));
      }
      const melee=[18,21,22,23,24,25,33].includes(p.page)||p.guide;
      const showsEntryLine=p.page===18||p.page===19&&state.cycleFrame!==undefined;
      let cameraBounds=showsEntryLine?bounds:state.cycleFrame!==undefined?bounds.slice(0,1):state.blink?
        bounds.filter((box,i)=>(!counterView&&i===0)||enemies[i].id===state.blink.attacker.id):portrait&&!swapped?bounds.slice(0,1):
        melee?bounds.filter((box,i)=>i===0||i===5||hits.has(enemies[i]?.id)):bounds;
      if(parasol)cameraBounds.push(parasol.bounds);
      // In the rotation only the tracked enemy survives the framing filter.
      // Keep the active props in shot without changing the player's facing.
      if((bomb||shape?.active&&[28,32].includes(p.page))&&state.cycleFrame!==undefined)cameraBounds.push(bounds.at(-1));
      if(!swapped&&!state.blink&&!state.chainEncounter&&!state.practice&&!counterView&&!portrait&&
         !this.hooks.camera&&p.page>=19&&p.page!==29){
        profile.nearScale=melee?.853:.92;
        profile.framing=.923;
        // Frame the tracked opponent and the action volume. Off-axis
        // spectators no longer control the distance of the lens.
        const close=[21,22,23,24,25].includes(p.page);
        if(close||[19,20,26,27,30,31].includes(p.page)){
          const cycling=state.cycleFrame!==undefined;
          const height=close?2.35:2.64;
          profile.side=close?-3.84:(profile.side??-4.0);
          profile.back=close?-2.81:(profile.back??-2.87);
          profile.height=height;
          // Reserve the rightmost lane for the two swap portraits.
          profile.anchorX=close?.287:p.page===19?.274:.324;
          profile.sightline=enemies;
          const highArc=p.page===22||p.page===23;
          profile.nearScale=highArc?1.44:close?1.29:p.page===31?1.42:p.page===30?1.65:[26,27].includes(p.page)?1.54:1.35;
          profile.anchorY=highArc?.59:close?.618:[26,27].includes(p.page)?.624:p.page===30?.65:.55;
          profile.framing=.935;
          // Use a stable set across pre-contact, contact and recovery.
          // Include the close cluster, without instantaneous hit-based pulls.
          cameraBounds=bounds.filter((box,i)=>!enemies[i]||i===0||(!cycling&&enemies[i].h<3&&i===1));
        }
      }
      if(state.boulder){
        const b=state.boulder;
        cameraBounds.push(new THREE.Box3().setFromCenterAndSize(
          new THREE.Vector3(b.x,b.y,b.z),new THREE.Vector3(2.22,2.22,2.22)));
      }
      let lift=rise*(swapped?.42:.97)+(p.page===28&&shape?.active?1.10:0);
      const automatic=(!swapped||[25,28,32].includes(p.page))&&!state.blink&&!state.chainEncounter&&!state.practice&&
        !counterView&&!portrait&&!this.hooks.camera;
      if(automatic&&p.page>=19&&p.page<=33&&p.page!==29){
        const body=new THREE.Vector3(actor.x,actor.y+.91,actor.z);
        profile.bodyBounds=new THREE.Box3().setFromCenterAndSize(body,new THREE.Vector3(1.08,2.06,1.08));
        if(p.page===25&&!swapped){
          // Reserve the full rise before the overhead swing, independent of hit count.
          profile.anchorY=.659;
          profile.nearScale=1.43;
          cameraBounds.push(new THREE.Box3().setFromCenterAndSize(
            new THREE.Vector3(actor.x,actor.y+2.98,actor.z+.52),new THREE.Vector3(.9,.32,.64)));
        }
        if(p.page===28||p.page===32){
          // Use the same optical axis through release, flight and recovery. The
          // silhouette of a sphere is tighter than its enclosing box.
          const bombShot=p.page===28, attack=p.attacks[0];
          const start=attack.frame, radius=attack.radius;
          const spread=bombShot?ease((f-start+23)/21)*(1-ease((f-start-14)/24)):
            ease((f-start+26)/23)*(1-ease((f-start-16)/24));
          const origin=bombShot?enemies[0]:actor;
          Object.assign(profile,{side:-4.48,back:-3.24,height:bombShot?2.49:3.30,
            anchorX:bombShot?.31:.43,anchorY:bombShot?mix(.621,.701,spread):.57,
            nearScale:bombShot?mix(1.89,2.42,spread):mix(1.4,2.62,spread),
            framing:.94,sightline:enemies});
          if(bombShot&&state.cycleFrame!==undefined){
            // The preceding advance leaves a much shorter gap on the rotation.
            // Keep both silhouettes readable from the back quarter.
            profile.side=-5.72;
            profile.back=-.31;
            profile.height=4.58;
            profile.anchorX=.292;
            profile.anchorY=mix(.60,.646,spread);
            profile.nearScale=mix(1.94,2.52,spread);
          }
          if(swapped){
            profile.anchorX=.41;
            profile.anchorY=bombShot?.693:.584;
            profile.nearScale=bombShot?mix(2.12,2.46,spread):mix(1.81,2.68,spread);
          }
          lift=swapped?0:bombShot?.85:0;
          cameraBounds=bounds.slice(0,1);
          const limitPoint=(x,y,z)=>{
            const point=new THREE.Vector3(x,y,z);
            cameraBounds.push(new THREE.Box3(point,point));
          };
          if(bombShot){
            // Reserve the overhead radius even before the orb is fully charged.
            limitPoint(actor.x,actor.y+5.27,actor.z-.4);
            limitPoint(actor.x,actor.y+4.78,actor.z+1.45);
          }
          if(spread>0){
            const rad=radius*spread,cy=bombShot?rad:0;
            for(let k=0;k<12;k++){
              const t=k*Math.PI/6,dx=rad*Math.cos(t),dy=rad*Math.sin(t);
              if(bombShot||dy>=0)limitPoint(origin.x+.72*dx,cy+dy,origin.z+.70*dx);
              limitPoint(origin.x+dx,cy,origin.z+dy);
            }
          }
        }
        if(p.page===31){
          // Include the flared rim during the wind-up as well as after launch.
          const start=p.attacks[0].frame;
          const held=ease((f-3)/14)*(1-ease((f-start-12)/14));
          profile.anchorY=mix(.59,.691,held);
          profile.nearScale=mix(1.48,1.83,held);
          if(held>0){
            const crown=new THREE.Vector3(actor.x,actor.y+1.45+3.18*held,actor.z-1.8*held);
            cameraBounds.push(new THREE.Box3().setFromCenterAndSize(crown,new THREE.Vector3(1.72*held,.26,.50)));
          }
        }
      }
      if(this.hooks.camera)this.hooks.camera(this,state);
      else this.updateCamera(swapped,cameraBounds,lift,profile);
      this.canvas.dataset.cameraShot=counterView&&!swapped?'counter-rear':'';
      if(state.chainEncounter&&!state.prelude&&f<16&&!this.hooks.camera){
        this.blendBlinkCamera(state.chainEncounter,f);
      }
    }
    impactLens(this,this.contactBeat);
    this.effects(state);
    this.attackEffects.strike(state,this,frameAt);
    this.attackEffects.paintImpacts(impacts);
    if(!entryMotion)this.akoRig?.update(state,frameAt);
    this.integratedEffects?.paint(state,impacts,frameAt,parasol);
    if(phase==="stage")return;
    this.passes.draw(state);
    if(phase==="warm")return;
    this.enemyLabels.hidden=cutsceneActive;
    const labels=[];
    this.canvas.dataset.enemyFootprints=JSON.stringify(enemies.map(e=>{
      const dummy=this.dummies.get(e.id);
      const {x,z}=dummy.root.getWorldPosition(new THREE.Vector3());
      const ring=dummy.footprint.geometry.parameters;
      const altitude=e.y??0;
      const screen=new THREE.Vector3(x,altitude+dummy.height/2,z).project(this.camera);
      const tag=new THREE.Vector3(x,altitude+dummy.height+.10,z).project(this.camera);
      const onScreen=!cutsceneActive&&Math.abs(screen.x)<1&&Math.abs(screen.y)<1&&screen.z<1;
      dummy.marker.hidden=!onScreen;
      if(!dummy.marker.hidden){
        const width=dummy.marker.offsetWidth,height=dummy.marker.offsetHeight;
        const center=clamp((.50+.50*tag.x)*this.viewportWidth,width/2+2,this.viewportWidth-width/2-3);
        const base=clamp((.50-.50*tag.y)*this.viewportHeight,height+2,this.viewportHeight-4);
        const candidates=[0,-1,1,-2,2,-3,3].map(i=>base+i*(height+2));
        const overlaps=y=>labels.some(other=>Math.abs(other.x-center)<(other.w+width)/2+2&&y>other.y-other.h-1&&y-height<other.y+1);
        const y=candidates.find(j=>j>=height+2&&j<this.viewportHeight-2&&!overlaps(j));
        if(y===undefined)dummy.marker.hidden=true;
        else{
          labels.push({x:center,y,w:width,h:height});
          dummy.marker.style.left=center+'px';
          dummy.marker.style.top=y+'px';
        }
      }
      const hit=highlighted.has(e.id),past=Boolean(contact?.past.has(e.id));
      dummy.marker.dataset.hit=String(hit);
      dummy.marker.dataset.past=String(past);
      dummy.marker.textContent=contact&&(hit||past)?e.id+(hit?' ✓':' ○'):e.id;
      return {id:e.id,x,z,r:(ring.innerRadius+ring.outerRadius)/2,hit,past,onScreen};
    }));
    this.canvas.dataset.contactNow=contact?[...contact.current].join(','):'';
    this.canvas.dataset.contactPast=contact?[...contact.past].join(','):'';
    this.canvas.dataset.boulderFormation=state.boulder?.formation??(state.boulder?1:'');
    this.canvas.dataset.hitPolygon=JSON.stringify(this.shock.visible?Array.from(this.shock.geometry.attributes.position.array):[]);
    this.canvas.dataset.beamLength=p.move==='beam'?state.form?.depth??0:'';
    this.canvas.dataset.beamVisible=String(this.beam.visible);
    this.canvas.dataset.beamRadius=p.move==='beam'&&state.form?.active?state.form.radius:'';
    this.canvas.dataset.drillAura=String(this.drillAura.visible);
    if(this.drillAura.visible){
      const {x,y,z}=this.drillAura.position;
      this.canvas.dataset.drillEnvelope=JSON.stringify({center:{x,y,z},radius:this.drillAura.scale.x,depth:this.drillAura.scale.y});
    }else this.canvas.dataset.drillEnvelope='';
    this.canvas.dataset.drillTip=this.drill.visible?
      JSON.stringify(new THREE.Vector3(0,this.drill.geometry.parameters.height/2,0).applyQuaternion(this.drill.quaternion).add(this.drill.position).toArray()):'';
    this.canvas.dataset.actorX=actor.x.toFixed(4);
    this.canvas.dataset.actorZ=actor.z.toFixed(4);
    const staging=blinkStaging(state);
    this.canvas.dataset.blinkBodyOpacity=staging?.bodyOpacity.toFixed(3)??'';
    this.canvas.dataset.blinkVisibleFog=staging?.fog.map(item=>item.kind).join(',')??'';
    this.canvas.dataset.incomingX=this.incoming.root.position.x.toFixed(4);
    this.canvas.dataset.incomingZ=this.incoming.root.position.z.toFixed(4);
    this.canvas.dataset.aimDegrees=(actor.yaw*180/Math.PI).toFixed(3);
    const launch=state.form?.hand&&state.form.active?state.form:null;
    const wrist=launch&&this.ako.arms[launch.hand==='left'?0:1].hand.getWorldPosition(new THREE.Vector3());
    Object.assign(this.canvas.dataset,{
      bombPose:state.bomb?JSON.stringify(state.bomb):'',
      outroAlpha:state.outroAlpha.toFixed(3),
      activeHand:state.ranged?.hand??'',
      launchHand:launch?.hand??'',
      launchErrorM:wrist&&f===launch.frame?wrist.distanceTo(this.orb.position).toFixed(4):'',
    });
    Object.assign(this.canvas.dataset,{frame:Math.floor(state.cycleFrame??f),localFrame:f,page:p.page,swapAge,liftM:actor.y.toFixed(2),actorVisible:String(this.ako.root.visible),hitEnemies:[...hits].join(',')});
  }
}

