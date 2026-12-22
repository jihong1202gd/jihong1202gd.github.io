import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import {beamPoint} from '/docs/ako/hit-light.f3fda7b2a2f85802.js';
import {lightSource} from '/docs/ako/ink.b88bd06ff3a43bf9.js';
import {visibleHitEnemies} from '/docs/ako/geometry.e1a73757a156aaaa.js';

const clamp=x=>Math.min(1,Math.max(0,x));
const vertex=`varying vec2 planeUV;
void main(){planeUV=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const fragment=`varying vec2 planeUV;
uniform vec3 color;
uniform float amount,wet;
void main(){
  float edge=max(0.,1.-dot(planeUV,planeUV));
  float weight=edge*edge*edge;
  vec3 tone=color;
  if(wet>.0){
    float angle=atan(planeUV.y,planeUV.x+.00001);
    float r=length(planeUV);
    float lip=.52+.091*sin(angle*5.)+.038*cos(angle*11.)+.23*pow(.5+.5*sin(angle*13.+.31),7.);
    float atEdge=smoothstep(lip-.041,lip-.012,r)*(1.-smoothstep(lip-.018,lip,r));
    weight=(1.-smoothstep(lip-.014,lip+.014,r))*(.83-.23*r);
    tone+=atEdge*vec3(.62,.17,.1)*max(0.,-planeUV.y);
  }
  gl_FragColor=vec4(tone,amount*weight);
  #include <colorspace_fragment>
}`;

// One local light and a small pool of projected contact shadows. No per-frame shader changes.
export class BattleLight {
  constructor(parent){
    this.root=new T.Group();
    this.root.name='Ako light and ground';
    parent.add(this.root);
    this.lamp=new T.PointLight(0xff2742,0,5.5,1.55);
    this.root.add(this.lamp);
    this.quad=new T.PlaneGeometry(1,1);
    this.planes=[];
    this.source=new T.Vector3();
    this.tip=new T.Vector3();
    this.start=new T.Vector3();
    this.contact=new T.Vector3();
  }
  mark(pos,w,d,alpha,color,yaw=0,wet=false){
    if(alpha<.002)return;
    let plane=this.planes[this.index++];
    if(!plane){
      const m=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,
        uniforms:{color:{value:new T.Color()},amount:{value:0},wet:{value:0}},vertexShader:vertex,fragmentShader:fragment});
      plane=new T.Mesh(this.quad,m);
      plane.frustumCulled=false;
      plane.renderOrder=-2;
      this.planes.push(plane);
      this.root.add(plane);
    }
    plane.position.set(pos.x,wet?.018:.008,pos.z);
    plane.rotation.set(-Math.PI*.5,0,yaw);
    plane.scale.set(w,d,1);
    plane.material.uniforms.color.value.setHex(color);
    plane.material.uniforms.amount.value=alpha;
    plane.material.uniforms.wet.value=wet?1:0;
    plane.visible=true;
  }
  paint(fx,state,impacts){
    const view=fx.view,rig=view.akoRig;
    const {p,actor,f}=state;
    this.index=0;
    for(const m of this.planes)m.visible=false;
    const cut=p.move==='liberation'&&!state.done;
    if(rig?.root.visible&&!cut){
      const h=Math.max(0,actor.y||0);
      this.mark(actor,1.56+h*.56,.95+h*.38,.30/(1+.80*h),0x211829,actor.yaw);
      for(const foot of rig.feet??[]){
        if(!foot||Math.hypot(foot.x-actor.x,foot.z-actor.z)>1.4)continue;
        this.mark(foot,.41,.56,.48*clamp(1.25-3.5*foot.y),0x1a1020,actor.yaw);
      }
    }
    if(!cut)for(const d of view.dummies.values())if(d.root.visible){
      const h=d.height;
      this.mark(d.root.position,h*.88,h*.62,.255,0x242034);
    }
    const get=name=>fx.modelPools.get(name)?.find(o=>o.container.visible)?.container;
    const lamp=this.lamp,point=this.source.set(actor.x,actor.y||0,actor.z);
    let power=0,reach=2.8;
    const bomb=get('BloodOrbBomb'),beam=get('BloodBeam'),heart=get('BloodHeart');
    const small=get('BloodOrbPressure')||get('BloodOrbThrown')||get('BloodOrb');
    const candle=get('Candelabrum'),prop=candle||get('BloodRose');
    const active=state.form;
    if(bomb){
      point.copy(bomb.position);
      reach=4.8;
      power=clamp(bomb.scale.x/2.7)*(1.38+.24*Math.sin(f*.33));
    }else if(beam){
      const t=this.tip.set(1,0,0);
      beam.localToWorld(t);
      const at=beam.getWorldPosition(this.start);
      const len=Math.hypot(t.x-at.x,t.z-at.z);
      const angle=Math.atan2(t.x-at.x,t.z-at.z);
      point.copy(at).lerp(t,.54);
      reach=3.25;
      power=.39+.09*Math.sin(f*1.8);
      // One thin reflected line and a separate warm pool at each confirmed contact.
      this.mark(point,1.1,len*1.39,.22,0xda123c,angle);
      this.mark(point,.32,len*1.30,.28,0xff785d,angle);
      this.mark(t,1.3,1.75,.18,0xf02a52,angle);
      const confirmed=visibleHitEnemies(state);
      let newest=-Infinity;
      for(const e of state.enemies){
        if(!confirmed.has(e.id))continue;
        const tick=state.contact?.first?.get(e.id)??active?.latest??state.attack?.frame??f;
        const dt=Math.max(0,f-tick);
        const touch=beamPoint(at,t,e,this.contact);
        const pulse=clamp(1-dt/6)**2;
        const weight=(.44+.56*pulse)/(1+.10*touch.y*touch.y);
        const size=1.35+.53*e.r;
        this.mark(e,1.45*size,1.83*size,.73*weight,0xff2845,angle);
        this.mark(e,.6*size,1.18*size,.82*weight,0xff9074,angle);
        if(tick>newest){
          point.copy(touch);
          newest=tick;
          power=.94+1.04*pulse;
        }
      }
    }else if(small){
      point.copy(small.position);power=clamp(small.scale.x*2.4);
    }else if(heart||prop){
      point.copy((heart||prop).position);point.y+=heart?0:.22;
      power=(heart?.51:.7)+.09*Math.sin(f*.37)+.035*Math.sin(f*.92);
      if(!heart&&candle)power*=fx.wickGlow;
    }else if(fx.used.has('BloodBlinkVeil')||fx.used.has('FelineMist')){
      point.set(actor.x,(actor.y||0)+.78,actor.z);power=.45;
    }else if(active?.active){
      point.set(actor.x,(actor.y||0)+1.1,actor.z);
      if(rig?.hands?.[1])point.copy(rig.hands[1]);
      power=.36;
    }
    if(!cut){
      for(const hit of impacts){
        if(!hit.center||hit.kind==='mist'||hit.kind==='pool')continue;
        const dt=hit.tick==null?99:(state.cycleFrame??f)-hit.tick;
        if(dt<0)continue;
        if(['splash','geyser','stone','petals'].includes(hit.kind)&&hit.center.y<.75&&hit.sourcePage!==28){
          const spread=hit.size*(.6+.87*clamp(dt/6));
          this.mark(hit.center,spread,spread*.88,.60*clamp(dt/3)*clamp((10-dt)/4),0x840d2a,hit.yaw,true);
        }
        if(dt>6)continue;
        const echo=1.3*(1-dt/7)**2;
        if(!beam&&echo>power){
          point.set(hit.center.x,Math.max(.65,hit.center.y??0),hit.center.z);
          power=echo;
        }
      }
      if(p.page===28&&active?.center&&f>=p.attacks[0].ticks[0]&&!state.done){
        const t=f-p.attacks[0].ticks[1];
        if(t<12){
          point.set(active.center.x,1.34,active.center.z);
          power=t<0?.81:2.5*clamp(1-t/12)**2;reach=6;
        }
        const span=active.radius*(t<0?.53+.1*(t+4):1.92+.46*clamp(t/5));
        this.mark(active.center,span,span,.73*clamp((t+4)/3)*clamp((20-t)/13),0x9a0429,actor.yaw,true);
      }
    }
    // A narrow spill follows the visible liquid and a softer one falls
    // towards the character. No new hit events or animation samples.
    const heartLight=fx.used.has('BloodWhip')||fx.used.has('BloodSword')||
      fx.used.has('BloodGeyser')||fx.used.has('BloodClaws')||fx.used.has('BloodDrill');
    if(!cut&&heartLight&&rig?.hands?.[1]&&power<.55){
      point.copy(rig.hands[1]);power=.55;
    }
    if(!cut&&!beam&&heartLight&&!state.done){
      // Ground bounce belongs at the actual contact, not the far corner
      // of a sector or the last free point of a sweep.
      const current=visibleHitEnemies(state);
      const flashes=fx.view.contactBeat.hits;
      let best=Infinity;
      for(const e of state.enemies){
        if(!current.has(e.id))continue;
        const dist=Math.hypot(e.x-actor.x,e.z-actor.z);
        const fromFloor=(e.y??0)+Math.min(e.h*.65,1.12);
        const pulse=flashes.find(h=>h.id===e.id);
        if(!pulse)continue;
        const flare=clamp(1-pulse.age/5)**2*(.6+.55*pulse.strength);
        if(flare>.01){
          this.mark(e,1.4+e.r,1.7+e.r,.44*flare,0xff664f,actor.yaw);
          power=Math.max(power,.65+flare);
        }
        this.mark(e,1.05+e.r,1.18+e.r,.27*clamp(power*.86/fromFloor),0xf4284d,actor.yaw);
        if(dist<best){
          point.set(e.x,fromFloor,e.z);
          best=dist;
        }
      }
    }
    if(!cut&&power>.2){
      const spill=clamp(power*.66/(1+.24*point.y*point.y))*(beam?.27:.83);
      this.mark(point,reach*1.24,reach*.68,.26*spill,0xe8082f,actor.yaw);
      this.mark(point,reach*.64,reach*.31,.19*spill,0xff7658,actor.yaw);
    }
    view.scene.userData.contiWet.wetLight.value.set(point.x,point.z,point.y,cut?0:Math.min(1.43,power));
    lamp.position.copy(point);
    lamp.intensity=power*1.64;lamp.distance=reach*1.13;
    if(rig?.model)lightSource(rig.model,point,power*1.13);
    // Do not stack another uniform disk on top of the illuminated floor.
    if(!cut&&!beam&&power>.03&&point.y<2.2)
      this.mark(point,reach*.92,reach*.78,.14*clamp(power)/(1+point.y*point.y),0xf4425e);
  }
  dispose(){
    this.root.removeFromParent();this.quad.dispose();
    this.planes.forEach(p=>p.material.dispose());
    this.lamp.dispose();
  }
}
