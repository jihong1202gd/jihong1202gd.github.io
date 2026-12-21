(() => {
  'use strict';
  let musicStopChannel;
  try { musicStopChannel = new BroadcastChannel('jihong-portfolio-bgm'); } catch (_) {}
  function requestMusicStop() {
    try { localStorage.setItem('jihong-portfolio-bgm-v1', 'off'); } catch (_) {}
    // A distinct request also reaches tabs when the saved preference was already off.
    try { localStorage.setItem('jihong-portfolio-bgm-stop-v1', `${Date.now()}:${Math.random()}`); } catch (_) {}
    window.dispatchEvent(new Event('portfolio-bgm-stop'));
    try { musicStopChannel?.postMessage('stop'); } catch (_) {}
  }
  function bindMusicEscape(target) {
    try {
      const doc = target.document;
      if (!doc.documentElement || doc.documentElement.dataset.bgmEscapeBound) return;
      doc.documentElement.dataset.bgmEscapeBound = 'true';
      target.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !event.repeat) requestMusicStop();
      }, true);
      // Keyboard events in a frame do not bubble to the surrounding document.
      doc.addEventListener('load', event => {
        if (event.target.tagName === 'IFRAME') bindMusicEscape(event.target.contentWindow);
      }, true);
      for (const frame of doc.querySelectorAll('iframe')) bindMusicEscape(frame.contentWindow);
    } catch (_) { /* External frames keep their own keyboard controls. */ }
  }
  bindMusicEscape(window);
  const documents = Object.freeze(Object.fromEntries(
    Object.entries({"about.html":{"id":"profile","number":"0","name":"자기 PR","contents":"v13-contents","paper":"v13-contents","pdf":"about.pdf","last":"v13-direction","selector":"main.v13-main > .page","markers":["main.v13-main > #v13-cover","main.v13-main > #v13-direction"]},"project-kizaki-ako.html":{"id":"ako","number":"1","name":"캐릭터 제안서","contents":"slide-toc","paper":"slide-toc","pdf":"project-kizaki-ako.pdf","last":"slide-end","selector":"body > .slide[id]","markers":["body > #slide-cover.slide","body > #slide-end.slide"],"pages":[{"id":"ako.slide-cover","anchor":"slide-cover"},{"id":"ako.slide-overview","anchor":"slide-overview"},{"id":"ako.slide-toc","anchor":"slide-toc"},{"id":"ako.cover-part-1","anchor":"cover-part-1"},{"id":"ako.slide-01","anchor":"slide-01"},{"id":"ako.slide-03","anchor":"slide-03"},{"id":"ako.slide-04","anchor":"slide-04"},{"id":"ako.slide-05","anchor":"slide-05"},{"id":"ako.slide-06","anchor":"slide-06"},{"id":"ako.cover-part-2","anchor":"cover-part-2"},{"id":"ako.slide-p2-a","anchor":"slide-p2-a"},{"id":"ako.slide-p2-b","anchor":"slide-p2-b"},{"id":"ako.cycle","anchor":"slide-p2-c","live":8},{"id":"ako.slide-p2-d","anchor":"slide-p2-d"},{"id":"ako.cover-part-3","anchor":"cover-part-3"},{"id":"ako.slide-09","anchor":"slide-09"},{"id":"ako.slide-10","anchor":"slide-10"},{"id":"ako.blink.practice","anchor":"slide-blink-practice"},{"id":"ako.slide-11","anchor":"slide-11"},{"id":"ako.slide-12","anchor":"slide-12"},{"id":"ako.slide-13","anchor":"slide-13","live":14},{"id":"ako.slide-14","anchor":"slide-14","live":15},{"id":"ako.slide-15","anchor":"slide-15","live":16},{"id":"ako.cover-part-4","anchor":"cover-part-4"},{"id":"ako.slide-17","anchor":"slide-17","live":18},{"id":"ako.slide-18","anchor":"slide-18","live":19},{"id":"ako.slide-19","anchor":"slide-19","live":20},{"id":"ako.melee.1","anchor":"slide-20","live":21},{"id":"ako.slide-21","anchor":"slide-21","live":22},{"id":"ako.slide-22","anchor":"slide-22","live":23},{"id":"ako.slide-23","anchor":"slide-23","live":24},{"id":"ako.slide-24","anchor":"slide-24","live":25},{"id":"ako.slide-25","anchor":"slide-25","live":26},{"id":"ako.slide-26","anchor":"slide-26","live":27},{"id":"ako.ranged.5","anchor":"slide-27","live":28},{"id":"ako.slide-28","anchor":"slide-28","live":29},{"id":"ako.slide-29","anchor":"slide-29","live":30},{"id":"ako.slide-30","anchor":"slide-30","live":31},{"id":"ako.slide-31","anchor":"slide-31","live":32},{"id":"ako.slide-32","anchor":"slide-32","live":33},{"id":"ako.slide-end","anchor":"slide-end"}],"practiceLinks":[14,15,16]},"kizaki-ako-balance.html":{"id":"balance","number":"1-2","name":"아코 전투 밸런스 설계","contents":"contents","paper":"contents","pdf":"kizaki-ako-balance.pdf","last":"appendix","selector":"#document .bs-page","markers":["#document #opening.bs-page","#document #appendix.bs-page"],"nativeControls":true},"wuthering-waves-control-analysis.html":{"id":"control","number":"2","name":"전투 조작 분석","contents":"contents","paper":"contents","pdf":"wuthering-waves-control-analysis.pdf","last":"end","selector":".v106-page-wrap .v106-page","markers":["#cover.v106-page-wrap > .v106-page","#end.v106-page-wrap > .v106-page"]},"study-character-making.html":{"id":"study","number":"3","name":"스터디 부록","contents":"opening","paper":null,"pdf":"study-character-making.pdf","last":"person-summary","selector":".ap-document > .ap-page","markers":[".ap-document > #opening.ap-page",".ap-document > #person-summary.ap-page"]}}).map(([path,meta]) => [path, Object.freeze({...meta, markers:Object.freeze(meta.markers)})])
  ));
  const routes = new Set(Object.keys(documents));
  // Static hosts may remove .html. Keep document names and iframe comparisons canonical.
  const normalizeDocumentName = name => routes.has(name) ? name :
    routes.has((name || '') + '.html') ? name + '.html' : null;
  function canonicalDocumentPath(pathname) {
    const path = pathname.replace(/\/+$/, '');
    const slash = path.lastIndexOf('/');
    const name = normalizeDocumentName(path.slice(slash + 1));
    return name ? path.slice(0, slash + 1) + name : pathname;
  }
  function documentFromPath(pathname) {
    return normalizeDocumentName(canonicalDocumentPath(pathname).split('/').pop());
  }
  const transitionSource = document.currentScript.src;

  const readerBase = new URL('../../', transitionSource);
  const resolveDocument = name => new URL(name, readerBase);
  const version = readerBase.pathname.match(/\/releases\/([^/]+)\/$/)?.[1];
  function readerAddress(route) {
    const next = new URL('../../index.html', transitionSource);
    if (routes.has(route)) next.searchParams.set('open-portfolio', route);
    if (version) next.searchParams.set('portfolio-version', version);
    return next;
  }
  // Only one attempt may own a resource. Never restart a working document.
  function retryAfterError(retry, exhausted) {
    let attempt = 0, pending = false, timer, done = false;
    const off = () => {
      clearTimeout(timer);
      removeEventListener('online', resume);
      document.removeEventListener('visibilitychange', resume);
    };
    function resume() {
      if (!pending || done || document.hidden || navigator.onLine === false) return;
      off();
      pending = false;
      retry();
    }
    function wait() {
      if (document.hidden || navigator.onLine === false) {
        addEventListener('online', resume);
        document.addEventListener('visibilitychange', resume);
      } else resume();
    }
    function finish() {done = true;off();}
    function failed() {
      if (done || pending) return;
      if (attempt >= 5) {finish();exhausted?.();return;}
      pending = true;
      timer = setTimeout(wait, 500 * 2 ** attempt++);
    }
    return {failed, finish};
  }
  window.portfolioDocumentRoute = Object.freeze({
    documents, normalize: normalizeDocumentName, fromPath: documentFromPath,
    canonicalPath: canonicalDocumentPath, readerAddress, retryAfterError
  });
  dispatchEvent(new Event('portfolio-route-ready'));
  const openedStorageKey = 'jihong-portfolio-opened-v1';
  function recordOpenedDocument() {
    const route = documentFromPath(location.pathname);
    if (!routes.has(route)) return;
    try {
      const saved = JSON.parse(localStorage.getItem(openedStorageKey) || '[]');
      const opened = new Set((Array.isArray(saved) ? saved : []).filter(item => routes.has(item)));
      if (opened.has(route)) return;
      opened.add(route); localStorage.setItem(openedStorageKey, JSON.stringify([...opened]));
    } catch (_) {}
  }
  if (document.readyState === 'complete') recordOpenedDocument();
  else addEventListener('load', recordOpenedDocument, { once: true });
  const url = new URL(location.href);
  const rawFile = url.pathname.split('/').pop();
  const file = documentFromPath(url.pathname) || (rawFile === 'index' ? 'index.html' : rawFile);
  const entry = normalizeDocumentName(url.searchParams.get('open-portfolio'));
  if ((file === '' || file === 'index.html') && routes.has(entry) && window.paperDevice?.matches) {
    const target = resolveDocument(entry);
    target.hash = url.hash;
    location.replace(target.href);
    return;
  }

  // Use the same one-gesture/one-page rule at document boundaries.
  if (routes.has(file)) {
    const sequence = [...routes];
    const documentIndex = sequence.indexOf(file);
    const lastPages = Object.fromEntries(sequence.map(path=>[path,documents[path].last]));
    const pageSelector = documents[file].selector;
    let navigating = false;
    let lastWheelAt = -Infinity;
    let boundaryDirection = 0;
    let wheelDirection = 0;
    let wheelDistance = 0;

    function boundaryPage(direction) {
      const pages = [...document.querySelectorAll(pageSelector)];
      return direction > 0 ? pages.at(-1) : pages[0];
    }
    function atBoundary(direction) {
      const page = boundaryPage(direction);
      if (!page?.getClientRects().length) return false;
      const rect = page.getBoundingClientRect();
      if (rect.height <= 0 || rect.bottom <= 0 || rect.top >= innerHeight) return false;
      // A fitted page may be centered far down a tall, narrow viewport.
      return direction > 0 ? rect.bottom <= innerHeight + 3 : rect.top >= -3;
    }
    function ownsScroll(target, direction) {
      if (!(target instanceof Element)) return false;
      if (target.closest('nav, button, input, textarea, select, video, audio, iframe, [contenteditable], [role="slider"]')) return true;
      const page = boundaryPage(direction);
      for (let node = target; node && node !== document.body; node = node.parentElement) {
        if (node.contains(page)) continue;
        if (node.scrollHeight > node.clientHeight + 1 && /^(auto|scroll)$/.test(getComputedStyle(node).overflowY)) return true;
      }
      return false;
    }
    function canTurn(direction, target) {
      if (!document.body || navigating || !sequence[documentIndex + direction] || matchMedia('print').matches || document.body.classList.contains('strip-view')) return false;
      if (document.getElementById('portfolio-transition') || (window.visualViewport?.scale ?? 1) > 1.01 || document.querySelector('[data-paper-enlarged]')) return false;
      if (Number(getComputedStyle(document.body).zoom) > 1.01 || ownsScroll(target, direction)) return false;
      if ([...document.querySelectorAll('dialog[open], [aria-modal="true"]:not(dialog):not([hidden])')]
        .some(node => node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden')) return false;
      try {
        if ([document, window.top.document].some(doc => [...doc.querySelectorAll('.reader-fit, #reader-fit')]
          .some(button => /^\d+(?:\.\d+)?%$/.test(button.textContent.trim())))) return false;
      } catch (_) { /* Cross-origin parents do not own this document's controls. */ }
      return atBoundary(direction);
    }
    window.portfolioTurnDocument = (step, target) => {
      const direction = Math.sign(step);
      if (!direction || !canTurn(direction, target)) return false;
      navigating = true;
      const destinationDocument = sequence[documentIndex + direction];
      const destination = resolveDocument(destinationDocument);
      if (direction < 0) destination.hash = lastPages[destinationDocument];
      destination.searchParams.set('portfolio-opening', 'sakura');
      destination.searchParams.set('portfolio-started', String(Date.now()));
      window.top.location.assign(destination.href);
      return true;
    };
    // Preserve forward navigation if an older cached swipe module is still loaded.
    window.portfolioAdvanceDocument = target => window.portfolioTurnDocument(1, target);
    window.addEventListener('wheel', event => {
      const now = performance.now();
      const direction = Math.sign(event.deltaY);
      if (now - lastWheelAt > 180) {
        wheelDistance = 0;
        wheelDirection = direction;
        boundaryDirection = direction && canTurn(direction, event.target) ? direction : 0;
      }
      lastWheelAt = now;
      if (document.getElementById('portfolio-transition') && !event.ctrlKey && !event.metaKey) {
        boundaryDirection = 0;
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || !direction || Math.abs(event.deltaX) > Math.abs(event.deltaY) || direction !== wheelDirection || !canTurn(direction, event.target)) {
        boundaryDirection = 0;
        wheelDistance = 0;
        return;
      }
      if (boundaryDirection !== direction) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
      wheelDistance += Math.abs(event.deltaY) * unit;
      if (wheelDistance < 30 || !window.portfolioTurnDocument(direction, event.target)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, {capture: true, passive: false});
    addEventListener('pageshow', event => {
      if (!event.persisted) return;
      navigating = false;
      boundaryDirection = 0;
      wheelDistance = 0;
      lastWheelAt = -Infinity;
    });
  }

  // Fit the existing 1920 x 1080 paper inside the usable CSS viewport.
  // An iframe already excludes its parent's toolbar; subtract it only at top level.
  if (routes.has(file)) {
    // Pinch magnifies the visual viewport, not the 1920 x 1080 paper layout.
    const nativeViewports = new Set([window.visualViewport].filter(Boolean));
    try { if (window.top.visualViewport) nativeViewports.add(window.top.visualViewport); } catch (_) {}
    const nativeZoomed = () => [...nativeViewports].some(viewport =>
      viewport.scale > 0 && Math.abs(viewport.scale - 1) > 0.01);
    let fittedScale = null;
    let nativeFitFrame = 0;
    for (const viewport of nativeViewports) viewport.addEventListener('resize', () => {
      if (nativeZoomed()) return;
      cancelAnimationFrame(nativeFitFrame);
      nativeFitFrame = requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    }, {passive: true});
    window.portfolioReaderViewport = () => {
      const top = window.top === window ?
        document.getElementById('portfolio-reader-tools')?.getBoundingClientRect().height || 0 : 0;
      let before = 0, after = 0;
      let surface = document.querySelector('main.ap-document, main.v106-main') || document.body;
      for (; surface && surface !== document.documentElement; surface = surface.parentElement) {
        const style = getComputedStyle(surface);
        before += (parseFloat(style.paddingTop) || 0) + (parseFloat(style.marginTop) || 0);
        after += (parseFloat(style.paddingBottom) || 0) + (parseFloat(style.marginBottom) || 0);
      }
      const width = document.documentElement.clientWidth || innerWidth;
      const height = Math.max(1, innerHeight - top);
      const nextScale = Math.max(0.001, Math.min(width / 1960,
        Math.max(1, height - before - after) / 1080, 1));
      if (fittedScale === null || !nativeZoomed()) fittedScale = nextScale;
      return { top, height, scale: fittedScale };
    };
    window.portfolioReaderPageTop = pageHeight => {
      const viewport = window.portfolioReaderViewport();
      return viewport.top + Math.max(0, (viewport.height - pageHeight) / 2);
    };
  }
  const arriving = routes.has(file) && url.searchParams.get('portfolio-opening') === 'sakura';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const MIN_PRESENTATION_MS = 3000;
  // Share completed first-document presentation across new tabs, not across long breaks.
  const readingSessionKey = 'jihong-portfolio-reading-session-v1';
  const READING_IDLE_MS = 30 * 60 * 1000;
  function readReadingSession(now = Date.now()) {
    try {
      const saved = JSON.parse(localStorage.getItem(readingSessionKey) || 'null');
      if (saved && Number.isFinite(saved.completedAt) && Number.isFinite(saved.lastActivity) &&
          saved.completedAt > 0 && saved.completedAt <= saved.lastActivity &&
          now >= saved.lastActivity && now - saved.lastActivity < READING_IDLE_MS) return saved;
    } catch (_) { /* Unavailable storage keeps the full first-document presentation. */ }
    return null;
  }
  function touchReadingSession(completed = false) {
    const now = Date.now(), saved = readReadingSession(now);
    if (!completed && (!saved || now - saved.lastActivity < 10000)) return;
    try {
      localStorage.setItem(readingSessionKey, JSON.stringify({
        completedAt: saved?.completedAt || now, lastActivity: now
      }));
    } catch (_) {}
  }
  const repeatPresentation = Boolean(readReadingSession());
  touchReadingSession();
  addEventListener('pointerdown', () => touchReadingSession(), {passive: true});
  addEventListener('keydown', () => touchReadingSession(), {passive: true});
  addEventListener('focus', () => { if (!document.hidden) touchReadingSession(); });
  const INTRO_REVEAL_MS = 1150;
  const DOCUMENT_MAX_MS = 2000;
  const DOCUMENT_REVEAL_MS = repeatPresentation ? 450 : 1000;
  const profile = url.searchParams.get('transition-profile') === '1';
  const navigationStarted = Number(url.searchParams.get('portfolio-started'));
  const navigationElapsed = Date.now()-navigationStarted;
  const elapsedBeforeArrival = navigationStarted>0 && navigationElapsed>=0 && navigationElapsed<15000 ? navigationElapsed : 0;
  if (window.top === window && (routes.has(file) || routes.has(entry))) {
    const recovery = retryAfterError(attachReader);
    function attachReader() {
      if (document.getElementById('portfolio-reader-tools')) return;
      const reader = document.createElement('script');
      reader.src = new URL('./reader.js?v=20261123-reader-hash-ready', transitionSource).href;
      reader.onload = recovery.finish;
      reader.onerror = () => {reader.remove();recovery.failed();};
      document.head.append(reader);
    }
    attachReader();
  }
  const requestedMotionOff = url.searchParams.get('petal-motion') === 'off';
  let motionOff = reduced.matches || requestedMotionOff;

  function cleanAddress() {
    for (const key of ['open-portfolio', 'portfolio-opening', 'portfolio-started', 'petal-motion', 'portfolio-version']) url.searchParams.delete(key);
    // Relative icon URLs would otherwise resolve twice under /releases/<id>/.
    for (const link of document.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"]')) {
      link.href = link.href;
    }
    history.replaceState(history.state, '', url);
  }

  function createCover(covered, target, intro = false) {
    const host = document.createElement('div');
    host.id = intro ? 'index-entry-transition' : 'portfolio-transition';
    host.dataset.phase = intro ? 'waiting' : covered ? 'loading' : 'closing';
    const shortOpening = !intro && repeatPresentation;
    const presentationMs = intro ? MIN_PRESENTATION_MS : DOCUMENT_MAX_MS;
    const createdAt = performance.now();
    host.dataset[intro ? 'minimumMs' : 'maximumMs'] = String(presentationMs);
    host.dataset.presentation = intro ? 'intro' : shortOpening ? 'repeat' : 'first';
    host.dataset.backdrop = !covered && !intro ? 'hill' : 'white';
    const band=!routes.has(entry)&&window.portfolioMobileSurface?.geometry?window.portfolioMobileSurface.element:null;
    host.dataset.surface=band?'document-band':'viewport';
    host.style.cssText = 'position:fixed;inset:0;height:100vh;height:100dvh;z-index:2147483647;display:block;'+(!covered&&!intro?'background:#fff;':'');
    if(band)host.style.cssText='position:absolute;inset:0;z-index:2147483647;display:block;'+(!covered&&!intro?'background:#fff;':'');
    const shadow = host.attachShadow({mode: 'open'});
    shadow.innerHTML = `<style>
      :host{color-scheme:light;font:13px/1.6 system-ui,sans-serif}
      .departure-scenery{position:absolute;inset:0;overflow:hidden;background:#fff}
      .departure-scenery img{position:absolute;bottom:0;left:50%;width:max(110vw,160vh);height:auto;max-width:none;transform:translateX(-50%)}
      @media(max-width:700px),(hover:none) and (pointer:coarse){.departure-scenery img{inset:0;width:100%;height:100%;object-fit:cover;object-position:57% bottom;transform:none}}
      canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
      .message{position:absolute;bottom:max(28px,calc(env(safe-area-inset-bottom) + 16px));left:16px;right:16px;display:flex;flex-direction:column;align-items:center;text-align:center;color:#bd3c69;font-family:"Malgun Gothic",sans-serif;max-height:calc(100% - 40px);overflow:auto;padding:72px 32px 0;left:0;right:0;box-sizing:border-box;transition:opacity .18s}
      :host([data-phase="revealing"]) .message{opacity:0;pointer-events:none}
      .loading-card{position:relative;box-sizing:border-box;width:min(440px,100%);padding:18px 24px;border:1px solid #e3cbd6;border-radius:24px;background:rgba(255,255,255,.78);box-shadow:0 3px 12px #7343550a}

      .perched-beret{position:absolute;left:-48px;top:-55px;width:102px;height:70px;overflow:visible;pointer-events:none;transform-origin:76% 83%;transform:rotate(-15deg);animation:beret-breeze 2.6s ease-in-out infinite;filter:drop-shadow(0 3px 2px #73435518)}
      @keyframes beret-breeze{0%,100%{transform:rotate(-15deg)}28%{transform:rotate(calc(-15deg - var(--beret-sway,2deg)))}57%{transform:rotate(calc(-15deg + var(--beret-sway,2deg)))}78%{transform:rotate(-15deg)}}
      @media(max-width:480px){.perched-beret{width:78px;height:54px;left:-30px;top:-42px}}
      @media(prefers-reduced-motion:reduce){.perched-beret{animation:none}}
      .message span{display:block;font-size:clamp(18px,1.8vw,24px);font-weight:650;line-height:1.55;letter-spacing:.02em;word-break:keep-all}
      .loading-meter{position:relative;margin-top:14px}
      .loading-track{height:5px;overflow:hidden;border-radius:3px;background:#ecdce4}
      .loading-fill{width:100%;height:100%;transform:scaleX(0);transform-origin:left;background:linear-gradient(90deg,#ed326e,#ffb40d)}
      .loading-disc{position:absolute;right:-12px;top:50%;width:24px;height:24px;transform:translateY(-50%);pointer-events:none}
      .disc-spin{display:block;width:100%;height:100%;transform-origin:center;animation:disc-turn 1.5s linear infinite}
      @keyframes disc-turn{to{transform:rotate(360deg)}}
      @media(prefers-reduced-motion:reduce){.disc-spin{animation:none}}
      @media(prefers-reduced-motion:reduce){.loading-fill{animation:none;transition:none}}
      .recovery{display:none;margin-top:12px;gap:10px;justify-content:center;flex-wrap:wrap}
      .recovery a{padding:7px 14px;border:1px solid #ead2dc;border-radius:18px;background:#fff;color:#97556d;text-decoration:none}
      .recovery a:focus-visible{outline:3px solid #ed326e;outline-offset:3px}
      :host([data-slow]) .recovery{display:flex}
      @media print{:host{visibility:hidden}}
    </style>${!covered && !intro ? '<div class="departure-scenery" aria-hidden="true"></div>' : ''}<canvas class="white" aria-hidden="true"></canvas><canvas class="petals" aria-hidden="true"></canvas>
    ${intro ? '' : '<div class="message" role="status" aria-live="polite"><div class="loading-card"><svg class="perched-beret" viewBox="-1.05 -.8 2.1 1.45" aria-hidden="true" focusable="false"><g stroke="#b1a4ad" stroke-width=".025" stroke-linejoin="round"><ellipse cx=".03" cy=".28" rx=".66" ry=".17" transform="rotate(-3 .03 .28)" fill="#eee5e7"/><path fill="#fffdfa" d="M-.88 .16C-.87-.19-.36-.56.17-.49C.69-.44 1.02-.12.86.13C.65.35-.38.47-.81.32C-.91.29-.93.22-.88.16Z"/><path fill="none" stroke="#c9bbc3" stroke-width=".018" d="M-.74 .28C-.15 .06 .42 .02 .8 .13"/><path fill="#fffdfa" d="M-.04-.49C-.13-.57-.12-.67-.04-.65C.02-.63.02-.55.03-.49Z"/></g></svg><span>기획서를 펼치는 중</span><div class="loading-meter" aria-hidden="true"><div class="loading-track"><div class="loading-fill"></div></div><div class="loading-disc" aria-hidden="true"><svg class="disc-spin" viewBox="0 0 24 24" focusable="false"><defs><linearGradient id="disc-metal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fafbfc"/><stop offset=".3" stop-color="#c4cad4"/><stop offset=".52" stop-color="#fff"/><stop offset=".8" stop-color="#cdd2dc"/><stop offset="1" stop-color="#f8f8fc"/></linearGradient></defs><circle cx="12" cy="12" r="11" fill="url(#disc-metal)" stroke="#bfc1ca" stroke-width=".8"/><path d="M12 12 20.5 5A11 11 0 0 1 22.3 8.2Z" fill="#ed326e" opacity=".65"/><path d="M12 12 3.6 19.1A11 11 0 0 1 1.7 15.9Z" fill="#ffb40d" opacity=".7"/><path d="M12 12 4.1 4.4A11 11 0 0 1 7.4 2Z" fill="#fff" opacity=".75"/><circle cx="12" cy="12" r="4.7" fill="none" stroke="#aeb4c0" stroke-width=".5"/><circle cx="12" cy="12" r="2.8" fill="#fffdfa" stroke="#afb2bc" stroke-width=".7"/></svg></div></div></div><div class="recovery"><a class="direct">문서 바로 열기</a><a class="return">목차로 돌아가기</a></div></div>'}`;
    if (!intro) {
      shadow.querySelector('.message span').textContent = '기획서를 펼치는 중';
      shadow.querySelector('.direct').href = target.href;
      shadow.querySelector('.return').href = new URL('../../index.html', transitionSource).href;
    }
    const white = shadow.querySelector('.white'), canvas = shadow.querySelector('.petals');
    const paint = white.getContext('2d'), ctx = canvas.getContext('2d');
    const loadingFill=intro?null:shadow.querySelector('.loading-fill');let lastBar=0;
    let initialBar=.04;
    if(covered&&!intro)try {
      const saved=JSON.parse(sessionStorage.getItem('portfolio-transition-progress'));
      sessionStorage.removeItem('portfolio-transition-progress');
      if(saved&&saved.target===target.pathname&&Date.now()-saved.at>=0&&Date.now()-saved.at<15000&&Number.isFinite(saved.value))initialBar=Math.max(.04,Math.min(.9,saved.value));
    }catch(_){}
    function updateBar(value) {
      if(!loadingFill)return;
      const next=Math.max(lastBar,Math.min(1,value));
      if(next===lastBar)return;
      loadingFill.style.transform=`scaleX(${next})`;lastBar=next;
      host.dataset.loadingProgress=next.toFixed(5);
    }
    updateBar(initialBar);
    if (!paint || !ctx) throw new Error('Canvas unavailable');
    const rootStyle=document.documentElement.style;
    const savedScrollStyles=['overflow','scrollbar-gutter'].map(name=>[name,rootStyle.getPropertyValue(name),rootStyle.getPropertyPriority(name)]);
    if(!band){rootStyle.setProperty('overflow','hidden');rootStyle.setProperty('scrollbar-gutter','auto');}
    (band||document.documentElement).append(host);
    let viewTop=0,viewHeight=0;
    let width, height, base, petals = [], frame = 0, last = 0, progress = covered ? 1 : 0;
    let disposed = false, finishTimer = 0, openingStarted = null, openingFraction = 0;
    let revealStarted = null, revealFraction = 0;
    let originalPetals = null;
    let started = performance.now(),departureReady=covered||intro||reduced.matches,imageTimer=0;
    const frameTimes=[],drawTimes=[];let previousProfileFrame=0;
    function profileReport() {
      if(!profile)return;
      const sorted=[...frameTimes].sort((a,b)=>a-b),sum=frameTimes.reduce((a,b)=>a+b,0);
      const result={mode:intro?'index':covered?'document':'departure',width,height,
        samples:frameTimes.length,fps:sum?1000*frameTimes.length/sum:0,
        p95FrameMs:sorted[Math.floor((sorted.length-1)*.95)]||0,
        framesOver33Ms:frameTimes.filter(x=>x>33.4).length,
        presentation: host.dataset.presentation, minimumMs: intro ? presentationMs : 0,
        maximumMs: intro ? null : DOCUMENT_MAX_MS, endReason: host.dataset.endReason || 'animation',
        revealMs: intro ? INTRO_REVEAL_MS : 0,
        totalMs: Math.round(performance.now()-createdAt),
        documentReadyMs: Number(host.dataset.documentReadyMs || 0),
        revealStartMs: Number(host.dataset.revealStartMs || 0),
        averageDrawMs:drawTimes.length?drawTimes.reduce((a,b)=>a+b,0)/drawTimes.length:0,
        peakDrawMs:drawTimes.length?Math.max(...drawTimes):0};
      const report=document.createElement('script');report.type='application/json';report.id='transition-performance';
      report.textContent=JSON.stringify(result);document.documentElement.append(report);
    }
    const rand = (a, b) => a + Math.random() * (b - a);
    const smooth = u => {u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);};
    let activeCount=0, gust=0, petalScale=1, journey=0;
    let savedField=null;
    if(covered&&!intro&&!motionOff)try {
      const saved=JSON.parse(sessionStorage.getItem('portfolio-transition-field'));
      sessionStorage.removeItem('portfolio-transition-field');
      if(saved&&saved.target===target.pathname&&Date.now()-saved.at>=0&&Date.now()-saved.at<15000&&Array.isArray(saved.petals))savedField=saved;
    }catch(_){}
    // Paint one tile per cover; dense gusts reuse it instead of allocating gradients each frame.
    const sprite=document.createElement('canvas');sprite.width=72;sprite.height=72;
    const tile=sprite.getContext('2d');tile.translate(36,36);tile.scale(32,32);
    const pink=tile.createLinearGradient(-1,-1,1,1);
    pink.addColorStop(0,'#ffe8f1');pink.addColorStop(.45,'#f5a5c2');pink.addColorStop(1,'#e475a0');
    tile.fillStyle=pink;tile.beginPath();tile.moveTo(0,1);tile.bezierCurveTo(-1.1,.4,-.9,-.8,-.28,-1);
    tile.lineTo(0,-.68);tile.lineTo(.25,-.98);tile.bezierCurveTo(.95,-.55,.8,.55,0,1);tile.fill();
    function field(ms) {
      const age=Math.max(0,ms-started);
      journey=intro?(openingStarted===null||ms<openingStarted?
        Math.min(.73,age/(MIN_PRESENTATION_MS-INTRO_REVEAL_MS)*.73):.73+.27*openingFraction):
        Math.min(1,((covered?elapsedBeforeArrival:0)+age)/2200);
      gust=intro?1-smooth(journey):shortOpening?
        .12+.20*Math.sin(Math.PI*Math.min(1,age/1000)):smooth(journey);
      const peak=intro?base*5:shortOpening?base*2:Math.min(1600,Math.max(base*10,Math.round(width*height/900)));
      activeCount=motionOff?0:Math.round((base+(peak-base)*gust)*(intro?1:.75));
      petalScale=intro?1+gust*.45:1;
      // Depth layers emerge across the whole field as the shared wind strengthens.
      if(!motionOff)while(petals.length<activeCount)petals.push(make(false,true));
      host.style.setProperty('--beret-sway', (2 + gust * 10).toFixed(2) + 'deg');host.dataset.petalCount=String(activeCount);host.dataset.gust=gust.toFixed(3);
    }
    function make(initial=true,depthLayer=false) {
      return {x:initial||depthLayer?rand(-width*.1,width*1.1):rand(-Math.max(110,width*.18),-90),y:rand(-25,height+25),
        size:rand(6,Math.random()<.16?27:15),speed:rand(24,44),drift:rand(-16,-5),phase:rand(0,Math.PI*2),
        angle:rand(0,6.3),spin:rand(-.8,.8),alpha:rand(.5,.82),visibility:initial?1:0};
    }
    function carryField() {
      if(!intro)try{sessionStorage.setItem('portfolio-transition-progress',JSON.stringify({target:target.pathname,at:Date.now(),value:lastBar}));}catch(_){}
      if(intro||motionOff)return;
      try{sessionStorage.setItem('portfolio-transition-field',JSON.stringify({target:target.pathname,at:Date.now(),width,height,petals}));}catch(_){}
    }
    function resize() {
      const oldWidth=width,oldHeight=height;
      const bounds=host.getBoundingClientRect();
      width = Math.max(1, bounds.width); height = Math.max(1, bounds.height);
      const geometry=band?window.portfolioMobileSurface.geometry:null;
      viewHeight=geometry?.visible||height;viewTop=geometry?.scrollTop||0;
      if(band){
        const message=shadow.querySelector('.message');
        if(message){message.style.bottom=(height-viewTop-viewHeight+28)+'px';message.style.maxHeight=Math.max(1,viewHeight-40)+'px';}
        const image=shadow.querySelector('.departure-scenery');
        if(image){image.style.backgroundImage=`url("${new URL('../../../ako-01a27a39/assets/portfolio-index/sakura-hill-mobile.webp',transitionSource).href}")`;image.style.backgroundSize='auto '+getComputedStyle(document.documentElement).getPropertyValue('--surface-image-height');image.style.backgroundPosition='57% '+getComputedStyle(document.documentElement).getPropertyValue('--surface-image-top');image.style.backgroundRepeat='repeat-y';}
      }
      base = width < 700 ? 26 : 44;
      const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(16000000/(width*height)));
      for (const surface of [white, canvas]) {
        surface.width = Math.max(1,Math.round(width*dpr));
        surface.height = Math.max(1,Math.round(height*dpr));
        surface.getContext('2d').setTransform(dpr,0,0,dpr,0,0);
      }
      if(savedField) {
        petals=savedField.petals.slice(0,1600).map(p=>({...p,x:p.x*width/savedField.width,y:p.y*height/savedField.height}));
        host.dataset.continuity='restored';savedField=null;
      } else if(oldWidth&&oldHeight) {
        for(const p of petals){p.x*=width/oldWidth;p.y*=height/oldHeight;}
      } else {
        petals=Array.from({length:motionOff?0:Math.round(base*(intro?5:.75))},()=>make());
      }
      if(motionOff)petals=[];
      field(performance.now());
      host.dataset.baseCount = String(base);
      whiten();
    }
    function whiten() {
      paint.clearRect(0,0,width,height);
      if (!intro && revealStarted !== null) {
        if(revealFraction>=1)return;
        paint.save();paint.translate(width/2,height/2);paint.scale(width/2,height/2);
        const edge=1.9*(1-revealFraction)-.45;
        const inner=Math.max(0,edge-.35),outer=Math.max(.001,edge+.35);
        const alpha=Math.min(1,Math.max(0,(edge+.35)/.7));
        const fill=paint.createRadialGradient(0,0,inner,0,0,outer);
        fill.addColorStop(0,`rgba(255,255,255,${alpha})`);
        fill.addColorStop(1,'rgba(255,255,255,0)');
        paint.fillStyle=fill;paint.fillRect(-1,-1,2,2);paint.restore();return;
      }
      if (progress >= 1) {paint.fillStyle='#fff';paint.fillRect(0,0,width,height);return;}
      if (progress <= 0) return;
      paint.save();paint.translate(width/2,height/2);paint.scale(width/2,height/2);
      const hole = 1.8*(1-progress)-.35, outer = Math.max(.001,hole+.35);
      const fill = paint.createRadialGradient(0,0,Math.max(0,hole),0,0,outer);
      fill.addColorStop(0,`rgba(255,255,255,${Math.max(0,-hole/.35)})`);
      fill.addColorStop(1,'#fff');paint.fillStyle=fill;paint.fillRect(-1,-1,2,2);paint.restore();
    }
    function draw(p, t) {
      ctx.save();ctx.translate(p.x+Math.sin(p.phase)*18,p.y);ctx.rotate(p.angle);
      const size=p.size*petalScale;
      ctx.scale(size,size*(Math.cos(p.phase*1.3)*.3+.7));
      const blend=intro?Math.min(1,(1-openingFraction)/.15):1-revealFraction;
      ctx.globalAlpha=Math.min(.95,p.alpha+gust*(intro?0:.12))*blend*p.visibility;
      ctx.drawImage(sprite,-1.125,-1.125,2.25,2.25);ctx.restore();
    }
    function drawBeret(ms) {
      if (!intro || motionOff) return;
      const t=(ms-started)/1000,u=journey;
      const cubic=(a,b,c,d,v)=>{const q=1-v;return q*q*q*a+3*q*q*v*b+3*q*v*v*c+v*v*v*d;};
      let x,y,turn;
      if(u<.25) {
        const v=u/.25;
        x=cubic(-.14,.04,.26,.50,v)*width;y=cubic(.66,.67,.60,.50,v)*viewHeight+viewTop;
        turn=-.25+v*.1;
      } else if(u<.50) {
        const v=(u-.25)/.25;
        x=cubic(.50,.76,.74,.52,v)*width;y=cubic(.50,.30,.08,.10,v)*viewHeight+viewTop;
        turn=-.15-v*2.8;
      } else if(u<.73) {
        const v=(u-.50)/.23;
        x=cubic(.52,.20,.18,.50,v)*width;y=cubic(.10,.02,.33,.50,v)*viewHeight+viewTop;
        turn=-2.95-v*3;
      } else {
        const v=(u-.73)/.27;
        x=cubic(.50,.72,.87,1.15,v)*width;y=cubic(.50,.59,.41,.37,v)*viewHeight+viewTop;
        turn=-5.95+v*.5;
      }
      // Perspective follows screen position, so both centre crossings grow equally.
      const distance=((x/width-.5)/.30)**2+(((y-viewTop)/viewHeight-.5)/.32)**2;
      const sizeFactor=1.25+3.8*Math.exp(-distance*1.25);
      host.dataset.beretX=x.toFixed(1);host.dataset.beretY=y.toFixed(1);host.dataset.beretScale=sizeFactor.toFixed(3);
      const size=Math.max(76,Math.min(160,width*.20))*sizeFactor;
      ctx.save();ctx.translate(x,y);ctx.rotate(turn+Math.sin(t*3)*.08);
      ctx.scale(size/2,size/2*(.85+Math.cos(t*2.8)*.1));
      ctx.lineWidth=.025;ctx.strokeStyle='#b1a4ad';ctx.lineJoin='round';
      ctx.shadowColor='rgba(143,100,119,.14)';ctx.shadowBlur=12;ctx.shadowOffsetY=5;
      ctx.fillStyle='#eee5e7';ctx.beginPath();ctx.ellipse(.03,.28,.66,.17,-.05,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.shadowBlur=0;ctx.shadowOffsetY=0;
      ctx.fillStyle='#fffdfa';ctx.beginPath();ctx.moveTo(-.88,.16);
      ctx.bezierCurveTo(-.87,-.19,-.36,-.56,.17,-.49);
      ctx.bezierCurveTo(.69,-.44,1.02,-.12,.86,.13);
      ctx.bezierCurveTo(.65,.35,-.38,.47,-.81,.32);
      ctx.bezierCurveTo(-.91,.29,-.93,.22,-.88,.16);ctx.fill();ctx.stroke();
      ctx.strokeStyle='#c9bbc3';ctx.lineWidth=.018;ctx.beginPath();ctx.moveTo(-.74,.28);
      ctx.bezierCurveTo(-.15,.06,.42,.02,.8,.13);ctx.stroke();
      ctx.strokeStyle='#b1a4ad';ctx.lineWidth=.025;ctx.fillStyle='#fffdfa';ctx.beginPath();
      ctx.moveTo(-.04,-.49);ctx.bezierCurveTo(-.13,-.57,-.12,-.67,-.04,-.65);
      ctx.bezierCurveTo(.02,-.63,.02,-.55,.03,-.49);ctx.fill();ctx.stroke();ctx.restore();
    }
    function render(ms) {
      if (disposed || document.hidden) {frame=0;last=0;return;}
      if(!departureReady){frame=requestAnimationFrame(render);return;}
      const drawStarted=profile?performance.now():0;
      if(profile&&previousProfileFrame)frameTimes.push(ms-previousProfileFrame);
      previousProfileFrame=ms;
      const dt=last?Math.min((ms-last)/1000,.06):0;last=ms;
      if (intro && openingStarted !== null) {
        const elapsed=Math.max(0,Math.min(1,(ms-openingStarted)/INTRO_REVEAL_MS));
        openingFraction=elapsed*elapsed*(3-2*elapsed);
        progress=1-openingFraction;whiten();
        host.dataset.phase='opening';
        if (elapsed===1) {stop();return;}
      } else if (revealStarted !== null) {
        const elapsed=Math.max(0,Math.min(1,(ms-revealStarted)/DOCUMENT_REVEAL_MS));
        revealFraction=smooth(elapsed);host.dataset.revealFraction=revealFraction.toFixed(4);whiten();
        if(elapsed===1){stop();return;}
      } else if (!covered && progress<1) {
        const elapsed = reduced.matches ? 1 : Math.max(0,Math.min(1,
          (ms-started-(shortOpening?0:300))/(shortOpening?280:700)));
        progress=elapsed*elapsed*(3-2*elapsed);whiten();
        if (elapsed===1) {
          host.dataset.phase='covered';
        }
      }
      field(ms);
      if(!intro)updateBar(host.dataset.phase==='revealing'?1:Math.min(.9,.1+.8*((covered?elapsedBeforeArrival:0)+ms-started)/presentationMs));
      if(intro&&originalPetals&&openingFraction>.85)originalPetals.hidden=false;
      ctx.clearRect(0,0,width,height);
      let drawn=0;
      const swirl=intro?(journey>.25&&journey<.73?Math.sin((journey-.25)/.48*Math.PI):0):gust*.65;
      for(let i=0;i<petals.length;i++) {
        let p=petals[i];
        const targetAlpha=!motionOff&&i<activeCount?1:0;
        p.visibility+=(targetAlpha-p.visibility)*(1-Math.exp(-dt/.40));
        if(p.visibility<.002&&targetAlpha===0)continue;
        const dx=p.x-width*.50,dy=p.y-height*.30;
        const influence=swirl*Math.exp(-((dx/(width*.4))**2+(dy/(height*.45))**2));
        const depth=.72+p.size/22;
        const vx=Math.abs(p.drift)+gust*width*.55*depth+dy*influence*1.5;
        const vy=p.speed*(1+gust*.7)-gust*height*.13*depth-dx*influence*1.5;
        const response=1-Math.exp(-dt/.18);
        p.vx=p.vx===undefined?vx:p.vx+(vx-p.vx)*response;
        p.vy=p.vy===undefined?vy:p.vy+(vy-p.vy)*response;
        const petalStep=dt*(intro?1:.8);
        p.x+=p.vx*petalStep;p.y+=p.vy*petalStep;p.angle+=p.spin*(1+gust*2)*petalStep;p.phase+=(.7+gust*2.3)*petalStep;
        if(p.y>height+80||p.y< -100||p.x< -Math.max(180,width*.4)||p.x>width+80) {
          const opacity=p.visibility;p=petals[i]=make(false);p.visibility=opacity;
        }
        draw(p,ms/1000);if(p.visibility>.01)drawn++;
      }
      host.dataset.drawnCount=String(drawn);
      host.dataset.windSpeed=String(Math.round(gust*width*.55*(intro?1:.8)));
      drawBeret(ms);
      if(profile)drawTimes.push(performance.now()-drawStarted);
      frame=requestAnimationFrame(render);
    }
    function visibility() {previousProfileFrame=0;if(document.hidden){cancelAnimationFrame(frame);frame=0;last=0;}else if(!frame&&!disposed)frame=requestAnimationFrame(render);}
    function stop() {
      if (disposed) return;disposed=true;cancelAnimationFrame(frame);clearTimeout(slowTimer);clearTimeout(finishTimer);clearTimeout(imageTimer);
      removeEventListener('resize',resize);reduced.removeEventListener('change',motionPreference);
      window.visualViewport?.removeEventListener('resize',resize);
      removeEventListener('portfolio-surface',resize);
      coverResizeObserver.disconnect();
      removeEventListener('click',skipIntro,true);removeEventListener('keydown',skipIntro,true);
      document.removeEventListener('visibilitychange',visibility);
      document.removeEventListener('DOMContentLoaded',hideOriginalPetals);
      if (originalPetals) originalPetals.hidden=false;
      if (!intro && revealStarted !== null && !document.hidden &&
          performance.now()-revealStarted >= DOCUMENT_REVEAL_MS-40) touchReadingSession(true);
      profileReport();host.remove();
      for(const [name,value,priority] of (band?[]:savedScrollStyles)){if(value)rootStyle.setProperty(name,value,priority);else rootStyle.removeProperty(name);}
    }
    function skipIntro(event) {
      if (!intro || disposed) return;
      if (event.type === 'keydown' && (event.repeat || event.ctrlKey || event.metaKey || event.altKey || ['Shift','Control','Alt','Meta'].includes(event.key))) return;
      event.preventDefault();event.stopImmediatePropagation();
      host.dataset.endReason = 'input';stop();
    }
    function finish() {
      if (disposed || host.dataset.phase==='revealing') return;
      if (intro) {
        if (reduced.matches) {stop();return;}
        if (openingStarted===null) openingStarted=Math.max(performance.now(),started+MIN_PRESENTATION_MS-INTRO_REVEAL_MS);
        if (!finishTimer) finishTimer=setTimeout(stop,Math.max(0,openingStarted-performance.now())+INTRO_REVEAL_MS+400);
        return;
      }
      // Document covers end at readiness or the deadline, including the reveal itself.
      host.dataset.phase='complete';updateBar(1);
      host.dataset.revealStartMs=String(Math.round(performance.now()-createdAt));
      if (!document.hidden) touchReadingSession(true);
      stop();
    }
    const slowTimer=intro?0:setTimeout(()=>{host.dataset.slow='';shadow.querySelector('.message span').textContent='연결이 늦어지고 있어요';},8000);
    function hideOriginalPetals() {if(intro&&!disposed){originalPetals=document.getElementById('petals');if(originalPetals)originalPetals.hidden=true;}}
    function motionPreference() {
      motionOff=reduced.matches||requestedMotionOff;
      if(intro&&reduced.matches){stop();return;}
      if(reduced.matches&&!departureReady){clearTimeout(imageTimer);departureReady=true;started=performance.now();last=0;}
      resize();
    }
    const coverResizeObserver=new ResizeObserver(resize);
    coverResizeObserver.observe(host);
    addEventListener('portfolio-surface',resize,{passive:true});
    window.visualViewport?.addEventListener('resize',resize,{passive:true});
    addEventListener('resize',resize,{passive:true});document.addEventListener('visibilitychange',visibility);
    reduced.addEventListener('change',motionPreference);
    if (intro) {
      addEventListener('click',skipIntro,true);addEventListener('keydown',skipIntro,true);
      hideOriginalPetals();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',hideOriginalPetals,{once:true});
    }
    resize();frame=requestAnimationFrame(render);
    if(!departureReady) {
      host.dataset.phase='preparing';
      const image=document.createElement('img');
      const prepared=ok=>{
        if(disposed||departureReady)return;
        clearTimeout(imageTimer);departureReady=true;started=performance.now();last=0;previousProfileFrame=0;
        if(ok&&!band)shadow.querySelector('.departure-scenery').append(image);
        host.dataset.backgroundReady=ok?'decoded':'fallback';host.dataset.phase='closing';
      };
      const loaded=()=>{
        if(typeof image.decode==='function')image.decode().then(()=>prepared(true),()=>prepared(false));
        else prepared(true);
      };
      imageTimer=setTimeout(()=>prepared(false),4000);
      image.addEventListener('load',loaded,{once:true});image.addEventListener('error',()=>prepared(false),{once:true});
      image.alt='';
      const hill = matchMedia('(max-width: 700px)').matches
        ? new URL('../../../ako-01a27a39/assets/portfolio-index/sakura-hill-mobile.webp', transitionSource)
        : new URL('../../../ako-01a27a39/assets/portfolio-index/sakura-hill-4x.webp', transitionSource);
      image.src=hill.href;
      if(image.complete&&image.naturalWidth>0)loaded();
    }
    return {host,finish,stop,carryField,ready:()=>departureReady&&progress>=1,
      startedAt:()=>Date.now()-(performance.now()-started)};
  }

  if (arriving) {
    cleanAddress();
    let cover;
    try {
      cover=createCover(true,url);
      const arrivalStarted=performance.now();
      let ended=false;
      function end(reason) {
        if(ended)return;ended=true;clearTimeout(deadline);
        cover.host.dataset.endReason=reason;cover.finish();
      }
      const deadline=setTimeout(()=>end('timeout'),Math.max(0,DOCUMENT_MAX_MS-elapsedBeforeArrival));
      const ready=()=>{
        const fonts=document.fonts?document.fonts.ready:Promise.resolve();
        Promise.race([fonts,new Promise(resolve=>setTimeout(resolve,1200))]).then(()=>{
          cover.host.dataset.documentReadyMs=String(Math.round(performance.now()-arrivalStarted+elapsedBeforeArrival));
          end('ready');
        });
      };
      if(document.readyState==='complete')ready();else addEventListener('load',ready,{once:true});
      addEventListener('pageshow',event=>{if(event.persisted){clearTimeout(deadline);cover.stop();}});
    } catch (_) {if(cover)cover.stop();document.getElementById('portfolio-transition')?.remove();}
    return;
  }

  const indexPage=file===''||file==='index.html';
  if (indexPage && !routes.has(entry) && !reduced.matches) {
    let intro;
    try {
      intro=createCover(true,url,true);
      const watchdog=setTimeout(()=>intro.finish(),4500);
      const ready=()=>{
        const fonts=document.fonts?document.fonts.ready:Promise.resolve();
        Promise.race([fonts,new Promise(resolve=>setTimeout(resolve,800))]).then(()=>{clearTimeout(watchdog);intro.finish();});
      };
      if(document.readyState==='complete')ready();else addEventListener('load',ready,{once:true});
      addEventListener('pageshow',event=>{if(event.persisted)intro.stop();});
    } catch (_) {if(intro)intro.stop();document.getElementById('index-entry-transition')?.remove();}
  }

  function prewarmDocuments() {
    const policy = window.portfolioHints;
    if (!indexPage || routes.has(entry) || !policy) return;
    const queue = new Map(), seen = new Set();
    let busy = false, paused = false;
    function pump() {
      if (paused || busy || !policy.allowed() || !queue.size) return;
      const [address, as] = queue.entries().next().value;
      queue.delete(address);
      seen.add(address);
      if(Array.from(document.querySelectorAll('link[rel=preload],link[rel=prefetch]')).some(l=>l.href===address)||performance.getEntriesByName(address).length){queueMicrotask(pump);return;}
      busy = true;
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = address;
      link.as = as;
      link.fetchPriority = 'low';
      if (as === 'font') {link.type = 'font/woff2';link.crossOrigin = 'anonymous';}
      let settled = false;
      const next = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        busy = false;
        pump();
      };
      // Engines without prefetch events can still advance the remaining queue.
      const timeout = setTimeout(next, 1500);
      link.onload = link.onerror = next;
      document.head.append(link);
      document.documentElement.dataset.portfolioPrefetchCount = String(seen.size);
    }
    function hint(path, as, first = false) {
      const address = resolveDocument(path).href;
      if (seen.has(address)) return;
      if (first) {
        const others = [...queue];
        queue.clear();
        queue.set(address, as);
        for (const pair of others) queue.set(...pair);
      } else queue.set(address, as);
      pump();
    }
    policy.observe(pump);
    for (const chapter of document.querySelectorAll('a.chapter')) {
      const warm = () => {
        const route = documentFromPath(new URL(chapter.href).pathname);
        if (route) hint(route, 'document', true);
      };
      chapter.addEventListener('pointerenter', warm);
      chapter.addEventListener('focus', warm);
      chapter.addEventListener('click', () => {
        paused = true;
        setTimeout(() => {paused = false;pump();}, 2500);
      });
    }
    function idleWarm() {
      if (document.getElementById('index-entry-transition')) {setTimeout(idleWarm, 150);return;}
      const run = () => {
        for (const route of routes) hint(route, 'document');
        hint('/releases/res-01a27ed8/assets/fonts/noto-kr-49027547.woff2', 'font');
      };
      if ('requestIdleCallback' in window) requestIdleCallback(run, {timeout:1800});
      else setTimeout(run, 400);
    }
    if (document.readyState === 'complete') idleWarm();
    else addEventListener('load', idleWarm, {once:true});
  }

  function bindChapters() {
  prewarmDocuments();
  const chapters=document.querySelectorAll('a.chapter');
  for (const link of chapters) {
    link.target='_blank';link.rel='noopener';
    link.addEventListener('auxclick', event => {
      if (event.button === 1 && !event.defaultPrevented) window.dispatchEvent(new Event('portfolio-bgm-pause'));
    });
    link.addEventListener('click',event=>{
      if(event.defaultPrevented||event.button!==0)return;
      const target=new URL(link.href);
      const route = documentFromPath(target.pathname);
      if (target.origin !== url.origin || !routes.has(route)) return;
      window.dispatchEvent(new Event('portfolio-bgm-pause'));
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      const opening = readerAddress(route);
      opening.hash = target.hash;
      if(reduced.matches||document.querySelector('#petals')?.dataset.motion==='paused')opening.searchParams.set('petal-motion','off');
      if(profile)opening.searchParams.set('transition-profile','1');
      const original=link.getAttribute('href');link.href=opening.href;
      setTimeout(()=>link.setAttribute('href',original),0);
    });
  }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bindChapters,{once:true});else bindChapters();

  if (!routes.has(entry)) return;
  function startOutgoing() {
    const target = resolveDocument(entry);
    target.hash = url.hash;
    cleanAddress();
    // Old cached index HTML has no early entry contract; use the complete document directly.
    const entryState=window.portfolioEntryState;
    if (!entryState) {location.replace(target.href);return;}
    let cover,frame,watchdog;const shellStarted=entryState.startedAt;
    try {
      // The cover ends by two seconds; its separate status survives until ready or failure.
      cover=createCover(false,target);
      document.documentElement.dataset.portfolioShell='loading';
      const pauseIndex=()=>{
        const toggle=document.querySelector('.motion-toggle');
        if(toggle&&toggle.getAttribute('aria-pressed')==='false')toggle.click();
      };
      if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',pauseIndex,{once:true});else pauseIndex();
      frame=document.createElement('iframe');frame.id='portfolio-document';
      frame.title='포트폴리오 문서';frame.tabIndex=0;frame.allowFullscreen=true;
      frame.setAttribute('aria-hidden','true');frame.inert=true;
      const printSource=document.createElement('a');printSource.className='portfolio-print-source';
      printSource.textContent='인쇄용 문서 열기 ↗';printSource.href=target.href;
      printSource.target='_blank';printSource.rel='noopener';printSource.hidden=true;
      let ready=false,failed=false,revealed=false,revealTimer=0;
      const documentMarkers = documents[entry].markers;
      function printDocument(event) {
        if(!ready||event.defaultPrevented||event.altKey||(!event.ctrlKey&&!event.metaKey)||event.key.toLowerCase()!=='p')return;
        event.preventDefault();frame.contentWindow.focus();frame.contentWindow.print();
      }
      function delayedNotice() {entryState.show('slow');}
      const recovery = retryAfterError(() => {
        if (ready || !frame.isConnected) return;
        failed = false;
        document.documentElement.dataset.portfolioShell = 'loading';
        entryState.show('loading');
        try {
          const current = frame.contentWindow.location;
          if (current.href === target.href) current.reload();
          else current.replace(target.href);
        }
        catch (_) {frame.src = target.href;}
      }, () => entryState.show('error'));
      function failure() {
        if (ready) return;
        recovery.failed();
        failed=true;clearTimeout(watchdog);
        document.documentElement.dataset.portfolioShell='error';
        entryState.show('loading');
        revealDocument('error');
      }
      frame.addEventListener('error',failure);
      frame.addEventListener('load',()=>{
        let doc;
        try {
          doc=frame.contentDocument;
          if(doc?.URL==='about:blank')return;
          if(!doc?.body || canonicalDocumentPath(new URL(doc.URL).pathname)!==canonicalDocumentPath(target.pathname) ||
            !documentMarkers.every(selector=>doc.querySelector(selector)))throw new Error('Document unavailable');
        } catch(_) {failure();return;}
        const fonts=doc.fonts?doc.fonts.ready:Promise.resolve();
        Promise.race([fonts,new Promise(resolve=>setTimeout(resolve,1200))]).then(()=>{
          if (doc !== frame.contentDocument || ready) return;
          recovery.finish();
          ready=true;failed=false;clearTimeout(watchdog);
          cover.host.dataset.documentReadyMs=String(Math.round(performance.now()-shellStarted));
          frame.title=doc.title||'포트폴리오 문서';
          document.documentElement.dataset.portfolioShell='ready';
          const statusFocused=document.getElementById('portfolio-load-status')?.contains(document.activeElement);
          entryState.finish();
          frame.removeAttribute('aria-hidden');frame.inert=false;
          if(revealed){document.title=frame.title;printSource.hidden=false;if(statusFocused)frame.focus({preventScroll:true});}
          frame.contentWindow.addEventListener('keydown',printDocument,true);
          // Keep ordinary cross-document links as top-level navigation; anchors stay inside.
          for(const link of doc.querySelectorAll('a[href]')) {
            const address=new URL(link.getAttribute('href'),target);
            if(!link.hasAttribute('download')&&(!link.target||link.target==='_self')&&address.origin===target.origin&&address.pathname!==target.pathname&&/\.html$/.test(address.pathname))link.target='_top';
          }
          revealDocument('ready');
        });
      });
      frame.src=target.href;document.documentElement.append(frame);document.documentElement.append(printSource);
      addEventListener('keydown',printDocument,true);
      watchdog=setTimeout(delayedNotice,Math.max(0,15000-(performance.now()-shellStarted)));
      function revealDocument(reason) {
        if(revealed)return;revealed=true;clearTimeout(revealTimer);
        cover.host.dataset.endReason=reason;
        document.title=frame.title;
        history.replaceState(history.state,'',target);
        document.documentElement.dataset.portfolioShell=ready?'ready':failed?'error':'loading';
        printSource.hidden=!ready;
        cover.finish();
        if(ready)frame.focus({preventScroll:true});
        else entryState.show('loading');
      }
      revealTimer=setTimeout(()=>revealDocument('timeout'),Math.max(0,DOCUMENT_MAX_MS-(performance.now()-shellStarted)));
    }catch(_){clearTimeout(watchdog);if(cover)cover.stop();location.replace(target.href);}
  }
  startOutgoing();
})();
