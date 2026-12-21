(() => {
  const selector='[data-paper-original]';
  const attribute=el=>el.tagName==='VIDEO'?'poster':el.localName==='image'?'href':'src';
  const nodes=()=>document.querySelectorAll(selector);
  const display=new WeakMap();
  function enter() {
    for(const el of nodes()){
      const key=attribute(el);
      if(!display.has(el)) display.set(el,[el.getAttribute(key),el.getAttribute('loading')]);
      el.setAttribute(key,el.dataset.paperOriginal);
      if(key==='src') el.loading='eager';
    }
  }
  function leave(){
    for(const el of nodes()){
      const pair=display.get(el);
      if(!pair)continue;
      const [url,loading]=pair;
      if(loading===null)el.removeAttribute('loading');else el.setAttribute('loading',loading);
      el.setAttribute(attribute(el),url);
      display.delete(el);
    }
  }
  for(const el of nodes()) if(el.tagName==='IMG' && el.complete && !el.naturalWidth) el.src=el.dataset.paperOriginal;
  const media=matchMedia('print');
  media.addEventListener('change',e=>e.matches?enter():leave());
  window.addEventListener('beforeprint',enter);
  const nativePrint=window.print.bind(window);
  let pending=null;
  function preparedPrint(){
    if(pending)return pending;
    const urls=new Set(Array.from(nodes(),el=>el.dataset.paperOriginal));
    const keep=[];
    const loaded=Promise.all(Array.from(urls,url=>new Promise(resolve=>{
      const image=new Image();keep.push(image);
      image.onload=image.onerror=resolve;
      image.src=url;
    })));
    let timer;
    pending=Promise.race([loaded,new Promise(resolve=>timer=setTimeout(resolve,15000))])
      .then(async()=>{
        clearTimeout(timer);
        enter();
        await Promise.race([Promise.all(Array.from(nodes(),el=>el.decode?.().catch(()=>{}))),new Promise(resolve=>timer=setTimeout(resolve,3000))]);
        clearTimeout(timer);
        nativePrint();
      }).finally(()=>{pending=null;leave();keep.length=0});
    return pending;
  }
  window.print=preparedPrint;
  document.addEventListener('keydown',e=>{
    if(!e.defaultPrevented && (e.ctrlKey||e.metaKey) && !e.shiftKey && !e.altKey && e.code==='KeyP'){
      e.preventDefault();
      if(!e.repeat)preparedPrint();
    }
  });
  window.addEventListener('afterprint',leave);
  document.addEventListener('error',({target:el})=>{
    if(!el.matches?.(selector)||display.has(el))return;
    const key=attribute(el);
    if(el.getAttribute(key)!==el.dataset.paperOriginal)el.setAttribute(key,el.dataset.paperOriginal);
  },true);
})();