(() => {
'use strict';
// Safari paints every layer again at each native pinch scale, which can use up a
// phone's memory. Two fingers stretch the painted list instead, as in the documents.
const surface=document.querySelector('.mobile-surface');
const area=document.querySelector('.surface-window');
const fitted=matchMedia('(pointer:coarse) and (max-width:700px),(hover:none) and (pointer:coarse)');
const root=document.documentElement;
const MOST=4;
// A point of the unzoomed screen is shown at shift + factor * point.
let factor=1,shiftX=0,shiftY=0,grip=null,frame=0,dragged=false,width=root.clientWidth;
function draw(){
 frame=0;
 if(factor===1){
  shiftX=shiftY=0;
  surface.style.removeProperty('transform');surface.style.removeProperty('transform-origin');
  area.removeAttribute('data-zoomed');
  return;
 }
 const hold=(shift,size)=>Math.min(0,Math.max(size*(1-factor),shift));
 shiftX=hold(shiftX,root.clientWidth);
 shiftY=hold(shiftY,window.visualViewport?.height||innerHeight);
 area.setAttribute('data-zoomed','');
 surface.style.transformOrigin=scrollX+'px '+scrollY+'px';
 surface.style.transform='translate('+shiftX+'px,'+shiftY+'px) scale('+factor+')';
}
function release(){factor=1;grip=null;cancelAnimationFrame(frame);draw();}
function ours(){
 return fitted.matches&&!root.dataset.portfolioShell&&(window.visualViewport?.scale||1)<=1.01;
}
function measure(touches){
 const a=touches[0],b=touches[1]||a;
 return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,
  span:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};
}
// Called whenever a finger lands or lifts, so the list never jumps between them.
function hold(touches){
 grip=null;
 if(touches.length!==2&&!(touches.length===1&&factor>1))return;
 if(touches.length===1&&touches[0].target.closest?.('input'))return;
 const at=measure(touches);
 grip={...at,count:touches.length,factor,pointX:(at.x-shiftX)/factor,pointY:(at.y-shiftY)/factor};
}
const blocking={passive:false,capture:true};
// Also refuse the browser's own pinch in CSS, which holds while scripts are busy.
// If it is on anyway, leave it alone so that it can be pinched away.
function guard(){area.toggleAttribute('data-pinch',(window.visualViewport?.scale||1)<=1.01);}
window.visualViewport?.addEventListener('resize',guard,{passive:true});
guard();
document.addEventListener('touchstart',event=>{
 if(event.touches.length===1)dragged=false;
 if(!ours())return;
 if(event.touches.length>1){event.preventDefault();dragged=true;}
 // The opening petals lie over the list. Only keep the browser's own zoom away.
 if(document.getElementById('index-entry-transition')){grip=null;return;}
 hold(event.touches);
},blocking);
document.addEventListener('touchmove',event=>{
 if(!ours())return;
 if(event.touches.length>1&&event.cancelable)event.preventDefault();
 if(!grip||event.touches.length!==grip.count)return;
 const at=measure(event.touches);
 if(grip.count===1){
  if(!dragged&&Math.hypot(at.x-grip.x,at.y-grip.y)<=6)return;
  dragged=true;
  if(event.cancelable)event.preventDefault();
 }else factor=Math.max(1,Math.min(MOST,grip.factor*at.span/grip.span));
 shiftX=at.x-factor*grip.pointX;shiftY=at.y-factor*grip.pointY;
 frame||=requestAnimationFrame(draw);
},blocking);
function lift(event){
 if(!grip)return;
 if(frame){cancelAnimationFrame(frame);draw();}
 if(event.touches.length<2&&factor<1.03)release();
 else hold(event.touches);
}
document.addEventListener('touchend',lift,{passive:true,capture:true});
document.addEventListener('touchcancel',lift,{passive:true,capture:true});
// Moving the list is not a tap on the link under the finger.
document.addEventListener('click',event=>{
 if(!dragged||!event.detail)return;
 dragged=false;event.preventDefault();event.stopImmediatePropagation();
},true);
addEventListener('resize',()=>{
 if(root.clientWidth===width)return;
 width=root.clientWidth;release();
},{passive:true});
fitted.addEventListener('change',release);
// The surface returns to its own scroll position when Safari's bars change.
addEventListener('portfolio-surface',()=>{if(factor>1)draw();},{passive:true});
})();
