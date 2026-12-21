import {assetResponse,hasAsset} from '../../../ako-01a27a39/assets/portfolio-index/byte-store.js';
import {cycleReadiness} from '../../../ako-01a27a39/assets/portfolio-index/ako-order.js';

const endpoint=new URL('../../../ako-01a27d3e/ako-visualization/runtime/cycle-worker.js',import.meta.url);
const media=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const serialize=e=>({message:e.message,status:e.status,code:e.code,retryAfterMs:e.retryAfterMs});
function makeChannel(shared,kind){
  const thread=shared?new SharedWorker(endpoint,{name:'ako-cycle-ako-01a27d3e',type:'module'}):
    new Worker(endpoint,{name:'ako-cycle-ako-01a27d3e',type:'module'});
  const port=thread.port??thread;
  const inputs=new AbortController();
  let movingUntil=0,lastInput=0;
  const motion=event=>{
    const now=performance.now();
    if(event.type!=='scroll')lastInput=now;
    movingUntil=now+120;
  };
  for(const type of ['wheel','touchstart','touchmove','scroll'])
    window.addEventListener(type,motion,{passive:true,capture:true,signal:inputs.signal});
  let frameId=0;
  const lane={port,shared,kind,nextFrameId:()=>++frameId,send(m){if(!lane.closed)port.postMessage(m);},
    close(){
      if(lane.closed)return;
      lane.send({op:'close'});
      inputs.abort();
      lane.closed=true;
      lane.message=undefined;
      port.close?.();thread.terminate?.();
    }};
  thread.onerror=e=>{
    e.preventDefault?.();
    if(!lane.closed){lane.failed=true;lane.message?.({op:'unsupported',message:e.message||'Worker load'});}
  };
  port.onmessage=async({data:m,ports})=>{
    if(m.op==='turn'){
      const reply=ports[0];
      const resume=()=>{reply.postMessage(1);reply.close();};
      const requested=performance.now();
      const wait=()=>{
        if(inputs.signal.aborted){reply.close();return;}
        const now=performance.now();
        // Prefer quiet time. Continuous inertial scroll must not starve
        // a worker through the entire approach to the first live page.
        if(!document.hidden&&now>=movingUntil)resume();
        else if(!document.hidden&&now-requested>150&&now-lastInput>=64)
          requestAnimationFrame(()=>{if(inputs.signal.aborted)reply.close();else if(document.hidden||performance.now()-lastInput<64)wait();else resume();});
        else setTimeout(wait,24);
      };
      wait();
      return;
    }
    if(m.op==='asset'){
      const reply=ports[0];
      try{
        if(!hasAsset(m.url))throw Error('Unregistered resource');
        const blob=await (await assetResponse(m.url,{signal:inputs.signal,priority:kind==='index'?2:1})).blob();
        reply.postMessage({blob});
      }catch(error){reply.postMessage({error:serialize(error)});}
      finally{reply.close();}
      return;
    }
    if(lane.closed){m.bitmap?.close();return;}
    if(m.op==='unsupported')lane.failed=true;
    if(m.op==='retire'){lane.close();return;}
    if(lane.message)lane.message(m);
    else m.bitmap?.close();
  };
  lane.send({op:'hello',kind,dpr:devicePixelRatio,reduced:media?.matches});
  return lane;
}

let waiting;
let parked;
let noShared=false;
const sharedPossible=()=>!noShared&&typeof SharedWorker==='function';
function open(){
  if(sharedPossible()){
    try{return makeChannel(true,'reader');}catch{noShared=true;}
  }
  return makeChannel(false,'reader');
}
const supported=typeof Worker==='function'&&typeof OffscreenCanvas==='function'&&
  typeof createImageBitmap==='function'&&typeof OffscreenCanvas.prototype.transferToImageBitmap==='function'
  &&/^https?:$/.test(location.protocol);
export const cycleWorkers={
  supported,
  body(){
    if(waiting||!supported)return;
    try{waiting=open();waiting.send({op:'body'});}catch{this.cancel();}
  },
  prime(){waiting?.send({op:'prime'});},
  cancel(){waiting?.close();waiting=null;parked?.close();parked=null;},
  park(lane){
    lane.message=undefined;
    if(lane.failed||lane.closed){lane.close();return;}
    parked?.close();
    lane.send({op:'park'});
    parked=lane;
  },
  take(){
    if(waiting?.failed||waiting?.closed){noShared=true;this.cancel();}
    // A direct jump or a remount can race a just-closed shared port.
    // Join only the primer obtained during the normal approach to page 8.
    if(parked?.failed||parked?.closed){parked.close();parked=null;}
    if(parked){const lane=parked;parked=null;return lane;}
    const lane=waiting??makeChannel(false,'reader');
    waiting=null;
    return lane;
  },
  dedicated(){noShared=true;return makeChannel(false,'reader');}
};

export function indexPrimer(){
  if(!supported||!sharedPossible())return;
  const complete=cycleReadiness();
  let lane;
  function stop(){lane?.close();lane=null;}
  addEventListener('pagehide',stop,{once:true});
  return {
    stop,
    received(path){
      if(path.startsWith('Models/ako-body-')&&!lane){
        try{lane=makeChannel(true,'index');lane.send({op:'body'});}catch{return;}
      }
      if(complete(path))lane?.send({op:'prime'});
    }
  };
}
