
import {actorRadius, boulderFlightFrames, clamp, ease, mix, ringPoints, drillEnvelope, drillSpiral, visibleHitEnemies, blinkShotFrame} from '/docs/ako/geometry.e1a73757a156aaaa.js';
import {blinkStaging} from '/docs/ako/blink-staging.6b6b1be7755a3cf8.js';
import {impactMarks, impactStyle, bombSpray, closingJets, meleeWindows} from '/docs/ako/impact-model.5d9e0a3755b48c93.js';
import {blinkChainPhase} from '/docs/ako/frame-source.e9a0508e4e919979.js';

export function createDiagramPresenter({canvas,panel,font,$,query,trace,markBlinkOutcome}){
// Keep path rasterization out of the live WebGL queue.
const ctx=canvas.getContext('2d',{willReadFrequently:true});
let route,visibleImpacts=[];
const readFrame=f=>route.read(f);
const playbackStart=()=>route.first;
const swift = {ako:'#ad4161',incoming:'#3477aa',idle:'#707b88',past:'#765c82',hit:'#ab3553',aim:'#887041',motion:'#842746',ink:'#353b44'};
let meter = 36;
let plotX = 235;
const plotY = 175;
const screen = point => [plotX+point.z*meter,plotY-point.x*meter];
function line(points,color,width=1,dash=[]){
  ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.setLineDash(dash); ctx.lineWidth=width;ctx.strokeStyle=color;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();
  ctx.setLineDash([]);
}
function circle(x,y,r,fill,stroke,width=1){
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}
function polygon(points,fill,stroke,width){
  if(!points.length)return;
  ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();
  ctx.fillStyle=fill;ctx.fill();
  ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();
}
function label(value,x,y,color=swift.ink,size=13){
  ctx.font='700 '+size+'px '+font;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle=color;ctx.fillText(value,x,y);
}
function pawn(point,color,name,{above=false,heading=false,impact=0,pose,activeHand}={}){
  const [x,y]=screen(point),r=point.r*meter;
  const lift=heading?Math.min(34,Math.max(0,point.y??0)*15):0;
  const markerY=y-lift;
  circle(x,y,r,lift?'#e7ebf0c0':'#ffffffec',color,1.85);
  if(lift>1){
    line([[x,y],[x,markerY]],color,1.2,[2,4]);
    circle(x,markerY,r*.78,'#fffffff5',color,1.55);
  }
  if(impact>0){
    ctx.save();
    ctx.globalAlpha=impact*.86;
    circle(x,y,r*.79,'#f2c3d1',color,1.4);
    ctx.restore();
  }
  if(pose){
    const project=p=>{const [px,py]=screen(p);return [px,py-lift];};
    const head=project(pose.head), hips=project(pose.hips);
    const shoulders=pose.arms.map(arm=>project(arm[0]));
    const neck=[(shoulders[0][0]+shoulders[1][0])/2,(shoulders[0][1]+shoulders[1][1])/2];
    line([hips,neck,head],color,3.3);
    line(shoulders,color,2.3);
    for(const [i,arm] of pose.arms.entries()){
      const points=arm.map(project);
      const ready=activeHand===(i===0?'left':'right');
      line(points,color,ready?3.1:2.3);
      if(ready)effectOrb(points.at(-1),7,.76);
      circle(...points.at(-1),ready?3.6:2.4,ready?'#f5b6cd':'#fff',color,1.45);
    }
    for(const foot of pose.feet)line([hips,project(foot)],color,2);
    if(pose.blade){
      const perimeter=pose.blade.perimeter.map(project);
      line([...perimeter,perimeter[0]],'#fff',3.3);
      polygon(perimeter,'#a04461','#66243c',1.35);
      line(pose.blade.ridge.map(project),'#ecafc3',1.05);
    }
    if(pose.tray){
      polygon(pose.tray.rim.map(project),'#dcc3b0','#76574a',1.25);
      for(const candle of pose.tray.candles)circle(...project(candle),meter*.047,'#c84e65','#773747',.8);
    }
    circle(...head,Math.max(2.65,r*.23),'#fff',color,1.65);
  }else{
    ctx.save();ctx.translate(x,markerY);ctx.scale(r/17,r/17);
    circle(0,-8.4,2.7,color);
    line([[0,-5.7],[0,3.4]],color,3.1);
    line([[-4.0,-.7],[0,-3.5],[4.0,-.7]],color,1.8);
    line([[-3.1,9.0],[0,2.3],[3.1,9.0]],color,2.0);
    ctx.restore();
  }
  const angle=pose?pose.facing:point.yaw;
  if(heading&&angle!==null){
    const reach=r+7,dx=Math.cos(angle),dy=-Math.sin(angle);
    const tip=[x+dx*reach,markerY+dy*reach];
    line([[tip[0]-dx*4-dy*2.5,tip[1]-dy*4+dx*2.5],tip,
      [tip[0]-dx*4+dy*2.5,tip[1]-dy*4-dx*2.5]],color,1.9);
  }
  label(name,x,above?markerY-r-10:y+r+11,color);
}


function arrowPath(points,color,width,arrow=true){
  if(points.length<2)return;
  const [x,y]=points.at(-1);
  const prior=points.findLast(([px,py])=>Math.hypot(x-px,y-py)>=5);
  if(!prior)return;
  line(points,color,width);
  if(!arrow)return;
  const length=Math.hypot(x-prior[0],y-prior[1]);
  const vx=(x-prior[0])/length,vy=(y-prior[1])/length;
  line([[x-vx*6-vy*3,y-vy*6+vx*3],[x,y],
    [x-vx*6+vy*3,y-vy*6-vx*3]],color,width);
}

function drawMovement(state){
  if(!actorOnField(state))return;
  const f=transportFrame(state), start=playbackStart();
  const previous=readFrame(Math.max(start,f-1));
  const distance=Math.hypot(state.actor.x-previous.actor.x,state.actor.z-previous.actor.z);
  if(distance>.001&&actorOnField(previous)){
    const trail=[6,4,2,0].filter(lag=>f-start>=lag)
      .map(lag=>lag?readFrame(f-lag):state)
      .filter(actorOnField)
      .map(sample=>screen(sample.actor));
    ctx.save();
    ctx.globalAlpha=.54;
    for(const [x,y] of trail.slice(0,-1))circle(x,y,2.4,'#e0e4e8','#606773',1);
    arrowPath(trail,'#606773',1.85,true);
    ctx.restore();
  }
  if(state.actor.y>.05){
    const [x,y]=screen(state.actor);
    const radius=meter*(.39+.13*clamp(state.actor.y/2));
    ctx.save();
    ctx.setLineDash([2,3]);
    circle(x,y,radius,null,swift.motion,1.4);
    ctx.restore();
  }
}

function transportFrame(state){
  return state.chainFrame!==undefined?state.chainFrame-route.blinkChain.prefix:state.cycleFrame??state.f;
}

function actionFrame(state,localFrame){
  return readFrame(transportFrame(state)-state.f+localFrame);
}

function effectStroke(points,width,strength){
  const first=points[0],last=points.at(-1);
  if(!first||!last||strength<=0)return;
  const far=points.find(([x,y])=>Math.hypot(x-first[0],y-first[1])>2);
  if(!far)return;
  const end=Math.hypot(last[0]-first[0],last[1]-first[1])>2?last:far;
  const ribbon=ctx.createLinearGradient(...first,...end);
  ribbon.addColorStop(0,'#d93b6a35');
  ribbon.addColorStop(.63,'#e64073d9');
  ribbon.addColorStop(1,'#ff8aaa');
  ctx.save();
  ctx.globalAlpha=clamp(strength);
  line(points,'#ef407532',width*1.82);
  line(points,ribbon,width);
  line(points,'#fff1f8b3',Math.max(1,width*.23));
  ctx.restore();
}

function effectOrb([x,y],radius,strength){
  if(strength<=0)return;
  const light=ctx.createRadialGradient(x-radius*.16,y-radius*.20,0,x,y,radius);
  light.addColorStop(0,'#fff8f9');
  light.addColorStop(.30,'#ff9dba');
  light.addColorStop(.58,'#ed3b76');
  light.addColorStop(1,'#ce2c6000');
  ctx.save();
  ctx.globalAlpha=clamp(strength);
  circle(x,y,radius,light);
  ctx.restore();
}

function projectileEffect(from,to,radius,strength){
  const dx=to[0]-from[0],dy=to[1]-from[1],length=Math.hypot(dx,dy);
  const fraction=length>0?Math.min(1,radius*3.2/length):0;
  const tail=[to[0]-dx*fraction,to[1]-dy*fraction];
  effectStroke([tail,to],Math.max(4,radius*.58),strength);
  effectOrb(to,radius,strength);
}

const fxInk='#8e234d',fxRose='#c63c68',fxLight='#ff9eb7',fxGlint='#fff6f8';

function streak(base,tip,width,color,highlight=false){
  const dx=tip[0]-base[0],dy=tip[1]-base[1];
  const length=Math.hypot(dx,dy);
  if(length<2)return;
  const nx=-dy/length,ny=dx/length;
  const px=mix(base[0],tip[0],.45),py=mix(base[1],tip[1],.45);
  ctx.beginPath();ctx.moveTo(...base);
  ctx.quadraticCurveTo(px+nx*width,py+ny*width,...tip);
  ctx.quadraticCurveTo(px-nx*width*.54,py-ny*width*.54,...base);
  ctx.fillStyle=color;ctx.fill();
  if(highlight)line([base,[px,py]],fxLight,.85);
}

function impactDot(x,y,angle,length,width,color){
  ctx.beginPath();
  ctx.ellipse(x,y,Math.max(.8,length),Math.max(.55,width),angle,0,Math.PI*2);
  ctx.fillStyle=color;ctx.fill();
}

function drawLaunchRings({rays}){
  for(const [i,ray] of rays.entries()){
    const a=screen(ray[0]),b=screen(ray[Math.floor(ray.length/2)]);
    const x=(a[0]+b[0])*.5,y=(a[1]+b[1])*.5;
    const span=Math.hypot(b[0]-a[0],b[1]-a[1])*.5;
    const rotation=Math.PI/2+Math.atan2(b[1]-a[1],b[0]-a[0]);
    ctx.beginPath();ctx.ellipse(x,y,Math.max(1.1,span*.34),span,rotation,0,Math.PI*2);
    ctx.strokeStyle='#e7608d5e';ctx.lineWidth=4.3;ctx.stroke();
    ctx.strokeStyle=i===0?fxInk:fxRose;ctx.lineWidth=1.65;ctx.stroke();
    ctx.beginPath();ctx.ellipse(x,y,Math.max(1,span*.34),span,rotation,-1.25,.64);
    ctx.strokeStyle=fxGlint;ctx.lineWidth=1;ctx.stroke();
  }
}

function drawCrystalFragments({rays},age,page){
  for(const [i,ray] of rays.entries()){
    const [root,side,tip,other]=ray.map(screen);
    const scale=page===23?.94:1.30;
    const left=[mix(root[0],side[0],.92),mix(root[1],side[1],.92)];
    const peak=[mix(root[0],tip[0],scale),mix(root[1],tip[1],scale)];
    const right=[mix(root[0],other[0],1.13),mix(root[1],other[1],1.13)];
    polygon([root,left,peak,right],i%3===0?fxRose:fxInk,fxLight,.8);
    if(i%2===0){
      const x=peak[0]+(peak[0]-root[0])*(.15+age*.25);
      const y=peak[1]+(peak[1]-root[1])*(.15+age*.25);
      const angle=Math.atan2(peak[1]-root[1],peak[0]-root[0]);
      impactDot(x,y,angle,1.9,.95,fxRose);
    }
  }
}

function drawPetals({rays,center},age,page){
  const [cx,cy]=screen(center);
  for(const [i,ray] of rays.entries()){
    const [x,y]=screen(ray[2]);
    const angle=Math.atan2(y-cy,x-cx),turn=page===33?age*.66:age*.16;
    const rx=cx+(x-cx)*Math.cos(turn)-(y-cy)*Math.sin(turn);
    const ry=cy+(x-cx)*Math.sin(turn)+(y-cy)*Math.cos(turn);
    const palette=[fxInk,fxRose,fxLight];
    impactDot(rx,ry,angle+turn+.80,3.7-age,1.7,palette[i%3]);
    line([[rx-1.6*Math.cos(angle+.80),ry-1.6*Math.sin(angle+.80)],[rx,ry]],'#ffe7ee',.7);
  }
}

function drawGeyserJets({center,age},form){
  for(const {base,h,lean,phase} of closingJets(form,center,age)){
    const [px,py]=screen(base);
    const rise=.12+.88*ease(phase/.27);
    const lift=h*1.45*meter*rise*(1-.7*ease((phase-.43)/.57));
    const tip=[px+lean*(.65+.35*age),py-lift];
    const glint=[mix(px,tip[0],.56),py-lift*.68];
    impactDot(px,py,.08,meter*.16,meter*.075,'#b4326362');
    streak([px,py],tip,meter*.29,fxInk);
    streak([px-.6,py-1.6],glint,meter*.12,fxLight);
    const sideTip=[tip[0]-lean*.64,tip[1]+lift*.44];
    streak([px,py-1],sideTip,meter*.075,fxRose);
    for(const n of [-1,1]){
      impactDot(tip[0]+n*(2+age*6),tip[1]+(3+age*9)*(n>0?1.2:.42),
        n*.62,1.75,1.0,n>0?fxInk:fxRose);
    }
  }
}

function drawFountain({center,radius,rays},age){
  const [cx,cy]=screen(center);
  const span=Math.max(8,radius*meter);
  const crown=Array.from({length:33},(_,i)=>{
    const a=i*Math.PI/16;
    const wave=.67+(i%4===1?.26:.07)+.045*Math.sin(a*3);
    return [cx+Math.cos(a)*span*wave,cy+Math.sin(a)*span*wave];
  });
  polygon(crown,'#ad315337',fxInk,1.45);
  circle(cx,cy,span*.38,'#e3507d29',null);
  for(const [i,ray] of rays.entries()){
    const [root,tip]=ray.map(screen);
    const anchor=root;
    const dx=tip[0]-anchor[0],dy=tip[1]-anchor[1];
    const peak=i%3===0?[tip[0]+dx*.22,tip[1]+dy*.22]:tip;
    streak(anchor,peak,Math.max(3.8,span*(i%3===0?.15:.075)),i%3===0?fxInk:fxRose,true);
    if(i%2===0){
      impactDot(tip[0]+dx*(.15+age*.33),tip[1]+dy*(.15+age*.33),Math.atan2(dy,dx),2.4,1.35,fxInk);
    }
  }
}

function drawFilaments({center,radius,rays,kind},age,page){
  const [x,y]=screen(center);
  const span=radius*meter;
  for(const [i,ray] of rays.entries()){
    const [base,tip]=ray.map(screen);
    let start=base;
    if(kind==='pressure'||page===18)start=[mix(x,base[0],.35),mix(y,base[1],.35)];
    const width=kind==='pressure'?Math.max(2.6,span*.105):Math.max(1.4,span*.07);
    streak(start,tip,width,i%3===0?fxInk:fxRose,true);
    if(kind==='launch')continue;
    const dx=tip[0]-start[0],dy=tip[1]-start[1],scatter=.10+age*.31;
    if(i%2===0)impactDot(tip[0]+dx*scatter,tip[1]+dy*scatter,Math.atan2(dy,dx),1.9,.95,fxInk);
  }
}

function drawImpacts(impacts,state){
  for(const event of impacts){
    const mark=impactMarks(event);
    const {center,kind,strength,radius,ring,rays}=mark;
    const {age,sourcePage}=event;
    ctx.save();
    ctx.globalAlpha=strength;
    switch(kind){
      case 'rings':
        drawLaunchRings(mark);
        break;
      case 'shards':
        drawCrystalFragments(mark,age,sourcePage);
        break;
      case 'thorns':
        for(const [i,ray] of rays.entries()){
          const [base,left,tip,right]=ray.map(screen);
          ctx.beginPath();ctx.moveTo(...base);
          ctx.quadraticCurveTo(...left,...tip);
          ctx.quadraticCurveTo(...right,...base);
          ctx.fillStyle=i%2?fxRose:fxInk;ctx.fill();
          line([base,left],fxLight,.8);
        }
        break;
      case 'stone':
        for(const [i,ray] of rays.entries()){
          const [base,tip]=ray.map(screen);
          const angle=Math.atan2(tip[1]-base[1],tip[0]-base[0]);
          const shape=Array.from({length:5},(_,j)=>{
            const a=angle+j*.4*Math.PI,reach=(i%3+1)*(.73+(j%2)*.48);
            return [tip[0]+Math.cos(a)*reach,tip[1]+Math.sin(a)*reach];
          });
          streak(base,tip,1.7,'#a34a6b',true);
          polygon(shape,'#874260','#eaa6bc',.72);
        }
        break;
      case 'petals':
        drawPetals(mark,age,sourcePage);
        break;
      case 'geyser':
        if(sourcePage===25)drawGeyserJets(event,state.form);
        else if(event.burstRadius){
          const jets=bombSpray(event);
          ctx.globalAlpha=1-ease((age-.67)/.33);
          const [cx,cy]=screen(center);
          if(jets.length>1)circle(cx,cy,meter*event.burstRadius*.93,'#a7174018','#9e17486b');
          for(const jet of jets){
            const [x,y]=screen(jet.point);
            const w=Math.max(3,jet.width*meter*.31);
            if(jets.length>1)streak([cx,cy],[x,y],w*.70,'#ab113f68',true);
            circle(x,y,w,'#a91947b0',fxInk);
            circle(x,y,w*.45,'#ffe6cb',null);
          }
        }
        else drawFountain(mark,age);
        break;
      case 'pool': {
        const outline=ring.map(screen);
        polygon(outline,'#a9395c29',fxInk,1.15);
        const [x,y]=screen(center);
        for(const i of [4,11,21]){
          const end=outline[i];
          const start=[mix(x,end[0],.14),mix(y,end[1],.14)];
          streak(start,end,Math.min(4,radius*meter*.095),'#be486d5e',true);
        }
        break;
      }
      case 'mist':
        for(const ray of rays){
          const points=ray.map(screen);
          line(points,'#bc477e28',7.2);
          line(points,'#ae5879a3',1.15);
        }
        break;
      default:
        effectOrb(screen(center),Math.max(4,radius*meter*(kind==='launch'?.64:.33)),strength*.72);
        drawFilaments(mark,age,sourcePage);
    }
    ctx.restore();
  }
}

function drawHeartGather(state){
  const {actor,f}=state;
  const [x,y]=screen({x:actor.x+Math.sin(actor.yaw)*.43,z:actor.z+Math.cos(actor.yaw)*.43});
  const progress=ease((f-20)/10);
  const fade=1-ease((f-26)/6);
  const angle=-actor.yaw;
  const offset=(side,forward)=>[x+forward*Math.cos(angle)-side*Math.sin(angle),y+forward*Math.sin(angle)+side*Math.cos(angle)];
  ctx.save();
  ctx.globalAlpha=.82*fade;
  for(const sign of [-1,1]){
    for(const [i,base] of [.48,.68,.88].entries()){
      const outer=mix(base,.16,progress)*meter;
      streak(offset(sign*outer,-meter*(.18+i*.11)),offset(sign*outer*.25,meter*.07),
        2.3,i===1?fxRose:fxInk,true);
    }
  }
  effectOrb([x,y],meter*.29,.78*fade);
  ctx.restore();
}

function drawBombSwirl(bomb,frame){
  const [x,y]=screen(bomb),r=bomb.radius*meter;
  ctx.save();
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.clip();
  for(const [i,scale] of [.49,.69,.91].entries()){
    const rotation=frame*.12+bomb.flight*2.6+i*1.9;
    ctx.beginPath();ctx.ellipse(x,y,r*scale,r*scale*.51,rotation,-1.1,3.68);
    ctx.strokeStyle='#c32f6087';ctx.lineWidth=3.1;ctx.stroke();
    ctx.strokeStyle='#ffe2eece';ctx.lineWidth=.85;ctx.stroke();
  }
  ctx.restore();
}
function drawDrill(form,frame){
  const {center,axis,depth,radius}=form;
  const along=t=>({x:center.x+axis.x*depth*(t-.5),z:center.z+axis.z*depth*(t-.5)});
  const horizontal=Math.hypot(axis.x,axis.z);
  const side={x:axis.z/horizontal,z:-axis.x/horizontal};
  const band=(point,span)=>[-1,1].map(sign=>screen({x:point.x+sign*side.x*span,z:point.z+sign*side.z*span}));
  const tip=screen(along(1));
  polygon([...band(along(0),radius),tip],'#d15d7747','#9e3455',1.5);
  ctx.save();
  ctx.globalAlpha=clamp(.52+.55*form.alpha);
  for(const strand of drillSpiral(form,frame)){
    const rim=strand.map(([outer])=>screen(outer));
    const inner=strand.map(([,edge])=>screen(edge)).reverse();
    polygon([...rim,...inner],'#bb346779','#a6335d',1);
    line(rim,'#ed80a1',2.6);
    line(rim,'#fff0f5',.8);
  }
  ctx.restore();
  const coil=Array.from({length:43},(_,i)=>{
    const t=i/42;
    const wave=Math.sin(t*Math.PI*7-form.age*Math.PI*4)*(1-t)*radius*.79;
    const point=along(t);
    return screen({x:point.x+side.x*wave,z:point.z+side.z*wave});
  });
  line(coil,fxInk,2.4);
  line(coil,fxLight,1.05);
  effectStroke([screen(along(0)),tip],meter*.074,clamp(.34+form.alpha));
}
function drawBramble(path,index,opacity,blooming){
  ctx.save();
  ctx.globalAlpha=opacity*.83;
  line(path,fxRose+'50',4.8);
  line(path,fxInk,1.5);
  for(let i=index%2+2;i<path.length-1;i+=3){
    const [x,y]=path[i],next=path[i+1];
    const dx=next[0]-x,dy=next[1]-y,length=Math.hypot(dx,dy);
    const thorn=i%2===0?1:-1;
    if(length>1)line([[x+dy/length*3.4*thorn,y-dx/length*3.4*thorn],[x,y],next],fxInk,.93);
  }
  if(blooming&&index%2===0){
    const end=path.at(-1);
    impactDot(...end,.42,.3*meter*.42,2.8,fxRose);
    impactDot(...end,-.60,2.4,1.35,fxLight);
  }
  ctx.restore();
}

function swordTipPath(state,start,end,visibleFrom=start){
  const frames=trace(state,readFrame,start,end,'sword')??[];
  return frames.filter(sample=>sample.frame>=visibleFrom&&sample.frame<=state.f).map(sample=>sample.diagram);
}

function drawRisingSlash(state){
  const {p,f}=state;
  const hit=p.attacks[0].frame;
  const [start,,fade]=meleeWindows(p.page,p.attacks[0])[0];
  if(f>=hit+fade)return;
  if(f<start){
    const last=Math.floor(f*2)/2;
    const scrape=swordTipPath(state,0,start,Math.max(0,last-3)).map(screen);
    if(!scrape.length)return;
    line(scrape,'#7b5366',2.4,[4,3]);
    const [x,y]=scrape.at(-1);
    line([[x-6,y+2],[x,y],[x+4,y-4]],fxRose,1.7);
    return;
  }
  const tip=swordTipPath(state,start,hit);
  if(tip.length<2)return;
  const ground=tip.map(screen);
  const path=tip.map((point,i)=>[ground[i][0],ground[i][1]-Math.max(0,point.y-tip[0].y)*29]);
  const strength=1-ease((f-hit)/fade);
  ctx.save();
  ctx.globalAlpha=.45*strength;
  line(ground,'#7b5366',1.8,[4,4]);
  line([ground.at(-1),path.at(-1)],'#7b5366',1.6,[3,3]);
  ctx.restore();
  effectStroke(path,meter*.27,strength*.85);
  ctx.save();
  ctx.globalAlpha=strength;
  arrowPath(path,swift.motion,2.4);
  circle(...path.at(-1),2.7,fxGlint,fxInk,1.3);
  ctx.restore();
}

function drawStrikeTrails(state,trails){
  const {p,f,actor,form,counter,bomb,attack}=state;
  const landed=attack?.type==='boulder'&&f>=attack.frame;
  const traces=p.move==='liberation'||p.move==='beam'||landed?[]:trails;
  if(p.page===23){
    drawRisingSlash(state);
    return;
  }
  for(const [i,trace] of traces.entries()){
    const points=trace.points.map(screen);
    const end=points.at(-1);
    if(!end)continue;
    // A vertical strike shares the same ground position.
    const vertical=points.every(([x,y])=>Math.hypot(x-end[0],y-end[1])<2);
    const cross=p.page===31&&attack?.type==='box'&&i<2;
    let path=points;
    if(cross){
      // Separate the two rising strokes along the attack axis, at their authored origin.
      const forwardX=Math.cos(actor.yaw),forwardY=-Math.sin(actor.yaw);
      path=points.map(([x,y],j)=>{
        const lift=Math.max(0,trace.points[j].y-.2)*7.2;
        return [x+lift*forwardX,y+lift*forwardY];
      });
    }else if(vertical){
      path=points.map(([x,y],j)=>[x,y-Math.max(0,trace.points[j].y)*15]);
    }
    const drillCharge=p.page===31&&!attack;
    const width=p.move==='whip'||drillCharge?meter*.13:traces.length>=5?meter*.16:
      p.page===22?meter*.28:p.page===25&&state.form?.latest===51?meter*.31:7.8;
    if(p.page===32){
      drawBramble(path,i,trace.opacity,f<p.cuts[1]);
      continue;
    }
    if(p.page===22||p.page===24)line(path,fxInk+'66',width*1.18);
    effectStroke(path,width,trace.opacity);
    ctx.save();
    ctx.globalAlpha=clamp(.38+trace.opacity*.54);
    arrowPath(path,swift.motion,1.9,p.page!==21&&!drillCharge&&(traces.length<4||i===0||i===3));
    if([22,24].includes(p.page)&&i===0&&path.length>=2){
      circle(...path.at(-1),2.8,'#fff8fb',fxInk,1.2);
    }
    ctx.restore();
  }
  if(p.page===21)return;
  if(p.page===20&&f>=p.cuts[1]&&f<32)drawHeartGather(state);
  if(p.move==='beam'&&f>=p.attacks[0].frame&&f<41){
    const along=d=>screen({x:actor.x+Math.sin(actor.yaw)*d,z:actor.z+Math.cos(actor.yaw)*d});
    const source=along(.62), energy=clamp((41-f)/4);
    if(form?.depth>1){
      const end=along(form.depth);
      ctx.save();
      ctx.globalAlpha=energy;
      streak(source,end,meter*.31,fxInk,true);
      ctx.restore();
      effectStroke([source,end],7.1,energy);
      arrowPath([source,end],swift.motion,1.85);
      const pulse=.62+(form.depth-.62)*((f-p.attacks[0].frame)%7)/7;
      line([along(Math.max(.62,pulse-.55)),along(pulse)],'#fff0f6',2.2);
    }
    effectOrb(source,14,energy);
    circle(...source,2.2,'#fff5f9',swift.motion,1.2);
    return;
  }
  if(counter?.projectile){
    const {launch,point}=counter.projectile;
    projectileEffect(screen(launch),screen(point),meter*.34,.92);
    arrowPath([screen(launch),screen(point)],swift.motion,1.8);
    return;
  }
  if(form?.active&&form.launch){
    const start=screen(form.launch),end=screen(form.center);
    const strength=clamp(.42+form.alpha);
    if(p.move==='shot'){
      const tail=[mix(start[0],end[0],form.age*.45),mix(start[1],end[1],form.age*.45)];
      ctx.save();
      ctx.globalAlpha=strength;
      streak(tail,end,meter*.15,fxInk,true);
      effectStroke([tail,end],meter*.11,strength);
      effectOrb(end,meter*.24,strength);
      ctx.restore();
    }else projectileEffect(start,end,meter*.46,strength);
    arrowPath([start,end],swift.motion,1.75);
    circle(...start,2.8,'#fff',swift.motion,1.35);
    if(f-form.frame<3){
      ctx.save();ctx.globalAlpha=.85*(1-ease((f-form.frame)/3));
      circle(...start,6.5,null,fxRose,1.55);
      ctx.restore();
    }
    return;
  }
  if(form?.active&&form.type==='drill'){
    const start=actionFrame(state,attack.frame).form.center;
    const path=[start,ringPoints(form)[0]].map(screen);
    drawDrill(form,f);
    arrowPath(path,swift.motion,1.9);
    return;
  }
  if(p.move==='bomb'&&bomb?.flight>0){
    const release=p.attacks[0].frame-10;
    const origin=actionFrame(state,release).bomb;
    if(origin){
      const path=[screen(origin),screen(bomb)];
      projectileEffect(...path,13,.86);
      arrowPath(path,swift.motion,1.9);
    }
    return;
  }
  if(attack?.type==='boulder'){
    if(!landed&&state.boulder?.age>0){
      const release=actionFrame(state,attack.frame-boulderFlightFrames).boulder;
      if(release)arrowPath([release,state.boulder].map(screen),swift.motion,1.65);
    }
    return;
  }
  if(!traces.length&&form?.active&&['box','v','fan'].includes(form.type)
    &&![22,25,31].includes(p.page)){
    const depth=(form.depth??form.radius)*.64;
    const far={x:form.center.x+Math.sin(form.yaw)*depth,z:form.center.z+Math.cos(form.yaw)*depth};
    const path=[form.center,far].map(screen);
    effectStroke(path,5.2,form.alpha);
    arrowPath(path,swift.motion,1.8);
  }
}

function quickTripleHit({p,form}){return p.page===25&&form?.latest<p.attacks[0].ticks[2];}

function attackPulse(state){
  const {form,counter,f}=state;
  if(counter?.part==='rupture')return 1-ease((f-state.attack.frame)/6);
  if(counter?.hit&&counter.swing)return 1-ease((f-51)/6);
  if(counter?.hit&&counter.projectile)return 1;
  const twoQuickHits=quickTripleHit(state);
  return form?.active?1-ease((f-form.latest)/(twoQuickHits?3:7)):0;
}

function drawHitbox(state,pulse){
  const {form,p}=state;
  const points=ringPoints(form.type==='drill'?drillEnvelope(form):form).map(screen);
  const strength=clamp(form.alpha/.85);
  ctx.save();
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
  const twoQuickHits=quickTripleHit(state);
  const fill=twoQuickHits ? .049*strength+.22*pulse : .14*strength+.098*pulse;
  ctx.fillStyle='rgba(162,47,85,'+fill+')';
  if(p.move==='beam'){
    const [x,y]=screen(form.center);
    const far=screen({
      x:form.center.x+Math.sin(form.yaw)*form.depth,
      z:form.center.z+Math.cos(form.yaw)*form.depth,
    });
    const flow=ctx.createLinearGradient(x,y,...far);
    flow.addColorStop(0,'rgba(188,59,93,'+.10*strength+')');
    flow.addColorStop(.74,'rgba(188,59,93,'+.17*strength+')');
    flow.addColorStop(1,'rgba(188,59,93,'+.23*strength+')');
    ctx.fillStyle=flow;
  }
  ctx.fill();
  ctx.globalAlpha=clamp(.44+.47*strength+.09*pulse);
  ctx.setLineDash([6,3]);
  ctx.lineWidth=2.35+.65*pulse;
  ctx.strokeStyle=swift.hit;
  ctx.stroke();
  ctx.restore();
}
const pageCues={
  18:[[0,'공중 등장'],[25,'발밟기'],[27,'혈액 비산'],[54,'뒤로 턴'],[69,'착지·복귀']],
  19:[[0,'하트 형성'],[18,'응축·조준 고정'],[41,'후반 연출']],
  20:[[0,'손하트'],[20,'태세 전환 · 혈액 연성'],[30,'원형 타격'],[38,'복귀']],
  21:[[0,'혈검 형성'],[20,'내려치기'],[22,'바닥 파편'],[30,'기상'],[75,'복귀']],
  22:[[0,'회전축'],[21,'대회전 타격'],[23,'회전 잔광'],[36,'관성'],[81,'복귀']],
  23:[[0,'칼 끌기'],[19,'올려 베기'],[30,'얼음 결정'],[42,'어깨 풀기'],[87,'복귀']],
  24:[[0,'채찍 연성'],[21,'첫 채찍질'],[26,'반대 방향 채찍질'],[42,'피 털기'],[87,'복귀']],
  25:[[0,'혈검 준비'],[27,'첫 타격'],[30,'혈검 되돌림'],[33,'두 번째 타격'],[36,'막타 준비'],[51,'막타·간헐천'],[60,'정돈·복귀']],
  28:[[0,'혈액구 응축'],[15,'뒤젖힘'],[56,'혈액구 투척'],[66,'왕관형 분출'],[70,'후속 타격'],[75,'복귀']],
  30:[[0,'발톱 전개'],[28,'발톱 내려치기'],[36,'바위 구속·후퇴'],[56,'바위 투척·전진'],[68,'바위 충돌'],[74,'바위 폭발'],[78,'복귀']],
  31:[[0,'드릴 응축'],[30,'드릴 관통'],[40,'전방에 혈액 확산'],[73,'첫 X자 타격'],[83,'두 번째 X자 타격'],[94,'복귀']],
  32:[[0,'개화'],[33,'장미 폭발'],[56,'마무리 포즈'],[66,'전투 대기']],
  33:[[0,'목인사'],[18,'커트시'],[45,'회전 타격'],[46,'꽃잎 산란'],[51,'회전 타격'],[52,'꽃잎 산란'],[57,'회전 타격'],[58,'꽃잎 산란'],[73,'퇴장']],
};

function diagramCue(state){
  const {p,f,cut,mode,ranged,form,contact,counter,blink,done,entrySupport,akoHidden}=state;
  const section=p.sections[cut]?.title??p.title;
  if(entrySupport&&akoHidden)return '산화';
  if(p.move==='liberation')return done?'전투 복귀':'전투 시간 정지';
  if(p.move==='blinkWait'){
    if(blink?.success)return f<blink.contact+7?'반격 성공 · 배후 이동':'공격자 배후';
    if(f>=p.end)return '대기 만료';
    if(f>=blink?.start)return blink.projectile?'적 투사체 접근':'공격 빗나감';
    return f<10?'중립 회피 · 백스텝':f<30?'안개화':'반격 대기';
  }
  if(p.move==='blinkExpiry')return f<15?section:f<35?'무기 재결합':f<70?section:'전투 대기 복귀';
  if(p.move==='blinkSuccess'){
    if(counter?.part==='catch')return '혈액구 포획';
    if(counter?.part==='compress')return '압축';
    if(counter?.part==='rupture')return '파열';
    if(counter?.part==='ranged'){
      if(f<blinkShotFrame)return '투사체 발사 준비';
      if(f===blinkShotFrame)return '투사체 발사';
      if(counter.hit)return '투사체 접촉 · '+state.target.id;
      return counter.projectile?'투사체 비행':'복귀';
    }
    return section;
  }
  if(ranged){
    const hand=ranged.hand==='left'?'왼손':'오른손';
    const launch=p.move==='shot'?' 발사':' 투척';
    if(f<ranged.attack.frame)return hand+(p.move==='shot'?' 발사 준비':' 응집 준비');
    if(f===ranged.attack.frame)return hand+launch;
    const current=[...contact.current];
    if(p.move==='pitch'&&form?.latest>ranged.attack.frame&&f===form.latest){
      return current.length?'후속 타격 · 접촉 '+current.join(' · '):'후속 타격';
    }
    if(current.length)return '투사체 접촉 · '+current.join(' · ');
    if(f<ranged.attack.frame+12)return '투사체 비행';
    return section;
  }
  if(mode.soloEnd&&f>=mode.soloEnd)return '복귀';
  if(p.move==='beam'&&form&&f<p.cuts[3]){
    if(f<form.frame+1)return '빔 시작';
    if(!contact.current.size)return form.active?'빔 진행':'빔 종료';
    const ordered=[...contact.current].sort((a,b)=>(contact.first.get(a)??f)-(contact.first.get(b)??f));
    return '접촉 · '+ordered.join(' · ');
  }
  const cues=pageCues[p.page];
  const phase=mode.n===1&&p.attacks.length>1?Math.min(f,p.attacks[0].cancel-.001):f;
  return cues?.findLast(([start])=>phase>=start)?.[1]??section.replace(/\s+\d+f.*$/i,'');
}

function drawDiagramCue(state){
  const title=diagramCue(state);
  ctx.save();
  ctx.font='700 20px '+font;
  const width=Math.min(242,ctx.measureText(title).width+32);
  ctx.beginPath();ctx.roundRect(14,12,width,33,4);
  ctx.fillStyle='#ffffffeb';ctx.fill();
  ctx.strokeStyle='#bac4ce';ctx.lineWidth=1;ctx.stroke();
  const event=state.contact?state.contact.current.size:
    state.counter?state.counter.hit:Boolean(state.form?.active);
  const accent=event?swift.hit:state.swapped?swift.incoming:'#7b8795';
  ctx.fillStyle=accent;ctx.fillRect(20,21,3,15);
  ctx.fillStyle=swift.ink;ctx.textAlign='left';ctx.textBaseline='middle';
  ctx.fillText(title,29,28,width-23);
  ctx.restore();
}

function drawBoulderContact(state){
  const {form,attack,f}=state;
  if(!form?.active||attack?.type!=='boulder')return;
  const age=f-form.latest;
  if(age<0||age>=7)return;
  const [x,y]=screen(form.center);
  ctx.save();
  ctx.globalAlpha=1-ease(age/7);
  if(form.type==='cube'){
    const r=10+age*2.1;
    polygon([[x-r,y],[x,y-r*.65],[x+r,y],[x,y+r*.65]],'#fff5e5','#62304c',2);
    circle(x,y,2.8,'#fff',null);
  }else{
    const range=form.radius*meter;
    const front=range*(.44+.53*ease((age+1)/6));
    circle(x,y,front,null,'#fff7e9',6.6);
    circle(x,y,front,null,'#9f244f',2.6);
    circle(x,y,front*.66,null,'#d75177',1.55);
    effectOrb([x,y],range*.22,.67);
  }
  ctx.restore();
}

function drawActionDetails(state,pose){
  const {p,f,target,actor,counter}=state;
  if(counter?.part==='catch'||counter?.part==='compress'){
    const [x,y]=screen(target);
    const reach=(target.r+1.1)*meter;
    const radius=reach*(counter.part==='catch'?ease((f+2)/13):1-.46*ease((f-12)/6));
    ctx.save();
    ctx.setLineDash([3,5]);
    circle(x,y,radius*.74,null,'#9d597c',1.15);
    ctx.restore();
  }
  if(p.page===18&&f>=25&&f<27){
    const [x,y]=screen(target);
    const size=7+f-25;
    polygon([[x-size,y],[x,y-size],[x+size,y],[x,y+size]],'#fff7eb','#872b52',1.4);
  }
  if(p.page===18&&f>=69&&f<74){
    ctx.save();ctx.globalAlpha=1-ease((f-69)/5);
    circle(...screen(actor),actorRadius*meter+5+(f-69),null,'#77818c',1.4);
    ctx.restore();
  }
  if(p.move==='blinkExpiry'&&f>=15&&f<35&&pose?.blade){
    const grip=screen(pose.blade.perimeter[0]);
    effectOrb(grip,9,Math.sin(Math.PI*(f-15)/20)*.77);
  }
}

function drawBlinkAttack({blink,f}){
  if(!blink)return;
  const {projectile,success,contact,from,to}=blink;
  const hostile='#9c5926';
  if(projectile){
    const launch=screen(projectile.launch),end=screen(projectile.center);
    const start=[mix(launch[0],end[0],.58),mix(launch[1],end[1],.58)];
    line([start,end],'#b973356b',8);
    arrowPath([start,end],hostile,2.4);
    circle(...end,projectile.radius*meter,'#f1b666c9',hostile,2.3);
    circle(...end,3.7,'#fff0dc',hostile,1.1);
  }
  if(!success)return;
  const age=f-contact, base=screen(from), rear=screen(to);
  if(age<19){
    const alpha=1-ease(age/19);
    ctx.save();
    ctx.globalAlpha=alpha;
    circle(...base,actorRadius*meter+5+age,null,hostile,2.4);
    circle(...rear,actorRadius*meter+5+age,null,swift.ako,2.4);
    ctx.restore();
    label('공격 접촉 위치',base[0],base[1]+45,hostile,13);
    label('적 배후 재출현',rear[0],rear[1]+48,swift.ako,13);
  }
}

function drawBlinkFacing(actor,attacker){
  const [x,y]=screen(actor),[tx,ty]=screen(attacker);
  const distance=Math.hypot(tx-x,ty-y);
  const start=(actorRadius+.12)*meter,end=distance-(attacker.r+.13)*meter;
  if(end<=start+10)return;
  const along=length=>[x+(tx-x)*length/distance,y+(ty-y)*length/distance];
  line([along(start),along(end)],swift.aim,1.85,[5,4]);
  arrowPath([along(start),along(start+Math.min(19,end-start))],swift.aim,2.7);
}

function actorOnField(state){
  return !state.akoHidden&&!(state.p.move==='outro'&&state.done)&&(blinkStaging(state)?.bodyOpacity??1)>0;
}
function drawBlinkFog(state){
  for(const {point,kind,opacity,size,phase} of blinkStaging(state)?.fog??[]){
    const [x,y]=screen(point);
    const radius=size*meter*.50;
    ctx.save();
    ctx.globalAlpha=opacity;
    for(const [dx,dy,scale] of [[0,0,.82],[-.29,-.22,.54],[.30,-.23,.63],[-.24,.24,.51],[.27,.20,.48]]){
      const ax=x+radius*(dx+.06*phase), ay=y+radius*(dy-.11*phase);
      const gradient=ctx.createRadialGradient(ax,ay,0,ax,ay,radius*scale);
      gradient.addColorStop(0,kind==='departure'?'#9d385fd0':'#a63261ea');
      gradient.addColorStop(.53,'#c64975a2');
      gradient.addColorStop(1,'#d88ba500');
      circle(ax,ay,radius*scale,gradient);
    }
    ctx.restore();
  }
}
function drawHeightMiss({form,heightMisses}){
  if(!heightMisses.length)return;
  const enemy=heightMisses[0];
  const distance=Math.hypot(enemy.x-form.center.x,enemy.z-form.center.z);
  const radius=form.radius, low=enemy.y??0;
  const scale=Math.min(60/(Math.max(form.altitude+radius,low+enemy.h)+.1),126/(radius+distance+enemy.r));
  const x=45+radius*scale, floor=340, enemyX=x+distance*scale;
  ctx.fillStyle='#fffffff5';ctx.fillRect(14,230,214,119);
  ctx.strokeStyle='#bac4ce';ctx.lineWidth=1;ctx.strokeRect(14,230,214,119);
  label(enemy.id+' · 옆면',121,244,swift.ink,16);
  label('높이 차이로 빗나감',121,263,swift.past,16);
  line([[24,floor],[218,floor]],'#a1aab2',1);
  circle(x,floor-form.altitude*scale,radius*scale,'#fae6eb','#a04968',1.5);
  ctx.strokeStyle=swift.past;ctx.lineWidth=2;
  ctx.strokeRect(enemyX-enemy.r*scale,floor-(low+enemy.h)*scale,2*enemy.r*scale,enemy.h*scale);
  label(enemy.id,enemyX,floor-(low+enemy.h)*scale-8,swift.past);
}

function drawDiagram(state,pose,trails=[]){
  const {p,actor,target,incoming,enemies,form,contact,swapped,done}=state;
  const impactPulse=attackPulse(state);
  if(p.move==='blinkSuccess'&&!route.blinkChain)meter=Math.min(30,560/(Math.abs(target.z)+1));
  ctx.setTransform(2,0,0,2,0,0);ctx.fillStyle='#fafbfc';ctx.fillRect(0,0,840,360);
  const cell=meter*2;
  for(let x=plotX%cell;x<840;x+=cell)line([[x,0],[x,360]],x===plotX?'#aab3bf':'#cbd2db',x===plotX?1.2:1);
  for(let y=plotY%cell;y<360;y+=cell)line([[0,y],[840,y]],y===plotY?'#aab3bf':'#cbd2db',y===plotY?1.2:1);
  if(state.bomb?.formed){
    const center=screen(state.bomb),size=state.bomb.radius*meter;
    circle(...center,size,'#ad60832c','#8a5470',1.5);
    effectOrb(center,size*.90,.76);
    drawBombSwirl(state.bomb,state.f);
  }
  if(!state.blink?.success)drawMovement(state);
  drawBlinkFog(state);
  drawBlinkAttack(state);
  if(state.counter?.part==='catch'||state.counter?.part==='compress'){
    const scale=state.counter.part==='compress'?1-.46*ease((state.f-12)/6):ease((state.f+2)/13);
    circle(...screen(target),(target.r+1.1)*meter*scale,'#edb5c742',swift.hit,1.7);
  }
  if(state.counter?.part==='rupture')circle(...screen(target),target.r*meter+5,'#edb5c755',swift.hit,3);
  if(state.boulder){
    const [x,y]=screen(state.boulder),size=meter*1.34*(state.boulder.formation??1);
    const points=Array.from({length:7},(_,i)=>{
      const angle=i*Math.PI*2/7+state.f*.043;
      const r=size*(.82+(i%3)*.09);
      return [x+Math.cos(angle)*r,y+Math.sin(angle)*r];
    });
    polygon(points,'#9e657d8f','#74435f',1.8);
    line([points[1],[x,y],points[3],points[5],[x,y]],'#f5c7d7bb',1.4);
  }
  if(form?.active&&form.type!=='target')drawHitbox(state,impactPulse);
  drawStrikeTrails(state,trails);
  drawImpacts(visibleImpacts,state);
  drawBoulderContact(state);
  if(p.move==='liberation'&&state.f>=110&&state.f<150){
    const age=state.f-110;
    effectOrb(screen(actor),meter*(.48+1.06*ease(age/22)),.66*(1-ease((age-27)/13)));
  }
  if(!form?.active&&(!done||swapped)&&!['outro','heading','blinkWait','blinkExpiry','liberation'].includes(p.move)&&p.page!==32){
    if(p.move!=='beam'||state.f<p.attacks[0].frame){
      const distance=Math.hypot(target.x-actor.x,target.z-actor.z);
      const aim=p.move==='beam'?{x:actor.x+distance*Math.sin(actor.yaw),z:actor.z+distance*Math.cos(actor.yaw)}:target;
      line([screen(actor),screen(aim)],swift.aim,1.55,[5,5]);
    }
  }
  const blinkAttacker=state.blink?.attacker??(p.move==='blinkSuccess'?target:null);
  if(state.blink?.success||p.move==='blinkSuccess')drawBlinkFacing(actor,blinkAttacker);
  const showingHit=state.counter?state.counter.hit:Boolean(form?.active);
  const highlighted=visibleHitEnemies(state);
  const contacts=p.move==='beam'?contact.first:null;
  const twoQuickHits=quickTripleHit(state);
  for(const e of enemies){
    const hit=highlighted.has(e.id);
    const past=contact?.past.has(e.id);
    const contactFrame=contacts?.get(e.id);
    const age=state.f-(contactFrame??form?.latest);
    const pulse=contacts?(contactFrame===undefined?0:1-ease(age/4)):impactPulse;
    const showMiss=showingHit&&(state.counter?state.counter.active:form?.active);
    const name=hit?e.id+' ✓':past?e.id+' ○':showMiss?e.id+' ×':e.id;
    if(past){
      ctx.save();ctx.setLineDash([3,3]);
      circle(...screen(e),e.r*meter+3,null,swift.past,1.6);ctx.restore();
    }
    if(hit&&pulse>.02){
      const [x,y]=screen(e);
      const contact=contacts||twoQuickHits;
      const radius=e.r*meter+(contact?4.5+Math.max(0,age)*2.5:3.1);
      ctx.save();ctx.globalAlpha=(contact ? .82 : .75)*pulse;
      circle(x,y,radius,null,'#9e2248',contact?2.6:1.65);
      ctx.restore();
    }
    const isAttacker=e.id===blinkAttacker?.id;
    pawn(isAttacker?{...e,yaw:blinkAttacker.yaw}:e,hit?swift.hit:past?swift.past:swift.idle,
      isAttacker?name+' 공격자':name,{above:true,heading:isAttacker,impact:hit?pulse*.58:0});
  }
  if(p.move==='liberation'&&!done){
    ctx.fillStyle='#4a4b5012';ctx.fillRect(0,0,840,360);
  }
  if(actorOnField(state)){
    ctx.save();
    ctx.globalAlpha=state.outroAlpha*(blinkStaging(state)?.bodyOpacity??1);
    const ranged=state.ranged;
    const charging=ranged&&state.f>=ranged.start+7&&state.f<ranged.attack.frame;
    const released=form?.hand&&state.f-form.latest<3;
    const activeHand=charging?ranged.hand:released?form.hand:undefined;
    pawn({...actor,r:actorRadius},swift.ako,'아코',{heading:true,pose,activeHand});
    ctx.restore();
  }
  drawActionDetails(state,pose);
  if(state.entrySupport||swapped&&(state.swapAge>=3||p.move==='outro')){
    const verina=state.pilot==='verina';
    const color=verina?'#657d36':swift.incoming;
    const age=state.entrySupport?state.f:state.swapAge-(p.move==='outro'?0:3);
    if(age<8){
      ctx.save();
      ctx.globalAlpha=.65*(1-ease(age/8));
      circle(...screen(incoming),.38*meter+4+age,color+'12',color,1.6);
      ctx.restore();
    }
    pawn({...incoming,r:.38},color,verina?'벨리나':'산화',{heading:true});
    if(swapped){
      const pos=screen(incoming), r=.38*meter+3;
      ctx.save();ctx.globalAlpha=.62;
      circle(...pos,r,null,color,1.35);
      ctx.restore();
    }
  }
  drawHeightMiss(state);
  drawDiagramCue(state);
}

function syncDiagram(state){
  const {p,actor,incoming,enemies,form,hits,contact,heightMisses,swapped}=state;
  $('hitContactLabel').textContent=contact?'현재 접촉':'판정 범위에 닿은 적';
  $('pastContactLegend').hidden=!contact;
  panel.dataset.contactNow=contact?[...contact.current].join(','):'';
  panel.dataset.contactPast=contact?[...contact.past].join(','):'';
  panel.dataset.heightMisses=heightMisses.map(enemy=>enemy.id).join(',');
  panel.dataset.boulderFormation=state.boulder?.formation??(state.boulder?1:'');
  if(form?.type==='drill'&&form.active){
    const {center,radius,depth}=drillEnvelope(form);
    panel.dataset.drillEnvelope=JSON.stringify({center,radius,depth});
  }else panel.dataset.drillEnvelope='';
  const highlighted=visibleHitEnemies(state);
  panel.dataset.enemyFootprints=JSON.stringify(enemies.map(e=>({
    id:e.id,xy:screen(e),r:e.r*meter,hit:highlighted.has(e.id),
    past:Boolean(contact?.past.has(e.id)),
  })));
  panel.dataset.projection=JSON.stringify({x:plotX,y:plotY,meter});
  panel.dataset.cue=diagramCue(state);
  canvas.setAttribute('aria-label','탑뷰 · '+panel.dataset.cue);
  panel.dataset.blinkContact=state.blink?.contact??'';
  panel.dataset.blinkSuccess=String(Boolean(state.blink?.success));
  panel.dataset.blinkAttacker=state.blink?.attacker.id??'';
  const staging=blinkStaging(state);
  panel.dataset.blinkBodyOpacity=staging?.bodyOpacity.toFixed(3)??'';
  panel.dataset.blinkVisibleFog=staging?.fog.map(item=>item.kind).join(',')??'';
  panel.dataset.enemyProjectile=state.blink?.projectile?JSON.stringify(state.blink.projectile.center):'';
  if(p.move==='blinkWait'){
    if(route.p.page===14)markBlinkOutcome(state);
    query('.legend .aim-line').parentElement.hidden=!state.blink?.success;
  }else if(route.blinkChain){
    query('.legend .aim-line').parentElement.hidden=p.move!=='blinkSuccess';
  }
  panel.dataset.hitPolygon=JSON.stringify(form?.active?
    ringPoints(form.type==='drill'?drillEnvelope(form):form).map(screen):[]);
  const attachedBlink=route.p.page===14||route.blinkChain;
  if(attachedBlink){
    $('blinkHostileLegend').hidden=route.p.page!==14&&!state.prelude&&!state.blink?.projectile;
    panel.dataset.blinkChainFrame=Math.floor(state.chainFrame??state.f);
    panel.dataset.blinkLocalFrame=state.prelude?'':Math.floor(state.f);
    panel.dataset.blinkChainPhase=blinkChainPhase(state);
  }
  Object.assign(panel.dataset,{
    page:route.p.page,frame:Math.floor(state.cycleFrame??state.f),mode:route.mode.id,
    hitStarted:String(Boolean(form)),hitOn:String(state.counter?state.counter.hit:Boolean(form?.active)),
    hitboxDepth:form?.depth??'',hitboxWidth:form?.width??'',hitboxHeight:form?.height??'',
    hitboxKind:form?.type??'',latestHit:form?.latest??'',
    launchHand:form?.active?form.hand??'':'',
    launchX:form?.active&&form.launch?form.launch.x.toFixed(4):'',
    launchZ:form?.active&&form.launch?form.launch.z.toFixed(4):'',
    casterX:actor.x.toFixed(4),casterZ:actor.z.toFixed(4),
    incomingX:incoming.x.toFixed(4),incomingZ:incoming.z.toFixed(4),
    aimDegrees:(actor.yaw*180/Math.PI).toFixed(3),
    hitEnemies:[...hits].join(','),missedEnemies:form?enemies.filter(e=>!hits.has(e.id)).map(e=>e.id).join(','):'',
    control:swapped?'incoming':'ako',cut:String(state.cut),actorVisible:String(actorOnField(state)),
  });
}

return {
  setPage(page){
  meter=({8:25,14:30,15:30,16:30,18:30,19:38,20:30,23:32,24:30,25:32,26:30,27:28,28:26,29:30,30:28,31:29,32:20})[page]??36;
  plotX=({8:165,18:234,19:141,20:340,22:278,28:280,32:386,33:312})[page]??250;

  },
  cue:diagramCue,
  present(packet,{state,pose,trails,impacts,interpolating}){
    route=packet.route;
    visibleImpacts=impacts;
    drawDiagram(state,pose,trails);
    if(!interpolating)syncDiagram(packet.state);
  }
};
}
