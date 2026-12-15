// Only the active sheet has a decode window. Reuse the browser image
// resource, keep the zoom URL separate and never attach cache nodes to the DOM.
export class StoryboardBuffer {
  #images=new Map();
  #cuts=[];
  #index;
  constructor(resolve){this.resolve=resolve;}
  preview(path){
    const url=this.resolve(path);
    if(path==='assets/portraits/sanhua.webp')return new URL('../../conti/sanhua.view.webp',import.meta.url).href;
    return path.startsWith('assets/conti/')?url.replace('/cb0ad69efedd26f2/conti/','/ako-01a27a39/conti/').replace(/\.png$/,'.view.webp'):url;
  }
  bind(image,path){
    const full=this.resolve(path),src=this.preview(path);
    image.dataset.original=full;
    if(full!==src)image.addEventListener('error',()=>{image.src=full;},{once:true});
    image.src=src;
  }
  select(route,tick){
    this.release();
    this.#cuts=route.cycleClips?.map(clip=>clip.step)??route.pageCuts;
    const index=route.cutTargets.findLastIndex(t=>t&&t.frame<=tick);
    this.move(index);
  }
  move(cut){
    if(this.#index===cut||!this.#cuts.length)return;
    this.#index=cut;
    const wanted=new Set();
    for(let n=Math.max(cut,0);n<this.#cuts.length&&wanted.size<4;n++){
      const src=this.#cuts[n]?.image;
      if(src)wanted.add(this.preview(src));
    }
    for(const src of this.#images.keys())if(!wanted.has(src))this.#images.delete(src);
    for(const src of wanted){
      if(this.#images.has(src))continue;
      const image=new Image();
      image.decoding='async';
      image.src=src;
      this.#images.set(src,image);
      // The visible image still owns its native load/error behavior.
      image.decode?.().catch(()=>this.#images.get(src)===image&&this.#images.delete(src));
    }
  }
  release(){
    this.#index=undefined;
    this.#images.clear();
    this.#cuts=[];
  }
}
