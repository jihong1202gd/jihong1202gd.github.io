class BalanceMobileReader {
  watchMode() {
    const followViewport = () => {
      if (
        window.paperDevice.matches !== document.documentElement.classList.contains('balance-sheets')
      )
        location.reload();
    };
    window.paperDevice.addEventListener('change', followViewport);
  }

  start({ pages, images, details }) {
    const portrait = matchMedia('(orientation: portrait)');
    const isMobile = () => window.paperDevice.matches;
    const root = document.documentElement;
    const { root: reader, hosts, surfaces: sheets } = pages;
    const dialog = details.dialog;
    const nav = document.createElement('nav');
    nav.className = 'sheet-navigation';
    nav.setAttribute('aria-label', '아코 밸런스 지면 이동');
    const counter = document.createElement('output');
    const createButton = (label, action) => {
      const control = document.createElement('button');
      control.type = 'button';
      control.textContent = label;
      control.addEventListener('click', action);
      return control;
    };
    let sheetIndex = 0;
    let navigationTimer;

    function hideNavigation() {
      window.clearTimeout(navigationTimer);
      nav.classList.remove('is-open');
    }

    function revealNavigation() {
      window.clearTimeout(navigationTimer);
      nav.classList.add('is-open');
      navigationTimer = window.setTimeout(hideNavigation, 5000);
    }

    function isZoomed() {
      return Math.abs((window.visualViewport?.scale ?? 1) - 1) > 0.01;
    }
    const previousButton = createButton('이전', () => showSheet(sheetIndex - 1, true));
    const contentsButton = createButton('목차', () =>
      showSheet(
        sheets.findIndex(sheet => sheet.id === 'contents'),
        true
      )
    );
    const nextButton = createButton('다음', () => showSheet(sheetIndex + 1, true));
    nav.append(previousButton, contentsButton, counter, nextButton);
    reader.after(nav);
    window.bindPaperSwipe(isMobile, step => showSheet(sheetIndex + step, true));
    root.classList.add('balance-sheets');
    history.scrollRestoration = 'manual';

    function fitSheet() {
      // A pinch magnifies the fitted sheet; it must not fit it again.
      if (window.paperView.zoomed && root.style.getPropertyValue('--sheet-scale')) return;
      const isSideways = portrait.matches;
      const width = root.clientWidth;
      const height = window.paperView.height;
      const naturalWidth = isSideways ? 1080 : 1920;
      const naturalHeight = isSideways ? 1920 : 1080;
      const scale = Math.min(width / naturalWidth, height / naturalHeight);
      const gutter =
        (isSideways ? height - naturalHeight * scale : width - naturalWidth * scale) / 2;
      root.classList.toggle('sheet-sideways', isSideways);
      root.classList.toggle('sheet-docked', gutter >= 52);
      root.classList.toggle('sheet-overlay', gutter < 1);
      if (gutter >= 1) hideNavigation();
      root.style.setProperty('--sheet-viewport-height', height + 'px');
      root.style.setProperty('--sheet-width', naturalWidth * scale + 'px');
      root.style.setProperty('--sheet-height', naturalHeight * scale + 'px');
      root.style.setProperty('--sheet-gutter', gutter + 'px');
      root.style.setProperty('--sheet-scale', scale);
    }

    function showSheet(target, shouldRecord = false) {
      sheetIndex = Math.max(0, Math.min(sheets.length - 1, target));
      images.select(sheetIndex);
      hosts.forEach((host, position) =>
        host.toggleAttribute('data-current-sheet', position === sheetIndex)
      );
      previousButton.disabled = sheetIndex === 0;
      nextButton.disabled = sheetIndex === sheets.length - 1;
      counter.value = sheetIndex + 1 + ' / ' + sheets.length;
      const hash = '#' + sheets[sheetIndex].id;
      if (shouldRecord && location.hash !== hash) history.pushState(null, '', hash);
      window.scrollTo(0, 0);
      if (nav.classList.contains('is-open')) revealNavigation();
    }

    function restoreSheet() {
      showSheet(pages.indexFor(location.hash));
    }

    const closeDetail = () => details.close();

    reader.addEventListener('click', event => {
      const link = event.target.closest('a[href^="#"]');
      if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
        const target = pages.indexFor(link.hash);
        if (target >= 0) {
          event.preventDefault();
          showSheet(target, true);
          if (link.hash === '#contents') sheets[target].focus({ preventScroll: true });
        }
      }
      const control = event.target.closest('[data-image], [data-detail]');
      if (!control) {
        const isBlankArea = event.target.matches(
          '.bs-page, .bs-content, .toc-columns, .part-core, .part-nodes'
        );
        if (
          isBlankArea &&
          event.detail === 1 &&
          !dialog.open &&
          !isZoomed() &&
          root.classList.contains('sheet-overlay')
        ) {
          if (nav.classList.contains('is-open')) hideNavigation();
          else revealNavigation();
        }
        return;
      }
      hideNavigation();

      details.open(control);
    });

    document.getElementById('close-detail').addEventListener('click', closeDetail);
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      closeDetail();
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
        closeDetail();
    });
    window.addEventListener('popstate', restoreSheet);
    window.addEventListener('hashchange', restoreSheet);
    window.addEventListener('resize', fitSheet);
    window.visualViewport?.addEventListener('resize', () => {
      if (isZoomed()) hideNavigation();
    });
    fitSheet();
    restoreSheet();
  }
}
