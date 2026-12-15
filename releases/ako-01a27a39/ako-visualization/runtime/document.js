import {Residency} from './residency.js';
import {bindPaperPolicy} from './paper-policy.js';
export class SlideRegistry {
  constructor(doc){
    this.doc=doc;
    this.byId=new Map();
    const registry=doc.defaultView?.portfolioDocumentRoute?.documents;
    const schema=registry&&Object.values(registry).find(info=>info.id==='ako');
    const lookup=new Map(schema?.pages.map(({anchor,...info})=>[anchor,info]));
    this.practiceLinks=schema?.practiceLinks??[14,15,16];
    this.slides=new Map();
    this.pages=new Map();
    this.slots=new Map();
    for(const slide of doc.querySelectorAll('body > .slide[id]')){
      if(this.slides.has(slide.id))throw Error('Duplicate slide '+slide.id);
      this.slides.set(slide.id,slide);
      const spec=lookup.get(slide.id);
      if(schema&&!spec)throw Error('Unregistered slide '+slide.id);
      this.byId.set(spec?.id??slide.id,slide);
      const slot=slide.querySelector(':scope > .ako-live-sheet');
      if(spec&&(spec.live??0)!==Number(slot?.dataset.page??0))throw Error('Page binding '+spec.id);
      if(!slot)continue;
      const page=Number(slot.dataset.page);
      if(!Number.isInteger(page)||this.pages.has(page))throw Error('Invalid storyboard '+slot.dataset.page);
      this.pages.set(page,slot);
      this.slots.set(slide,slot);
    }
    if(schema&&this.byId.size!==lookup.size)throw Error('Incomplete pages');
  }
  atHash(){return this.slots.get(this.slides.get(location.hash.slice(1)))}
  current(){
    const doc=this.doc;
    const slide=doc.documentElement.classList.contains('mobile-paper')?
      doc.querySelector('.slide.paper-current'):
      doc.elementFromPoint(innerWidth/2,innerHeight/2)?.closest('.slide');
    return this.slots.get(slide);
  }
}

// Retain each page's cursor. Only expensive render surfaces are leased.
export class PageHost {
  constructor(registry,mount,limit=1,residency=new Residency()){
    this.residency=residency;
    this.registry=registry;
    this.mount=mount;
    this.limit=limit;
    this.live=new Map();
    this.active=new Set();
    this.shared={blinkBranch:0,speed:null,loop:true};
  }
  go=page=>{
    const slot=this.registry.pages.get(page);
    if(!slot)return;
    this.live.get(slot)?.reset();
    location.hash=slot.parentElement.id;
  };
  prime(slot){
    if(!slot||this.disposed||this.live.has(slot)||this.active.size)return;
    this.primed=slot;
    this.show(slot,true);
  }
  show(slot,background=false){
    if(!slot||this.disposed||!slot.isConnected)return;
    if(!background&&document.documentElement.classList.contains('mobile-paper')&&!slot.parentElement.classList.contains('paper-current'))return;
    const reveal=!background&&this.primed===slot;
    if(!background&&this.primed){
      const old=this.primed;
      this.primed=null;
      if(!reveal)this.hide(old);
    }
    if(!this.live.has(slot)){
      slot.dataset.mounted='';
      this.live.set(slot,this.mount(slot,+slot.dataset.page,this.shared,this.go));
    }
    this.active.delete(slot);
    this.active.add(slot);
    this.residency.touch(slot);
    this.trim(slot);
    this.live.get(slot).activate(reveal);
    slot.dataset.ready='';
  }
  trim(keep){
    while(this.active.size>this.limit){
      const current=this.registry.current();
      const choices=[...this.active].filter(s=>s!==keep&&s!==current&&!this.live.get(s).isProtected());
      const oldest=this.residency.victim(choices,s=>this.live.get(s).programCount?.()??0,this.limit);
      if(!oldest)return;
      this.active.delete(oldest);
      this.live.get(oldest).suspend();
      delete oldest.dataset.ready;
    }
  }
  hide(slot){
    if(!slot||slot===this.primed)return;
    if(!slot.querySelector('dialog[open]')){
      const sheet=this.live.get(slot);
      sheet?.pause();
      if(sheet&&slot!==this.registry.current()){
        this.active.delete(slot);
        sheet.suspend();
        delete slot.dataset.ready;
      }
    }
    this.trim(this.registry.current());
  }
  pauseAll(){for(const sheet of this.live.values())sheet.pause()}
  playback=e=>this.live.get(this.registry.current())?.handlePlaybackKey(e);
  dispose(){
    if(this.disposed)return;
    this.disposed=true;
    for(const sheet of this.live.values())sheet.dispose();
    this.active.clear();
    this.live.clear();
  }
}

// The paper reader owns navigation. Observe its resolved slide including
// pushState-based swipes, without adding a second wheel or touch handler.
export class ReaderAdapter {
  constructor(registry,host){
    this.registry=registry;
    this.host=host;
    this.visibility=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting)host.hide(registry.slots.get(entry.target));
      }
      const slot=registry.current();
      if(slot)host.show(slot);
    },{threshold:[0,.02,.35,.5,.65,1]});
    this.mobile=new MutationObserver(changes=>{
      if(!document.documentElement.classList.contains('mobile-paper'))return;
      if(changes.some(c=>c.target.classList.contains('paper-current')!==c.oldValue?.split(/\s+/).includes('paper-current')))
        host.show(registry.current());
    });
  }
  mount(signal){
    bindPaperPolicy(signal);
    for(const slide of this.registry.slides.values()){
      if(this.registry.slots.has(slide))this.visibility.observe(slide);
      this.mobile.observe(slide,{attributes:true,attributeOldValue:true,attributeFilter:['class']});
    }
    // Intersection thresholds may be crossed while the centre is between
    // pages or underneath a modal. Reconcile once the reader has settled.
    let raf=0,timer=0;
    const settle=()=>{
      if(raf||signal.aborted||document.hidden)return;
      raf=requestAnimationFrame(()=>{
        raf=0;
        if(document.hidden||signal.aborted||document.querySelector('dialog[open]'))return;
        const current=this.registry.current();
        if(current&&(!this.host.active.has(current)||this.host.primed===current))this.host.show(current);
        for(const old of [...this.host.active]){
          if(old===current||old===this.host.primed||this.host.live.get(old)?.isProtected())continue;
          const r=old.parentElement.getBoundingClientRect();
          if(!r.height||r.bottom<=0||r.top>=innerHeight)this.host.hide(old);
        }
      });
    };
    const onScroll=()=>{
      clearTimeout(timer);
      timer=setTimeout(settle,150);
    };
    document.addEventListener('scrollend',settle,{signal});
    window.addEventListener('scroll',onScroll,{signal,passive:true});
    window.addEventListener('resize',settle,{signal});
    window.addEventListener('pageshow',settle,{signal});
    document.addEventListener('visibilitychange',settle,{signal});
    document.addEventListener('close',settle,{capture:true,signal});
    signal.addEventListener('abort',()=>{cancelAnimationFrame(raf);clearTimeout(timer);},{once:true});
    const sync=()=>{this.host.show(this.registry.atHash());settle();};
    window.addEventListener('hashchange',sync,{signal});
    window.addEventListener('pageshow',e=>{if(e.persisted)this.host.show(this.registry.current())},{signal});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.host.pauseAll()},{signal});
    sync();
  }
  dispose(){this.visibility.disconnect();this.mobile.disconnect()}
}

export class PracticeBridge {
  constructor(host){this.host=host}
  mount(doc,signal){
    const {shared,registry,live}=this.host;
    doc.addEventListener('ako:practice-spec',({detail})=>{
      if(!registry.practiceLinks.includes(detail?.page))return;
      const slot=registry.pages.get(detail.page);
      if(!slot)return;
      shared.blinkExercise=Object.freeze({...detail});
      shared.blinkBranch=detail.branch;
      if(registry.current()===slot)this.host.show(slot);
    },{signal});
    doc.addEventListener('ako:practice-clear',()=>{delete shared.blinkExercise},{signal});
    doc.addEventListener('ako:pause-blink-spec',()=>{
      for(const page of registry.practiceLinks)live.get(registry.pages.get(page))?.pause();
    },{signal});
  }
}
