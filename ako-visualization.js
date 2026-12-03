import { mountStoryboard } from './ako-visualization/sheet.js?v=20261203-part4-numbering';
const slots=[...document.querySelectorAll('.slide > .ako-live-sheet')];
const slotsByPage=new Map(slots.map(el=>[Number(el.dataset.page),el]));
const live=new Map(), active=new Set();
const shared={blinkBranch:0,speed:null,loop:true};
const destination=()=>document.getElementById(location.hash.slice(1))?.querySelector(':scope > .ako-live-sheet');
function go(page){
  const slot=slotsByPage.get(page);
  if(!slot)return;
  live.get(slot)?.reset();
  location.hash=slot.parentElement.id;
}
function show(slot){
  if(!slot)return;
  let sheet=live.get(slot);
  if(!sheet){
    slot.dataset.mounted='';
    sheet=mountStoryboard(slot,Number(slot.dataset.page),shared,go);
    live.set(slot,sheet);
    slot.dataset.ready='';
  }
  sheet.activate();
  active.delete(slot);
  active.add(slot);
  if(active.size>3){
    const from=destination();
    const oldest=[...active].find(entry=>entry!==from&&entry!==slot);
    active.delete(oldest);
    live.get(oldest).suspend();
    delete oldest.dataset.ready;
  }
  slot.dataset.ready='';
}
document.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey||
    document.querySelector('dialog[open], [aria-modal="true"]')||
    event.target.closest?.('input, select, button, textarea, a[href], [contenteditable="true"]'))return;
  if(event.code!=='Space'&&event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
  const mobile=document.documentElement.classList.contains('mobile-paper');
  const paper=mobile?document.querySelector('.slide.paper-current'):
    document.elementFromPoint(innerWidth/2,innerHeight/2)?.closest('.slide');
  const slot=paper?.querySelector(':scope > .ako-live-sheet[data-ready]');
  live.get(slot)?.handlePlaybackKey(event);
});
const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
    const slot=entry.target.querySelector(':scope > .ako-live-sheet');
    if(entry.isIntersecting)show(slot);
    else live.get(slot)?.pause();
  }
},{threshold:.02});
for(const slot of slots)observer.observe(slot.parentElement);
addEventListener('hashchange',()=>show(destination()));
show(destination());
