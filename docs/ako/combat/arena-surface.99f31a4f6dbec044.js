import { registration, workerURL, assetPath } from '/common/document-resources.2b33799fa6e1773d.js';
import {reportSerial} from '/docs/ako/combat/driver.59800a8fe9f92b25.js';
import {hasAsset,requestBytes} from '/common/byte-store.d5644cbf355a58d0.js';
import {makeLabels,placeLabels} from '/docs/ako/runtime/enemy-labels.5e53ce9f552f758b.js';
import {partyFrame} from '/docs/ako/combat/party-view.44cf5cf17b2cddc2.js';

let inline=false;
export const supported=()=>!inline&&typeof Worker==='function'&&typeof OffscreenCanvas==='function'
  &&typeof HTMLCanvasElement.prototype.transferControlToOffscreen==='function'&&/^https?:$/.test(location.protocol);

function bounds(canvas){
  const width=canvas.clientWidth||1132,height=canvas.clientHeight||595;
  const scale=Math.min(devicePixelRatio,1280/width,780/height);
  return [Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale))];
}

// The DOM thread owns inputs, the fixed combat clock, common byte store and HUD.
// The renderer owns its context, poses and effects. Never transfer controls,
// images from the reader or its mutable model instance to the combat worker.
function background(canvas,data,current,fatal,phase){
  const worker=new Worker(workerURL('/docs/ako/combat/arena-worker.47f3a536617a4e28.js',import.meta.url),{type:'module',name:'ako-combat'});
  const controller=new AbortController(),{signal}=controller;
  const valid=()=>!signal.aborted&&current();
  let resolve,reject,waiting=true,pending,labels,lastSize,epoch=0,seq=0,painted=0,inFlight=0,job;
  const ready=new Promise((ok,no)=>{resolve=ok;reject=no});
  const observers=[],waitingFor=[];
  let foreground=false,settleTimer,deferred=false;
  const watchdog=()=>setTimeout(()=>fail(Error('Combat worker startup timed out')),90000);
  function focus(near){
    foreground=near;
    if(!deferred)return;
    clearTimeout(settleTimer);
    if(!foreground)return;
    settleTimer=setTimeout(()=>{
      if(!valid()||!deferred||!foreground)return;
      const rect=canvas.getBoundingClientRect();
      // Do not compile synchronously for a sliver of the next sheet.
      const width=Math.min(rect.width,innerWidth),height=Math.min(rect.height,innerHeight);
      if(!width||!height||Math.min(rect.right,innerWidth)-Math.max(0,rect.left)<width*.45
        ||Math.min(rect.bottom,innerHeight)-Math.max(0,rect.top)<height*.45)return;
      deferred=false;job=watchdog();worker.postMessage({op:'resume'});
    },1700);
  }
  const onScroll=()=>{if(deferred&&foreground)focus(true)};
  for(const name of ['scroll','resize','scrollend'])window.addEventListener(name,onScroll,{passive:true,capture:true,signal});
  function dispose(){
    if(signal.aborted)return;
    controller.abort();clearTimeout(job);clearTimeout(settleTimer);worker.terminate();labels?.remove();
    for(const wait of waitingFor)wait.end(false);
    waitingFor.length=0;
    if(waiting)resolve(null);
  }
  function fail(error,fallback=false){
    if(!valid())return;
    if(fallback)inline=true;
    if(waiting)reject(error);else fatal(error);
    dispose();
  }
  function flush(){
    if(!pending||inFlight>=2||!valid())return;
    const task=pending;pending=null;
    worker.postMessage({...task,op:'frame',observations:observers.splice(0)});
    ++inFlight;
  }
  const surface={
    lease:{party:null,sample(s){this.party=partyFrame(s)},dispose(){}},
    observe(s){if(s.events.some(e=>e.type==='strike'))observers.push({tick:s.tick,events:s.events.filter(e=>e.type==='strike')})},
    render(s){pending={s,seq:++seq,epoch};flush()},
    committed(){
      if(painted>=seq)return Promise.resolve(true);
      return new Promise(end=>waitingFor.push({end,seq,epoch}));
    },
    resize(){
      if(!valid())return;
      const size=bounds(canvas);
      if(lastSize&&size[0]===lastSize[0]&&size[1]===lastSize[1])return;
      lastSize=size;worker.postMessage({op:'size',size,epoch});
    },
    clear(){
      epoch++;pending=null;observers.length=0;
      for(const wait of waitingFor)wait.end(false);
      waitingFor.length=0;
      if(valid())worker.postMessage({op:'clear',epoch});
    },
    dispose
  };
  async function reply(url,port){
    try{
      if(!hasAsset(url))throw Error('Unknown combat resource');
      const blob=await requestBytes(url,{signal,priority:0});
      if(valid())port.postMessage({blob});
    }catch(e){if(valid())port.postMessage({error:{message:e.message,retryAfterMs:e.retryAfterMs}})}
    finally{port.close()}
  }
  worker.onmessage=({data:m,ports})=>{
    if(!valid())return;
    if(m.op==='asset'){void reply(m.url,ports[0]);return}
    if(m.op==='error'){fail(Error(m.message),m.unsupported);return}
    if(m.op==='serial'){reportSerial();return}
    if(m.op==='defer'){clearTimeout(job);deferred=true;focus(foreground);return}
    if(m.op==='phase'){phase(m.name);return}
    if(m.op==='ready'){
      clearTimeout(job);waiting=false;labels=makeLabels(canvas);resolve(surface);
    }else if(m.op==='presented'){
      if(m.seq)inFlight--;
      if(m.epoch===epoch){
        for(const [key,value] of Object.entries(m.props)){
          if(value==null)delete canvas.dataset[key];
          else if(canvas.dataset[key]!==String(value))canvas.dataset[key]=value;
        }
        const width=canvas.clientWidth,height=canvas.clientHeight;
        if(m.labels&&width>0)placeLabels(labels,m.labels,width,height);
        if(m.seq){
          painted=m.seq;
          while(waitingFor.length&&waitingFor[0].seq<=painted)waitingFor.shift().end(true);
        }
      }
      flush();
    }
  };
  worker.onerror=e=>{e.preventDefault();fail(Error(e.message||'Combat worker error'),waiting)};
  worker.onmessageerror=()=>fail(Error('Combat frame not readable'),true);
  try{
    const target=canvas.transferControlToOffscreen();
    lastSize=bounds(canvas);
    worker.postMessage({op:'load',canvas:target,data,size:lastSize,reduced:matchMedia('(prefers-reduced-motion:reduce)').matches},[target]);
    job=watchdog();
  }catch(e){fail(e,true)}
  return {ready,dispose,focus};
}

export function openSurface(canvas,data,current,fatal,phase){
  if(supported()){
    try{
      canvas.dataset.backend='worker';
      return background(canvas,data,current,fatal,phase);
    }catch{inline=true}
  }
  canvas.dataset.backend='inline';
  let closed=false,view;
  const ready=import('/docs/ako/combat/arena-view.efa08ba76ad069d0.js').then(async({loadArena})=>{
    if(!closed&&current())view=await loadArena(canvas,data,()=>!closed&&current(),phase);
    return view;
  });
  return {ready,dispose(){closed=true;view?.dispose()}};
}
