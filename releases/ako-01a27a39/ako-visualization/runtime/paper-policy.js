// The original paper scale and wheel-gesture policy. Run once per document.
export function bindPaperPolicy(signal){
// Until the reader has fitted the page, browser fragment navigation may
// target the original 1080px stack. Keep the requested page during layout
// changes only. The first user action takes unconditional precedence.
let initialSlidePending = Boolean(window.location.hash);
let targetFrame=0;
const finishEntry=()=>{initialSlidePending=false;cancelAnimationFrame(targetFrame);};
for(const type of ['wheel','pointerdown','touchstart','keydown']){
    window.addEventListener(type,finishEntry,{signal,passive:true,capture:true,once:true});
}
const placeEntry=()=>{
    if(!initialSlidePending || signal.aborted || window.matchMedia('print').matches ||
        document.documentElement.classList.contains('mobile-paper'))return;
    const target=document.getElementById(window.location.hash.slice(1));
    if(!target?.classList.contains('slide'))return;
    const b=target.getBoundingClientRect();
    if(!b.height)return;
    const inset=window.portfolioReaderPageTop?.(b.height)??Math.max(0,(innerHeight-b.height)/2);
    if(Math.abs(b.top-inset)>1)window.scrollTo({top:window.scrollY+b.top-inset,behavior:'instant'});
};
function alignEntry(){
    if(!initialSlidePending)return;
    cancelAnimationFrame(targetFrame);
    targetFrame=requestAnimationFrame(placeEntry);
}
window.addEventListener('hashchange',finishEntry,{signal,once:true});
signal.addEventListener('abort',finishEntry,{once:true});
window.addEventListener('pageshow',e=>{if(e.persisted)finishEntry();else alignEntry();},{signal});
if(initialSlidePending){
    const seen=new ResizeObserver(alignEntry);
    seen.observe(document.body);
    const close=()=>{seen.disconnect();finishEntry();};
    signal.addEventListener('abort',close,{once:true});
    const settled=()=>{alignEntry();setTimeout(close,3000);};
    if(document.readyState==='complete')settled();
    else window.addEventListener('load',settled,{signal,once:true});
}
let fittedScale;
function adjustScale() {
    const slides = document.querySelectorAll('.slide');
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const scale = window.portfolioReaderViewport?.().scale ?? Math.min(viewportWidth / 1960, viewportHeight / 1100, 1);

    if(fittedScale===scale){alignEntry();return;}
    fittedScale=scale;
    slides.forEach(slide => {
        slide.style.setProperty('--ako-screen-transform', 'scale(' + scale + ')');
        slide.style.setProperty('--ako-screen-transform-origin', 'top center');
        slide.style.setProperty('--ako-screen-margin-bottom', '-' + (1080 * (1 - scale)) + 'px');
        slide.classList.add('ako-screen-scaled');
    });
    alignEntry();
}
let scaleFrame = 0;
function requestScale() {
    cancelAnimationFrame(scaleFrame);
    scaleFrame = requestAnimationFrame(adjustScale);
}
window.addEventListener('resize', requestScale, {signal});
window.addEventListener('load', requestScale, {signal});
if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', requestScale, {signal});
}
if (document.readyState === 'complete' || document.readyState === 'interactive') {
    requestScale();
}
signal.addEventListener('abort',()=>cancelAnimationFrame(scaleFrame),{once:true});
// AKO_PAGE_WHEEL_NAVIGATION_BEGIN
(()=>{
  // A wheel gesture advances one visible portfolio page; its inertia stays on that page.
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

    if(!(target instanceof Element))return false;
    if(target.closest('input, textarea, select, [contenteditable="true"]'))return true;
    for(let node=target;node&&node!==document.body;node=node.parentElement){
      const style=getComputedStyle(node);
      if(/^(auto|scroll)$/.test(style.overflowY)&&node.scrollHeight>node.clientHeight+2)return true;
    }
    return false;
  };
  window.addEventListener('wheel',event=>{
    if(event.defaultPrevented||event.ctrlKey||event.metaKey||window.matchMedia('print').matches)return;
    if(!event.deltaY||Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
    const modal=document.querySelector('dialog[open], [role="dialog"][aria-modal="true"], .marker-popup-overlay.show');
    if(modal){
      // Keep modal scrolling native without passing unused wheel input to the background.
      if(!(event.target instanceof Element)||!modal.contains(event.target)||!nativeScrollTarget(event.target))event.preventDefault();
      return;
    }
    if(nativeScrollTarget(event.target))return;
    const now=performance.now();
    if(consumed&&now-lastWheelAt<=gestureGap){
      lastWheelAt=now;event.preventDefault();return;
    }
    const pages=[...document.querySelectorAll('.slide')].filter(page=>page.getClientRects().length&&getComputedStyle(page).visibility!=='hidden');
    if(pages.length<2)return;
    event.preventDefault();
    const nextDirection=Math.sign(event.deltaY);
    if(now-lastWheelAt>gestureGap){consumed=false;accumulated=0;direction=nextDirection}
    lastWheelAt=now;
    if(consumed)return;
    if(direction!==nextDirection){accumulated=0;direction=nextDirection}
    const unit=event.deltaMode===1?16:event.deltaMode===2?window.innerHeight:1;
    accumulated+=Math.abs(event.deltaY)*unit;
    if(accumulated<threshold)return;
    consumed=true;
    const insets=new Map();
    function pageTop(h){
      if(!insets.has(h))insets.set(h,window.portfolioReaderPageTop?.(h)??Math.max(0,(innerHeight-h)/2));
      return insets.get(h);
    }
    let index=destination&&now<destinationExpires?pages.indexOf(destination):-1;
    if(index<0){
      let nearest=Infinity;
      pages.forEach((page,i)=>{
        const rect=page.getBoundingClientRect();
        const distance=Math.abs(rect.top-pageTop(rect.height));
        if(distance<nearest){nearest=distance;index=i}
      });
    }
    const nextIndex=Math.max(0,Math.min(pages.length-1,index+direction));
    if(nextIndex===index)return;
    destination=pages[nextIndex];
    destinationExpires=now+700;
    const rect=destination.getBoundingClientRect();
    const maximum=Math.max(0,document.documentElement.scrollHeight-window.innerHeight);
    const top=Math.max(0,Math.min(maximum,window.scrollY+rect.top-pageTop(rect.height)));
    window.scrollTo({top,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  },{passive:false,signal});
  // Manual navigation establishes a new reading position.
  document.addEventListener('pointerdown',clearNavigation,{signal});
  document.addEventListener('keydown',clearNavigation,{signal});
  window.addEventListener('hashchange',clearNavigation,{signal});
  window.addEventListener('resize',clearNavigation,{signal});
})();
// AKO_PAGE_WHEEL_NAVIGATION_END
}
