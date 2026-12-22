import {legacyFormation} from '/docs/ako/runtime/formation-options.52d67caf654c8e9e.js';
import {bodyFrameFor} from '/docs/ako/body-motion-map.ec8621cc7bb3f2a2.js';
import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { meleeWindows, whipReach } from '/docs/ako/attack-effects.21dcc5205385077c.js';

const V=()=>new T.Vector3(), clamp=t=>Math.min(1,Math.max(0,t));
const ramp=x=>{const t=clamp(x);return t*t*(3-2*t)};
const N=48;

// A single thin swept surface. Only the trailing, inside edge is broken up.
// Coordinates are anchored to the swing, so the pattern doesn't swim on a seek.
const vertex=`
  varying vec2 st;
  varying float along;
  attribute float travel;
  void main(){
    st=uv;along=travel;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const fragment=`
  varying vec2 st;
  varying float along;
  uniform sampler2D slash;
  uniform float force,life,accent,seed;
  float hashArc(float x){return fract(sin(x*79.31+seed)*4333.165);}
  float jag(float x){return mix(hashArc(floor(x)),hashArc(floor(x)+1.),fract(x));}
  void main(){
    float u=st.x,y=st.y;
    float edgeAA=clamp(fwidth(y)*.38,.007,.103);
    float start=smoothstep(0.,.32,u);
    float head=1.-smoothstep(.82,1.,u);
    float taper=sqrt(max(.0,start*head));
    float x=along*1.3+seed;
    vec4 ref=texture2D(slash,vec2(fract(x*.16),clamp(.18+.63*y,.01,.99)));
    float jagged=.45*jag(5.2*x)+.35*jag(12.*x)+.2*jag(24.*x);
    float pool=(.36+.31*jagged+.12*ref.a)*taper;
    float outer=smoothstep(-edgeAA,edgeAA,y);
    float drip=outer*(1.-smoothstep(pool-edgeAA,pool+edgeAA,y));
    float ridge=abs(y-.054);
    float line=1.-smoothstep(.022,.079+edgeAA,ridge);
    float glint=(.36+.64*smoothstep(.33,.84,jag(x*2.)))*line;
    float foil=smoothstep(.08,.12,y)*(1.-smoothstep(.14,.20+edgeAA,y));
    float cut=1.-smoothstep(.015,.044+edgeAA,abs(y-pool*.71));
    float slip=smoothstep(.56,.87,jag(x*11.+y*1.8));
    float streak=abs(y-.37*taper-.032*sin(5.*x+1.4));
    float rivulet=1.-smoothstep(.018,.068+edgeAA,streak);
    vec3 body=mix(vec3(.095,.0002,.003),vec3(.38,.001,.013),jagged);
    body=mix(body,ref.rgb*vec3(.61,.04,.18),.17*ref.a);
    body+=vec3(.78,.008,.017)*foil+vec3(.65,.017,.018)*cut*slip;
    body+=vec3(.45,.004,.016)*rivulet*(.2+.8*jagged);
    body=mix(body,vec3(.94,.007,.041),line);
    body+=vec3(.83,.35,.23)*glint*accent;
    float alpha=max(drip*(.73+.21*jagged-.17*slip),line*.99);
    float halo=exp(-14.*abs(y))*.39;
    body=mix(vec3(.97,.013,.061),body,smoothstep(-.06,.035,y));
    alpha=max(alpha,halo)*force*life*taper*(.79+.21*u);
    if(alpha<.008)discard;
    
    // Remap the native smooth crest at y=.054 to the bright bevel in blood-slash.
    vec4 lacquer=texture2D(slash,vec2(.08+.84*u, .73-(y-.054)*.80));
    float bevel=smoothstep(.015,.66,min(lacquer.g,lacquer.b))*lacquer.a;
    float hardRim=(1.-smoothstep(.022,.049+edgeAA*.65,abs(y-.054)));
    float wet=hardRim*smoothstep(.04,.38,taper)*(.42+.58*max(bevel,glint));
    body=mix(body,vec3(1.65,1.43,1.40),min(1.,wet));
    gl_FragColor=vec4(body,alpha);
    #include <colorspace_fragment>
  }`;

function makeTrail(parent,texture){
  const g=new T.BufferGeometry(),ids=[];
  for(const [k,n] of [['position',3],['uv',2],['travel',1]]){
    g.setAttribute(k,new T.BufferAttribute(new Float32Array((N+1)*2*n),n).setUsage(T.DynamicDrawUsage));
  }
  for(let j=0;j<N;j++){const i=j*2;ids.push(i,i+1,i+2,i+1,i+3,i+2)}
  g.setIndex(ids);
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    toneMapped:false,forceSinglePass:true,vertexShader:vertex,fragmentShader:fragment,
    uniforms:{slash:{value:texture},force:{value:1},life:{value:1},accent:{value:1},seed:{value:0}}});
  const mesh=new T.Mesh(g,m);
  mesh.name='Ako liquid stroke';
  mesh.frustumCulled=false;
  mesh.renderOrder=3;
  parent.add(mesh);return mesh;
}


// During the first swing the rotation maps local 14–20F onto fewer sheet
// ticks. The blade trail must still integrate the same half-frame poses and
// measure its UV travel from the first *swing* pose, not the earlier raise.
function strokeClock(state,start,end){
  if(legacyFormation || state.p.page!==21 || !state.motionCycle)return null;
  const offset=state.cycleFrame-state.f;
  const read=tick=>bodyFrameFor({...state,cycleFrame:offset+tick}).frame;
  const contact=read(end);
  const source=tick=>end+(read(tick)-contact);
  return {
    current:state.f>=end?state.f:Math.round(source(state.f)*1e7)/1e7,
    sheet(frame){
      if(frame===end)return end;
      const first=source(start);
      const t=start+(frame-first)*(end-start)/(end-first);
      if(Math.abs(source(t)-frame)<1e-6)return t;
      // Retain the same event if a later clip adds retime anchors mid-swing.
      let a=start,b=end;
      for(let i=0;i<24;i++){
        const mid=.5*(a+b);
        if(source(mid)<frame)a=mid;else b=mid;
      }
      return .5*(a+b);
    }
  };
}

function smoothPath(samples){
  // Only smooth interior samples. The leading edge stays locked to the tip.
  const path=samples.map(s=>s.point.clone());
  for(let j=0;j<2;j++){
    const raw=path.map(v=>v.clone());
    for(let i=1;i<raw.length-1;i++){
      path[i].copy(raw[i]).multiplyScalar(.38).addScaledVector(raw[i-1],.31).addScaledVector(raw[i+1],.31);
    }
  }
  return new T.CatmullRomCurve3(path,false,'centripetal');
}

// Solve on the source clock, independent of render order and playback speed.
// A wave travels out from the palm. The outer coils are still accelerating
// when the wrist brakes. A smaller return wave unwinds after the second cut.
const span=(x,a,b)=>ramp((x-a)/(b-a));
const linePoint=(curve,u,out=V())=>{
  const s=clamp(u)*(curve.length-1),i=Math.min(curve.length-2,Math.floor(s));
  return out.copy(curve[i]).lerp(curve[i+1],s-i);
};
function closestOnLash(path,e) {
  let best=Infinity,anchor=V();
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],x=b.x-a.x,z=b.z-a.z;
    const t=clamp(((e.x-a.x)*x+(e.z-a.z)*z)/Math.max(.000001,x*x+z*z));
    const d=(a.x+x*t-e.x)**2+(a.z+z*t-e.z)**2;
    if(d<best){best=d;anchor.copy(a).lerp(b,t)}
  }
  return anchor;
}
function solveLash(state,palm,handAt) {
  const {actor,target,f,p}=state,[a,b]=p.attacks[0].ticks;
  const reach=whipReach(f),r=p.attacks[0].radius;
  const forward=new T.Vector3(Math.sin(actor.yaw),0,Math.cos(actor.yaw));
  const side=new T.Vector3(forward.z,0,-forward.x);
  const pivot=new T.Vector3(actor.x,palm.y,actor.z);
  const toTarget=new T.Vector3(target.x,(target.y??0)+.68*target.h,target.z);
  const first=1-span(f,a+.4,b-.8),high=.18-.42*first;
  const air=span(f,7,a-2)*(1-span(f,b+1,b+8));
  const path=[palm.clone()];
  for(let i=1;i<=40;i++){
    const u=i/40,belly=Math.sin(Math.PI*u);
    const lag=(1.84-.39*(1-first))*u**1.25, t=f-lag;
    const previous=handAt(f-lag*1.8);
    const drag=previous.clone().sub(palm);
    // The cast rounds the corner slightly past each stroke before recoiling.
    const outward=span(t,a-4.45,a+1.5),back=span(t,b-3.09,b+.64);
    const recovery=span(t,b+.70,b+5.8),settle=span(t,b+5.8,b+10);
    const yaw=1.04-2.13*outward+2.19*back-.66*recovery+.25*settle
      +.18*span(t,7,12)*(1-span(t,12,17));
    const along=r*(.83+.17*air);
    const pt=pivot.clone().addScaledVector(forward,along*Math.cos(yaw))
      .addScaledVector(side,along*Math.sin(yaw));
    pt.y=palm.y+(toTarget.y-palm.y)*air+high*(.8-Math.abs(Math.sin(yaw)))*air
      +.16*Math.sin(.54*(t-9))*(1-air);
    pt.lerp(palm,1-u*reach);
    const bow=(.19*Math.sin(.57*t-.95)-.42*(1-air)+.09*air)*reach;
    pt.addScaledVector(drag,(.32+.49*belly)*reach)
      .addScaledVector(forward,belly*reach*(.13+.15*(1-air)))
      .addScaledVector(side,belly*reach*(.14*Math.cos(.61*t)+.34*(1-air)));
    // Low, scooping first stroke, then a high casting arch from the rising hand.
    const down=span(f,a-5,a-1)*(1-span(f,a+.5,a+3.3));
    const arch=span(f,b-3.5,b-.25)*(1-span(f,b+1,b+5));
    const coil=Math.sin(Math.PI*clamp(u/.79))*(1.2-.53*u);
    pt.y+=belly*bow+coil*(.70*arch-.75*down)
      +span(u,.55,1)*(.47*down-.45*arch);
    pt.y=Math.max(.06,pt.y);
    path.push(pt);
  }
  // Remove the residual lateral miss at the two keyed crossings, using a
  // smooth bend, never a teleport. No change to the scripted fan/radius.
  const contact=1-span(Math.min(Math.abs(f-a),Math.abs(f-b)),0,1.85);
  if(contact>0){
    const at=closestOnLash(path,target),offset=toTarget.clone().sub(at);
    offset.y*=.4;
    const station=Math.max(.2,Math.min(1,palm.distanceTo(at)/Math.max(.1,palm.distanceTo(path.at(-1)))));
    offset.clampLength(0,.85);
    path.forEach((p,i)=>p.addScaledVector(offset,contact*span(i/40,0,station*.9)));
  }
  return {f,handle:path[0],point:path.at(-1),path,contact:closestOnLash(path,target)};
}

export class MeleeTrails {
  constructor(parent){
    this.root=new T.Group();
    this.root.name='Melee trails';
    parent.add(this.root);
    this.pool=[];this.cache=new WeakMap();this.lashes=new WeakMap();
  }

  lash(fx,current,frameAt,state=current){
    if(!state||state.p.page!==24)return null;
    const {f,mode}=state, offset=(state.cycleFrame??f)-f;
    const key=[state.motionCycle??'local',offset,state.motionEnd,state.actor.x.toFixed(4),state.actor.z.toFixed(4)].join(':');
    let paths=this.lashes.get(mode);
    if(!paths){paths=new Map();this.lashes.set(mode,paths)}
    let take=paths.get(key);
    if(!take){
      const samples=[];
      if(frameAt&&fx.view.akoRig){
        for(let k=0;k<=42;k++){
          const cut=frameAt(offset+k);
          if(cut?.p.page!==24||Math.abs(cut.f-k)>.001)break;
          samples.push(cut);
        }
      }
      const hands=fx.view.akoRig?.sampleAuthored(current,samples,player=>player.hand(0,true));
      if(!hands?.length||hands.some(h=>!h)){
        const palm=fx.view.akoRig?.grip(0)??fx.rigHand(current,0);
        return solveLash(state,palm,()=>palm);
      }
      take={hands,poses:new Map()};
      if(paths.size>=8)paths.clear();
      paths.set(key,take);
    }
    const handAt=x=>linePoint(take.hands,x/(take.hands.length-1));
    if(!take.poses.has(f)){
      const grip=state===current?fx.view.akoRig.grip(0):handAt(f);
      take.poses.set(f,solveLash(state,grip,handAt));
    }
    return take.poses.get(f);
  }
  begin(){this.opticalArc=null;this.liveLash=null;this.strikeLash=null;this.count=0;for(const s of this.pool)s.visible=false}
  sample(fx,state,frameAt,start,end,whip,restore=state,clock=null){
    const {f,p,mode}=state;
    const offset=(state.cycleFrame??f)-f;
    let group=this.cache.get(mode);
    if(!group){group=new Map();this.cache.set(mode,group)}
    const key=[state.motionCycle??'solo',offset,p.page,state.motionEnd,start,end,Boolean(clock)].join(':');
    if(group.has(key))return group.get(key);
    const cuts=[],times=new Map();
    for(let i=start;i<=end;i+=whip?.25:.5){
      const tick=clock?clock.sheet(i):i;
      const sample=frameAt(offset+tick);
      if(sample?.p.page!==p.page||Math.abs(sample.f-tick)>.0001)break;
      cuts.push(sample);
      if(clock)times.set(sample,i);
    }
    let samples;
    if(whip){
      samples=cuts.map(s=>this.lash(fx,restore,frameAt,s)).filter(Boolean);
    }else{
      const tip=fx.assets.get('BloodSword')?.scene.getObjectByName('BloodSword_TIP');
      if(!tip||!fx.view.akoRig)return [];
      const local=tip.getWorldPosition(V());
      samples=fx.view.akoRig.sampleAuthored(restore,cuts,(rig,s)=>{
        const pose=rig.sword(s);
        if(!pose?.visible)return null;
        const point=local.clone().multiplyScalar(pose.scale).applyQuaternion(pose.quaternion).add(pose.position);
        return {f:times.get(s)??s.f,point,handle:pose.position.clone()};
      }).filter(Boolean);
    }
    if(samples.length>1)group.set(key,samples);
    return samples;
  }
  ribbon(fx,pts,width,life,advance,page,id){
    const seed=page*3+id,whip=page===24;
    const slot=this.count++;
    const stroke=this.pool[slot]??=makeTrail(this.root,fx.assets.get('BloodSlash'));
    const {position,uv,travel}=stroke.geometry.attributes;
    const uniforms=stroke.material.uniforms;
    let curve=smoothPath(pts);
    const center=pts[pts.length>>1].handle;
    const view=fx.view.camera.getWorldDirection(V());
    // The lift briefly rolls over the grip near the apex. Fit the liquid edge
    // to the rising arc, leaving the sampled start and the live tip untouched.
    if(page===23){
      const a=pts[0].point,b=pts.at(-1).point;
      const chord=b.clone().sub(a),middle=a.clone().lerp(b,.5);
      const normal=V().crossVectors(view,chord).normalize();
      if(normal.dot(fx.cameraRight)<0)normal.negate();
      const reach=Math.min(.98,.35*chord.length());
      middle.lerp(curve.getPoint(.5),.25).addScaledVector(normal,reach);
      curve=new T.QuadraticBezierCurve3(a,middle,b);
    }
    const arc=curve.getPoints(N);
    this.opticalArc=arc;
    const inside=arc[0].clone().lerp(arc[N],.5).sub(arc[N/2]);
    const across=V().crossVectors(view,V().subVectors(arc[N],arc[0])).normalize();
    if(across.dot(inside)<0)across.negate();
    let span=0;
    const tangent=V(),radial=V(),billboard=V(),last=V(),point=V();
    const total=curve.getLength();
    const speeds=pts.map((s,i)=>{
      const a=pts[Math.max(0,i-1)],b=pts[Math.min(i+1,pts.length-1)];
      return a.point.distanceTo(b.point)/Math.max(.02,b.f-a.f);
    });
    const flow=clamp(total/Math.max(.18,pts.at(-1).f-pts[0].f)/(whip?1.16:.49));
    const k=width*Math.min(1,.32+.68*total/1.82)*(whip?(.16+.84*ramp(total/1.28)):1);
    for(let i=0;i<=N;i++){
      const u=i/N;
      if(i>0)span+=arc[i].distanceTo(arc[i-1]);
      tangent.subVectors(arc[Math.min(N,i+1)],arc[Math.max(0,i-1)]).normalize();
      const h=pts[Math.min(pts.length-1,Math.round(u*(pts.length-1)))].handle;
      radial.copy(center).lerp(h,.23).sub(arc[i]);
      radial.addScaledVector(tangent,-radial.dot(tangent)).normalize();
      billboard.crossVectors(view,tangent).normalize();
      if(billboard.dot(i?last:across)<0)billboard.negate();
      if(radial.dot(billboard)<0)radial.negate();
      radial.lerp(billboard,whip?.64:.59).normalize();
      if(i)radial.lerp(last,.65).normalize();
      last.copy(radial);
      const vpos=u*(speeds.length-1),si=Math.min(speeds.length-2,Math.floor(vpos));
      const velocity=T.MathUtils.lerp(speeds[si],speeds[si+1],vpos-si);
      const w=k*(.58+.51*ramp(velocity/(whip?1.5:.61)))*(.065+.935*Math.pow(Math.sin(u*Math.PI),.52));
      for(let j=0;j<2;j++){
        const v=j?1:-.24,ix=i*2+j;
        point.copy(arc[i]).addScaledVector(radial,w*v);
        position.setXYZ(ix,point.x,Math.max(.024,point.y),point.z);
        uv.setXY(ix,u,v);
        travel.setX(ix,advance+span);
      }
    }
    for(const a of [position,uv,travel])a.needsUpdate=true;
    uniforms.seed.value=seed;
    uniforms.force.value=(whip?.94:1)*(.53+.47*flow);
    uniforms.life.value=life;
    uniforms.accent.value=(whip?.75:.86)*(.38+.8*flow);
    stroke.visible=true;
    stroke.userData={seed,life,span,flow,begin:pts[0].f,end:pts.at(-1).sheetFrame??pts.at(-1).f,tip:arc[N].toArray()};
    fx.used.add('BloodSlash');
    // Fine droplets leave the inner edge. The outside remains continuous.
    for(let i=1;i<pts.length-1;i++){
      const a=pts[i],t=clamp((pts.at(-1).f-a.f)/5+.29*(1-life));
      const n=seed+17*a.f,fan=.12+.17*Math.cos(n);
      const v=V().subVectors(a.point,pts[i-1].point).normalize().multiplyScalar(.23*t);
      const d=a.point.clone().lerp(a.handle,.075+.095*Math.abs(Math.sin(n)));
      fx.particles.spray.emit(d,v.x+fan*t,v.y+.18*t-.46*t*t,v.z+Math.sin(4*n)*.23*t,
        .013+.027*Math.abs(Math.cos(n*4)),life*(1-.53*t),.84);
    }
  }
  splash(fx,state,frameAt,frame,strength){
    const age=state.f-frame;
    if(age<0||age>=8)return;
    const samples=this.sample(fx,state,frameAt,frame-1,frame,false);
    const base=samples.at(-1)?.point.clone().setY(.032);
    if(!base)return;
    // Stem and crown use the contact from the strike, never the returning hand.
    const u=(age+.75)/8,scatter=1-(1-u)**2;
    const fade=1-ramp((u-.43)/.57);
    const rot=new T.Quaternion(),X=new T.Vector3(1,0,0);
    for(let i=0;i<39;i++){
      const a=i*2.39996+frame*.19;
      const rad=(.31+.62*Math.abs(Math.cos(i*9)))*strength*scatter;
      const y=4*u*(1-u)*(.065+.55*Math.pow(.5+.5*Math.cos(5*i),2))*strength;
      const offset=new T.Vector3(rad*Math.sin(a),y,rad*Math.cos(a));
      if(i%5===0&&age<5){
        const size=offset.length(),s=.035*strength*fade;
        rot.setFromUnitVectors(X,offset.clone().normalize());
        fx.particles.put('thrown',offset.clone().multiplyScalar(.63).add(base),rot,size*1.06,s,s,
          i%2?0xd80e37:0x7d0015,fade*.85,i+u);
      }
      fx.particles.spray.emit(base,offset.x,y,offset.z,(.014+.031*Math.abs(Math.sin(i*6.7)))*strength,fade,.76);
    }
  }
  paint(fx,state,frameAt,prop){
    const {p,f}=state,whip=p.page===24;
    if(!frameAt||!prop||!fx.assets.has('BloodSlash'))return;
    const tip=whip?null:prop.sockets.get('bloodswordtip')?.getWorldPosition(V());
    if(p.page===21)this.splash(fx,state,frameAt,p.attacks[0].frame,1.36);
    if(p.page===25)p.attacks[0].ticks.forEach((time,i)=>this.splash(fx,state,frameAt,time,i===2?1.18:.81));
    if(p.page===25&&f>28&&f<31){
      // A fine return stroke along the actual backtrack between two chops.
      // Its release is deliberately weaker than either of the downward beats.
      const raw=this.sample(fx,state,frameAt,28,30,false);
      const active=raw.filter(s=>s.f<=f);
      if(active.length>1)this.ribbon(fx,active,.135,.52*(1-ramp(f-30)),0,25,3);
    }
    if(p.page===23&&tip&&f>=10&&f<20){
      const strength=ramp((f-9)/2)*(1-ramp((f-17)/3));
      const scrape=this.sample(fx,state,frameAt,10,17,false);
      for(const s of scrape){
        const age=f-s.f;
        if(age<0||age>=5)continue;
        const base=s.point.clone().setY(.034);
        for(let j=0;j<4;j++){
          const t=(age+.1)/5,angle=j*2.4+s.f;
          fx.particles.spray.emit(base,Math.cos(angle)*t*.31,.011+.59*t*(1-t),Math.sin(angle)*t*.21,
            .034+.016*Math.sin(j),strength*(1-t),.92);
        }
      }
    }
    // The counter uses the rising cut's silhouette but samples its own clip.
    const style=p.page===15?23:p.page;
    const [first,second]=p.attacks[0].ticks??[];
    const windows=p.page===15?meleeWindows(23,{frame:state.practice?.followHitAt??state.mode.events.find(e=>e.additional&&e.kind==='hit')?.frame??51}):
      whip?[[first-4,first+2.5,2.9,.28,3.2],[second-2.75,second+2,3.2,.31,3]]:meleeWindows(style,p.attacks[0]);
    for(const [id,[start,end,decay,width,hold]] of windows.entries()){
      if(f<=start||f>=end+decay)continue;
      const fade=clamp((f-end)/decay);
      const clock=strokeClock(state,start,end);
      const now=clock?.current??f;
      if(now<=start)continue;
      const front=Math.min(now,end);
      const tail=Math.max(start,front-hold);
      let from=tail+(front-tail)*ramp(fade)*.93;
      const raw=this.sample(fx,state,frameAt,start,end,whip,state,clock);
      if(raw.length<2)continue;
      if (!clock && style===21 && state.motionCycle) {
        // Map the swing start (source frame 14) onto the compressed cycle clock.
        from=Math.max(from,raw[0].f,end-(end-start)*9/19);
        if(front<=from)continue;
      }
      const pts=raw.filter(r=>r.f>from&&r.f<=front);
      const i=raw.findLastIndex(r=>r.f<=from);
      if(i<0||!raw[i+1])continue;
      const a=raw[i],b=raw[i+1];
      const t=clamp((from-a.f)/(b.f-a.f));
      const first={point:a.point.clone().lerp(b.point,t),handle:a.handle.clone().lerp(b.handle,t),f:from};
      pts.unshift(first);
      if(f<=end){
        const point=whip?this.liveLash?.point:tip;
        if(point){
          if(pts.at(-1).f===now)pts.pop();
          pts.push({f:now,sheetFrame:f,point,handle:whip?this.liveLash.handle:prop.container.position.clone()});
        }
      }
      if(pts.length<2)continue;
      let travelled=a.point.distanceTo(first.point);
      for(let j=0;j<i;j++)travelled+=raw[j].point.distanceTo(raw[j+1].point);
      this.ribbon(fx,pts,width,1-ramp(fade),travelled,style,id);
      if(whip&&this.liveLash&&f<=end){
        // A short, translucent afterimage on the line itself, not a second
        // independent slash. Its root disappears into the moving hand.
        for(const dt of [.38,.82]){
          const past=this.lash(fx,state,frameAt,frameAt((state.cycleFrame??f)-f+Math.max(start,front-dt)));
          if(!past)continue;
          for(let k=9;k<40;k+=2){
            const pt=past.path[k],drift=k/40;
            fx.particles.spray.emit(pt,0,0,0,.012+.015*drift,
              (.46-.31*dt)*(1-ramp(fade))*drift,.80);
          }
        }
      }
    }
  }
  release(fx,state,frameAt){
    // The previous trail stays in world space across a cancel. The new clip
    // must never steer it, nor may it affect the next attack's hit test.
    const {p,f,cycleFrame}=state;
    if(!frameAt||cycleFrame==null||f>=4||![23,25].includes(p.page))return;
    const last=cycleFrame-f-1;
    if(last<0)return;
    const prev=frameAt(last);
    if(!prev||prev.p.page!==p.page-1||!fx.assets.has('BloodSlash'))return;
    const lash=prev.p.page===24;
    const key=prev.p.attacks[0];
    const [start,end,decay,width,hold]=lash?[key.ticks[1]-2.75,key.ticks[1]+2,3.2,.31,3]:
      meleeWindows(22,key)[0];
    const age=f+1+prev.f-end;
    if(age<0||age>=decay)return;
    const alpha=1-ramp(age/decay);
    const pts=this.sample(fx,prev,frameAt,start,end,lash,state);
    if(pts.length<2)return;
    const from=end-hold*(.07+.93*alpha);
    const tail=pts.filter(p=>p.f>=from);
    if(tail.length<2)return;
    const travel=pts.slice(1,1+pts.length-tail.length).reduce((s,p,i)=>s+p.point.distanceTo(pts[i].point),0);
    this.ribbon(fx,tail,width,alpha,travel,prev.p.page,lash?1:0);
  }
  dispose(){
    for(const s of this.pool){s.geometry.dispose();s.material.dispose()}
    this.root.removeFromParent();
  }
}
