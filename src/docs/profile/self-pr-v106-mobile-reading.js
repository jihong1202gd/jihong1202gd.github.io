(() => {
  const phoneQuery = window.paperDevice;
  const root = document.documentElement;
  const body = document.body;
  const paper = document.querySelector('main.v13-main');
  const pages = [...paper.children];

  function getOrCreateControls() {
    const existingControls = document.querySelector('.pr-mobile-controls');
    if (existingControls) return existingControls;

    const template = document.createElement('template');
    template.innerHTML = [
      '<nav class="pr-mobile-controls" aria-label="모바일 페이지 이동">',
        '<div class="pr-control-start">',
          '<button class="pr-prev" type="button">이전</button>',
          '<button class="pr-toc" type="button">목차</button>',
        '</div>',
        '<div class="pr-control-end">',
          '<output aria-label="현재 쪽"></output>',
          '<button class="pr-next" type="button">다음</button>',
        '</div>',
      '</nav>',
    ].join('\n');
    const controls = template.content.firstElementChild;
    document.body.append(controls);
    return controls;
  }

  const controls = getOrCreateControls();
  const previousButton = controls.querySelector('.pr-prev');
  const nextButton = controls.querySelector('.pr-next');
  let pageIndex = 0;

  const isActive = () => body.classList.contains('pr-rotated');
  const isZoomed = () => (visualViewport?.scale ?? 1) > 1.01;
  const isModalOpen = () => Boolean(document.querySelector('dialog[open]'));
  const getHashIndex = () => pages.findIndex(page => '#' + page.id === location.hash);

  function showPage(targetIndex, shouldPushHistory = false) {
    if (targetIndex < 0 || targetIndex >= pages.length) return;
    pageIndex = targetIndex;
    if (shouldPushHistory && getHashIndex() !== pageIndex) {
      history.pushState(null, '', '#' + pages[pageIndex].id);
    }
    pages.forEach((page, index) => page.classList.toggle('pr-current', index === pageIndex));
    controls.querySelector('output').textContent = (pageIndex + 1) + ' / ' + pages.length;
    previousButton.disabled = pageIndex === 0;
    nextButton.disabled = pageIndex === pages.length - 1;
  }

  function fitPage() {
    const wasActive = isActive();
    if (!phoneQuery.matches) {
      if (wasActive) {
        body.classList.remove('pr-rotated', 'pr-portrait', 'pr-landscape', 'pr-no-gutter', 'pr-at-fit');
        pages[pageIndex].classList.remove('pr-current');
        window.adjustScale?.();
      }
      return;
    }

    body.classList.toggle('pr-at-fit', !isZoomed());
    if (isZoomed()) return;

    const width = root.clientWidth;
    const height = root.clientHeight;
    const isPortrait = width < height;
    const shortSide = Math.min(width, height);
    const longSide = Math.max(width, height);
    const scale = Math.min(shortSide / 1080, longSide / 1920);
    const gutter = Math.max(0, (longSide - 1920 * scale) / 2);
    paper.style.setProperty('--pr-turn', isPortrait ? '90deg' : '0deg');
    paper.style.setProperty('--pr-scale', scale);
    body.style.setProperty('--pr-gutter', gutter + 'px');
    body.classList.add('pr-rotated');
    body.classList.toggle('pr-portrait', isPortrait);
    body.classList.toggle('pr-landscape', !isPortrait);
    body.classList.toggle('pr-no-gutter', gutter < 46);
    showPage(wasActive ? pageIndex : Math.max(0, getHashIndex()));
  }

  function followPageLink(event) {
    if (!isActive()) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const targetIndex = pages.findIndex(page => '#' + page.id === link.getAttribute('href'));
    if (targetIndex < 0) return;
    event.preventDefault();
    showPage(targetIndex, true);
  }

  function bindControl(button, action) {
    let touchStart;
    let lastTouchActivation = -Infinity;

    button.addEventListener('pointerdown', event => {
      if (event.pointerType === 'touch') touchStart = event;
    });
    button.addEventListener('pointercancel', () => {
      touchStart = null;
    });
    button.addEventListener('pointerup', event => {
      const down = touchStart;
      touchStart = null;
      if (event.pointerType !== 'touch' || down?.pointerId !== event.pointerId || button.disabled) return;
      const releasedElement = document.elementFromPoint(event.clientX, event.clientY);
      if (!button.contains(releasedElement)) return;
      if (Math.hypot(down.clientX - event.clientX, down.clientY - event.clientY) > 12) return;
      lastTouchActivation = performance.now();
      action();
    });
    button.addEventListener('click', event => {
      if (event.detail > 0 && performance.now() - lastTouchActivation < 700) return;
      action();
    });
  }

  function handleArrowKey(event) {
    if (!isActive() || isModalOpen() || isZoomed() || event.target.closest('input,textarea,select')) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showPage(pageIndex + (event.key === 'ArrowRight' ? 1 : -1), true);
    }
  }

  window.prMobileActive = isActive;
  document.addEventListener('click', followPageLink);
  bindControl(previousButton, () => showPage(pageIndex - 1, true));
  bindControl(nextButton, () => showPage(pageIndex + 1, true));
  bindControl(controls.querySelector('.pr-toc'), () => {
    showPage(pages.findIndex(page => page.id === 'v13-contents'), true);
  });
  addEventListener('hashchange', () => {
    if (isActive()) showPage(Math.max(0, getHashIndex()));
  });
  addEventListener('resize', fitPage);
  visualViewport?.addEventListener('resize', fitPage, { passive: true });
  addEventListener('keydown', handleArrowKey);
  window.bindPaperSwipe(isActive, step => showPage(pageIndex + step, true));
  fitPage();
})();
