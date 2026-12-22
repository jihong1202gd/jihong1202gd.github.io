import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import {gltf,collection} from '/docs/ako/asset-library.92390cba89e8bb62.js';
import { loadMeleeForms,StudioMelee } from '/docs/ako/tripo-melee.b07c50350e429705.js';
import { paintHeavy } from '/docs/ako/studio-heavy.ff6a5c9df5bcd45a.js';
import { paintBloom } from '/docs/ako/studio-bloom.ea8cd46589a9df5b.js';
import { paintRange } from '/docs/ako/studio-range.87cf463ca939fe8f.js';

const V=(...v)=>new T.Vector3(...v), X=V(1,0,0), Z=V(0,0,1);
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>{const u=clamp(t);return u*u*(3-2*u)};
export function loadStudio(p){
  // The lash films use only the local strip shader, no additional GLB.
  if(p===24)return {};
  if(![8,15,18,19,20,26,27,28,29,30,31,32,33].includes(p))return null;
  return collection('TripoSuite',()=>Promise.all([gltf('TripoSuite'),loadMeleeForms(21)
  ]).then(([{scene},stock])=>{
    const bank={...stock};
    for(const name of ['veil','feeder','crown','cascade','briar','rubble']){
      const mesh=scene.getObjectByName(name);
      if(!mesh?.geometry.attributes.uv||!mesh.material.map?.image)throw Error('Incomplete Studio surface '+name);
      bank[name]={geometry:mesh.geometry,map:mesh.material.map};
    }
    return bank;
  }));
}

const surfaceVS=`
varying vec3 vN,vP,vLocal;
varying vec2 st;
uniform float phase;
void main(){
  vec3 p=position;
  st=uv;vLocal=p;
  #ifdef FALL
    float t=.5-p.y;
    p.x+=.036*sin(t*6.-phase*10.)*t;
    p.z+=(1.32+.36*sin(phase*9.))*sin(t*3.1415926)+.06*sin(t*12.-phase*16.)*t;
  #endif
  #ifdef RIM
    float h=smoothstep(-.48,.44,p.y);
    float a=atan(p.x,p.z);
    float point=pow(.5+.5*sin(a*11.+sin(a*6.)),3.);
    p.xz*=1.+h*(.17+.16*point);
    p.y+=h*(point*.45+.085*sin(5.*a));
  #endif
  #ifdef TEAR
    p.z+=.08*phase*sin(p.x*9.+p.y*7.);
  #endif
  #ifdef THORN
    p.x+=.07*(.5+p.y)*sin(6.*phase+3.*p.x);
  #endif
  #ifdef JET
    p.y-=.5;
  #endif
  vec4 mv=modelViewMatrix*vec4(p,1.);
  vP=mv.xyz;vN=normalize(normalMatrix*normal);
  gl_Position=projectionMatrix*mv;
}`;
const surfaceFS=`
varying vec3 vN,vP,vLocal;
varying vec2 st;
uniform sampler2D dye;
uniform float alpha,phase;
void main(){
  vec3 base=texture2D(dye,st).rgb;
  vec3 N=normalize(vN)*(gl_FrontFacing?1.:-1.);
  vec3 eye=normalize(-vP);
  float l=dot(N,normalize(vec3(-.46,.71,.53)));
  float rim=1.-abs(dot(N,eye));
  float a=alpha;
  #ifdef ROCK
    float b=dot(base,vec3(.25,.6,.15));
    vec3 c=mix(vec3(.033,.029,.045),vec3(.26,.24,.28),smoothstep(.01,.45,b));
    c=mix(c,base,.35)*(.5+.58*smoothstep(.1,.21,l)+.24*smoothstep(.68,.72,l));
    c+=smoothstep(.78,.9,rim)*vec3(.21,.072,.056);
  #else
    float red=smoothstep(.03,.76,base.r);
    float gloss=smoothstep(.89,.97,dot(N,normalize(vec3(-.36,.54,.77))));
    float band=smoothstep(-.02,.065,l+red*.21);
    vec3 c=mix(vec3(.095,.0009,.011),vec3(.82,.008,.042),band)*(.62+.55*red);
    c=mix(c,base*vec3(1.,.51,.59),.43);
    c+=vec3(.98,.69,.6)*max(gloss,smoothstep(.33,.85,base.g));
    c+=vec3(.44,.015,.035)*smoothstep(.74,.86,rim);
    #ifdef THORN
      c*=vec3(.66,.54,.65);
    #endif
    #ifdef FALL
      float stripe=sin(38.*vLocal.x+9.*vLocal.z+1.7*sin(6.*vLocal.y+phase*15.));
      float flash=sin(14.*vLocal.y+phase*26.+stripe);
      c+=vec3(.94,.38,.3)*smoothstep(.57,.99,flash)*smoothstep(.74,.98,stripe);
    #endif
    #ifdef TEAR
      a*=.60+.40*smoothstep(.05,.7,rim);
      c+=vec3(.42,.047,.036)*smoothstep(.44,.49,length(vLocal.xy));
    #endif
  #endif
  if(a<.009)discard;
  
   #ifndef ROCK
     float wet = smoothstep(.075,.68,min(base.g,base.b));
     c = mix(c,vec3(1.34,1.08,1.08),wet);
   #endif
   gl_FragColor=vec4(c,a);
  #include <colorspace_fragment>
}`;
const traits={rubble:{ROCK:1},briar:{THORN:1},cascade:{FALL:1},veil:{TEAR:1},geyser:{JET:1},crown:{RIM:1}};
const steps=24;
function makeLayer(name,bank){
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false,
    defines:traits[name]??{},
    uniforms:{phase:{value:0},alpha:{value:1},dye:{value:bank[name].map}},
    vertexShader:surfaceVS,fragmentShader:surfaceFS
  });
  return new T.Mesh(bank[name].geometry,mat);
}
function makeRibbon(){
  const g=new T.BufferGeometry(),idx=[],uv=[];
  g.setAttribute('position',new T.BufferAttribute(new Float32Array((steps+1)*6),3).setUsage(T.DynamicDrawUsage));
  for(let i=0;i<=steps;i++){
    const a=i*2;
    uv.push(i/steps,0,i/steps,1);
    if(i)idx.push(a-2,a-1,a,a,a-1,a+1);
  }
  g.setIndex(idx);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  return new T.Mesh(g,new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false,
    uniforms:{phase:{value:0},alpha:{value:1},tone:{value:new T.Color()}},
    vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;uniform vec3 tone;uniform float alpha,phase;
      void main(){
        float u=st.x,v=st.y;
        float s=1.-smoothstep(.025,.14,abs(v-.28-.1*u));
        float blink=smoothstep(.31,.91,sin(u*12.-phase*9.));
        vec3 c=tone*(.63+.57*smoothstep(.3,.36,v)) + vec3(.93,.57,.52)*s*(.29+.71*blink);
        float a=alpha*smoothstep(.0,.09,min(v,1.-v))*smoothstep(.0,.075,min(u,1.-u));
        gl_FragColor=vec4(c,a);
        #include <colorspace_fragment>
      }`
  }));
}

export class StudioFX {
  constructor(parent,bank){
    this.root=new T.Group();this.root.name='StudioSuite';parent.add(this.root);
    this.bank=bank;this.pools=new Map();this.counts=new Map();this.visible=[];
  }
  begin(){
    for(const obj of this.visible)obj.visible=false;
    this.visible.length=0;this.counts.clear();this.sweep?.begin();
  }
  next(key,alpha,phase){
    if(!this.pools.has(key))this.pools.set(key,[]);
    const list=this.pools.get(key),i=this.counts.get(key)??0;
    if(!list[i]){
      const m=key==='band'?makeRibbon():makeLayer(key,this.bank);
      m.name='StudioSuite/'+key;m.userData.studio=key;m.renderOrder=key==='band'?5:4;
      m.frustumCulled=false;
      this.root.add(m);list.push(m);
    }
    const obj=list[i]; this.counts.set(key,i+1);
    // The pooled strips contain world-space vertices. Their first bounding
    // sphere depends on which frame was sought first. Composite each film
    // and its white rim in emission order, independent of first use.
    if(key==='band')obj.renderOrder=5+.001*i;
    this.visible.push(obj);obj.visible=true;
    obj.material.uniforms.alpha.value=clamp(alpha);
    obj.material.uniforms.phase.value=phase;
    return obj;
  }
  put(key,point,q,sx,sy,sz,alpha=1,phase=0){
    if(alpha<.01||Math.min(Math.abs(sx),Math.abs(sy),Math.abs(sz))<.0001)return null;
    const obj=this.next(key,alpha,phase);
    obj.position.copy(point);obj.scale.set(sx,sy,sz);
    if(q)obj.quaternion.copy(q);else obj.quaternion.identity();
    return obj;
  }
  strand(key,start,end,width,depth,alpha=1,phase=0,roll=0){
    const d=end.clone().sub(start),length=d.length();
    if(length<.002||alpha<.01)return null;
    const q=new T.Quaternion().setFromUnitVectors(X,d.normalize());
    if(roll)q.multiply(new T.Quaternion().setFromAxisAngle(X,roll));
    return this.put(key,start.clone().lerp(end,.5),q,length,width,depth,alpha,phase);
  }
  band(points,width,color,alpha,phase=0){
    if(alpha<.01||width<.0001||points.length<2)return null;
    const obj=this.next('band',alpha,phase);
    obj.material.uniforms.tone.value.set(color);
    const curve=new T.CatmullRomCurve3(points);
    const pos=obj.geometry.attributes.position;
    const prior=V(),next=V(),at=V(),dir=V(),edge=V(),last=V();
    curve.getPoint(0,at);prior.copy(at);
    for(let j=0;j<=steps;j++){
      const u=j/steps;
      curve.getPoint(Math.min(1,(j+1)/steps),next);
      dir.subVectors(next,prior);
      edge.crossVectors(dir,this.eye);
      if(edge.lengthSq()<1e-10)edge.copy(last);
      if(edge.dot(last)<0)edge.negate();
      last.copy(edge.normalize());
      edge.multiplyScalar(.5*width*Math.pow(Math.max(0,Math.sin(Math.PI*u)),.59)*(.85+.32*u));
      pos.setXYZ(j*2,at.x-edge.x,at.y-edge.y,at.z-edge.z);
      pos.setXYZ(j*2+1,at.x+edge.x,at.y+edge.y,at.z+edge.z);
      prior.copy(at);at.copy(next);
    }
    pos.needsUpdate=true;
    return obj;
  }
  paint(fx,s,impacts,frameAt){
    this.eye=Z.clone().applyQuaternion(fx.view.camera.quaternion);
    const p=s.p.page;
    if(p===15)paintBlink(this,fx,s);
    if(p===24&&fx.melee.liveLash&&frameAt)paintLash(this,fx,s,frameAt);
    if([18,19,20,26,27,28].includes(p))paintRange(this,fx,s,impacts,frameAt);
    if([29,32,33].includes(p))paintBloom(this,fx,s,impacts,frameAt);
    if(p===30||p===31)paintHeavy(this,fx,s,impacts,frameAt);
  }
  dispose(){
    this.sweep?.dispose();
    for(const [key,list] of this.pools)for(const m of list){
      m.material.dispose();if(key==='band')m.geometry.dispose();
    }
    this.root.removeFromParent();
  }
}

// Residual films along the whole whip, sampled at the same material stations
// on an earlier pose. The thin edge stays anchored at both ends of each film.
function paintLash(kit,fx,s,frameAt){
  const {f}=s, head=fx.melee.liveLash, base=(s.cycleFrame??f)-f;
  const alpha=ease((f-13)/5)*(1-ease((f-28)/5));
  if(alpha<=0)return;
  const last=fx.melee.lash(fx,s,frameAt,frameAt(base+f-.64));
  if(!last)return;
  const clock=(f-12)/13;
  // A glossy central filament keeps the tapered section legible edge-on.
  kit.band(head.path.slice(2),.039,0x9a001c,.89*alpha,clock);
  kit.band(head.path.slice(8,38),.015,0xff9c96,.71*alpha,clock+.15);
  for(const [start,end,width,strength] of [[3,32,.035,.67],[13,39,.048,.83],[22,39,.025,.65]]){
    const strip=[];
    for(let i=start;i<=end;i++){
      const point=head.path[i],age=(i-start)/(end-start);
      const edge=Math.sin(Math.PI*age);
      const lag=last.path[i].clone().sub(point).clampLength(0,.70);
      const trail=point.clone().addScaledVector(lag,edge*(start===13?.54:.29));
      trail.y+=edge*(start===13?.074:-.063);
      strip.push(trail);
      if(i%3===1){
        const splash=(.45+.55*Math.sin(i*4.2+start))*edge;
        fx.particles.spray.emit(trail,lag.x*splash,.11*splash,lag.z*splash,
          .013+.022*splash,strength*alpha,.87);
      }
    }
    kit.band(strip,width,0xa20423,alpha*strength,clock);
  }
}
function paintBlink(kit,fx,s){
  const {counter,target,f}=s;
  if(!counter||f<0)return;
  if(counter.part==='melee'&&fx.melee.pool.some(m=>m.visible)){
    kit.sweep??=new StudioMelee(kit.root,kit.bank);
    kit.sweep.sweep(fx,{...s,p:{...s.p,page:23}});
    // Lift a spray along the existing counter's sweep, from the foot of
    // the target to the end of the upswing. The blade trail remains separate.
    if(fx.melee.opticalArc){
      const curve=new T.CatmullRomCurve3(fx.melee.opticalArc);
      const t=clamp((f-41)/14),strength=1-ease((f-51)/4.5);
      const arc=curve.getPoints(14);
      const ahead=V(target.x-s.actor.x,0,target.z-s.actor.z).normalize();
      // Let the upswing shed a layer toward the target from the blade itself.
      const drift=ease((f-46)/5);
      const radius=target.r??.5;
      for(let i=1;i<14;i++){
        const d=arc[i].distanceTo(V(target.x,arc[i].y,target.z));
        arc[i].addScaledVector(ahead,Math.min(1.12,Math.max(0,d-radius*.45))*drift*Math.sin(i*Math.PI/14));
      }
      kit.band(arc,.21,0x93001d,strength,t);
      kit.band(arc.map((pt,i)=>pt.clone().addScaledVector(fx.cameraUp,.14*Math.sin(Math.PI*i/14))),
        .061,0xffbbb0,strength,t);
      for(let j=1;j<15;j++){
        const k=Math.sin(j*1.73);
        fx.particles.spray.emit(arc[j],.22*k,.31*t,.17*Math.cos(j),.047+.02*k,strength,.88);
      }
    }
  }
  const age=f-s.p.attacks[0].frame;
  if(age>=8||s.practice?.retainedEnemy)return;
  const {focus}=counter;
  const center=V(focus.x,(target.y??0)+target.h*.54,focus.z);
  const u=clamp((age+.5)/8);
  const radius=target.h*(.24+.26*ease(f/9)-.14*ease((age+6)/6));
  const fade=1-ease((u-.38)/.62);
  const cam=fx.view.camera.quaternion;
  const front=dir=>dir.clone().applyQuaternion(cam);
  if(age>=0)fx.mute(fx.view.attackEffects.flash);
  // A broken shell wraps from behind. The centre stays open around the target.
  for(let i=0;i<6;i++){
    const angle=i*Math.PI/3-.26+Math.min(18,f)*.033;
    const k=.8+.19*Math.sin(i*3.72);
    const rad=radius*(.78+Math.min(u*3.1,1.8)*k);
    const dir=front(V(Math.cos(angle),Math.sin(angle)*1.04,0));
    const at=center.clone().addScaledVector(dir,rad).addScaledVector(kit.eye,-radius*(i%2?.4:.19)+u*radius*Math.sin(5*i));
    const turn=new T.Quaternion().setFromEuler(new T.Euler(.22+u*k,.32+u*(i%2?-1:1),angle+Math.PI+u*k*2.54,'ZXY'));
    const span=radius*(1-.68*ease(u));
    kit.put('veil',at,cam.clone().multiply(turn),span*(.64+.21*k),span*(1.52+.17*Math.sin(i)),span*.82,fade*(age<0?.82:.94),u);
    const tip=at.clone().addScaledVector(dir,radius*(.35+.38*k+.9*u));
    kit.strand('feeder',at,tip,span*.41,span*.21,.94*fade,u,i);
    if(age<0)continue;
    const core=center.clone().addScaledVector(dir,.09+u*.48);
    kit.band([core,core.clone().lerp(at,.5).addScaledVector(fx.cameraRight,.11*Math.cos(i*7)),at,tip],
      .14*radius,0xb00024,fade,u);
    for(let j=0;j<6;j++){
      const r=radius*(.68+u*(1.9+.58*Math.sin(j*5+i)));
      const a=angle+.43*Math.sin(i*27+j*1.72);
      const d=front(V(Math.cos(a)*r,Math.sin(a)*r-.60*u*u,.32*Math.cos(3*j+i)));
      fx.particles.spray.emit(center,d.x,d.y,d.z,(.035+.055*k)*radius,fade,.85);
    }
  }
  if(age>=0)kit.put('burst',center.clone().addScaledVector(kit.eye,.43),cam,radius*(1.8+2*u),radius*(1.74+1.45*u),.32,.85*fade,u);
}
