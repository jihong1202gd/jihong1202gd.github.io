// A swipe follows the displayed sheet even if the phone is locked in portrait.
window.bindPaperSwipe = function (isReading, turnPage) {
  window.paperReader = {isReading, turnPage};
  document.dispatchEvent(new Event('paper-reader-ready'));
  let start;
  // Tracking and committing are distinct. Until release the current sheet can
  // follow the finger a short distance without changing any reading state.
  const cancel=()=>{
    if(start?.tracking)start.page.style.translate=start.before;
    start=null;
  };
  const findPage=target=>{
    const selector=owner?.adapter.spec.selector;
    return selector&&(target.closest(selector)||document.elementFromPoint(innerWidth/2,innerHeight/2)?.closest(selector));
  };
  function track(up){
    const s=start;
    if(!s?.page||!s.page.isConnected||Math.abs(up)<8){
      if(s?.tracking){s.page.style.translate=s.before;s.tracking=false}
      return;
    }
    if(!s.axis){
      // Paper can be rotated on the parent or on the page itself. Translate
      // uses the parent's coordinate system. Respect its scale and direction.
      let world=new DOMMatrix(),zoom=1;
      for(let el=s.page;el;el=el.parentElement){
        const style=getComputedStyle(el);
        zoom*=parseFloat(style.zoom)||1;
        if(el!==s.page&&style.transform!=='none')world=new DOMMatrix(style.transform).multiply(world);
      }
      const dir=s.rotated?new DOMPoint(1,0,0,0):new DOMPoint(0,-1,0,0);
      const axis=dir.matrixTransform(world.inverse());
      if(!isFinite(axis.x+axis.y))return;
      s.axis=[axis.x/zoom,axis.y/zoom];
    }
    const d=Math.sign(up)*Math.min(18,(Math.abs(up)-6)*.27);
    const [x,y]=s.axis;
    s.page.style.translate=(x*d).toFixed(3)+'px '+(y*d).toFixed(3)+'px';
    s.tracking=true;
  }
  const owner=window.portfolioDocumentRoute?.host?.current;
  const lease=new AbortController();
  owner?.lifetime.signal.addEventListener('abort',()=>lease.abort(),{once:true});
  document.addEventListener('reader:cancel-gesture',cancel,{signal:lease.signal});
  lease.signal.addEventListener('abort',cancel,{once:true});
  const options={capture:true,passive:true,signal:lease.signal};
  const rotated = () => matchMedia('(orientation: portrait)').matches;
  const available = () => isReading() && !document.getElementById('portfolio-transition') && !document.querySelector('[data-paper-enlarged]') && (window.visualViewport?.scale ?? 1) <= 1.01 &&
    !document.querySelector('dialog[open], [aria-modal="true"]:not([hidden]):not(dialog)');

  function ownsDrag(target) {
    if (target.closest('button, [data-touch-action], [data-practice-field], nav, input, textarea, select, video, audio, iframe, [contenteditable="true"], [role="slider"]')) return true;
    for (let el = target; el && el !== document.body; el = el.parentElement) {
      if (el.scrollHeight > el.clientHeight + 1 && /^(auto|scroll)$/.test(getComputedStyle(el).overflowY)) return true;
    }
    return false;
  }

  function distance(touch) {
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    return start.rotated ? {up: dx, across: dy} : {up: -dy, across: dx};
  }

  document.addEventListener('touchstart', event => {
    cancel();
    if (event.touches.length !== 1 || !available() || ownsDrag(event.target)) return;
    const touch = event.touches[0];
    const page=findPage(event.target);
    start = {page,before:page?.style.translate||"",id: touch.identifier, x: touch.clientX, y: touch.clientY, rotated: rotated()};
  }, options);

  document.addEventListener('touchmove', event => {
    if (!start) return;
    if (event.touches.length !== 1 || !available() || start.rotated !== rotated()) {
      cancel();
      return;
    }
    const {up, across} = distance(event.touches[0]);
    const tracking=Math.abs(up)>8&&Math.abs(up)>Math.abs(across)*1.3;
    if(tracking&&event.cancelable)event.preventDefault();
    track(tracking?up:0);
  }, {...options,passive:false});

  document.addEventListener('touchend', event => {
    if (!start) return;
    const touch = Array.from(event.changedTouches).find(item => item.identifier === start.id);
    const movement = touch && distance(touch);
    const eligible = !event.touches.length && available() && start.rotated === rotated();
    cancel();
    if (document.hidden || owner?.phase==="suspended" || !eligible || !movement) return;
    const {up, across} = movement;
    if (Math.abs(up) < 42 || Math.abs(up) < Math.abs(across) * 1.3) return;
    if (event.cancelable) event.preventDefault();
    document.dispatchEvent(new Event('paper-turn'));
    const step = up > 0 ? 1 : -1;
    const changedDocument = window.portfolioTurnDocument
      ? window.portfolioTurnDocument(step)
      : step > 0 && window.portfolioAdvanceDocument?.();
    if (changedDocument) return;
    turnPage(step);
  }, {...options,passive:false});

  document.addEventListener('touchcancel', cancel, options);
};

