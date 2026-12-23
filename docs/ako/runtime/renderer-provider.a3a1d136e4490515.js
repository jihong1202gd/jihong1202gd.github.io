import {WebGLRenderer} from '/docs/ako/assets/vendor/three.module.min.17f985b34357e515.js';
import {renderPool} from '/docs/ako/runtime/render-passes.c1213cefacb50e33.js';

function createRenderer({canvas}){
  return new WebGLRenderer(canvas ? {canvas,antialias:true} : {antialias:true});
}

export class RendererProvider {
  constructor({create=createRenderer,pool=renderPool}={}){
    this.create=create;
    this.pool=pool;
  }
  retire(renderer,owner=true){
    try{
      renderer.dispatchEvent?.({type:'ako-retire'});
      renderer.userData?.onAkoRetire?.();
    }finally{
      try{renderer.dispose();}
      finally{
        // Never invalidate a newer renderer bound to the same canvas.
        if(owner&&!renderer.getContext().isContextLost())renderer.forceContextLoss();
      }
    }
  }
  acquire({canvas,profile,recycled,park}){
    const renderer=recycled??this.create({canvas,profile});
    if(!renderer?.domElement||(canvas&&renderer.domElement!==canvas)){
      renderer?.dispose?.();
      throw TypeError('Renderer must use the requested canvas');
    }
    const ticket=this.pool.acquire(renderer.domElement);
    let released=false;
    return {
      renderer,
      generation:ticket.generation,
      current:()=>!released&&ticket.current(),
      release:(reusable=true)=>{
        if(released)return;
        released=true;
        const owner=ticket.current();
        ticket.release();
        let parked=false;
        try{
          parked=owner&&reusable&&park?.(renderer);
        }finally{
          if(!parked)this.retire(renderer,owner);
        }
      }
    };
  }
}

export const renderers=new RendererProvider();
