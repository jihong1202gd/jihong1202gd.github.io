'use strict';
(() => {
  const releaseBase = new URL('./', document.baseURI);
  const resolveReleaseUrl = value => {
    const resolved = new URL(value.replace(/^\//, ''), document.baseURI);
    return resolved.origin !== releaseBase.origin || resolved.pathname.startsWith(releaseBase.pathname)
      ? resolved.href
      : new URL(value, releaseBase).href;
  };
  const registration = {"docId": "switch-system-analysis", "entry": "wuthering-waves-control-analysis.html", "pages": [{"pageId": "cover", "anchor": "cover", "printSelector": "section.v106-page[data-page-id=\"cover\"]"}, {"pageId": "document-purpose", "anchor": "purpose", "printSelector": "section.v106-page[data-page-id=\"purpose\"]"}, {"pageId": "contents", "anchor": "contents", "printSelector": "section.v106-page[data-page-id=\"contents\"]"}, {"pageId": "observations", "anchor": "part1", "printSelector": "section.v106-page[data-page-id=\"part1\"]"}, {"pageId": "game-sequence", "anchor": "p01", "printSelector": "section.v106-page[data-page-id=\"p01\"]", "feature": {"id": "combat-video", "kind": "video", "selector": "[data-info=\"p01-MEDIA\"]", "src": "/docs/control/video/combat.731a29f45debb280.mov", "sha256": "731a29f45debb280e62a7825ae2cf7037f8efc180f6e183386981cf6d9ca0090"}}, {"pageId": "from-specification", "anchor": "p02", "printSelector": "section.v106-page[data-page-id=\"p02\"]"}, {"pageId": "comparison", "anchor": "part2", "printSelector": "section.v106-page[data-page-id=\"part2\"]"}, {"pageId": "control-target", "anchor": "p03", "printSelector": "section.v106-page[data-page-id=\"p03\"]"}, {"pageId": "buffered-actions", "anchor": "p04", "printSelector": "section.v106-page[data-page-id=\"p04\"]"}, {"pageId": "dodge", "anchor": "p05", "printSelector": "section.v106-page[data-page-id=\"p05\"]"}, {"pageId": "swap-points", "anchor": "p06", "printSelector": "section.v106-page[data-page-id=\"p06\"]"}, {"pageId": "combat-choices", "anchor": "part3", "printSelector": "section.v106-page[data-page-id=\"part3\"]"}, {"pageId": "changli-finish", "anchor": "p07", "printSelector": "section.v106-page[data-page-id=\"p07\"]", "feature": {"id": "changli-video", "kind": "video", "selector": "[data-info=\"p07-MEDIA\"]", "src": "/docs/control/video/changli.68b600c6206640e2.mp4", "sha256": "68b600c6206640e27342eccbd5b4e213c54e2f90ce55f3316c8cf1da16f9acd9"}}, {"pageId": "encore-hit", "anchor": "p08", "printSelector": "section.v106-page[data-page-id=\"p08\"]", "feature": {"id": "encore-video", "kind": "video", "selector": "[data-info=\"p08-MEDIA\"]", "src": "/docs/control/video/encore.20745fd3a409e15c.mp4", "sha256": "20745fd3a409e15c4a426c1332829af5f73086a798cab6a6008b3f875a664e05"}}, {"pageId": "swap-decision", "anchor": "p09", "printSelector": "section.v106-page[data-page-id=\"p09\"]"}, {"pageId": "review-tools", "anchor": "part4", "printSelector": "section.v106-page[data-page-id=\"part4\"]"}, {"pageId": "explaining-relationships", "anchor": "p10", "printSelector": "section.v106-page[data-page-id=\"p10\"]"}, {"pageId": "comparison-tool", "anchor": "p12", "printSelector": "section.v106-page[data-page-id=\"p12\"]", "feature": {"id": "switch-tool", "kind": "iframe", "selector": "#comparison-simulator", "src": "simulator.html", "required": ["/assets/fonts/noto-sim-600.3b516a47a12dfccd.woff2", "/assets/fonts/noto-sim-800.09f8c5484b576778.woff2", "/assets/fonts/noto-sim-900.830109549b92fc66.woff2"]}}, {"pageId": "closing", "anchor": "end", "printSelector": "section.v106-page[data-page-id=\"end\"]"}]};

  class Preparation {
    constructor(prepare, setState, dispose = () => {}) {
      Object.assign(this, { prepare, setState, dispose });
      this.delays = [500, 1000, 5000, 15000, 30000, 60000];
      this.attempt = 0;
      this.phase = 'idle';
      this.interested = false;
      this.nextAt = 0;
      this.wake = () => this.schedule();
      window.addEventListener('online', this.wake);
      document.addEventListener('visibilitychange', this.wake);
    }

    interest(value) {
      if (value === this.interested) return;
      this.interested = value;
      if (value) this.schedule();
      else {
        clearTimeout(this.timer);
        this.timer = null;
        if (this.controller && this.phase !== 'ready') {
          this.controller.abort();
          this.controller = null;
          this.dispose();
          this.publish('idle');
        }
      }
    }

    publish(phase) {
      this.phase = phase;
      this.setState(phase);
    }

    schedule() {
      if (!this.interested || document.hidden || this.phase === 'ready' || this.controller) return;
      clearTimeout(this.timer);
      this.timer = setTimeout(
        () => this.run(),
        Math.max(0, this.nextAt - performance.now(), navigator.onLine ? 0 : 5000)
      );
    }

    async run() {
      if (!this.interested || document.hidden || this.controller || this.phase === 'ready') return;
      if (!navigator.onLine) {
        this.publish('recovering');
        this.schedule();
        return;
      }
      const controller = new AbortController();
      this.controller = controller;
      const timeoutId = this.sharedBytes ? null : setTimeout(() => controller.abort('timeout'), 15000);
      this.publish(this.attempt ? 'recovering' : 'preparing');
      try {
        await this.prepare(controller.signal);
        if (this.controller !== controller || controller.signal.aborted) return;
        this.attempt = 0;
        this.publish('ready');
      } catch (error) {
        if (this.controller !== controller) return;
        this.dispose();
        const delays = error?.permanent ? [30000, 60000, 120000, 300000] : this.delays;
        this.nextAt =
          performance.now() +
          Math.max(error?.retryDelay || 0, delays[Math.min(this.attempt++, delays.length - 1)]);
        this.publish(error?.permanent ? 'unavailable' : 'recovering');
      } finally {
        clearTimeout(timeoutId);
        if (this.controller === controller) {
          this.controller = null;
          if (this.phase !== 'ready') this.schedule();
        }
      }
    }

    invalidate() {
      if (this.phase !== 'ready') return;
      this.dispose();
      this.publish('recovering');
      this.nextAt = performance.now() + 500;
      this.schedule();
    }
  }

  function waitForPaint(signal) {
    return new Promise((resolve, reject) => {
      let firstFrameId, secondFrameId;
      const abort = () => {
        cancelAnimationFrame(firstFrameId);
        cancelAnimationFrame(secondFrameId);
        reject(signal.reason);
      };
      if (signal.aborted) return abort();
      signal.addEventListener('abort', abort, { once: true });
      firstFrameId = requestAnimationFrame(() => {
        secondFrameId = requestAnimationFrame(() => {
          signal.removeEventListener('abort', abort);
          resolve();
        });
      });
    });
  }

  function prepareSurface(element, label) {
    const message = document.createElement('span');
    message.className = 'ww-preparation';
    message.setAttribute('role', 'status');
    message.hidden = true;
    element.after(message);
    return state => {
      element.inert = state !== 'ready';
      element.dataset.wwPreparation = state;
      message.hidden = state === 'ready' || state === 'idle';
      message.textContent =
        label +
        ({
          preparing: ' 준비 중',
          recovering: ' 자동 복구 중',
          unavailable: ' 자료 확인 중',
        }[state] || '');
    };
  }

  class VideoSurface {
    constructor(element, spec) {
      this.element = element;
      this.spec = spec;
      const paint = prepareSurface(element, element.getAttribute('aria-label') || '영상');
      this.preparation = new Preparation(
        signal => this.load(signal),
        paint,
        () => this.reset()
      );
      this.preparation.sharedBytes = true;
      paint('idle');
      element.addEventListener('play', () => {
        if (this.preparation.phase !== 'ready') element.pause();
      });
      element.addEventListener('error', () => this.preparation.invalidate());
    }

    async load(signal) {
      const mediaUrl = resolveReleaseUrl(this.spec.src);
      if (/^https?:$/.test(location.protocol)) {
        const byteStore = await import('/common/byte-store.e2634c4a1e19a664.js');
        // Verification and cancellation failures must never enter the media fallback.
        const media = await byteStore.requestBytes(mediaUrl, { signal });
        signal.throwIfAborted();
        // On the legacy move path, WebKit can play the registered HTTP URL
        // but rejects the same bytes as a Blob. Let it request ranges directly.
        const useRanges =
          typeof this.element.moveBefore !== 'function' && new URL(mediaUrl).origin === location.origin;
        if (!useRanges) {
          this.mediaURL = URL.createObjectURL(
            new Blob([media], { type: mediaUrl.endsWith('.mov') ? 'video/quicktime' : 'video/mp4' })
          );
        }
      }
      await this.loadSource(this.mediaURL || mediaUrl, signal);
      await waitForPaint(signal);
    }

    loadSource(source, signal) {
      signal.throwIfAborted();
      const video = this.element;
      return new Promise((resolve, reject) => {
        const abort = () => finish(reject, signal.reason);
        const fail = () => {
          const error = new Error('Video could not be prepared');
          error.permanent = video.error?.code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED;
          finish(reject, error);
        };
        const success = () => finish(resolve);
        function finish(result, data) {
          signal.removeEventListener('abort', abort);
          clearTimeout(decodeTimeoutId);
          video.removeEventListener('loadeddata', success);
          video.removeEventListener('error', fail);
          result(data);
        }
        signal.addEventListener('abort', abort, { once: true });
        video.addEventListener('error', fail, { once: true });
        video.addEventListener('loadeddata', success, { once: true });
        const decodeTimeoutId = setTimeout(fail, 15000);
        video.preload = 'auto';
        video.src = source;
        video.load();
      });
    }

    reset() {
      this.element.pause();
      this.element.removeAttribute('src');
      this.element.load();
      if (this.mediaURL) URL.revokeObjectURL(this.mediaURL);
      this.mediaURL = null;
    }
  }

  class DocumentPages {
    constructor(registration, root) {
      this.ordered = registration.pages.map(page => {
        const wrapper = root.querySelector('#' + CSS.escape(page.anchor));
        const print = wrapper?.querySelector(page.printSelector);
        if (!wrapper || !print || print.parentElement !== wrapper)
          throw new Error('Missing registered page: ' + page.pageId);
        return { ...page, wrapper, print };
      });
      this.byAnchor = new Map(this.ordered.map(page => [page.anchor, page]));
      this.wraps = this.ordered.map(page => page.wrapper);
    }

    get(anchor) {
      return this.byAnchor.get(anchor);
    }
  }

  class PagePreparation {
    constructor(pages, videoFeatures, tool) {
      const visibleVideos = new Set();
      const observer = new IntersectionObserver(
        entries => {
          for (const entry of entries) {
            const anchor = entry.target.id;
            const surface = videoFeatures.get(anchor);
            if (surface) {
              if (entry.isIntersecting) visibleVideos.add(surface);
              else visibleVideos.delete(surface);
              if (!surface.inModal) surface.preparation.interest(entry.isIntersecting);
            } else if (anchor === 'p12' && !tool.inModal) {
              tool.setVisible(entry.isIntersecting);
            }
          }
        },
        { rootMargin: '18% 0px', threshold: 0 }
      );
      for (const page of pages.ordered) if (page.feature) observer.observe(page.wrapper);
      this.closeVideo = surface => {
        surface.inModal = false;
        surface.preparation.interest(visibleVideos.has(surface));
      };
    }
  }

  class SimulatorSurface {
    constructor(element, spec, dialog) {
      Object.assign(this, { element, spec, dialog });
      this.home = element.parentElement;
      this.help = document.getElementById('comparison-help-open');
      this.paint = prepareSurface(element, '조작 도구');
      this.preparation = new Preparation(
        signal => this.load(signal),
        state => this.update(state),
        () => element.removeAttribute('src')
      );
      this.update('idle');
      this.help.addEventListener('click', () => {
        if (this.preparation.phase === 'ready' && !this.printing) this.message('open');
      });
      window.addEventListener('message', event => this.receive(event));
      window.addEventListener('resize', () => this.resize());
      window.addEventListener('beforeprint', () => {
        this.printing = true;
        this.move(document.getElementById('comparison-tool-storage'), false);
      });
      window.addEventListener('afterprint', () => {
        this.printing = false;
        this.move(this.inModal ? this.dialog.stage : this.home);
        this.afterPrint?.();
      });
    }

    update(state) {
      this.paint(state);
      this.help.disabled = state !== 'ready';
      if (state === 'ready' && (location.hash === '#p12' || this.inModal)) this.message('activate');
    }

    async load(signal) {
      await new Promise((resolve, reject) => {
        const ready = event => {
          if (
            event.source !== this.element.contentWindow ||
            event.data?.type !== 'switch-tool-preparation'
          )
            return;
          if (event.data.state === 'prepared') done(resolve);
          if (event.data.state === 'failed')
            done(reject, new Error('Simulator font or engine unavailable'));
        };
        const abort = () => done(reject, signal.reason);
        function done(result, value) {
          removeEventListener('message', ready);
          signal.removeEventListener('abort', abort);
          result(value);
        }
        window.addEventListener('message', ready);
        signal.addEventListener('abort', abort, { once: true });
        this.element.src = resolveReleaseUrl(this.spec.src);
      });
      await waitForPaint(signal);
    }

    setVisible(visible) {
      this.preparation.interest(visible);
      if (this.preparation.phase !== 'ready' || this.printing || this.inModal) return;
      if (visible) {
        this.message('resume');
        this.update('ready');
      } else {
        this.message('suspend');
        this.element.inert = true;
      }
    }

    setPage(anchor) {
      if (anchor !== 'p12' || this.printing || this.inModal) return;
      this.preparation.interest(true);
      if (this.preparation.phase === 'ready') this.message('activate');
    }

    mount(stage) {
      this.inModal = true;
      this.preparation.interest(true);
      this.move(stage);
      this.resize();
    }

    restore() {
      this.inModal = false;
      this.move(this.home);
    }

    move(destinationContainer, shouldResume = true) {
      const frame = this.element;
      if (frame.parentElement === destinationContainer && shouldResume) return;
      const generation = (this.moveGeneration = (this.moveGeneration || 0) + 1);
      frame.inert = true;
      this.message('suspend');
      if (frame.parentElement !== destinationContainer) {
        if (typeof destinationContainer.moveBefore !== 'function') return;
        destinationContainer.moveBefore(frame, null);
      }
      if (shouldResume)
        requestAnimationFrame(() => {
          if (generation !== this.moveGeneration || this.preparation.phase !== 'ready' || this.printing)
            return;
          this.message('resume');
          this.update('ready');
        });
    }

    resize() {
      const { node, stage } = this.dialog;
      if (!node.open || !this.inModal) return;
      const style = getComputedStyle(node);
      const width = node.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const scale = Math.min(
        width / 1430,
        Math.min(window.paperView.height * 0.82, window.paperView.height - 128) / 638
      );
      stage.style.setProperty('--tool-scale', scale);
    }

    message(action) {
      this.element.contentWindow?.postMessage({ type: 'switch-tool-help', action }, '*');
    }

    receive(event) {
      if (event.source !== this.element.contentWindow || event.data?.type !== 'switch-tool-help')
        return;
      const state = event.data.state;
      if (state === 'open' || state === 'closed') {
        this.help.setAttribute('aria-expanded', String(state === 'open'));
        this.help.classList.toggle('is-guide-closed', state === 'closed');
      } else if (state === 'escape' && this.inModal && this.dialog.node.open) {
        this.dialog.close();
      }
    }
  }

  class DocumentReader {
    constructor(pages, tool, media) {
      const hidePreview = media.hidePreview;
      const pageWrappers = pages.wraps;
      let lockedAnchor = pages.get(location.hash.slice(1))?.anchor || null;
      const unlockAnchor = () => {
        lockedAnchor = null;
      };

      function fitDocumentPages() {
        if (matchMedia('print').matches) {
          pageWrappers.forEach(pageWrapper => {
            pageWrapper.style.removeProperty('--paper-width');
            pageWrapper.querySelector('.v106-page').style.removeProperty('--scale');
          });
          return;
        }
        const scale =
          window.portfolioReaderViewport?.().scale ??
          Math.min(window.innerWidth / 1960, window.innerHeight / 1100, 1);
        pageWrappers.forEach(pageWrapper => {
          pageWrapper.style.setProperty('--paper-width', 1920 * scale + 'px');
          pageWrapper.querySelector('.v106-page').style.setProperty('--scale', scale);
        });
      }

      function navigateTo(id, shouldWriteHistory = true) {
        const target = pages.get(id)?.wrapper;
        if (!target?.classList.contains('v106-page-wrap')) return;
        lockedAnchor = id;
        window.mobilePaperSelect?.(target);
        fitDocumentPages();
        tool.setPage(id);
        target.scrollIntoView({ block: 'start', behavior: 'instant' });
        if (shouldWriteHistory && location.hash !== '#' + id) history.pushState(null, '', '#' + id);
      }

      new ResizeObserver(fitDocumentPages).observe(document.querySelector('main'));
      window.addEventListener('resize', fitDocumentPages);
      fitDocumentPages();

      document.querySelectorAll('a[href^="#"]').forEach(link =>
        link.addEventListener('click', event => {
          const id = link.hash.slice(1);
          if (document.getElementById(id)?.classList.contains('v106-page-wrap')) {
            event.preventDefault();
            navigateTo(id);
          }
        })
      );

      let isPositionPending = false;

      window.addEventListener(
        'scroll',
        () => {
          if (
            lockedAnchor ||
            isPositionPending ||
            document.getElementById('media-modal')?.open ||
            matchMedia('print').matches
          )
            return;
          isPositionPending = true;
          requestAnimationFrame(() => {
            isPositionPending = false;
            if (lockedAnchor) return;
            const { y } = window.paperView.center;
            const visible = pageWrappers.filter(pageWrapper => {
              const pageRect = pageWrapper.getBoundingClientRect();
              return pageRect.bottom > 0 && pageRect.top < window.paperView.height;
            });
            const current =
              visible.find(pageWrapper => {
                const pageRect = pageWrapper.getBoundingClientRect();
                return pageRect.top <= y && pageRect.bottom >= y;
              }) || visible[0];
            if (current) {
              if (location.hash !== '#' + current.id) history.replaceState(null, '', '#' + current.id);
              tool.setPage(current.id);
            }
          });
        },
        { passive: true }
      );

      window.addEventListener(
        'load',
        () => {
          if (lockedAnchor) navigateTo(lockedAnchor, false);
        },
        { once: true }
      );
      window.addEventListener('hashchange', () => navigateTo(location.hash.slice(1), false));
      window.addEventListener('popstate', () => navigateTo(location.hash.slice(1), false));
      requestAnimationFrame(() => {
        if (location.hash) navigateTo(location.hash.slice(1), false);
        else pageWrappers[0]?.scrollIntoView({ block: 'center', behavior: 'instant' });
      });

      matchMedia('print').addEventListener('change', fitDocumentPages);
      // DOCUMENT_PAGE_WHEEL_NAVIGATION_BEGIN
      (() => {
        // A wheel gesture advances one visible document page; its inertia stays on that page.
        const gestureGapMs = 180;
        const wheelThreshold = 30;
        let lastWheelAt = -Infinity;
        let wheelDirection = 0;
        let accumulatedDelta = 0;
        let isGestureConsumed = false;
        let destinationPage = null;
        let destinationExpiresAt = 0;
        const resetWheelNavigation = () => {
          destinationPage = null;
          lastWheelAt = -Infinity;
          isGestureConsumed = false;
          accumulatedDelta = 0;
          wheelDirection = 0;
        };
        const isNativeScrollTarget = target => {
          if (document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]')) return true;
          try {
            if (
              document
                .getElementById('comparison-simulator')
                ?.contentDocument?.querySelector('dialog[open]')
            )
              return true;
          } catch {}
          if (!target || target.nodeType !== 1) return false;
          const targetDocument = target.ownerDocument;
          if (targetDocument.querySelector('dialog[open], [role="dialog"][aria-modal="true"]'))
            return true;
          if (target.closest('input, textarea, select, [contenteditable="true"]')) return true;
          for (let node = target; node && node !== targetDocument.body; node = node.parentElement) {
            const style = targetDocument.defaultView.getComputedStyle(node);
            if (/^(auto|scroll)$/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 2)
              return true;
          }
          return false;
        };
        const onPageWheel = event => {
          if (
            event.defaultPrevented ||
            event.ctrlKey ||
            event.metaKey ||
            window.matchMedia('print').matches
          )
            return;
          if (!event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
          const targetDocument = event.target?.ownerDocument;
          const documentModal = document.querySelector(
            'dialog[open], [role="dialog"][aria-modal="true"]'
          );
          let toolModal = null;
          try {
            toolModal = document
              .getElementById('comparison-simulator')
              ?.contentDocument?.querySelector('dialog[open]');
          } catch {}
          if (documentModal || toolModal) {
            const targetModal = targetDocument?.querySelector(
              'dialog[open], [role="dialog"][aria-modal="true"]'
            );
            let canScrollInside = false;
            if (targetModal?.contains(event.target)) {
              for (let node = event.target; node && node.nodeType === 1; node = node.parentElement) {
                const style = targetDocument.defaultView.getComputedStyle(node);
                const maximum = node.scrollHeight - node.clientHeight;
                if (
                  /^(auto|scroll)$/.test(style.overflowY) &&
                  maximum > 2 &&
                  (event.deltaY > 0 ? node.scrollTop < maximum - 1 : node.scrollTop > 1)
                ) {
                  canScrollInside = true;
                  break;
                }
                if (node === targetModal) break;
              }
            }
            if (!canScrollInside) event.preventDefault();
            return;
          }
          if (isNativeScrollTarget(event.target)) return;
          unlockAnchor();
          const visiblePages = pageWrappers.filter(
            page => page.getClientRects().length && getComputedStyle(page).visibility !== 'hidden'
          );
          if (visiblePages.length < 2) return;
          event.preventDefault();
          hidePreview();
          const now = performance.now();
          const nextDirection = Math.sign(event.deltaY);
          if (now - lastWheelAt > gestureGapMs) {
            isGestureConsumed = false;
            accumulatedDelta = 0;
            wheelDirection = nextDirection;
          }
          lastWheelAt = now;
          if (isGestureConsumed) return;
          if (wheelDirection !== nextDirection) {
            accumulatedDelta = 0;
            wheelDirection = nextDirection;
          }
          const deltaUnit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
          accumulatedDelta += Math.abs(event.deltaY) * deltaUnit;
          if (accumulatedDelta < wheelThreshold) return;
          isGestureConsumed = true;
          let index =
            destinationPage && now < destinationExpiresAt ? visiblePages.indexOf(destinationPage) : -1;
          if (index < 0 && location.hash)
            index = visiblePages.findIndex(page => page.id === location.hash.slice(1));
          if (index < 0 && window.scrollY <= 1) index = 0;
          if (index < 0) {
            let nearest = Infinity;
            visiblePages.forEach((page, i) => {
              const rect = page.getBoundingClientRect();
              const distance = Math.abs(
                rect.top -
                  (window.portfolioReaderPageTop?.(rect.height) ??
                    Math.max(0, (window.innerHeight - rect.height) / 2))
              );
              if (distance < nearest) {
                nearest = distance;
                index = i;
              }
            });
          }
          const nextIndex = Math.max(0, Math.min(visiblePages.length - 1, index + wheelDirection));
          if (nextIndex === index) return;
          destinationPage = visiblePages[nextIndex];
          destinationExpiresAt = now + 700;
          const rect = destinationPage.getBoundingClientRect();
          const maximum = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
          const top = Math.max(
            0,
            Math.min(
              maximum,
              window.scrollY +
                rect.top -
                (window.portfolioReaderPageTop?.(rect.height) ??
                  Math.max(0, (window.innerHeight - rect.height) / 2))
            )
          );
          // Move the real page as the wheel crosses the existing threshold. The
          // browser's smooth scroll starts with two frames of zero displacement.
          const distance = top - window.scrollY;
          const shouldScrollInstantly =
            window.matchMedia('(prefers-reduced-motion: reduce)').matches || Math.abs(distance) < 30;
          if (!shouldScrollInstantly) {
            const initialStep = Math.min(12, Math.max(4, Math.abs(distance) * 0.012));
            window.scrollBy({ top: Math.sign(distance) * initialStep, behavior: 'instant' });
          }
          window.scrollTo({ top, behavior: shouldScrollInstantly ? 'instant' : 'smooth' });
        };
        window.addEventListener('wheel', onPageWheel, { passive: false });
        const toolFrame = tool.element;
        function bindToolWheel() {
          try {
            const frameWindow = toolFrame.contentWindow;
            frameWindow.addEventListener('wheel', onPageWheel, { passive: false });
            frameWindow.document.addEventListener('pointerdown', resetWheelNavigation);
            frameWindow.document.addEventListener('keydown', resetWheelNavigation);
          } catch {
            // A separately hosted tool keeps its own native scrolling.
          }
        }
        toolFrame?.addEventListener('load', bindToolWheel);
        if (toolFrame?.contentDocument?.readyState === 'complete') bindToolWheel();
        // A clicked anchor, keyboard action, or scrollbar drag establishes a new reading position.
        document.addEventListener('pointerdown', () => {
          unlockAnchor();
          resetWheelNavigation();
        });
        document.addEventListener('keydown', () => {
          unlockAnchor();
          resetWheelNavigation();
        });
        window.addEventListener('hashchange', resetWheelNavigation);
        window.addEventListener('resize', resetWheelNavigation);
      })();
      // DOCUMENT_PAGE_WHEEL_NAVIGATION_END

      this.fit = fitDocumentPages;
      this.select = navigateTo;
    }
  }

  class MediaPresentation {
    constructor(videos, tool, preparation) {
      const mediaModal = document.getElementById('media-modal');

      const mediaStage = document.getElementById('media-modal-stage');

      const mediaTitle = document.getElementById('media-modal-title');
      const mediaContext = document.createElement('p');
      mediaContext.id = 'media-modal-context';
      mediaContext.className = 'v106-flow-condition';
      mediaContext.hidden = true;
      mediaContext.dataset.info = 'GLOBAL-MEDIA-CONTEXT';
      mediaStage.before(mediaContext);
      mediaModal.setAttribute('aria-describedby', mediaContext.id);

      let mediaOpener = null;
      let mediaInstanceIndex = 0;
      let mediaScroll = null;
      let mediaVideoSource = null;
      let videoHome = null;

      function moveVideo(video, destination, before = null) {
        if (typeof destination.moveBefore === 'function') {
          try {
            destination.moveBefore(video, before);
            // A touch player can keep its native buttons hidden after an atomic move.
            if (video.controls && matchMedia('(pointer: coarse)').matches) {
              video.controls = false;
              video.controls = true;
            }
            return;
          } catch (error) {
            if (!(error instanceof DOMException)) throw error;
          }
        }

        // Older WebKit can pause media when it is reparented. Keep the same
        // player, source, audio settings and controls in both directions.
        const wasPlaying = !video.paused && !video.ended;
        const position = video.currentTime;
        destination.insertBefore(video, before);
        if (video.currentTime < position && !video.seeking) video.currentTime = position;
        if (wasPlaying && video.paused && !video.ended) {
          // Try once in the current gesture. Safari may require a new press.
          video.play().catch(error => {
            if (error.name !== 'NotAllowedError' && error.name !== 'AbortError')
              console.warn('Video resume failed', error);
          });
        }
      }

      function closeMedia() {
        if (!mediaOpener) return;
        if (mediaVideoSource && videoHome) {
          const video = mediaVideoSource.element;
          const { parent, next, controller } = videoHome;
          const before = next?.parentNode === parent ? next : null;
          if (video.parentNode !== parent) {
            try {
              moveVideo(video, parent, before);
            } catch (error) {
              // Never clear the stage while it still owns the inline player.
              if (video.parentNode !== parent) {
                if (before) before.before(video);
                else parent.append(video);
              }
              console.warn('Restored inline video after a failed move', error);
            }
          }
          controller.abort();
          preparation.closeVideo(mediaVideoSource);
        }
        if (tool.inModal) tool.restore();
        if (mediaModal.open) mediaModal.close();
        document.body.style.removeProperty('--v106-document-overflow');
        delete mediaStage.dataset.tool;
        mediaStage.style.removeProperty('--tool-scale');
        mediaStage.replaceChildren();
        mediaOpener.setAttribute('aria-expanded', 'false');
        mediaOpener.focus({ preventScroll: true });
        if (mediaScroll)
          window.scrollTo({ left: mediaScroll[0], top: mediaScroll[1], behavior: 'instant' });
        mediaOpener = null;
        mediaScroll = null;
        mediaVideoSource = null;
        videoHome = null;
      }

      document.querySelectorAll('.v106-zoom').forEach(button =>
        button.addEventListener('click', () => {
          if (mediaOpener) return;
          try {
            openMedia(button);
          } catch (error) {
            closeMedia();
            console.warn('Could not open media viewer', error);
          }
        })
      );

      function openMedia(button) {
        let videoCaption;
        hidePreview();
        mediaModal.dataset.sourceInfo = button.dataset.info;
        mediaContext.dataset.sourceInfo = button.dataset.info;
        button.setAttribute('aria-expanded', 'true');
        mediaContext.textContent = button.dataset.mediaContext || '';
        mediaContext.hidden = !mediaContext.textContent;
        mediaOpener = button;
        mediaScroll = [window.scrollX, window.scrollY];
        mediaVideoSource =
          button.dataset.mediaKind === 'video'
            ? [...videos.values()].find(
                surface =>
                  resolveReleaseUrl(surface.spec.src) === resolveReleaseUrl(button.dataset.mediaSrc)
              )
            : null;
        for (const surface of videos.values())
          if (surface !== mediaVideoSource) surface.element.pause();
        mediaStage.replaceChildren();
        mediaTitle.textContent = button.dataset.mediaTitle;

        if (button.dataset.mediaKind === 'simulator') {
          mediaStage.dataset.tool = 'true';
          tool.mount(mediaStage);
        } else {
          const visual = document.createElement('figure');
          visual.className = 'v106-modal-visual';
          const mediaElement = mediaVideoSource?.element || createMediaElement(button);
          if (mediaVideoSource) {
            videoHome = {
              parent: mediaElement.parentNode,
              next: mediaElement.nextSibling,
              controller: new AbortController(),
            };
            mediaVideoSource.inModal = true;
            mediaVideoSource.preparation.interest(true);
          } else visual.append(mediaElement);
          const caption = document.createElement('figcaption');
          caption.className = 'v106-image-caption';
          caption.textContent = button.dataset.mediaCaption;
          visual.append(caption);
          if (mediaVideoSource) videoCaption = caption;
          mediaStage.append(visual);
          fitCaption(visual, mediaElement, videoHome?.controller.signal);
        }

        document.body.style.setProperty('--v106-document-overflow', 'hidden');
        mediaModal.showModal();
        if (mediaVideoSource) {
          moveVideo(mediaVideoSource.element, videoCaption.parentNode, videoCaption);
        }
        fitMediaSpace();
        tool.resize();
      }

      mediaModal.querySelector('.v106-modal-close').addEventListener('click', closeMedia);
      mediaModal.addEventListener('close', () => {
        if (!mediaModal.open) closeMedia();
      });

      mediaModal.addEventListener('cancel', event => {
        event.preventDefault();
        closeMedia();
      });

      mediaModal.addEventListener('click', event => {
        if (event.target === mediaModal) closeMedia();
      });

      document.querySelectorAll('.v106-page-wrap').forEach(pageWrapper => {
        const visibilityObserver = new IntersectionObserver(
          entries =>
            entries.forEach(entry => {
              if (!entry.isIntersecting)
                pageWrapper.querySelectorAll('video').forEach(video => video.pause());
            }),
          { threshold: 0.05 }
        );
        visibilityObserver.observe(pageWrapper);
      });

      const preview = document.getElementById('media-hover-preview');
      let previewTimerId = null;
      const previewContext = document.createElement('p');
      previewContext.className = 'v106-flow-condition';
      previewContext.hidden = true;
      previewContext.dataset.info = 'GLOBAL-PREVIEW-CONTEXT';
      preview.prepend(previewContext);

      function hidePreview() {
        clearTimeout(previewTimerId);
        preview.hidden = true;
        preview.setAttribute('aria-hidden', 'true');
        preview.querySelector('img,svg')?.remove();
      }

      function showPreview(button) {
        clearTimeout(previewTimerId);
        previewTimerId = setTimeout(() => {
          if (mediaModal.open) return;
          preview.dataset.sourceInfo = button.dataset.info;
          previewContext.dataset.sourceInfo = button.dataset.info;
          previewContext.textContent = button.dataset.mediaContext || '';
          previewContext.hidden = !previewContext.textContent;
          const visual = preview.querySelector('figure');
          visual.querySelector('img,svg')?.remove();
          const mediaElement = createMediaElement(button);
          visual.prepend(mediaElement);
          fitCaption(visual, mediaElement);
          preview.querySelector('figcaption').textContent = button.dataset.mediaCaption;
          preview.hidden = false;
          preview.setAttribute('aria-hidden', 'false');
        }, 180);
      }

      document.querySelectorAll('.v106-zoom[data-hover-preview="true"]').forEach(button => {
        const surface = button.closest('.v106-chart-visual,.v106-media-visual') || button.parentElement;
        button.addEventListener('mouseenter', () => showPreview(button));
        button.addEventListener('mouseleave', hidePreview);
        button.addEventListener('focus', () =>
          requestAnimationFrame(() => {
            if (document.activeElement === button) showPreview(button);
          })
        );
        button.addEventListener('blur', hidePreview);
      });

      window.addEventListener('scroll', hidePreview, { passive: true });
      window.addEventListener('resize', hidePreview);
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape') hidePreview();
      });

      function createMediaElement(button) {
        if (button.hasAttribute('data-svg-info')) {
          const key = button.dataset.svgInfo;
          const originalSvg =
            document.querySelector('main svg[data-info="' + key + '"]') ||
            document
              .getElementById('p04-classification-source')
              .content.querySelector('svg[data-info="' + key + '"]');
          const svgCopy = originalSvg.cloneNode(true);
          const updatedIds = new Map();
          const namespace = 'detail-' + ++mediaInstanceIndex + '-';
          svgCopy.querySelectorAll('[id]').forEach(element => {
            const oldId = element.id;
            element.id = namespace + oldId;
            updatedIds.set(oldId, element.id);
          });
          svgCopy.querySelectorAll('*').forEach(element =>
            [...element.attributes].forEach(attribute => {
              let attributeValue = attribute.value;
              updatedIds.forEach((newId, oldId) => {
                attributeValue = attributeValue.replaceAll(
                  'url(#' + oldId + ')',
                  'url(#' + newId + ')'
                );
              });
              if (attributeValue !== attribute.value)
                element.setAttribute(attribute.name, attributeValue);
            })
          );
          return svgCopy;
        }

        const mediaElement = document.createElement('img');
        mediaElement.src = resolveReleaseUrl(button.dataset.mediaSrc);
        mediaElement.alt = button.dataset.mediaCaption;
        return mediaElement;
      }

      function fitMediaSpace() {
        if (!mediaModal.open) return;
        const headerHeight = mediaModal.querySelector('header').getBoundingClientRect().height;
        const note = mediaContext.hidden ? 0 : mediaContext.getBoundingClientRect().height + 10;
        mediaStage.style.setProperty(
          '--media-space',
          Math.max(120, window.paperView.height - headerHeight - note - 104) + 'px'
        );
      }
      addEventListener('resize', fitMediaSpace);
      function fitCaption(visual, mediaElement, signal) {
        const updateAspectRatio = () => {
          let mediaWidth = mediaElement.naturalWidth || mediaElement.videoWidth,
            mediaHeight = mediaElement.naturalHeight || mediaElement.videoHeight;
          if (mediaElement.tagName.toLowerCase() === 'svg') {
            mediaWidth = mediaElement.viewBox.baseVal.width;
            mediaHeight = mediaElement.viewBox.baseVal.height;
          }
          if (mediaWidth && mediaHeight)
            visual.style.setProperty('--media-aspect', mediaWidth / mediaHeight);
        };
        if (mediaElement.localName === 'video') {
          if (!mediaElement.videoWidth) {
            mediaElement.addEventListener('loadedmetadata', updateAspectRatio, { once: true, signal });
          }
        } else {
          mediaElement.addEventListener('load', updateAspectRatio, { once: true });
        }
        updateAspectRatio();
      }

      function fitCharts() {
        document.querySelectorAll('main .v106-chart-visual').forEach(visual => {
          const chartElement = visual.querySelector('svg,img');
          if (!chartElement) return;
          const intrinsicSize =
            chartElement.tagName.toLowerCase() === 'svg'
              ? chartElement.viewBox.baseVal
              : { width: chartElement.naturalWidth, height: chartElement.naturalHeight };
          if (!intrinsicSize.width || !intrinsicSize.height) return;
          const chartRect = chartElement.getBoundingClientRect(),
            visualRect = visual.getBoundingClientRect(),
            pageScale = visualRect.width / visual.clientWidth;
          const boxWidth = chartRect.width / pageScale,
            boxHeight = chartRect.height / pageScale;
          const scale = Math.min(boxWidth / intrinsicSize.width, boxHeight / intrinsicSize.height);
          visual.style.setProperty('--chart-width', intrinsicSize.width * scale + 'px');
          visual.style.setProperty('--chart-height', intrinsicSize.height * scale + 'px');
          visual.style.setProperty(
            '--chart-right',
            (visualRect.right - chartRect.right) / pageScale +
              (boxWidth - intrinsicSize.width * scale) / 2 +
              'px'
          );
          visual.style.setProperty(
            '--chart-bottom',
            (visualRect.bottom - chartRect.bottom) / pageScale +
              (boxHeight - intrinsicSize.height * scale) / 2 +
              'px'
          );
        });
      }

      const chartObserver = new ResizeObserver(fitCharts);
      document
        .querySelectorAll('main .v106-chart-visual')
        .forEach(chart => chartObserver.observe(chart));
      document.fonts.ready.then(fitCharts);

      this.close = closeMedia;
      this.hidePreview = hidePreview;
    }
  }

  const pages = new DocumentPages(registration, document.querySelector('main'));
  const videos = new Map();
  let media;
  const dialog = {
    node: document.getElementById('media-modal'),
    stage: document.getElementById('media-modal-stage'),
    close: () => media.close(),
  };
  let tool;
  for (const page of pages.ordered) {
    const feature = page.feature;
    if (!feature) continue;
    const element = page.wrapper.querySelector(feature.selector);
    if (!element) throw new Error('Missing registered feature: ' + feature.id);
    if (feature.kind === 'video') videos.set(page.anchor, new VideoSurface(element, feature));
    if (feature.kind === 'iframe') tool = new SimulatorSurface(element, feature, dialog);
  }
  const preparation = new PagePreparation(pages, videos, tool);
  media = new MediaPresentation(videos, tool, preparation);
  const reader = new DocumentReader(pages, tool, media);
  window.portfolioDocumentRoute.host.current.register('page-navigation', { select: reader.select });
  tool.afterPrint = reader.fit;
  tool.setPage(location.hash.slice(1));
})();
