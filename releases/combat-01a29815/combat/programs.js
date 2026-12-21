import * as T from '../../ako-01a27a39/ako-visualization/assets/vendor/three.module.min.js';

const tick=()=>new Promise(ok=>requestAnimationFrame(ok));
function rootOf(node,scene){
  while(node?.parent&&node.parent!==scene)node=node.parent;
  return node;
}

// Queue shader links for the actual combat materials, including wet-floor
// variants, before any draw asks the driver for program info. Work with
// temporary lists only; reparenting a bone here would alter the live pose.
export async function preparePrograms(view,poses,stage,current) {
  const {renderer,scene,camera}=view,gl=renderer.getContext();
  const parallel=gl.getExtension('KHR_parallel_shader_compile');
  const reflected=new Set([view.akoRig.root,view.integratedEffects.group,view.incoming?.root]
    .map(node=>rootOf(node,scene)));
  const mirror=new T.WebGLRenderTarget(2,2);
  const primary=new T.Group(),secondary=new T.Group(),seen=new Set();
  const valid=()=>current()&&view.lease.current()&&!gl.isContextLost();
  let turn=performance.now();
  try {
    for(const pose of poses) {
      if(!valid())return;
      const state=stage(pose,'stage');
      view.hooks.beforeRender(view,scene,camera,state);
      scene.traverseVisible(node=>{
        if(!(node.isMesh||node.isLine||node.isPoints||node.isSprite))return;
        const mats=Array.isArray(node.material)?node.material:[node.material];
        const key=mats.map(m=>m.id+':'+m.side+':'+m.transparent+':'+!!m.map+':'+m.customProgramCacheKey()).join('|')
          +':'+!!node.isSkinnedMesh+':'+!!node.geometry?.attributes?.color+':'+!!node.isInstancedMesh;
        const wet=reflected.has(rootOf(node,scene)),identity=(wet?'r':'p')+key;
        if(seen.has(identity))return;
        seen.add(identity);primary.children.push(node);
        if(wet)secondary.children.push(node);
      });
      if(primary.children.length)renderer.compile(primary,camera,scene);
      if(secondary.children.length){
        try{
          renderer.setRenderTarget(mirror);
          renderer.compile(secondary,camera,scene);
        }finally{renderer.setRenderTarget(null)}
      }
      primary.children.length=secondary.children.length=0;
      gl.flush();
      if(performance.now()-turn>=6){await tick();turn=performance.now()}
    }
    if(parallel){
      const deadline=performance.now()+20000;
      while(valid()&&renderer.info.programs.some(p=>p.program&&!p.isReady())){
        if(performance.now()>deadline)throw Error('Combat programs timed out');
        await tick();
      }
    }
    if(current()&&!valid())throw Error('Combat surface expired');
  }finally{mirror.dispose()}
}
