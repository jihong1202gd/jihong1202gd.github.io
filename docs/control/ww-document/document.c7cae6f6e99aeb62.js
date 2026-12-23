"use strict";
(()=>{
const releaseBase = new URL('./', document.baseURI);
const releaseUrl = value => {
  const resolved = new URL(value.replace(/^\//,''), document.baseURI);
  return resolved.origin !== releaseBase.origin || resolved.pathname.startsWith(releaseBase.pathname)
    ? resolved.href : new URL(value, releaseBase).href;
};
const registration={"docId": "switch-system-analysis", "entry": "wuthering-waves-control-analysis.html", "pages": [{"pageId": "cover", "anchor": "cover", "printSelector": "section.v106-page[data-page-id=\"cover\"]"}, {"pageId": "document-purpose", "anchor": "purpose", "printSelector": "section.v106-page[data-page-id=\"purpose\"]"}, {"pageId": "contents", "anchor": "contents", "printSelector": "section.v106-page[data-page-id=\"contents\"]"}, {"pageId": "observations", "anchor": "part1", "printSelector": "section.v106-page[data-page-id=\"part1\"]"}, {"pageId": "game-sequence", "anchor": "p01", "printSelector": "section.v106-page[data-page-id=\"p01\"]", "feature": {"id": "combat-video", "kind": "video", "selector": "[data-info=\"p01-MEDIA\"]", "src": "/docs/control/video/combat.731a29f45debb280.mov", "sha256": "731a29f45debb280e62a7825ae2cf7037f8efc180f6e183386981cf6d9ca0090"}}, {"pageId": "from-specification", "anchor": "p02", "printSelector": "section.v106-page[data-page-id=\"p02\"]"}, {"pageId": "comparison", "anchor": "part2", "printSelector": "section.v106-page[data-page-id=\"part2\"]"}, {"pageId": "control-target", "anchor": "p03", "printSelector": "section.v106-page[data-page-id=\"p03\"]"}, {"pageId": "buffered-actions", "anchor": "p04", "printSelector": "section.v106-page[data-page-id=\"p04\"]"}, {"pageId": "dodge", "anchor": "p05", "printSelector": "section.v106-page[data-page-id=\"p05\"]"}, {"pageId": "swap-points", "anchor": "p06", "printSelector": "section.v106-page[data-page-id=\"p06\"]"}, {"pageId": "combat-choices", "anchor": "part3", "printSelector": "section.v106-page[data-page-id=\"part3\"]"}, {"pageId": "changli-finish", "anchor": "p07", "printSelector": "section.v106-page[data-page-id=\"p07\"]", "feature": {"id": "changli-video", "kind": "video", "selector": "[data-info=\"p07-MEDIA\"]", "src": "/docs/control/video/changli.68b600c6206640e2.mp4", "sha256": "68b600c6206640e27342eccbd5b4e213c54e2f90ce55f3316c8cf1da16f9acd9"}}, {"pageId": "encore-hit", "anchor": "p08", "printSelector": "section.v106-page[data-page-id=\"p08\"]", "feature": {"id": "encore-video", "kind": "video", "selector": "[data-info=\"p08-MEDIA\"]", "src": "/docs/control/video/encore.20745fd3a409e15c.mp4", "sha256": "20745fd3a409e15c4a426c1332829af5f73086a798cab6a6008b3f875a664e05"}}, {"pageId": "swap-decision", "anchor": "p09", "printSelector": "section.v106-page[data-page-id=\"p09\"]"}, {"pageId": "review-tools", "anchor": "part4", "printSelector": "section.v106-page[data-page-id=\"part4\"]"}, {"pageId": "explaining-relationships", "anchor": "p10", "printSelector": "section.v106-page[data-page-id=\"p10\"]"}, {"pageId": "comparison-tool", "anchor": "p12", "printSelector": "section.v106-page[data-page-id=\"p12\"]", "feature": {"id": "switch-tool", "kind": "iframe", "selector": "#comparison-simulator", "src": "simulator.html", "required": ["/assets/fonts/noto-sim-600.3b516a47a12dfccd.woff2", "/assets/fonts/noto-sim-800.09f8c5484b576778.woff2", "/assets/fonts/noto-sim-900.830109549b92fc66.woff2"]}}, {"pageId": "closing", "anchor": "end", "printSelector": "section.v106-page[data-page-id=\"end\"]"}]};

class Preparation {
  constructor(prepare, setState, dispose = () => {}) {
    Object.assign(this, {prepare, setState, dispose});
    this.delays = [500, 1000, 5000, 15000, 30000, 60000];
    this.attempt = 0;
    this.phase = "idle";
    this.interested = false;
    this.nextAt = 0;
    this.wake = () => this.schedule();
    window.addEventListener("online", this.wake);
    document.addEventListener("visibilitychange", this.wake);
  }

  interest(value) {
    if (value === this.interested) return;
    this.interested = value;
    if (value) this.schedule();
    else {
      clearTimeout(this.timer);
      this.timer = null;
      if (this.controller && this.phase !== "ready") {
        this.controller.abort();
        this.controller = null;
        this.dispose();
        this.publish("idle");
      }
    }
  }

  publish(phase) {
    this.phase = phase;
    this.setState(phase);
  }

  schedule() {
    if (!this.interested || document.hidden || this.phase === "ready" || this.controller) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.run(), Math.max(0, this.nextAt - performance.now(), navigator.onLine ? 0 : 5000));
  }

  async run() {
    if (!this.interested || document.hidden || this.controller || this.phase === "ready") return;
    if (!navigator.onLine) {
      this.publish("recovering");
      this.schedule();
      return;
    }
    const controller = new AbortController();
    this.controller = controller;
    const limit = this.sharedBytes ? null : setTimeout(() => controller.abort("timeout"), 15000);
    this.publish(this.attempt ? "recovering" : "preparing");
    try {
      await this.prepare(controller.signal);
      if (this.controller !== controller || controller.signal.aborted) return;
      this.attempt = 0;
      this.publish("ready");
    } catch (error) {
      if (this.controller !== controller) return;
      this.dispose();
      const delays = error?.permanent ? [30000, 60000, 120000, 300000] : this.delays;
      this.nextAt = performance.now() + Math.max(error?.retryDelay || 0, delays[Math.min(this.attempt++, delays.length - 1)]);
      this.publish(error?.permanent ? "unavailable" : "recovering");
    } finally {
      clearTimeout(limit);
      if (this.controller === controller) {
        this.controller = null;
        if (this.phase !== "ready") this.schedule();
      }
    }
  }

  invalidate() {
    if (this.phase !== "ready") return;
    this.dispose();
    this.publish("recovering");
    this.nextAt = performance.now()+500;
    this.schedule();
  }
}

function framePaint(signal) {
  return new Promise((resolve, reject) => {
    let first, second;
    const abort = () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
      reject(signal.reason);
    };
    if (signal.aborted) return abort();
    signal.addEventListener("abort", abort, {once:true});
    first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        signal.removeEventListener("abort", abort);
        resolve();
      });
    });
  });
}

function prepareSurface(element, label) {
  const message = document.createElement("span");
  message.className = "ww-preparation";
  message.setAttribute("role", "status");
  message.hidden = true;
  element.after(message);
  return state => {
    element.inert = state !== "ready";
    element.dataset.wwPreparation = state;
    message.hidden = state === "ready" || state === "idle";
    message.textContent = label + ({
      preparing:" 준비 중", recovering:" 자동 복구 중", unavailable:" 자료 확인 중"
    }[state] || "");
  };
}

class VideoSurface {
  constructor(element, spec) {
    this.element = element;
    this.spec = spec;
    const paint = prepareSurface(element, element.getAttribute("aria-label") || "영상");
    this.preparation = new Preparation(signal => this.load(signal), paint, () => this.reset());
    this.preparation.sharedBytes=true;
    paint("idle");
    element.addEventListener("play", () => {
      if (this.preparation.phase !== "ready") element.pause();
    });
    element.addEventListener("error", () => this.preparation.invalidate());
  }

  async load(signal) {
    const video = this.element;
    if (/^https?:$/.test(location.protocol) && globalThis.crypto?.subtle) {
      const pool=await import('/common/byte-store.d5644cbf355a58d0.js');
      const url=releaseUrl(this.spec.src);
      const media=await pool.requestBytes(url,{signal});
      signal.throwIfAborted();
      this.mediaURL=URL.createObjectURL(new Blob([media],{type:url.endsWith('.mov')?'video/quicktime':'video/mp4'}));
    }
    await new Promise((resolve, reject) => {
      const abort = () => finish(reject, signal.reason);
      const fail = () => {
        const error = new Error("Video could not be prepared");
        error.permanent = video.error?.code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED;
        finish(reject, error);
      };
      const success = () => finish(resolve);
      function finish(result, data) {
        signal.removeEventListener("abort", abort);
        clearTimeout(decodeTimer);
        video.removeEventListener("loadeddata", success);
        video.removeEventListener("error", fail);
        result(data);
      }
      signal.addEventListener("abort", abort, {once:true});
      video.addEventListener("error", fail, {once:true});
      video.addEventListener("loadeddata", success, {once:true});
      const decodeTimer=setTimeout(fail,15000);
      video.preload = "auto";
      video.src = this.mediaURL || releaseUrl(this.spec.src);
      video.load();
    });
    await framePaint(signal);
  }

  reset() {
    this.element.pause();
    this.element.removeAttribute("src");
    this.element.load();
    if (this.mediaURL) URL.revokeObjectURL(this.mediaURL);
    this.mediaURL = null;
  }
}



class DocumentPages {
  constructor(registration, root) {
    this.ordered = registration.pages.map(page => {
      const wrapper = root.querySelector("#" + CSS.escape(page.anchor));
      const print = wrapper?.querySelector(page.printSelector);
      if (!wrapper || !print || print.parentElement !== wrapper) throw new Error("Missing registered page: " + page.pageId);
      return {...page, wrapper, print};
    });
    this.byAnchor = new Map(this.ordered.map(page => [page.anchor,page]));
    this.wraps = this.ordered.map(page => page.wrapper);
  }

  get(anchor) {
    return this.byAnchor.get(anchor);
  }
}

class PagePreparation {
  constructor(pages, videoFeatures, tool) {
    const keepOnPage = new Set();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const anchor = entry.target.id;
        const surface = videoFeatures.get(anchor);
        if (surface) {
          if (entry.isIntersecting) keepOnPage.add(surface);
          else keepOnPage.delete(surface);
          if (!surface.inModal) surface.preparation.interest(entry.isIntersecting);
        } else if (anchor === "p12" && !tool.inModal) {
          tool.setVisible(entry.isIntersecting);
        }
      }
    },{rootMargin:"18% 0px",threshold:0});
    for (const page of pages.ordered) if (page.feature) observer.observe(page.wrapper);
    this.closeVideo = surface => {
      surface.inModal = false;
      surface.preparation.interest(keepOnPage.has(surface));
    };
  }
}



class SimulatorSurface {
  constructor(element, spec, dialog) {
    Object.assign(this,{element, spec, dialog});
    this.home = element.parentElement;
    this.help = document.getElementById("comparison-help-open");
    this.paint = prepareSurface(element, "조작 도구");
    this.preparation = new Preparation(signal => this.load(signal),
      state => this.update(state), () => element.removeAttribute("src"));
    this.update("idle");
    this.help.addEventListener("click", () => {
      if (this.preparation.phase === "ready" && !this.printing) this.message("open");
    });
    window.addEventListener("message", event => this.receive(event));
    window.addEventListener("resize", () => this.resize());
    window.addEventListener("beforeprint", () => {
      this.printing = true;
      this.move(document.getElementById("comparison-tool-storage"), false);
    });
    window.addEventListener("afterprint", () => {
      this.printing = false;
      this.move(this.inModal ? this.dialog.stage : this.home);
      this.afterPrint?.();
    });
  }

  update(state) {
    this.paint(state);
    this.help.disabled = state !== "ready";
    if (state === "ready" && (location.hash === "#p12" || this.inModal)) this.message("activate");
  }

  async load(signal) {
    await new Promise((resolve, reject) => {
      const ready = event => {
        if (event.source !== this.element.contentWindow || event.data?.type !== "switch-tool-preparation") return;
        if (event.data.state === "prepared") done(resolve);
        if (event.data.state === "failed") done(reject, new Error("Simulator font or engine unavailable"));
      };
      const abort = () => done(reject, signal.reason);
      function done(result, value) {
        removeEventListener("message",ready);
        signal.removeEventListener("abort",abort);
        result(value);
      }
      window.addEventListener("message",ready);
      signal.addEventListener("abort",abort,{once:true});
      this.element.src = releaseUrl(this.spec.src);
    });
    await framePaint(signal);
  }

  setVisible(visible) {
    this.preparation.interest(visible);
    if (this.preparation.phase !== "ready" || this.printing || this.inModal) return;
    if (visible) {
      this.message("resume");
      this.update("ready");
    } else {
      this.message("suspend");
      this.element.inert = true;
    }
  }

  setPage(anchor) {
    if (anchor !== "p12" || this.printing || this.inModal) return;
    this.preparation.interest(true);
    if (this.preparation.phase === "ready") this.message("activate");
  }

  mount(stage) {
    this.inModal = true;
    this.preparation.interest(true);
    this.move(stage);
    this.resize();
  }

  restore() {
    this.inModal = false;
    this.move(this.home);
  }

  move(destination, resume = true) {
    const frame = this.element;
    if (frame.parentElement === destination && resume) return;
    const generation = this.moveGeneration = (this.moveGeneration || 0) + 1;
    frame.inert = true;
    this.message("suspend");
    if (frame.parentElement !== destination) {
      if (typeof destination.moveBefore !== "function") return;
      destination.moveBefore(frame, null);
    }
    if (resume) requestAnimationFrame(() => {
      if (generation !== this.moveGeneration || this.preparation.phase !== "ready" || this.printing) return;
      this.message("resume");
      this.update("ready");
    });
  }

  resize() {
    const {node,stage} = this.dialog;
    if (!node.open || !this.inModal) return;
    const style = getComputedStyle(node);
    const width = node.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const scale = Math.min(width / 1430, Math.min(window.paperView.height * .82, window.paperView.height - 128) / 638);
    stage.style.setProperty("--tool-scale", scale);
  }

  message(action) {
    this.element.contentWindow?.postMessage({type:"switch-tool-help",action},"*");
  }

  receive(event) {
    if (event.source !== this.element.contentWindow || event.data?.type !== "switch-tool-help") return;
    const state = event.data.state;
    if (state === "open" || state === "closed") {
      this.help.setAttribute("aria-expanded",String(state === "open"));
      this.help.classList.toggle("is-guide-closed",state === "closed");
    } else if (state === "escape" && this.inModal && this.dialog.node.open) {
      this.dialog.close();
    }
  }
}


class DocumentReader {
 constructor(pages,tool,media) {
 const hidePreview=media.hidePreview;
const wraps=pages.wraps;
let anchorLocked = pages.get(location.hash.slice(1))?.anchor || null;
const unlockAnchor = () => { anchorLocked=null; };



function fit(){if(matchMedia('print').matches){wraps.forEach(w=>{w.style.removeProperty('--paper-width');w.querySelector('.v106-page').style.removeProperty('--scale');});return;}const scale=window.portfolioReaderViewport?.().scale ?? Math.min(window.innerWidth/1960,window.innerHeight/1100,1);wraps.forEach(w=>{w.style.setProperty('--paper-width',(1920*scale)+'px');w.querySelector('.v106-page').style.setProperty('--scale',scale);});}

function navigateTo(id,writeHistory=true){const target=pages.get(id)?.wrapper;if(!target?.classList.contains('v106-page-wrap'))return;anchorLocked=id;window.mobilePaperSelect?.(target);fit();tool.setPage(id);target.scrollIntoView({block:'start',behavior:'instant'});if(writeHistory&&location.hash!=='#'+id)history.pushState(null,'','#'+id);}

new ResizeObserver(fit).observe(document.querySelector('main'));window.addEventListener('resize',fit);fit();





document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const id=a.hash.slice(1);if(document.getElementById(id)?.classList.contains('v106-page-wrap')){e.preventDefault();navigateTo(id);}}));

let positionPending=false;

window.addEventListener('scroll',()=>{if(anchorLocked||positionPending||document.getElementById('media-modal')?.open||matchMedia('print').matches)return;positionPending=true;requestAnimationFrame(()=>{positionPending=false;if(anchorLocked)return;const {y}=window.paperView.center;const visible=wraps.filter(w=>{const r=w.getBoundingClientRect();return r.bottom>0&&r.top<window.paperView.height});const current=visible.find(w=>{const r=w.getBoundingClientRect();return r.top<=y&&r.bottom>=y})||visible[0];if(current){if(location.hash!=='#'+current.id)history.replaceState(null,'','#'+current.id);tool.setPage(current.id);}});},{passive:true});

window.addEventListener('load',()=>{if(anchorLocked)navigateTo(anchorLocked,false)},{once:true});
window.addEventListener('hashchange',()=>navigateTo(location.hash.slice(1),false));window.addEventListener('popstate',()=>navigateTo(location.hash.slice(1),false));requestAnimationFrame(()=>{if(location.hash)navigateTo(location.hash.slice(1),false);else wraps[0]?.scrollIntoView({block:'center',behavior:'instant'});});



matchMedia('print').addEventListener('change',fit);
// DOCUMENT_PAGE_WHEEL_NAVIGATION_BEGIN
(()=>{
  // A wheel gesture advances one visible document page; its inertia stays on that page.
  const gestureGap=180;
  const threshold=30;
  let lastWheelAt=-Infinity;
  let direction=0;
  let accumulated=0;
  let consumed=false;
  let destination=null;
  let destinationExpires=0;
  const clearNavigation=()=>{destination=null;lastWheelAt=-Infinity;consumed=false;accumulated=0;direction=0};
  const nativeScrollTarget=target=>{
    if(document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]'))return true;
    try{if(document.getElementById('comparison-simulator')?.contentDocument?.querySelector('dialog[open]'))return true;}catch{}
    if(!target||target.nodeType!==1)return false;
    const targetDocument=target.ownerDocument;
    if(targetDocument.querySelector('dialog[open], [role="dialog"][aria-modal="true"]'))return true;
    if(target.closest('input, textarea, select, [contenteditable="true"]'))return true;
    for(let node=target;node&&node!==targetDocument.body;node=node.parentElement){
      const style=targetDocument.defaultView.getComputedStyle(node);
      if(/^(auto|scroll)$/.test(style.overflowY)&&node.scrollHeight>node.clientHeight+2)return true;
    }
    return false;
  };
  const onPageWheel=event=>{
    if(event.defaultPrevented||event.ctrlKey||event.metaKey||window.matchMedia('print').matches)return;
    if(!event.deltaY||Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
    const targetDocument=event.target?.ownerDocument;
    const documentModal=document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]');
    let toolModal=null;
    try{toolModal=document.getElementById('comparison-simulator')?.contentDocument?.querySelector('dialog[open]');}catch{}
    if(documentModal||toolModal){
      const targetModal=targetDocument?.querySelector('dialog[open], [role="dialog"][aria-modal="true"]');
      let canScrollInside=false;
      if(targetModal?.contains(event.target)){
        for(let node=event.target;node&&node.nodeType===1;node=node.parentElement){
          const style=targetDocument.defaultView.getComputedStyle(node);
          const maximum=node.scrollHeight-node.clientHeight;
          if(/^(auto|scroll)$/.test(style.overflowY)&&maximum>2&&
             (event.deltaY>0?node.scrollTop<maximum-1:node.scrollTop>1)){
            canScrollInside=true;break;
          }
          if(node===targetModal)break;
        }
      }
      if(!canScrollInside)event.preventDefault();
      return;
    }
    if(nativeScrollTarget(event.target))return;
    unlockAnchor();
    const pages=wraps.filter(page=>page.getClientRects().length&&getComputedStyle(page).visibility!=='hidden');
    if(pages.length<2)return;
    event.preventDefault();
    hidePreview();
    const now=performance.now();
    const nextDirection=Math.sign(event.deltaY);
    if(now-lastWheelAt>gestureGap){consumed=false;accumulated=0;direction=nextDirection}
    lastWheelAt=now;
    if(consumed)return;
    if(direction!==nextDirection){accumulated=0;direction=nextDirection}
    const unit=event.deltaMode===1?16:event.deltaMode===2?window.innerHeight:1;
    accumulated+=Math.abs(event.deltaY)*unit;
    if(accumulated<threshold)return;
    consumed=true;
    let index=destination&&now<destinationExpires?pages.indexOf(destination):-1;
    if(index<0&&location.hash)index=pages.findIndex(page=>page.id===location.hash.slice(1));
    if(index<0&&window.scrollY<=1)index=0;
    if(index<0){
      let nearest=Infinity;
      pages.forEach((page,i)=>{
        const rect=page.getBoundingClientRect();
        const distance=Math.abs(rect.top-(window.portfolioReaderPageTop?.(rect.height) ?? Math.max(0,(window.innerHeight-rect.height)/2)));
        if(distance<nearest){nearest=distance;index=i}
      });
    }
    const nextIndex=Math.max(0,Math.min(pages.length-1,index+direction));
    if(nextIndex===index)return;
    destination=pages[nextIndex];
    destinationExpires=now+700;
    const rect=destination.getBoundingClientRect();
    const maximum=Math.max(0,document.documentElement.scrollHeight-window.innerHeight);
    const top=Math.max(0,Math.min(maximum,window.scrollY+rect.top-(window.portfolioReaderPageTop?.(rect.height) ?? Math.max(0,(window.innerHeight-rect.height)/2))));
    // Move the real page as the wheel crosses the existing threshold. The
    // browser's smooth scroll starts with two frames of zero displacement.
    const distance=top-window.scrollY;
    const instant=window.matchMedia('(prefers-reduced-motion: reduce)').matches||Math.abs(distance)<30;
    if(!instant){
      const first=Math.min(12,Math.max(4,Math.abs(distance)*0.012));
      window.scrollBy({top:Math.sign(distance)*first,behavior:'instant'});
    }
    window.scrollTo({top,behavior:instant?'instant':'smooth'});
  };
  window.addEventListener('wheel',onPageWheel,{passive:false});
  const toolFrame=tool.element;
  function bindToolWheel(){
    try{
      const frameWindow=toolFrame.contentWindow;
      frameWindow.addEventListener('wheel',onPageWheel,{passive:false});
      frameWindow.document.addEventListener('pointerdown',clearNavigation);
      frameWindow.document.addEventListener('keydown',clearNavigation);
    }catch{
      // A separately hosted tool keeps its own native scrolling.
    }
  }
  toolFrame?.addEventListener('load',bindToolWheel);
  if(toolFrame?.contentDocument?.readyState==='complete')bindToolWheel();
  // A clicked anchor, keyboard action, or scrollbar drag establishes a new reading position.
  document.addEventListener('pointerdown',()=>{unlockAnchor();clearNavigation();});
  document.addEventListener('keydown',()=>{unlockAnchor();clearNavigation();});
  window.addEventListener('hashchange',clearNavigation);
  window.addEventListener('resize',clearNavigation);
})();
// DOCUMENT_PAGE_WHEEL_NAVIGATION_END





 this.fit=fit;
 this.select=navigateTo;
 }
}

class MediaPresentation {
 constructor(videos,tool,preparation) {


const mediaModal=document.getElementById('media-modal');

const mediaStage=document.getElementById('media-modal-stage');

const mediaTitle=document.getElementById('media-modal-title');
const mediaContext=document.createElement('p');mediaContext.id='media-modal-context';mediaContext.className='v106-flow-condition';mediaContext.hidden=true;mediaContext.dataset.info='GLOBAL-MEDIA-CONTEXT';mediaStage.before(mediaContext);mediaModal.setAttribute('aria-describedby',mediaContext.id);

let mediaOpener=null; let mediaInstance=0; let mediaScroll=null; let mediaVideoSource=null; let videoHome=null;

function closeMedia() {
 if (!mediaModal.open) return;
 if (mediaVideoSource && videoHome) {
   videoHome.parent.moveBefore(mediaVideoSource.element,videoHome.marker);
   videoHome.marker.remove();
   preparation.closeVideo(mediaVideoSource);
 }
 if (tool.inModal) tool.restore();
 mediaModal.close();
 document.body.style.removeProperty('--v106-document-overflow');
 delete mediaStage.dataset.tool;
 mediaStage.style.removeProperty('--tool-scale');
 mediaStage.replaceChildren();
 if(mediaOpener) {
   mediaOpener.setAttribute('aria-expanded','false');
   mediaOpener.focus({preventScroll:true});
 }
 if(mediaScroll) window.scrollTo({left:mediaScroll[0],top:mediaScroll[1],behavior:'instant'});
 mediaVideoSource=null;
 videoHome=null;
}


document.querySelectorAll('.v106-zoom').forEach(button=>button.addEventListener('click',()=>{

  hidePreview();mediaModal.dataset.sourceInfo=button.dataset.info;mediaContext.dataset.sourceInfo=button.dataset.info;button.setAttribute('aria-expanded','true');mediaContext.textContent=button.dataset.mediaContext||'';mediaContext.hidden=!mediaContext.textContent;mediaOpener=button;mediaScroll=[window.scrollX,window.scrollY];mediaVideoSource=button.dataset.mediaKind==='video'?[...videos.values()].find(surface=>releaseUrl(surface.spec.src)===releaseUrl(button.dataset.mediaSrc)):null;
  for(const surface of videos.values()) if(surface!==mediaVideoSource) surface.element.pause();
  mediaStage.replaceChildren();mediaTitle.textContent=button.dataset.mediaTitle;

  if(button.dataset.mediaKind==='simulator'){mediaStage.dataset.tool='true';tool.mount(mediaStage);}

  else {const visual=document.createElement('figure');visual.className='v106-modal-visual';const el=mediaVideoSource?.element || makeMedia(button);
    if (mediaVideoSource) {
      const marker=document.createComment('inline video position');
      el.before(marker);
      videoHome={parent:el.parentElement,marker};
      mediaVideoSource.inModal=true;
      mediaVideoSource.preparation.interest(true);
      mediaStage.append(visual);
      visual.moveBefore(el,null);
    } else visual.append(el);const caption=document.createElement('figcaption');caption.className='v106-image-caption';caption.textContent=button.dataset.mediaCaption;visual.append(caption);if(!visual.parentElement)mediaStage.append(visual);fitCaption(visual,el);}

  document.body.style.setProperty('--v106-document-overflow','hidden');mediaModal.showModal();fitMediaSpace();tool.resize();

}));

mediaModal.querySelector('.v106-modal-close').addEventListener('click',closeMedia);

mediaModal.addEventListener('cancel',e=>{e.preventDefault();closeMedia()});

mediaModal.addEventListener('click',e=>{if(e.target===mediaModal)closeMedia()});

document.querySelectorAll('.v106-page-wrap').forEach(w=>{

  const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(!e.isIntersecting)w.querySelectorAll('video').forEach(v=>v.pause());}),{threshold:0.05});io.observe(w);

});



const preview=document.getElementById('media-hover-preview');let previewTimer=null;const previewContext=document.createElement('p');previewContext.className='v106-flow-condition';previewContext.hidden=true;previewContext.dataset.info='GLOBAL-PREVIEW-CONTEXT';preview.prepend(previewContext);

function hidePreview(){clearTimeout(previewTimer);preview.hidden=true;preview.setAttribute('aria-hidden','true');preview.querySelector('img,svg')?.remove();}

function showPreview(button){clearTimeout(previewTimer);previewTimer=setTimeout(()=>{if(mediaModal.open)return;preview.dataset.sourceInfo=button.dataset.info;previewContext.dataset.sourceInfo=button.dataset.info;previewContext.textContent=button.dataset.mediaContext||'';previewContext.hidden=!previewContext.textContent;const visual=preview.querySelector('figure');visual.querySelector('img,svg')?.remove();const el=makeMedia(button);visual.prepend(el);fitCaption(visual,el);preview.querySelector('figcaption').textContent=button.dataset.mediaCaption;preview.hidden=false;preview.setAttribute('aria-hidden','false');},180);}

document.querySelectorAll('.v106-zoom[data-hover-preview="true"]').forEach(button=>{const surface=button.closest('.v106-chart-visual,.v106-media-visual')||button.parentElement;button.addEventListener('mouseenter',()=>showPreview(button));button.addEventListener('mouseleave',hidePreview);button.addEventListener('focus',()=>requestAnimationFrame(()=>{if(document.activeElement===button)showPreview(button);}));button.addEventListener('blur',hidePreview);});

window.addEventListener('scroll',hidePreview,{passive:true});window.addEventListener('resize',hidePreview);document.addEventListener('keydown',e=>{if(e.key==='Escape')hidePreview()});



function makeMedia(button){

 if(button.hasAttribute('data-svg-info')){const key=button.dataset.svgInfo;const source=document.querySelector('main svg[data-info="'+key+'"]')||document.getElementById('p04-classification-source').content.querySelector('svg[data-info="'+key+'"]');const el=source.cloneNode(true);const ids=new Map();const namespace='detail-'+(++mediaInstance)+'-';el.querySelectorAll('[id]').forEach(e=>{const old=e.id;e.id=namespace+old;ids.set(old,e.id)});el.querySelectorAll('*').forEach(e=>[...e.attributes].forEach(a=>{let v=a.value;ids.forEach((next,old)=>{v=v.replaceAll('url(#'+old+')','url(#'+next+')')});if(v!==a.value)e.setAttribute(a.name,v)}));return el;}

 const el=document.createElement('img');
 el.src=releaseUrl(button.dataset.mediaSrc);
 el.alt=button.dataset.mediaCaption;
 return el;

}

function fitMediaSpace(){if(!mediaModal.open)return;const h=mediaModal.querySelector('header').getBoundingClientRect().height;const note=mediaContext.hidden?0:mediaContext.getBoundingClientRect().height+10;mediaStage.style.setProperty('--media-space',Math.max(120,window.paperView.height-h-note-104)+'px');}
addEventListener('resize',fitMediaSpace);
function fitCaption(visual,el){const fit=()=>{let w=el.naturalWidth||el.videoWidth,h=el.naturalHeight||el.videoHeight;if(el.tagName.toLowerCase()==='svg'){w=el.viewBox.baseVal.width;h=el.viewBox.baseVal.height;}if(w&&h)visual.style.setProperty('--media-aspect',w/h);};el.addEventListener('load',fit,{once:true});el.addEventListener('loadedmetadata',fit,{once:true});fit();}



function fitCharts(){document.querySelectorAll('main .v106-chart-visual').forEach(visual=>{const svg=visual.querySelector('svg,img');if(!svg)return;const vb=svg.tagName.toLowerCase()==='svg'?svg.viewBox.baseVal:{width:svg.naturalWidth,height:svg.naturalHeight};if(!vb.width||!vb.height)return;const r=svg.getBoundingClientRect(),v=visual.getBoundingClientRect(),pageScale=v.width/visual.clientWidth;const boxW=r.width/pageScale,boxH=r.height/pageScale;const scale=Math.min(boxW/vb.width,boxH/vb.height);visual.style.setProperty('--chart-width',vb.width*scale+'px');visual.style.setProperty('--chart-height',vb.height*scale+'px');visual.style.setProperty('--chart-right',((v.right-r.right)/pageScale+(boxW-vb.width*scale)/2)+'px');visual.style.setProperty('--chart-bottom',((v.bottom-r.bottom)/pageScale+(boxH-vb.height*scale)/2)+'px');});}

const chartObserver=new ResizeObserver(fitCharts);document.querySelectorAll('main .v106-chart-visual').forEach(e=>chartObserver.observe(e));document.fonts.ready.then(fitCharts);


 this.close=closeMedia;
 this.hidePreview=hidePreview;
 }
}


const pages=new DocumentPages(registration,document.querySelector("main"));
const videos=new Map();
let media;
const dialog={
  node:document.getElementById("media-modal"),
  stage:document.getElementById("media-modal-stage"),
  close:()=>media.close()
};
let tool;
for(const page of pages.ordered){
  const feature=page.feature;
  if(!feature) continue;
  const element=page.wrapper.querySelector(feature.selector);
  if(!element) throw new Error("Missing registered feature: "+feature.id);
  if(feature.kind==="video") videos.set(page.anchor,new VideoSurface(element,feature));
  if(feature.kind==="iframe") tool=new SimulatorSurface(element,feature,dialog);
}
const preparation=new PagePreparation(pages,videos,tool);
media=new MediaPresentation(videos,tool,preparation);
const reader=new DocumentReader(pages,tool,media);
window.portfolioDocumentRoute.host.current.register('page-navigation',{select:reader.select});
tool.afterPrint=reader.fit;
tool.setPage(location.hash.slice(1));


})();