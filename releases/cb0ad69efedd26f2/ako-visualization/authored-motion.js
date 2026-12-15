import {legacyFormation} from './runtime/formation-options.js';
import {bladeSize as swordSize} from './blood-action-catalog.js';
import * as THREE from './assets/vendor/three.module.min.js';
import { applyInk } from './ink.js';
import { bodyFrameFor } from './body-motion-map.js';
import { clamp, ease } from './geometry.js?v=01a2253f';

function patchExtraWeights(material, sets) {
  const supported = ['x', 'y', 'z', 'w'];
  const declarations = [];
  const position = [];
  const normal = [];
  for (const index of sets) {
    declarations.push('attribute vec4 joints_' + index + ';', 'attribute vec4 weights_' + index + ';');
    for (const xyzw of supported) {
      const bone = 'getBoneMatrix(joints_' + index + '.' + xyzw + ')';
      const weight = 'weights_' + index + '.' + xyzw;
      position.push('skinned += ' + bone + ' * skinVertex * ' + weight + ';');
      normal.push('skinMatrix += ' + weight + ' * ' + bone + ';');
    }
  }
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <skinning_pars_vertex>', '#include <skinning_pars_vertex>\n' + declarations.join('\n'))
      .replace('#include <skinning_vertex>', THREE.ShaderChunk.skinning_vertex.replace(
        'transformed =', position.join('\n') + '\ntransformed ='))
      .replace('#include <skinnormal_vertex>', THREE.ShaderChunk.skinnormal_vertex.replace(
        'skinMatrix = bindMatrixInverse', normal.join('\n') + '\nskinMatrix = bindMatrixInverse'));
  };
  material.customProgramCacheKey = () => 'authored-ako-weights:' + sets.join(',');
}

const adjustedGeometries = new WeakSet();
export function installSourceSkin(model) {
  const seen = new Set();
  const depth = new Set();
  model.traverse(mesh => {
    if (!mesh.isSkinnedMesh) return;
    const {geometry} = mesh;
    const sets = Object.keys(geometry.attributes).filter(name => /^weights_[1-9]\d*$/.test(name))
      .map(name => Number(name.split('_')[1])).filter(i => geometry.hasAttribute('joints_' + i));
    if (!sets.length) return;
    if (!adjustedGeometries.has(geometry)) {
      const first = geometry.getAttribute('skinWeight');
      const extra = sets.map(i => geometry.getAttribute('weights_' + i));
      for (let index = 0; index < first.count; index++) {
        let share = 1;
        for (const weights of extra) share -= weights.getX(index) + weights.getY(index) + weights.getZ(index) + weights.getW(index);
        share = Math.max(share, 0);
        first.setXYZW(index, first.getX(index)*share, first.getY(index)*share, first.getZ(index)*share, first.getW(index)*share);
      }
      first.needsUpdate = true;
      adjustedGeometries.add(geometry);
    }
    for (const material of [].concat(mesh.material)) {
      if (!seen.has(material)) patchExtraWeights(material, sets);
      seen.add(material);
    }
    const material = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking});
    patchExtraWeights(material, sets);
    mesh.customDepthMaterial = material;
    depth.add(material);
  });
  const removeInk=applyInk(model);
  return () => { removeInk(); for (const material of depth) material.dispose(); };
}

const vec = () => new THREE.Vector3();
const up = new THREE.Vector3(0,1,0);
// The asset lies in the local XY plane. Its +Y marker is the tip and its
// cutting edges face along +/-X. Rotate about the measured shaft, through
// the primary grip and tip, when bringing an edge into the cutting plane.
const swordTip = new THREE.Vector3(.00861244,1.23191488,0);
const lowerGrip = new THREE.Vector3(-.02009569,-.14574468,0);

export function makeAuthoredPlayback(model, alignment, sceneRoot, bones, player, scale, ground, soles) {
  const hands = ['Left','Right'].map(side => ({
    wrist: bones.get('mixamorig' + side.toLowerCase() + 'hand'),
    middle: bones.get('mixamorig' + side.toLowerCase() + 'handmiddle1'),
    index: bones.get('mixamorig' + side.toLowerCase() + 'handindex1'),
    pinky: bones.get('mixamorig' + side.toLowerCase() + 'handpinky1'),
  }));
  // Exported with the source take. Sampling this node also drives the continuous mesh trail.
  const prop21=model.getObjectByName('P21_BloodControl');
  if(!prop21) throw new Error('Outdated 1st motion GLB');
  const controller=model.getObjectByName('AKO_BloodControl');
  if(!controller)throw new Error('Integrated control keys missing');
  const hip = bones.get('mixamorighips');
  const sourceBones = [...bones.values()];
  let current, entryFootAtHit, outgoingSword, planted;
  function sample(state) {
    const key = bodyFrameFor(state);
    if (!key) return null;
    player.sample(key.clip,key.seconds);
    return key;
  }
  function place(state) {
    const {actor,p}=state;
    // The authored clips carry their own turns, so the parent supplies only gameplay heading.
    const lift = state.practice || p.move === 'beam' || p.page === 15 || state.motionFrom?.p.move === 'beam' ? actor.y : 0;
    sceneRoot.position.set(actor.x,lift,actor.z);
    sceneRoot.quaternion.setFromAxisAngle(up,actor.yaw);
    alignment.position.set(0,ground,0);
    sceneRoot.updateMatrixWorld(true);
    const center=sceneRoot.worldToLocal(hip.getWorldPosition(vec()));
    alignment.position.x=-center.x;
    alignment.position.z=-center.z;
    sceneRoot.updateMatrixWorld(true);
  }
  function heelClearance() {
    const heights=soles.map(({toe,point})=>toe.localToWorld(point.clone()).y);
    return Math.min(...heights);
  }
  function rightSole() {
    const {toe,point}=soles[1];
    return toe.localToWorld(point.clone());
  }
  function placeIntro(state) {
    const {p,f,actor,target}=state;
    const strike=p.attacks[0].frame;
    const landing=p.cuts[4];
    const headHeight=(target.y??0)+target.h;
    if(f<=strike){
      const foot=rightSole();
      const close=ease(f/strike);
      sceneRoot.position.add(vec().set((actor.x-foot.x)*close,
        (target.y??0)+actor.y-foot.y,(actor.z-foot.z)*close));
    }else if(f<landing){
      // The body clip already contains the backwards rotation. Use only the
      // target's height to attach the authored takeoff to this encounter.
      const cycle=state.motionCycle;
      if(!entryFootAtHit || entryFootAtHit.cycle!==cycle){
        const impact={...state,f:strike,cycleFrame:cycle?strike:undefined};
        sample(impact);
        place(impact);
        entryFootAtHit={cycle,height:rightSole().y};
        sample(state);
        place(state);
      }
      const release=ease((f-strike)/(landing-strike));
      sceneRoot.position.y+=(headHeight-entryFootAtHit.height)*(1-release);
    }
    if(f>=landing-4)sceneRoot.position.y-=heelClearance()*ease((f-landing+4)/4);
    sceneRoot.updateMatrixWorld(true);
  }
  return {
    prepareContact(state,frameAt) {
      planted=null;
      if(state.p.page!==25||state.cycleFrame==null||state.f<=51||!frameAt)return;
      // Resolve the plant from the attack frame, even on a backward seek.
      // This actor can still yaw while the planted tip stays on the floor.
      const strike=frameAt(state.cycleFrame-state.f+51);
      if(strike?.p?.page!==25||strike.f!==51||!this.update(strike))return;
      const start=this.sword(strike);
      if(start?.visible)planted=swordTip.clone().multiplyScalar(start.scale)
        .applyQuaternion(start.quaternion).add(start.position);
    },
    update(state) {
      current = null;
      outgoingSword = null;
      if (!bodyFrameFor(state)) {
        player.stop();
        return null;
      }
      // The dossier clock controls the transitions and hit frames. Blend poses only
      // over the existing transition window, using the preceding authored clip.
      let outgoing;
      let previous = state.motionCycle ? null : state.motionFrom;
      let blendWeight = state.poseBlend;
      const branches = state.counter?.part;
      if (state.p.page === 15 && (branches === 'melee' || branches === 'ranged')) {
        const cancel = state.p.attacks[0].cancel;
        if (state.f < cancel + 6) {
          previous = {...state, f: cancel, counter: null};
          blendWeight = ease((state.f - cancel) / 6);
        }
      }
      if (previous && blendWeight < 1) {
        current=sample(previous);
        if (current) {
          outgoing = sourceBones.map(bone => [bone.position.clone(), bone.quaternion.clone()]);
          if (previous.p.page===22 && state.p.page===23) {
            place(previous);
            outgoingSword=this.sword(previous);
          }
        }
      }
      // Hand off only the outgoing first take over the existing six-frame blend.
      // Re-sample from the boundary so scrolling or seeking doesn't retain a previous world pose.
      const firstExit=state.p.page===22 && state.motionFrom?.p.page===21 && blendWeight<1;
      if (firstExit) {
        const exit={...state.motionFrom,motionCycle:state.motionCycle};
        current=sample(exit);
        place(exit);
        outgoingSword=this.sword(exit);
        if (state.motionCycle) outgoing=sourceBones.map(bone=>[bone.position.clone(),bone.quaternion.clone()]);
      }
      // Full rotation already contains the blended body. Sample the outgoing
      // blade alone, on the same cycle clock, during the existing 6f handoff.
      // This also works when seeking directly to a frame within the handoff.
      if (state.motionCycle && state.p.page===23 && state.motionFrom?.p.page===22 && blendWeight<1) {
        const previousSword={...state.motionFrom,motionCycle:state.motionCycle};
        current=sample(previousSword);
        place(previousSword);
        outgoingSword=this.sword(previousSword);
      }
      current = sample(state);
      if (outgoing) sourceBones.forEach((bone,index) => {
        if(firstExit && state.motionCycle && !/RightArm|RightForeArm/.test(bone.name))return;
        bone.position.lerp(outgoing[index][0],1-blendWeight);
        bone.quaternion.slerp(outgoing[index][1],1-blendWeight);
      });
      place(state);
      if(state.p.move==='stomp')placeIntro(state);
      else if(!state.motionCycle&&state.motionFrom?.p.move==='stomp'){
        sceneRoot.position.y-=heelClearance()*(1-state.poseBlend);
        sceneRoot.updateMatrixWorld(true);
      }
      return current;
    },
    hand(index, grip = false, palmOffset = .011) {
      const hand = hands[index];
      const wrist = hand.wrist.getWorldPosition(vec());
      if (!grip) return wrist;
      const heading = hand.middle.getWorldPosition(vec()).sub(wrist);
      const normal = hand.pinky.getWorldPosition(vec()).sub(hand.index.getWorldPosition(vec()))
        .cross(heading).normalize().multiplyScalar(index ? -1 : 1);
      return wrist.addScaledVector(heading,.68).addScaledVector(normal,palmOffset);
    },
    sword(state) {
      if (state.p.page===21) {
        const key=bodyFrameFor(state);
        const f=key.clip===27?key.frame-149:key.frame;
        if(f<9-1e-5||f>76+1e-5)return {visible:false};
        prop21.updateWorldMatrix(true,false);
        // Sparse authored samples are linear while the hand hierarchy interpolates rotations.
        // Remove subframe translation error without overwriting authored orientation.
        const position=Math.abs(f-Math.round(f))>1e-5?this.hand(1,true):prop21.getWorldPosition(vec());
        // Source clip 9/10/27 also animates visibility in the scale channel.
        // Divide out that channel only; preserve rig and parent dimensions.
        const worldScale=prop21.getWorldScale(vec()).x;
        const scale=legacyFormation || Math.abs(prop21.scale.x-swordSize)<1e-6 ?
          worldScale : worldScale*swordSize/Math.max(.00001,prop21.scale.x);
        const quaternion=prop21.getWorldQuaternion(new THREE.Quaternion());
        return {visible:true,scale,position,quaternion,bodyClock:f,pinned:f>=20&&f<=49?1:0};
      }
      const page=state.p.page;
      const lift=page===23||page===15&&state.counter?.part==='melee';
      if(lift||page===16||page===20||page===22||page===24||page===25) {
        const f=state.f-(page===15?state.p.attacks[0].cancel:0);
        if(f<0||f>=({15:42,16:90,20:49,22:37,23:42,24:10,25:60})[page])return {visible:false};
        const support=lift?ease((f-4)/8)*(1-ease((f-28)/7)):0;
        const size=swordSize*scale;
        const right=this.hand(1,true);
        const quaternion=controller.getWorldQuaternion(new THREE.Quaternion());
        if(outgoingSword?.visible&&state.poseBlend<1&&(page===22||page===23)){
          quaternion.slerp(outgoingSword.quaternion,1-state.poseBlend);
        }
        // Translation in the take follows the authored hand. On fractional
        // times and blends transfer its residual to the current finger socket.
        const offset=lowerGrip.clone().multiplyScalar(size*support);
        const shaft=swordTip.clone().multiplyScalar(size).sub(offset);
        const dir=shaft.clone().normalize().applyQuaternion(quaternion);
        const low=clamp((.024-right.y)/shaft.length(),-1,1);
        if(dir.y<low){
          const corrected=dir.clone().setY(0).normalize().multiplyScalar(Math.sqrt(1-low*low)).setY(low);
          quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(dir,corrected));
        }
        if(page===25&&f>51&&f<60&&planted&&state.cycleFrame!=null){
          const aim=planted.clone().sub(right).normalize();
          if(aim.y<low)aim.setY(0).normalize().multiplyScalar(Math.sqrt(1-low*low)).setY(low);
          const correction=new THREE.Quaternion().setFromUnitVectors(shaft.normalize().applyQuaternion(quaternion),aim);
          quaternion.premultiply(new THREE.Quaternion().slerp(correction,1-ease((f-56)/4)));
        }
        const position=controller.getWorldPosition(vec());
        const exact=right.sub(offset.applyQuaternion(quaternion));
        if(position.distanceToSquared(exact)>1e-10)position.copy(exact);
        const lost=lift?ease((f-36)/6):0;
        if(lost>0){
          const side=vec().set(Math.cos(state.actor.yaw),0,-Math.sin(state.actor.yaw));
          position.addScaledVector(side,.18*lost);
          position.y-=.26*lost*lost;
        }
        return {visible:true,position,quaternion,scale:size,support,space:lost?'free':support===1?'grip.LR':'grip.R'};
      }
      return null;
    },
  };
}

