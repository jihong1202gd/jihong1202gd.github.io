// A single viewer can be passed from an index primer to one reader. Another
// simultaneously active reader gets its own dedicated worker and clock.
import {useBroker} from '../../../ako-01a27a39/ako-visualization/runtime/reader-bytes.js';
import {FrameSource,ImpactHistory,catalog} from '../../../ako-01a27a39/ako-visualization/frame-source.js';
import {renderers} from '../../../ako-01a27a39/ako-visualization/runtime/renderer-provider.js';
import {planForRoute} from '../../../ako-01a27a39/ako-visualization/runtime/route-plan.js';
import {meleeWindows} from '../../../ako-01a27a39/ako-visualization/impact-model.js';

// Three cancels its animation loop on dispose even if paint is event driven.
// Shared workers have no animation clock. A reader always supplies the clock.
if(typeof self.cancelAnimationFrame!=='function'){
  self.requestAnimationFrame=fn=>setTimeout(()=>fn(performance.now()),16);
  self.cancelAnimationFrame=id=>clearTimeout(id);
}
let reader,index,view,active,modules,rig,expiry,adopted=false;
let generation=0,parkTimer;
let resident=null;
const provider={
  acquire({canvas,profile}){
    const recycled=resident?.domElement===canvas?resident:undefined;
    resident=null;
    return renderers.acquire({canvas,profile,recycled,park(renderer){
      if(renderer.getContext().isContextLost())return false;
      renderer.setRenderTarget(null);
      renderer.setScissorTest(false);
      renderer.renderLists.dispose();
      renderer.resetState();
      renderer.autoClear=true;
      resident=renderer;
      return true;
    }});
  }
};
const source=new FrameSource(),history=new ImpactHistory();
const motionPreference={matches:false};
const send=(p,msg,transfer=[])=>p?.postMessage(msg,transfer);
const current=()=>reader||index;
const fail=(e)=>({op:'failed',message:String(e?.message||e),stack:e?.stack,
  code:e?.code,status:e?.status,retryAfterMs:e?.retryAfterMs});

// Requests started by the index may outlive its tab. Transfer unfinished
// reads on adoption. The byte store deduplicates the verified response.
const pendingAssets=new Set();
useBroker(url=>new Promise((resolve,reject)=>{
  let port,timer,ended=false;
  function detach(){
    clearTimeout(timer);
    if(port){port.onmessage=null;port.close();port=null;}
  }
  function complete(error,blob){
    if(ended)return;
    ended=true;
    detach();
    pendingAssets.delete(request);
    if(error)reject(Object.assign(Error(error.message),error));
    else resolve(new Response(blob));
  }
  function request(){
    if(ended)return;
    detach();
    const owner=current();
    if(!owner)return complete(Error('No asset owner'));
    const {port1,port2}=new MessageChannel();
    port=port1;
    timer=setTimeout(()=>{if(port===port1)complete(Error('Window response timeout'));},30000);
    port1.onmessage=({data:{blob,error}})=>{
      if(port!==port1||owner!==current())return;
      complete(error,blob);
    };
    try{send(owner,{op:'asset',url},[port2]);}catch(e){complete(e);}
  }
  pendingAssets.add(request);
  request();
}));

// Give the compositor room while reading. Never tie worker progress to a
// hidden window's animation clock. Frame/timeout races always free the port.
const preparationWaiters=new Set();
async function turn(){
  for(let attempt=0;attempt<2;attempt++){
    const owner=current();
    if(!owner)return;
    const status=await new Promise((resolve,reject)=>{
      const {port1,port2}=new MessageChannel();
      let timer;
      const finish=(value,error)=>{
        clearTimeout(timer);
        preparationWaiters.delete(adopted);
        port1.close();
        if(error)reject(error);else resolve(value);
      };
      const adopted=()=>{if(current()!==owner)finish('adopted');};
      preparationWaiters.add(adopted);
      timer=setTimeout(()=>finish(null,Object.assign(
        Error('Document did not release display preparation'),{code:'preparation-wait'})),30000);
      port1.onmessage=()=>finish('ready');
      send(owner,{op:'turn'},[port2]);
    });
    if(status==='ready')return;
  }
  throw Object.assign(Error('Display owner changed twice during preparation'),{code:'preparation-wait'});
}

function dependencies(){
  return modules??=Promise.all([
    import('../../../ako-01a27a39/ako-visualization/storyboard-view.js?v=01a2253f'),import('../../../ako-01a27a39/ako-visualization/attack-effects.js?v=01a2253f'),
    import('../../../ako-01a27a39/ako-visualization/ako-rig.js'),import('../../../ako-01a27a39/ako-visualization/integrated-effects.js'),import('./preparation.js'),
    import('../../../ako-01a27a39/ako-visualization/asset-library.js')
  ]);
}
async function body(){
  const {gltf}=(await dependencies())[5];
  if(!rig)rig=gltf('AkoRig').catch(error=>{rig=null;throw error;});
  return rig;
}
function clear(){
  clearTimeout(parkTimer);
  ++generation;
  active=null;
  view?.dispose();view=null;
}
function retire(){
  clearTimeout(expiry);
  clear();
  if(resident){renderers.retire(resident);resident=null;}
  self.close();
}
function select(spec){
  clearTimeout(parkTimer);
  if(spec.key!==undefined&&active?.route.key===spec.key)return active;
  const page=spec.page??8;
  const route=source.route(catalog.scene(page,{stance:spec.stance,path:spec.path}),spec.modeId,spec.branch);
  if(spec.key&&route.key!==spec.key)throw Error('Invalid route binding');
  if(active?.route.key===route.key)return active;
  clear();
  const record=active={route,owner:reader?'reader':'index',seq:spec.seq};
  const epoch=generation;
  const valid=()=>epoch===generation&&!!current();
  record.ready=(async()=>{
    const [{StoryboardView},effects,{attachAkoRig},{attachIntegratedEffects},{prepareSurface}]=await dependencies();
    await body();
    if(!valid())return;
    await turn();
    if(!valid())return;
    const canvas=resident?.domElement??new OffscreenCanvas(500,180);
    canvas.startInReader=record.owner==='reader';canvas.turn=turn;canvas.dataset={};canvas.fontFamily=spec.font||'sans-serif';
    if(canvas.lossHandler)canvas.removeEventListener('webglcontextlost',canvas.lossHandler);
    canvas.lossHandler=e=>{
      e.preventDefault();
      if(valid()){clear();send(current(),fail(Object.assign(Error('Context lost'),{code:'gpu'})));}
    };
    canvas.addEventListener("webglcontextlost",canvas.lossHandler);
    try{view=new StoryboardView(canvas,{},provider);}
    catch(e){throw Object.assign(e,{code:'context'});}
    const scene=view;
    scene.resize(spec.width||(page===8?542:540),spec.height||(page===8?244:243));
    const plan=planForRoute(page,route);
    const ok=await Promise.all([attachAkoRig(scene,valid,plan),attachIntegratedEffects(scene,plan,valid)]);
    if(!valid())return;
    if(!ok.every(Boolean))throw Error('Required layers missing');
    send(reader,{op:'preparing',key:route.key,seq:record.seq});
    await prepareSurface(scene,plan,valid,()=>{
      if(valid()&&record.seq!=null)send(reader,{op:'progress',key:route.key,seq:record.seq});
    });
    if(!valid())return;
    if(scene.renderer.getContext().isContextLost())throw Object.assign(Error('Lost WebGL'),{code:'gpu'});
    record.paint=effects.toSceneImpacts;
    record.done=true;
  })();
  record.ready.catch(error=>{
    if(valid()){clear();send(current(),error.code==='context'?{op:'unsupported',message:error.message}:{...fail(error),key:route.key,seq:record.seq});}
  });
  return record;
}

async function present(port,m){
  const record=select(m);
  if(!record.done){
    record.seq=m.seq;
    send(port,{op:'accepted',key:record.route.key,seq:m.seq});
  }
  try{await record.ready;}catch{return;} // select reports a shared failure once
  if(port!==reader||active!==record)return;
  const {route}=record;
  const {frame,fraction=frame,width,height}=m;
  if(width&&height)view.resize(width,height);
  const packet=source.sample(route,frame);
  const state=packet.state;
  const read=state.prelude?local=>route.read(frame-state.f+local):route.read;
  view.paint(state,read,record.paint(history.collect(packet)));
  const trails=view.diagramTrails();
  const sample=fraction===frame?state:route.read(fraction);
  const pose=view.diagramPose(sample===state?null:sample,sample.p.page);
  const traces=[];
  if(sample.p.page===23&&!sample.prelude){
    const attack=sample.p.attacks[0];
    const [start]=meleeWindows(23,attack)[0];
    for(const [from,to] of [[0,start],[start,attack.frame]]){
      const points=view.motionTrace(sample,route.read,from,to,'sword');
      traces.push({from,to,points:points.map(({frame,diagram})=>({frame,diagram}))});
    }
  }
  if(view.renderer.getContext().isContextLost())throw Object.assign(Error('Lost WebGL'),{code:'gpu'});
  const bitmap=view.canvas.transferToImageBitmap();
  try{
    send(port,{op:'frame',seq:m.seq,key:route.key,frame,bitmap,pose,trails,traces,
      labels:view.labelFrame,data:view.canvas.dataset,origin:record.owner,adopted,
      programs:view.renderer.info.programs.length},[bitmap]);
  }catch(error){bitmap.close();throw error;}
}
function connect(port){
  port.onmessage=async({data:m})=>{
    try{
      if(m.op==='hello'){
        if(reader||(m.kind==='index'&&index)){send(port,{op:'unsupported',message:'Lease busy'});return;}
        self.devicePixelRatio=m.dpr||1;
        motionPreference.matches=!!m.reduced;
        self.matchMedia=()=>motionPreference;
        if(m.kind==='index'){
          index=port;
          expiry=setTimeout(()=>{if(!reader){send(index,{op:'retire'});retire();}},60000);
        }else{
          clearTimeout(expiry);
          adopted=!!index&&!!modules;
          reader=port;
          for(const resume of [...preparationWaiters])resume();
          for(const resume of [...pendingAssets])resume();
          if(index){send(index,{op:'retire'});index=null;}
        }
        return;
      }
      if(port!==current())return;
      switch(m.op){
        case 'body': await body();break;
        case 'prime':
          if(!active)select({page:8,stance:'melee',modeId:'rotation',branch:0});
          break;
        case 'draw':if(port===reader)await present(port,m);break;
        case 'park':{
          // Only the completed current route may be parked. A different route
          // releases it synchronously in select. Do not retain a pending load.
          const saved=active;
          if(!saved?.done){clear();break;}
          clearTimeout(parkTimer);
          parkTimer=setTimeout(()=>{if(active===saved)clear();},8000);
          break;
        }
        case 'reset':view?.resetActors();break;
        case 'close':retire();break;
      }
    }catch(error){if(current()===port)send(port,{...fail(error),key:m.key,seq:m.seq});}
  };
}
if(typeof SharedWorkerGlobalScope!=='undefined'&&self instanceof SharedWorkerGlobalScope)
  self.onconnect=e=>connect(e.ports[0]);
else connect(self);
