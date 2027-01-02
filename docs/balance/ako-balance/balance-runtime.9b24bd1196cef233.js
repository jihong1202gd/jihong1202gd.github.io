(() => {
  'use strict';
  const releaseBase = new URL('./', document.baseURI);
  const imageAliases = Object.freeze({
    '/common/media/ako-attack5-last-strike.ce2528d3f2241e3d.png':
      '/common/media/ako-attack5-last-strike.ce2528d3f2241e3d.png'
  });
  const resolveImageUrl = src =>
    new URL((imageAliases[src] ?? src).replace(/^\//, ''), releaseBase);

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
      this.entries = new Map(
        Object.entries(resources).map(([id, asset]) => [
          id,
          { ...asset, attempts: 0, unavailableUntil: 0, image: null }
        ])
      );
      this.controls = new Map();
      this.blockedGesture = new WeakSet();
      for (const page of pages.pairs) {
        for (const control of page.surface.querySelectorAll('[data-image]')) {
          const entry = this.entries.get(
            page.images.find(id => this.entries.get(id).src === control.dataset.image)
          );
          if (!entry) throw new Error('Unregistered balance image: ' + control.dataset.image);
          this.controls.set(control, { page, entry });
          control.addEventListener('pointerdown', () => this.noteInput(control));
          control.addEventListener('keydown', event => {
            if (!event.repeat && (event.key === 'Enter' || event.key === ' '))
              this.noteInput(control);
          });
          this.mark(control, false);
        }
      }
      this.onVisibility = () => this.sync();
      document.addEventListener('visibilitychange', this.onVisibility);
      addEventListener('online', this.onVisibility);
      addEventListener('offline', this.onVisibility);
      addEventListener('pagehide', () => {
        this.suspended = true;
        this.sync();
      });
      addEventListener('pageshow', () => {
        this.suspended = false;
        this.sync();
      });
    }

    noteInput(control) {
      const binding = this.controls.get(control);
      if (binding.entry.image && binding.page === this.current) this.blockedGesture.delete(control);
      else this.blockedGesture.add(control);
    }

    select(index) {
      const page = this.pages.pairs[index];
      if (page === this.current) return;
      this.current = page;
      this.sync();
    }

    mark(control, isReady) {
      if (isReady) {
        control.removeAttribute('aria-disabled');
        control.removeAttribute('title');
      } else {
        control.setAttribute('aria-disabled', 'true');
        control.title = '확대 이미지를 준비하고 있습니다.';
      }
    }

    canPrepare(id) {
      return (
        !this.suspended &&
        !document.hidden &&
        (location.protocol === 'file:' || navigator.onLine) &&
        !!this.current?.images.includes(id)
      );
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
      for (const [control, { page, entry }] of this.controls)
        this.mark(control, page === this.current && !!entry.image);
    }

    prepare(id, entry) {
      if (entry.image || entry.retry || entry.operation) return;
      const wait = entry.unavailableUntil - Date.now();
      if (wait > 0) {
        entry.retry = setTimeout(() => {
          entry.retry = null;
          this.sync();
        }, wait);
        return;
      }
      const image = new Image();
      const requestController = new AbortController();
      let timeout;
      const loadOperation = {
        cancel: () => {
          clearTimeout(timeout);
          requestController.abort();
          if (objectUrl) URL.revokeObjectURL(objectUrl);
          image.removeAttribute('src');
          if (entry.operation === loadOperation) entry.operation = null;
        }
      };
      entry.operation = loadOperation;
      const source = resolveImageUrl(entry.src);
      let objectUrl;
      const loadImage = async () => {
        if (location.protocol === 'file:') image.src = source.href;
        else {
          const byteStore = await import('/common/byte-store.6366bb61ed5032c8.js');
          const blob = await byteStore.requestBytes(source, { signal: requestController.signal });
          requestController.signal.throwIfAborted();
          image.src = objectUrl = URL.createObjectURL(blob);
        }
        await image.decode();
      };
      loadImage().then(
        () => {
          if (entry.operation !== loadOperation) return;
          clearTimeout(timeout);
          entry.operation = null;
          entry.attempts = 0;
          entry.unavailableUntil = 0;
          entry.image = image;
          this.sync();
        },
        async () => {
          if (entry.operation !== loadOperation) return;
          clearTimeout(timeout);
          image.removeAttribute('src');
          const retryDelay = [500, 1000, 5000, 15000, 30000, 60000][Math.min(entry.attempts++, 5)];
          let wait = retryDelay;
          if (location.protocol !== 'file:') {
            const probeTimeout = setTimeout(() => requestController.abort(), 4000);
            try {
              const response = await fetch(resolveImageUrl(entry.src), {
                method: 'HEAD',
                cache: 'no-store',
                signal: requestController.signal
              });
              const retry = response.headers.get('Retry-After');
              if (response.status === 429 && retry !== null) {
                const serverWait = /^\d+$/.test(retry)
                  ? Number(retry) * 1000
                  : Date.parse(retry) - Date.now();
                if (Number.isFinite(serverWait)) wait = Math.max(wait, serverWait);
              }
              if ([401, 403, 404, 410].includes(response.status)) {
                wait = [30000, 60000, 120000, 300000][Math.min(entry.attempts - 1, 3)];
              }
            } catch {
              /* Retry only while this page still requires the image. */
            } finally {
              clearTimeout(probeTimeout);
            }
          }
          if (entry.operation !== loadOperation) return;
          entry.operation = null;
          entry.unavailableUntil = Date.now() + wait;
          this.sync();
        }
      );
    }

    acquire(control) {
      const binding = this.controls.get(control);
      if (!binding || binding.page !== this.current || this.blockedGesture.has(control))
        return null;
      return binding.entry.image ?? null;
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
      this.returnTo?.focus({ preventScroll: true });
    }
  }

  const registry = window.balanceRegistry;
  const pages = new BalancePages(document.querySelector('#document'), registry);
  const images = new ImageReadiness(pages, registry.resources);
  const details = new DetailPresenter(images);
  let readerMode = null;
  window.balanceReader = Object.freeze({
    pages,
    images,
    details,
    claim(mode) {
      if (readerMode) return false;
      readerMode = mode;
      return true;
    }
  });
})();
