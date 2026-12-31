(() => {
  // src/bindings/presentation.mjs
  //@include common/parts/first-scene.js


  //@include common/parts/documents.js

  // src/shared/reader/hint-policy.mjs
  function enableHints(address) {
    const canHint = () => {
      const network = navigator.connection;
      return /^https?:$/.test(address.protocol) && navigator.onLine !== false && !document.hidden && !network?.saveData && !/^(slow-)?2g$/.test(network?.effectiveType || "") && !(network?.downlink > 0 && network.downlink < 1);
    };
    const observe = (update) => {
      for (const name of ["pageshow", "online", "offline"]) addEventListener(name, update);
      navigator.connection?.addEventListener?.("change", update);
      document.addEventListener("visibilitychange", update);
    };
    window.portfolioHints = Object.freeze({ allowed: canHint, observe });
    return { canHint, observe };
  }

  // src/shared/reader/index-preparation.mjs
  function queueAnimations({ address, file, canHint, observe, sceneFile: sceneFile2, firstScene: firstScene2 }) {
    if (/^https?:$/.test(address.protocol) && (!file || file === sceneFile2)) {
      let modulePromise, store, tries = 0, timer = 0;
      let opening = file !== null;
      let cancelled = false, pending = false, finished = false;
      const loadStore = () => {
        if (!modulePromise) {
          const suffix = tries ? "?resume=" + tries : "";
          const storeAddress = "/common/byte-store.js" + suffix;
          modulePromise = import(storeAddress).then((bytes) => store = bytes).catch((error) => {
            modulePromise = null;
            throw error;
          });
        }
        return modulePromise;
      };
      // The index readies the first cycle whether or not a worker can draw it
      // ahead. An opened document does so only for a link straight to it.
      const wantsCycle = () => !file || location.hash === firstScene2;
      let primer;
      const received = (path) => {
        if (file || !("SharedWorker" in window) || !("OffscreenCanvas" in window)) return;
        primer ??= store.indexPrimerModule().then((m) => m.indexPrimer()).catch(() => null);
        void primer.then((p) => {
          if (cancelled || !canHint()) return;
          if (path) p?.received(path);
          else p?.start();
        });
      };
      const start = () => {
        if (!canHint() || cancelled || finished || pending) return;
        pending = true;
        loadStore().then((bytes) => {
          if (cancelled || !canHint()) return;
          if (!wantsCycle()) return true;
          return bytes.warmQueue(received, () => received());
        }).then((complete) => {
          if (complete) finished = true;
        }).catch((error) => {
          if (tries >= 3 || cancelled || timer) return;
          timer = setTimeout(
            () => {
              timer = 0;
              start();
            },
            Math.max(900 * 2 ** tries++, error.retryAfterMs || 0)
          );
        }).finally(() => {
          pending = false;
        });
      };
      const policyChanged = (event) => {
        if (event.type === "pageshow") cancelled = false;
        if (canHint()) start();
        else if (!opening || !document.hidden || navigator.onLine === false || navigator.connection?.saveData || /^(slow-)?2g$/.test(navigator.connection?.effectiveType || "")) {
          store?.stopHints();
          void primer?.then((p) => p?.stop());
        }
      };
      start();
      observe(policyChanged);
      if (!file) {
        for (const name of ["click", "auxclick"]) {
          document.addEventListener(name, (event) => {
            const chapter = event.target?.closest?.("a.chapter");
            if (!chapter) return;
            opening = [sceneFile2, "/ako-combat.html"].some((file2) => chapter.getAttribute("href")?.endsWith(file2));
            cancelled = !opening;
            if (opening) start();
            else {
              store?.stopHints();
              void primer?.then((p) => p?.stop());
            }
          }, true);
        }
      }
    }
  }

  // src/shared/reader/entry.mjs
  (() => {
    "use strict";
    const address = new URL(location.href);
    const route = address.searchParams.get("open-portfolio");
    const routes = new Set(Object.keys(documents));
    const file = routes.has(route) ? route : routes.has(route + ".html") ? route + ".html" : null;
    const { canHint, observe } = enableHints(address);
    const shellSource = document.currentScript.src;
    let shellAttempts = 0;
    const recoverTransition = (event) => {
      const node = event.target;
      if (node?.tagName !== "SCRIPT" || !node.src || new URL(node.src).href.split("?")[0] !== new URL("/common/transition.js", shellSource).href) return;
      if (shellAttempts >= 4) {
        if (file && !window.portfolioDocumentRoute) location.replace(target.href);
        return;
      }
      const retry = () => {
        if (window.portfolioDocumentRoute || !node.isConnected) return;
        if (navigator.onLine === false) {
          addEventListener("online", retry, { once: true });
          return;
        }
        const next = document.createElement("script");
        next.src = node.src;
        node.replaceWith(next);
      };
      setTimeout(retry, 450 * 2 ** shellAttempts++);
    };
    addEventListener("error", recoverTransition, true);
    queueAnimations({ address, file, canHint, observe, sceneFile, firstScene });
    if (!file) return;
    const target = new URL(file, new URL("./index.html", document.baseURI));
    target.hash = address.hash;
    if (address.protocol === "file:") {
      location.replace(target.href);
      return;
    }
    const root = document.documentElement;
    root.dataset.portfolioShell = "loading";
    const startedAt = performance.now();
    const status = document.createElement("div");
    status.id = "portfolio-load-status";
    status.hidden = true;
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.setAttribute("aria-atomic", "true");
    const message = document.createElement("p");
    const recovery = document.createElement("div");
    recovery.className = "recovery";
    const direct = document.createElement("a");
    direct.textContent = "문서 바로 열기";
    direct.href = target.href;
    const back = document.createElement("a");
    back.textContent = "목차로 돌아가기";
    const home = new URL(address.href);
    home.search = "";
    home.hash = "";
    back.href = home.href;
    recovery.append(direct, back);
    status.append(message, recovery);
    function mount() {
      if (!document.body) return;
      document.body.append(status);
      observer.disconnect();
    }
    const observer = new MutationObserver(mount);
    observer.observe(root, { childList: true });
    mount();
    let complete = false;
    let noticeTimer, slowTimer;
    function show(state = "loading") {
      if (complete) return;
      if (state === "error") {
        clearTimeout(noticeTimer);
        clearTimeout(slowTimer);
      }
      status.dataset.state = state;
      message.textContent = state === "error" ? "문서를 불러오지 못했어요" : state === "slow" ? "연결이 늦어지고 있어요" : "기획서를 펼치는 중";
      status.hidden = false;
    }
    function finish() {
      complete = true;
      clearTimeout(noticeTimer);
      clearTimeout(slowTimer);
      status.hidden = true;
    }
    noticeTimer = setTimeout(() => show(), 2e3);
    slowTimer = setTimeout(() => show("slow"), 15e3);
    window.portfolioEntryState = Object.freeze({ startedAt, target: target.href, show, finish });
  })();
})();
