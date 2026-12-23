import {requireFrame} from '/docs/ako/combat/reader-preparation.1c53144b87e1eccb.js';

// The blink exercise as a guest of the shared 3D worker. The document keeps
// its input and simulation, and receives only completed frames.
export function serveBlink(port,stage){
  let active=true,view,project,mark,pose;
  const send=(m,transfer=[])=>port.postMessage(m,transfer);
  function leave(){
    active=false;
    stage.finish('blink');
    view?.dispose();
    view=null;
  }
  function fail(error,lost=false){
    if(!active)return;
    send({op:'error',message:error?.stack??String(error),lost});
    leave();
  }
  async function setup(m){
    const canvas=stage.surface('blink');
    stage.begin('blink');
    canvas.addEventListener('webglcontextlost',()=>fail(Error('Practice WebGL context lost'),true));
    // Workers do not inherit the reader import map. Bind its exact three page definitions.
    const {pages}=await import('/docs/ako/pages-data.d2a7c8c1e36ef593.js');
    Object.assign(pages,m.pages);
    const [{createPractice},{buildScene},{preparePrograms}]=await Promise.all([
      import('/docs/ako/ako-blink-practice-state.70a18c0cf3d55a0e.js'),
      import('/docs/ako/ako-blink-scene.27d65f991c426941.js'),
      import('/docs/ako/combat/programs.45741c7e1f920ee1.js')
    ]);
    if(!active)return;
    project=createPractice(()=>0).visualState;
    function camera(c){
      if(!pose)return;
      c.position.fromArray(pose.position);
      c.quaternion.fromArray(pose.orientation);
      c.updateMatrixWorld();
    }
    const built=await buildScene(canvas,()=>active,c=>view=c,camera,preparePrograms,name=>send({op:'phase',name}),stage);
    if(!active)return;
    mark=built.aimMarker;
    stage.finish('blink');
    send({op:'built'});
  }
  function paint({w,h,zoom,state,seq,pose:next}){
    if(view.viewportWidth!==w||view.viewportHeight!==h)view.resize(w,h);
    if(view.camera.zoom!==zoom){view.camera.zoom=zoom;view.camera.updateProjectionMatrix()}
    pose=next;
    mark(state);
    view.paint(project(state));
    requireFrame(view);
    const frame=view.canvas.transferToImageBitmap();
    send({op:'frame',seq,props:view.canvas.dataset,frame},[frame]);
  }
  return {leave,receive(m){
    if(!active)return;
    if(m.op==='init')setup(m).catch(e=>fail(e));
    else if(m.op==='paint')try{paint(m)}catch(e){fail(e)}
  }};
}
