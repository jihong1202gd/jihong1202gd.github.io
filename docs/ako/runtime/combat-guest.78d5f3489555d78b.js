// The combat arena as a guest of the shared 3D worker. The document owns
// inputs, the fixed combat clock and the HUD.
export function serveCombat(port,stage){
  let active=true,arena,epoch=0;
  const canvas=stage.surface('combat');
  const send=(m,transfer=[])=>port.postMessage(m,transfer);
  function leave(){
    active=false;
    stage.finish('combat');
    arena?.dispose();
    arena=null;
  }
  function fail(error,unsupported=false,lost=false){
    if(!active)return;
    send({op:'error',message:error?.stack??String(error),unsupported,lost});
    leave();
  }
  canvas.addEventListener('webglcontextlost',()=>fail(Error('Combat renderer context lost'),false,true));
  function present(seq){
    const {labels,props}=arena.receipt();
    // A resize before the first pose has nothing to show yet.
    const frame=labels?canvas.transferToImageBitmap():null;
    send({op:'presented',seq,epoch,labels,props,frame},frame?[frame]:[]);
  }
  async function load(m){
    canvas.dimensions=m.size;
    stage.begin('combat');
    const {loadArena}=await import('/docs/ako/combat/arena-view.f45a094173c6943f.js');
    if(!active)return;
    const built=await loadArena(canvas,m.data,()=>active,name=>send({op:'phase',name}),null,stage);
    if(!built)return;
    if(!active){built.dispose();return;}
    arena=built;
    stage.finish('combat');
    send({op:'ready'});
  }
  return {leave,receive(m){
    if(!active)return;
    try{
      if(m.op==='load'){load(m).catch(e=>fail(e,e instanceof ReferenceError||e instanceof TypeError));return}
      if(!arena)return;
      if(m.op==='clear'){epoch=m.epoch;arena.clear();return}
      if(m.op==='size'){canvas.dimensions=m.size;arena.resize();present(0);return}
      if(m.op==='frame'){
        for(const step of m.observations)arena.observe(step);
        arena.observe({tick:m.s.tick,events:[]});
        arena.lease.sample(m.s);arena.render(m.s);present(m.seq);
      }
    }catch(e){fail(e)}
  }};
}
