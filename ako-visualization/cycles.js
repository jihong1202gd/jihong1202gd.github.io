import { pages } from './pages-data.js?v=01a21ca5';
import { ease, enemiesAt, frameState, modesFor } from './geometry.js?v=01a2253f';

const chapterNames=['반주','공명 스킬','평타 1–5타','해방 발동','특수공격 1–5타','변주 교대'];
const [entry,skill,basic,liberation,special,exit]=chapterNames.keys();
const modeFor=(page,id='normal')=>modesFor(pages[page]).find(m=>m.id===id)??modesFor(pages[page])[0];
const step=(page,id,duration,label,chapter=basic)=>({page,id,duration,label,chapter});
const short=['1타','2타','3타','4타','5타'];
const cancelAt=(page,attack=-1)=>pages[page].attacks.at(attack).cancel;

function basics(kind,count,finish){
  if(kind==='melee')return short.slice(0,count).map((label,i)=>{
    const page=21+i;
    return step(page,'normal',finish&&i===count-1?pages[page].end:cancelAt(page),label);
  });
  if(count===1)return [step(26,'solo',finish?modeFor(26,'solo').end:cancelAt(26,0),'1타')];
  const result=[step(26,'normal',finish&&count===2?modeFor(26).end:cancelAt(26),'1–2타')];
  if(count>2)result.push(step(27,count===3?'solo':'normal',finish&&count===3?modeFor(27,'solo').end:finish&&count===4?modeFor(27).end:cancelAt(27,count===3?0:-1),count===3?'3타':'3–4타'));
  if(count===5)result.push(step(28,'normal',finish?modeFor(28).end:cancelAt(28),'5타'));
  return result;
}

function rotation(kind){
  return [
    // The rotation continues from the introductory flip's landing.
    step(18,'normal',pages[18].cuts[4],'반주',entry),
    step(19,'normal',cancelAt(19),'공명 스킬',skill),
    ...basics(kind,5,false),
    step(29,'normal',pages[29].end,'해방 발동',liberation),
    step(30,'normal',cancelAt(30),'특수공격 1–2타',special),
    step(31,'normal',cancelAt(31),'특수공격 3–4타',special),
    step(32,'normal',pages[32].end,'특수공격 5타',special),
    step(33,'outro',pages[33].end,'변주 교대',exit),
  ];
}

function chapterRanges(list,full){
  const ranges=[];
  const push=(chapter,start,end,label)=>{
    if(full&&ranges.at(-1)?.chapter===chapter)ranges.at(-1).end=end;
    else ranges.push({chapter,start,end,label:full?chapterNames[chapter]:label});
  };
  for(const item of list)push(item.chapter,item.start,item.start+item.duration,item.label);
  return ranges;
}

function resourceEvents(list){
  const events=[];
  for(const item of list){
    if(item.chapter===liberation)events.push({frame:item.start,reset:true});
    if(item.chapter===entry||item.chapter===skill){
      const firstHit=Array.from({length:item.duration},(_,i)=>i).find(f=>frameState(item.world,item.mode,f).hits.size>0);
      if(firstHit!==undefined)events.push({frame:item.start+firstHit,amount:1});
    }
    if([25,28,32].includes(item.page)){
      const attack=item.base.attacks.at(-1);
      const lastHit=(attack.ticks??[attack.frame]).findLast(f=>frameState(item.world,item.mode,f).hits.size>0);
      if(lastHit!==undefined)events.push({frame:item.start+(item.chapter===special?item.duration:lastHit),amount:1});
    }
  }
  return events;
}

function build(kind,id,raw,title){
  const full=id==='rotation';
  const targetDepth=full?7:kind==='melee'?2.46:6.12;
  let cursor=0, fieldCursor=0, previous=null;
  const fieldEnd=raw.reduce((total,step)=>total+(step.chapter===liberation?0:step.duration),0);
  const fieldOrigin=enemiesAt(pages[raw[0].page],0)[0];
  const field=frame=>enemiesAt(pages[raw[0].page],frame).map(enemy=>({
    ...enemy,x:enemy.x-fieldOrigin.x,z:enemy.z+targetDepth-fieldOrigin.z,
  }));
  const list=raw.map(entry=>{
    const base=pages[entry.page], mode=modeFor(entry.page,entry.id);
    const start=cursor, fieldStart=fieldCursor;
    const world={...base,anchor:previous?.actor,field:local=>field(fieldStart+local),fieldThrough:fieldEnd-fieldStart,
      aimAtGroup:base.move==='beam'};
    const result={...entry,base,mode,start,world,previous};
    const last=frameState(world,mode,entry.duration);
    const gesture=entry.page===32?last:frameState(world,mode,Math.max(0,entry.duration-.001));
    previous={actor:last.actor,gesture};
    cursor+=entry.duration;
    if(base.move!=='liberation')fieldCursor+=entry.duration;
    return result;
  });
  const ranges=chapterRanges(list,full);
  const events=ranges.filter(e=>e.start||full).map(e=>({frame:e.start,kind:'phase',label:e.label,description:e.label}));
  if(full)Object.assign(events.at(-1),{kind:'swap',description:'특수공격 복귀 후 교대. 반주 스킬 타격이 이어짐.'});
  return {id,title,end:cursor,n:0,list,ranges,full,resources:full?resourceEvents(list):null,
    segments:list.flatMap((item,i)=>{
      const last=i===list.length-1;
      const recovery=item.mode.soloEnd??item.base.segments.find(segment=>segment.performance)?.start;
      const action={
        start:item.start,length:item.duration,label:item.label,sourcePage:item.page,sourceEnd:item.duration,
        cancel:!last&&item.base.attacks.some(attack=>attack.cancel===item.duration),
      };
      if(full||!last||!(recovery<item.duration))return [action];
      return [
        {...action,length:recovery,sourceEnd:recovery},
        {...action,start:item.start+recovery,length:item.duration-recovery,label:'복귀 연기',performance:true},
      ];
    }),
    events:events.sort((a,b)=>a.frame-b.frame)};
}

function portrait(member,title,name){
  return {title,image:'assets/portraits/'+member+'.webp',alt:name,portrait:true};
}
export function cyclePage(kind){
  const replays=[
    ...short.map((label,i)=>build(kind,'chain'+(i+1),basics(kind,i+1,true),label+' 후 복귀')),
    build(kind,'rotation',rotation(kind),'출전 사이클'),
  ];
  return {
    page:8,move:'cycle',title:'두 모드가 공유하는 한 번의 출전 사이클',
    sections:chapterNames.map(title=>({title})),
    cuts:[0,0,0,0,0,0],poses:[],events:[],attacks:[],segments:[],replays,
    headers:[],rows:[],
  };
}

function incomingAt(actor,target){
  const side=-2,forward=4/3,yaw=actor.yaw;
  const x=actor.x+Math.cos(yaw)*side+Math.sin(yaw)*forward;
  const z=actor.z+Math.cos(yaw)*forward-Math.sin(yaw)*side;
  return {x,z,y:0,yaw:Math.atan2(target.x-x,target.z-z)};
}
export function cycleAt(mode,frame){
  const episode=mode.list.findLast(s=>s.start<=frame);
  const local=Math.min(episode.duration,frame-episode.start);
  const {base,world,previous}=episode;
  const sample=frameState(world,episode.mode,local);
  const normal={...sample,p:base,cycleFrame:frame,
    cycleCut:mode.ranges.findLast(range=>range.start<=frame).chapter,stepLabel:episode.label};
  if(previous&&local<6){
    normal.poseFrom=previous.gesture;
    normal.poseBlend=ease(local/6);
  }
  if(episode.chapter===entry&&local<15){
    normal.incoming=incomingAt(frameState(world,episode.mode,0).actor,sample.target);
    normal.incomingAction=ease((local+1)/15);
    normal.entrySupport=true;
    normal.akoHidden=local<4;
    if(local<4){normal.swapped=true;normal.swapAge=local+3;normal.pilot='sanhua';}
  }else if(normal.swapped){
    normal.pilot='verina';
    normal.incomingAction=ease((normal.swapAge-3)/13);
  }
  if(mode.resources){
    normal.akoForte=mode.resources.filter(e=>e.frame<=frame).reduce((v,e)=>e.reset?0:Math.min(4,v+e.amount),1);
  }
  return normal;
}

function basicAttackOf(state){
  if(state.cycleCut!==basic)return undefined;
  const page=state.p.page;
  if(page<=25)return page-20;
  if(page===28)return 5;
  const second=state.mode.n===2&&state.f>=state.p.attacks[0].cancel;
  return (page===26?1:3)+Number(second);
}

function matchingRange(mode,frame){
  const state=cycleAt(mode,frame);
  const recovery=mode.segments.find(segment=>segment.performance&&frame>=segment.start);
  if(recovery)return {key:'recovery',start:recovery.start,end:mode.end};
  const attack=basicAttackOf(state);
  if(attack!==undefined){
    const step=mode.list.findLast(item=>item.start<=frame);
    const paired=[26,27].includes(step.page)&&step.mode.n===2;
    const split=paired?step.start+step.base.attacks[0].cancel:step.start;
    const recoveryStart=mode.segments.find(segment=>segment.performance)?.start??mode.end;
    return {
      key:'basic-'+attack,
      start:paired&&frame>=split?split:step.start,
      end:paired&&frame<split?split:Math.min(step.start+step.duration,recoveryStart),
    };
  }
  const range=mode.ranges.findLast(item=>item.start<=frame);
  return {...range,key:'chapter-'+range.chapter};
}

export function cycleModeFrame(from,to,frame){
  if(frame>=from.end)return to.end;
  const source=matchingRange(from,frame);
  for(let start=0;start<to.end;){
    const destination=matchingRange(to,start);
    if(destination.key===source.key){
      const progress=(frame-source.start)/Math.max(1,source.end-source.start);
      // Preserve subframe progress so a paused comparison can return to the same frame.
      const mapped=destination.start+progress*(destination.end-destination.start);
      return Math.min(destination.end-1e-5,mapped);
    }
    start=Math.max(start+1,destination.end);
  }
  return 0;
}

export function cycleStoryboard(mode){
  const clips=[];
  for(let frame=0;frame<=mode.end;frame++){
    const state=cycleAt(mode,frame);
    const chapter=state.cycleCut, source=state.p, cut=state.cut;
    const member=state.akoHidden?state.pilot:undefined;
    const attack=basicAttackOf(state);
    const last=clips.at(-1);
    if(last?.chapter===chapter&&last.source===source&&last.cut===cut&&last.attack===attack&&last.member===member)continue;
    const original=source.sections[cut];

    const step=member?portrait(member,chapterNames[chapter]+' · 산화','산화'):original;
    const title=attack===undefined?step.title:'평타 '+attack+'타 · '+original.title.replace(/\s+\d+f.*$/,'');
    clips.push({frame,chapter,source,cut,attack,member,step:{...step,title},mirrored:source.page===26&&attack%2===0});
  }
  return clips;
}