import {SurfaceAdapter} from '../../../ako-01a27a39/ako-visualization/runtime/surface-adapter.js';
import {MotionSurface} from '../motion-surface.js';
import {makeLabels,placeLabels} from '../../../ako-01a27a39/ako-visualization/runtime/enemy-labels.js';
import {cycleWorkers} from './cycle-channel.js';
import {recoveryDelay} from '../../../ako-01a27a39/ako-visualization/runtime/recovery.js';

export function createSurface(canvas,page,refresh,open){
  if(open||!cycleWorkers.supported)return new SurfaceAdapter(new MotionSurface(canvas,page,refresh,open));
  const backend=new CycleSurface(canvas,page,refresh);
  const surface=new SurfaceAdapter(backend);
  backend.fallbackTo=(shell,scope)=>surface.use(new MotionSurface(shell,page,refresh)).select(scope);
  return surface;
}

class CycleSurface {
  constructor(canvas,page,refresh){
    this.page=page;
    this.canvas=canvas;
    this.template=canvas.cloneNode(false);
    this.refresh=refresh;
    this.state='idle';
    this.revision=this.failures=0;
    this.labels=makeLabels(canvas);
    // Match the unscaled paper slot when mobile display:none hides its size.
    this.width=page===8?542:540;this.height=page===8?244:243;
  }
  get receipt(){return this.last;}
  get preparing(){return !this.available;}
  get available(){return this.state==='ready';}
  mark(state){
    this.state=state;
    this.canvas.dataset.preparation=state;
    this.onState?.(state);
  }
  select(scope){
    if(this.scope?.route===scope.route&&this.state!=='idle')return;
    this.scope=scope;
    this.stopQueue();
    this.failures=0;
    this.acquire();
  }
  acquire(dedicated=false){
    const {canvas,scope}=this;
    canvas.style.visibility='hidden';this.labels.hidden=true;
    Object.assign(canvas.dataset,{preparation:'loading',routeKey:scope.key,akoRig:'loading',integratedEffects:'loading'});
    this.mark('loading');
    try{
      this.lane??=dedicated?cycleWorkers.dedicated():cycleWorkers.take();
      const lane=this.lane;
      lane.message=m=>{
        if(lane!==this.lane){m.bitmap?.close();return;}
        try{this.accept(m);}catch(e){m.bitmap?.close();this.invalidate(e);}
      };
      const parent=canvas.parentElement;
      if(parent.clientWidth&&parent.clientHeight)this.resize(parent.clientWidth,parent.clientHeight);
      this.request({packet:this.preview(),initial:true});
    }catch(error){this.fallback(error);}
  }
  fallback(error){
    const scope=this.scope;
    console.warn('[ako-worker] fallback',error?.message);
    this.release(false);
    this.labels.remove();
    const canvas=this.template.cloneNode(false);
    this.canvas.replaceWith(canvas);
    this.canvas=canvas;
    this.fallbackTo(canvas,scope);
  }
  stopQueue(){
    ++this.revision;
    clearTimeout(this.timer);
    this.inflight=this.next=this.last=null;
  }
  release(reuse=true){
    this.stopQueue();
    if(this.lane){
      if(reuse)cycleWorkers.park(this.lane);
      else this.lane.close();
    }
    this.lane=null;
    this.scope=undefined;this.state='idle';
    this.labels.hidden=true;
    this.canvas.style.visibility='hidden';
    this.canvas.width=1;this.canvas.height=1;
    this.canvas.dataset.preparation='idle';
  }
  invalidate(error){
    console.warn('[ako-worker]',error.stack||error.message);
    const scope=this.scope;
    this.release(false);this.scope=scope;
    this.canvas.dataset.lastFailure=String(error.status||error.code||'resource');
    this.mark(navigator.onLine===false?'offline':'recovering');
    const revision=this.revision;
    this.timer=setTimeout(()=>{
      if(revision===this.revision&&this.scope===scope)this.acquire(true);
    },recoveryDelay(error,this.failures++));
  }
  resetActors(){this.lane?.send({op:'reset'});}
  motionTrace(state,read,from,to){
    return this.last?.traces?.find(t=>t.from===from&&t.to===to)?.points;
  }
  resize(width,height){
    if(width===this.width&&height===this.height)return;
    this.width=width;this.height=height;
    if(this.available)++this.revision;
  }
  submit(packet,fraction,advance,commit){
    if(!this.available||packet.route!==this.scope.route)return;
    const sample={packet,fraction,commit};
    if(!advance){
      ++this.revision;
      this.next=null;
      if(this.last?.frame===packet.time.cursorF&&this.last.fraction===fraction&&
          this.last.w===this.width&&this.last.h===this.height){
        placeLabels(this.labels,this.last.labels,this.width,this.height);
        commit(this.last);
        return;
      }
    }
    if(this.inflight){
      const current=this.inflight;
      const exact=current.revision===this.revision&&current.packet.time.cursorF===packet.time.cursorF;
      if(advance&&exact)return;
      this.next=sample;
      return;
    }
    this.request(sample);
  }
  request(sample){
    const {route,time}=sample.packet;
    const seq=this.lane.nextFrameId(),frame=time.cursorF,fraction=sample.fraction??frame;
    const width=this.width,height=this.height;
    this.inflight={...sample,seq,fraction,width,height,revision:this.revision};
    this.lane.send({op:'draw',seq,revision:this.revision,page:this.page,key:route.key,path:route.path,stance:route.stance,modeId:route.modeId,
      branch:route.branch,frame,fraction,width,height});
    this.watch(sample.initial?7000:10000);
  }
  watch(ms){
    clearTimeout(this.timer);
    const token=this.inflight,lane=this.lane;
    this.timer=setTimeout(()=>{
      if(this.lane!==lane||this.inflight!==token)return;
      if(document.hidden){this.watch(ms);return;}
      this.invalidate(Error('Frame timeout'));
    },ms);
  }
  accept(m){
    if(m.op==='unsupported'){
      const shared=this.lane.shared;
      this.lane.close();this.lane=null;
      this.stopQueue();
      if(shared)this.acquire(true);
      else this.fallback(m);
      return;
    }
    // Old messages can arrive after A -> B -> A. Matching the route alone
    // would let an obsolete failure or progress reset a newer request.
    if(m.seq!=null&&m.seq!==this.inflight?.seq){m.bitmap?.close();return;}
    if(m.op==='failed'){if(!m.key||m.key===this.scope?.key)this.invalidate(m);return;}
    if(m.op==='accepted'||m.op==='progress'){
      if(this.inflight?.initial&&m.key===this.scope.key){
        // The byte store has its own timeout, retries and offline handling.
        // Do not restart a slow but healthy transfer while awaiting assets.
        this.watch(36000);
      }
      return;
    }
    if(m.op==='preparing'){
      if(m.key===this.scope.key&&!this.available){
        this.mark('preparing');
        if(this.inflight?.initial)this.watch(36000);
      }
      return;
    }
    const sample=this.inflight;
    if(!sample||m.seq!==sample.seq||m.key!==this.scope.key){m.bitmap?.close();return;}
    clearTimeout(this.timer);this.inflight=null;
    if(sample.revision!==this.revision)m.bitmap.close();
    else{
      const canvas=this.canvas;
      if(canvas.width!==m.bitmap.width)canvas.width=m.bitmap.width;
      if(canvas.height!==m.bitmap.height)canvas.height=m.bitmap.height;
      const display=canvas.getContext('bitmaprenderer');
      if(display)display.transferFromImageBitmap(m.bitmap);
      else{canvas.getContext('2d').drawImage(m.bitmap,0,0);m.bitmap.close();}
      delete m.bitmap;
      for(const k of Object.keys(this.metadata??{}))if(!(k in m.data))delete canvas.dataset[k];
      this.metadata=m.data;
      this.last={...m,w:sample.width,h:sample.height,fraction:sample.fraction};
      const metadata={...m.data,akoRig:'ready',integratedEffects:'ready',
        worker:this.lane.shared?'shared':'dedicated',workerOrigin:m.origin,adopted:String(m.adopted),
        workerFrame:String(m.frame),programs:String(m.programs)};
      for(const [key,value] of Object.entries(metadata)){
        const text=String(value);
        if(canvas.dataset[key]!==text)canvas.dataset[key]=text;
      }
      if(sample.initial){
        this.failures=0;delete canvas.dataset.lastFailure;
        this.state='ready';
        this.refresh(true);
        canvas.style.visibility=this.template.style.visibility;
        this.mark('ready');
      }else{
        placeLabels(this.labels,m.labels,this.width,this.height);
        sample.commit(m);
      }
    }
    if(this.next&&!this.inflight){const next=this.next;this.next=null;this.request(next);}
  }
}
