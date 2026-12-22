// A press while locked is consumed independently from any future command.
// Only animate existing controls, without inserting a layout element.
export function gateFeedback(panel,signal,{locked,enabledKey,button,target}){
 const blocked=new Set(),animations=new Map();
 function cancel(){
   for(const a of animations.values())a.cancel();
   animations.clear();blocked.clear();
 }
 const pulse=(node,event)=>{
   if(!node||!node.isConnected||document.hidden)return;
   const prior=animations.get(node);
   prior?.cancel();
   const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
   // A changed outline remains distinct from the pre-existing busy indicator.
   // Consecutive presses during the old hold interval must produce a new frame.
   // Alternate the ring width on a live stroke. Never enqueue a future play.
   const wide=!!prior && prior.id!=='busy-wide';
   const from={boxShadow:wide?'0 0 0 4px currentColor':'0 0 0 3px currentColor',opacity:wide?'.62':'.72'};
   const anim=node.animate([from,{boxShadow:'0 0 0 0 transparent'}],
      {duration:reduced?140:260,easing:'ease-out'});
   anim.id=wide?'busy-wide':'busy';
   animations.set(node,anim);
   anim.onfinish=()=>{if(animations.get(node)===anim)animations.delete(node)};
   panel.dispatchEvent(new CustomEvent('portfolio:locked',{bubbles:true,detail:{at:event.timeStamp,
     type:event.type,generation:panel.dataset.readerGeneration}}));
 };
 const options={capture:true,signal};
 panel.addEventListener('pointerdown',e=>{
   blocked.delete(e.pointerId);
   if(!locked())return;
   const ctl=e.target.closest?.(button);
   if(!ctl)return;
   blocked.add(e.pointerId);
   pulse(target(ctl),e);
 },options);
 panel.addEventListener('pointercancel',e=>blocked.delete(e.pointerId),options);
 panel.addEventListener('click',e=>{
   if(!blocked.delete(e.pointerId)||!e.target.closest?.(button))return;
   e.preventDefault();e.stopImmediatePropagation();
 },options);
 document.addEventListener('keydown',e=>{
   if(!locked()||e.repeat||e.isComposing||!enabledKey(e)||e.ctrlKey||e.metaKey||e.altKey)return;
   if(!panel.contains(e.target)&&e.target!==document.body)return;
   const box=panel.getBoundingClientRect();
   if(box.bottom<innerHeight*.25||box.top>innerHeight*.75||!box.width)return;
   pulse(target(null),e);
 },options);
 document.addEventListener('reader:cancel-gesture',cancel,{signal});
 signal.addEventListener('abort',cancel,{once:true});
 return cancel;
}

// A staged sheet is present for layout, but it has no renderer yet. Hand its
// controls back synchronously to the normal gate when activation actually
// starts. An unrelated reveal or a cancelled preview must not unlock it.
export function protectPreview(root,sheet){
  const prior=root.inert;
  let parked=Array.from(root.querySelectorAll('button:enabled,input:enabled,select:enabled'));
  root.inert=true;
  for(const control of parked)control.disabled=true;
  function release(){
    if(!parked)return;
    for(const control of parked)control.disabled=false;
    parked=null;
    root.inert=prior;
  }
  return {
    ...sheet,
    activate(...args){release();return sheet.activate(...args)},
    dispose(){release();return sheet.dispose()}
  };
}

// Static HTML already contains controls before a player exists. Keep the
// text, navigation links and zoom available. The player acquires its own
// controls synchronously and keeps the ready/busy guard after activation.
export function reservePlayback(slots,mount,signal){
  const reserved=new Map();
  const names=new Set(['play','play3d','motionPlayback','diagramPlayback','prev','next',
    'reset','timelineJump','playerScrub','scrub','scrub3d','prevCut','nextCut']);
  function hold(slot){
    if(signal.aborted||reserved.has(slot))return;
    const controls=Array.from(slot.querySelectorAll('button:enabled[data-ako-ref],input:enabled[data-ako-ref]'))
      .filter(el=>names.has(el.dataset.akoRef));
    for(const control of controls)control.disabled=true;
    reserved.set(slot,controls);
  }
  function release(slot){
    const controls=reserved.get(slot);
    if(!controls)return;
    for(const control of controls)control.disabled=false;
    reserved.delete(slot);
  }
  for(const slot of slots)hold(slot);
  signal.addEventListener('abort',()=>{for(const slot of reserved.keys())release(slot)},{once:true});
  return function acquire(slot,...args){
    release(slot);
    let sheet;
    try{sheet=mount(slot,...args);}
    catch(error){hold(slot);throw error;}
    return {
      ...sheet,
      activate(...args){
        release(slot);
        try{return sheet.activate(...args);}
        catch(error){hold(slot);throw error;}
      },
      suspend(){
        try{return sheet.suspend();}
        finally{hold(slot);}
      },
      dispose(){release(slot);return sheet.dispose();}
    };
  };
}
