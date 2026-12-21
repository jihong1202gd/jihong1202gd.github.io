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
  var firstScene = "#slide-p2-c";
  var orderModule = () => import("../../../ako-01a27a39/assets/portfolio-index/ako-order.js");
  var backdrop = (small, base) => new URL(small ? "../../../ako-01a27a39/assets/portfolio-index/sakura-hill-mobile.webp" : "../../../ako-01a27a39/assets/portfolio-index/sakura-hill-4x.webp", base);

  // src/shared/reader/session.mjs
  var ReaderSession = class {
    constructor(doc, adapter, ports) {
      this.doc = doc;
      this.adapter = adapter;
      this.ports = ports;
      this.features = /* @__PURE__ */ new Map();
      this.lifetime = new AbortController();
      this.phase = "active";
      const signal = this.lifetime.signal;
      doc.defaultView.addEventListener("pagehide", (event) => event.persisted ? this.suspend() : this.dispose(), { signal });
      doc.defaultView.addEventListener("pageshow", () => this.resume(), { signal });
    }
    register(key, feature) {
      if (this.phase === "disposed") throw Error("Expired reader");
      if (this.features.has(key)) return this.features.get(key);
      this.features.set(key, feature);
      return feature;
    }
    select(anchor) {
      if (this.phase !== "active") return false;
      const target = anchor ? this.doc.getElementById(anchor) : this.adapter.start(this.doc);
      if (!target) return false;
      this.ports.align(target);
      return true;
    }
    owns(target) {
      if (this.phase !== "active") return true;
      if (this.adapter.spec.interactive && target?.closest?.(this.adapter.spec.interactive)) return true;
      return Array.from(this.features.values()).some((port) => port.owns?.(target));
    }
    suspend() {
      if (this.phase === "active") {
        this.phase = "suspended";
        for (const f of this.features.values()) f.suspend?.();
      }
    }
    resume() {
      if (this.phase === "suspended") {
        this.phase = "active";
        for (const f of this.features.values()) f.resume?.();
      }
    }
    dispose() {
      if (this.phase === "disposed") return;
      this.phase = "disposed";
      this.lifetime.abort();
      for (const f of Array.from(this.features.values()).reverse()) f.dispose?.();
      this.features.clear();
    }
  };

  // src/shared/reader/document-adapter.mjs
  var DocumentAdapter = class {
    constructor(spec) {
      this.spec = spec;
    }
    pages(doc) {
      return Array.from(doc.querySelectorAll(this.spec.selector));
    }
    surface(doc) {
      return this.spec.surface && doc.querySelector(this.spec.surface) || doc.body;
    }
    ready(doc) {
      return !!doc?.body && this.spec.markers.every((marker) => doc.querySelector(marker));
    }
    start(doc) {
      return doc?.getElementById(this.spec.contents);
    }
    boundary(doc, direction) {
      const pages = this.pages(doc);
      return direction > 0 ? pages.at(-1) : pages[0];
    }
    mount(doc, ports) {
      return new ReaderSession(doc, this, ports);
    }
  };

  // src/shared/reader/host.mjs
  var ReaderHost = class {
    constructor(specs) {
      this.adapters = /* @__PURE__ */ new Map();
      for (const [path, spec] of Object.entries(specs)) this.register(path, new DocumentAdapter(spec));
    }
    register(path, adapter) {
      if (this.adapters.has(path)) throw Error("Duplicate document");
      this.adapters.set(path, adapter);
    }
    mount(path, doc) {
      if (!this.adapters.has(path)) return null;
      if (this.current?.phase !== "disposed" && this.current?.doc === doc && this.current?.adapter === this.adapters.get(path)) return this.current;
      this.current?.dispose();
      return this.current = this.adapters.get(path).mount(doc, { align(target) {
        const win = doc.defaultView, rect = target.getBoundingClientRect();
        const top2 = win.portfolioReaderPageTop?.(rect.height) || 0;
        win.scrollTo({ top: win.scrollY + rect.top - top2, behavior: "instant" });
      } });
    }
  };

  // src/shared/reader/gesture.mjs
  var Intervention = class {
    constructor(session) {
      this.session = session;
      const { signal } = session.lifetime;
      const cancel = () => this.cancel();
      for (const key of ["blur", "pagehide", "orientationchange"]) window.addEventListener(key, cancel, { signal });
      window.screen?.orientation?.addEventListener("change", cancel, { signal });
      document.addEventListener("pointercancel", (e) => {
        if (e.pointerType !== "touch") this.cancel();
      }, { signal, capture: true });
      document.addEventListener("freeze", cancel, { signal });
      const wheel = (e) => {
        if (e.defaultPrevented || e.ctrlKey || e.metaKey) return;
        const layer = this.layer();
        if (!layer) return;
        if (layer.contains(e.target)) {
          for (let n = e.target; n; n = n.parentElement) {
            if (n.scrollHeight > n.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(n).overflowY) && (e.deltaY > 0 ? n.scrollTop + n.clientHeight < n.scrollHeight - 1 : n.scrollTop > 0)) return;
            if (n === layer) break;
          }
        }
        if (e.cancelable) e.preventDefault();
      };
      document.addEventListener("wheel", wheel, { signal, passive: false });
    }
    layer() {
      const live = document.querySelector('dialog[open], [aria-modal="true"]:not(dialog):not([hidden])');
      return live?.getClientRects().length ? live : null;
    }
    cancel() {
      this.session.doc.dispatchEvent(new Event("reader:cancel-gesture"));
    }
  };

  // src/shared/reader/page-images.mjs
  var PageImages = class {
    constructor(session) {
      this.session = session;
      this.warm = /* @__PURE__ */ new WeakSet();
      this.visible = /* @__PURE__ */ new Set();
      this.pages = session.adapter.pages(session.doc);
      this.selector = session.adapter.spec.selector;
      this.listener = new Intervention(session);
      this.onRange = (entries) => {
        for (const x of entries) x.isIntersecting ? this.visible.add(x.target) : this.visible.delete(x.target);
        this.queue();
      };
      this.observer = new IntersectionObserver(this.onRange);
      for (const p of this.pages) this.observer.observe(p);
      const target = (event) => this.hint(event.target?.closest?.(this.selector));
      const fragment = () => {
        try {
          this.hint(document.getElementById(decodeURIComponent(location.hash.slice(1)))?.closest(this.selector));
        } catch {
        }
      };
      const { signal } = session.lifetime;
      for (const key of ["focusin", "beforematch"]) document.addEventListener(key, target, { capture: true, signal });
      window.addEventListener("hashchange", fragment, { signal });
      window.addEventListener("pageshow", fragment, { signal });
      document.addEventListener("visibilitychange", () => document.hidden ? this.suspend() : this.resume(), { signal });
      fragment();
    }
    hint(page) {
      if (!page || document.hidden || this.session.phase !== "active") return;
      for (const img of page.querySelectorAll('img[loading="lazy"][src]')) {
        if (this.warm.has(img) || img.closest("template,dialog,[hidden]") || img.complete && img.naturalWidth) continue;
        this.warm.add(img);
        img.loading = "eager";
        img.decode?.().catch(() => this.warm.delete(img));
      }
    }
    queue() {
      if (this.ticket || document.hidden || this.session.phase !== "active") return;
      this.ticket = requestAnimationFrame(() => {
        this.ticket = 0;
        const pages = /* @__PURE__ */ new Set();
        for (const p of this.visible) {
          if (p.closest("[inert],.paper-buffer")) continue;
          const index = this.pages.indexOf(p);
          pages.add(p);
          pages.add(this.pages[index - 1]);
          pages.add(this.pages[index + 1]);
        }
        for (const p of pages) this.hint(p);
      });
    }
    suspend() {
      cancelAnimationFrame(this.ticket);
      this.ticket = 0;
      this.listener.cancel();
    }
    resume() {
      this.queue();
    }
    dispose() {
      this.suspend();
      this.observer.disconnect();
      this.visible.clear();
      this.pages = [];
    }
  };

  // src/shared/reader/screen.mjs
  function mountScreen(session) {
    const start = () => {
      if (session.phase !== "disposed") session.register("images", new PageImages(session));
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true, signal: session.lifetime.signal });
    else start();
  }

  // src/shared/reader/navigation.mjs
  function navigation(routes, transitionSource) {
    const normalizeDocumentName = (name) => routes.has(name) ? name : routes.has((name || "") + ".html") ? name + ".html" : null;
    function canonicalDocumentPath(pathname) {
      const path = pathname.replace(/\/+$/, "");
      const slash = path.lastIndexOf("/");
      const name = normalizeDocumentName(path.slice(slash + 1));
      return name ? path.slice(0, slash + 1) + name : pathname;
    }
    function documentFromPath(pathname) {
      return normalizeDocumentName(canonicalDocumentPath(pathname).split("/").pop());
    }
    const readerBase = new URL("../../", transitionSource);
    const resolveDocument = (name) => new URL(name, readerBase);
    const version = readerBase.pathname.match(/\/releases\/([^/]+)\/$/)?.[1];
    function readerAddress(route) {
      const next = new URL("../../index.html", transitionSource);
      if (routes.has(route)) next.searchParams.set("open-portfolio", route);
      if (version) next.searchParams.set("portfolio-version", version);
      return next;
    }
    return { normalizeDocumentName, canonicalDocumentPath, documentFromPath, readerBase, resolveDocument, version, readerAddress };
  }

  // src/shared/reader/reading-state.mjs
  function readingState(routes, documentFromPath) {
    const openedStorageKey = "jihong-portfolio-opened-v1";
    function recordOpenedDocument() {
      const route = documentFromPath(location.pathname);
      if (!routes.has(route)) return;
      try {
        const saved = JSON.parse(localStorage.getItem(openedStorageKey) || "[]");
        const opened = new Set((Array.isArray(saved) ? saved : []).filter((item) => routes.has(item)));
        if (opened.has(route)) return;
        opened.add(route);
        localStorage.setItem(openedStorageKey, JSON.stringify([...opened]));
      } catch (_) {
      }
    }
    const readingSessionKey = "jihong-portfolio-reading-session-v1";
    const READING_IDLE_MS = 30 * 60 * 1e3;
    function readReadingSession(now = Date.now()) {
      try {
        const saved = JSON.parse(localStorage.getItem(readingSessionKey) || "null");
        if (saved && Number.isFinite(saved.completedAt) && Number.isFinite(saved.lastActivity) && saved.completedAt > 0 && saved.completedAt <= saved.lastActivity && now >= saved.lastActivity && now - saved.lastActivity < READING_IDLE_MS) return saved;
      } catch (_) {
      }
      return null;
    }
    function touchReadingSession(completed = false) {
      const now = Date.now(), saved = readReadingSession(now);
      if (!completed && (!saved || now - saved.lastActivity < 1e4)) return;
      try {
        localStorage.setItem(readingSessionKey, JSON.stringify({
          completedAt: saved?.completedAt || now,
          lastActivity: now
        }));
      } catch (_) {
      }
    }
    return { recordOpenedDocument, readReadingSession, touchReadingSession };
  }

  // src/shared/reader/input.mjs
  function connectInput(session, file, routes, documents2, resolveDocument) {
    const { signal } = session.lifetime;
    const resetWheel = () => {
      lastWheelAt = -Infinity;
      boundaryDirection = wheelDistance = wheelDirection = 0;
    };
    document.addEventListener("reader:cancel-gesture", resetWheel, { signal });
    const boundaryPage = (direction) => session.adapter.boundary(document, direction);
    const sequence = [...routes];
    const documentIndex = sequence.indexOf(file);
    const lastPages = Object.fromEntries(sequence.map((path) => [path, documents2[path].last]));
    let navigating = false;
    let lastWheelAt = -Infinity;
    let boundaryDirection = 0;
    let wheelDirection = 0;
    let wheelDistance = 0;
    function atBoundary(direction) {
      const page = boundaryPage(direction);
      if (!page?.getClientRects().length) return false;
      const rect = page.getBoundingClientRect();
      if (rect.height <= 0 || rect.bottom <= 0 || rect.top >= innerHeight) return false;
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
      if (session.owns(target) || !document.body || navigating || !sequence[documentIndex + direction] || matchMedia("print").matches || document.body.classList.contains("strip-view")) return false;
      if (document.getElementById("portfolio-transition") || (window.visualViewport?.scale ?? 1) > 1.01 || document.querySelector("[data-paper-enlarged]")) return false;
      if (Number(getComputedStyle(document.body).zoom) > 1.01 || ownsScroll(target, direction)) return false;
      if ([...document.querySelectorAll('dialog[open], [aria-modal="true"]:not(dialog):not([hidden])')].some((node) => node.getClientRects().length && getComputedStyle(node).visibility !== "hidden")) return false;
      try {
        if ([document, window.top.document].some((doc) => [...doc.querySelectorAll(".reader-fit, #reader-fit")].some((button) => /^\d+(?:\.\d+)?%$/.test(button.textContent.trim())))) return false;
      } catch (_) {
      }
      return atBoundary(direction);
    }
    window.portfolioTurnDocument = (step, target) => {
      const direction = Math.sign(step);
      if (!direction || !canTurn(direction, target)) return false;
      navigating = true;
      const destinationDocument = sequence[documentIndex + direction];
      const destination = resolveDocument(destinationDocument);
      if (direction < 0) destination.hash = lastPages[destinationDocument];
      destination.searchParams.set("portfolio-opening", "sakura");
      destination.searchParams.set("portfolio-started", String(Date.now()));
      window.top.location.assign(destination.href);
      return true;
    };
    window.portfolioAdvanceDocument = (target) => window.portfolioTurnDocument(1, target);
    window.addEventListener("wheel", (event) => {
      const now = performance.now();
      const direction = Math.sign(event.deltaY);
      if (now - lastWheelAt > 180) {
        wheelDistance = 0;
        wheelDirection = direction;
        boundaryDirection = direction && canTurn(direction, event.target) ? direction : 0;
      }
      lastWheelAt = now;
      if (document.getElementById("portfolio-transition") && !event.ctrlKey && !event.metaKey) {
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
    }, { capture: true, passive: false, signal });
    addEventListener("pageshow", (event) => {
      if (!event.persisted) return;
      navigating = false;
      boundaryDirection = 0;
      wheelDistance = 0;
      lastWheelAt = -Infinity;
    }, { signal });
  }

  // src/shared/reader/viewport.mjs
  function connectViewport(session) {
    const nativeViewports = new Set([window.visualViewport].filter(Boolean));
    try {
      if (window.top.visualViewport) nativeViewports.add(window.top.visualViewport);
    } catch (_) {
    }
    const nativeZoomed = () => [...nativeViewports].some((viewport) => viewport.scale > 0 && Math.abs(viewport.scale - 1) > 0.01);
    let fittedScale = null;
    let nativeFitFrame = 0;
    for (const viewport of nativeViewports) viewport.addEventListener("resize", () => {
      if (nativeZoomed()) return;
      cancelAnimationFrame(nativeFitFrame);
      nativeFitFrame = requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
    }, { passive: true, signal: session.lifetime.signal });
    window.portfolioReaderViewport = () => {
      const top2 = window.top === window ? document.getElementById("portfolio-reader-tools")?.getBoundingClientRect().height || 0 : 0;
      let before = 0, after = 0;
      let surface = session.adapter.surface(document) || document.body;
      for (; surface && surface !== document.documentElement; surface = surface.parentElement) {
        const style = getComputedStyle(surface);
        before += (parseFloat(style.paddingTop) || 0) + (parseFloat(style.marginTop) || 0);
        after += (parseFloat(style.paddingBottom) || 0) + (parseFloat(style.marginBottom) || 0);
      }
      const width = document.documentElement.clientWidth || innerWidth;
      const height = Math.max(1, innerHeight - top2);
      const nextScale = Math.max(1e-3, Math.min(
        width / 1960,
        Math.max(1, height - before - after) / 1080,
        1
      ));
      if (fittedScale === null || !nativeZoomed()) fittedScale = nextScale;
      return { top: top2, height, scale: fittedScale };
    };
    window.portfolioReaderPageTop = (pageHeight) => {
      const viewport = window.portfolioReaderViewport();
      return viewport.top + Math.max(0, (viewport.height - pageHeight) / 2);
    };
  }

  // src/shared/reader/prefetch.mjs
  function prewarmDocuments({ indexPage, routes, entry, documentFromPath, resolveDocument }) {
    const policy = window.portfolioHints;
    if (!indexPage || routes.has(entry) || !policy) return;
    const queue = /* @__PURE__ */ new Map(), seen = /* @__PURE__ */ new Set();
    let busy = false, paused = false;
    function pump() {
      if (paused || busy || !policy.allowed() || !queue.size) return;
      const [address, as] = queue.entries().next().value;
      queue.delete(address);
      seen.add(address);
      if (Array.from(document.querySelectorAll("link[rel=preload],link[rel=prefetch]")).some((l) => l.href === address) || performance.getEntriesByName(address).length) {
        queueMicrotask(pump);
        return;
      }
      busy = true;
      const link = document.createElement("link");
      link.rel = "prefetch";
      link.href = address;
      link.as = as;
      link.fetchPriority = "low";
      if (as === "font") {
        link.type = "font/woff2";
        link.crossOrigin = "anonymous";
      }
      let settled = false;
      const next = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        busy = false;
        pump();
      };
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
    for (const chapter of document.querySelectorAll("a.chapter")) {
      let ticket;
      const cancel = () => {
        cancelAnimationFrame(ticket);
        ticket = 0;
      };
      const warm = () => {
        cancel();
        ticket = requestAnimationFrame(() => {
          const route = documentFromPath(new URL(chapter.href).pathname);
          if (route) hint(route, "document", true);
        });
      };
      chapter.addEventListener("pointerenter", warm);
      chapter.addEventListener("focus", warm);
      chapter.addEventListener("pointerleave", cancel);
      chapter.addEventListener("blur", cancel);
      const href = chapter.getAttribute("href");
      chapter.addEventListener("click", () => {
        cancel();
        const route = documentFromPath(new URL(href, document.baseURI).pathname);
        if (route) {
          const address = resolveDocument(route).href;
          queue.delete(address);
          seen.add(address);
        }
        paused = true;
        setTimeout(() => {
          paused = false;
          pump();
        }, 2500);
      });
    }
    function idleWarm() {
      if (document.getElementById("index-entry-transition")) {
        setTimeout(idleWarm, 150);
        return;
      }
      const run = () => {
        for (const route of routes) hint(route, "document");
        hint("/releases/res-01a27ed8/assets/fonts/noto-kr-49027547.woff2", "font");
      };
      if ("requestIdleCallback" in window) requestIdleCallback(run, { timeout: 1800 });
      else setTimeout(run, 400);
    }
    if (document.readyState === "complete") idleWarm();
    else addEventListener("load", idleWarm, { once: true });
  }

  // src/shared/reader/cover-shell.mjs
  function createLayer({ intro, covered, target, repeatPresentation, MIN_PRESENTATION_MS, DOCUMENT_MAX_MS, routes, entry, transitionSource }) {
    const host = document.createElement("div");
    host.id = intro ? "index-entry-transition" : "portfolio-transition";
    host.dataset.phase = intro ? "waiting" : covered ? "loading" : "closing";
    const shortOpening = !intro && repeatPresentation;
    const presentationMs = intro ? MIN_PRESENTATION_MS : DOCUMENT_MAX_MS;
    const createdAt = performance.now();
    host.dataset[intro ? "minimumMs" : "maximumMs"] = String(presentationMs);
    host.dataset.presentation = intro ? "intro" : shortOpening ? "repeat" : "first";
    host.dataset.backdrop = !covered && !intro ? "hill" : "white";
    const band = !routes.has(entry) && window.portfolioMobileSurface?.geometry ? window.portfolioMobileSurface.element : null;
    host.dataset.surface = band ? "document-band" : "viewport";
    host.style.cssText = "position:fixed;inset:0;height:100vh;height:100dvh;z-index:2147483647;display:block;" + (!covered && !intro ? "background:#fff;" : "");
    if (band) host.style.cssText = "position:absolute;inset:0;z-index:2147483647;display:block;" + (!covered && !intro ? "background:#fff;" : "");
    const shadow = host.attachShadow({ mode: "open" });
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
    </style>${!covered && !intro ? '<div class="departure-scenery" aria-hidden="true"></div>' : ""}<canvas class="white" aria-hidden="true"></canvas><canvas class="petals" aria-hidden="true"></canvas>
    ${intro ? "" : '<div class="message" role="status" aria-live="polite"><div class="loading-card"><svg class="perched-beret" viewBox="-1.05 -.8 2.1 1.45" aria-hidden="true" focusable="false"><g stroke="#b1a4ad" stroke-width=".025" stroke-linejoin="round"><ellipse cx=".03" cy=".28" rx=".66" ry=".17" transform="rotate(-3 .03 .28)" fill="#eee5e7"/><path fill="#fffdfa" d="M-.88 .16C-.87-.19-.36-.56.17-.49C.69-.44 1.02-.12.86.13C.65.35-.38.47-.81.32C-.91.29-.93.22-.88.16Z"/><path fill="none" stroke="#c9bbc3" stroke-width=".018" d="M-.74 .28C-.15 .06 .42 .02 .8 .13"/><path fill="#fffdfa" d="M-.04-.49C-.13-.57-.12-.67-.04-.65C.02-.63.02-.55.03-.49Z"/></g></svg><span>기획서를 펼치는 중</span><div class="loading-meter" aria-hidden="true"><div class="loading-track"><div class="loading-fill"></div></div><div class="loading-disc" aria-hidden="true"><svg class="disc-spin" viewBox="0 0 24 24" focusable="false"><defs><linearGradient id="disc-metal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fafbfc"/><stop offset=".3" stop-color="#c4cad4"/><stop offset=".52" stop-color="#fff"/><stop offset=".8" stop-color="#cdd2dc"/><stop offset="1" stop-color="#f8f8fc"/></linearGradient></defs><circle cx="12" cy="12" r="11" fill="url(#disc-metal)" stroke="#bfc1ca" stroke-width=".8"/><path d="M12 12 20.5 5A11 11 0 0 1 22.3 8.2Z" fill="#ed326e" opacity=".65"/><path d="M12 12 3.6 19.1A11 11 0 0 1 1.7 15.9Z" fill="#ffb40d" opacity=".7"/><path d="M12 12 4.1 4.4A11 11 0 0 1 7.4 2Z" fill="#fff" opacity=".75"/><circle cx="12" cy="12" r="4.7" fill="none" stroke="#aeb4c0" stroke-width=".5"/><circle cx="12" cy="12" r="2.8" fill="#fffdfa" stroke="#afb2bc" stroke-width=".7"/></svg></div></div></div><div class="recovery"><a class="direct">문서 바로 열기</a><a class="return">목차로 돌아가기</a></div></div>'}`;
    if (!intro) {
      shadow.querySelector(".message span").textContent = "기획서를 펼치는 중";
      shadow.querySelector(".direct").href = target.href;
      shadow.querySelector(".return").href = new URL("../../index.html", transitionSource).href;
    }
    const white = shadow.querySelector(".white"), canvas = shadow.querySelector(".petals");
    const paint = white.getContext("2d"), ctx = canvas.getContext("2d");
    return { host, white, canvas, paint, ctx, shadow, band, shortOpening, presentationMs, createdAt };
  }

  // src/shared/reader/cover-meter.mjs
  function coverMeter({ intro, covered, host, shadow, target }) {
    const loadingFill = intro ? null : shadow.querySelector(".loading-fill");
    let lastBar = 0;
    let initialBar = 0.04;
    if (covered && !intro) try {
      const saved = JSON.parse(sessionStorage.getItem("portfolio-transition-progress"));
      sessionStorage.removeItem("portfolio-transition-progress");
      if (saved && saved.target === target.pathname && Date.now() - saved.at >= 0 && Date.now() - saved.at < 15e3 && Number.isFinite(saved.value)) initialBar = Math.max(0.04, Math.min(0.9, saved.value));
    } catch (_) {
    }
    function updateBar(value) {
      if (!loadingFill) return;
      const next = Math.max(lastBar, Math.min(1, value));
      if (next === lastBar) return;
      loadingFill.style.transform = `scaleX(${next})`;
      lastBar = next;
      host.dataset.loadingProgress = next.toFixed(5);
    }
    updateBar(initialBar);
    return { updateBar, value: () => lastBar };
  }

  // src/shared/reader/cover-report.mjs
  function reportCover({
    profile,
    frameTimes,
    drawTimes,
    intro,
    covered,
    width,
    height,
    host,
    presentationMs,
    DOCUMENT_MAX_MS,
    INTRO_REVEAL_MS,
    createdAt
  }) {
    if (!profile) return;
    const sorted = [...frameTimes].sort((a, b) => a - b), sum = frameTimes.reduce((a, b) => a + b, 0);
    const result = {
      mode: intro ? "index" : covered ? "document" : "departure",
      width,
      height,
      samples: frameTimes.length,
      fps: sum ? 1e3 * frameTimes.length / sum : 0,
      p95FrameMs: sorted[Math.floor((sorted.length - 1) * 0.95)] || 0,
      framesOver33Ms: frameTimes.filter((x) => x > 33.4).length,
      presentation: host.dataset.presentation,
      minimumMs: intro ? presentationMs : 0,
      maximumMs: intro ? null : DOCUMENT_MAX_MS,
      endReason: host.dataset.endReason || "animation",
      revealMs: intro ? INTRO_REVEAL_MS : 0,
      totalMs: Math.round(performance.now() - createdAt),
      documentReadyMs: Number(host.dataset.documentReadyMs || 0),
      revealStartMs: Number(host.dataset.revealStartMs || 0),
      averageDrawMs: drawTimes.length ? drawTimes.reduce((a, b) => a + b, 0) / drawTimes.length : 0,
      peakDrawMs: drawTimes.length ? Math.max(...drawTimes) : 0
    };
    const report = document.createElement("script");
    report.type = "application/json";
    report.id = "transition-performance";
    report.textContent = JSON.stringify(result);
    document.documentElement.append(report);
  }

  // src/shared/reader/petal-sprite.mjs
  function petalTile() {
    const sprite = document.createElement("canvas");
    sprite.width = 72;
    sprite.height = 72;
    const tile = sprite.getContext("2d");
    tile.translate(36, 36);
    tile.scale(32, 32);
    const pink = tile.createLinearGradient(-1, -1, 1, 1);
    pink.addColorStop(0, "#ffe8f1");
    pink.addColorStop(0.45, "#f5a5c2");
    pink.addColorStop(1, "#e475a0");
    tile.fillStyle = pink;
    tile.beginPath();
    tile.moveTo(0, 1);
    tile.bezierCurveTo(-1.1, 0.4, -0.9, -0.8, -0.28, -1);
    tile.lineTo(0, -0.68);
    tile.lineTo(0.25, -0.98);
    tile.bezierCurveTo(0.95, -0.55, 0.8, 0.55, 0, 1);
    tile.fill();
    return sprite;
  }

  // src/shared/reader/beret.mjs
  function drawBeret(ms, ctx, host, started, journey, width, viewHeight, viewTop) {
    const t = (ms - started) / 1e3, u = journey;
    const cubic = (a, b, c, d, v) => {
      const q = 1 - v;
      return q * q * q * a + 3 * q * q * v * b + 3 * q * v * v * c + v * v * v * d;
    };
    let x, y, turn;
    if (u < 0.25) {
      const v = u / 0.25;
      x = cubic(-0.14, 0.04, 0.26, 0.5, v) * width;
      y = cubic(0.66, 0.67, 0.6, 0.5, v) * viewHeight + viewTop;
      turn = -0.25 + v * 0.1;
    } else if (u < 0.5) {
      const v = (u - 0.25) / 0.25;
      x = cubic(0.5, 0.76, 0.74, 0.52, v) * width;
      y = cubic(0.5, 0.3, 0.08, 0.1, v) * viewHeight + viewTop;
      turn = -0.15 - v * 2.8;
    } else if (u < 0.73) {
      const v = (u - 0.5) / 0.23;
      x = cubic(0.52, 0.2, 0.18, 0.5, v) * width;
      y = cubic(0.1, 0.02, 0.33, 0.5, v) * viewHeight + viewTop;
      turn = -2.95 - v * 3;
    } else {
      const v = (u - 0.73) / 0.27;
      x = cubic(0.5, 0.72, 0.87, 1.15, v) * width;
      y = cubic(0.5, 0.59, 0.41, 0.37, v) * viewHeight + viewTop;
      turn = -5.95 + v * 0.5;
    }
    const distance = ((x / width - 0.5) / 0.3) ** 2 + (((y - viewTop) / viewHeight - 0.5) / 0.32) ** 2;
    const sizeFactor = 1.25 + 3.8 * Math.exp(-distance * 1.25);
    host.dataset.beretX = x.toFixed(1);
    host.dataset.beretY = y.toFixed(1);
    host.dataset.beretScale = sizeFactor.toFixed(3);
    const size = Math.max(76, Math.min(160, width * 0.2)) * sizeFactor;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn + Math.sin(t * 3) * 0.08);
    ctx.scale(size / 2, size / 2 * (0.85 + Math.cos(t * 2.8) * 0.1));
    ctx.lineWidth = 0.025;
    ctx.strokeStyle = "#b1a4ad";
    ctx.lineJoin = "round";
    ctx.shadowColor = "rgba(143,100,119,.14)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = "#eee5e7";
    ctx.beginPath();
    ctx.ellipse(0.03, 0.28, 0.66, 0.17, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = "#fffdfa";
    ctx.beginPath();
    ctx.moveTo(-0.88, 0.16);
    ctx.bezierCurveTo(-0.87, -0.19, -0.36, -0.56, 0.17, -0.49);
    ctx.bezierCurveTo(0.69, -0.44, 1.02, -0.12, 0.86, 0.13);
    ctx.bezierCurveTo(0.65, 0.35, -0.38, 0.47, -0.81, 0.32);
    ctx.bezierCurveTo(-0.91, 0.29, -0.93, 0.22, -0.88, 0.16);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#c9bbc3";
    ctx.lineWidth = 0.018;
    ctx.beginPath();
    ctx.moveTo(-0.74, 0.28);
    ctx.bezierCurveTo(-0.15, 0.06, 0.42, 0.02, 0.8, 0.13);
    ctx.stroke();
    ctx.strokeStyle = "#b1a4ad";
    ctx.lineWidth = 0.025;
    ctx.fillStyle = "#fffdfa";
    ctx.beginPath();
    ctx.moveTo(-0.04, -0.49);
    ctx.bezierCurveTo(-0.13, -0.57, -0.12, -0.67, -0.04, -0.65);
    ctx.bezierCurveTo(0.02, -0.63, 0.02, -0.55, 0.03, -0.49);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // src/shared/reader/cover.mjs
  function makePresentation({ backdrop: backdrop2, requestedMotionOff, entry, repeatPresentation, MIN_PRESENTATION_MS, DOCUMENT_MAX_MS, routes, reduced, url, transitionSource, profile, INTRO_REVEAL_MS, elapsedBeforeArrival, DOCUMENT_REVEAL_MS, touchReadingSession }) {
    let motionOff = reduced.matches || requestedMotionOff;
    function createCover(covered, target, intro = false) {
      const { host, white, canvas, paint, ctx, shadow, band, shortOpening, presentationMs, createdAt } = createLayer({ intro, covered, target, repeatPresentation, MIN_PRESENTATION_MS, DOCUMENT_MAX_MS, routes, entry, transitionSource });
      const meter = coverMeter({ intro, covered, host, shadow, target }), { updateBar } = meter;
      if (!paint || !ctx) throw new Error("Canvas unavailable");
      const rootStyle = document.documentElement.style;
      const savedScrollStyles = ["overflow", "scrollbar-gutter"].map((name) => [name, rootStyle.getPropertyValue(name), rootStyle.getPropertyPriority(name)]);
      if (!band) {
        rootStyle.setProperty("overflow", "hidden");
        rootStyle.setProperty("scrollbar-gutter", "auto");
      }
      (band || document.documentElement).append(host);
      let viewTop = 0, viewHeight = 0;
      let width, height, base, petals = [], frame = 0, last = 0, progress = covered ? 1 : 0;
      let disposed = false, finishTimer = 0, openingStarted = null, openingFraction = 0;
      let revealStarted = null, revealFraction = 0;
      let originalPetals = null;
      let started = performance.now(), departureReady = covered || intro || reduced.matches, imageTimer = 0;
      const frameTimes = [], drawTimes = [];
      let previousProfileFrame = 0;
      const rand = (a, b) => a + Math.random() * (b - a);
      const smooth = (u) => {
        u = Math.max(0, Math.min(1, u));
        return u * u * (3 - 2 * u);
      };
      let activeCount = 0, gust = 0, petalScale = 1, journey = 0;
      let savedField = null;
      if (covered && !intro && !motionOff) try {
        const saved = JSON.parse(sessionStorage.getItem("portfolio-transition-field"));
        sessionStorage.removeItem("portfolio-transition-field");
        if (saved && saved.target === target.pathname && Date.now() - saved.at >= 0 && Date.now() - saved.at < 15e3 && Array.isArray(saved.petals)) savedField = saved;
      } catch (_) {
      }
      const sprite = petalTile();
      function field(ms) {
        const age = Math.max(0, ms - started);
        journey = intro ? openingStarted === null || ms < openingStarted ? Math.min(0.73, age / (MIN_PRESENTATION_MS - INTRO_REVEAL_MS) * 0.73) : 0.73 + 0.27 * openingFraction : Math.min(1, ((covered ? elapsedBeforeArrival : 0) + age) / 2200);
        gust = intro ? 1 - smooth(journey) : shortOpening ? 0.12 + 0.2 * Math.sin(Math.PI * Math.min(1, age / 1e3)) : smooth(journey);
        const peak = intro ? base * 5 : shortOpening ? base * 2 : Math.min(1600, Math.max(base * 10, Math.round(width * height / 900)));
        activeCount = motionOff ? 0 : Math.round((base + (peak - base) * gust) * (intro ? 1 : 0.75));
        petalScale = intro ? 1 + gust * 0.45 : 1;
        if (!motionOff) while (petals.length < activeCount) petals.push(make(false, true));
        host.style.setProperty("--beret-sway", (2 + gust * 10).toFixed(2) + "deg");
        host.dataset.petalCount = String(activeCount);
        host.dataset.gust = gust.toFixed(3);
      }
      function make(initial = true, depthLayer = false) {
        return {
          x: initial || depthLayer ? rand(-width * 0.1, width * 1.1) : rand(-Math.max(110, width * 0.18), -90),
          y: rand(-25, height + 25),
          size: rand(6, Math.random() < 0.16 ? 27 : 15),
          speed: rand(24, 44),
          drift: rand(-16, -5),
          phase: rand(0, Math.PI * 2),
          angle: rand(0, 6.3),
          spin: rand(-0.8, 0.8),
          alpha: rand(0.5, 0.82),
          visibility: initial ? 1 : 0
        };
      }
      function carryField() {
        if (!intro) try {
          sessionStorage.setItem("portfolio-transition-progress", JSON.stringify({ target: target.pathname, at: Date.now(), value: meter.value() }));
        } catch (_) {
        }
        if (intro || motionOff) return;
        try {
          sessionStorage.setItem("portfolio-transition-field", JSON.stringify({ target: target.pathname, at: Date.now(), width, height, petals }));
        } catch (_) {
        }
      }
      function resize() {
        const oldWidth = width, oldHeight = height;
        const bounds = host.getBoundingClientRect();
        width = Math.max(1, bounds.width);
        height = Math.max(1, bounds.height);
        const geometry = band ? window.portfolioMobileSurface.geometry : null;
        viewHeight = geometry?.visible || height;
        viewTop = geometry?.scrollTop || 0;
        if (band) {
          const message = shadow.querySelector(".message");
          if (message) {
            message.style.bottom = height - viewTop - viewHeight + 28 + "px";
            message.style.maxHeight = Math.max(1, viewHeight - 40) + "px";
          }
          const image = shadow.querySelector(".departure-scenery");
          if (image) {
            image.style.backgroundImage = `url("${backdrop2(true, transitionSource).href}")`;
            image.style.backgroundSize = "auto " + getComputedStyle(document.documentElement).getPropertyValue("--surface-image-height");
            image.style.backgroundPosition = "57% " + getComputedStyle(document.documentElement).getPropertyValue("--surface-image-top");
            image.style.backgroundRepeat = "repeat-y";
          }
        }
        base = width < 700 ? 26 : 44;
        const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(16e6 / (width * height)));
        for (const surface of [white, canvas]) {
          surface.width = Math.max(1, Math.round(width * dpr));
          surface.height = Math.max(1, Math.round(height * dpr));
          surface.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        if (savedField) {
          petals = savedField.petals.slice(0, 1600).map((p) => ({ ...p, x: p.x * width / savedField.width, y: p.y * height / savedField.height }));
          host.dataset.continuity = "restored";
          savedField = null;
        } else if (oldWidth && oldHeight) {
          for (const p of petals) {
            p.x *= width / oldWidth;
            p.y *= height / oldHeight;
          }
        } else {
          petals = Array.from({ length: motionOff ? 0 : Math.round(base * (intro ? 5 : 0.75)) }, () => make());
        }
        if (motionOff) petals = [];
        field(performance.now());
        host.dataset.baseCount = String(base);
        whiten();
      }
      function whiten() {
        paint.clearRect(0, 0, width, height);
        if (!intro && revealStarted !== null) {
          if (revealFraction >= 1) return;
          paint.save();
          paint.translate(width / 2, height / 2);
          paint.scale(width / 2, height / 2);
          const edge = 1.9 * (1 - revealFraction) - 0.45;
          const inner = Math.max(0, edge - 0.35), outer2 = Math.max(1e-3, edge + 0.35);
          const alpha = Math.min(1, Math.max(0, (edge + 0.35) / 0.7));
          const fill2 = paint.createRadialGradient(0, 0, inner, 0, 0, outer2);
          fill2.addColorStop(0, `rgba(255,255,255,${alpha})`);
          fill2.addColorStop(1, "rgba(255,255,255,0)");
          paint.fillStyle = fill2;
          paint.fillRect(-1, -1, 2, 2);
          paint.restore();
          return;
        }
        if (progress >= 1) {
          paint.fillStyle = "#fff";
          paint.fillRect(0, 0, width, height);
          return;
        }
        if (progress <= 0) return;
        paint.save();
        paint.translate(width / 2, height / 2);
        paint.scale(width / 2, height / 2);
        const hole = 1.8 * (1 - progress) - 0.35, outer = Math.max(1e-3, hole + 0.35);
        const fill = paint.createRadialGradient(0, 0, Math.max(0, hole), 0, 0, outer);
        fill.addColorStop(0, `rgba(255,255,255,${Math.max(0, -hole / 0.35)})`);
        fill.addColorStop(1, "#fff");
        paint.fillStyle = fill;
        paint.fillRect(-1, -1, 2, 2);
        paint.restore();
      }
      function draw(p, t) {
        ctx.save();
        ctx.translate(p.x + Math.sin(p.phase) * 18, p.y);
        ctx.rotate(p.angle);
        const size = p.size * petalScale;
        ctx.scale(size, size * (Math.cos(p.phase * 1.3) * 0.3 + 0.7));
        const blend = intro ? Math.min(1, (1 - openingFraction) / 0.15) : 1 - revealFraction;
        ctx.globalAlpha = Math.min(0.95, p.alpha + gust * (intro ? 0 : 0.12)) * blend * p.visibility;
        ctx.drawImage(sprite, -1.125, -1.125, 2.25, 2.25);
        ctx.restore();
      }
      function render(ms) {
        if (disposed || document.hidden) {
          frame = 0;
          last = 0;
          return;
        }
        if (!departureReady) {
          frame = requestAnimationFrame(render);
          return;
        }
        const drawStarted = profile ? performance.now() : 0;
        if (profile && previousProfileFrame) frameTimes.push(ms - previousProfileFrame);
        previousProfileFrame = ms;
        const dt = last ? Math.min((ms - last) / 1e3, 0.06) : 0;
        last = ms;
        if (intro && openingStarted !== null) {
          const elapsed = Math.max(0, Math.min(1, (ms - openingStarted) / INTRO_REVEAL_MS));
          openingFraction = elapsed * elapsed * (3 - 2 * elapsed);
          progress = 1 - openingFraction;
          whiten();
          host.dataset.phase = "opening";
          if (elapsed === 1) {
            stop();
            return;
          }
        } else if (revealStarted !== null) {
          const elapsed = Math.max(0, Math.min(1, (ms - revealStarted) / DOCUMENT_REVEAL_MS));
          revealFraction = smooth(elapsed);
          host.dataset.revealFraction = revealFraction.toFixed(4);
          whiten();
          if (elapsed === 1) {
            stop();
            return;
          }
        } else if (!covered && progress < 1) {
          const elapsed = reduced.matches ? 1 : Math.max(0, Math.min(
            1,
            (ms - started - (shortOpening ? 0 : 300)) / (shortOpening ? 280 : 700)
          ));
          progress = elapsed * elapsed * (3 - 2 * elapsed);
          whiten();
          if (elapsed === 1) {
            host.dataset.phase = "covered";
          }
        }
        field(ms);
        if (!intro) updateBar(host.dataset.phase === "revealing" ? 1 : Math.min(0.9, 0.1 + 0.8 * ((covered ? elapsedBeforeArrival : 0) + ms - started) / presentationMs));
        if (intro && originalPetals && openingFraction > 0.85) originalPetals.hidden = false;
        ctx.clearRect(0, 0, width, height);
        let drawn = 0;
        const swirl = intro ? journey > 0.25 && journey < 0.73 ? Math.sin((journey - 0.25) / 0.48 * Math.PI) : 0 : gust * 0.65;
        for (let i = 0; i < petals.length; i++) {
          let p = petals[i];
          const targetAlpha = !motionOff && i < activeCount ? 1 : 0;
          p.visibility += (targetAlpha - p.visibility) * (1 - Math.exp(-dt / 0.4));
          if (p.visibility < 2e-3 && targetAlpha === 0) continue;
          const dx = p.x - width * 0.5, dy = p.y - height * 0.3;
          const influence = swirl * Math.exp(-((dx / (width * 0.4)) ** 2 + (dy / (height * 0.45)) ** 2));
          const depth = 0.72 + p.size / 22;
          const vx = Math.abs(p.drift) + gust * width * 0.55 * depth + dy * influence * 1.5;
          const vy = p.speed * (1 + gust * 0.7) - gust * height * 0.13 * depth - dx * influence * 1.5;
          const response = 1 - Math.exp(-dt / 0.18);
          p.vx = p.vx === void 0 ? vx : p.vx + (vx - p.vx) * response;
          p.vy = p.vy === void 0 ? vy : p.vy + (vy - p.vy) * response;
          const petalStep = dt * (intro ? 1 : 0.8);
          p.x += p.vx * petalStep;
          p.y += p.vy * petalStep;
          p.angle += p.spin * (1 + gust * 2) * petalStep;
          p.phase += (0.7 + gust * 2.3) * petalStep;
          if (p.y > height + 80 || p.y < -100 || p.x < -Math.max(180, width * 0.4) || p.x > width + 80) {
            const opacity = p.visibility;
            p = petals[i] = make(false);
            p.visibility = opacity;
          }
          draw(p, ms / 1e3);
          if (p.visibility > 0.01) drawn++;
        }
        host.dataset.drawnCount = String(drawn);
        host.dataset.windSpeed = String(Math.round(gust * width * 0.55 * (intro ? 1 : 0.8)));
        if (intro && !motionOff) drawBeret(ms, ctx, host, started, journey, width, viewHeight, viewTop);
        if (profile) drawTimes.push(performance.now() - drawStarted);
        frame = requestAnimationFrame(render);
      }
      function visibility() {
        previousProfileFrame = 0;
        if (document.hidden) {
          cancelAnimationFrame(frame);
          frame = 0;
          last = 0;
        } else if (!frame && !disposed) frame = requestAnimationFrame(render);
      }
      function stop() {
        if (disposed) return;
        disposed = true;
        cancelAnimationFrame(frame);
        clearTimeout(slowTimer);
        clearTimeout(finishTimer);
        clearTimeout(imageTimer);
        removeEventListener("resize", resize);
        reduced.removeEventListener("change", motionPreference);
        window.visualViewport?.removeEventListener("resize", resize);
        removeEventListener("portfolio-surface", resize);
        coverResizeObserver.disconnect();
        removeEventListener("click", skipIntro, true);
        removeEventListener("keydown", skipIntro, true);
        document.removeEventListener("visibilitychange", visibility);
        document.removeEventListener("DOMContentLoaded", hideOriginalPetals);
        if (originalPetals) originalPetals.hidden = false;
        if (!intro && revealStarted !== null && !document.hidden && performance.now() - revealStarted >= DOCUMENT_REVEAL_MS - 40) touchReadingSession(true);
        reportCover({
          profile,
          frameTimes,
          drawTimes,
          intro,
          covered,
          width,
          height,
          host,
          presentationMs,
          DOCUMENT_MAX_MS,
          INTRO_REVEAL_MS,
          createdAt
        });
        host.remove();
        for (const [name, value, priority] of band ? [] : savedScrollStyles) {
          if (value) rootStyle.setProperty(name, value, priority);
          else rootStyle.removeProperty(name);
        }
      }
      function skipIntro(event) {
        if (!intro || disposed) return;
        if (event.type === "keydown" && (event.repeat || event.ctrlKey || event.metaKey || event.altKey || ["Shift", "Control", "Alt", "Meta"].includes(event.key))) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        host.dataset.endReason = "input";
        stop();
      }
      function finish() {
        if (disposed || host.dataset.phase === "revealing") return;
        if (intro) {
          if (reduced.matches) {
            stop();
            return;
          }
          if (openingStarted === null) openingStarted = Math.max(performance.now(), started + MIN_PRESENTATION_MS - INTRO_REVEAL_MS);
          if (!finishTimer) finishTimer = setTimeout(stop, Math.max(0, openingStarted - performance.now()) + INTRO_REVEAL_MS + 400);
          return;
        }
        host.dataset.phase = "complete";
        updateBar(1);
        host.dataset.revealStartMs = String(Math.round(performance.now() - createdAt));
        if (!document.hidden) touchReadingSession(true);
        stop();
      }
      const slowTimer = intro ? 0 : setTimeout(() => {
        host.dataset.slow = "";
        shadow.querySelector(".message span").textContent = "연결이 늦어지고 있어요";
      }, 8e3);
      function hideOriginalPetals() {
        if (intro && !disposed) {
          originalPetals = document.getElementById("petals");
          if (originalPetals) originalPetals.hidden = true;
        }
      }
      function motionPreference() {
        motionOff = reduced.matches || requestedMotionOff;
        if (intro && reduced.matches) {
          stop();
          return;
        }
        if (reduced.matches && !departureReady) {
          clearTimeout(imageTimer);
          departureReady = true;
          started = performance.now();
          last = 0;
        }
        resize();
      }
      const coverResizeObserver = new ResizeObserver(resize);
      coverResizeObserver.observe(host);
      addEventListener("portfolio-surface", resize, { passive: true });
      window.visualViewport?.addEventListener("resize", resize, { passive: true });
      addEventListener("resize", resize, { passive: true });
      document.addEventListener("visibilitychange", visibility);
      reduced.addEventListener("change", motionPreference);
      if (intro) {
        addEventListener("click", skipIntro, true);
        addEventListener("keydown", skipIntro, true);
        hideOriginalPetals();
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", hideOriginalPetals, { once: true });
      }
      resize();
      frame = requestAnimationFrame(render);
      if (!departureReady) {
        host.dataset.phase = "preparing";
        const image = document.createElement("img");
        const prepared = (ok) => {
          if (disposed || departureReady) return;
          clearTimeout(imageTimer);
          departureReady = true;
          started = performance.now();
          last = 0;
          previousProfileFrame = 0;
          if (ok && !band) shadow.querySelector(".departure-scenery").append(image);
          host.dataset.backgroundReady = ok ? "decoded" : "fallback";
          host.dataset.phase = "closing";
        };
        const loaded = () => {
          if (typeof image.decode === "function") image.decode().then(() => prepared(true), () => prepared(false));
          else prepared(true);
        };
        imageTimer = setTimeout(() => prepared(false), 4e3);
        image.addEventListener("load", loaded, { once: true });
        image.addEventListener("error", () => prepared(false), { once: true });
        image.alt = "";
        const hill = backdrop2(matchMedia("(max-width: 700px)").matches, transitionSource);
        image.src = hill.href;
        if (image.complete && image.naturalWidth > 0) loaded();
      }
      return {
        host,
        finish,
        stop,
        carryField,
        ready: () => departureReady && progress >= 1,
        startedAt: () => Date.now() - (performance.now() - started)
      };
    }
    return createCover;
  }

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

  // src/shared/reader/music.mjs
  var musicStopChannel;
  try {
    musicStopChannel = new BroadcastChannel("jihong-portfolio-bgm");
  } catch (_) {
  }
  function requestMusicStop() {
    try {
      localStorage.setItem("jihong-portfolio-bgm-v1", "off");
    } catch (_) {
    }
    try {
      localStorage.setItem("jihong-portfolio-bgm-stop-v1", `${Date.now()}:${Math.random()}`);
    } catch (_) {
    }
    window.dispatchEvent(new Event("portfolio-bgm-stop"));
    try {
      musicStopChannel?.postMessage("stop");
    } catch (_) {
    }
  }
  function bindMusicEscape(target) {
    try {
      const doc = target.document;
      if (!doc.documentElement || doc.documentElement.dataset.bgmEscapeBound) return;
      doc.documentElement.dataset.bgmEscapeBound = "true";
      target.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !event.repeat) requestMusicStop();
      }, true);
      doc.addEventListener("load", (event) => {
        if (event.target.tagName === "IFRAME") bindMusicEscape(event.target.contentWindow);
      }, true);
      for (const frame of doc.querySelectorAll("iframe")) bindMusicEscape(frame.contentWindow);
    } catch (_) {
    }
  }

  // src/shared/reader/deep-link.mjs
  function queueDeepLink(documentFromPath, { sceneFile: sceneFile2, firstScene: firstScene2, orderModule: orderModule2 }) {
    if (window === top && /^https?:$/.test(location.protocol) && documentFromPath(location.pathname) === sceneFile2) {
      const first = location.hash === firstScene2;
      const order = orderModule2();
      void Promise.all([import("../../../reader-01a29350/assets/portfolio-index/byte-store.js"), order]).then(([bytes]) => {
        if (first && location.hash === firstScene2) bytes.preferCycle();
        return bytes.warmQueue();
      }).catch(() => {
      });
    }
  }

  // src/shared/reader/document-retry.mjs
  function retryAfterError(retry, exhausted) {
    let attempt = 0, pending = false, timer, done = false;
    const off = () => {
      clearTimeout(timer);
      removeEventListener("online", resume);
      document.removeEventListener("visibilitychange", resume);
    };
    function resume() {
      if (!pending || done || document.hidden || navigator.onLine === false) return;
      off();
      pending = false;
      retry();
    }
    function wait() {
      if (document.hidden || navigator.onLine === false) {
        addEventListener("online", resume);
        document.addEventListener("visibilitychange", resume);
      } else resume();
    }
    function finish() {
      done = true;
      off();
    }
    function failed() {
      if (done || pending) return;
      if (attempt >= 5) {
        finish();
        exhausted?.();
        return;
      }
      pending = true;
      timer = setTimeout(wait, 500 * 2 ** attempt++);
    }
    return { failed, finish };
  }

  // src/shared/reader/toolbar-fit.mjs
  function afterToolbarFit(doc, spec, { limit = 350 } = {}) {
    if (!spec.nativeControls) return Promise.resolve();
    const child = doc.defaultView;
    const bar = doc.querySelector(".viewer-toolbar");
    if (!bar || !child) return Promise.resolve();
    return new Promise((resolve) => {
      let observer, scheduled = null, closed = false;
      const finish = () => {
        if (closed) return;
        closed = true;
        clearTimeout(deadline);
        observer?.disconnect();
        if (scheduled !== null) child.cancelAnimationFrame(scheduled);
        child.removeEventListener("pagehide", finish);
        resolve();
      };
      const deadline = setTimeout(finish, limit);
      child.addEventListener("pagehide", finish, { once: true });
      function check() {
        if (closed || !bar.hidden || scheduled !== null) return;
        observer?.disconnect();
        scheduled = child.requestAnimationFrame(() => {
          if (!closed) scheduled = child.requestAnimationFrame(finish);
        });
      }
      if (!bar.hidden) {
        observer = new child.MutationObserver(check);
        observer.observe(bar, { attributes: true, attributeFilter: ["hidden"] });
      }
      check();
    });
  }

  // src/shared/reader/outgoing.mjs
  function startOutgoing({ resolveDocument, entry, url, cleanAddress, createCover, documents: documents2, retryAfterError: retryAfterError2, canonicalDocumentPath, host, DOCUMENT_MAX_MS }) {
    const target = resolveDocument(entry);
    target.hash = url.hash;
    cleanAddress();
    const entryState = window.portfolioEntryState;
    if (!entryState) {
      location.replace(target.href);
      return;
    }
    let cover, frame, watchdog;
    const shellStarted = entryState.startedAt;
    try {
      let printDocument = function(event) {
        if (!ready || event.defaultPrevented || event.altKey || !event.ctrlKey && !event.metaKey || event.key.toLowerCase() !== "p") return;
        event.preventDefault();
        frame.contentWindow.focus();
        frame.contentWindow.print();
      }, delayedNotice = function() {
        entryState.show("slow");
      }, failure = function() {
        if (ready) return;
        recovery.failed();
        failed = true;
        clearTimeout(watchdog);
        document.documentElement.dataset.portfolioShell = "error";
        entryState.show("loading");
        revealDocument("error");
      }, revealDocument = function(reason) {
        if (revealed) return;
        revealed = true;
        clearTimeout(revealTimer);
        cover.host.dataset.endReason = reason;
        document.title = frame.title;
        history.replaceState(history.state, "", target);
        document.documentElement.dataset.portfolioShell = ready ? "ready" : failed ? "error" : "loading";
        printSource.hidden = !ready;
        cover.finish();
        if (ready) frame.focus({ preventScroll: true });
        else entryState.show("loading");
      };
      cover = createCover(false, target);
      document.documentElement.dataset.portfolioShell = "loading";
      const pauseIndex = () => {
        const toggle = document.querySelector(".motion-toggle");
        if (toggle && toggle.getAttribute("aria-pressed") === "false") toggle.click();
      };
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", pauseIndex, { once: true });
      else pauseIndex();
      frame = document.createElement("iframe");
      frame.id = "portfolio-document";
      frame.title = "포트폴리오 문서";
      frame.tabIndex = 0;
      frame.allowFullscreen = true;
      frame.setAttribute("aria-hidden", "true");
      frame.inert = true;
      const printSource = document.createElement("a");
      printSource.className = "portfolio-print-source";
      printSource.textContent = "인쇄용 문서 열기 ↗";
      printSource.href = target.href;
      printSource.target = "_blank";
      printSource.rel = "noopener";
      printSource.hidden = true;
      let ready = false, failed = false, revealed = false, revealTimer = 0;
      const documentMarkers = documents2[entry].markers;
      const recovery = retryAfterError2(() => {
        if (ready || !frame.isConnected) return;
        failed = false;
        document.documentElement.dataset.portfolioShell = "loading";
        entryState.show("loading");
        try {
          const current = frame.contentWindow.location;
          if (current.href === target.href) current.reload();
          else current.replace(target.href);
        } catch (_) {
          frame.src = target.href;
        }
      }, () => entryState.show("error"));
      frame.addEventListener("error", failure);
      frame.addEventListener("load", () => {
        let doc;
        try {
          doc = frame.contentDocument;
          if (doc?.URL === "about:blank") return;
          if (!doc?.body || canonicalDocumentPath(new URL(doc.URL).pathname) !== canonicalDocumentPath(target.pathname) || !host.adapters.get(entry).ready(doc)) throw new Error("Document unavailable");
        } catch (_) {
          failure();
          return;
        }
        const fonts = doc.fonts ? doc.fonts.ready : Promise.resolve();
        const layout = afterToolbarFit(doc, host.adapters.get(entry).spec);
        Promise.all([layout, Promise.race([fonts, new Promise((resolve) => setTimeout(resolve, 1200))])]).then(() => {
          if (doc !== frame.contentDocument || ready) return;
          recovery.finish();
          ready = true;
          failed = false;
          clearTimeout(watchdog);
          cover.host.dataset.documentReadyMs = String(Math.round(performance.now() - shellStarted));
          frame.title = doc.title || "포트폴리오 문서";
          document.documentElement.dataset.portfolioShell = "ready";
          const statusFocused = document.getElementById("portfolio-load-status")?.contains(document.activeElement);
          entryState.finish();
          frame.removeAttribute("aria-hidden");
          frame.inert = false;
          if (revealed) {
            document.title = frame.title;
            printSource.hidden = false;
            if (statusFocused) frame.focus({ preventScroll: true });
          }
          frame.contentWindow.addEventListener("keydown", printDocument, true);
          for (const link of doc.querySelectorAll("a[href]")) {
            const address = new URL(link.getAttribute("href"), target);
            if (!link.hasAttribute("download") && (!link.target || link.target === "_self") && address.origin === target.origin && address.pathname !== target.pathname && /\.html$/.test(address.pathname)) link.target = "_top";
          }
          revealDocument("ready");
        });
      });
      frame.src = target.href;
      document.documentElement.append(frame);
      document.documentElement.append(printSource);
      addEventListener("keydown", printDocument, true);
      watchdog = setTimeout(delayedNotice, Math.max(0, 15e3 - (performance.now() - shellStarted)));
      revealTimer = setTimeout(() => revealDocument("timeout"), Math.max(0, DOCUMENT_MAX_MS - (performance.now() - shellStarted)));
    } catch (_) {
      clearTimeout(watchdog);
      if (cover) cover.stop();
      location.replace(target.href);
    }
  }

  // src/shared/reader/transition.mjs
  (() => {
    "use strict";
    bindMusicEscape(window);
    const host = new ReaderHost(documents);
    const routes = new Set(Object.keys(documents));
    const transitionSource = document.currentScript.src;
    const { normalizeDocumentName, canonicalDocumentPath, documentFromPath, readerBase, resolveDocument, version, readerAddress } = navigation(routes, transitionSource);
    queueDeepLink(documentFromPath, { sceneFile, firstScene, orderModule });
    const { recordOpenedDocument, readReadingSession, touchReadingSession } = readingState(routes, documentFromPath);
    window.portfolioDocumentRoute = Object.freeze({
      host,
      documents,
      normalize: normalizeDocumentName,
      fromPath: documentFromPath,
      canonicalPath: canonicalDocumentPath,
      readerAddress,
      retryAfterError
    });
    dispatchEvent(new Event("portfolio-route-ready"));
    if (document.readyState === "complete") recordOpenedDocument();
    else addEventListener("load", recordOpenedDocument, { once: true });
    const url = new URL(location.href);
    const rawFile = url.pathname.split("/").pop();
    const file = documentFromPath(url.pathname) || (rawFile === "index" ? "index.html" : rawFile);
    const entry = normalizeDocumentName(url.searchParams.get("open-portfolio"));
    if ((file === "" || file === "index.html") && routes.has(entry) && window.paperDevice?.matches) {
      const target = resolveDocument(entry);
      target.hash = url.hash;
      location.replace(target.href);
      return;
    }
    const current = host.mount(file, document);
    if (current) {
      mountScreen(current);
      connectInput(current, file, routes, documents, resolveDocument);
      connectViewport(current);
    }
    const arriving = routes.has(file) && url.searchParams.get("portfolio-opening") === "sakura";
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const MIN_PRESENTATION_MS = 3e3;
    const repeatPresentation = Boolean(readReadingSession());
    touchReadingSession();
    addEventListener("pointerdown", () => touchReadingSession(), { passive: true });
    addEventListener("keydown", () => touchReadingSession(), { passive: true });
    addEventListener("focus", () => {
      if (!document.hidden) touchReadingSession();
    });
    const INTRO_REVEAL_MS = 1150;
    const DOCUMENT_MAX_MS = 2e3;
    const DOCUMENT_REVEAL_MS = repeatPresentation ? 450 : 1e3;
    const profile = url.searchParams.get("transition-profile") === "1";
    const navigationStarted = Number(url.searchParams.get("portfolio-started"));
    const navigationElapsed = Date.now() - navigationStarted;
    const elapsedBeforeArrival = navigationStarted > 0 && navigationElapsed >= 0 && navigationElapsed < 15e3 ? navigationElapsed : 0;
    if (window.top === window && (routes.has(file) || routes.has(entry))) {
      let attachReader = function() {
        if (document.getElementById("portfolio-reader-tools")) return;
        const reader = document.createElement("script");
        reader.src = new URL("./reader.js?v=20261123-reader-hash-ready", transitionSource).href;
        reader.onload = recovery.finish;
        reader.onerror = () => {
          reader.remove();
          recovery.failed();
        };
        document.head.append(reader);
      };
      const recovery = retryAfterError(attachReader);
      attachReader();
    }
    const requestedMotionOff = url.searchParams.get("petal-motion") === "off";
    function cleanAddress() {
      for (const key of ["open-portfolio", "portfolio-opening", "portfolio-started", "petal-motion", "portfolio-version"]) url.searchParams.delete(key);
      for (const link of document.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"]')) {
        link.href = link.href;
      }
      history.replaceState(history.state, "", url);
    }
    const createCover = makePresentation({ backdrop, requestedMotionOff, entry, repeatPresentation, MIN_PRESENTATION_MS, DOCUMENT_MAX_MS, routes, reduced, url, transitionSource, profile, INTRO_REVEAL_MS, elapsedBeforeArrival, DOCUMENT_REVEAL_MS, touchReadingSession });
    if (arriving) {
      cleanAddress();
      let cover;
      try {
        let end = function(reason) {
          if (ended) return;
          ended = true;
          clearTimeout(deadline);
          cover.host.dataset.endReason = reason;
          cover.finish();
        };
        cover = createCover(true, url);
        const arrivalStarted = performance.now();
        let ended = false;
        const deadline = setTimeout(() => end("timeout"), Math.max(0, DOCUMENT_MAX_MS - elapsedBeforeArrival));
        const ready = () => {
          const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
          Promise.race([fonts, new Promise((resolve) => setTimeout(resolve, 1200))]).then(() => {
            cover.host.dataset.documentReadyMs = String(Math.round(performance.now() - arrivalStarted + elapsedBeforeArrival));
            end("ready");
          });
        };
        if (document.readyState === "complete") ready();
        else addEventListener("load", ready, { once: true });
        addEventListener("pageshow", (event) => {
          if (event.persisted) {
            clearTimeout(deadline);
            cover.stop();
          }
        });
      } catch (_) {
        if (cover) cover.stop();
        document.getElementById("portfolio-transition")?.remove();
      }
      return;
    }
    const indexPage = file === "" || file === "index.html";
    if (indexPage && !routes.has(entry) && !reduced.matches) {
      let intro;
      try {
        intro = createCover(true, url, true);
        const watchdog = setTimeout(() => intro.finish(), 4500);
        const ready = () => {
          const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
          Promise.race([fonts, new Promise((resolve) => setTimeout(resolve, 800))]).then(() => {
            clearTimeout(watchdog);
            intro.finish();
          });
        };
        if (document.readyState === "complete") ready();
        else addEventListener("load", ready, { once: true });
        addEventListener("pageshow", (event) => {
          if (event.persisted) intro.stop();
        });
      } catch (_) {
        if (intro) intro.stop();
        document.getElementById("index-entry-transition")?.remove();
      }
    }
    function bindChapters() {
      prewarmDocuments({ indexPage, routes, entry, documentFromPath, resolveDocument });
      const chapters = document.querySelectorAll("a.chapter");
      for (const link of chapters) {
        link.target = "_blank";
        link.rel = "noopener";
        link.addEventListener("auxclick", (event) => {
          if (event.button === 1 && !event.defaultPrevented) window.dispatchEvent(new Event("portfolio-bgm-pause"));
        });
        link.addEventListener("click", (event) => {
          if (event.defaultPrevented || event.button !== 0) return;
          const target = new URL(link.href);
          const route = documentFromPath(target.pathname);
          if (target.origin !== url.origin || !routes.has(route)) return;
          window.dispatchEvent(new Event("portfolio-bgm-pause"));
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          const opening = readerAddress(route);
          opening.hash = target.hash;
          if (reduced.matches || document.querySelector("#petals")?.dataset.motion === "paused") opening.searchParams.set("petal-motion", "off");
          if (profile) opening.searchParams.set("transition-profile", "1");
          const original = link.getAttribute("href");
          link.href = opening.href;
          setTimeout(() => link.setAttribute("href", original), 0);
        });
      }
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bindChapters, { once: true });
    else bindChapters();
    if (!routes.has(entry)) return;
    startOutgoing({ resolveDocument, entry, url, cleanAddress, createCover, documents, retryAfterError, canonicalDocumentPath, host, DOCUMENT_MAX_MS });
  })();
})();
