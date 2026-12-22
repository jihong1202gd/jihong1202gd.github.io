import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { clamp, ease, boulderFlightFrames, boulderLiftFrames } from '/docs/ako/geometry.e1a73757a156aaaa.js';

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const up=V(0,1), xAxis=V(1), tau=2*Math.PI, pi=Math.PI;
const ruby=0xb40428, flare=0xf51f39, ice=0xffede4;
const seed=i=>.5+.5*Math.sin(49.715*i+.041);
const from=p=>V(p.x,p.y,p.z);
const at=(actor,x,y,z)=>V(x,y,z).applyAxisAngle(up,actor.yaw).add(from(actor));
const atFrame=(s,frameAt,f)=>frameAt?.((s.cycleFrame??s.f)-s.f+f);
const flow=(a,b,u)=>a.clone().lerp(b,u);
const visible=(fx,name,i=0)=>{
  const part=fx.modelPools.get(name)?.[i];
  return part?.container.visible?part:null;
};
const marker=(part,key)=>part?.root.getObjectByName(key)?.getWorldPosition(V());
const haze=(fx,a,b,width,opacity,clock)=>{
  const axis=b.clone().sub(a), length=axis.length();
  if(length<.02||opacity<.01)return;
  fx.particles.put('mist',flow(a,b,.5),new T.Quaternion().setFromUnitVectors(xAxis,axis.normalize()),
    length+width*.66,width,width,0xa80529,opacity,clock);
};
function glow(kit,line,width,opacity,clock){
  kit.band(line,width,ruby,opacity,clock);
  kit.band(line,width*.27,ice,opacity*.87,clock);
}

// Crumbs and chips originate at the contact, then tumble and fall back to the floor.
// Sampling age directly keeps scrubbing independent of the playback direction.
function chips(kit,point,t,spread,height,clock,n=4){
  if(t<0||t>=1)return;
  for(let i=0;i<n;i++){
    const life=clamp(t*(1+.30*seed(i))), alpha=1-ease((life-.56)/.44);
    if(alpha<.02)continue;
    const theta=i*2.39996+clock;
    const radius=spread*(.11+.89*life)*(.52+.49*seed(i+1));
    const size=(.22+.26*seed(i+2))*Math.min(1.3,spread);
    const center=V(point.x+Math.cos(theta)*radius,.06+height*(.54+.46*seed(i+6))*4*life*(1-life),
      point.z+Math.sin(theta)*radius);
    const q=new T.Quaternion().setFromEuler(new T.Euler(life*5+theta,theta+life*3,life*3.4));
    kit.put('rubble',center,q,size,size*.79,size*.73,alpha,life);
  }
}

function feline(kit,fx,s,frameAt){
  const {f,p}=s;
  const start=p.attacks[0].frame-7, end=start+9;
  const caster=f<start?s.actor:atFrame(s,frameAt,start)?.actor??s.actor;
  const build=ease((f-5)/(start-5)), swipe=clamp((f-start)/(end-start));
  const decay=1-ease((f-end)/(p.cuts[2]-end)), opacity=build*decay;
  if(opacity<.02)return;
  for(const side of [-1,1]){
    const index=side===1?0:1, paw=visible(fx,'BloodClaws',index);
    const wrist=marker(paw,'Claw_'+(index===0?'R':'L')+'_ATTACH');
    if(!wrist)continue;
    const shoulder=paw.mistArm?.shoulder??at(caster,side*.7,2.54,.58);
    const elbow=paw.mistArm?.elbow??flow(shoulder,wrist,.55);
    haze(fx,at(caster,0,1.37,.39),shoulder,1.48,.68*opacity,f*.12);
    haze(fx,shoulder,elbow,1.22,.82*opacity,f*.15+1);
    haze(fx,elbow,wrist,.99,.91*opacity,f*.13+side);
    kit.strand('feeder',shoulder,elbow,.54,.39,.51*opacity,swipe,side*.7);
    kit.strand('feeder',wrist,elbow,.39,.32,.59*opacity,swipe,side*1.5);
    const shoulderEdge=shoulder.clone().addScaledVector(up,.36);
    kit.band([at(caster,0,2.44,.50),shoulderEdge,elbow.clone().addScaledVector(up,.28),wrist],
      .104,flare,.84*opacity,swipe);
    // Use the same six front edges as the scratch visualization. The shortest
    // highlights travel with the tips, leaving the older part of each arc red.
    for(let j=0;j<3;j++){
      const pts=fx.clawLines?.[index*3+j];
      if(!pts?.length)continue;
      const tail=pts.slice(Math.max(0,Math.floor(pts.length*(.33*swipe+.43*(1-decay)))));
      if(tail.length>1)glow(kit,tail,j===1?.138:.105,decay,swipe);
      const head=pts.at(-1);
      for(let d=0;d<6;d++){
        const i=d+j*6+index*18, u=(f*.112+seed(i))%1;
        fx.particles.spray.emit(head,(seed(i+2)-.5)*.56*u,.52*u*(1-u),.44*(seed(i+1)-.5)*u,
          .029+.049*seed(i),decay*(1-u),seed(i+7));
      }
    }
  }
}

function throwRock(kit,fx,s,frameAt){
  const {f,p}=s, hit=p.attacks[1].frame, smash=p.attacks[1].ticks[1];
  const release=hit-boulderFlightFrames, lift=release-boulderLiftFrames;
  if(f<lift||f>=smash+9)return;
  const impact=atFrame(s,frameAt,hit)?.boulder;
  if(!impact)return;
  if(f<release+3){
    const floor=atFrame(s,frameAt,lift)?.boulder;
    if(floor)chips(kit,floor,(f-lift)/(release+3-lift),1.56,.87,.41);
  }
  if(f>=hit){
    chips(kit,impact,(f-hit)/10,1.82,1.23,1.24);
    chips(kit,impact,(f-smash)/9,2.40,1.47,2.07,5);
  }
  if(f<=lift+1||f>=hit+5)return;
  // The path is sampled from the real throw, including its slow lift and
  // rounded top. Once released the tether's residue trails the rock freely.
  const a=Math.max(lift,f-12), b=Math.min(f,hit), fade=1-ease((f-hit)/5);
  const path=[];
  for(let frame=a;frame<=b;frame+=2){
    const current=atFrame(s,frameAt,frame)?.boulder;
    if(current)path.push(from(current));
  }
  const head=s.boulder??impact;
  if(path.length<1)return;
  if(path.at(-1).distanceTo(from(head))>.001)path.push(from(head));
  if(path.length<2)return;
  const build=ease((f-lift-1)/6), strength=build*fade, phase=clamp((f-lift)/(hit-lift));
  const lateral=V(Math.cos(head.yaw),0,-Math.sin(head.yaw));
  for(let j=0;j<3;j++){
    const strand=path.map((point,i)=>{
      const t=i/(path.length-1), angle=j*tau/3+.40*phase+.73*t;
      const radius=(.44+.33*t)*build;
      return point.clone().addScaledVector(up,Math.cos(angle)*radius)
        .addScaledVector(lateral,Math.sin(angle)*radius);
    });
    glow(kit,strand,j===0?.195:.118,strength*(j===0?.97:.73),phase);
    if(j===0)kit.band(strand.map(pt=>pt.clone().addScaledVector(up,.12)),.081,ice,.95*strength,phase);
    for(let i=0;i<strand.length;i++){
      const u=i/(strand.length-1), t=seed(j*14+i+f);
      fx.particles.spray.emit(strand[i],(t-.5)*.48,(seed(i+f)-.47)*.66,.38*(seed(i+3)-.5),
        .029+.049*t,strength*(.33+.66*u),seed(i*2));
    }
  }
  if(f>=release&&f<hit+2){
    const point=from(head), tail=path[Math.floor((path.length-1)*.55)];
    if(point.distanceTo(tail)>.1){
      const loose=ease((f-release+1)/4)*(1-ease((f-hit+2)/4));
      kit.strand('feeder',point,tail,.65,.58,.87*loose,phase,head.roll);
      haze(fx,tail,point,1.12,.29*loose,f*.15);
    }
  }
}

function screw(kit,fx,s){
  const {f,p}=s, attack=p.attacks[0], launch=attack.frame;
  const drill=visible(fx,'BloodDrill');
  const tip=marker(drill,'BloodDrill_TIP'), base=marker(drill,'BloodDrill_LAUNCH');
  if(!tip||!base)return;
  const growth=ease((f-9)/(launch-9)), decay=1-ease((f-attack.cancel)/10);
  if(growth*decay<.01)return;
  const axis=tip.clone().sub(base).normalize();
  const right=up.clone().cross(axis).normalize(), normal=axis.clone().cross(right);
  const radial=(center,angle,r)=>center.clone().addScaledVector(right,Math.cos(angle)*r)
    .addScaledVector(normal,Math.sin(angle)*r);
  const rear=base.clone().addScaledVector(axis,-1.16*growth);
  const jet=ease((f-launch+2)/6);
  const beat=Math.max(...attack.ticks.map(t=>1-ease(Math.abs(t-f)/1.46)));
  const strength=(.30+.70*growth)*decay*(.8+.2*beat);
  // Both coils share the authored rotation of DrillSpiral. Behind the cone
  // the inlet wisps are drawn inward before the jet streams out on release.
  for(let k=0;k<2;k++){
    const line=[];
    for(let i=0;i<=32;i++){
      const t=i/32;
      const angle=k*pi+tau*2.85*t-(fx.drillCoilPhase??f*.74);
      const point=radial(flow(rear,tip,t),angle,(1-t)*1.11*growth);
      line.push(point);
      if(i%2===0)fx.particles.spray.emit(point,.05*Math.cos(angle),.06*Math.sin(angle),0,
        .036+.039*seed(i),strength,seed(i+f));
    }
    glow(kit,line,.125*growth,.92*strength,f*.075);
    if(beat>.01)kit.band(line,.069,ice,.94*beat*decay,f*.075);
  }
  for(let i=0;i<4;i++){
    const angle=i*pi*.5-f*.27, phase=(i*.27+f*.055)%1;
    const root=radial(rear,angle,1.14*growth);
    const inlet=radial(rear.clone().addScaledVector(axis,-.49-1.11*jet),
      angle+.41, (.58+.84*growth)*(1.26-.66*jet));
    const middle=radial(rear,angle+.38,1.14*growth);
    const finish=radial(base,angle-.98,.37*growth);
    // Attenuate only the mist crossing the actor. Leave the outer spiral,
    // its rotation, and the authored attack envelope intact.
    const screen=flow(inlet,root,.5).project(fx.view.camera);
    const body=at(s.actor,0,1.2,0).project(fx.view.camera);
    const gap=Math.hypot((screen.x-body.x)*fx.view.camera.aspect,screen.y-body.y);
    const clear=.19+.81*ease((gap-.13)/.40);
    haze(fx,inlet,root,.68+.47*growth,.59*strength*clear,f*.17+i);
    kit.band([inlet,middle,root,finish],.12*growth,flare,.84*strength*(.48+.52*clear),phase);
    if(i%2===0)kit.strand('feeder',root,inlet,.34,.28,.63*strength*clear,phase,angle);
  }
  if(f>=launch&&f<launch+6)chips(kit,tip,(f-launch)/6,.92,.56,1.83,3);
}

function floorCut(kit,fx,s){
  const {p,f,actor}=s, attack=p.attacks[1];
  const progress=clamp((f-p.cuts[2])/(attack.frame-p.cuts[2]));
  const strength=1-ease((f-attack.cancel+6)/6);
  const center=at(actor,0,.045,4.5);
  const pulse=Math.pow(Math.sin(.24*f),2);
  const pool=at(actor,0,.047,.24);
  // Start the flame column at the pool; widening it toward the destination
  // makes the two upward strokes read as part of the same action.
  if(progress>.01){
    const end=flow(pool,center,progress);
    const opacity=strength*ease(progress*3.5);
    for(const side of [-1,1]){
      const sideway=V(side,0,0).applyAxisAngle(up,actor.yaw);
      const line=[0,.21,.45,.78,1].map((u,j)=>flow(pool,end,u).addScaledVector(sideway,
        (.19+.28*u+.07*Math.sin(j*3.54+f*.23))*progress));
      kit.band(line,.17+.05*pulse,ruby,.90*opacity,progress);
      const origin=at(actor,side*.43,.11,.16);
      const plume=at(actor,side*(.67+.09*pulse),1.8+.22*pulse,-.15);
      haze(fx,origin,plume,1.02,.61*opacity,f*.18+side);
      kit.band([origin,at(actor,.81*side,.76,.35),plume],.078,flare,.63*opacity,progress);
    }
    kit.strand('feeder',pool,end,.13,.85,.82*opacity,progress);
  }
  const tick=attack.ticks.findLast(t=>t<=f);
  if(tick==null)return;
  const age=f-tick, second=tick!==attack.ticks[0];
  if(age>=10)return;
  for(const side of [-1,1]){
    const offset=(second?1:-1)*side;
    const t=(age+.99-.41*offset)/4;
    const amount=ease(t+.12), trail=ease((age-3)/7);
    const alpha=1-ease((age-4)/6);
    if(amount-trail<.015)continue;
    const path=fx.floorStrokes[side===1?1:0].sample(actor,second,amount,trail);
    const line=Array.from({length:14},(_,i)=>path(trail+(amount-trail)*i/13));
    glow(kit,line,.32,.98*alpha,t);
    const edge=line.map((v,i)=>v.clone().addScaledVector(up,.17*Math.sin(i*pi/13)));
    kit.band(edge,.088,flare,.84*alpha,t);
    const root=path(0);
    const foot=flow(center,root,.55);
    kit.strand('feeder',foot,root,.30,.47,.91*alpha,t,side);
    for(let j=0;j<2;j++){
      const a=j*Math.PI+side*.46;
      const arc=Array.from({length:12},(_,i)=>{
        const u=trail+(amount-trail)*i/11;
        const theta=u*tau*1.24+a-f*.17;
        return path(u).addScaledVector(up,.30*Math.cos(theta))
          .addScaledVector(V(Math.sin(actor.yaw),0,Math.cos(actor.yaw)),.53*Math.sin(theta));
      });
      kit.band(arc,.097,ruby,.82*alpha,t);
    }
    for(let j=0;j<24;j++){
      const u=seed(j+side*11), a=seed(j+3)*tau;
      const drop=path(trail+(amount-trail)*u);
      const spread=.19+.44*seed(j+9);
      fx.particles.spray.emit(drop,spread*Math.cos(a),Math.sin(a)*spread+.33*age/10,
        spread*(seed(j+6)-.5),.029+.084*seed(j+4),alpha,seed(j+1));
    }
  }
}

export function paintHeavy(kit,fx,s,impacts,frameAt){
  const {p,f,mode}=s;
  if(p.page===30){
    if(f>=5&&f<p.cuts[2])feline(kit,fx,s,frameAt);
    if(mode.n>1)throwRock(kit,fx,s,frameAt);
  }else if(p.page===31){
    if(f>=9&&f<p.attacks[0].cancel+10)screw(kit,fx,s);
    if(mode.n>1&&f>=p.cuts[2]&&f<p.attacks[1].cancel)floorCut(kit,fx,s);
  }
}
