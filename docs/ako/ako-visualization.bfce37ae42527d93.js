import { populateSheet } from "/docs/ako/sheet-controls.840d880ab17a6723.js";
// src/ako/reader/entry.mjs
import { reservePlayback } from "/common/gate-feedback.13751bf6eab4c37d.js";
import { catalog } from "/docs/ako/frame-source.cbf4d70e6482cdf7.js";
import { cycleWorkers } from "/docs/ako/runtime/cycle-channel.10c33f8535f2ebd1.js";
import { MediaController } from "/docs/ako/runtime/media.34da559d5fa5077f.js";
import { canvasPool } from "/docs/ako/runtime/canvas-pool.0c9fc6a30582eacc.js";
import { sources } from "/docs/ako/runtime/asset-store.ac747bd79abd8ebf.js";
import { mountStoryboard } from "/docs/ako/sheet.cdaa08bc2370fe02.js";

// src/ako/reader/slides.mjs
function slideInView(doc) {
  const { x, y } = window.paperView.center;
  return doc.elementFromPoint(x, y)?.closest(".slide");
}
var SlideRegistry = class {
  constructor(doc) {
    this.doc = doc;
    this.byId = /* @__PURE__ */ new Map();
    const registry = doc.defaultView?.portfolioDocumentRoute?.documents;
    const schema = registry && Object.values(registry).find((info) => info.id === "ako");
    const lookup = new Map(schema?.pages.map(({ anchor, ...info }) => [anchor, info]));
    this.practiceLinks = schema?.practiceLinks ?? [14, 15, 16];
    this.slides = /* @__PURE__ */ new Map();
    this.pages = /* @__PURE__ */ new Map();
    this.slots = /* @__PURE__ */ new Map();
    for (const slide of doc.querySelectorAll("body > .slide[id]")) {
      if (this.slides.has(slide.id)) throw Error("Duplicate slide " + slide.id);
      this.slides.set(slide.id, slide);
      const spec = lookup.get(slide.id);
      if (schema && !spec) throw Error("Unregistered slide " + slide.id);
      this.byId.set(spec?.id ?? slide.id, slide);
      const slot = slide.querySelector(":scope > .ako-live-sheet");
      if (spec && (spec.live ?? 0) !== Number(slot?.dataset.page ?? 0)) throw Error("Page binding " + spec.id);
      if (!slot) continue;
      const page = Number(slot.dataset.page);
      if (!Number.isInteger(page) || this.pages.has(page)) throw Error("Invalid storyboard " + slot.dataset.page);
      this.pages.set(page, slot);
      this.slots.set(slide, slot);
    }
    if (schema && this.byId.size !== lookup.size) throw Error("Incomplete pages");
  }
  atHash() {
    return this.slots.get(this.slides.get(location.hash.slice(1)));
  }
  current() {
    const doc = this.doc;
    const slide = doc.documentElement.classList.contains("mobile-paper") ? doc.querySelector(".slide.paper-current") : slideInView(doc);
    return this.slots.get(slide);
  }
};

// src/ako/reader/page-host.mjs
import { Residency } from "/docs/ako/runtime/residency.1f5579027e9bfdc3.js";
var PageHost = class {
  constructor(registry, mount, limit = 1, residency = new Residency()) {
    this.residency = residency;
    this.registry = registry;
    this.mount = mount;
    this.limit = limit;
    this.live = /* @__PURE__ */ new Map();
    this.active = /* @__PURE__ */ new Set();
    this.shared = { blinkBranch: 0, speed: null, loop: true };
  }
  go = (page) => {
    const slot = this.registry.pages.get(page);
    if (!slot) return;
    this.live.get(slot)?.reset();
    location.hash = slot.parentElement.id;
  };
  ensure(slot) {
    if (!this.live.has(slot)) {
      populateSheet(slot);
      slot.dataset.mounted = "";
      this.live.set(slot, this.mount(slot, +slot.dataset.page, this.shared, this.go));
    }
    return this.live.get(slot);
  }
  paper(on) {
    if (this.disposed || Boolean(this.printing) === on) return;
    this.printing = on;
    if (on) {
      this.pauseAll();
      for (const slot of this.registry.pages.values()) this.ensure(slot);
    }
    for (const sheet of this.live.values()) sheet.paper(on);
  }
  show(slot) {
    if (this.printing) return;
    if (!slot || this.disposed || !slot.isConnected) return;
    if (document.documentElement.classList.contains("mobile-paper") && !slot.parentElement.classList.contains("paper-current")) return;
    this.ensure(slot);
    this.active.delete(slot);
    this.active.add(slot);
    this.residency.touch(slot);
    this.trim(slot);
    this.live.get(slot).activate(false);
    slot.dataset.ready = "";
  }
  trim(keep) {
    while (this.active.size > this.limit) {
      const current = this.registry.current();
      const choices = [...this.active].filter((s) => s !== keep && s !== current && !this.live.get(s).isProtected());
      const oldest = this.residency.victim(choices, (s) => this.live.get(s).programCount?.() ?? 0, this.limit);
      if (!oldest) return;
      this.active.delete(oldest);
      this.live.get(oldest).suspend();
      delete oldest.dataset.ready;
    }
  }
  hide(slot) {
    if (this.printing) return;
    if (!slot) return;
    if (!slot.querySelector("dialog[open]")) {
      const sheet = this.live.get(slot);
      sheet?.pause();
      if (sheet && slot !== this.registry.current()) {
        this.active.delete(slot);
        sheet.suspend();
        delete slot.dataset.ready;
      }
    }
    this.trim(this.registry.current());
  }
  pauseAll() {
    for (const sheet of this.live.values()) sheet.pause();
  }
  playback = (e) => this.live.get(this.registry.current())?.handlePlaybackKey(e);
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    for (const sheet of this.live.values()) sheet.dispose();
    this.active.clear();
    this.live.clear();
  }
};

// src/shared/reader/page-motion.mjs
function createPageMotion(view, clock = () => performance.now()) {
  let active = 0;
  function stop() {
    if (active) view.cancelAnimationFrame(active);
    active = 0;
  }
  function move(top) {
    stop();
    const from = view.scrollY;
    const span = top - from;
    const distance = Math.abs(span);
    if (!distance || !Number.isFinite(span)) return;
    const go = (value) => view.scrollTo({ top: value, behavior: "instant" });
    if (distance < 16 || view.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      go(top);
      return;
    }
    const duration = Math.min(330, Math.max(220, Math.sqrt(distance) * 10.3));
    const started = clock();
    let previous = from;
    function advance() {
      active = 0;
      if (Math.abs(previous - view.scrollY) > 1) return;
      const t = Math.min(1, Math.max(0, clock() - started + 8) / duration);
      const eased = 1 - (1 - t) * (1 - t) * (1 + 1.47 * t);
      go(t === 1 ? top : from + span * eased);
      previous = view.scrollY;
      if (t < 1) active = view.requestAnimationFrame(advance);
    }
    advance();
  }
  return { move, stop };
}

// src/ako/reader/scroll-owner.mjs
var nativeScrollTarget = (target) => {
  if (!(target instanceof Element)) return false;
  if (target.closest('input, textarea, select, [contenteditable="true"]')) return true;
  for (let node = target; node && node !== document.body; node = node.parentElement) {
    const style2 = getComputedStyle(node);
    if (/^(auto|scroll)$/.test(style2.overflowY) && node.scrollHeight > node.clientHeight + 2) return true;
  }
  return false;
};

// src/ako/reader/page-turns.mjs
function bindPageTurns(signal, motion = createPageMotion(window)) {
  signal.addEventListener("abort", motion.stop, { once: true });
  const gestureGap = 180;
  const threshold = 30;
  let lastWheelAt = -Infinity;
  let direction = 0;
  let accumulated = 0;
  let consumed = false;
  let destination = null;
  let destinationExpires = 0;
  const clearNavigation = () => {
    motion.stop();
    destination = null;
    lastWheelAt = -Infinity;
    consumed = false;
    accumulated = 0;
    direction = 0;
  };
  window.addEventListener("wheel", (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || window.matchMedia("print").matches) return;
    if (!event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    const modal = document.querySelector('dialog[open], [role="dialog"][aria-modal="true"], .marker-popup-overlay.show');
    if (modal) {
      if (!(event.target instanceof Element) || !modal.contains(event.target) || !nativeScrollTarget(event.target)) event.preventDefault();
      return;
    }
    if (nativeScrollTarget(event.target)) return;
    const now = performance.now();
    if (consumed && now - lastWheelAt <= gestureGap) {
      lastWheelAt = now;
      event.preventDefault();
      return;
    }
    const pages = [...document.querySelectorAll(".slide")].filter((page) => page.getClientRects().length && getComputedStyle(page).visibility !== "hidden");
    if (pages.length < 2) return;
    event.preventDefault();
    const nextDirection = Math.sign(event.deltaY);
    if (now - lastWheelAt > gestureGap) {
      consumed = false;
      accumulated = 0;
      direction = nextDirection;
    }
    lastWheelAt = now;
    if (consumed) return;
    if (direction !== nextDirection) {
      accumulated = 0;
      direction = nextDirection;
    }
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
    accumulated += Math.abs(event.deltaY) * unit;
    if (accumulated < threshold) return;
    consumed = true;
    const insets = /* @__PURE__ */ new Map();
    function pageTop(h) {
      if (!insets.has(h)) insets.set(h, window.portfolioReaderPageTop?.(h) ?? Math.max(0, (innerHeight - h) / 2));
      return insets.get(h);
    }
    let index = destination && now < destinationExpires ? pages.indexOf(destination) : -1;
    if (index < 0) {
      let nearest = Infinity;
      pages.forEach((page, i) => {
        const rect2 = page.getBoundingClientRect();
        const distance = Math.abs(rect2.top - pageTop(rect2.height));
        if (distance < nearest) {
          nearest = distance;
          index = i;
        }
      });
    }
    const nextIndex = Math.max(0, Math.min(pages.length - 1, index + direction));
    if (nextIndex === index) return;
    destination = pages[nextIndex];
    destinationExpires = now + 700;
    const rect = destination.getBoundingClientRect();
    const maximum = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const top = Math.max(0, Math.min(maximum, window.scrollY + rect.top - pageTop(rect.height)));
    motion.move(top);
  }, { passive: false, signal });
  document.addEventListener("pointerdown", clearNavigation, { signal });
  document.addEventListener("keydown", clearNavigation, { signal });
  window.addEventListener("hashchange", clearNavigation, { signal });
  window.addEventListener("resize", clearNavigation, { signal });
}

// src/ako/reader/paper-policy.mjs
function bindPaperPolicy(signal) {
  let initialSlidePending = Boolean(window.location.hash);
  let targetFrame = 0;
  const finishEntry = () => {
    initialSlidePending = false;
    cancelAnimationFrame(targetFrame);
  };
  for (const type of ["wheel", "pointerdown", "touchstart", "keydown"]) {
    window.addEventListener(type, finishEntry, { signal, passive: true, capture: true, once: true });
  }
  const placeEntry = () => {
    if (!initialSlidePending || signal.aborted || window.matchMedia("print").matches || document.documentElement.classList.contains("mobile-paper")) return;
    const target = document.getElementById(window.location.hash.slice(1));
    if (!target?.classList.contains("slide")) return;
    const b = target.getBoundingClientRect();
    if (!b.height) return;
    const inset = window.portfolioReaderPageTop?.(b.height) ?? Math.max(0, (innerHeight - b.height) / 2);
    if (Math.abs(b.top - inset) > 1) window.scrollTo({ top: window.scrollY + b.top - inset, behavior: "instant" });
  };
  function alignEntry() {
    if (!initialSlidePending) return;
    cancelAnimationFrame(targetFrame);
    targetFrame = requestAnimationFrame(placeEntry);
  }
  window.addEventListener("hashchange", finishEntry, { signal, once: true });
  signal.addEventListener("abort", finishEntry, { once: true });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) finishEntry();
    else alignEntry();
  }, { signal });
  if (initialSlidePending) {
    const seen = new ResizeObserver(alignEntry);
    seen.observe(document.body);
    const close = () => {
      seen.disconnect();
      finishEntry();
    };
    signal.addEventListener("abort", close, { once: true });
    const settled = () => {
      alignEntry();
      setTimeout(close, 3e3);
    };
    if (document.readyState === "complete") settled();
    else window.addEventListener("load", settled, { signal, once: true });
  }
  let fittedScale;
  function adjustScale() {
    const slides = document.querySelectorAll(".slide");
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const scale = window.portfolioReaderViewport?.().scale ?? Math.min(viewportWidth / 1960, viewportHeight / 1100, 1);
    if (fittedScale === scale) {
      alignEntry();
      return;
    }
    fittedScale = scale;
    slides.forEach((slide) => {
      slide.style.setProperty("--ako-screen-transform", "scale(" + scale + ")");
      slide.style.setProperty("--ako-screen-transform-origin", "top center");
      slide.style.setProperty("--ako-screen-margin-bottom", "-" + 1080 * (1 - scale) + "px");
      slide.classList.add("ako-screen-scaled");
    });
    alignEntry();
  }
  let scaleFrame = 0;
  function requestScale() {
    cancelAnimationFrame(scaleFrame);
    scaleFrame = requestAnimationFrame(adjustScale);
  }
  window.addEventListener("resize", requestScale, { signal });
  window.addEventListener("load", requestScale, { signal });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", requestScale, { signal });
  }
  if (document.readyState === "complete" || document.readyState === "interactive") {
    requestScale();
  }
  signal.addEventListener("abort", () => cancelAnimationFrame(scaleFrame), { once: true });
  bindPageTurns(signal);
}

// src/ako/reader/reader-adapter.mjs
var ReaderAdapter = class {
  constructor(registry, host) {
    this.registry = registry;
    this.host = host;
    this.visibility = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) host.hide(registry.slots.get(entry.target));
      }
      const slot = registry.current();
      if (slot) host.show(slot);
    }, { threshold: [0, 0.02, 0.35, 0.5, 0.65, 1] });
    this.mobile = new MutationObserver((changes) => {
      if (!document.documentElement.classList.contains("mobile-paper")) return;
      if (changes.some((c) => c.target.classList.contains("paper-current") !== c.oldValue?.split(/\s+/).includes("paper-current")))
        host.show(registry.current());
    });
  }
  mount(signal) {
    bindPaperPolicy(signal);
    for (const slide of this.registry.slides.values()) {
      if (this.registry.slots.has(slide)) this.visibility.observe(slide);
      this.mobile.observe(slide, { attributes: true, attributeOldValue: true, attributeFilter: ["class"] });
    }
    let raf = 0, timer = 0;
    const settle = () => {
      if (raf || signal.aborted || document.hidden) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (document.hidden || signal.aborted || document.querySelector("dialog[open]")) return;
        const current = this.registry.current();
        if (current && !this.host.active.has(current)) this.host.show(current);
        for (const old of [...this.host.active]) {
          if (old === current || this.host.live.get(old)?.isProtected()) continue;
          const r = old.parentElement.getBoundingClientRect();
          if (!r.height || r.bottom <= 0 || r.top >= window.paperView.height) this.host.hide(old);
        }
      });
    };
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(settle, 150);
    };
    document.addEventListener("scrollend", settle, { signal });
    window.addEventListener("scroll", onScroll, { signal, passive: true });
    window.addEventListener("resize", settle, { signal });
    window.addEventListener("pageshow", settle, { signal });
    document.addEventListener("visibilitychange", settle, { signal });
    document.addEventListener("close", settle, { capture: true, signal });
    signal.addEventListener("abort", () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    }, { once: true });
    const sync = () => {
      this.host.show(this.registry.atHash());
      settle();
    };
    window.addEventListener("hashchange", sync, { signal });
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) this.host.show(this.registry.current());
    }, { signal });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.host.pauseAll();
    }, { signal });
    sync();
  }
  dispose() {
    this.visibility.disconnect();
    this.mobile.disconnect();
  }
};

// src/ako/reader/practice-bridge.mjs
var PracticeBridge = class {
  constructor(host) {
    this.host = host;
  }
  mount(doc, signal) {
    const { shared, registry, live } = this.host;
    doc.addEventListener("ako:practice-spec", ({ detail }) => {
      if (!registry.practiceLinks.includes(detail?.page)) return;
      const slot = registry.pages.get(detail.page);
      if (!slot) return;
      shared.blinkExercise = Object.freeze({ ...detail });
      shared.blinkBranch = detail.branch;
      if (registry.current() === slot) this.host.show(slot);
    }, { signal });
    doc.addEventListener("ako:practice-clear", () => {
      delete shared.blinkExercise;
    }, { signal });
    doc.addEventListener("ako:pause-blink-spec", () => {
      for (const page of registry.practiceLinks) live.get(registry.pages.get(page))?.pause();
    }, { signal });
  }
};

// src/ako/reader/entry.mjs
import { input, OverlayStack } from "/docs/ako/runtime/input.4fca2324f3a54bba.js";
import "/docs/ako/ako-idle-player.0989972d9114668c.js";
var DocumentSession = class {
  constructor(doc, mount, router) {
    this.doc = doc;
    this.controller = new AbortController();
    this.registry = new SlideRegistry(doc);
    const acquire = reservePlayback(this.registry.pages.values(), mount, this.controller.signal);
    this.host = new PageHost(this.registry, acquire);
    this.reader = new ReaderAdapter(this.registry, this.host);
    this.bridge = new PracticeBridge(this.host);
    this.overlays = new OverlayStack(doc);
    this.input = router;
    this.media = new MediaController(doc, router, this.overlays);
  }
  start() {
    const { signal } = this.controller;
    this.input.bind("playback", this.host.playback);
    this.input.mount(this.doc, this.overlays);
    this.bridge.mount(this.doc, signal);
    this.media.mount();
    this.reader.mount(signal);
    const owner = window.portfolioDocumentRoute?.host?.current;
    if (owner) {
      owner.register("visualization", { suspend: () => this.host.pauseAll(), dispose: () => this.dispose() });
      owner.register("practice", { owns: (target) => !!target?.closest?.("#slide-blink-practice") && !!document.pointerLockElement });
    } else {
      window.addEventListener("pagehide", (event) => {
        if (event.persisted) this.host.pauseAll();
        else this.dispose();
      }, { signal });
    }
  }
  dispose() {
    if (this.controller.signal.aborted) return;
    this.controller.abort();
    this.reader.dispose();
    try {
      this.host.dispose();
    } finally {
      cycleWorkers.cancel();
      canvasPool.close();
    }
    this.media.dispose();
    this.input.dispose();
    this.overlays.dispose();
    queueMicrotask(() => sources.close());
  }
};
var style = document.createElement("link");
style.rel = "stylesheet";
style.href = new URL("/docs/ako/ako-part3.1da07d7c83541fab.css", import.meta.url).href;
document.head.append(style);
var session = new DocumentSession(document, mountStoryboard, input);
session.start();
// The page the reader uses is also the page the browser prints. Fill any
// unvisited controls from the same template and the same frame source.
function bindPaper(host, signal) {
  const media = matchMedia('print');
  const previews = [...document.querySelectorAll('[data-preview-page]')];
  function prepareMedia(slide) {
    if (!slide.hasAttribute('data-preview-page')) return;
    slide.removeAttribute('data-preview-page');
    const video = slide.querySelector('video[data-first-frame]');
    if (video) {
      video.poster = video.dataset.firstFrame;
      delete video.dataset.firstFrame;
    }
  }
  const near = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      prepareMedia(entry.target);
      near.unobserve(entry.target);
    }
  }, { rootMargin: '60%' });
  for (const slide of previews) near.observe(slide);
  signal.addEventListener('abort', () => near.disconnect(), { once: true });
  const prior = new Map();
  function start() {
    for (const slide of previews) prepareMedia(slide);
    host.paper(true);
    const label = (selector, text) => {
      for (const node of document.querySelectorAll(selector)) {
        if (prior.has(node)) continue;
        prior.set(node, node.textContent);
        node.textContent = text;
      }
    };
    label('.idle-compare:not([data-ready="true"]) .idle-toggle', '▶ 재생');
    label('#slide-blink-practice:not([data-ready="true"]) [data-practice-result]',
      '시작하거나 이동·회피를 입력하면 전투가 진행됩니다.');
    label('[data-renderer="diagram"] [data-activation-step]', '발동 전');
  }
  function finish() {
    for (const [node, text] of prior) {
      if (!node.closest('[data-ready="true"]')) node.textContent = text;
    }
    prior.clear();
    host.paper(false);
  }
  const sync = () => media.matches ? start() : finish();
  const options = { signal };
  window.addEventListener('beforeprint', start, { capture: true, signal });
  window.addEventListener('afterprint', finish, options);
  window.addEventListener('pagehide', finish, options);
  media.addEventListener('change', sync, options);
  if (media.matches) start();

  function install() {
    const print = window.print;
    let request;
    async function prepare() {
      start();
      try {
        const previews = [...document.querySelectorAll(
          '.ako-live-sheet:not([data-preparation="ready"]) .game-view, .idle-canvas, .blink-practice-field, [data-activation-stage], .lab-slot'
        )];
        const loaded = previews.map(node => {
          const src = getComputedStyle(node).backgroundImage.match(/^url\(["']?(.*?)["']?\)$/)?.[1];
          if (!src) return;
          const image = new Image();
          image.src = src;
          return image.decode();
        });
        const movie = document.querySelector('[data-profile-video] video[poster]');
        if (movie && movie.readyState < 2) {
          const still = new Image();
          still.src = movie.poster;
          loaded.push(still.decode());
        }
        const images = [...document.images].filter(img => img.getAttribute('src') && img.offsetWidth);
        for (const img of images) img.loading = 'eager';
        await document.fonts.ready;
        await Promise.allSettled([...loaded, ...images.map(img => img.decode())]);
        if (!signal.aborted) await print.call(window);
      } finally {
        if (!media.matches) finish();
      }
    }
    const current = () => request ??= prepare().finally(() => { request = null; });
    window.print = current;
    signal.addEventListener('abort', () => {
      if (window.print === current) window.print = print;
    }, { once: true });
  }
  if (document.readyState === 'complete') install();
  else window.addEventListener('load', install, { once: true, signal });
}
bindPaper(session.host, session.controller.signal);
export {
  session
};
