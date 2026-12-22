import { registration, workerURL, assetPath } from '/common/document-resources.2b33799fa6e1773d.js';
import {requestBytes,hasAsset} from '/common/byte-store.d5644cbf355a58d0.js';
import {requireFrame} from '/docs/ako/combat/reader-preparation.2526b402c4d0f7d5.js';
import {counterCamera} from '/docs/ako/ako-blink-cues.e1f24f0216c4372a.js';
import {pages} from '/docs/ako/pages-data.32d31cda48213232.js';

export const allowsWorker=()=>typeof Worker==='function'&&typeof OffscreenCanvas==='function'&&
  typeof OffscreenCanvas.prototype.transferToImageBitmap==='function'&&/^https?:$/.test(location.protocol);

function inlineScene(canvas,{current,invalidate,phase,apply}){
  let view,aimMarker,alive=true;
  const valid=()=>alive&&current();
  const lost=e=>{e.preventDefault();if(valid())invalidate()};
  function paint(sample){
    aimMarker(sample.practice);
    view.paint(sample);
    if(view.enemyLabels)view.enemyLabels.hidden=true;
    requireFrame(view);
  }
  return {
    async load(){
      canvas.dataset.backend='inline';
      canvas.addEventListener('webglcontextlost',lost);
      const {buildScene}=await import('/docs/ako/ako-blink-scene.1785aa451d1f8718.js');
      if(!valid())return;
      const built=await buildScene(canvas,valid,c=>view=c,apply,null,phase);
      if(valid())aimMarker=built.aimMarker;
    },
    check:()=>requireFrame(view),
    get camera(){return view?.camera},
    resize(w,h,expanded){
      view.resize(w,h);
      view.camera.zoom=expanded?Math.min(1,Math.max(.54,w/h)):1;
      view.camera.updateProjectionMatrix();
    },
    paint,first:paint,
    replay(sample,target,w,h){
      if(canvas.width!==w||canvas.height!==h)view.resize(w,h);
      paint(sample);
      target.getContext('2d').drawImage(canvas,0,0,w,h);
    },
    dispose(){
      alive=false;
      canvas.removeEventListener('webglcontextlost',lost);
      view?.dispose();
    }
  };
}

// Input and simulation remain on the original clock. A worker prepares the
// 3D scene, and returns only completed frames. Never queue a backlog of poses.
export function launchPractice(canvas,options){
  if(!options.threaded)return inlineScene(canvas,options);
  const {current,phase,invalidate,apply,activateFallback}=options;
  const controller=new AbortController(),{signal}=controller;
  let worker,camera,output,w=160,h=90,seq=0,epoch=0,failed=false,pending,latestTarget;
  let end,reject,timer;
  const frames=new Map();
  const valid=()=>!signal.aborted&&current();
  const watch=()=>new Promise((ok,no)=>{
    end=ok;reject=no;
    timer=setTimeout(()=>failure(Error('Practice initialization timed out')),60000);
  });
  function finish(){
    clearTimeout(timer);
    const done=end;end=reject=null;done?.();
  }
  function dispose(){
    controller.abort();worker?.terminate();
    frames.clear();pending=null;finish();
  }
  function failure(e){
    if(!valid()||failed)return;
    failed=true;
    console.warn('Practice worker',e);
    activateFallback();
    const notify=reject;
    end=null;
    dispose();
    if(notify)notify(e);else invalidate();
  }
  async function reply(url,port){
    try{
      if(!hasAsset(url))throw Error('Unregistered practice resource');
      const blob=await requestBytes(url,{signal,priority:1});
      if(valid())port.postMessage({blob});
    }catch(e){
      if(valid())port.postMessage({error:{message:e.message,retryAfterMs:e.retryAfterMs}});
    }finally{port.close()}
  }
  function flush(){
    if(!valid()||!pending||frames.size>=2)return;
    const {message,dest,version}=pending;
    pending=null;
    frames.set(message.seq,{dest,version});
    worker.postMessage(message);
  }
  function present(m){
    const job=frames.get(m.seq);
    frames.delete(m.seq);
    try{
      if(!job||job.version!==epoch||!valid())return;
      const dest=job.dest;
      if(dest.width!==m.frame.width)dest.width=m.frame.width;
      if(dest.height!==m.frame.height)dest.height=m.frame.height;
      if(dest===canvas&&output)output.transferFromImageBitmap(m.frame);
      else dest.getContext('2d').drawImage(m.frame,0,0);
      if(dest===canvas){
        for(const [key,val]of Object.entries(m.props)){
          if(canvas.dataset[key]!==String(val))canvas.dataset[key]=val;
        }
      }
      finish();
    }finally{m.frame.close();flush()}
  }
  async function load(){
    canvas.dataset.backend='worker';phase('scene');
    const {PerspectiveCamera}=await import('/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js');
    if(!valid())return;
    camera=new PerspectiveCamera(34,w/h,.1,200);
    output=canvas.getContext('bitmaprenderer');
    const built=watch();
    try{
      worker=new Worker(workerURL('/docs/ako/ako-blink-worker.ba719916e87c387d.js',import.meta.url),{type:'module',name:'ako-blink'});
      worker.onmessage=({data:m,ports})=>{
        if(!valid()){m.frame?.close();return}
        try{
          if(m.op==='asset')void reply(m.url,ports[0]);
          if(m.op==='phase')phase(m.name);
          if(m.op==='built')finish();
          if(m.op==='error')failure(Error(m.message));
          if(m.op==='frame')present(m);
        }catch(e){failure(e)}
      };
      worker.onerror=e=>{e.preventDefault();failure(Error(e.message||'Practice worker error'))};
      worker.onmessageerror=()=>failure(Error('Practice frame could not be read'));
      worker.postMessage({op:'init',reduced:matchMedia('(prefers-reduced-motion:reduce)').matches,
        pages:{14:pages[14],15:pages[15],16:pages[16]}});
    }catch(e){failure(e)}
    return built;
  }
  function paint(sample,dest=canvas,width=w,height=h){
    if(!valid())return;
    if(latestTarget!==dest){epoch++;latestTarget=dest}
    let pose=null;
    if(dest===canvas){
      counterCamera({canvas,camera},sample);
      apply(camera,sample.practice);
      pose={position:camera.position.toArray(),orientation:camera.quaternion.toArray()};
    }
    pending={dest,version:epoch,message:{op:'paint',seq:++seq,w:width,h:height,zoom:camera.zoom,state:sample.practice,pose}};
    flush();
  }
  return {load,dispose,paint,replay:paint,get camera(){return camera},
    first(sample){const ready=watch();try{paint(sample)}catch(e){failure(e)}return ready},
    resize(width,height,expanded){
      if(latestTarget&&latestTarget!==canvas){epoch++;pending=null;latestTarget=canvas}
      w=width;h=height;
      camera.aspect=w/h;
      camera.zoom=expanded?Math.min(1,Math.max(.54,w/h)):1;
      camera.updateProjectionMatrix();
    },
    check(){if(!valid()||failed)throw Error('Practice surface unavailable')}
  };
}
