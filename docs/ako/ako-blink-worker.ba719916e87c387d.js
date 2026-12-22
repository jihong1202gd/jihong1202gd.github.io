import {acceptPending} from '/docs/ako/runtime/worker-inbox.2ff1cc3c7329320e.js';
import {useBroker} from '/docs/ako/runtime/reader-bytes.efcdf3579ba8f1e0.js';
import {requireFrame} from '/docs/ako/combat/reader-preparation.2526b402c4d0f7d5.js';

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
  const {pages}=await import('/docs/ako/pages-data.d2a7c8c1e36ef593.js');
  Object.assign(pages,m.pages);
  const [{createPractice},{buildScene},{preparePrograms}]=await Promise.all([
    import('/docs/ako/ako-blink-practice-state.70a18c0cf3d55a0e.js'),
    import('/docs/ako/ako-blink-scene.93bf0ddd283ecc42.js'),
    import('/docs/ako/combat/programs.d37e3a1fc77ed5b4.js')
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

acceptPending();
