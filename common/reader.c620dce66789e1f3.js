(() => {
  'use strict';
  if (window.top !== window || document.getElementById('portfolio-reader-tools') ||
    document.getElementById('portfolio-reader-styles')) return;

  const documents = window.portfolioDocumentRoute.documents;
  const scriptUrl = document.currentScript.src;
  const address = new URL(location.href);
  const routeHelpers = window.portfolioDocumentRoute;
  const routeFromPath = pathname => routeHelpers?.fromPath(pathname) || pathname.split('/').pop();
  const canonicalPath = pathname => routeHelpers?.canonicalPath(pathname) || pathname;
  const frameSource = document.getElementById('portfolio-document')?.getAttribute('src');
  const route = frameSource ? routeFromPath(new URL(frameSource, address).pathname) :
    routeHelpers?.normalize(address.searchParams.get('open-portfolio')) || routeFromPath(address.pathname);
  const info = documents[route];
  if (!info) return;
  let stylesReady = false, started = false;
  const recovery = routeHelpers.retryAfterError(attachStyles, () => {
    document.documentElement.style.setProperty('--portfolio-reader-offset', '0px');
  });
  function attachStyles() {
    const stylesheet = document.createElement('link');
    stylesheet.id = 'portfolio-reader-styles';
    stylesheet.rel = 'stylesheet';
    stylesheet.href = new URL(info.style.replace(/^\//,''),document.baseURI).href;
    stylesheet.addEventListener('load', () => {
      recovery.finish();
      stylesReady = true;
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once: true});
      else start();
    }, {once: true});
    stylesheet.addEventListener('error', () => {
      stylesheet.remove();
      recovery.failed();
    }, {once: true});
    document.head.append(stylesheet);
  }
  attachStyles();

  function start() {
    if (started || !stylesReady || document.getElementById('portfolio-reader-tools')) return;
    started = true;
    const frame = document.getElementById('portfolio-document');
    const source = frame ? new URL(frame.src) : address;
    const toolbar = document.createElement('nav');
    toolbar.id = 'portfolio-reader-tools';
    toolbar.setAttribute('aria-label', '문서 열람 도구');
    toolbar.innerHTML = '<a class="reader-list" href="index.html" aria-label="포트폴리오 목록으로 돌아가기">포트폴리오 목록</a>' +
      '<label class="reader-switch"><span>문서 이동</span><select aria-label="다른 포트폴리오 문서로 이동"></select></label>' +
      '<div class="reader-actions"><button class="reader-contents" type="button">문서 목차</button>' +
      '<div class="reader-zoom" role="group" aria-label="문서 확대와 축소">' +
      '<button class="reader-minus" type="button" aria-label="문서 축소">−</button>' +
      '<button class="reader-fit" type="button" aria-label="화면에 맞추기" title="화면에 맞추기">맞춤</button>' +
      '<button class="reader-plus" type="button" aria-label="문서 확대">+</button></div>' +
      '<a class="reader-pdf" download>PDF ↓</a></div>';
    toolbar.querySelector('.reader-list').href = new URL('./index.html', document.baseURI).href;
    const switcher = toolbar.querySelector('.reader-switch select');
    // The practice page owns its viewport, controls and media lifecycle.
    const practicePath = 'ako-combat.html';
    for (const [path, item] of Object.entries(documents)) {
      const option = document.createElement('option');
      option.value = path;
      option.textContent = item.number ? item.number + '. ' + item.name : item.name;
      option.selected = path === route;
      switcher.append(option);
      if (path === 'project-kizaki-ako.html') {
        switcher.append(new Option('2. 아코 자유 전투 연습', practicePath));
      }
    }
    switcher.addEventListener('change', () => {
      if (switcher.value === route) return;
      if (switcher.value === practicePath) {
        switcher.value = route;
        location.assign(new URL(practicePath, document.baseURI).href);
        return;
      }
      const next = routeHelpers.readerAddress(switcher.value);
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) next.searchParams.set('petal-motion', 'off');
      location.assign(next.href);
    });
    const pdf = toolbar.querySelector('.reader-pdf');
    pdf.href = new URL(info.pdf,document.baseURI).href;
    pdf.setAttribute('aria-label', info.name + ' PDF 내려받기');
    let printLink = document.querySelector('.portfolio-print-source');
    if (!printLink) {
      printLink = document.createElement('a');
      printLink.href = source.href;
      printLink.target = '_blank';
      printLink.rel = 'noopener';
    }
    printLink.classList.add('reader-print');
    printLink.textContent = '인쇄 ↗';
    printLink.setAttribute('aria-label', '인쇄용 문서 새 탭에서 열기');
    toolbar.querySelector('.reader-actions').append(printLink);
    document.documentElement.append(toolbar);
    if (!frame && !info.nativeControls) document.documentElement.dataset.portfolioReaderDirect = '';
    let toolbarHeight = 0;
    const syncToolbarHeight = () => {
      const height = toolbar.getBoundingClientRect().height;
      if (height === toolbarHeight) return;
      toolbarHeight = height;
      document.documentElement.style.setProperty('--portfolio-reader-offset', height + 'px');
      requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    };
    new ResizeObserver(syncToolbarHeight).observe(toolbar);
    syncToolbarHeight();

    // Layout can change after the browser's first anchor jump (fonts and toolbar).
    // Re-align a registered page once after layout, never after reader input.
    const initial = source.hash;
    if (initial && !window.paperDevice?.matches) {
      let cancelled = false;
      const guard = new AbortController();
      const stop = () => {cancelled = true;guard.abort();};
      function watch(w) {
        for (const type of ['wheel','pointerdown','keydown','touchstart'])
          w.addEventListener(type, stop, {capture:true, passive:true, signal:guard.signal});
      }
      watch(window);
      const settle = () => {
        const d = frame ? frame.contentDocument : document;
        if (!d?.body || d.location.hash !== initial || cancelled) return;
        let page;
        try {page = d.getElementById(decodeURIComponent(initial.slice(1)));} catch (_) {stop();return;}
        if (!page) return;
        const w = d.defaultView;
        if (frame) watch(w);
        const align = () => {
          if (cancelled || !page.isConnected || w.location.hash !== initial) return;
          const rect = page.getBoundingClientRect();
          const top = w.portfolioReaderPageTop?.(rect.height) || 0;
          if (Math.abs(rect.top - top) > 2) {
            w.scrollTo({top:w.scrollY + rect.top - top, behavior:'instant'});
          }
        };
        const sync = () => requestAnimationFrame(() => requestAnimationFrame(align));
        sync();
        Promise.race([d.fonts?.ready, new Promise(resolve => setTimeout(resolve, 1300))]).then(sync);
        setTimeout(() => {align();stop();}, 1600);
      };
      if (frame) {
        frame.addEventListener('load', settle, {signal:guard.signal});
        if (frame.contentDocument?.readyState === 'complete') settle();
      } else if (document.readyState === 'complete') settle();
      else addEventListener('load', settle, {once:true, signal:guard.signal});
    }

    if (info.nativeControls) {
      bindNativeControls(toolbar, frame, source, printLink);
      return;
    }

    let doc, win, original, zoom = 1;
    const zoomLevels = [1, 1.5, 2, 2.5, 3, 4];
    const minus = toolbar.querySelector('.reader-minus');
    const plus = toolbar.querySelector('.reader-plus');
    const fit = toolbar.querySelector('.reader-fit');
    const contents = toolbar.querySelector('.reader-contents');
    contents.textContent=info.actionLabel;
    minus.disabled = plus.disabled = contents.disabled = true;

    function restoreStyles() {
      if (!doc?.body || !original) return;
      for (const key of ['zoom', 'width', 'overflow-x']) {
        if (original[key]) doc.body.style.setProperty(key, original[key]);
        else doc.body.style.removeProperty(key);
      }
      for (const item of original.dialogs) {
        if (item.zoom) item.element.style.zoom = item.zoom;
        else item.element.style.removeProperty('zoom');
      }
    }

    function applyZoom(next, keepPosition = true) {
      if (!doc?.body || !win || !original) return;
      const old = zoom;
      const leftX = win.scrollX / old;
      const topY = win.scrollY / old;
      zoom = next;
      restoreStyles();
      if (zoom !== 1) {
        // The document keeps its own page layout and fit logic; magnify that result.
        doc.body.style.width = doc.documentElement.clientWidth + 'px';
        doc.body.style.zoom = String(zoom);
        // A document that hides sideways overflow must still scroll there when magnified.
        if (win.getComputedStyle(doc.body).overflowX === 'hidden') doc.body.style.overflowX = 'auto';
        for (const item of original.dialogs) item.element.style.zoom = String(1 / zoom);
      }
      fit.textContent = zoom === 1 ? '맞춤' : Math.round(zoom * 100) + '%';
      fit.setAttribute('aria-label', zoom === 1 ? '화면에 맞춰 보는 중' : Math.round(zoom * 100) + '% 확대 중, 화면에 맞추기');
      minus.disabled = zoom <= zoomLevels[0];
      plus.disabled = zoom >= zoomLevels[zoomLevels.length - 1];
      if (keepPosition) requestAnimationFrame(() => win.scrollTo({
        left: zoom === 1 ? 0 : leftX * zoom,
        top: topY * zoom, behavior: 'instant'
      }));
    }

    let binding;
    function bindDocument() {
      const candidate = frame ? frame.contentDocument : document;
      if (!candidate?.body || (frame && canonicalPath(new URL(candidate.URL).pathname) !== canonicalPath(source.pathname))) return;
      if(doc===candidate&&binding&&!binding.signal.aborted)return;
      binding?.abort();binding=new AbortController();
      const options={signal:binding.signal};
      doc = candidate;
      win = frame ? frame.contentWindow : window;
      original = {
        zoom: doc.body.style.getPropertyValue('zoom'),
        width: doc.body.style.getPropertyValue('width'),
        'overflow-x': doc.body.style.getPropertyValue('overflow-x'),
        dialogs: [...doc.querySelectorAll('dialog')].map(element => ({ element, zoom: element.style.zoom }))
      };
      zoom = 1;
      contents.disabled = !routeHelpers.host.adapters.get(route).start(doc);
      applyZoom(1, false);
      win.portfolioReaderZoom = {get value() {return zoom;}, set: value => applyZoom(value, false)};
      win.addEventListener('resize', () => requestAnimationFrame(() => {if(!options.signal.aborted)applyZoom(zoom,false)}),options);
      win.addEventListener('beforeprint', restoreStyles,options);
      win.addEventListener('afterprint', () => requestAnimationFrame(() => {if(!options.signal.aborted)applyZoom(zoom,false)}),options);
    }

    // Two fingers can leave the zoom between the buttons' zoomLevels.
    minus.addEventListener('click', () => applyZoom(zoomLevels.findLast(step => step < zoom - .01) ?? zoomLevels[0]));
    plus.addEventListener('click', () => applyZoom(zoomLevels.find(step => step > zoom + .01) ?? zoomLevels[zoomLevels.length - 1]));
    fit.addEventListener('click', () => applyZoom(1));
    contents.addEventListener('click', () => {
      const current=doc?.defaultView?.portfolioDocumentRoute?.host.current;
      if(current)current.select();
      else if(doc)routeHelpers.host.adapters.get(route).start(doc)?.scrollIntoView({behavior:'instant'});
    });
    if (frame) {
      frame.addEventListener('load', bindDocument);
      if (frame.contentDocument?.readyState === 'complete') bindDocument();
    } else bindDocument();
  }
  function bindNativeControls(toolbar, frame, source, printLink) {
    const actions = toolbar.querySelector('.reader-actions');
    const overview = document.createElement('button');
    overview.type = 'button';
    overview.textContent = '전체 보기';
    overview.setAttribute('aria-pressed', 'false');
    actions.insertBefore(overview, toolbar.querySelector('.reader-zoom'));

    const print = document.createElement('button');
    print.type = 'button';
    print.className = 'reader-print';
    print.textContent = '인쇄 ↗';
    printLink.replaceWith(print);

    const bindings = [
      [toolbar.querySelector('.reader-contents'), '.viewer-toolbar a[href="#contents"]'],
      [toolbar.querySelector('.reader-minus'), '#reader-minus'],
      [toolbar.querySelector('.reader-fit'), '#reader-fit'],
      [toolbar.querySelector('.reader-plus'), '#reader-plus'],
      [overview, '#view-strip'],
      [print, '#reader-print']
    ];
    let observer;
    let controls = [];
    for (const [index, [button]] of bindings.entries()) {
      button.disabled = true;
      button.addEventListener('click', () => controls[index]?.click());
    }

    function connect() {
      const doc = frame ? frame.contentDocument : document;
      if (!doc?.body || (frame && canonicalPath(new URL(doc.URL).pathname) !== canonicalPath(source.pathname))) return;
      const nativeToolbar = doc.querySelector('.viewer-toolbar');
      const nextControls = bindings.map(([, selector]) => nativeToolbar?.querySelector(selector));
      if (nextControls.some(control => !control)) return;

      observer?.disconnect();
      controls = nextControls;
      function sync() {
        for (const [index, [button]] of bindings.entries()) {
          const control = controls[index];
          button.disabled = control.disabled === true;
          const pressed = control.getAttribute('aria-pressed');
          if (pressed !== null) button.setAttribute('aria-pressed', pressed);
          if (control === controls[2] || control === controls[4]) button.textContent = control.textContent;
        }
        const fit = bindings[2][0];
        fit.setAttribute('aria-label', fit.textContent === '맞춤' ? '화면에 맞추기' : fit.textContent + ' 확대 중, 화면에 맞추기');
      }
      observer = new MutationObserver(sync);
      observer.observe(nativeToolbar, {
        subtree: true, childList: true, characterData: true, attributes: true,
        attributeFilter: ['disabled', 'aria-pressed']
      });
      nativeToolbar.hidden = true;
      sync();
      (frame ? frame.contentWindow : window).dispatchEvent(new Event('resize'));
    }
    if (frame) {
      frame.addEventListener('load', connect);
      if (frame.contentDocument?.readyState === 'complete') connect();
    } else connect();
  }


})();
