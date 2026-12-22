import {rockAt} from '/docs/ako/combat/attack-volumes.331372549456ee45.js';
import {preparePrograms} from '/docs/ako/combat/programs.d37e3a1fc77ed5b4.js';
import {createCombat} from '/docs/ako/combat/index.7b828f56ac6339f2.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import {StoryboardView} from '/docs/ako/storyboard-view.e3b50c9a11278869.js';
import {characters} from '/docs/ako/runtime/character.569060035d65bc7e.js';
import {attachAkoRig} from '/docs/ako/ako-rig.900f2f30356d6c0a.js';
import {effectResources,attachIntegratedEffects} from '/docs/ako/integrated-effects.187d90e2b370959a.js';
import {catalog} from '/docs/ako/frame-source.e9a0508e4e919979.js';
import {frameState} from '/docs/ako/geometry.e1a73757a156aaaa.js';
import {prepareCombat} from '/docs/ako/combat/r3-bindings.5851cedce89a9d15.js';

function camera({camera:c},{live:{view,actor:a}}){
  const x=Math.sin(view.yaw),z=Math.cos(view.yaw);
  const height=2.86+view.pitch*1.65+Math.min(a.y,2)*.28;
  c.clearViewOffset();c.fov=36;
  c.position.set(a.x-x*5.45-z*.84,height,a.z-z*5.45+x*.84);
  c.lookAt(a.x+x*2.2-z*.84,1.03-view.pitch*.72+Math.min(a.y,2)*.28,a.z+z*2.2+x*.84);
  c.updateProjectionMatrix();c.updateMatrixWorld();
}
function marker(scene,geometry,color){
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:T.DoubleSide}));
  scene.add(mesh);mesh.visible=false;
  return mesh;
}
class Feedback {
  constructor(scene){
    this.hits=new Map();
    this.handles=Array.from({length:4},()=>({
      warning:marker(scene,new T.RingGeometry(.88,1,48),0xe94424),
      aim:marker(scene,new T.BoxGeometry(.09,.025,1),0xda342b),
      bolt:marker(scene,new T.SphereGeometry(1,12,8),0xd12131),
      burst:marker(scene,new T.RingGeometry(.88,1,28),0xfff2ca),
      projectile:marker(scene,new T.SphereGeometry(.155,12,8),0x990b34)
    }));
  }
  observe(s){
    for(const e of s.events)if(e.type==='strike')this.hits.set(e.target,s.tick);
    for(const [key,t] of this.hits)if(t+9<s.tick)this.hits.delete(key);
  }
  draw(s,c){
    this.handles.forEach(({warning,aim,bolt,burst,projectile},i)=>{
      const e=s.enemies[i],wind=s.telegraphs[i],shot=s.shots[i],p=s.combat.projectiles[i];
      warning.visible=aim.visible=!!wind?.aim;
      if(wind?.aim){
        const {x,z}=wind.aim;
        warning.position.set(e.x,.03,e.z);warning.rotation.x=-Math.PI/2;
        warning.scale.setScalar(e.r+.15+.02*(wind.release-s.combatTick));
        aim.position.set(e.x+3*x,.035,e.z+3*z);aim.scale.z=6;
        aim.rotation.y=Math.atan2(x,z);
      }
      bolt.visible=!!shot;
      if(shot){bolt.position.set(shot.x,shot.y??.92,shot.z);bolt.scale.setScalar(shot.r??.16)}
      projectile.visible=!!p?.point&&p.execution!==(s.combat.motion??s.combat.outgoing)?.execution;
      if(projectile.visible)projectile.position.set(p.point.x,p.point.y,p.point.z);
      burst.visible=!!e&&this.hits.has(e.id);
      if(burst.visible){
        const t=(s.tick-this.hits.get(e.id))/10;
        burst.position.set(e.x,e.h*.54,e.z);burst.quaternion.copy(c.quaternion);
        burst.scale.setScalar(.3+1.05*t);burst.material.opacity=1-t;
      }
    });
  }
}

// Prime the real skinned, transparent and FX shader variants on the same
// context. Only private samples are drawn. They never reach the input clock.
async function prime(view,data,instance,current,feedback){
  const state=createCombat(data,{auto:false,enemies:[{id:'A',x:0,z:2.6,h:1.9}]}).session.snapshot();
  const canvas=view.canvas,gl=view.renderer.getContext();
  const yieldFrame=()=>new Promise(r=>requestAnimationFrame(r));
  const samples=[['melee.1',20],['blink',18],['blink.success',4],['blink.success',18],
    ['skill',28],['ranged.1',22],['heavy',23],['intro',21],['liberation',75],['melee.4',24],['ranged.5',66],
    ['enhanced.1',28],['enhanced.2',32],['enhanced.3',35],['enhanced.4',42],['enhanced.5',33],['outro',46],['intro',25],['melee.1',22],['ranged.3',0],['ranged.3',39],['ranged.5',70],
    ['enhanced.1',14],['enhanced.1',22],['enhanced.2',10],['melee.1',19,'sanhua']];
  if(canvas.style)canvas.style.visibility='hidden';
  try{
    view.resize(144,72);
    function stage([id,frame,owner='ako'],phase){
      const spec=data.actions[id],clip=spec.motion.primary;
      // The live projectile supplies the boulder, not the skeleton pose.
      // Exercise its mesh and vine materials before the first lift.
      const p=spec.projectile;
      let rock;
      if(id==='enhanced.2'){
        const [x,y,z]=p.origin;
        rock=rockAt({start:{x,y,z},end:{x:p.side,y,z:2.6}},p,frame);
      }
      const s={...state,owner,tick:frame,actor:{...state.actor,yaw:0},combat:{...state.combat,
        motion:{id,clip:clip.id,clipFrame:frame+clip.offset,frame,rock,target:'A',execution:1}}};
      instance.sample(s);
      const hitting=spec.contacts.some(c=>c.at===frame);
      feedback.hits.clear();
      if(hitting)feedback.hits.set('A',frame);
      const q=sample(s,instance,data,new Set(feedback.hits.keys()));
      view.paint(q,t=>sample(s,instance,data,new Set(),t-q.f),[],phase);
      return q;
    }
    await preparePrograms(view,samples,stage,current);
    let lastYield=performance.now();
    for(const pose of samples){
      if(!current())return;
      stage(pose,'warm');
      if(performance.now()-lastYield>9){await yieldFrame();lastYield=performance.now()}
    }
    if(!current())return;
    const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    if(!fence)throw Error('GPU preparation unavailable');
    gl.flush();
    try{
      const until=performance.now()+8000;
      while(current()){
        const state=gl.clientWaitSync(fence,0,0);
        if(state===gl.WAIT_FAILED||performance.now()>until)throw Error('GPU preparation timed out');
        if(state!==gl.TIMEOUT_EXPIRED)break;
        await yieldFrame();
      }
    }finally{gl.deleteSync(fence)}
  }finally{if(canvas.style)canvas.style.visibility=''}
}


// Use the specification scene for authored timing only. Combat owns targets,
// contacts, world transforms, flying objects and the sampled skeleton clip.
function sample(s,instance,data,hits,offset=0){
  const party=instance.party,pose=s.combat.motion??s.combat.outgoing,id=pose?.id;
  const spec=data.actions[id];
  const counterPages={'counter.melee':23,'counter.ranged':27,'counter.enhanced':31};
  const {p,modes}=catalog.scene(counterPages[id]??spec?.internal??21);
  const second=/^(ranged|enhanced)\.(2|4)$/.test(id);
  const mode=(!second&&modes.find(m=>m.id==='solo'))||modes[0];
  const f=Math.max(0,Math.min(mode.end,(pose?.frame??119)+(second?p.attacks[0].cancel:0)+offset));
  const base=frameState(p,mode,f);
  const actor={yaw:0,...(party.ako??s.actor)},target=s.enemies.find(e=>e.id===pose?.target)??s.enemies[0];
  const incoming={yaw:0,...s.actor},swapped=!!party.incoming;
  const clip=instance.slots.get(pose?.clip??(s.combat.stance==='melee'?'idle-near':'idle-far-acting'));
  const duration=instance.avatar.player.clips.get(clip).duration;
  const seconds=pose?Math.max(0,Math.min(duration,(pose.clipFrame+offset)/60)):s.tick/60%duration;
  const practiceClip={clip,seconds,frame:Math.round(seconds*60),label:id??'idle'};
  const adjust=pt=>{
    if(!pt)return pt;
    const a=actor.yaw-base.actor.yaw,dx=pt.x-base.actor.x,dz=pt.z-base.actor.z;
    return {...pt,x:actor.x+dx*Math.cos(a)+dz*Math.sin(a),z:actor.z+dz*Math.cos(a)-dx*Math.sin(a),
      yaw:(pt.yaw??base.actor.yaw)+a};
  };
  const proj=s.combat.projectiles.find(q=>q.execution===pose?.execution);
  let form=base.form&&pose?{...base.form,center:adjust(base.form.center),caster:adjust(base.form.caster),launch:adjust(base.form.launch),yaw:actor.yaw}:null;
  let bomb=base.bomb&&adjust(base.bomb);
  if(form&&pose.volume){
    const vol=pose.volume;
    if(vol.type==='capsule')Object.assign(form,{center:actor,depth:vol.depth,radius:vol.radius,altitude:vol.center.y});
    else if(vol.center){form.center=vol.center;form.axis=vol.axis}
  }
  if(form?.type==='shot'&&proj?.point){
    form.center=proj.point;form.altitude=proj.point.y;form.launch=proj.origin;
    form.yaw=Math.atan2(proj.destination.x-proj.origin.x,proj.destination.z-proj.origin.z);
  }
  const rock=pose?.rock??(id==='enhanced.2'?proj?.point:null);
  const boulder=rock?{...base.boulder,...rock,lift:Math.max(0,rock.y-spec.projectile.origin[1]),yaw:actor.yaw}:null;
  if(form&&id==='enhanced.2'&&proj)form.center=proj.destination;
  const counter=base.counter?{...base.counter,focus:{...target,y:target.y+Math.min(1.72,target.h*.9)}}:null;
  if(counter&&form)form.center=target;

  if(bomb){
    const center=proj?.point??(bomb.flight>=1?target:null);
    if(center)Object.assign(bomb,{x:center.x,z:center.z,y:proj?.point?.y??bomb.y});
    if(form)form.center={...target};
  }
  return {...base,actor,target,practiceClip,practice:{},enemies:s.enemies,incoming,pilot:s.owner,swapped,
    swapAge:swapped?party.entry?.age??80:-1,live:s,akoHidden:!party.ako,outroAlpha:party.akoAlpha,
    attack:pose?base.attack:null,form,bomb,boulder,counter,hits,contact:{current:hits,past:new Set(),first:new Map()},
    blink:null,pursuit:null,poseFrom:null};
}

export async function loadArena(canvas,data,current,progress=()=>{},beforeScene){
  const plan=await prepareCombat(data,{characters,effectResources});
  if(!current())return;
  if(beforeScene)await beforeScene();
  if(!current())return;
  const instance=plan.create();
  let view,last,feedback;
  function dispose(){try{view?.dispose()}finally{instance.dispose()}}
  try{
    progress("scene");
    view=new StoryboardView(canvas,{camera,beforeRender(v,scene,c,s){
      const party=instance.party;
      v.incoming.root.visible=!!party.incoming;
      if(party.incoming)v.incoming.root.position.set(party.incoming.x,party.incoming.y,party.incoming.z);
      if(!party.ako){v.akoRig.root.visible=false;v.ako.root.visible=false;v.akoRing.visible=false}
      feedback.draw(s.live,c);
      if(s.p.page===29)for(const obj of Object.values(feedback.handles).flatMap(Object.values))obj.visible=false;
    }});
    feedback=new Feedback(view.scene);
    if(!await attachAkoRig(view,current,instance.scope,{prepare:async()=>({create:()=>({...instance.avatar,dispose(){}})})})){
      dispose();return;
    }
    await attachIntegratedEffects(view,instance.scope,current);
    if(!current()){dispose();return}
    view.renderer.setPixelRatio(1);
    progress("programs");
    await prime(view,data,instance,current,feedback);
    feedback.hits.clear();
    if(!current()){dispose();return}
    const history=new Map();
    let run;
    function paint(s){
      const pose=s.combat.motion??s.combat.outgoing;
      if(run!==pose?.execution){history.clear();run=pose?.execution}
      const frame=sample(s,instance,data,new Set(feedback.hits.keys()));
      const get=f=>{
        if(!history.has(f))history.set(f,sample(s,instance,data,new Set(),f-frame.f));
        return history.get(f);
      };
      history.set(frame.f,frame);
      view.paint(frame,get);
      if(view.enemyLabels)view.enemyLabels.style.transform='scale('+canvas.clientWidth/view.viewportWidth+')';
      last=s;
    }
    function resize(){
      if(canvas.dimensions){view.resize(...canvas.dimensions);if(last)paint(last);return}
      const scale=Math.min(devicePixelRatio,1280/canvas.clientWidth,780/canvas.clientHeight);
      view.resize(Math.max(1,Math.round(canvas.clientWidth*scale)),Math.max(1,Math.round(canvas.clientHeight*scale)));
      if(last)paint(last);
    }
    resize();
    return {dispose,resize,receipt(){return {labels:last?view.labelFrame:null,props:canvas.dataset}},lease:{sample:s=>instance.sample(s),get party(){return instance.party},dispose(){}},
      observe:s=>feedback.observe(s),render:paint,clear(){history.clear();feedback.hits.clear();last=null}};
  }catch(error){dispose();throw error}
}
