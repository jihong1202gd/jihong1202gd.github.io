(() => {
  const rootElement = document.documentElement;
  const documentMain = document.querySelector('.v106-main');
  const pageWrappers = [...documentMain.querySelectorAll('.v106-page-wrap')];
  const mobileDevice = window.paperDevice;
  const portraitQuery = matchMedia('(orientation: portrait)');
  let currentPage = pageWrappers[0];
  const documentOwner = window.portfolioDocumentRoute.host.current;
  const navigateTo = (pageId, shouldWriteHistory = true) => {
    if (documentOwner.phase === 'active')
      documentOwner.features.get('page-navigation')?.select(pageId, shouldWriteHistory);
  };

  const navigation = document.createElement('nav');
  navigation.className = 'mobile-paper-nav';
  navigation.setAttribute('aria-label', '지면 이동');
  navigation.innerHTML =
    '<button type="button" aria-label="이전 지면">‹</button><button type="button" aria-label="다음 지면">›</button>';
  const [previousButton, nextButton] = navigation.children;
  document.body.append(navigation);

  function moveByPage(offset) {
    const targetPage = pageWrappers[pageWrappers.indexOf(currentPage) + offset];
    if (targetPage) navigateTo(targetPage.id);
  }

  previousButton.addEventListener('click', () => moveByPage(-1));
  nextButton.addEventListener('click', () => moveByPage(1));

  // Keep only the neighboring static paper layers ready for the next gesture.
  // A video or live iframe receives ownership on selection only.
  const bufferedPages = new Set();
  const clearBufferedPages = () => {
    for (const neighbor of bufferedPages) {
      neighbor.classList.remove('mobile-paper-buffer');
      neighbor.removeAttribute('inert');
    }
    bufferedPages.clear();
  };
  window.mobilePaperSelect = page => {
    if (!mobileDevice.matches) return;
    currentPage.classList.remove('mobile-paper-current');
    currentPage = page;
    clearBufferedPages();
    currentPage.classList.add('mobile-paper-current');
    const pageIndex = pageWrappers.indexOf(page);
    for (const neighbor of [pageWrappers[pageIndex - 1], pageWrappers[pageIndex + 1]]) {
      if (!neighbor || neighbor.querySelector('iframe,video,[data-tool]')) continue;
      neighbor.classList.add('mobile-paper-buffer');
      neighbor.setAttribute('inert', '');
      bufferedPages.add(neighbor);
    }
    previousButton.disabled = currentPage === pageWrappers[0];
    nextButton.disabled = currentPage === pageWrappers.at(-1);
  };

  function syncPaperLayout() {
    if ((visualViewport?.scale ?? 1) > 1.01) return;

    if (!mobileDevice.matches) {
      if (rootElement.hasAttribute('data-mobile-paper')) {
        rootElement.removeAttribute('data-mobile-paper');
        rootElement.removeAttribute('data-mobile-paper-nav');
        currentPage.classList.remove('mobile-paper-current');
        clearBufferedPages();
        navigateTo(currentPage.id, false);
      }
      return;
    }

    const isPortrait = portraitQuery.matches;
    const shortEdge = isPortrait ? innerWidth : innerHeight;
    const longEdge = isPortrait ? innerHeight : innerWidth;
    rootElement.dataset.mobilePaper = isPortrait ? 'portrait' : 'landscape';
    rootElement.style.setProperty(
      '--mobile-paper-scale',
      String(Math.min(shortEdge / 1080, longEdge / 1920))
    );
    rootElement.toggleAttribute('data-mobile-paper-nav', (longEdge - (shortEdge * 16) / 9) / 2 >= 56);
    window.mobilePaperSelect(pageWrappers.find(page => '#' + page.id === location.hash) ?? currentPage);
  }

  function isNavigationBlocked() {
    return (
      !mobileDevice.matches ||
      (visualViewport?.scale ?? 1) > 1.01 ||
      !!document.querySelector('dialog[open]')
    );
  }

  window.bindPaperSwipe(() => mobileDevice.matches, moveByPage);
  window.addEventListener('keydown', event => {
    if (
      isNavigationBlocked() ||
      event.defaultPrevented ||
      event.target.closest('input, select, textarea, button, a, [contenteditable="true"]')
    )
      return;
    if (event.key === 'ArrowLeft' || event.key === 'PageUp') moveByPage(-1);
    if (event.key === 'ArrowRight' || event.key === 'PageDown') moveByPage(1);
  });
  mobileDevice.addEventListener('change', syncPaperLayout);
  portraitQuery.addEventListener('change', syncPaperLayout);
  window.addEventListener('resize', syncPaperLayout);
  visualViewport?.addEventListener('resize', syncPaperLayout);
  syncPaperLayout();
})();
