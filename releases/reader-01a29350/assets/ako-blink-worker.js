import {useBroker} from '../../ako-01a27a39/ako-visualization/runtime/reader-bytes.js';
import {requireFrame} from '../../combat-01a29815/combat/reader-preparation.js';

let active=true,view,project,mark,pose;
const phase=name=>postMessage({op:'phase',name});
const fail=error=>{
  if(!active)return;
  active=false;
  postMessage({op:'error',message:error?.stack??String(error)});
};
useBroker(url=>new Promise((resolve,reject)=>{
  const {port1,port2}=new MessageChannel();
  port1.onmessage=({data:{blob,error}})=>{
    port1.close();
    if(error)reject(Object.assign(Error(error.message),error));
    else resolve(new Response(blob));
  };
  postMessage({op:'asset',url},[port2]);
}));

async function setup(m){
  self.devicePixelRatio=1;
  self.matchMedia=()=>({matches:m.reduced});
  const canvas=new OffscreenCanvas(160,90);
  const gl=canvas.getContext('webgl2',{antialias:true});
  if(!gl)throw Error('Missing Offscreen WebGL 2');
  canvas.dataset={};
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail(Error('Practice WebGL context lost'))});
  // Workers do not inherit the reader import map. Bind its exact three page definitions.
  const {pages}=await import('../../ako-01a27a39/ako-visualization/pages-data.js?v=01a21ca5');
  Object.assign(pages,m.pages);
  const [{createPractice},{buildScene},{preparePrograms}]=await Promise.all([
    import('../../ako-01a27a39/assets/ako-blink-practice-state.js?v=recharge1'),
    import('./ako-blink-scene.js'),
    import('../../combat-01a29815/combat/programs.js')
  ]);
  project=createPractice(()=>0).visualState;
  function camera(c){
    if(!pose)return;
    c.position.fromArray(pose.position);
    c.quaternion.fromArray(pose.orientation);
    c.updateMatrixWorld();
  }
  const built=await buildScene(canvas,()=>active,c=>view=c,camera,preparePrograms,phase);
  if(!active)return;
  mark=built.aimMarker;
  postMessage({op:'built'});
}

function paint(m){
  const {w,h,zoom,state,seq}=m;
  if(view.viewportWidth!==w||view.viewportHeight!==h)view.resize(w,h);
  if(view.camera.zoom!==zoom){view.camera.zoom=zoom;view.camera.updateProjectionMatrix()}
  pose=m.pose;
  mark(state);
  view.paint(project(state));
  requireFrame(view);
  const frame=view.canvas.transferToImageBitmap();
  postMessage({op:'frame',seq,props:view.canvas.dataset,frame},[frame]);
}

self.onmessage=({data:m})=>{
  if(!active)return;
  if(m.op==='init')setup(m).catch(fail);
  else if(m.op==='paint')try{paint(m)}catch(e){fail(e)}
};
