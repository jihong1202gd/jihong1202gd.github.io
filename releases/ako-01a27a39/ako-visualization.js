import {cycleWorkers} from './ako-visualization/runtime/cycle-channel.js';
import {MediaController} from './ako-visualization/runtime/media.js';
import {canvasPool} from './ako-visualization/runtime/canvas-pool.js';
import {sources} from './ako-visualization/runtime/asset-store.js';
import {mountStoryboard} from './ako-visualization/sheet.js';
import {SlideRegistry,PageHost,ReaderAdapter,PracticeBridge} from './ako-visualization/runtime/document.js';
import {input,OverlayStack} from './ako-visualization/runtime/input.js';
import './assets/ako-idle-player.js';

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
style.href=new URL('./assets/ako-part3.css',import.meta.url).href;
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
        host.prime(first);
      });
    }
  }
  async function begin(){
    if(!eligible())return;
    schedule();
    if(done||busy||timer)return;
    busy=true;
    try{
      const [bytes,order]=await Promise.all([import('./assets/portfolio-index/byte-store.js'),
        import('./assets/portfolio-index/ako-order.js')]);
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
