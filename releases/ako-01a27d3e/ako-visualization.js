import {catalog} from '../ako-01a27a39/ako-visualization/frame-source.js';
import {cycleWorkers} from './ako-visualization/runtime/cycle-channel.js';
import {MediaController} from './ako-visualization/runtime/media.js';
import {canvasPool} from '../ako-01a27a39/ako-visualization/runtime/canvas-pool.js';
import {sources} from '../ako-01a27a39/ako-visualization/runtime/asset-store.js';
import {mountStoryboard} from './ako-visualization/sheet.js';
import {SlideRegistry,PageHost,ReaderAdapter,PracticeBridge} from '../ako-01a27a39/ako-visualization/runtime/document.js';
import {input,OverlayStack} from '../ako-01a27a39/ako-visualization/runtime/input.js';
import '../ako-01a27a39/assets/ako-idle-player.js';

class DocumentSession {
  constructor(doc,mount,router){
    this.doc=doc;
    this.controller=new AbortController();
    this.registry=new SlideRegistry(doc);
    this.host=new PageHost(this.registry,mount);
    this.reader=new ReaderAdapter(this.registry,this.host);
    this.bridge=new PracticeBridge(this.host);
    this.overlays=new OverlayStack(doc);
    this.input=router;
    this.media=new MediaController(doc,router,this.overlays);
  }
  start(){
    const {signal}=this.controller;
    this.input.bind('playback',this.host.playback);
    this.input.mount(this.doc,this.overlays);
    this.bridge.mount(this.doc,signal);
    this.media.mount();
    this.reader.mount(signal);
    window.addEventListener('pagehide',event=>{
      if(event.persisted)this.host.pauseAll();
      else this.dispose();
    },{signal});
  }
  dispose(){
    if(this.controller.signal.aborted)return;
    this.controller.abort();
    this.reader.dispose();
    try{this.host.dispose();}finally{cycleWorkers.cancel();canvasPool.close();}
    this.media.dispose();
    this.input.dispose();
    this.overlays.dispose();
    queueMicrotask(()=>sources.close());
  }
}

const style=document.createElement('link');
style.rel='stylesheet';
style.href=new URL('../ako-01a27a39/assets/ako-part3.css',import.meta.url).href;
document.head.append(style);
export const session=new DocumentSession(document,mountStoryboard,input);
session.start();

// The download queue belongs to the index and reader. Only the reader owns
// a real canvas. Prime its first route in place without selecting or playing it.
function warmReading(doc,{registry,host,controller}){
  const {signal}=controller;
  const first=registry.pages.get(8);
  if(!first||!/^https?:$/.test(location.protocol))return;
  const ahead=()=>{
    const visible=doc.querySelector('.paper-current')||doc.getElementById(location.hash.slice(1))
      ||doc.elementFromPoint(innerWidth/2,innerHeight/2)?.closest('.slide');
    const slide=first.closest('.slide');
    if(!slide||host.live.has(first))return false;
    return visible?Boolean(visible.compareDocumentPosition(slide)&Node.DOCUMENT_POSITION_FOLLOWING):
      slide.getBoundingClientRect().top>=innerHeight;
  };
  let timer, busy=false, done=false, retries=0;
  // Keep asset transfer and worker preparation immediate. Schedule the
  // reader's hidden DOM work outside active scroll and the first layout.
  let lastActivity=performance.now(), pendingSince;
  const activity=new AbortController();
  signal.addEventListener('abort',()=>activity.abort(),{once:true});
  const noteInput=()=>{lastActivity=performance.now();};
  for(const type of ['scroll','wheel','touchstart'])
    doc.addEventListener(type,noteInput,{capture:true,passive:true,signal:activity.signal});
  function mountWhenQuiet(){
    if(!eligible()){sceneScheduled=false;return;}
    if(!ahead()){activity.abort();return;}
    const now=performance.now();
    pendingSince??=now;
    const gap=doc.documentElement.classList.contains('mobile-paper')?80:125;
    if(now-lastActivity<gap&&now-pendingSince<1000){
      setTimeout(()=>idle(mountWhenQuiet),gap);
      return;
    }
    activity.abort();
    host.prime(first);
  }
  let bodyReady=false, bodyScheduled=false, sceneReady=false, sceneScheduled=false;
  const eligible=()=>!signal.aborted&&!doc.hidden&&navigator.onLine!==false;
  function idle(fn){
    const go=()=>{if(!signal.aborted)fn()};
    if(typeof requestIdleCallback==='function')requestIdleCallback(go,{timeout:350});
    else setTimeout(go,0);
  }
  function schedule(){
    if(!eligible()||!ahead())return;
    if(!cycleWorkers.supported)return;
    if(bodyReady&&!bodyScheduled){
      bodyScheduled=true;
      cycleWorkers.body();
    }
    if(sceneReady&&!sceneScheduled){
      sceneScheduled=true;
      idle(()=>{
        if(!eligible()||!ahead()){sceneScheduled=false;return;}
        cycleWorkers.prime();
        // The catalog caches the exact immutable scene mountStoryboard will
        // use. Give the reader a paint and input turn before mounting its DOM.
        catalog.scene(8,{stance:'melee'});
        requestAnimationFrame(()=>idle(mountWhenQuiet));
      });
    }
  }
  async function begin(){
    if(!eligible())return;
    schedule();
    if(done||busy||timer)return;
    busy=true;
    try{
      const [bytes,order]=await Promise.all([import('../ako-01a27a39/assets/portfolio-index/byte-store.js'),
        import('../ako-01a27a39/assets/portfolio-index/ako-order.js')]);
      if(!eligible()||!bytes.canWarm())return;
      const complete=order.cycleReadiness();
      done=await bytes.warmQueue(path=>{
        if(signal.aborted)return;
        if(path.startsWith('Models/ako-body-')){bodyReady=true;schedule();}
        if(complete(path)){sceneReady=true;schedule();}
      });
      if(done){bodyReady=sceneReady=true;schedule();}
    }catch(error){
      if(eligible()&&retries<3)timer=setTimeout(()=>{
        timer=undefined;begin();
      },Math.max(error.retryAfterMs||0,900*2**retries++));
    }finally{busy=false;}
  }
  signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
  doc.addEventListener('visibilitychange',begin,{signal});
  for(const type of ['online','pageshow'])window.addEventListener(type,begin,{signal});
  navigator.connection?.addEventListener?.('change',begin,{signal});
  begin();
}
warmReading(document,session);
