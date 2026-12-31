(() => {
  const pages = [...document.querySelectorAll('body > .slide[id], .v106-page-wrap .v106-page, main.v13-main > .page, #document .bs-page, .ap-document > .ap-page')];
  if (!pages.length) return;
  const current = () => pages.find(page => !page.inert && !page.parentElement.inert && page.getClientRects().length && page.getBoundingClientRect().height > 0);
  const root = document.documentElement;
  const panel = document.createElement('div');
  panel.id = 'paper-controls';
  panel.hidden = true;
  panel.innerHTML = '<nav aria-label="문서 조작"><a href="index.html">목록</a><button type="button" data-c="toc">목차</button><button type="button" data-c="prev">이전</button><output aria-label="현재 장"></output><button type="button" data-c="next">다음</button><button type="button" data-c="minus" aria-label="문서 축소">−</button><button type="button" data-c="fit" aria-label="화면에 맞추기">맞춤</button><button type="button" data-c="plus" aria-label="문서 확대">＋</button></nav>';
  document.body.append(panel);
  const control = name => panel.querySelector('[data-c="'+name+'"]');
  const toc = document.querySelector('#v13-contents,#slide-toc,#contents');
  if (!toc) control('toc').remove();
  const zoomLevels = [1, 1.5, 2, 2.5, 3, 4];
  const most = zoomLevels.at(-1);
  let factor = 1, panX = 0, panY = 0, enlarged, original;
  let opened, below; // the dialog being zoomed, and the zoom of the sheet under it
  let start, timer;
  function active() { return window.paperDevice.matches && window.paperReader?.isReading(); }
  // A tablet scrolls all sheets. Its toolbar owns the zoom, and two fingers set the same value.
  const coarse = matchMedia('(pointer: coarse)');
  function tablet() { return coarse.matches && !window.paperDevice.matches; }
  // On a phone held upright the sheet and its dialogs are turned.
  function turned() { return window.paperDevice.matches && matchMedia('(orientation:portrait)').matches; }
  // Inside the reader's frame only the top window knows the browser's own zoom.
  function magnified() {
    let outer;
    try {outer = window.top.visualViewport?.scale;} catch {}
    return Math.max(visualViewport?.scale ?? 1, outer ?? 1) > 1.01;
  }
  function modal() { return document.querySelector('dialog[open],[role="dialog"][aria-modal="true"]:not([hidden]):not(dialog)'); }
  // Two fingers stretch the current sheet. In a dialog they stretch its picture or
  // 3D view inside the frame, or else the dialog itself. Practice needs the fingers.
  const framed = ':is([data-ako-ref="largeImage"],[data-ako-ref="view3dMount"]>[data-ako-ref="gameView"]),:scope>figure>:is(img,video):not([hidden])';
  function view() {
    const dialog = modal();
    if (!dialog) return tablet() ? null : current();
    return dialog.matches('.blink-touch-dialog,.blink-pc-dialog,#lab-dialog') ? null : dialog.querySelector(framed) ?? dialog;
  }
  const pictureChange = new MutationObserver(release);
  function hide() { clearTimeout(timer); panel.hidden = true; }
  function reveal() {
    if (!active() || modal()) return hide();
    const i = pages.indexOf(current());
    panel.querySelector('output').value = (i+1)+' / '+pages.length;
    control('prev').disabled = i <= 0;
    control('next').disabled = i >= pages.length-1;
    control('minus').disabled = factor <= 1;
    control('plus').disabled = factor >= most;
    control('fit').textContent = factor > 1 ? Math.round(factor*100)+'%' : '맞춤';
    clearTimeout(timer);
    panel.hidden = false;
    timer = setTimeout(() => { if (!panel.matches(':focus-within') || !panel.matches(':has(:focus-visible)')) hide(); }, 4500);
  }
  function reset() {
    release();
    fit();
  }
  function release() {
    if (!opened) return;
    opened = null;
    fit();
    pictureChange.disconnect();
    if (!below) return;
    ({enlarged,original,factor,panX,panY} = below);
    below = null;
    draw();
  }
  function fit() {
    if (enlarged) {
      if (original) enlarged.style.setProperty('transform', original.value, original.priority);
      else enlarged.style.removeProperty('transform');
      enlarged.removeAttribute('data-paper-enlarged');
    }
    enlarged = original = null;
    factor = 1;
    panX = panY = 0;
  }
  function draw() {
    const page = enlarged;
    const saved = original?.value;
    if (saved) page.style.setProperty('transform', saved, original.priority);
    else page.style.removeProperty('transform');
    const css = getComputedStyle(page);
    const base = css.transform === 'none' ? '' : css.transform;
    const [ox,oy] = css.transformOrigin.split(' ').map(parseFloat);
    const w = page.offsetWidth, h = page.offsetHeight, z = factor;
    const box = page.getBoundingClientRect();
    const scale = (turned() ? box.height : box.width) / w;
    const limitX = (z-1)*w/2, limitY = (z-1)*h/2;
    panX = Math.max(-limitX, Math.min(limitX, panX));
    panY = Math.max(-limitY, Math.min(limitY, panY));
    const x = (w/2-ox)*(1-z)+panX, y = (h/2-oy)*(1-z)+panY;
    page.style.setProperty('transform', base+' translate('+x+'px,'+y+'px) scale('+z+')', 'important');
    return scale;
  }
  function enlarge() {
    const target = view(), dialog = modal();
    if (enlarged && (enlarged===target || !dialog)) return true;
    if (!target) return false;
    release();
    if (enlarged) below = {enlarged,original,factor,panX,panY};
    factor = 1;
    panX = panY = 0;
    enlarged = target;
    opened = dialog;
    if (target.matches('img,video')) pictureChange.observe(target,{attributeFilter:['src','class','hidden']});
    const value = enlarged.style.getPropertyValue('transform');
    original = value ? {value,priority:enlarged.style.getPropertyPriority('transform')} : null;
    enlarged.dataset.paperEnlarged = '';
    return true;
  }
  function zoom(next) {
    if (next <= 1) return reset();
    if (!enlarge()) return;
    factor = next;
    draw();
  }
  panel.addEventListener('click', event => {
    const cmd = event.target.closest('button')?.dataset.c;
    if (!cmd || !active()) return;
    if (cmd==='prev' || cmd==='next') { reset(); window.paperReader.turnPage(cmd==='next'?1:-1); }
    else if (cmd==='toc') { reset(); location.hash = toc.id; }
    else if (cmd==='fit') reset();
    else zoom(cmd==='plus' ? zoomLevels.find(z=>z>factor+.01) ?? most : zoomLevels.findLast(z=>z<factor-.01) ?? 1);
    reveal();
  });
  const interactive = 'a,button,input,textarea,select,summary,video,iframe,[role="button"],[contenteditable="true"],[data-image],[data-detail],[data-chat-detail],[data-media-kind],[data-profile-image]';
  let menuTap, lastPointerType;
  let surfaceRelease = null;

  // Showing the toolbar or closing a dialog during a touch can retarget
  // its compatibility click. A second press always starts a fresh action.
  window.addEventListener('click', event => {
    if (!surfaceRelease || !event.isTrusted || event.detail === 0) return;
    const point = surfaceRelease;
    surfaceRelease = null;
    if (point.dialog && (point.dialog.open || point.dialog.contains(event.target))) return;
    if (event.timeStamp - point.time > 750) return;
    if (Math.hypot(event.clientX - point.x, event.clientY - point.y) > 32) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  const pointerOptions = {capture:true, passive:true};
  function isMenuSurface(target) {
    return active() && !modal() && target &&
      !target.closest('#paper-opening,#portfolio-transition,#paper-controls,dialog,label,audio,'+interactive);
  }
  function toggleMenu() {
    if (panel.hidden) reveal(); else hide();
  }
  function movedTooFar(event) {
    return Math.hypot(event.clientX-menuTap.x,event.clientY-menuTap.y)>12;
  }
  document.addEventListener('pointerdown', event => {
    surfaceRelease = null;
    if (event.pointerType === 'touch' && event.isPrimary) {
      const dialog = event.target.closest('dialog[open]');
      if (dialog) {
        surfaceRelease = { dialog, x: event.clientX, y: event.clientY, time: event.timeStamp };
      }
    }
    lastPointerType = event.pointerType;
    menuTap = null;
    if (event.pointerType !== 'touch' || !event.isPrimary || !isMenuSurface(event.target)) return;
    if ((window.visualViewport?.scale ?? 1)>1.01) return;
    menuTap = {id:event.pointerId, x:event.clientX, y:event.clientY, time:event.timeStamp, page:current()};
  }, pointerOptions);
  document.addEventListener('pointermove', event => {
    if (event.pointerId === menuTap?.id && movedTooFar(event)) menuTap = null;
  }, pointerOptions);
  document.addEventListener('pointercancel', event => {
    if (event.pointerId === menuTap?.id) menuTap = null;
  }, pointerOptions);
  document.addEventListener('pointerup', event => {
    if (event.pointerId !== menuTap?.id) return;
    const moved = movedTooFar(event);
    const tap = menuTap;
    menuTap = null;
    if (moved || event.timeStamp-tap.time>450 || tap.page !== current() || (window.visualViewport?.scale ?? 1)>1.01) return;
    if (isMenuSurface(document.elementFromPoint(event.clientX, event.clientY))) {
      surfaceRelease = { x: event.clientX, y: event.clientY, time: event.timeStamp };
      toggleMenu();
    }
  }, pointerOptions);
  document.addEventListener('click', event => {
    // WebKit may omit the compatibility click on paper, while other engines send it after pointerup.
    if (event.detail && (event.pointerType === 'touch' || lastPointerType === 'touch')) return;
    if (isMenuSurface(event.target)) toggleMenu();
  });
  // Safari paints every layer of the page again at each native pinch scale, which
  // can use up a phone's memory. Two fingers therefore stretch the painted sheet,
  // as the zoom buttons do, and follow the fingers at any scale between.
  function bindPinch() {
    const fingers = new Map();
    let grip, lifting = false, frame = 0, lease;
    // An embedded tool reports its touches in its own, possibly turned, coordinates.
    function place(t) {
      const frame = t.target.ownerDocument===document ? null : t.target.ownerDocument?.defaultView?.frameElement;
      if (!frame) return [t.clientX,t.clientY];
      const box=frame.getBoundingClientRect(), rotated=turned();
      const scale=(rotated?box.height:box.width)/frame.offsetWidth;
      const dx=(t.clientX-frame.offsetWidth/2)*scale, dy=(t.clientY-frame.offsetHeight/2)*scale;
      const x=box.x+box.width/2, y=box.y+box.height/2;
      return rotated?[x-dy,y+dx]:[x+dx,y+dy];
    }
    function measure(touches) {
      const [[ax,ay],[bx,by]] = [...touches].map(place);
      return {span:Math.max(1,Math.hypot(ax-bx,ay-by)), x:(ax+bx)/2, y:(ay+by)/2};
    }
    const allowed = touches => touches.length===2 && !magnified() &&
      [...touches].every(t=>!t.target.closest?.('#paper-opening,#portfolio-transition'));
    // A native pinch cancels whatever the first finger had begun. Do the same.
    function takeOver() {
      menuTap = start = null;
      document.dispatchEvent(new Event('reader:cancel-gesture'));
      for (const [pointerId,target] of [...fingers])
        target.dispatchEvent(new PointerEvent('pointercancel',{pointerId,pointerType:'touch',bubbles:true}));
      fingers.clear();
      lifting = true;
    }
    function begin(event) {
      if (grip) event.preventDefault();
      if (grip || !allowed(event.touches)) return;
      if (tablet() && !modal()) {
        event.preventDefault();
        takeOver();
        grip=stretchDocument(measure(event.touches));
        return;
      }
      if (!enlarge()) return;
      event.preventDefault();
      takeOver();
      hide();
      const at=measure(event.touches), {box,toSheet}=sheetAxes();
      const [x,y]=toSheet(at.x-box.x-box.width/2,at.y-box.y-box.height/2);
      // The point of the sheet between the fingers stays between them.
      grip={...at,toSheet,factor,fromX:x+panX,fromY:y+panY,pointX:x/factor,pointY:y/factor};
    }
    function move(event) {
      // Over a video the second finger may only show up once it moves.
      if (!grip && event.touches.length===2 && event.cancelable) begin(event);
      if (!grip) return;
      if (event.cancelable) event.preventDefault();
      if (event.touches.length!==2) return;
      if (grip.follow) {
        grip.follow(measure(event.touches));
        frame ||= requestAnimationFrame(()=>{frame=0;grip?.draw?.();});
        return;
      }
      const at=measure(event.touches), [x,y]=grip.toSheet(at.x-grip.x,at.y-grip.y);
      factor=Math.max(1,Math.min(most,grip.factor*at.span/grip.span));
      panX=grip.fromX+x-factor*grip.pointX;
      panY=grip.fromY+y-factor*grip.pointY;
      frame ||= requestAnimationFrame(()=>{frame=0;if(enlarged)draw();});
    }
    function end(event) {
      if (grip?.follow && event.touches.length<2) {
        const {settle}=grip;
        grip=null;
        settle();
      } else if (grip && event.touches.length<2) {
        grip=null;
        if (factor<1.03) {if (opened) release(); else reset();}
        else if (enlarged && event.touches.length===1 && event.touches[0].target.ownerDocument===document) startPan(event.touches[0]);
      }
      if (!event.touches.length) lifting=false;
    }
    function follow(event) {
      if (event.pointerType!=='touch') return;
      if (event.type==='pointerdown') fingers.set(event.pointerId,event.target);
      else if (event.type!=='pointermove') fingers.delete(event.pointerId);
      if (lifting && event.isTrusted) event.stopImmediatePropagation();
    }
    function enable(on) {
      if (on===Boolean(lease)) return;
      if (!on) {
        grip?.settle?.();
        lease.abort();lease=grip=null;lifting=false;fingers.clear();cancelAnimationFrame(frame);frame=0;
        return;
      }
      lease=new AbortController();
      const {signal}=lease;
      listen(window,signal);
      const embedded=frame=>{
        // A frame from another origin keeps the browser's own zoom.
        try {if (frame.contentDocument) listen(frame.contentWindow,signal);} catch {}
      };
      document.querySelectorAll('iframe').forEach(embedded);
      document.addEventListener('load',event=>{if(event.target.matches?.('iframe'))embedded(event.target);},{capture:true,signal});
    }
    function listen(view,signal) {
      const blocking={capture:true,passive:false,signal};
      for (const type of ['pointerdown','pointermove','pointerup','pointercancel'])
        view.addEventListener(type,follow,{capture:true,signal});
      view.addEventListener('touchstart',begin,blocking);
      view.addEventListener('touchmove',move,blocking);
      for (const type of ['touchend','touchcancel']) view.document.addEventListener(type,end,{passive:true,signal});
      view.document.addEventListener('gesturestart',event=>{if(grip)event.preventDefault();},{passive:false,signal});
    }
    return {enable};
  }
  // The scrolling document is stretched in place under the fingers. Lifting them hands
  // the value to the toolbar's zoom, which lays the sheets out once at the new size.
  function stretchDocument(at) {
    const {body}=document, reader=window.portfolioReaderZoom, zoom=reader?.value;
    if (!zoom) return {follow(){},settle(){}}; // still opening, or showing the overview
    const box=body.getBoundingClientRect(), before=body.style.cssText;
    const view=document.documentElement.clientWidth, homeX=box.x+scrollX, homeY=box.y+scrollY;
    // Lengths in a transform are multiplied by the toolbar's CSS zoom.
    const unit=parseFloat(getComputedStyle(body).zoom)||1;
    // Sideways, either the window or a frame around the sheets scrolls.
    let side=pages[0].parentElement;
    while (side && side!==body && !/^(auto|scroll)$/.test(getComputedStyle(side).overflowX)) side=side.parentElement;
    if (side===body) side=null;
    const wide=side?side.scrollWidth:document.documentElement.scrollWidth;
    const from=side?side.getBoundingClientRect().x-side.scrollLeft:-scrollX;
    let next=zoom, now=at;
    function draw() {
      const k=next/zoom;
      const edge=k*wide<=view?(view-k*wide)/2:Math.max(view-k*wide,Math.min(0,now.x-k*(at.x-from)));
      const x=edge+k*(box.x-from), y=Math.min(homeY,now.y-k*(at.y-box.y));
      const place=()=>body.style.setProperty('transform','translate('+(x-homeX+scrollX)/unit+'px,'+(y-homeY+scrollY)/unit+'px) scale('+k+')','important');
      body.style.setProperty('transform-origin','0 0','important');
      const left=scrollX, top=scrollY;
      place();
      // A document that became shorter moves the scroll position. Follow it.
      if (scrollX!==left || scrollY!==top) place();
    }
    return {
      follow(point) {now=point;next=Math.max(1,Math.min(most,zoom*point.span/at.span));},
      draw,
      settle() {
        draw();
        const value=next<1.03?1:Math.round(next*100)/100;
        // Keep the same spot of the same sheet under the fingers.
        const sheets=pages.map(page=>[page,page.getBoundingClientRect()]).filter(([,r])=>r.height);
        const away=r=>Math.max(r.top-now.y,now.y-r.bottom,0);
        const [sheet,old]=sheets.reduce((a,b)=>away(b[1])<away(a[1])?b:a);
        const spotX=(now.x-old.x)/old.width, spotY=(now.y-old.y)/old.height;
        body.style.cssText=before;
        if (value!==zoom) reader.set(value);
        const r=sheet.getBoundingClientRect();
        const x=r.x+spotX*r.width-now.x, y=r.y+spotY*r.height-now.y;
        if (side) side.scrollLeft+=x;
        window.scrollBy({left:value===1?-scrollX:side?0:x,top:y,behavior:'instant'});
      },
    };
  }
  // Zoomed sheets pan in their own reading direction even under portrait orientation lock.
  // One screen pixel in the sheet's own reading direction and size.
  function sheetAxes() {
    const box=enlarged.getBoundingClientRect(), rotated=turned();
    const scale=(rotated?box.height:box.width)/enlarged.offsetWidth/factor;
    const flip=enlarged.classList.contains('mirrored-cut')?-1:1;
    return {box, toSheet:(dx,dy)=>rotated?[flip*dy/scale,-dx/scale]:[flip*dx/scale,dy/scale]};
  }
  function startPan(t) {
    // A long dialog keeps scrolling once its zoomed edge is reached.
    let scroller=opened && t.target;
    while (scroller && !(scroller.scrollHeight>scroller.clientHeight+1 && /^(auto|scroll)$/.test(getComputedStyle(scroller).overflowY)))
      scroller=scroller===opened?null:scroller.parentElement;
    start={x:t.clientX,y:t.clientY,panX,panY,toSheet:sheetAxes().toSheet,scroller,top:scroller?.scrollTop};
  }
  document.addEventListener('touchstart', event=>{
    start = null;
    if (!enlarged || event.touches.length!==1 || (modal() ? enlarged!==view() : event.target.closest('#paper-controls,#paper-opening')) || event.target.closest('input,select') || magnified()) return;
    startPan(event.touches[0]);
  },{passive:true});
  document.addEventListener('touchmove',event=>{
    if (!start || event.touches.length!==1 || !enlarged) { start=null;return; }
    const t=event.touches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;
    if (Math.hypot(dx,dy)<5) return;
    if(event.cancelable) event.preventDefault();
    const [x,y]=start.toSheet(dx,dy);
    panX=start.panX+x;
    panY=start.panY+y;
    draw();hide();
    if (start.scroller) start.scroller.scrollTop=start.top-(start.panY+y-panY)/factor;
  },{passive:false});
  for (const type of ['touchend','touchcancel']) document.addEventListener(type,()=>{start=null;},{passive:true});
  const pinch = bindPinch();
  function sync() {
    root.classList.toggle('paper-ui',Boolean(active()));
    pinch.enable(Boolean(active() || tablet()));
    if (!active()) {if (!tablet() || !opened) reset();hide();}
  }
  addEventListener('resize',()=>{sync();if(enlarged)draw();});
  addEventListener('hashchange',()=>{reset();if(!panel.hidden)reveal();});
  addEventListener('popstate',()=>{reset();hide();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')hide();});
  document.addEventListener('paper-turn',()=>{reset();hide();});
  document.addEventListener('close',release,true);
  document.addEventListener('focusin',e=>{if(e.target.closest('dialog'))hide();});
  window.paperDevice.addEventListener('change', sync);
  coarse.addEventListener('change', sync);
  document.addEventListener('paper-reader-ready',sync);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sync,{once:true});
  sync();
})();
