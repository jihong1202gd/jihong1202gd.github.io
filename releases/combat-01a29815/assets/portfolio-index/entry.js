(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
    get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
  }) : x)(function(x) {
    if (typeof require !== "undefined") return require.apply(this, arguments);
    throw Error('Dynamic require of "' + x + '" is not supported');
  });
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // src/bindings/presentation.mjs
  var sceneFile = "project-kizaki-ako.html";
  var primerModule = () => import("../../../ako-01a27d3e/ako-visualization/runtime/cycle-channel.js");

  // src/bindings/documents.mjs
  var definitions = {
    "about.html": {
      "id": "profile",
      "number": "0",
      "name": "자기 PR",
      "contents": "v13-contents",
      "paper": "v13-contents",
      "pdf": "about.pdf",
      "last": "v13-direction",
      "selector": "main.v13-main > .page",
      "markers": [
        "main.v13-main > #v13-cover",
        "main.v13-main > #v13-direction"
      ],
      "interactive": "[data-origin-image]",
      "actionLabel": "문서 목차",
      "style": "../../../ako-01a27a39/assets/portfolio-index/reader.css?v=20261112-balance-reader-1"
    },
    "project-kizaki-ako.html": {
      "id": "ako",
      "number": "1",
      "name": "캐릭터 제안서",
      "contents": "slide-toc",
      "paper": "slide-toc",
      "pdf": "project-kizaki-ako.pdf",
      "last": "slide-end",
      "selector": "body > .slide[id]",
      "markers": [
        "body > #slide-cover.slide",
        "body > #slide-end.slide"
      ],
      "pages": [
        {
          "id": "ako.slide-cover",
          "anchor": "slide-cover"
        },
        {
          "id": "ako.slide-overview",
          "anchor": "slide-overview"
        },
        {
          "id": "ako.slide-toc",
          "anchor": "slide-toc"
        },
        {
          "id": "ako.cover-part-1",
          "anchor": "cover-part-1"
        },
        {
          "id": "ako.slide-01",
          "anchor": "slide-01"
        },
        {
          "id": "ako.slide-03",
          "anchor": "slide-03"
        },
        {
          "id": "ako.slide-04",
          "anchor": "slide-04"
        },
        {
          "id": "ako.slide-05",
          "anchor": "slide-05"
        },
        {
          "id": "ako.slide-06",
          "anchor": "slide-06"
        },
        {
          "id": "ako.cover-part-2",
          "anchor": "cover-part-2"
        },
        {
          "id": "ako.slide-p2-a",
          "anchor": "slide-p2-a"
        },
        {
          "id": "ako.slide-p2-b",
          "anchor": "slide-p2-b"
        },
        {
          "id": "ako.cycle",
          "anchor": "slide-p2-c",
          "live": 8
        },
        {
          "id": "ako.slide-p2-d",
          "anchor": "slide-p2-d"
        },
        {
          "id": "ako.cover-part-3",
          "anchor": "cover-part-3"
        },
        {
          "id": "ako.slide-09",
          "anchor": "slide-09"
        },
        {
          "id": "ako.slide-10",
          "anchor": "slide-10"
        },
        {
          "id": "ako.blink.practice",
          "anchor": "slide-blink-practice"
        },
        {
          "id": "ako.slide-11",
          "anchor": "slide-11"
        },
        {
          "id": "ako.slide-12",
          "anchor": "slide-12"
        },
        {
          "id": "ako.slide-13",
          "anchor": "slide-13",
          "live": 14
        },
        {
          "id": "ako.slide-14",
          "anchor": "slide-14",
          "live": 15
        },
        {
          "id": "ako.slide-15",
          "anchor": "slide-15",
          "live": 16
        },
        {
          "id": "ako.cover-part-4",
          "anchor": "cover-part-4"
        },
        {
          "id": "ako.combat.practice",
          "anchor": "slide-combat-practice"
        },
        {
          "id": "ako.slide-17",
          "anchor": "slide-17",
          "live": 18
        },
        {
          "id": "ako.slide-18",
          "anchor": "slide-18",
          "live": 19
        },
        {
          "id": "ako.slide-19",
          "anchor": "slide-19",
          "live": 20
        },
        {
          "id": "ako.melee.1",
          "anchor": "slide-20",
          "live": 21
        },
        {
          "id": "ako.slide-21",
          "anchor": "slide-21",
          "live": 22
        },
        {
          "id": "ako.slide-22",
          "anchor": "slide-22",
          "live": 23
        },
        {
          "id": "ako.slide-23",
          "anchor": "slide-23",
          "live": 24
        },
        {
          "id": "ako.slide-24",
          "anchor": "slide-24",
          "live": 25
        },
        {
          "id": "ako.slide-25",
          "anchor": "slide-25",
          "live": 26
        },
        {
          "id": "ako.slide-26",
          "anchor": "slide-26",
          "live": 27
        },
        {
          "id": "ako.ranged.5",
          "anchor": "slide-27",
          "live": 28
        },
        {
          "id": "ako.slide-28",
          "anchor": "slide-28",
          "live": 29
        },
        {
          "id": "ako.slide-29",
          "anchor": "slide-29",
          "live": 30
        },
        {
          "id": "ako.slide-30",
          "anchor": "slide-30",
          "live": 31
        },
        {
          "id": "ako.slide-31",
          "anchor": "slide-31",
          "live": 32
        },
        {
          "id": "ako.slide-32",
          "anchor": "slide-32",
          "live": 33
        },
        {
          "id": "ako.slide-end",
          "anchor": "slide-end"
        }
      ],
      "practiceLinks": [
        14,
        15,
        16
      ],
      "interactive": '#slide-blink-practice [data-input],#slide-combat-practice button,#lab-dialog,[data-ako-ref="playerScrub"]',
      "actionLabel": "문서 목차",
      "style": "../../../ako-01a27a39/assets/portfolio-index/reader.css?v=20261112-balance-reader-1"
    },
    "kizaki-ako-balance.html": {
      "id": "balance",
      "number": "1-2",
      "name": "아코 전투 밸런스 설계",
      "contents": "contents",
      "paper": "contents",
      "pdf": "kizaki-ako-balance.pdf",
      "last": "appendix",
      "selector": "#document .bs-page",
      "markers": [
        "#document #opening.bs-page",
        "#document #appendix.bs-page"
      ],
      "nativeControls": true,
      "interactive": ".viewer-toolbar,[data-image]",
      "actionLabel": "문서 목차",
      "style": "../../../ako-01a27a39/assets/portfolio-index/reader.css?v=20261112-balance-reader-1"
    },
    "wuthering-waves-control-analysis.html": {
      "id": "control",
      "number": "2",
      "name": "전투 조작 분석",
      "contents": "contents",
      "paper": "contents",
      "pdf": "wuthering-waves-control-analysis.pdf",
      "last": "end",
      "selector": ".v106-page-wrap .v106-page",
      "markers": [
        "#cover.v106-page-wrap > .v106-page",
        "#end.v106-page-wrap > .v106-page"
      ],
      "surface": "main.v106-main",
      "interactive": "#comparison-simulator,.v106-zoom",
      "printWidth": 1920,
      "actionLabel": "문서 목차",
      "style": "../../../ako-01a27a39/assets/portfolio-index/reader.css?v=20261112-balance-reader-1"
    },
    "study-character-making.html": {
      "id": "study",
      "number": "3",
      "name": "스터디 부록",
      "contents": "opening",
      "paper": null,
      "pdf": "study-character-making.pdf",
      "last": "person-summary",
      "selector": ".ap-document > .ap-page",
      "markers": [
        ".ap-document > #opening.ap-page",
        ".ap-document > #person-summary.ap-page"
      ],
      "surface": "main.ap-document",
      "interactive": ".ap-image-link",
      "printWidth": 1920,
      "actionLabel": "문서 처음",
      "style": "../../../ako-01a27a39/assets/portfolio-index/reader.css?v=20261112-balance-reader-1"
    }
  };

  // src/shared/reader/registry.mjs
  var documents = Object.freeze(Object.fromEntries(
    Object.entries(definitions).map(([path, meta]) => [path, Object.freeze({ ...meta, markers: Object.freeze(meta.markers) })])
  ));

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
  function queueAnimations({ address, file, canHint, observe, sceneFile: sceneFile2, primerModule: primerModule2 }) {
    if (/^https?:$/.test(address.protocol) && (!file || file === sceneFile2)) {
      let modulePromise, store, tries = 0, timer = 0;
      let opening = file !== null;
      let cancelled = false, pending = false, finished = false;
      const loadStore = () => {
        if (!modulePromise) {
          const suffix = tries ? "?resume=" + tries : "";
          const storeAddress = "../../../reader-01a29350/assets/portfolio-index/byte-store.js" + suffix;
          modulePromise = import(storeAddress).then((bytes) => store = bytes).catch((error) => {
            modulePromise = null;
            throw error;
          });
        }
        return modulePromise;
      };
      let primer;
      const received = (path) => {
        if (file || !("SharedWorker" in window) || !("OffscreenCanvas" in window)) return;
        primer ??= primerModule2().then((m) => m.indexPrimer()).catch(() => null);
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
            opening = chapter.getAttribute("href")?.endsWith(sceneFile2);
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
      if (node?.tagName !== "SCRIPT" || !node.src || new URL(node.src).href.split("?")[0] !== new URL("./transition.js", shellSource).href) return;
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
    queueAnimations({ address, file, canHint, observe, sceneFile, primerModule });
    if (!file) return;
    const target = new URL(file, new URL("../../index.html", document.currentScript.src));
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
