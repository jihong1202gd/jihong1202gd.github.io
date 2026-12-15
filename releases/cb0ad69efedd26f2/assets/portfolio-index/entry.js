// Parse-blocking index entry: hide the index before a deferred document transition can paint.
(() => {
  'use strict';
  const address = new URL(location.href);
  const route = address.searchParams.get('open-portfolio');
  const routes = new Set(["about.html","project-kizaki-ako.html","kizaki-ako-balance.html","wuthering-waves-control-analysis.html","study-character-making.html"]);
  const file = routes.has(route) ? route : routes.has(route + '.html') ? route + '.html' : null;
  // Hints share a single policy. Explicit navigation never waits on it.
  const canHint = () => {
    const network = navigator.connection;
    return /^https?:$/.test(address.protocol) && navigator.onLine !== false &&
      !document.hidden && !network?.saveData && !/^(slow-)?2g$/.test(network?.effectiveType || '') &&
      !(network?.downlink > 0 && network.downlink < 1);
  };
  const observe = update => {
    for (const name of ['pageshow', 'online', 'offline']) addEventListener(name, update);
    navigator.connection?.addEventListener?.('change', update);
    document.addEventListener('visibilitychange', update);
  };
  window.portfolioHints = Object.freeze({allowed: canHint, observe});
  // A failed deferred transition must not strand a document behind the cover.
  const shellSource = document.currentScript.src;
  let shellAttempts = 0;
  const recoverTransition = event => {
    const node = event.target;
    if (node?.tagName !== 'SCRIPT' || !node.src ||
        new URL(node.src).href.split('?')[0] !== new URL('./transition.js', shellSource).href) return;
    if (shellAttempts >= 4) {
      if (file && !window.portfolioDocumentRoute) location.replace(target.href);
      return;
    }
    const retry = () => {
      if (window.portfolioDocumentRoute || !node.isConnected) return;
      if (navigator.onLine === false) {addEventListener('online', retry, {once:true});return;}
      const next = document.createElement('script');
      next.src = node.src;
      node.replaceWith(next);
    };
    setTimeout(retry, 450 * 2 ** shellAttempts++);
  };
  addEventListener('error', recoverTransition, true);
  if (/^https?:$/.test(address.protocol) && (!file || file === 'project-kizaki-ako.html')) {
    let modulePromise, store, tries = 0, timer = 0;
    let intent = file !== null;
    let opening = intent;
    let cancelled = false;
    const warmed = new Set(), pending = new Set();
    const loadStore = () => {
      if (!modulePromise) {
        const suffix = tries ? '?resume=' + tries : '';
        modulePromise = import('./byte-store.js' + suffix).then(bytes => store = bytes).catch(error => {
          modulePromise = null;
          throw error;
        });
      }
      return modulePromise;
    };
    const start = () => {
      const name = intent ? 'warmAko' : 'warmCycle';
      if (!canHint() || cancelled || warmed.has(name) || pending.has(name)) return;
      pending.add(name);
      loadStore().then(bytes => {
        if (!cancelled && canHint()) return bytes[name]();
      }).then(blob => {
        if (blob) warmed.add(name);
      }).catch(() => {
        if (tries >= 3 || cancelled || timer) return;
        timer = setTimeout(() => {timer = 0;start();}, 900 * 2 ** tries++);
      }).finally(() => pending.delete(name));
    };
    const policyChanged = () => {
      if (canHint()) start();
      else if (!opening || !document.hidden || navigator.onLine === false) store?.stopHints();
    };
    start();
    observe(policyChanged);
    if (!intent) {
      const chapter = event => event.target?.closest?.('a.chapter[href$="project-kizaki-ako.html"]');
      const select = () => {
        cancelled = false;
        if (intent) return;
        intent = true;
        start();
      };
      let hover;
      document.addEventListener('pointerover', event => {
        const link = chapter(event);
        if (!link || event.pointerType === 'touch' || link.contains(event.relatedTarget)) return;
        clearTimeout(hover);
        hover = setTimeout(select, 280);
      }, true);
      document.addEventListener('pointerout', event => {
        const link = chapter(event);
        if (link && !link.contains(event.relatedTarget)) clearTimeout(hover);
      }, true);
      document.addEventListener('focusin', event => {if (chapter(event)) select();}, true);
      for (const name of ['click', 'auxclick']) {
        document.addEventListener(name, event => {
          if (chapter(event)) {
            opening = true;
            select();
          } else if (event.target?.closest?.('a.chapter')) {
            clearTimeout(hover);
            intent = opening = false;
            cancelled = true;
            store?.stopHints();
          }
        }, true);
      }
    }
  }
  if (!file) return;
  const target = new URL(file, new URL('../../', document.currentScript.src));
  target.hash = address.hash;
  // Local files cannot expose a sibling iframe reliably; keep the registered document and hash.
  if (address.protocol === 'file:') {location.replace(target.href);return;}
  const root = document.documentElement;
  root.dataset.portfolioShell = 'loading';
  const startedAt = performance.now();
  const status = document.createElement('div');
  status.id = 'portfolio-load-status';
  status.hidden = true;
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.setAttribute('aria-atomic', 'true');
  const message = document.createElement('p');
  const recovery = document.createElement('div');
  recovery.className = 'recovery';
  const direct = document.createElement('a');
  direct.textContent = '문서 바로 열기';
  direct.href = target.href;
  const back = document.createElement('a');
  back.textContent = '목차로 돌아가기';
  const home = new URL(address.href);
  home.search = '';
  home.hash = '';
  back.href = home.href;
  recovery.append(direct, back);
  status.append(message, recovery);
  function mount() {
    if (!document.body) return;
    document.body.append(status);
    observer.disconnect();
  }
  const observer = new MutationObserver(mount);
  observer.observe(root, {childList: true});
  mount();
  let complete = false;
  let noticeTimer, slowTimer;
  function show(state = 'loading') {
    if (complete) return;
    if (state === 'error') {clearTimeout(noticeTimer);clearTimeout(slowTimer);}
    status.dataset.state = state;
    message.textContent = state === 'error' ? '문서를 불러오지 못했어요' :
      state === 'slow' ? '연결이 늦어지고 있어요' : '기획서를 펼치는 중';
    status.hidden = false;
  }
  function finish() {
    complete = true;
    clearTimeout(noticeTimer);clearTimeout(slowTimer);
    status.hidden = true;
  }
  noticeTimer = setTimeout(() => show(), 2000);
  slowTimer = setTimeout(() => show('slow'), 15000);
  window.portfolioEntryState = Object.freeze({startedAt, target: target.href, show, finish});
})();
