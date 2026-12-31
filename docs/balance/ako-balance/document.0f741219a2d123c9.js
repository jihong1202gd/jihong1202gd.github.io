class BalanceDesktopReader {
  start({ pages, images, details }) {
    const { surfaces: roots, hosts } = pages;
    const dialog = details.dialog;
    const params = new URLSearchParams(location.search);
    const reader = document.querySelector('#document');
    const toolbar = document.querySelector('.viewer-toolbar');
    const viewToggle = document.querySelector('#view-strip');
    const zoomButtons = Object.fromEntries(
      ['minus', 'fit', 'plus'].map(name => [name, document.querySelector('#reader-' + name)])
    );
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const printing = matchMedia('print');
    const isCaptureMode = params.has('capture');
    const zoomLevels = [1, 1.5, 2, 2.5, 3, 4];
    const nativeViewports = new Set([window.visualViewport].filter(Boolean));
    try {
      if (window.top.visualViewport) nativeViewports.add(window.top.visualViewport);
    } catch {
      /* A cross-origin host controls its own viewport. */
    }

    let currentIndex = 0;
    let movingTo = null;
    let zoom = 1;
    let resizeFrame = 0;
    let isStripView = params.get('view') === 'strip' || location.pathname.endsWith('/strip.html');
    if (isCaptureMode) document.body.classList.add('capture');

    const isNativeZoomed = () =>
      [...nativeViewports].some(
        viewport => viewport.scale > 0 && Math.abs(viewport.scale - 1) > 0.01
      );
    const getHashIndex = () => pages.indexFor(location.hash);
    const initialIndex = isStripView ? -1 : getHashIndex();
    let isInitialAnchorPending = initialIndex >= 0;
    const getToolbarHeight = () =>
      (document.getElementById('portfolio-reader-tools') || toolbar).offsetHeight;
    const getPageTop = height =>
      getToolbarHeight() + Math.max(0, (innerHeight - getToolbarHeight() - height) / 2);

    function fitPages() {
      const root = document.documentElement;
      const width = root.clientWidth || innerWidth;
      const availableHeight = Math.max(1, innerHeight - getToolbarHeight() - 80);
      const fit = Math.min(width / 1960, availableHeight / 1080, 1);
      const stripFit = (width - (width <= 700 ? 36 : 72)) / (width <= 700 ? 1920 : 5760);
      const scale = isCaptureMode
        ? 1
        : Math.max(0.001, isStripView ? Math.min(stripFit, 0.34) : fit * zoom);
      root.style.setProperty('--view-scale', String(scale));
      root.style.setProperty(
        '--reader-anchor-top',
        (isCaptureMode ? 0 : getPageTop(1080 * scale)) + 'px'
      );
      root.style.setProperty('--toolbar-height', getToolbarHeight() + 'px');
      root.style.setProperty(
        '--reader-gutter',
        Math.max(40, getPageTop(1080 * scale) - getToolbarHeight()) + 'px'
      );
      root.style.setProperty('--page-gap', 60 * zoom + 'px');
      root.style.setProperty('--reader-width', width * (isStripView ? 1 : zoom) + 'px');
    }

    function updateView() {
      document.body.classList.toggle('strip-view', isStripView);
      viewToggle.textContent = isStripView ? '페이지 보기' : '전체 보기';
      viewToggle.setAttribute('aria-pressed', String(isStripView));
      zoomButtons.fit.textContent = zoom === 1 ? '맞춤' : Math.round(zoom * 100) + '%';
      zoomButtons.minus.disabled = isStripView || zoom <= zoomLevels[0];
      zoomButtons.fit.disabled = isStripView;
      zoomButtons.plus.disabled = isStripView || zoom >= zoomLevels.at(-1);
      fitPages();
    }

    function setZoom(next) {
      if (isStripView || next === zoom) return;
      const before = hosts[currentIndex].getBoundingClientRect();
      const previousZoom = zoom;
      const left = reader.scrollLeft / previousZoom;
      const offset = getPageTop(before.height) - before.top;
      const inset = Math.abs(offset) < 2 ? 0 : offset;
      zoom = next;
      updateView();
      const after = hosts[currentIndex].getBoundingClientRect();
      reader.scrollLeft = zoom === 1 ? 0 : left * zoom;
      window.scrollTo({
        top: scrollY + after.top - getPageTop(after.height) + (inset * zoom) / previousZoom,
        behavior: 'instant'
      });
    }

    function markPage(index, historyMode) {
      currentIndex = index;
      images.select(index);
      const hash = '#' + roots[index].id;
      if (historyMode === 'none' || location.hash === hash) return;
      if (historyMode === 'push') history.pushState(null, '', hash);
      else history.replaceState(null, '', hash);
    }

    function goToPage(index, { instant = false, historyMode = 'replace' } = {}) {
      isInitialAnchorPending = false;
      const destination = Math.max(0, Math.min(roots.length - 1, index));
      if (isStripView) {
        isStripView = false;
        updateView();
      }
      const behavior = instant || reducedMotion.matches ? 'instant' : 'smooth';
      const rect = hosts[destination].getBoundingClientRect();
      const maximum = Math.max(0, document.documentElement.scrollHeight - innerHeight);
      const top = Math.max(
        0,
        Math.min(maximum, scrollY + rect.top - (isCaptureMode ? 0 : getPageTop(rect.height)))
      );
      movingTo = behavior === 'smooth' ? { top, expires: performance.now() + 700 } : null;
      markPage(destination, historyMode);
      window.scrollTo({ top, behavior });
    }

    document
      .querySelector('#prev-page')
      .addEventListener('click', () => goToPage(currentIndex - 1));
    document
      .querySelector('#next-page')
      .addEventListener('click', () => goToPage(currentIndex + 1));
    document.querySelector('#reader-print').addEventListener('click', () => window.print());
    zoomButtons.minus.addEventListener('click', () =>
      setZoom(zoomLevels.findLast(step => step < zoom - 0.01) ?? 1)
    );
    zoomButtons.plus.addEventListener('click', () =>
      setZoom(zoomLevels.find(step => step > zoom + 0.01) ?? zoomLevels.at(-1))
    );
    zoomButtons.fit.addEventListener('click', () => setZoom(1));
    window.portfolioReaderZoom = {
      get value() {
        return isStripView ? null : zoom;
      },
      set: setZoom
    };
    viewToggle.addEventListener('click', () => {
      isStripView = !isStripView;
      movingTo = null;
      updateView();
      if (isStripView) {
        reader.scrollLeft = 0;
        window.scrollTo({ top: 0, behavior: 'instant' });
        hosts[currentIndex].scrollIntoView({ block: 'center', behavior: 'instant' });
      } else goToPage(currentIndex, { instant: true });
    });
    hosts.forEach((host, i) =>
      host.addEventListener('click', () => {
        if (isStripView) goToPage(i, { instant: true, historyMode: 'push' });
      })
    );
    document.addEventListener('click', event => {
      const anchor = event.target.closest('a[href^="#"]');
      if (anchor && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
        const index = pages.indexFor(anchor.hash);
        if (index >= 0) {
          event.preventDefault();
          goToPage(index, { instant: true, historyMode: 'push' });
          if (anchor.hash === '#contents') roots[index].focus({ preventScroll: true });
        }
      }
      const control = event.target.closest('[data-image], [data-detail]');
      if (control) details.open(control);
    });
    const closeDetail = () => details.close();
    document.querySelector('#close-detail').addEventListener('click', closeDetail);
    dialog.addEventListener('click', event => {
      const dialogBounds = dialog.getBoundingClientRect();
      if (
        event.target === dialog &&
        (event.clientX < dialogBounds.left ||
          event.clientX > dialogBounds.right ||
          event.clientY < dialogBounds.top ||
          event.clientY > dialogBounds.bottom)
      )
        closeDetail();
    });
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      closeDetail();
    });
    document.addEventListener('keydown', event => {
      if (
        dialog.open ||
        isNativeZoomed() ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.target.closest?.('input, textarea, select, [contenteditable]')
      )
        return;
      resetGesture();
      const targets = {
        ArrowRight: currentIndex + 1,
        PageDown: currentIndex + 1,
        ArrowLeft: currentIndex - 1,
        PageUp: currentIndex - 1,
        Home: 0,
        End: roots.length - 1
      };
      if (!Object.hasOwn(targets, event.key)) return;
      event.preventDefault();
      goToPage(targets[event.key]);
    });
    document.addEventListener('dragstart', event => {
      if (event.target instanceof HTMLImageElement) event.preventDefault();
    });

    const gestureGap = 180;
    const wheelThreshold = 30;
    let lastWheelAt = -Infinity;
    let direction = 0;
    let accumulated = 0;
    let isGestureConsumed = false;

    function resetGesture() {
      movingTo = null;
      lastWheelAt = -Infinity;
      direction = 0;
      accumulated = 0;
      isGestureConsumed = false;
    }

    function canScrollNatively(target) {
      if (!(target instanceof Element)) return false;
      if (target.closest('input, textarea, select, [contenteditable]')) return true;
      for (let node = target; node && node !== document.body; node = node.parentElement) {
        const overflow = getComputedStyle(node).overflowY;
        if (
          (overflow === 'auto' || overflow === 'scroll') &&
          node.scrollHeight > node.clientHeight + 2
        )
          return true;
      }
      return false;
    }

    window.addEventListener(
      'wheel',
      event => {
        if (
          event.defaultPrevented ||
          event.ctrlKey ||
          event.metaKey ||
          isNativeZoomed() ||
          printing.matches
        )
          return;
        if (!event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
        if (dialog.open) {
          if (!dialog.contains(event.target) || !canScrollNatively(event.target))
            event.preventDefault();
          return;
        }
        if (isStripView || isCaptureMode || canScrollNatively(event.target)) return;
        event.preventDefault();

        const now = performance.now();
        const nextDirection = Math.sign(event.deltaY);
        if (now - lastWheelAt > gestureGap) {
          isGestureConsumed = false;
          accumulated = 0;
          direction = nextDirection;
        }
        lastWheelAt = now;
        if (isGestureConsumed) return;
        if (direction !== nextDirection) {
          accumulated = 0;
          direction = nextDirection;
        }
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
        accumulated += Math.abs(event.deltaY) * unit;
        if (accumulated >= wheelThreshold) {
          isGestureConsumed = true;
          goToPage(currentIndex + direction);
        }
      },
      { passive: false }
    );

    let scrollFrame = 0;
    window.addEventListener(
      'scroll',
      () => {
        if (
          isStripView ||
          isCaptureMode ||
          isNativeZoomed() ||
          printing.matches ||
          dialog.open ||
          isInitialAnchorPending ||
          scrollFrame
        )
          return;
        scrollFrame = requestAnimationFrame(() => {
          scrollFrame = 0;
          if (
            movingTo &&
            Math.abs(scrollY - movingTo.top) > 2 &&
            performance.now() < movingTo.expires
          )
            return;
          movingTo = null;
          const center = (innerHeight + getToolbarHeight()) / 2;
          const index = hosts.findIndex(
            host => host.getBoundingClientRect().bottom + 30 * zoom >= center
          );
          const visibleIndex = index < 0 ? roots.length - 1 : index;
          if (visibleIndex !== currentIndex) markPage(visibleIndex, 'replace');
        });
      },
      { passive: true }
    );

    function restoreLocation() {
      const index = getHashIndex();
      if (index < 0 && location.hash) return;
      resetGesture();
      goToPage(Math.max(0, index), { instant: true, historyMode: 'none' });
    }

    function requestFit() {
      if (isNativeZoomed() || printing.matches || isCaptureMode) return;
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        if (isNativeZoomed() || printing.matches) return;
        resetGesture();
        fitPages();
        if (!isStripView && !isInitialAnchorPending)
          goToPage(currentIndex, { instant: true, historyMode: 'none' });
      });
    }

    document.addEventListener('pointerdown', resetGesture);
    if (!isCaptureMode) history.scrollRestoration = 'manual';
    window.addEventListener('popstate', restoreLocation);
    window.addEventListener('hashchange', restoreLocation);
    window.addEventListener('resize', requestFit);
    for (const viewport of nativeViewports)
      viewport.addEventListener('resize', requestFit, { passive: true });
    new ResizeObserver(requestFit).observe(toolbar);
    printing.addEventListener('change', requestFit);
    updateView();
    images.select(initialIndex >= 0 ? initialIndex : currentIndex);
    if (isInitialAnchorPending) {
      currentIndex = initialIndex;
      const landOnInitialPage = () =>
        requestAnimationFrame(() => {
          if (isInitialAnchorPending)
            goToPage(initialIndex, { instant: true, historyMode: 'none' });
        });
      if (document.readyState === 'complete') landOnInitialPage();
      else window.addEventListener('load', landOnInitialPage, { once: true });
    }
  }
}
