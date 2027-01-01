import { createDiagramPresenter } from '/docs/ako/diagram-presenter.59996247e3bec838.js';

// The canvas worker reads the same local font URL as the paper.
let embedded;
function diagramFont() {
  if (embedded !== undefined) return embedded;
  function visit(rules) {
    for (const rule of rules) {
      if (rule.type === CSSRule.FONT_FACE_RULE) {
        const family = rule.style.getPropertyValue('font-family').replace(/["']/g, '');
        const src = rule.style.getPropertyValue('src');
        if (family !== 'Noto Sans KR') continue;
        const weight = rule.style.getPropertyValue('font-weight');
        const match = src.match(/url\(["']?([^"')]+)["']?\)/);
        if (!match || weight !== '700') continue;
        const href = new URL(match[1], document.baseURI).href;
        return { op: 'font', family, src: 'url("' + href + '")', weight };
      }
      if (rule.cssRules) {
        const found = visit(rule.cssRules);
        if (found) return found;
      }
    }
  }
  for (const sheet of document.styleSheets) {
    try {
      const found = visit(sheet.cssRules);
      if (found) return (embedded = found);
    } catch {}
  }
  return (embedded = null);
}

class DiagramWindow {
  #canvas;
  #font;
  #worker;
  #ready = false;
  #offline = false;
  #jobs = new Map();
  #sent = new Set();
  #seq = 0;
  constructor({ canvas, font }) {
    this.#canvas = canvas;
    this.#font = font;
  }
  open() {
    if (this.#worker || this.#offline || !globalThis.Worker || !this.#font.includes('Noto Sans KR'))
      return;
    const face = diagramFont();
    if (!face) return;
    try {
      const w = (this.#worker = new Worker(
        new URL('/docs/ako/runtime/diagram-raster.d95779c6d18598dc.js', import.meta.url),
        { type: 'module', name: 'ako-topview' }
      ));
      const fail = () => {
        if (w === this.#worker) {
          this.#offline = true;
          this.close();
        }
      };
      w.onerror = (e) => {
        e.preventDefault();
        fail();
      };
      w.onmessageerror = fail;
      w.onmessage = ({ data: m }) => {
        if (w !== this.#worker) {
          m.bitmap?.close();
          return;
        }
        if (m.op === 'offline') return fail();
        if (m.op === 'online') {
          this.#ready = true;
          return;
        }
        this.#sent.delete(m.id);
        const plan = this.#jobs.get(m.id);
        if (!plan) {
          m.bitmap.close();
          return;
        }
        plan.result = m;
      };
      w.postMessage(face);
    } catch {
      this.#offline = true;
      this.close();
    }
  }
  plan(route, m) {
    // Three predicted samples plus the sample being committed. Completed
    // drawings can temporarily wait another five 60 Hz samples if a consumer
    // is late. Keep the producer bounded at four outstanding draws even then.
    if (!this.#ready || !route || route.key !== m.key || this.#sent.size >= 4) return;
    if (this.#jobs.size >= 9) return;
    const { width, height } = this.#canvas;
    const { pose, trails, traces, frame, key } = m;
    const { stance, path, modeId, branch } = route,
      id = ++this.#seq;
    // Consuming a missed plan does not remove work already sent to the worker.
    // Bound outstanding jobs even when playback outpaces rasterization.
    this.#sent.add(id);
    this.#jobs.set(id, { route, frame, trails });
    try {
      this.#worker.postMessage({
        id,
        width,
        height,
        font: this.#font,
        page: route.p.page,
        stance,
        path,
        modeId,
        branch,
        key,
        pose,
        trails,
        traces,
        frame,
      });
    } catch {
      this.#offline = true;
      this.close();
    }
  }
  take(packet, context) {
    if (context.interpolating) return;
    for (const [id, job] of this.#jobs) {
      if (job.route !== packet.route || job.frame !== packet.time.cursorF) continue;
      this.#jobs.delete(id);
      const m = job.result;
      if (!m) return;
      if (
        job.trails === context.trails &&
        packet.state === context.state &&
        m.bitmap.width === this.#canvas.width &&
        m.bitmap.height === this.#canvas.height
      )
        return m;
      m.bitmap.close();
    }
  }
  clear() {
    for (const job of this.#jobs.values()) job.result?.bitmap.close();
    this.#jobs.clear();
  }
  close() {
    this.clear();
    this.#sent.clear();
    this.#worker?.terminate();
    this.#worker = null;
    this.#ready = false;
  }
}
function applyInfo({ canvas, panel, $, query, markBlinkOutcome }, packet, m) {
  for (const key in m.data) {
    const v = String(m.data[key]);
    if (key === 'frame' || panel.dataset[key] !== v) panel.dataset[key] = v;
  }
  if (canvas.getAttribute('aria-label') !== m.aria) canvas.setAttribute('aria-label', m.aria);
  for (const key in m.labels) {
    const node = $(key),
      attrs = m.labels[key];
    for (const prop in attrs) if (node[prop] !== attrs[prop]) node[prop] = attrs[prop];
  }
  if (m.aim.hidden !== undefined) {
    const legend = query('.legend .aim-line').parentElement;
    if (legend.hidden !== m.aim.hidden) legend.hidden = m.aim.hidden;
  }
  if (m.blink) markBlinkOutcome(packet.state);
}

// Keep the same full-size CPU drawing. Only the finished image changes owners.
// Playback, hit history and DOM labels still use the sheet's one packet.
export function createDiagramOutput(options) {
  const { canvas } = options;
  if (typeof OffscreenCanvas !== 'function' || !OffscreenCanvas.prototype.transferToImageBitmap)
    return createDiagramPresenter(options);
  const source = new OffscreenCanvas(1, 1);
  const cpu = source.getContext('2d', { willReadFrequently: true });
  const output = cpu && canvas.getContext('bitmaprenderer');
  if (!output) return createDiagramPresenter(options);
  const drawing = createDiagramPresenter({
    ...options,
    canvas: {
      getContext() {
        return cpu;
      },
      setAttribute: (name, value) => canvas.setAttribute(name, value),
    },
  });
  const window = new DiagramWindow(options);
  // On a phone the other pages are not displayed. Their finished drawings would
  // pile up, so a page that leaves keeps only what it takes to draw it again.
  let last, resting;
  return {
    window,
    setPage: (page) => drawing.setPage(page),
    cue: drawing.cue,
    present(packet, context) {
      last = [packet, context];
      if (resting) return;
      const prepared = window.take(packet, context);
      if (prepared) {
        try {
          output.transferFromImageBitmap(prepared.bitmap);
        } finally {
          prepared.bitmap.close();
        }
        applyInfo(options, packet, prepared);
        return;
      }
      if (source.width !== canvas.width) source.width = canvas.width;
      if (source.height !== canvas.height) source.height = canvas.height;
      drawing.present(packet, context);
      const pixels = source.transferToImageBitmap();
      try {
        output.transferFromImageBitmap(pixels);
      } finally {
        pixels.close();
      }
    },
    suspend() {
      window.close();
      source.width = source.height = 1;
      if (resting || !last || !document.documentElement.classList.contains('mobile-paper')) return;
      resting = { width: canvas.width, height: canvas.height };
      canvas.width = canvas.height = 1;
      // Resizing alone leaves the last drawing with the canvas.
      output.transferFromImageBitmap(null);
    },
    resume() {
      if (!resting) return;
      Object.assign(canvas, resting);
      resting = undefined;
      this.present(...last);
    },
  };
}
