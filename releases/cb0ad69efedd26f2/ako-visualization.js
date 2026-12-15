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
    try{this.host.dispose();}finally{canvasPool.close();}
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

// A direct entry before the first 3D sheet can spend reading time on the
// shared body. A direct deep link lets the selected player own the request.
function warmReading(doc,signal){
  let started=false;
  function begin(){
    if(started||signal.aborted||doc.hidden)return;
    const slide=doc.getElementById(location.hash.slice(1));
    const first=doc.querySelector('.ako-live-sheet[data-page="8"]')?.closest('.slide');
    if(location.hash&&(!slide||!first||!(slide.compareDocumentPosition(first)&Node.DOCUMENT_POSITION_FOLLOWING)))return;
    started=true;
    import('./assets/portfolio-index/byte-store.js').then(async bytes=>{
      if(signal.aborted||!bytes.canWarm())return;
      await bytes.warmAko();
      if(!signal.aborted&&!doc.hidden&&!location.hash.includes("slide-p2-c"))await bytes.warmCycle();
    }).catch(()=>{}); // A real selection always has its own recovery policy.
  }
  doc.addEventListener('visibilitychange',begin,{signal});
  if(typeof requestIdleCallback==='function')requestIdleCallback(begin,{timeout:350});
  else setTimeout(begin,0);
}
warmReading(document,session.controller.signal);
