// The printable originals, the screen URLs and the session's visible pages
// have independent lifetimes. A failed load cannot open a partial print job.
(()=>{
 const original='[data-paper-original]';
 const source=n=>n.dataset.paperOriginal||n.getAttribute('src');
 const media=matchMedia('print');
 const list=()=>Array.from(document.querySelectorAll('[data-paper-original],img[loading="lazy"][src*="/conti/"]'));
 const attr=n=>n.tagName==='VIDEO'?'poster':n.localName==='image'?'href':'src';
 const saved=new Map();
 function enter(){
   for(const n of list()){
     const k=attr(n);
     if(!saved.has(n))saved.set(n,[n.getAttribute(k),n.getAttribute('loading')]);
     const uri=source(n);
     if(uri&&n.getAttribute(k)!==uri)n.setAttribute(k,uri);
     if(k==='src')n.loading='eager';
   }
 }
 function restore(){
   for(const [n,[url,lazy]] of saved){
     if(lazy===null)n.removeAttribute('loading');else n.setAttribute('loading',lazy);
     if(url===null)n.removeAttribute(attr(n));else n.setAttribute(attr(n),url);
   }
   saved.clear();
 }
 let printing=false;
 media.addEventListener('change',e=>{if(e.matches)enter();else if(!printing)restore()});
 // In print media the fitting script removes the screen width. Ensure the
 // main box has the real paper width before Chromium fragments the pages.
 let printBox;
 addEventListener('beforeprint',()=>{
   const curr=window.portfolioDocumentRoute?.host?.current;
   if(curr?.adapter.spec.printWidth&&!printBox){
     const node=curr.adapter.surface(document);
     printBox={node,width:node.style.width,priority:node.style.getPropertyPriority('width')};
     node.style.setProperty('width',curr.adapter.spec.printWidth+'px','important');
   }
   enter();
   // Rebuild image candidates before Chromium takes the first print snapshot.
   void document.documentElement.offsetWidth;
 });
 addEventListener('afterprint',()=>{
   if(printBox){const {node,width,priority}=printBox;node.style.setProperty('width',width,priority);printBox=undefined}
   restore();
 });
 const native=window.print.bind(window);
 let active,epoch=0;
 addEventListener('pagehide',()=>{++epoch;restore()});
 const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 async function prepare(token){
   const urls=[...new Set(list().map(source).filter(Boolean))];
   const keep=new Map();
   for(let round=0;round<4;round++){
     if(token!==epoch)return;
     if(round)await delay(450*2**(round-1));
     if(token!==epoch)return;
     const tasks=urls.filter(k=>!keep.has(k)).map(async url=>{
       const im=new Image();im.src=url;
       await im.decode();if(!im.naturalWidth)throw Error('Print asset unavailable');
       keep.set(url,im);
     });
     await Promise.allSettled(tasks);
     if(keep.size===urls.length)break;
   }
   if(token!==epoch)return;
   if(keep.size!==urls.length){console.warn('Print preparation failed',urls.length-keep.size);return}
   try{
     printing=true;
     enter();await document.fonts?.ready;
     await Promise.all([...saved.keys()].filter(n=>n.tagName==='IMG').map(n=>n.decode()));
     if(token===epoch)await native();
   }finally{printing=false;restore();keep.clear()}
 }
 window.print=()=>active??=prepare(epoch).catch(e=>console.warn('Print preparation',e.message)).finally(()=>{active=null});
 document.addEventListener('keydown',e=>{
   if(!e.defaultPrevented&&(e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.code==='KeyP'){
     e.preventDefault();if(!e.repeat)window.print()
   }
 });
 const recover=n=>{if(n?.matches?.(original)&&!saved.has(n)&&n.getAttribute(attr(n))!==n.dataset.paperOriginal)n.setAttribute(attr(n),n.dataset.paperOriginal)};
 document.addEventListener('error',e=>recover(e.target),true);
 for(const n of list())if(n.tagName==='IMG'&&n.complete&&!n.naturalWidth)recover(n);
})();
