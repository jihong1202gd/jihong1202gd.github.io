import { pages as sourcePages, portfolioCopy } from './pages-data.js?v=20261203-part4-numbering';
import { actorRadius, boulderFlightFrames, clamp, ease, mix, frameState, modesFor, segmentsFor, ringPoints, drillEnvelope, drillSpiral, visibleHitEnemies, blinkAttackPreview, blinkShotFrame } from './geometry.js?v=01a2253f';
import { StoryboardView } from './storyboard-view.js?v=01a2253f';
import { impactEvents, heldImpacts, impactMarks, impactStyle } from './attack-effects.js?v=01a2253f';

import { cyclePage, cycleAt, cycleModeFrame, cycleStoryboard } from './cycles.js?v=01a22560';


export function mountStoryboard(root,initialPage,shared,go) {
const pages={...sourcePages};
const prefix='visual-'+initialPage+'-';
const identify=(node,id)=>{
  node.dataset.akoRef=id;
  node.id=prefix+id;
  return node;
};
function asset(path){
  const contiRoot='assets/conti/';
  const portraitRoot='assets/portraits/';
  let file=path;
  if(path.startsWith(contiRoot)){
    const image=path.slice(contiRoot.length);
    const folder=image.startsWith('page-19-cut-')?'page-19/':'';
    file='../conti/'+folder+image;
  }else if(path.startsWith(portraitRoot)){
    file='../assets/ako-balance/images/'+path.slice(portraitRoot.length);
  }
  return new URL(file,import.meta.url).href;
}
const roleSelector=selector=>selector.replace(/#([\w-]+)/g,'[data-ako-ref="$1"]');
const cycleKinds=[{id:'melee',title:'근거리'},{id:'ranged',title:'원거리'}];
let cycleKind=cycleKinds[0].id;
pages[8]=cyclePage(cycleKind);

const $=id=>root.querySelector('[data-ako-ref="'+id+'"]');
const query=selector=>root.querySelector(roleSelector(selector));
const all=selector=>[...root.querySelectorAll(roleSelector(selector))];
const panel = $('diagramPanel'), canvas=$('diagram');
let motion=$('motion');
const ctx = canvas.getContext('2d');
const diagramHome=panel.parentElement, diagramDialog=$('diagramDialog'), diagramZoom=$('diagramZoom');
let diagramOpener=diagramZoom;
const gameView=$('gameView'), motionZoom=$('motionZoom');
const imageDialog=$('imageDialog'), largeImage=$('largeImage');
const zoomPrevCut=$('zoomPrevCut'), zoomNextCut=$('zoomNextCut');
let view,active=false,animationFrame;
const font=getComputedStyle(root).fontFamily;
const numbers=Object.keys(pages).map(Number);
const tabs=query('[role=tablist]'), track=query('.time-track'), timeLine=query('.time-line');
const modePanel=$('cycleViews')??panel;
const cutStrip=query('.conti-strip'), cutSequence=query('.cut-sequence'), cycleHits=query('#cycleHits'), cycleSteps=query('#cycleSteps'), cycleReplay=query('#cycleReplay');
const specs=$('specList'), specPreview=$('specPreview');
const branchNavigation=query('.branch-navigation');
const processHead=query('.process-head');
tabs.classList.add('replay-choices');
const sliders=[$('playerScrub'),$('scrub'),$('scrub3d')];

const ui={event:null,p:pages[numbers[0]],mode:null,frame:0,running:false,speed:.25,loop:true,hold:0,modes:[],segments:[]};

function make(tag,cls='',value=''){
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(value)node.textContent=value;
  return node;
}
const motionFallback=make('div','motion-fallback');
const motionNotice=make('p','','3D 동작 화면을 불러올 수 없습니다.');
motionNotice.setAttribute('role','status');
const fallbackDiagram=make('button','', '탑뷰 도표 확대');
fallbackDiagram.type='button';
fallbackDiagram.setAttribute('aria-haspopup','dialog');
fallbackDiagram.setAttribute('aria-controls',diagramDialog.id);
motionFallback.append(motionNotice,fallbackDiagram);
motionFallback.hidden=true;
$('motionStage').append(motionFallback);

const swift = {ako:'#ad4161',incoming:'#3477aa',idle:'#707b88',past:'#765c82',hit:'#ab3553',aim:'#887041',motion:'#842746',ink:'#353b44'};
let meter = 36;
let plotX = 235;
let carryBranch=shared.blinkBranch;
const blinkAttackPath=$('blinkAttackPath');
const liberationDirection=[[{"label":"카메라","text":"정면에서 얼굴과 어깨를 담는 클로즈업"},{"label":"액션","text":"윙크하며 애교를 부리고, 눈 옆으로 작은 하트를 날림"}],[{"label":"카메라","text":"상반신과 촛대를 함께 담도록 빠르게 줌아웃"},{"label":"액션","text":"왼손으로 증폭기를 잡아채며 촛대 둘레에 핏빛 안개가 퍼짐"}],[{"label":"카메라","text":"턴을 따라 우측으로 이동하며 전신과 바닥을 담음"},{"label":"액션","text":"양손으로 촛대를 들고 턴. 쟁반의 피가 넘쳐 바닥에 고임"}],[{"label":"카메라","text":"후면 사선 전신 샷. 아우라를 담고 기본 시점으로 복귀"},{"label":"액션","text":"포효와 함께 핏빛 아우라를 펼치며 “피의 안개”로 전환"}]];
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
  const f=state.cycleFrame??state.f;
  const previous=readFrame(Math.max(0,f-1));
  const distance=Math.hypot(state.actor.x-previous.actor.x,state.actor.z-previous.actor.z);
  if(distance>.001&&actorOnField(previous)){
    const trail=[6,4,2,0].filter(lag=>f>=lag)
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

function actionFrame(state,localFrame){
  return readFrame((state.cycleFrame??state.f)-state.f+localFrame);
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

function drawGeyserJets({center,yaw,age}){
  const jets=[
    {side:-.91,forward:-.42,height:1.12,lean:-9,delay:.05},
    {side:.04,forward:.38,height:1.41,lean:3,delay:0},
    {side:.84,forward:1.02,height:1.07,lean:10,delay:.14},
  ];
  for(const {side,forward,height,lean,delay} of jets){
    const x=center.x+side*Math.cos(yaw)+forward*Math.sin(yaw);
    const z=center.z-side*Math.sin(yaw)+forward*Math.cos(yaw);
    const [px,py]=screen({x,z});
    const rise=.62+.38*ease((age-delay)/.40);
    const lift=height*meter*rise*(1-.20*ease((age-.51)/.49));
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

function drawImpacts(impacts){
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
        if(sourcePage===25)drawGeyserJets(event);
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
  const frames=view?.motionTrace(state,readFrame,start,end,'sword')??[];
  return frames.filter(sample=>sample.frame>=visibleFrom&&sample.frame<=state.f).map(sample=>sample.diagram);
}

function drawRisingSlash(state){
  const {p,f}=state;
  const hit=p.attacks[0].frame;
  const start=hit-8;
  if(f>=hit+7)return;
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
  const strength=1-ease((f-hit)/7);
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
    return f<10?section:f<30?'안개화':'반격 대기';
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
    arrowPath([start,end],hostile,2.4);
    circle(...end,projectile.radius*meter,'#f5ca9690',hostile,2.3);
    circle(...end,3.4,'#fff0dc',hostile,1.1);
  }
  if(!success)return;
  const age=f-contact, base=screen(from), rear=screen(to);
  if(age<15){
    const alpha=1-ease(age/15);
    ctx.save();
    ctx.globalAlpha=alpha;
    circle(...base,actorRadius*meter+5+age,null,hostile,2.4);
    line([base,rear],'#7b8795',1.7,[5,5]);
    circle(...rear,actorRadius*meter+5+age,null,swift.ako,2.4);
    ctx.restore();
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

function mistAt({p,f}){return p.move==='blinkWait'&&f>=10&&f<30;}
function actorOnField(state){
  return !state.akoHidden&&!(state.p.move==='outro'&&state.done)&&!mistAt(state);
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
  if(p.move==='blinkSuccess')meter=Math.min(30,560/(Math.abs(target.z)+1));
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
  drawImpacts(visibleImpacts);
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
    ctx.globalAlpha=state.outroAlpha*(p.move==='blinkWait'&&state.f>=30?(.3+.7*ease((state.f-34)/9)):1);
    const ranged=state.ranged;
    const charging=ranged&&state.f>=ranged.start+7&&state.f<ranged.attack.frame;
    const released=form?.hand&&state.f-form.latest<3;
    const activeHand=charging?ranged.hand:released?form.hand:undefined;
    pawn({...actor,r:actorRadius},swift.ako,'아코',{heading:true,pose,activeHand});
    ctx.restore();
  }
  drawActionDetails(state,pose);
  if(mistAt(state)){
    const [x,y]=screen(actor),spread=ease((state.f-10)/20);
    const radius=meter*(.42+.21*spread);
    circle(x,y,radius,'#e8beca96',swift.ako,1.4);
    circle(x-3,y+2,radius*.65,'#e8beca54','#bc7e96',1);
    label('안개',x,y+radius+11,swift.ako);
  }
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
  panel.dataset.enemyProjectile=state.blink?.projectile?JSON.stringify(state.blink.projectile.center):'';
  if(p.move==='blinkWait'){
    $('expiryLink').hidden=state.f<p.end||state.blink?.success;
    const success=branchNavigation.querySelector('[data-destination="15"]');
    success.hidden=!state.blink?.success;
    branchNavigation.hidden=success.hidden&&$('expiryLink').hidden;
    query('.legend .aim-line').parentElement.hidden=!state.blink?.success;
  }
  panel.dataset.hitPolygon=JSON.stringify(form?.active?
    ringPoints(form.type==='drill'?drillEnvelope(form):form).map(screen):[]);
  Object.assign(panel.dataset,{
    page:ui.p.page,frame:Math.floor(state.cycleFrame??state.f),mode:ui.mode.id,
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
function cutFormat(page){
  return page===29?'cutscene':[30,31,32].includes(page)?'wide':'standard';
}

function cutFigure(cut,index,page,number,mirrored=false){
  const fig=make('figure');
  fig.dataset.cut=index;
  fig.hidden=true;
  if(cut.image){
    const button=make('button','image-button conti-image-field'), image=make('img');
    button.type='button';button.dataset.image=cut.image;
    button.setAttribute('aria-label',cut.title+' 콘티 확대');
    image.src=asset(cut.image);image.alt=cut.alt??cut.title;
    image.classList.toggle('mirrored-cut',mirrored);
    const caption=cut.portrait?cut.alt:[14,16].includes(page)?page+'-'+(number===0?'A':'B'):'콘티 '+String(number+1).padStart(2,'0');
    const identifier=make('span','image-caption',caption);
    const originalCaption=page>=18&&page<=33
      ||[14,15,16].includes(page)&&cut.image.startsWith('assets/conti/page-'+page+'/');
    identifier.classList.toggle('source-caption-alpha',originalCaption);
    identifier.setAttribute('aria-hidden','true');
    const frame=make('span',cut.portrait?'conti-image-frame cycle-portrait':'conti-image-frame');
    frame.append(image,identifier);
    button.append(frame,make('span','zoom-badge','⌕ 확대'));
    button.addEventListener('click',()=>{
      pause();
      syncImageDialog();
      imageDialog.showModal();
    });
    fig.append(button);
  }else{
    const tile=make('div','rule-card');
    tile.append(make('strong','',cut.title));
    if(cut.mark)tile.append(make('span','',cut.mark));
    fig.append(tile);
  }
  return fig;
}

function cutButton(title,index){
  const button=make('button','process-seek',title);
  button.type='button';button.dataset.cutSeek=index;
  button.addEventListener('click',()=>seekCut(index));
  return button;
}

function repeatsPitchCuts(p,mode){
  return p.page===27&&mode.n===2;
}

function pageCutAt(state){
  const {p,mode,f,cut}=state;
  if(p.move==='blinkSuccess'&&mode.follow&&cut>=4)return 2;
  return repeatsPitchCuts(p,mode)&&f>=p.attacks[0].cancel?cut+2:cut;
}

function cutListFor(p,mode){
  const cuts=p.sections;
  if(p.move==='blinkSuccess'){
    return mode.follow?[...cuts.slice(0,2),cuts[mode.follow==='melee'?4:5]]:cuts.slice(0,4);
  }
  return repeatsPitchCuts(p,mode)?[...cuts.slice(0,2),...cuts]:cuts;
}

function addFigures(){
  cutStrip.replaceChildren();
  cutSequence.replaceChildren();
  cycleHits.replaceChildren();
  const {p}=ui;
  cutStrip.dataset.format=cutFormat(p.page);
  for(const key of ['sourcePage','sourceCut','attack'])delete cutStrip.dataset[key];
  $('contiLabel').textContent='콘티';
  cycleHits.hidden=p.move!=='cycle';
  query('.cycle-controls').hidden=p.move!=='cycle';
  if(p.move==='cycle')return;
  ui.pageCuts=cutListFor(p,ui.mode);
  ui.pageCuts.forEach((cut,i)=>{
    cutSequence.append(cutButton(cut.title,i));
    cutStrip.append(cutFigure(cut,i,p.page,i));
  });
}

function framesForCuts(p,mode){
  const starts=new Map();
  for(let f=0;f<=mode.end;f++){
    const cut=pageCutAt(frameState(p,mode,f));
    if(!starts.has(cut))starts.set(cut,f);
  }
  return starts;
}

function planCycleNavigation(p,mode){
  const clips=cycleStoryboard(mode), chapters=new Set(), attacks=new Set();
  ui.cycleClips=clips;
  ui.cutTargets=clips.map(({frame})=>({mode:mode.id,frame}));
  cycleSteps.replaceChildren();
  cycleHits.replaceChildren();
  clips.forEach(({chapter,attack},index)=>{
    if(mode.full&&!chapters.has(chapter)){
      const button=cutButton(p.sections[chapter].title,index);
      button.dataset.chapter=chapter;
      cycleSteps.append(button);
      chapters.add(chapter);
    }
    if(attack!==undefined&&!attacks.has(attack)){
      const button=cutButton(attack+'타',index);
      button.dataset.attack=attack;
      button.setAttribute('aria-label','평타 '+attack+'타로 이동');
      cycleHits.append(button);
      attacks.add(attack);
    }
  });
  if(!mode.full){
    const episode=mode.list.at(-1);
    const recovery=episode.mode.soloEnd??episode.base.segments.find(s=>s.performance)?.start;
    const index=clips.findIndex(clip=>clip.frame>=episode.start+recovery);
    const count=attacks.size;
    cycleSteps.append(cutButton(count===1?'평타 1타':'평타 1–'+count+'타',0));
    if(index>0)cycleSteps.append(cutButton('복귀 연기',index));
  }
}

function planCutNavigation(){
  const {p,mode}=ui;
  delete cutStrip.dataset.activeCut;
  if(p.move==='cycle'){
    planCycleNavigation(p,mode);
    return;
  }
  const starts=framesForCuts(p,mode);
  const fallback=new Map();
  if(mode.branch!==undefined){
    for(const branch of ui.modes.filter(m=>(m.swap!==undefined)===(mode.swap!==undefined))){
      for(const [i,frame] of framesForCuts(p,branch))if(!fallback.has(i))fallback.set(i,{mode:branch.id,frame});
    }
  }
  ui.cutTargets=ui.pageCuts.map((_,i)=>starts.has(i)?{mode:mode.id,frame:starts.get(i)}:fallback.get(i));
  [...cutSequence.children].forEach((button,i)=>{button.disabled=!ui.cutTargets[i];});
}

function showProcessHead(index){
  const {p,mode}=ui;
  const route=ui.cutTargets.map((target,cut)=>({...target,cut}))
    .filter(target=>target.mode===mode.id)
    .sort((a,b)=>a.frame-b.frame);
  const position=route.findIndex(target=>target.cut===index);
  const sequential=position>=0&&route.length>1&&route.every(
    (target,step)=>step===0||target.frame>route[step-1].frame
  );
  const show=![8,14,16].includes(p.page)&&sequential;
  processHead.hidden=!show;
  $('cutIndex').hidden=show;
  if(!show)return;
  const segment=ui.segments.findLast(segment=>segment.start<=route[position].frame);
  const kind=p.page===29?'컷씬':segment?.performance?'연기':'액션';
  processHead.querySelector('.process-no').textContent=position+1;
  processHead.querySelector('.process-kind').textContent=kind;
  processHead.setAttribute('aria-label',kind+' '+(position+1)+' / '+route.length);
}

function seekCut(index){
  const target=ui.cutTargets[index];
  if(!target)return;
  if(target.mode!==ui.mode.id)setMode(target.mode,false,false);
  seek(target.frame);
}

function adjacentCut(direction,imagesOnly=false){
  const index=+cutStrip.dataset.activeCut;
  const clips=ui.p.move==='cycle'?ui.cycleClips:null;
  for(let i=index+direction;i>=0&&i<ui.cutTargets.length;i+=direction){
    if(!ui.cutTargets[i])continue;
    if(!imagesOnly||(clips?clips[i].step:ui.pageCuts[i]).image)return i;
  }
}

function moveCut(direction,imagesOnly=false){
  const index=adjacentCut(direction,imagesOnly);
  if(index!==undefined)seekCut(index);
}

function syncImageDialog(){
  const image=cutStrip.querySelector('figure.active img');
  if(!image){
    if(imageDialog.open)imageDialog.close();
    return;
  }
  const src=image.getAttribute('src');
  if(largeImage.getAttribute('src')!==src)largeImage.src=src;
  largeImage.alt=image.alt;
  largeImage.classList.toggle('mirrored-cut',image.classList.contains('mirrored-cut'));
  const focus=document.activeElement;
  zoomPrevCut.disabled=adjacentCut(-1,true)===undefined;
  zoomNextCut.disabled=adjacentCut(1,true)===undefined;
  if(focus===zoomPrevCut&&zoomPrevCut.disabled)zoomNextCut.focus();
  if(focus===zoomNextCut&&zoomNextCut.disabled)zoomPrevCut.focus();
}

function showCut(index){
  const {p,mode}=ui, clip=p.move==='cycle'?ui.cycleClips[index]:null;
  const step=clip?.step??ui.pageCuts?.[index];
  if(!step)return;
  const source=clip?.source??p;
  const repeated=repeatsPitchCuts(p,mode)&&index>=2;
  const sourceIndex=clip?.cut??(repeated?index-2:index);
  if(clip){
    cutStrip.dataset.format=cutFormat(source.page);
    cutStrip.dataset.sourcePage=source.page;
    cutStrip.dataset.sourceCut=sourceIndex;
    cutStrip.dataset.attack=clip.attack??'';
    cutStrip.replaceChildren(cutFigure(step,index,source.page,sourceIndex,clip.mirrored));
    for(const button of cycleHits.children){
      if(+button.dataset.attack===clip.attack)button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    }
  }
  cutStrip.dataset.activeCut=index;
  for(const fig of cutStrip.children){
    const show=+fig.dataset.cut===index;
    fig.hidden=!show;fig.classList.toggle('active',show);
  }
  const stages=clip?cycleSteps:cutSequence;
  const activeStep=clip?
    [...stages.children].findLast(button=>+button.dataset.cutSeek<=index):stages.children[index];
  for(const button of stages.children){
    const active=button===activeStep;
    if(active)button.setAttribute('aria-current','step');
    else button.removeAttribute('aria-current');
  }
  $('prevCut').disabled=!ui.cutTargets.slice(0,index).some(Boolean);
  $('nextCut').disabled=!ui.cutTargets.slice(index+1).some(Boolean);
  $('cutIndex').value=(index+1)+' / '+ui.cutTargets.length;
  showProcessHead(index);
  $('currentCut').textContent=step.title;
  const captions=portfolioCopy[source.page]?.cuts??[];
  const file=step.image?.split('/').at(-1);
  const byAsset=file?captions.find(c=>c.file===file):null;
  let caption=step.portrait?'':byAsset?.text??(clip?step.caption:undefined)??(captions.length===source.sections.length?captions[sourceIndex]?.text:'');
  const leftPitch=source.page===27&&sourceIndex<2&&(clip?clip.attack===4:repeated);
  if(caption&&(clip?.mirrored||leftPitch))caption=caption.replaceAll('오른손','왼손');
  const hasDirection=[29,30,31,32].includes(p.page);
  $('currentCutCopy').textContent=hasDirection?'':caption??'';
  $('currentCutCopy').hidden=hasDirection||!caption;
  if(hasDirection)showDirection(index,caption);
  if(imageDialog.open)syncImageDialog();
}

function intentSection(label,items,{cueLabels=false}={}){
  const section=make('section','intent-section');
  const body=make('div','intent-items');
  const classification=['전투 기획','캐릭터 기획','컷씬 연출','콘티 연출'].includes(label);
  if(label)section.append(make('h3',classification?'classification-label':'',label));
  else section.classList.add('intent-section-wide');
  section.append(body);
  for(const item of items){
    if(cueLabels&&item.label){
      const cue=make('div','intent-cue');
      cue.append(make('span','intent-cue-label',item.label),make('p','',item.text));
      body.append(cue);
    }else body.append(make('p','',item.text));
  }
  return section;
}

function showDirection(index,caption){
  const {p}=ui,wrapper=query('.intent-copy');
  const isCutscene=p.page===29;
  const last=p.page===32&&index===p.sections.length-1;
  const label=last?p.sections[index-1].title:p.sections[index].title;
  const text=last?portfolioCopy[p.page].cuts[index-1].text:caption;
  const items=isCutscene?liberationDirection[index]:text?[{label,text}]:[];
  wrapper.replaceChildren(...(items?.length?[intentSection(isCutscene?'컷씬 연출':'콘티 연출',items,{cueLabels:isCutscene})]:[]));
  wrapper.hidden=!wrapper.children.length;
}

function addIntent(){
  const wrapper=query('.intent-copy'), conditions=query('.spec-conditions');
  const groups=portfolioCopy[ui.p.page]?.groups??[];
  const intent=groups.filter(g=>g.label!=='조건');
  const page=ui.p.page;
  $('intentLabel').textContent=page===29?'컷씬 연출':page>=30&&page<=32?'콘티 연출':'기획 의도';
  wrapper.replaceChildren(...intent.map(g=>intentSection(
    ['기획 의도','이 페이지 읽는 법'].includes(g.label)?'':g.label,g.items
  )));
  wrapper.hidden=!wrapper.children.length;
  conditions.replaceChildren(...groups.filter(g=>g.label==='조건').map(g=>intentSection(g.label,
    g.items.map(item=>({...item,text:item.text.replace(/^(조건|연계 예시) /,'')})))));
  conditions.hidden=!conditions.children.length;
}

function blinkSuccessSpecs(p,mode){
  const {frame,cancel}=p.attacks[0];
  const events=eventsFor(p,mode);
  const follow=events.find(event=>event.additional);
  const next=events.findLast(event=>event.kind==='cancel');
  const phase=events.find(event=>event.kind==='phase'&&!event.additional);
  const common={label:'고유 타격',row:null,kind:'hit',values:[frame+'f에 혈액구가 압축·파열하며 한 번 타격합니다.']};
  const branch=mode.follow==='melee'?
    {label:'후속 판정',values:[follow.frame+'f에 올려 베기가 적중합니다. 고유 타격과 별도로 판정합니다.']}:
    mode.follow==='ranged'?
      {label:'후속 발사',values:[follow.frame+'f에 투사체가 발사됩니다. 비행 후 충돌하면 적중합니다.']}:
      {label:'수습 연기',values:[p.rows[0][2]]};
  const timing=follow?
    cancel+'f 반격 연결 · '+next.frame+'f 다음 연계 · '+mode.end+'f 액션 종료':
    cancel+'f 후속 연계 가능 · '+phase.frame+'f 미캔슬 시 고유 동작 종료';
  return [common,{...branch,row:null,kind:'blink-follow'},{label:'연계·종료',row:null,kind:'frame',values:[timing]}];
}

function specRows(){
  const {p,mode}=ui, out=[];
  if(p.move==='blinkSuccess')return blinkSuccessSpecs(p,mode);
  if(p.move==='cycle'){
    if(!mode)return out;
    const steps=mode.ranges.map((e,i)=>({
      label:e.label,values:[e.start+'f–'+e.end+'f'],row:null,kind:'cycle',step:i,
      start:e.start,end:e.end,
    }));
    if(mode.full){
      const leave=mode.ranges.at(-1).start;
      steps.unshift({label:'아코 출전',values:[(leave/60).toFixed(1)+'초 / 14초'],row:null,kind:'cycle-summary'});
      const starts=ui.cycleClips.filter((clip,i,clips)=>clip.attack&&clip.attack!==clips[i-1]?.attack);
      const endOfBasics=mode.ranges.find(range=>range.start===starts[0].frame).end;
      starts.forEach(({attack,frame},i)=>{
        const end=starts[i+1]?.frame??endOfBasics;
        steps.push({label:'평타 '+attack+'타',values:[frame+'f–'+end+'f'],row:null,kind:'cycle',step:i,start:frame,end});
      });
      for(const item of mode.list.filter(({page})=>page>=30&&page<=32)){
        item.base.attacks.forEach((attack,i)=>{
          const number=1+2*(item.page-30)+i;
          const start=item.start+(i?item.base.attacks[i-1].cancel:0);
          const end=item.start+(i===item.base.attacks.length-1?item.duration:attack.cancel);
          steps.push({label:'강화 '+number+'타',values:[start+'f–'+end+'f'],row:null,kind:'cycle',step:number,start,end});
        });
      }
    }
    return steps;
  }
  for(const [rowIndex,row] of p.rows.entries()){
    const multiple=p.rows.length>1;
    if(multiple&&ui.mode?.soloEnd&&rowIndex>0)continue;
    if(multiple)out.push({label:row[0],heading:true,row:rowIndex});
    for(const [col,value] of row.entries()){
      const header=p.headers[col];
      if(header==='타수')continue;
      const label=header.startsWith('프레임')?'프레임':header.includes('유도')?'유도·이동':header.includes('판정')?'공격 판정':header;
      const kind=({'공격 판정':'hit','프레임':'frame','유도·이동':'aim','교대':'swap','캔슬':'cancel'})[label]??'';
      let text=value;
      if(ui.mode?.soloEnd&&kind==='frame'&&!multiple){
        const first=p.attacks[0];
        text='스왑·발사 '+first.frame+'f | 캔슬 '+first.cancel+'f | 액션 '+ui.mode.soloEnd+'f | 전체 '+ui.mode.end+'f';
      }
      const condensed=kind==='frame'?text.split(/(?<=f) (?=미입력|\d+f 연계 예시의)/):[text];
      if(kind==='hit'){
        const frames=p.attacks.slice(0,ui.mode?.n||p.attacks.length).map(a=>{
          if(a.count)return a.frame+'f 동시 '+a.count+'회';
          return (a.ticks??[]).map(frame=>{
            const hit=p.page===28&&p.events.find(event=>event.frame===frame&&event.kind==='hit');
            return hit?hit.label.replace(' · ',' '):frame+'f';
          }).join(' / ');
        });
        if(multiple){if(frames[rowIndex])condensed.push(frames[rowIndex]);}
        else if(frames.some(Boolean))condensed.push(frames.filter(Boolean).join(' · '));
      }
      out.push({label,row:multiple?rowIndex:null,values:condensed,kind});
    }
    if(!multiple&&p.events.some(e=>e.kind==='swap')){
      const events=eventsFor(p,ui.mode);
      const swaps=events.filter(e=>e.kind==='swap'), cancels=events.filter(e=>e.kind==='cancel');
      const both=p.attacks.length===2&&!ui.mode?.soloEnd;
      const swapCopy=both?[swaps.map(e=>e.frame+'f').join(' / ')+'부터 교대해도 해당 타격과 남은 동작이 이어집니다.']:swaps.map(e=>e.description);
      const shortCancel='부터 다음 공격으로 연계할 수 있습니다. 선입력과 연계 구간 입력을 받습니다. 회피는 프레임 제한 없이 가능합니다.';
      out.push({label:'교대',row:null,values:swapCopy,kind:'swap'});
      if(cancels.length)out.push({label:'캔슬',row:null,values:[cancels.map(e=>e.frame+'f').join(' / ')+shortCancel],kind:'cancel'});
    }
  }
  return out;
}
function addSpecs(){
  specs.replaceChildren();
  delete specPreview.dataset.signature;
  for(const row of specRows()){
    const el=make('div',row.heading?'row-label':'');
    if(row.row!==null)el.dataset.row=row.row;
    if(row.heading){
      el.append(make('dt','',row.label),make('dd'));
    }else{
      el.dataset.kind=row.kind;
      if(row.step!==undefined){el.dataset.start=row.start;el.dataset.end=row.end;}
      const value=make('dd');
      for(const datum of row.values)value.append(make('span','datum',datum));
      el.append(make('dt','',row.label),value);
    }
    specs.append(el);
  }
}
function addTabs(){
  tabs.replaceChildren();
  const cycle=ui.p.move==='cycle';
  const single=ui.p.page===29||ui.p.page===33;
  tabs.setAttribute('role',single?'group':'tablist');
  tabs.setAttribute('aria-label',single?'재생 초기화':cycle?'출전 사이클 전투 모드':'판정 재생 방식');
  modePanel.setAttribute('role',single?'group':'tabpanel');
  if(cycle){
    cycleReplay.replaceChildren(...[...ui.modes].sort((a,b)=>Number(b.full)-Number(a.full)).map(mode=>
      new Option(mode.full?mode.title:'평타 '+mode.title,mode.id)));
  }
  const options=cycle?cycleKinds:ui.modes;
  for(const {id,title} of options){
    const label=single?(ui.p.page===29?'컷씬':'교대 후 발동')+' 첫 프레임으로':title;
    const button=make('button',single?'mode-reset':'',label);
    identify(button,(cycle?'cycle-kind-':'mode-')+id);
    button.type='button';
    if(!single)button.setAttribute('role','tab');
    button.setAttribute('aria-controls',modePanel.id);
    button.addEventListener('click',()=>{
      if(cycle)setCycleKind(id);
      else setMode(id,true);
    });
    tabs.append(button);
  }
}
function eventsFor(p,mode){
  return mode?.events??p.events.filter(e=>mode?.n!==1||p.attacks.length!==2||e.frame<=p.attacks[0].cancel);
}
function timelineEvents(){
  const {p,mode}=ui;
  return eventsFor(p,mode).filter(event=>p.move!=='cycle'||event.kind!=='phase').map(event=>
    p.move==='beam'&&event.kind==='hit'?{...event,label:event.frame+'f · 빔 시작'}:event
  );
}
function addTimeline(){
  all('.time-track>.time-segment,.time-track>.time-boundaries').forEach(e=>e.remove());
  timeLine.replaceChildren();
  ui.segments=segmentsFor(ui.p,ui.mode);
  const {end,n}=ui.mode;
  for(const s of ui.segments){
    const segment=make('div','time-segment '+(s.performance?'segment-performance':'segment-action'));
    segment.style.flexBasis=(s.length/end*100)+'%';segment.style.flexShrink='0';
    const width=1668*s.length/end;
    if(width>=24)segment.append(make('span','',s.length+'f'));
    segment.title=s.start+'–'+(s.start+s.length)+'f';
    if(s.label){
      segment.dataset.sourcePage=s.sourcePage;
      segment.dataset.sourceEnd=s.sourceEnd;
      segment.dataset.cancel=String(s.cancel);
      segment.title=s.label+' · '+segment.title+(s.cancel?' · '+s.sourceEnd+'f 캔슬':'');
    }
    track.insertBefore(segment,timeLine);
  }
  const marks=make('div','time-boundaries');
  function addBoundary(f,label,cls){
    const b=make('button','time-boundary '+cls,label);b.type='button';b.dataset.frame=f;b.addEventListener('click',()=>seek(f));
    if(cls==='boundary-action-end')b.style.left=(f/end*100)+'%';
    marks.append(b);
  }
  addBoundary(0,'0f','boundary-start');
  const performance=ui.segments.find(s=>s.performance);
  query('.zone-performance').hidden=!performance;
  if(performance)addBoundary(performance.start,performance.start+'f','boundary-action-end');
  addBoundary(end,end+'f','boundary-full-end');
  track.insertBefore(marks,timeLine);
  const events=timelineEvents();
  const jump=$('timelineJump');
  jump.replaceChildren(new Option('선택',''),...events.map((event,i)=>new Option(
    event.label.startsWith(event.frame+'f')?event.label:event.frame+'f · '+event.label,String(i)
  )));
  $('timelineJumpRow').hidden=!events.length;
  const icons=$('originalFramePins').content;
  for(const e of events.filter(event=>!event.additional)){
    const button=make('button','time-pin pin-'+e.kind);
    button.type='button';
    button.dataset.kind=e.kind;
    button.dataset.frame=e.frame;
    if(e.labelSide)button.dataset.labelSide=e.labelSide;
    button.style.left=(100*e.frame/end)+'%';
    button.title=e.description;
    button.setAttribute('aria-label',e.label);
    const icon=icons.querySelector('[data-pin-icon="'+e.kind+'"]');
    if(icon){
      button.classList.add('has-glyph');
      button.append(icon.cloneNode(true));
      const sameFrame=events.filter(other=>other.frame===e.frame&&!other.additional&&other.kind!=='phase');
      if(sameFrame.length===1){
        button.append(make('span','pin-frame',e.label));
      }else{
        const first=e===sameFrame[0];
        button.dataset.pair=first?'left':'right';
        if(first){
          const kinds=sameFrame.map(other=>other.label.split(' · ').at(-1));
          button.append(make('span','pin-frame',e.frame+'f · '+kinds.join('·')));
        }
      }
    }else{
      button.append(make('span','pin-frame',e.label));
    }
    button.addEventListener('click',()=>seek(e.frame,e.kind));
    timeLine.append(button);
  }
  fitFramePins();
}
function fitFramePins(){
  const lineBox=timeLine.getBoundingClientRect();
  const sideways=document.documentElement.classList.contains('paper-sideways');
  const start=sideways?'top':'left', end=sideways?'bottom':'right';
  const scale=(lineBox[end]-lineBox[start])/timeLine.clientWidth;
  const labels=[...timeLine.querySelectorAll('.has-glyph .pin-frame')];
  for(let i=1;i<labels.length;i++){
    const earlier=labels[i-1], later=labels[i];
    const separated=()=>earlier.getBoundingClientRect()[end]+2*scale<=later.getBoundingClientRect()[start];
    if(separated())continue;
    earlier.textContent=earlier.textContent.replace(' · ','·');
    later.textContent=later.textContent.replace(' · ','·');
    if(separated())continue;
    const shorter=earlier.textContent.length<later.textContent.length?earlier:later;
    const longer=shorter===earlier?later:earlier;
    shorter.textContent=shorter.parentNode.dataset.frame+'f';
    if(!separated())longer.textContent=longer.parentNode.dataset.frame+'f';
  }
}
function resizeMotion(){
  const enlarged=$('view3dDialog').open;
  const surface=enlarged?$('view3dMount'):$('gameView');
  const w=surface.clientWidth,h=surface.clientHeight;
  if(w&&h)view?.resize(w,h);
  if(enlarged){
    const stageWidth=$('motionStage').clientWidth;
    $('gameView').style.setProperty('--hud-scale',w/stageWidth);
  }
}
function setPage(page,record=false,preferredMode){
  if(record){go(page);return;}
  const index=numbers.indexOf(page);
  if(index<0)return;
  ui.p=page===14?{...pages[page],blinkPreview:blinkAttackPreview(blinkAttackPath.value)}:pages[page];
  $('blinkAttackControl').hidden=page!==14;
  $('blinkHostileLegend').hidden=page!==14;
  ui.modes=modesFor(ui.p);ui.frame=0;
  $('intentView').scrollTop=0;
  meter=({8:25,14:30,16:30,18:30,19:38,20:30,23:32,24:30,25:32,26:30,27:28,28:26,29:30,30:28,31:29,32:20})[page]??36;
  plotX=({8:165,18:234,19:141,20:340,22:278,28:280,32:386,33:312})[page]??250;
  $('storyboard').dataset.page=page;
  $('storyboard').dataset.part=page===8?'2':page<17?'3':'4';
  const displayPage=page>=18?page-1:page;
  query('.doc-header span').textContent=(page===8?'PART 02':page<17?'PART 03':'PART 04')+' · '+displayPage;
  query('.kicker').textContent=page===8?
    '한 번의 출전 사이클 · '+cycleKinds.find(kind=>kind.id===cycleKind).title+' 모드':
    page<17?'블러드 블링크':'액션 연속성 명세';
  query('.zone-action').textContent=page===14?'선행 구간':'액션 통제 구간';
  query('.zone-performance').textContent=page===14?'무적 연기 구간':'캐릭터 연기 구간';
  for(const swatch of ['.hit-swatch','.hit-dot'])query('.legend '+swatch).parentElement.hidden=page<17&&![8,15].includes(page)||page===29;
  if(branchNavigation){
    branchNavigation.replaceChildren();
    branchNavigation.hidden=page===14;
    const paths=page===14?[[15,'성공 타격 →'],[16,'만료 연기 →']]:[[14,'대기 연기']];
    for(const [destination,label] of paths){
      const button=make('button','expiry-link',label);
      button.type='button';
      button.dataset.destination=destination;
      button.hidden=page===14;
      if(destination===16)identify(button,'expiryLink');
      button.addEventListener('click',()=>setPage(destination,true));
      branchNavigation.append(button);
    }
  }
  let frozen=$('frozenLegend');
  if(!frozen){frozen=make('span','','전투 시간 정지 · 무적');identify(frozen,'frozenLegend');query('.legend').append(frozen);}
  frozen.hidden=page!==29;
  query('.doc-footer span').textContent=displayPage+' / 32 · ACTION SPECIFICATION';
  query('h1').textContent=ui.p.title;
  $('storyboard').setAttribute('aria-label',ui.p.title);
  let bombLegend=$('bombLegend');
  if(!bombLegend){
    bombLegend=make('span');identify(bombLegend,'bombLegend');
    bombLegend.append(make('i','bomb-swatch'),document.createTextNode('혈액구'));
    query('.legend .hit-swatch').parentElement.before(bombLegend);
  }
  bombLegend.hidden=page!==28;
  const release=query('.legend .aim-line').parentElement;
  query('.legend .next-dot').parentElement.hidden=[12,13,15,16,29].includes(page);
  release.hidden=['outro','heading','blinkWait','blinkExpiry','liberation'].includes(ui.p.move)||page===32;
  view?.resetActors();
  if(page!==15&&page!==27)addFigures();
  addIntent();addTabs();
  const defaultId=page===8?'rotation':ui.modes[page===16?carryBranch:0].id;
  const initial=ui.modes.find(mode=>mode.id===preferredMode)?.id??defaultId;
  setMode(initial,false,false);
}
function setCycleKind(kind){
  if(kind!==cycleKind){
    const previous=ui.mode,frame=ui.frame,wasRunning=ui.running;
    cycleKind=kind;
    pages[8]=cyclePage(kind);
    setPage(8,false,previous.id);
    seek(cycleModeFrame(previous,ui.mode,frame));
    if(wasRunning&&ui.frame<ui.mode.end){
      ui.running=true;
      updatePlaybackControls(playbackFrame(),ui.mode.end);
    }
  }
  $('cycle-kind-'+kind).focus({preventScroll:true});
}

function setMode(id,focus=false,seekSwap=true){
  ui.mode=ui.modes.find(mode=>mode.id===id);
  if(ui.mode.branch!==undefined){
    carryBranch=ui.mode.branch;
    if(focus)shared.blinkBranch=carryBranch;
  }
  const cycle=ui.p.move==='cycle';
  const selectedTab=cycle?'cycle-kind-'+cycleKind:'mode-'+id;
  for(const button of tabs.children){
    const active=button.dataset.akoRef===selectedTab;
    if(button.getAttribute('role')==='tab'){
      button.setAttribute('aria-selected',String(active));
      button.tabIndex=active?0:-1;
    }
    if(focus&&active)button.focus({preventScroll:true});
  }
  modePanel.setAttribute('aria-labelledby',$(selectedTab).id);
  if(cycle)cycleReplay.value=id;
  syncPlaybackPreferences();
  for(const node of sliders)node.max=ui.mode.end;
  if(ui.p.page===15||ui.p.page===27)addFigures();
  planCutNavigation();addSpecs();addTimeline();
  $('specDialog').scrollTop=0;
  const preRoll=ui.mode.swap===undefined?0:Math.max(0,ui.mode.swap-6);
  seek(seekSwap&&ui.mode.swap!==undefined?preRoll:0);
}
function fHasHit(state,frame){return state.f>=frame&&state.hits.size>0;}
function updateHud(state){
  const {swapped,p}=state;
  const pilot=state.pilot??(swapped?'sanhua':'ako');
  const portr=$('hudSwapPortrait'), subject=({ako:'아코',sanhua:'산화',verina:'벨리나'})[pilot], standby=swapped?'아코':'산화';
  const member=swapped?'ako':'sanhua';
  if(portr.dataset.member!==member){
    portr.dataset.member=member;portr.alt='교대 대기 '+standby;
    portr.src=asset(swapped?'assets/portraits/ako-portrait.png':'assets/portraits/sanhua.webp');
  }
  const touch=clamp((state.swapAge+1)/8), show=state.swapAge>=0&&state.swapAge<7&&ui.p.move!=='outro';
  $('hudSwapSlot').style.setProperty('--touch-scale',1+.56*ease(touch));
  $('hudSwapSlot').style.setProperty('--touch-opacity',show?1-touch*touch:0);
  $('gameView').dataset.actor=pilot;
  const supportPortrait=$('supportPortrait');
  if(supportPortrait){
    const src=asset(pilot==='verina'?'assets/portraits/sanhua.webp':'assets/portraits/verina.webp');
    if(supportPortrait.getAttribute('src')!==src)supportPortrait.src=src;
    supportPortrait.alt=pilot==='verina'?'교대 대기 산화':'교대 대기 벨리나';
  }
  const hud=$('mobileHud');
  hud.hidden=p.move==='liberation'&&!state.done;
  const frozen=$('frozenLegend');frozen.hidden=p.move!=='liberation'||state.done;
  hud.dataset.skillActive=String(p.move==='beam'&&!swapped&&state.f<41);
  hud.dataset.stance=String(p.page===20&&state.f>=20);
  const gained=p.page===18&&fHasHit(state,25)||p.move==='beam'&&(state.contact.current.size>0||state.contact.past.size>0)||p.page===32&&state.f>=56&&state.hits.size>0;
  hud.dataset.forte=String(swapped?0:state.akoForte??Number(gained));
  hud.dataset.akoForte=state.akoForte??'';
  hud.setAttribute('aria-label','조작 중 '+subject+' · 교대 대기 '+standby+', 벨리나');
}
function fitSpecPreview(){
  const rows=[...specPreview.children];
  for(const row of rows)row.hidden=false;
  if(!specPreview.clientWidth)return;
  // Mobile paper can rotate the sheet. Fit rows in the sheet's layout coordinates.
  const preview=getComputedStyle(specPreview);
  const capacity=parseFloat(preview.height)-parseFloat(preview.borderTopWidth)-parseFloat(preview.borderBottomWidth);
  const heights=rows.map(row=>parseFloat(getComputedStyle(row).height));
  let used=0;
  rows.forEach((row,index)=>{
    if(index&&used+heights[index]>capacity+.01)row.hidden=true;
    else used+=heights[index];
  });
}

document.fonts.ready.then(fitSpecPreview);

function showSpecPreview(rows,frame,cut){
  const precise=entry=>Number(entry.row.dataset.end)-Number(entry.row.dataset.start);
  const focused=rows.filter(entry=>entry.selected).sort((a,b)=>precise(a)-precise(b));
  const specific=focused.some(({row})=>row.dataset.kind==='cycle')?focused.slice(0,1):focused;
  const related=rows.filter(({row,selected})=>!selected&&['hit','aim','cycle-summary'].includes(row.dataset.kind));
  const keyRow=rows.find(({row})=>ui.p.page===29?
    row.querySelector('dt').textContent==='발동':row.dataset.kind==='hit');
  const beginning=frame===0||frame===Math.max(0,ui.mode.swap-6);
  const priority=beginning&&keyRow?[keyRow]:[];
  const ordered=[...new Set([...priority,...specific,...related,...rows.filter(entry=>!entry.selected)])].slice(0,3);
  const signature=ordered.map(({i,selected})=>i+':'+selected).join('|');
  if(signature!==specPreview.dataset.signature){
    specPreview.replaceChildren(...ordered.map(({row})=>row.cloneNode(true)));
    specPreview.dataset.signature=signature;
    fitSpecPreview();
  }
  specPreview.dataset.frame=frame;
  specPreview.dataset.cut=cut;
}

function readFrame(f){
  const {p,mode}=ui;
  return p.move==='cycle'?cycleAt(mode,f):frameState(p,mode,f);
}

let strikeTrails=[], visibleImpacts=[], impactMode;
const impactCache=new Map();

function collectImpacts(frame,state){
  if(impactMode!==ui.mode){
    impactMode=ui.mode;
    impactCache.clear();
  }
  const visible=heldImpacts(state);
  for(let tick=Math.max(0,frame-9);tick<=frame;tick++){
    if(!impactCache.has(tick)){
      const sample=tick===frame?state:readFrame(tick);
      impactCache.set(tick,impactEvents(sample).map(event=>({...event,sourcePage:sample.p.page})));
    }
    for(const event of impactCache.get(tick)){
      const age=(frame-tick)/impactStyle[event.kind].duration;
      if(age<1)visible.push({...event,tick,age});
    }
  }
  return visible;
}

function paintTopview(state,betweenFrames=false){
  drawDiagram(state,view?.diagramPose(betweenFrames?state:null,state.p.page),strikeTrails);
}

function blinkSpecKind({p,mode,f,counter},eventKind){
  if(counter.part==='rupture')return 'hit';
  if(!mode.follow)return f>=mode.cuts[2]?'blink-follow':'frame';
  if(f>=mode.end||(eventKind==='cancel'&&f>p.attacks[0].cancel))return 'frame';
  return counter.part===mode.follow?'blink-follow':'frame';
}

function render(paintFrame){
  const {mode,p}=ui;
  const f=playbackFrame(),state=readFrame(f);
  visibleImpacts=collectImpacts(f,state);
  view?.paint(state,readFrame,visibleImpacts);
  strikeTrails=view?.diagramTrails()??[];
  const betweenFrames=paintFrame>f;
  paintTopview(betweenFrames?readFrame(paintFrame):state,betweenFrames);
  syncDiagram(state);
  updateHud(state);
  const cut=p.move==='cycle'?ui.cycleClips.findLastIndex(clip=>clip.frame<=f):pageCutAt(state);
  if(+cutStrip.dataset.activeCut!==cut||!cutStrip.querySelector('figure.active'))showCut(cut);
  $('storyboard').dataset.frame=f;
  $('storyboard').dataset.mode=mode.id;
  cutStrip.dataset.frame=f;
  const attackIndex=mode.n>1&&f>=p.attacks[0].cancel?1:0;
  const event=p.attacks[attackIndex];
  const markerKinds=eventsFor(p,mode).filter(e=>e.frame===f).map(e=>e.kind);
  const eventKind=ui.event??['cancel','hit','swap'].find(kind=>markerKinds.includes(kind));
  const hitActive=state.counter?state.counter.hit:state.form?.active;
  const active=p.move==='blinkSuccess'?blinkSpecKind(state,eventKind):
    eventKind??(hitActive?'hit':f>=event?.cancel?'cancel':state.swapped?'swap':'frame');
  const visibleSpecs=[];
  for(const [i,row] of [...specs.children].entries()){
    const matchesAttack=row.dataset.row===undefined||+row.dataset.row===attackIndex;
    const kind=row.dataset.kind;
    const fallback=p.rows.length>1&&['cancel','swap'].includes(active)&&kind==='frame';
    const cycleMatch=f>=+row.dataset.start&&(f<+row.dataset.end||f===mode.end&&f===+row.dataset.end);
    const selected=kind==='cycle'?cycleMatch:matchesAttack&&(kind===active||fallback);
    if(selected)row.setAttribute('aria-current','step');
    else row.removeAttribute('aria-current');
    row.classList.toggle('active',selected);
    row.dataset.currentEvent=selected?active:'';
    row.hidden=kind==='cycle'?!cycleMatch:!matchesAttack;
    if(!row.hidden&&!row.classList.contains('row-label'))visibleSpecs.push({row,i,selected});
  }
  showSpecPreview(visibleSpecs,f,cut);
  const openSpecs=$('specToggle');
  openSpecs.hidden=!specs.querySelector(':scope > div:not([hidden])')&&query('.spec-conditions').hidden;
  const elapsed=(f/mode.end*100)+'%';
  $('frameLabel').value=String(f).padStart(2,'0')+' / '+mode.end+'f';
  $('frame3d').value=$('frameLabel').value;
  for(const slider of sliders)slider.value=f;
  $('playerScrub').style.setProperty('--played',elapsed);$('timeCursor').style.left=elapsed;
  all('.time-track>.time-segment').forEach((el,i)=>{
    const seg=ui.segments[i], on=f>=seg.start&&(f<seg.start+seg.length||i===ui.segments.length-1);
    el.classList.toggle('active',on);el.setAttribute('aria-current',on?'step':'false');
  });
  for(const marker of all('.timeline-area button[data-frame]'))marker.classList.toggle('active',+marker.dataset.frame===f);
  const jumpIndex=eventsFor(p,mode).findIndex(e=>e.frame===f&&(!ui.event||e.kind===ui.event));
  $('timelineJump').value=jumpIndex<0?'':String(jumpIndex);
  query('.spec-content').dataset.frame=f;
  query('.spec-content').dataset.cut=cut;
  $('intentView').dataset.cut=cut;
  track.dataset.frame=f;
  $('prev').disabled=f===0;$('next').disabled=f>=mode.end;
  updatePlaybackControls(f,mode.end);
}
const surfacePlayback = [
  [$('motionPlayback'),'동작 애니메이션'],
  [$('diagramPlayback'),'탑뷰'],
];
function updatePlaybackControls(frame,end){
  const playText=ui.running?'일시정지':frame===end?'다시 재생':frame>0?'계속 재생':'재생';
  const glyph=ui.running?'Ⅱ':'▶';
  // Put resume controls at the edge so a paused impact can still be inspected.
  const position=frame>0&&frame<end?'edge':'center';
  for(const [button,surface] of surfacePlayback){
    button.dataset.playing=String(ui.running);
    button.dataset.position=position;
    button.querySelector('.surface-play-label').textContent=playText;
    button.setAttribute('aria-label',surface+' '+playText);
  }
  $('play').textContent=glyph+' '+(ui.running?'일시정지':'재생');
  $('play').title=playText;
  $('play').setAttribute('aria-label','애니메이션 '+playText);
  $('play3d').textContent=glyph+' '+playText;
}

function playbackFrame(){return Math.floor(ui.frame+1e-6);}
function seek(value,event=null){ui.event=event;ui.frame=clamp(Number(value),0,ui.mode.end);ui.running=false;ui.hold=0;render();}
function pause(){ui.running=false;render();}
function toggle(){
  if(ui.frame>=ui.mode.end){ui.frame=0;ui.hold=0;}
  ui.event=null;ui.running=!ui.running;render();
}
cycleReplay.addEventListener('change',()=>setMode(cycleReplay.value));
blinkAttackPath.addEventListener('change',()=>setPage(14,false,ui.mode.id));
tabs.addEventListener('keydown',e=>{
  if(tabs.getAttribute('role')!=='tablist'||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();
  const buttons=[...tabs.children];
  const i=buttons.findIndex(button=>button.getAttribute('aria-selected')==='true');
  const last=buttons.length-1;
  const next=e.key==='Home'?0:e.key==='End'?last:e.key==='ArrowLeft'?(i+last)%(last+1):(i+1)%(last+1);
  buttons[next]?.click();
});
for(const control of ['play','play3d','motionPlayback','diagramPlayback'])$(control).addEventListener('click',toggle);
$('timelineJump').addEventListener('change',event=>{
  if(event.target.value==='')return;
  const mark=timelineEvents()[Number(event.target.value)];
  if(mark)seek(mark.frame,mark.kind);
});
$('specToggle').addEventListener('click',()=>{
  pause();$('specDialog').showModal();
});
$('specDialog').addEventListener('close',()=>$('specToggle').focus({preventScroll:true}));
const readingGuideToggle=$('readingGuideToggle');
if(readingGuideToggle){
  const readingGuide=$('readingGuideDialog');
  readingGuideToggle.addEventListener('click',()=>{pause();readingGuide.showModal();});
  readingGuide.addEventListener('close',()=>readingGuideToggle.focus({preventScroll:true}));
}
$('prevCut').addEventListener('click',()=>moveCut(-1));
$('nextCut').addEventListener('click',()=>moveCut(1));
zoomPrevCut.addEventListener('click',()=>moveCut(-1,true));
zoomNextCut.addEventListener('click',()=>moveCut(1,true));
imageDialog.addEventListener('keydown',event=>{
  if(event.altKey||event.ctrlKey||event.metaKey||!['ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();
  moveCut(event.key==='ArrowLeft'?-1:1,true);
});
imageDialog.addEventListener('close',()=>{
  cutStrip.querySelector('figure.active .image-button')?.focus({preventScroll:true});
});
for(const nav of [cutSequence,cycleSteps,cycleHits])nav.addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();
  const direction=event.key==='ArrowLeft'?-1:1;
  if(ui.p.move==='cycle'){
    const next=direction<0?event.target.previousElementSibling:event.target.nextElementSibling;
    if(next){seekCut(+next.dataset.cutSeek);next.focus();}
  }else{
    moveCut(direction);
    cutSequence.querySelector('[aria-current="step"]')?.focus();
  }
});
$('reset').addEventListener('click',()=>seek(0));
$('prev').addEventListener('click',()=>seek(playbackFrame()-1));
$('next').addEventListener('click',()=>seek(playbackFrame()+1));
for(const range of sliders){
  range.addEventListener('input',()=>seek(range.value));
  // A range input owns its drag while the common reader handles pan elsewhere.
  range.addEventListener('touchstart',event=>event.stopPropagation(),{passive:true});
}
function syncPlaybackPreferences(){
  ui.speed=shared.speed??(ui.p.move==='cycle'&&ui.mode.full ? .5 : .25);
  ui.loop=shared.loop;
  $('speed').value=String(ui.speed);
  $('loop').checked=ui.loop;
}
$('speed').addEventListener('change',e=>{
  shared.speed=Number(e.target.value);
  syncPlaybackPreferences();
});
$('loop').addEventListener('change',e=>{
  shared.loop=e.target.checked;
  syncPlaybackPreferences();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&ui.running)pause();});
for(const button of all('.dialog-close'))button.addEventListener('click',()=>button.closest('dialog').close());
function openDiagram(opener){
  diagramOpener=opener;
  diagramDialog.showModal();
  diagramDialog.append(panel);
}
diagramZoom.addEventListener('click',()=>openDiagram(diagramZoom));
fallbackDiagram.addEventListener('click',()=>openDiagram(fallbackDiagram));
diagramDialog.addEventListener('close',()=>{
  diagramHome.append(panel);
  diagramOpener.focus({preventScroll:true});
});
motionZoom.addEventListener('click',()=>{
  if(!view)return;
  $('view3dDialog').showModal();$('view3dMount').append($('gameView'));resizeMotion();render();
});
$('view3dDialog').addEventListener('close',()=>{
  $('motionStage').prepend($('gameView'));$('gameView').style.removeProperty('--hud-scale');resizeMotion();render();
});
function resize(){
  if(!active)return;
  resizeMotion();
  fitFramePins();
  render();
}
addEventListener('resize',resize);
document.fonts.ready.then(resize);

function activate(){
  if(ui.p.page===16&&shared.blinkBranch!==carryBranch){
    carryBranch=shared.blinkBranch;
    setPage(16);
  }
  syncPlaybackPreferences();
  if(active)return;
  active=true;
  try{view=new StoryboardView(motion);}
  catch(error){motion.dataset.renderer='unavailable';console.error(error);}
  const motionAvailable=Boolean(view);
  gameView.hidden=!motionAvailable;
  motionZoom.hidden=!motionAvailable;
  motionFallback.hidden=motionAvailable;
  resize();
  last=undefined;
  animationFrame=requestAnimationFrame(clock);
}

function suspend(){
  if(!active)return;
  active=false;
  ui.running=false;
  cancelAnimationFrame(animationFrame);
  if(!view)return;
  const canvas=motion.cloneNode(false);
  view.enemyLabels.remove();
  const geometry=new Set(), materials=new Set();
  view.scene.traverse(object=>{
    if(object.geometry)geometry.add(object.geometry);
    for(const entry of Array.isArray(object.material)?object.material:[object.material]){
      if(entry)materials.add(entry);
    }
  });
  for(const item of geometry)item.dispose();
  for(const item of materials){item.map?.dispose();item.dispose();}
  view.renderer.dispose();
  view.renderer.forceContextLoss();
  motion.replaceWith(canvas);
  motion=canvas;
  view=undefined;
}

setPage(initialPage);
let last, paintedFrame=-1;
function clock(now){
  const dt=last===undefined?0:Math.min(.10,(now-last)/1000);last=now;
  if(ui.running&&!document.hidden){
    if(ui.frame<ui.mode.end){ui.frame=Math.min(ui.mode.end,ui.frame+dt*60*ui.speed);}
    else if(ui.loop){ui.hold+=dt;if(ui.hold>=.65){ui.frame=0;ui.hold=0;}}
    else {ui.running=false;}
    const f=playbackFrame();
    if(f!==paintedFrame||!ui.running){
      paintedFrame=f;
      render(ui.running?ui.frame:undefined);
    }else{
      paintTopview(readFrame(ui.frame),true);
    }
  }else {paintedFrame=-1;}
  if(active)animationFrame=requestAnimationFrame(clock);
}
function handlePlaybackKey(event){
  if(!active)return;
  event.preventDefault();
  if(event.code==='Space')toggle();
  else seek(playbackFrame()+(event.key==='ArrowLeft'?-1:1));
}
return {activate,suspend,handlePlaybackKey,reset(){setPage(initialPage);},pause(){if(ui.running)pause();}};

}
