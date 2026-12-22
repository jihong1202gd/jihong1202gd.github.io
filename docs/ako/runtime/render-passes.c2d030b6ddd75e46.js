// WebGL resources are local to their canvas. A returned lease cannot draw
// into a new generation, even when the browser later restores its context.
export class RenderPool {
  constructor(){this.leases=new Map();this.sequence=0;this.peak=0;}
  acquire(canvas){
    const generation=++this.sequence;
    this.leases.set(canvas,generation);
    this.peak=Math.max(this.peak,this.leases.size);
    const current=()=>this.leases.get(canvas)===generation;
    return {generation,current,release:()=>{if(current())this.leases.delete(canvas)}};
  }
  stats(){return {views:this.leases.size,peak:this.peak,generations:this.sequence}}
}
export const renderPool=new RenderPool();

export class RenderPasses {
  constructor(view,reflection,optics){
    this.view=view;
    this.reflection=reflection;
    this.optics=optics;
  }
  draw(state){
    const v=this.view;
    if(!v||!v.lease.current()||v.renderer.getContext().isContextLost())return;
    v.hooks?.beforeRender?.(v,v.scene,v.camera,state);
    if(!v.lease.current())return;
    this.reflection?.draw(v.camera);
    v.renderer.render(v.scene,v.camera);
    this.optics?.apply(v.camera,state,v.integratedEffects);
  }
  dispose(){
    const v=this.view;
    if(!v)return;
    this.view=null;
    let clean=false;
    try{
      v.integratedEffects?.dispose();
      v.akoRig?.dispose();
      v.enemyLabels?.remove();
      this.optics?.dispose();
      this.reflection?.dispose();
      // Shared templates were detached by the two owners above.
      const resources=new Set();
      v.scene?.traverse(node=>{
        if(node.shadow?.dispose)resources.add(node.shadow);
        if(node.geometry)resources.add(node.geometry);
        for(const material of [].concat(node.material||[])){
          if(material.map)resources.add(material.map);
          resources.add(material);
        }
      });
      for(const r of resources)r.dispose();
      v.scene?.clear();
      clean=true;
    }finally{
      v.lease.release(clean);
    }
  }
}
