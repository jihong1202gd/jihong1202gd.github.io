import {acceptPending} from '/docs/ako/runtime/worker-inbox.2ff1cc3c7329320e.js';
import {useBroker} from '/docs/ako/runtime/reader-bytes.efcdf3579ba8f1e0.js';

let alive=true,arena,canvas,epoch=0,release;
const phase=name=>postMessage({op:'phase',name});
function fail(e,unsupported=false){
  if(!alive)return;
  alive=false;
  postMessage({op:'error',message:e?.stack??String(e),unsupported});
}
useBroker(url=>new Promise((resolve,reject)=>{
  const {port1,port2}=new MessageChannel();
  port1.onmessage=({data:{blob,error}})=>{
    port1.close();
    if(error)reject(Object.assign(Error(error.message),error));else resolve(new Response(blob));
  };
  postMessage({op:'asset',url},[port2]);
}));
function present(seq){
  const {labels,props}=arena.receipt();
  postMessage({op:'presented',seq,epoch,labels,props});
}
async function init(m){
  self.devicePixelRatio=1;
  self.matchMedia=()=>({matches:m.reduced});
  canvas=m.canvas;
  const gl=canvas.getContext('webgl2',{antialias:true});
  if(!gl){
    fail(Error('Offscreen WebGL2 unavailable'),true);return;
  }
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();fail(Error('Combat renderer context lost'))});
  canvas.dataset={};
  canvas.dimensions=m.size;
  const {loadArena}=await import('/docs/ako/combat/arena-view.731b48ec02334311.js');
  // If driver compilation is synchronous, keep prepared CPU assets in
  // memory, then give drawing the document priority over shader linking.
  const parallel=gl.getExtension('KHR_parallel_shader_compile');
  if(!parallel)postMessage({op:'serial'});
  const gate=parallel?null:()=>new Promise(ok=>{
    release=ok;postMessage({op:'defer'});
  });
  arena=await loadArena(canvas,m.data,()=>alive,phase,gate);
  if(alive&&arena)postMessage({op:'ready'});
}
self.onmessage=({data:m})=>{
  if(!alive)return;
  try{
    if(m.op==='load'){init(m).catch(e=>fail(e,e instanceof ReferenceError||e instanceof TypeError));return}
    if(m.op==='resume'){release?.();release=null;return}
    if(!arena)return;
    if(m.op==='clear'){epoch=m.epoch;arena.clear();return}
    if(m.op==='size'){canvas.dimensions=m.size;arena.resize();present(0);return}
    if(m.op==='frame'){
      for(const step of m.observations)arena.observe(step);
      arena.observe({tick:m.s.tick,events:[]});
      arena.lease.sample(m.s);arena.render(m.s);present(m.seq);
    }
  }catch(e){fail(e)}
};

acceptPending();
