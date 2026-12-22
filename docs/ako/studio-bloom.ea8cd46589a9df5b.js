import * as T from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import { blossom as fitBud } from '/docs/ako/special-rig.38c1ad6cb5704780.js';
import { clamp, ease } from '/docs/ako/geometry.e1a73757a156aaaa.js';

const TAU=2*Math.PI;
const up=new T.Vector3(0,1,0);
const spin=a=>new T.Quaternion().setFromAxisAngle(up,a);
const ramp=(f,a,b)=>ease((f-a)/(b-a));
const fade=(f,a,b,c,d)=>ramp(f,a,b)*(1-ramp(f,c,d));
const scatter=i=>.5+.5*Math.sin(i*19.726+1.347);
const offset=(p,r,a,y)=>new T.Vector3(p.x+r*Math.sin(a),y,p.z+r*Math.cos(a));

// Replacement for the thin decorative lines in the perspective view only.
// Keep the diagram points, the dome, the damage cylinder and swap slot 8.
function quietPaths(fx,count){
  const paths=fx.view.attackEffects.paths;
  for(let i=0;i<count;i++)if(paths[i].visible)fx.mute(paths[i]);
}

function pool(fx,point,diameter,alpha,phase,yaw){
  if(alpha<.01||diameter<.02)return;
  const center=point.clone().setY(.022);
  fx.sprite('BloodPool',center,diameter,diameter,phase,alpha,{floor:true,yaw});
  for(let i=0;i<3;i++){
    const a=i*2.23+yaw;
    const p=offset(center,diameter*.135,a,.026+i*.002);
    fx.particles.put('crash',p,spin(a+.62),diameter*.57,.043,diameter*(.24+.13*scatter(i)),
      0x9d0623,.61*alpha,phase*3+i);
  }
}

// RightSupport sits in the tray, in the same local basis as the three wicks.
// Project the lip away from the actor, so the spill rotates with the grip.
// The bottom trails the turning hand and stays on the floor once it lands.
function spill(kit,fx,actor,f,candle,handAt){
  const base=candle.sockets.get('socketrightsupport');
  if(!base)return;
  const lip=base.localToWorld(new T.Vector3(.081,.018,0));
  const out=lip.clone().sub(actor).setY(0).normalize();
  const side=new T.Vector3().crossVectors(up,out);
  const strength=fade(f,69,77,101,110), t=clamp((f-70)/40);
  const fall=.045+.955*ramp(f,70,79);
  const gap=Math.max(.035,(lip.y-.027)*fall);
  const lag=Math.sin(t*Math.PI);
  // A drop reaches the floor nine frames after leaving the rim. Sample
  // the emitting pose, including when seeking directly into a cycle.
  const previous=handAt(Math.max(70,f-9));
  const down=previous.sub(handAt(f)).setY(0).clampLength(0,1.5);
  const foot=lip.clone().addScaledVector(up,-gap).addScaledVector(down,fall)
    .addScaledVector(out,(.12+.22*lag)*fall).addScaledVector(side,-.11*lag*fall);
  const q=new T.Quaternion().setFromUnitVectors(up,lip.clone().sub(foot).normalize());
  q.multiply(spin(Math.atan2(out.x,out.z)+.08*Math.sin(f*.67)));
  const w=(.21+.065*Math.sin(t*11))*(.55+.45*strength);
  kit.put('cascade',lip.clone().lerp(foot,.5),q,w,lip.distanceTo(foot),w*.79,strength,t);
  for(let i=-1;i<=1;i++){
    const arc=[];
    for(let j=0;j<=5;j++){
      const u=j/5;
      const p=lip.clone().lerp(foot,u*u).addScaledVector(side,
        i*(.064+.12*u)+.038*Math.sin(u*7+i-f*.45)*u).addScaledVector(out,.25*u*(1-u));
      arc.push(p);
    }
    kit.band(arc,i?.034:.072,i?0xca0928:0x8e0019,.82*strength,t);
    for(let j=0;j<11;j++){
      const u=(j*.095+f*.079+i*.23)%1;
      const d=arc[Math.floor(u*5)].clone().lerp(arc[Math.floor(u*5)+1],(u*5)%1);
      const r=.03+.14*u;
      fx.particles.spray.emit(d,r*Math.sin(j*7),0,r*Math.cos(j*13),.014+.043*u,strength,scatter(j+i));
    }
  }
  if(f>=79){
    for(let j=0;j<28;j++){
      const u=(f*.111+j*.387)%1, a=j*2.40;
      const r=(.06+.32*scatter(j))*u;
      fx.particles.spray.emit(foot,r*Math.sin(a),u*(1-u)*(.21+.62*scatter(j+1)),r*Math.cos(a),
        .018+.04*scatter(j+2),strength*(1-u),scatter(j));
    }
  }
}

function liberation(kit,fx,s,frameAt){
  const {actor,f}=s;
  if(f<40||f>=150)return;
  quietPaths(fx,6);
  const candle=fx.modelPools.get('Candelabrum')?.[0];
  const rig=fx.view.akoRig;
  const palm=rig?.grip(0)??offset(actor,0,0,1);
  const origin=(s.cycleFrame??f)-f;
  const handAt=at=>{
    if(at===f||!frameAt||!rig)return palm.clone();
    const pose=frameAt(origin+at);
    if(pose?.p?.page!==29)return palm.clone();
    return rig.sampleAuthored(s,[pose],player=>player.hand(0,true))[0]??palm.clone();
  };
  if(candle?.container.visible&&fx.wickGlow>0){
    const lag=handAt(Math.max(40,f-2.5)).sub(palm).clampLength(0,.19);
    const tilt=Math.atan2(-lag.dot(fx.cameraRight)*.74,.15);
    // A point of light around each flame grows before the turn.
    for(const [i,key] of ['socketwickl','socketwickc','socketwickr'].entries()){
      const node=candle.sockets.get(key);
      if(!node)continue;
      const p=node.getWorldPosition(new T.Vector3());
      const flame=fx.sprite('CandleFlame',p,.12,.155,(f%12)/12,.83*fx.wickGlow);
      if(flame){
        flame.rotateZ(tilt);
        // Lean the flame about the wick, not about the middle of the card.
        flame.position.addScaledVector(fx.cameraRight,-.059*Math.sin(tilt))
          .addScaledVector(fx.cameraUp,.059*(Math.cos(tilt)-1));
      }
      if(f>=80)continue;
      const intensity=fade(f,40,49,68,80)*fx.wickGlow;
      const width=.31+.042*Math.sin(f*.7+i);
      fx.particles.put('mist',p,spin(i),width,width*1.14,width,0xe50b29,.69*intensity,i+f*.16);
      for(let j=0;j<8;j++){
        const a=j*2.40+f*.13, u=(j*.22+f*.036)%1;
        fx.particles.spray.emit(p,.11*u*Math.sin(a),.20*u,.11*u*Math.cos(a),
          .013*scatter(j),intensity*(1-u),.9);
      }
    }
    if(f>=70&&f<110)spill(kit,fx,actor,f,candle,handAt);
  }
  if(f<78)return;
  const spread=ramp(f,78,111);
  const floor=offset(actor,0,0,.024);
  const firstDrop=handAt(70).setY(.024);
  // Anchor the pool to the first landing. Only its size changes as the
  // following stream sweeps past. The camera and torso turn independently.
  pool(fx,firstDrop,.5+3.98*spread,fade(f,78,83,139,150),.19+.36*spread,0);
  if(f<110)return;
  // The camera cuts to the back. Put these branches in the far half-space
  // instead of crossing the face or leaving screen-space ribbons on the lens.
  const right=fx.cameraRight.clone().setY(0).normalize();
  const away=new T.Vector3().crossVectors(up,right);
  const age=(f-110)/40;
  for(let i=0;i<6;i++){
    const sign=i%2?1:-1, row=Math.floor(i/2);
    const growth=ramp(f,109+2*row,121+3*row);
    const a=growth*(1-ramp(f,137+row,150));
    if(a<.01)continue;
    const path=[];
    for(let j=0;j<=8;j++){
      const u=j/8*growth;
      const split=u*(2.05+.74*scatter(i));
      const bend=Math.sin(u*8+age*4.6+i*.65);
      const point=floor.clone().addScaledVector(right,sign*(.13+split+.23*u*bend))
        .addScaledVector(away,.36+u*(.55+.24*Math.sin(i+u*6)));
      point.y=.17+row*.53+u*(.76+.85*scatter(i+1))+.27*bend*Math.sin(3.14*u);
      path.push(point);
    }
    kit.band(path,.13+.055*scatter(i),i%3?0xa40122:0x780119,.89*a,age);
    kit.strand('feeder',path[4],path[8],.46,.22,.78*a,age,sign*(.74+.19*Math.sin(f*.15)));
    fx.particles.put('mist',path[4],spin(i),2.1,1.26,1.03,0xb70424,.78*a,i+age*5);
    fx.particles.put('mist',path[7],spin(-i),1.44,.89,1.12,0xdb0722,.66*a,i+age*4);
    for(let j=0;j<20;j++){
      const u=(j*.177+age*.74)%1, p=path[Math.floor(u*8)];
      fx.particles.spray.emit(p,.33*Math.sin(j*4.8),.52*(scatter(j)-.4),.25*Math.cos(j),
        .017+.046*scatter(i+j),a*(1-u*u),scatter(j));
    }
  }
}

// Use a real branch tip, including on direct seeks. Cache only immutable,
// local geometry coordinates; no frame can depend on the previous draw.
const shoots=new WeakMap();
function tip(mesh){
  const geom=mesh.geometry;
  if(!shoots.has(geom)){
    const pos=geom.attributes.position;
    let high=0;
    for(let i=1;i<pos.count;i++)if(pos.getY(i)>pos.getY(high))high=i;
    shoots.set(geom,new T.Vector3().fromBufferAttribute(pos,high));
  }
  return mesh.localToWorld(shoots.get(geom).clone());
}
function petal(fx,p,angle,size,alpha,clock){
  if(p.y<.025||alpha<.01)return;
  const node=fx.particles.put('petal',p,spin(angle),size*.77,size,size*.28,0xc60328,alpha,clock);
  if(node){
    node.rotateX(.39+.82*Math.sin(clock));
    node.rotateZ(clock);
  }
}

function thicket(kit,fx,{actor,p,f}){
  if(f>=p.end)return;
  const hit=p.attacks[0].frame, age=f-hit;
  const reach=p.attacks[0].radius;
  quietPaths(fx,6);
  // Beds occupy separate parts of the floor. Their radial placement and
  // heading stay planted when the camera moves to a swapped character.
  for(let i=0;i<7;i++){
    const a=actor.yaw+i*TAU/7+.15*scatter(i+2);
    const dist=reach*(.34+.29*scatter(i));
    const base=offset(actor,dist,a,.02);
    const y=.82+.54*scatter(i+3);
    const sprout=ramp(f,2+i,17+i);
    const breakUp=ramp(age,0,5+i%3);
    const veil=sprout*(1-ramp(age,1,22));
    fx.particles.put('mist',offset(base,0,0,.32),spin(a),2.91,.95,2.63,
      0x9c1028,.40*veil,i+f*.101);
    if(sprout>0&&breakUp<1){
      const h=y*sprout*(1-.66*breakUp);
      const shrub=kit.put('briar',offset(base,0,0,.01+h*.5),spin(a+.28*Math.cos(i)),
        (1.67+.62*scatter(i+4))*(.42+.58*sprout),h,.91*sprout,.99*(1-breakUp),sprout);
      const blossom=ramp(f,12+i,23+i)*(1-breakUp);
      if(shrub&&blossom>.012){
        const end=tip(shrub);
        const rose=fx.model('BloodRose',end,spin(a),1.43*blossom,blossom);
        fitBud(rose,end,blossom,.14*Math.sin(a+sprout*2),-.22*breakUp);
      }
    }
    if(age<0)continue;
    const u=clamp(age/16), rush=1-(1-u)**2;
    if(u<1){
      const alpha=1-ramp(age,7,16);
      const start=offset(base,.22*rush,a,y*(.84+1.41*rush)-1.49*u*u);
      const end=offset(base,(reach-dist)*.83*rush+.07,a+.21,y*(1.1+1.58*rush)-1.33*u*u);
      kit.strand('shard',start,end,.22-.15*u,.18-.11*u,alpha,u,i+u*6);
      for(let j=0;j<13;j++){
        const r=rush*(.3+.69*scatter(j))*(reach-dist);
        const b=a+.77*Math.sin(j*5);
        fx.particles.spray.emit(base,r*Math.sin(b),y*(.48+.56*scatter(j+i))+2.12*rush-1.83*u*u,
          r*Math.cos(b),.025+.051*scatter(j*2),alpha,scatter(j));
      }
    }
    // Falling fragments form a light curtain behind the single hand rose.
    for(let j=0;j<3;j++){
      const n=i*3+j, drift=clamp(age/(21+11*scatter(n)));
      const r=j===0?dist*(1-.81*drift):dist+.84*drift;
      const height=y*.84+Math.sin(drift*Math.PI)*(.73+1.51*scatter(n+4))-.76*drift*drift;
      const pos=offset(actor,r,a+drift*(.93+.58*j),height);
      petal(fx,pos,a+6*drift,.12+.16*scatter(n),1-ramp(drift,.52,1),n+drift*7.3);
    }
  }
}

function departure(kit,fx,{p,actor,f}){
  if(f>=p.end)return;
  const attack=p.attacks[0], radius=attack.radius;
  const turn=fade(f,30,44,57,59);
  const pulse=Math.max(...attack.ticks.map(tick=>1-ramp(Math.abs(f-tick),0,3)));
  quietPaths(fx,3);
  // The same positive Y rotation runs through the strike and the loose petals.
  const angle=fx.departureAngle??actor.yaw;
  if(turn>0){
    for(let i=0;i<3;i++){
      const path=[];
      for(let j=0;j<=10;j++){
        const u=j/10;
        const r=radius*(.52+.35*u+.07*pulse);
        const lag=TAU*(ramp(f,35,59)-ramp(f-4*u,35,59));
        path.push(offset(actor,r,angle+i*TAU/3+u*4.5-lag,.14+1.76*u));
      }
      kit.band(path,.094+.072*pulse,i===1?0xe80c33:0x9e0621,turn*.84,(f-30)/34);
      fx.particles.put('mist',path[6],spin(angle+i*TAU/3),1.69,.74,1.16,
        0xac0620,.59*turn,i+f*.17);
    }
  }
  const scatterAt=p.cuts[3];
  if(f<scatterAt)return;
  const t=clamp((f-scatterAt)/(p.end-scatterAt));
  const loosen=ramp(f,scatterAt-1,scatterAt+12);
  const strength=fade(f,scatterAt-1,scatterAt+3,p.end-10,p.end);
  pool(fx,offset(actor,.13,actor.yaw,.02),2.24*loosen,.84*strength,.31+.27*t,actor.yaw);
  for(let i=0;i<23;i++){
    const u=scatter(i);
    const a=actor.yaw+i*2.39996+TAU*ramp(scatterAt+7*u,35,59)+t*(.86+1.38*u);
    const r=radius*(.32+u*.49+.12*loosen);
    const y=.27+1.59*scatter(i+1)+.34*Math.sin(t*7+i)-2.28*t*t;
    const p=offset(actor,r,a,y);
    petal(fx,p,a+.57*i,.105+.14*scatter(i+3),strength,i+t*8);
    fx.particles.spray.emit(p,.13*Math.sin(i),.09*Math.sin(t*4+i),.15*Math.cos(i),.037,strength,u);
  }
}

export function paintBloom(kit,fx,s,impacts,frameAt){
  switch(s.p.page){
    case 29: liberation(kit,fx,s,frameAt); break;
    case 32: thicket(kit,fx,s); break;
    case 33: departure(kit,fx,s); break;
  }
}
