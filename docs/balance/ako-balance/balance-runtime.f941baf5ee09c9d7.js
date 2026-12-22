(() => {
  'use strict';
  const releaseBase = new URL('./', document.baseURI);
  const imageAliases=Object.freeze({"/common/media/ako-attack5-last-strike.ce2528d3f2241e3d.png": "/common/media/ako-attack5-last-strike.ce2528d3f2241e3d.png"});
  const resolveImage=src=>new URL((imageAliases[src] ?? src).replace(/^\//,''),releaseBase);

  class BalancePages {
    constructor(root, registry) {
      this.root = root;
      this.pairs = registry.pages.map(page => {
        const surface = root.querySelector('#' + CSS.escape(page.anchor));
        const host = surface?.parentElement;
        if (!surface?.matches('.bs-page') || !host?.matches('#document > .page-host')) {
          throw new Error('Balance page is missing: ' + page.id);
        }
        return { ...page, surface, host };
      });
      this.surfaces = this.pairs.map(page => page.surface);
      this.hosts = this.pairs.map(page => page.host);
    }

    indexFor(hash) {
      return this.pairs.findIndex(page => '#' + page.anchor === hash);
    }
  }

  class ImageReadiness {
    constructor(pages, resources) {
      this.pages = pages;
      this.entries = new Map(Object.entries(resources).map(([id, asset]) =>
        [id, { ...asset, attempts: 0, unavailableUntil: 0, image: null }]));
      this.controls = new Map();
      this.blockedGesture = new WeakSet();
      for (const page of pages.pairs) {
        for (const control of page.surface.querySelectorAll('[data-image]')) {
          const entry = this.entries.get(page.images.find(id => this.entries.get(id).src === control.dataset.image));
          if (!entry) throw new Error('Unregistered balance image: ' + control.dataset.image);
          this.controls.set(control, { page, entry });
          control.addEventListener('pointerdown', () => this.noteInput(control));
          control.addEventListener('keydown', event => {
            if (!event.repeat && (event.key === 'Enter' || event.key === ' ')) this.noteInput(control);
          });
          this.mark(control, false);
        }
      }
      this.onVisibility = () => this.sync();
      document.addEventListener('visibilitychange', this.onVisibility);
      addEventListener('online', this.onVisibility);
      addEventListener('offline', this.onVisibility);
      addEventListener('pagehide', () => { this.suspended = true; this.sync(); });
      addEventListener('pageshow', () => { this.suspended = false; this.sync(); });
    }

    noteInput(control) {
      const bound = this.controls.get(control);
      if (bound.entry.image && bound.page === this.current) this.blockedGesture.delete(control);
      else this.blockedGesture.add(control);
    }

    select(index) {
      const page = this.pages.pairs[index];
      if (page === this.current) return;
      this.current = page;
      this.sync();
    }

    mark(control, ready) {
      if (ready) {
        control.removeAttribute('aria-disabled');
        control.removeAttribute('title');
      } else {
        control.setAttribute('aria-disabled', 'true');
        control.title = '확대 이미지를 준비하고 있습니다.';
      }
    }

    canPrepare(id) {
      return !this.suspended && !document.hidden && (location.protocol === 'file:' || navigator.onLine)
        && !!this.current?.images.includes(id);
    }

    sync() {
      for (const [id, entry] of this.entries) {
        if (this.canPrepare(id)) this.prepare(id, entry);
        else {
          clearTimeout(entry.retry);
          entry.retry = null;
          entry.operation?.cancel();
        }
      }
      for (const [control, { page, entry }] of this.controls) this.mark(control, page === this.current && !!entry.image);
    }

    prepare(id, entry) {
      if (entry.image || entry.retry || entry.operation) return;
      const wait = entry.unavailableUntil - Date.now();
      if (wait > 0) {
        entry.retry = setTimeout(() => { entry.retry = null; this.sync(); }, wait);
        return;
      }
      const image = new Image();
      const probe = new AbortController();
      let timeout;
      const op = {
        cancel: () => {
          clearTimeout(timeout);
          probe.abort();if(objectURL)URL.revokeObjectURL(objectURL);
          image.removeAttribute('src');
          if (entry.operation === op) entry.operation = null;
        }
      };
      entry.operation = op;
      const source=resolveImage(entry.src);
      let objectURL;
      const load=async()=>{
        if(location.protocol==='file:')image.src=source.href;
        else {
          const pool=await import('/common/byte-store.3324380dbf3d3f60.js');
          const blob=await pool.requestBytes(source,{signal:probe.signal});
          probe.signal.throwIfAborted();
          image.src=objectURL=URL.createObjectURL(blob);
        }
        await image.decode();
      };
      load().then(() => {
        if (entry.operation !== op) return;
        clearTimeout(timeout);
        entry.operation = null;
        entry.attempts = 0;
        entry.unavailableUntil = 0;
        entry.image = image;
        this.sync();
      }, async () => {
        if (entry.operation !== op) return;
        clearTimeout(timeout);
        image.removeAttribute('src');
        const elapsed = [500, 1000, 5000, 15000, 30000, 60000][Math.min(entry.attempts++, 5)];
        let wait = elapsed;
        if (location.protocol !== 'file:') {
          const stop = setTimeout(() => probe.abort(), 4000);
          try {
            const response = await fetch(resolveImage(entry.src), { method: 'HEAD', cache: 'no-store', signal: probe.signal });
            const retry = response.headers.get('Retry-After');
            if (response.status === 429 && retry !== null) {
              const serverWait = /^\d+$/.test(retry) ? Number(retry) * 1000 : Date.parse(retry) - Date.now();
              if (Number.isFinite(serverWait)) wait = Math.max(wait, serverWait);
            }
            if ([401, 403, 404, 410].includes(response.status)) {
              wait = [30000, 60000, 120000, 300000][Math.min(entry.attempts - 1, 3)];
            }
          } catch { /* Retry only while this page still requires the image. */ }
          finally { clearTimeout(stop); }
        }
        if (entry.operation !== op) return;
        entry.operation = null;
        entry.unavailableUntil = Date.now() + wait;
        this.sync();
      });
    }

    acquire(control) {
      const bound = this.controls.get(control);
      if (!bound || bound.page !== this.current || this.blockedGesture.has(control)) return null;
      return bound.entry.image ?? null;
    }
  }

  class DetailPresenter {
    constructor(images) {
      this.images = images;
      this.dialog = document.getElementById('detail-dialog');
      this.body = document.getElementById('detail-body');
      this.title = document.getElementById('dialog-title');
      this.returnTo = null;
    }

    open(control) {
      let content;
      if (control.dataset.image) {
        content = this.images.acquire(control);
        if (!content) return;
        const figure = control.closest('figure');
        content.className = 'detail-image';
        content.alt = figure.querySelector('img').alt;
        this.title.textContent = figure.querySelector('figcaption').textContent;
      } else {
        const template = document.getElementById('detail-' + control.dataset.detail);
        if (!template) return;
        this.title.textContent = '설계 근거와 상세 계산';
        content = template.content.cloneNode(true);
      }
      this.returnTo = control;
      this.body.replaceChildren(content);
      if (!this.dialog.open) this.dialog.showModal();
      this.body.scrollTop = 0;
    }

    close() {
      this.dialog.close();
      this.returnTo?.focus({preventScroll: true});
    }
  }

  const registry = window.balanceRegistry;
  const pages = new BalancePages(document.querySelector('#document'), registry);
  const images = new ImageReadiness(pages, registry.resources);
  const details = new DetailPresenter(images);
  let owner = null;
  window.balanceReader = Object.freeze({
    pages, images, details,
    claim(mode) {
      if (owner) return false;
      owner = mode;
      return true;
    }
  });
})();
