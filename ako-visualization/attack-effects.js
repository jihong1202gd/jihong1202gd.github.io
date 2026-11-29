import * as THREE from './assets/vendor/three.module.min.js';
import { clamp, ease, mix, ringPoints, drillSpiral, rangedWrist, blinkShotFrame } from './geometry.js?v=01a2253f';

const ink=0x9c2f50;
const tint=0xd85677;
const up=new THREE.Vector3(0,1,0);
export const slamContact={side:.20,forward:.55};
export function whipPhase(frame,[first,second]){
  const reverse=frame>=second-3;
  return {reverse,progress:ease(reverse?(frame-second+3)/3:(frame-first+7)/7)};
}

function mesh(scene,geometry,color,opacity){
  const mat=new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide});
  const node=new THREE.Mesh(geometry,mat);
  node.visible=false;
  scene.add(node);
  return node;
}
function at(actor, side, height, forward){
  return new THREE.Vector3(actor.x+Math.cos(actor.yaw)*side+Math.sin(actor.yaw)*forward,
    actor.y+height,actor.z-Math.sin(actor.yaw)*side+Math.cos(actor.yaw)*forward);
}
export const impactStyle={
  splash:{duration:8,color:'#b92e5c',rays:9},
  shards:{duration:9,color:'#9b2857',rays:10},
  thorns:{duration:6,color:'#925137',rays:7},
  geyser:{duration:10,color:'#b12f59',rays:13},
  launch:{duration:4,color:'#c12c59',rays:5},
  rings:{duration:8,color:'#ad3264',rays:3},
  pressure:{duration:8,color:'#b34065',rays:10},
  stone:{duration:8,color:'#865167',rays:9},
  petals:{duration:10,color:'#b12550',rays:12},
  pool:{color:'#843248',rays:0},
  mist:{color:'#a25779',rays:0},
};
const point=(x,y,z)=>new THREE.Vector3(x,y,z);
const position=(center,y)=>point(center.x,y,center.z);
const direction=(from,to)=>Math.atan2(to.x-from.x,to.z-from.z);

export function impactEvents({p,f,actor,target,form,attack,counter}){
  const events=[];
  const emit=(kind,center,size,yaw=actor.yaw)=>events.push({kind,center,size,yaw});
  const cut=p.cuts;
  if(p.move==='stomp'&&f===cut[2]){
    emit('splash',position(target,(target.y??0)+target.h),1.62);
  }
  if(p.page===21&&f===cut[2]){
    emit('shards',at(form?.caster??actor,slamContact.side,.045,slamContact.forward),1.65);
  }
  if(p.page===23&&f===cut[2]){
    emit('shards',at(actor,-.40,.13,1.45),1.25);
  }
  if(p.page===24&&f===cut[1]){
    const {progress}=whipPhase(f,attack.ticks);
    const sweep=mix(1.08,-1.08,progress);
    const tip=at(actor,Math.sin(sweep)*4,(target.y??0)+target.h*.73,Math.cos(sweep)*4);
    emit('thorns',tip,1.16,actor.yaw+sweep);
  }
  if(p.page===25&&attack?.ticks?.includes(f)){
    const finishing=f===cut[2];
    const center=at(actor,finishing?.03:-.21,.08,finishing?1.24:.78);
    emit(finishing?'geyser':'splash',center,finishing?2.4:.74);
  }
  if(p.move==='beam'&&f===cut[2]){
    emit('launch',at(actor,0,1.42,.62),.70);
  }
  if(form?.launch&&f===attack.frame){
    const launch=position(form.launch,form.altitude);
    const thrown=p.move==='pitch';
    emit(thrown?'rings':'launch',launch,thrown?1.44:.71,direction(launch,target));
  }
  if(p.move==='bomb'&&f===cut[2]&&form){
    emit('geyser',position(form.center,.10),form.radius*.86);
  }
  if(p.page===30&&f===cut[1]){
    emit('splash',at(actor,0,.08,1.1),1.78);
  }
  if(p.page===30&&f===cut[3]&&form){
    const center=position(form.center,Math.max(.20,form.center.y??0));
    emit('stone',center,1.48,direction(actor,center));
  }
  if(p.page===31&&f===cut[1]&&form?.type==='drill'){
    const {center,axis,depth}=form;
    const tail=position(center,center.y).addScaledVector(point(axis.x,axis.y,axis.z),-depth*.42);
    emit('rings',tail,1.72,direction(actor,center));
  }
  if(p.page===32&&f===cut[1]){
    emit('petals',at(actor,0,.40,0),3.55);
  }
  if(p.move==='outro'&&f===cut[3]){
    emit('petals',at(actor,0,.60,.32),1.90);
  }
  if(p.move==='blinkSuccess'&&f===p.attacks[0].frame){
    emit('pressure',position(counter.focus,counter.focus.y),1.7);
  }
  if(counter?.projectile&&f===blinkShotFrame){
    const {launch}=counter.projectile;
    emit('rings',position(launch,launch.y),1.38,direction(launch,target));
  }
  return events;
}

export function heldImpacts({p,f,actor,mode}){
  const {cuts}=p;
  const event=(kind,center,size,age)=>({kind,center,size,age,yaw:actor.yaw});
  if(p.page===30&&f<cuts[2]){
    return [event('mist',at(actor,0,.10,.04),2.04,ease(f/12)*.37+.09)];
  }
  if(p.page===31&&mode.n===2&&f>=cuts[2]&&f<94){
    return [event('pool',at(actor,0,.065,0),mix(.7,4.55,ease((f-cuts[2])/24)),.12+.60*ease((f-83)/11))];
  }
  if(p.move==='outro'&&f>=cuts[3]&&f<100){
    return [event('pool',at(actor,0,.065,.36),1.52,.36+.63*ease((f-75)/25))];
  }
  return [];
}

export function impactMarks(event){
  const {center,kind,size,yaw,age}=event;
  const {rays:count}=impactStyle[kind];
  const radius=size*mix(.48,1.03,ease(age));
  const local=(side,height,forward)=>at({...center,yaw},side,height,forward);
  const strength=(1-age)*(1-.36*age);
  const loop=fn=>Array.from({length:35},(_,i)=>fn(i*Math.PI/17));
  if(kind==='rings'){
    const rays=Array.from({length:count},(_,i)=>{
      const progress=age*.86+i*.24;
      const r=size*mix(.25,.78,ease(progress));
      return loop(a=>local(Math.cos(a)*r,Math.sin(a)*r,progress*size));
    });
    return {center,kind,radius,strength,ring:[],rays};
  }
  if(kind==='pool'){
    const ring=loop(a=>{
      const ripple=1+Math.sin(a*5+.3)*.13+Math.cos(a*8)*.06;
      return local(Math.cos(a)*ripple*(.34+size*.10),0,(1+Math.sin(a))*ripple*size*.5);
    });
    return {center,kind,radius,strength:strength*.72,ring,rays:[]};
  }
  if(kind==='mist'){
    const outline=[[-1.30,1.73],[-1.15,2.33],[-.77,2.77],[-.64,2.45],[0,2.34],[.64,2.45],[.77,2.77],[1.15,2.33],[1.30,1.73]];
    const rays=[outline.map(([side,y])=>local(side,y,.25)),
      ...[-1,1].map(sign=>loop(a=>local(sign*(1.04+Math.cos(a)*.55),.48+.34*Math.sin(a),.18+Math.sin(a)*.50)))];
    return {center,kind,radius,strength:strength*.48,ring:[],rays};
  }
  const ring=kind==='launch'?[]:loop(a=>local(Math.cos(a)*radius,0,Math.sin(a)*radius));
  const rays=Array.from({length:count},(_,i)=>{
    const a=i*2*Math.PI/count+.17;
    const reach=radius*(.75+(i%3)*.24);
    const side=Math.cos(a)*reach, forward=Math.sin(a)*reach;
    const height=reach*(kind==='geyser'?1.25+(i%4)*.29:.22+(i%3)*.17);
    const tip=local(side,height,forward+(kind==='launch'?radius*.57:0));
    const base=local(side*(kind==='geyser'?.66:.50),height*.24,forward*.48);
    if(kind==='shards'||kind==='petals'||kind==='thorns'){
      const width=radius*(kind==='petals'?.11:.061)*(1-age*.48);
      const mid=base.clone().lerp(tip,.58);
      const dx=Math.cos(a+yaw+Math.PI/2)*width, dz=Math.sin(a-yaw+Math.PI/2)*width;
      return [base,mid.clone().add(point(dx,width*.42,dz)),tip,mid.clone().sub(point(dx,width*.42,dz)),base];
    }
    return [base,tip];
  });
  return {center,kind,radius,strength,ring,rays};
}

export class AttackEffects{
  constructor(scene){
    this.sphere=mesh(scene,new THREE.SphereGeometry(1,27,16),tint,.15);
    this.dome=mesh(scene,new THREE.SphereGeometry(1,27,12,-Math.PI/2,Math.PI,0,Math.PI/2),tint,.16);
    this.fullDome=mesh(scene,new THREE.SphereGeometry(1,27,13,0,2*Math.PI,0,Math.PI/2),tint,.16);
    this.cylinder=mesh(scene,new THREE.CylinderGeometry(1,1,1,30,2,true),tint,.16);
    this.stone=mesh(scene,new THREE.DodecahedronGeometry(1,1),0x743a44,.74);
    this.flash=mesh(scene,new THREE.SphereGeometry(1,20,14),0xf84572,.7);
    this.glimmer=mesh(scene,new THREE.SphereGeometry(1,16,12),0xfbe3e8,.96);
    this.drillRibbon=mesh(scene,new THREE.BufferGeometry(),0xde416f,.7);
    for(const [obj,half,hemisphere] of [
      [this.sphere,false,false],[this.dome,true,true],[this.fullDome,false,true],[this.cylinder,false,false],
    ]){
      const color=new THREE.LineBasicMaterial({color:ink,transparent:true,opacity:.34,depthWrite:false});
      const arc=(points)=>obj.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),color));
      if(obj===this.cylinder){
        for(const y of [-.5,.5])arc(Array.from({length:45},(_,i)=>new THREE.Vector3(Math.cos(i*Math.PI/22),y,Math.sin(i*Math.PI/22))));
        for(let i=0;i<6;i++){
          const a=i*Math.PI/3;arc([new THREE.Vector3(Math.cos(a),-.5,Math.sin(a)),new THREE.Vector3(Math.cos(a),.5,Math.sin(a))]);
        }
        continue;
      }
      const base=half?-Math.PI/2:0, span=half?Math.PI:2*Math.PI;
      const make=(phi,theta)=>new THREE.Vector3(-Math.cos(phi)*Math.sin(theta),Math.cos(theta),Math.sin(phi)*Math.sin(theta));
      for(const theta of hemisphere?[Math.PI/2,Math.PI/4]:[Math.PI/2,Math.PI/4,Math.PI*3/4])
        arc(Array.from({length:49},(_,i)=>make(base+span*i/48,theta)));
      for(let i=0;i<=6;i++)arc(Array.from({length:25},(_,j)=>make(base+span*i/6,(hemisphere?Math.PI/2:Math.PI)*j/24)));
    }
    this.paths=Array.from({length:9},()=> {
      const line=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:ink,transparent:true,depthWrite:false}));
      line.visible=false;scene.add(line);return line;
    });
    this.nodes=[this.sphere,this.dome,this.fullDome,this.cylinder,this.stone,this.flash,this.glimmer,this.drillRibbon,...this.paths];
    this.impactNodes=Object.fromEntries(Object.entries(impactStyle).map(([kind,{color}])=>{
      const strokes=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({
        color:0xffffff,vertexColors:true,transparent:true,opacity:.97,depthWrite:false,
      }));
      scene.add(strokes);
      const ribbons=mesh(scene,new THREE.BufferGeometry(),0xffffff,.56);
      ribbons.material.vertexColors=true;
      return [kind,{strokes,ribbons,color:new THREE.Color(color),flares:[]}];
    }));
    this.scene=scene;
  }
  paintImpacts(events){
    const byKind=Object.groupBy(events,event=>event.kind);
    for(const [kind,{strokes,ribbons,color,flares}] of Object.entries(this.impactNodes)){
      const list=byKind[kind]??[];
      strokes.visible=list.length>0;
      for(const flare of flares)flare.visible=false;
      ribbons.visible=false;
      if(!strokes.visible)continue;
      const geometry=[],colors=[],sheets=[],sheetColors=[];
      const push=(points,light)=>{
        for(let i=1;i<points.length;i++){
          geometry.push(points[i-1],points[i]);
          colors.push(light.r,light.g,light.b,light.r,light.g,light.b);
        }
      };
      list.forEach((event,i)=>{
        const {center,radius,strength,ring,rays}=impactMarks(event);
        if(!flares[i]){
          flares[i]=mesh(this.scene,new THREE.SphereGeometry(1,10,8),color,.5);
        }
        const scale=radius*.32;
        this.show(flares[i],center,[scale,kind==='pool'?scale*.12:scale,scale],strength*.54);
        const light=new THREE.Color(0xffebf0).lerp(color,strength);
        push(ring,light);
        rays.forEach((ray,j)=>{
          const edge=j%3===0?light.clone().lerp(new THREE.Color(0xfcd0df),.38):light;
          push(ray,edge);
          if(['shards','petals','thorns'].includes(kind)){
            sheets.push(ray[0],ray[1],ray[2],ray[2],ray[3],ray[0]);
          }else if(['splash','geyser','stone'].includes(kind)){
            const [root,tip]=ray;
            const width=point(tip.z-root.z,0,root.x-tip.x).normalize().multiplyScalar(radius*.08);
            sheets.push(root.clone().add(width),root.clone().sub(width),tip);
          }else return;
          const added=['shards','petals','thorns'].includes(kind)?6:3;
          for(let k=0;k<added;k++)sheetColors.push(edge.r,edge.g,edge.b);
        });
      });
      strokes.geometry.dispose();
      strokes.geometry=new THREE.BufferGeometry().setFromPoints(geometry);
      strokes.geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      if(sheets.length){
        ribbons.visible=true;
        ribbons.geometry.dispose();
        ribbons.geometry=new THREE.BufferGeometry().setFromPoints(sheets);
        ribbons.geometry.setAttribute('color',new THREE.Float32BufferAttribute(sheetColors,3));
      }
    }
  }
  path(i,points,opacity=.82,color=ink,diagramPoints=null){
    const line=this.paths[i];
    line.geometry.dispose();
    line.geometry=new THREE.BufferGeometry().setFromPoints(points);
    line.material.color.setHex(color);line.material.opacity=opacity;line.visible=true;
    line.userData.diagramPoints=diagramPoints;
  }
  show(node,point,scale,opacity){
    node.position.copy(point);node.scale.set(...scale);node.material.opacity=opacity;node.visible=opacity>0;
  }
  swordTrails(state,rig,frameAt){
    const {p,f,mode}=state;
    const hit=p.attacks[0]?.frame;
    if(p.page===22&&f<p.cuts[2])return;
    const windows=p.page===22?[[hit-5,hit+15,4]]:
      p.page===23?[[hit-8,hit,7]]:
      p.page===25?p.attacks[0].ticks.map((tick,i)=>[tick-(i===2?8:3),tick,i===2?9:4]):
      p.move==='blinkSuccess'&&mode.follow==='melee'?[[44,51,7]]:[];
    for(const [i,[start,end,fade]] of windows.entries()){
      if(f<=start||f>=end+fade)continue;
      if((p.page===23||p.page===25)&&f<end)continue;
      const samples=rig.motionTrace(state,frameAt,start,Math.min(end,mode.end),'sword')
        .filter(sample=>sample.frame<=f);
      if(samples.length<2)continue;
      const strength=(i===2?.94:.81)*(1-ease((f-end)/fade));
      this.path(i,samples.map(v=>v.point),strength,ink,samples.map(v=>v.diagram));
    }
  }
  strike(state,rig,frameAt){
    const {p,f,actor,target,form,mode,attack}=state;
    this.nodes.forEach(node=>node.visible=false);
    const vec=(point,y)=>new THREE.Vector3(point.x,y,point.z);
    let kind='';
    if(form?.active&&form.type!=='target'){
      const r=form.radius;
      const strength=.035+.080*form.alpha;
      if(p.page===22||p.page===32){
        const node=p.page===22?this.dome:this.fullDome;
        this.show(node,vec(form.center,0),[r,r,r],strength);
        node.rotation.y=form.yaw+Math.PI/2;kind=p.page===22?'forward-dome':'dome';
      }else if(form.type==='circle'&&form.height){
        this.show(this.cylinder,vec(form.center,form.height/2),[r,form.height,r],strength);
        kind='cylinder';
      }else if(p.page===28||form.type==='shot'){
        this.show(this.sphere,vec(form.center,form.altitude),[r,r,r],strength);
        kind=p.page===28?'blast-sphere':'moving-sphere';
      }else if(form.type==='cube'){
        kind='cube';
      }
    }
    if(p.move==='shot'&&form?.active&&form.launch&&f<attack.frame+8){
      const muzzle=position(form.launch,form.caster.y+rangedWrist[p.move][1]);
      const tip=position(form.center,form.altitude);
      const tail=muzzle.clone().lerp(tip,ease((f-attack.frame)/8)*.58);
      if(tail.distanceToSquared(tip)>.005){
        const strength=1-ease((f-attack.frame)/8);
        this.path(7,[tail,tip],strength,0xab2858);
        this.path(8,[tail.clone().add(point(0,.038,0)),tip.clone().add(point(0,.038,0))],strength,0xf277a5);
      }
    }
    if(p.page===19&&f===26){
      const source=at(actor,0,1.42,.62);
      this.show(this.flash,source,[.22,.22,.25],.76);
      this.show(this.glimmer,source,[.09,.09,.10],.95);
      this.path(0,[source,at(actor,0,1.42,1.02)],.9,0xfa658e);
    }
    if(p.guide&&f>=25&&f<=32){
      const v=1-ease((f-25)/7);
      this.show(this.flash,vec(target,target.h+(target.y??0)),[.30+.15*(1-v),.18,.30],v*.85);
      this.path(0,[vec(target,target.h+.70),vec(target,target.h)],v*.85,0xd4466e);
    }
    if(p.page===20&&f>=20&&f<30){
      const t=ease((f-20)/10);
      this.path(1,[at(actor,-.46,1.1,.22),at(actor,-.20,1.35,.37),at(actor,0,1.48,.48),at(actor,.20,1.35,.37),at(actor,.46,1.1,.22)],.92*(1-t));
    }
    if(p.page===21){
      const strike=p.attacks[0].frame;
      const age=f-strike;
      if(age>=0&&age<9){
        const origin=form?.caster??actor;
        const ground=at(origin,slamContact.side-.012,.035,slamContact.forward);
        const top=2.65;
        const strength=.92*(1-ease(age/9));
        const from=ground.clone().setY(mix(top,.52,ease(age/9)));
        const to=ground;
        this.path(0,[from,to],strength);
      }
    }
    this.swordTrails(state,rig,frameAt);
    if(p.page===24&&f>=14&&f<=33){
      const {reverse,progress}=whipPhase(f,p.attacks[0].ticks);
      const heading=reverse?mix(-1.08,1.08,progress):mix(1.08,-1.08,progress);
      const height=(target.y??0)+target.h*.73;
      const wrist=rig.ako.arms[1].hand.getWorldPosition(new THREE.Vector3());
      const points=[wrist];
      for(let j=1;j<=32;j++){
        const t=j/32,angle=heading+Math.sin(t*6.28)*.20,dist=mix(.58,4,t);
        points.push(at(actor,Math.sin(angle)*dist,mix(1.16,height,t)+.14*Math.sin(t*5),Math.cos(angle)*dist));
      }
      this.path(0,points,.94*(1-ease((f-29)/5)));
      this.path(1,points.map(v=>v.clone().add(new THREE.Vector3(0,-.09,0))),.45,tint);
    }
    if(p.page===30){
      const hit=p.attacks[0].frame;
      if(f>hit-7&&f<hit+8){
        for(const index of [0,1]){
          const samples=rig.motionTrace(state,frameAt,hit-7,hit,index).filter(sample=>sample.frame<=f);
          if(samples.length<2)continue;
          const direction=index===0?1:-1;
          for(let i=0;i<3;i++){
            const points=samples.map(({frame,point})=>{
              const progress=ease((frame-hit+7)/7);
              return point.clone().add(at({...actor,x:0,y:0,z:0},
                direction*(i*.30+progress*.76),mix(.48,.04,progress),progress*5.76));
            });
            this.path(index*3+i,points,.82*(1-ease((f-hit)/8)));
          }
        }
      }else if(state.boulder){
        const {age,y,formation=1}=state.boulder;
        const stone=vec(state.boulder,y);
        this.show(this.stone,stone,[1.32,1.5,1.43].map(size=>size*formation),(.52+.16*age)*formation);
        this.stone.rotation.set(f*.13*age,f*.082*age,.32);
        const w=rig.ako.arms[0].hand.getWorldPosition(new THREE.Vector3());
        const hand=w.clone();
        this.path(0,Array.from({length:24},(_,i)=>{
          const t=i/23,v=hand.clone().lerp(stone,t);
          v.x+=.2*Math.sin(t*10+f*.14)*Math.sin(t*Math.PI);
          v.y+=.27*Math.sin(t*5)*Math.sin(t*Math.PI);
          return v;
        }),.81*formation);
      }
    }
    if(p.page===31&&!state.attack&&f>6&&frameAt){
      const release=frameAt((state.cycleFrame??f)-f+p.attacks[0].frame).form;
      if(release?.type==='drill'){
        const turn=actor.yaw-release.caster.yaw;
        const center=vec(release.center,release.center.y)
          .sub(vec(release.caster,release.caster.y)).applyAxisAngle(up,turn).add(vec(actor,actor.y));
        const forward=new THREE.Vector3(release.axis.x,release.axis.y,release.axis.z).applyAxisAngle(up,turn);
        const tangent=new THREE.Vector3().crossVectors(up,forward).normalize();
        const normal=new THREE.Vector3().crossVectors(forward,tangent);
        const growth=ease((f-6)/(p.attacks[0].frame-6));
        const points=Array.from({length:28},(_,i)=>{
          const t=i/27,angle=t*5*Math.PI-f*.39;
          const radius=release.radius*(1-t)*growth;
          return center.clone().addScaledVector(forward,release.depth*(t-.5)*growth)
            .addScaledVector(tangent,Math.cos(angle)*radius).addScaledVector(normal,Math.sin(angle)*radius);
        });
        this.path(0,points,.24+.60*growth,tint);
      }
    }
    if(form?.type==='drill'&&form.active){
      const sheet=[];
      const strength=clamp(.43+.58*form.alpha);
      for(const [index,strand] of drillSpiral(form,f).entries()){
        const band=strand.map(pair=>pair.map(point=>vec(point,point.y)));
        for(let i=1;i<band.length;i++){
          const [aft,aftInside]=band[i-1], [fore,foreInside]=band[i];
          sheet.push(aft,aftInside,fore,fore,aftInside,foreInside);
        }
        this.path(index,band.map(([rim])=>rim),strength*.83,0xffb3cc);
      }
      this.drillRibbon.geometry.dispose();
      this.drillRibbon.geometry=new THREE.BufferGeometry().setFromPoints(sheet);
      this.drillRibbon.material.opacity=strength*.62;
      this.drillRibbon.visible=true;
    }
    if(p.page===31&&f>=p.cuts[3]&&f<=90&&mode.n===2){
      const tick=p.attacks[1].ticks.findLast(frame=>frame<=f);
      const a=ease((f-tick+1)/4);
      const tail=1-ease((f-tick-2)/6);
      this.path(2,[at(actor,0,.045,.4),at(actor,0,.055,4.55)],tail*.85);
      for(let j=0;j<2;j++){
        const v=j===0?1:-1;
        const points=Array.from({length:18},(_,i)=>{const t=i/17;return at(actor,mix(-1.45,1.45,t)*v,mix(.2,2.6,t),4.5+.25*Math.sin(t*Math.PI));});
        this.path(j,points.slice(0,Math.max(2,Math.ceil(18*a))),tail*.92);
      }
    }
    if(p.page===32&&f>=p.cuts[0]&&f<48){
      const hit=p.attacks[0].frame;
      const burst=ease((f-hit)/9);
      if(f>=hit)this.show(this.flash,at(actor,0,.28,0),
        [mix(.45,3.4,burst),mix(.28,1.1,burst),mix(.45,3.4,burst)],.51*(1-burst));
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3, d=f<hit?mix(.5,2.8,ease(f/hit)):mix(2.8,6,ease((f-hit)/15));
        const stem=Array.from({length:12},(_,i)=>{const t=i/11,s=t*d,k=a+t*.26;return at(actor,Math.sin(k)*s,.08+Math.sin(t*Math.PI)*.34,Math.cos(k)*s);});
        this.path(j,stem,.69*(1-ease((f-34)/14)));
      }
    }
    if(p.page===33&&f>=p.cuts[1]&&f<p.cuts[3]){
      for(let j=0;j<3;j++){
        const points=Array.from({length:50},(_,i)=>{const t=i/49,a=t*Math.PI*3+rig.ako.root.rotation.y-actor.yaw+j*2.1,d=mix(.38,1.92,t);return at(actor,Math.sin(a)*d,.11+1.78*t,Math.cos(a)*d);});
        this.path(j,points,.62*mix(.28,1,ease((f-p.cuts[1])/(p.cuts[2]-p.cuts[1]))));
      }
    }
    const {counter}=state;
    if(counter){
      const {part,focus,projectile}=counter;
      if(part==='catch'||part==='compress'){
        const s=(target.r+.36)*(f<12?mix(.18,1,ease(f/12)):mix(1,.71,ease((f-12)/6)));
        this.show(this.sphere,vec(focus,focus.y),[s,s*1.27,s],.28);
      }else if(part==='rupture'){
        const scale=mix(1.28,2.85,ease((f-18)/6));
        this.show(this.flash,vec(focus,focus.y),[scale,scale*.7,scale],.44*(1-ease((f-18)/6)));
      }else if(projectile){
        const {point}=projectile;
        this.show(this.glimmer,vec(point,point.y),[.24,.24,.24],.86);
      }
    }
    if(state.pursuit?.direction==='side'){
      const z=state.pursuit.distance+2.25;
      this.path(2,[
        new THREE.Vector3(-1.2,.04,z),new THREE.Vector3(-1.2,1.75,z),
        new THREE.Vector3(1.2,1.75,z),new THREE.Vector3(1.2,.04,z),
        new THREE.Vector3(-1.2,.04,z)],.78,0x687384);
    }
    if(state.pursuit?.height>0&&f>=12){
      this.path(0,[vec(target,.08),vec(target,state.pursuit.height+.08)],.72,0x967444);
      this.show(this.glimmer,vec(target,.06),[.57,.045,.57],.62);
    }
    if(state.pursuit?.projectile&&f<12){
      const t=1-f/12;
      this.show(this.glimmer,vec({x:0,z:state.pursuit.distance*t},1.08),[.16,.16,.16],.9);
    }
    if(p.move==='liberation'&&f>=40&&f<150){
      const origin={...actor,yaw:rig.ako.root.rotation.y};
      for(let j=0;j<6;j++){
        const r=f<110?mix(.27,1.5,ease((f-40)/70)):mix(.55,2.85,ease((f-110)/25));
        const points=Array.from({length:44},(_,i)=>{const t=i/43,a=t*Math.PI*4+f*.13+j;return at(origin,r*Math.sin(a)*(.41+t*.59),mix(.12,2.25,t),r*Math.cos(a)*(.41+t*.59));});
        this.path(j,points,.44*(1-ease((f-139)/11)),j%2?tint:ink);
      }
    }
    const part=state.incomingAction??0;
    if(part>0&&part<1){
      const here=state.incoming;
      const start={...here,z:here.z+(state.cycleFrame===undefined?.7*part:0),y:0};
      const heal=state.pilot==='verina';
      const color=heal?0x718849:0x2a80b4;
      const center=at(start,0,heal?.6:1.04,heal?0:.56);
      this.path(8,Array.from({length:24},(_,i)=>{
        const a=i/23*Math.PI*(heal?2:1.24);
        return at(start,Math.cos(a)*(heal?.95:1.47),heal?.12:mix(1.49,.57,i/23),Math.sin(a)*(heal?.95:1.47));
      }),.88*Math.sin(part*Math.PI),color);
      this.show(this.glimmer,center,[.16,.22,.20],.66*Math.sin(part*Math.PI));
    }
    rig.canvas.dataset.volume=kind;
  }
}
