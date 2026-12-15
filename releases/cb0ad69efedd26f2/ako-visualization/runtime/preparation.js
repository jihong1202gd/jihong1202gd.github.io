import * as T from '../assets/vendor/three.module.min.js';
import {FrameSource,ImpactHistory} from '../frame-source.js';
import {toSceneImpacts} from '../attack-effects.js?v=01a2253f';
import {createDiagramPresenter} from '../diagram-presenter.js';

// Sample only the poses where an effect family first becomes visible.
// These are private samples, never playback cursor or event mutations.
const cues={
  14:[0,5,18,40,65],15:[0,18,30,52,65],16:[12,40],
  18:[4,5,6,7,8,26,30,36],19:[0,25,26,27,30],20:[10,30],21:[16,20,26,48],22:[9,21,27],
  23:[15,16,17,26,27,28],24:[5,21,27],25:[16,29,52,56],26:[0,6,20,28],27:[0,6,40,52],
  28:[0,30,66,71],29:[8,47,88],30:[5,17,29,38,69],31:[8,30,72],32:[10,33,57],33:[18,45,75]
};
function* samples(scope){
  const route=scope?.route;
  if(!route)throw new Error('A selected playback route is required for warm-up');
  const source=new FrameSource(), history=new ImpactHistory();
  const times=new Set([route.first,0,route.last]);
  const list=scope.page===8?route.mode.list:[{page:scope.page,start:0,duration:route.last}];
  for(const step of list){
    for(const offset of cues[step.page]??[]){
      if(offset<=step.duration&&step.start+offset<=route.last)times.add(step.start+offset);
    }
  }
  if(route.first<0)times.add(Math.min(-1,route.first+6));
  if(route.mode.follow)times.add(Math.min(route.last,route.p.attacks[0].cancel+1));
  if(Number.isInteger(route.mode.swap))times.add(Math.min(route.last,route.mode.swap+1));
  for(const tick of [...times].sort((a,b)=>a-b)){
    const packet=source.sample(route,tick);
    const contacts=history.collect(packet);
    const state=packet.state;
    const read=state.prelude?local=>route.read(tick-state.f+local):route.read;
    yield {packet,contacts,state,read,impacts:toSceneImpacts(contacts)};
  }
}

// Keep just the character material variants resident while the canvas is
// leased to different sheets. A program's last material releases it in Three.
const residents=new WeakMap();
function reserveBody(view,compile){
  const {renderer,akoRig}=view;
  if(residents.has(renderer))return;
  const pins=[];
  const shell=new T.Group();
  akoRig.model.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    const original=mesh.material;
    const copy=original.clone();
    copy.onBeforeCompile=original.onBeforeCompile;
    const key=original.customProgramCacheKey();
    copy.customProgramCacheKey=()=>key;
    pins.push(copy);
    shell.add(new T.SkinnedMesh(mesh.geometry,copy));
  });
  try{
    compile(shell);
    for(const m of pins){m.transparent=true;m.needsUpdate=true;}
    compile(shell);
  }catch(error){
    for(const material of pins)material.dispose();
    throw error;
  }
  residents.set(renderer,pins);
  renderer.userData??={};
  renderer.userData.onAkoRetire=()=>{
    residents.delete(renderer);
    for(const m of pins)m.dispose();
    pins.length=0;
  };
}
const pause=()=>new Promise(resolve=>setTimeout(resolve,5));
async function waitForLinks(renderer,current){
  const gl=renderer.getContext();
  const parallel=gl.getExtension('KHR_parallel_shader_compile');
  if(!parallel)return;
  const end=performance.now()+20000;
  while(current()&&performance.now()<end){
    const busy=renderer.info.programs.some(p=>p.program&&gl.isProgram(p.program)&&!gl.getProgramParameter(p.program,parallel.COMPLETION_STATUS_KHR));
    if(!busy)return;
    await pause();
  }
  if(current())throw Error('Shader preparation timed out');
}

// A linked shader may still wait for a native pipeline on its first draw.
// Let the browser process input while the driver completes submitted work.
async function settle(renderer,current){
  const gl=renderer.getContext();
  if(!gl.fenceSync||!current())return;
  const sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  if(!sync)return;
  gl.flush();
  try{
    const deadline=performance.now()+8000;
    while(current()){
      const progress=gl.clientWaitSync(sync,0,0);
      if(progress===gl.WAIT_FAILED||performance.now()>=deadline)throw Error('GPU warm-up failed');
      if(progress!==gl.TIMEOUT_EXPIRED)break;
      await pause();
    }
  }finally{gl.deleteSync(sync);}
}
export async function prepareSurface(view,scope,current){
  const page=scope.page;
  const {scene,camera,renderer}=view;
  if(!current())return;
  if(!renderer?.compile||!view.akoRig||!view.integratedEffects)throw Error('Incomplete render layers');
  const valid=()=>current()&&view.lease.current()&&!renderer.getContext().isContextLost();
  const offscreen=new T.WebGLRenderTarget(2,2);
  function compile(group){
    renderer.compile(group,camera,scene);
    try{
      renderer.setRenderTarget(offscreen);
      renderer.compile(group,camera,scene);
    }finally{renderer.setRenderTarget(null);}
  }
  const batch=[...samples(scope)];
  const scratch=document.createElement('canvas');
  scratch.width=1680;scratch.height=720;
  const diagram=createDiagramPresenter({canvas:scratch,font:getComputedStyle(view.canvas).fontFamily,
    trace:(...a)=>view.motionTrace(...a)});
  diagram.setPage(page);
  const seen=new Set(),warm=new T.Group(),textures=new Set();
  try{
    reserveBody(view,compile);
    for(const {state,read,impacts,packet,contacts} of batch){
      if(!valid())return;
      view.paint(state,read,impacts,'stage');
      // Flush the same 2D paths without touching visible pixels or labels.
      diagram.present(packet,{state,pose:view.diagramPose(null,state.p.page),
        trails:view.diagramTrails(),impacts:contacts,interpolating:true});
      if(typeof createImageBitmap==='function')
        await createImageBitmap(scratch,0,0,2,2).then(bitmap=>bitmap.close(),()=>{});
      if(!valid())return;
      view.integratedEffects?.group.traverseVisible(node=>{
        if(!node.isMesh&&!node.isSprite&&!node.isLine&&!node.isPoints)return;
        const mat=node.material;
        if(!mat||seen.has(mat))return;
        seen.add(mat);
        if(mat.map)textures.add(mat.map);
        // Compile-only references. Keep the scene graph and its parents intact.
        warm.children.push(node);
      });
    }
    if(warm.children.length)compile(warm);
    warm.children.length=0;
  }finally{offscreen.dispose();}
  scratch.width=scratch.height=0;
  await waitForLinks(renderer,valid);
  if(!valid())return;
  view.akoRig.model.traverse(o=>{
    if(!o.isSkinnedMesh)return;
    if(!o.boundingSphere)o.computeBoundingSphere();
    for(const k of ['map','normalMap','metalnessMap','roughnessMap','emissiveMap','aoMap','alphaMap'])
      if(o.material[k])textures.add(o.material[k]);
  });
  for(const t of textures)if(t.image)renderer.initTexture(t);
  if(renderer.info.programs?.some(p=>p.diagnostics?.runnable===false))throw Error("Shader linking failed");
  if(!valid())return;
  for(const [i,{state,read,impacts}] of batch.entries()){
    if(!valid())return;
    view.paint(state,read,impacts,'warm');
    if(i%5===0||i===batch.length-1)await settle(renderer,valid);
  }
}
