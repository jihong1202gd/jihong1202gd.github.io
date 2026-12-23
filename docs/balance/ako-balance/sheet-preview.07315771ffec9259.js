class BalanceMobileReader {
  watchMode() {
    const followViewport = () => {
      if (window.paperDevice.matches !== document.documentElement.classList.contains('balance-sheets')) location.reload();
    };
    window.paperDevice.addEventListener('change', followViewport);
  }

  start({pages, images, details}) {
    const portrait = matchMedia('(orientation: portrait)');
    const mobile = () => window.paperDevice.matches;
    const root = document.documentElement;
    const {root: reader, hosts, surfaces: sheets} = pages;
    const dialog = details.dialog;
    const nav = document.createElement('nav');
    nav.className = 'sheet-navigation';
    nav.setAttribute('aria-label', '아코 밸런스 지면 이동');
    const counter = document.createElement('output');
    const button = (label, action) => {
      const control = document.createElement('button');
      control.type = 'button';
      control.textContent = label;
      control.addEventListener('click', action);
      return control;
    };
    let index = 0;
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
    const previous = button('이전', () => show(index - 1, true));
    const contents = button('목차', () => show(sheets.findIndex(sheet => sheet.id === 'contents'), true));
    const next = button('다음', () => show(index + 1, true));
    nav.append(previous, contents, counter, next);
    reader.after(nav);
    window.bindPaperSwipe(mobile, step => show(index + step, true));
    root.classList.add('balance-sheets');
    history.scrollRestoration = 'manual';

    function fit() {
      // A pinch magnifies the fitted sheet; it must not fit it again.
      if (window.paperView.zoomed && root.style.getPropertyValue('--sheet-scale')) return;
      const sideways = portrait.matches;
      const width = root.clientWidth;
      const height = window.paperView.height;
      const naturalWidth = sideways ? 1080 : 1920;
      const naturalHeight = sideways ? 1920 : 1080;
      const scale = Math.min(width / naturalWidth, height / naturalHeight);
      const gutter = (sideways ? height - naturalHeight * scale : width - naturalWidth * scale) / 2;
      root.classList.toggle('sheet-sideways', sideways);
      root.classList.toggle('sheet-docked', gutter >= 52);
      root.classList.toggle('sheet-overlay', gutter < 1);
      if (gutter >= 1) hideNavigation();
      root.style.setProperty('--sheet-viewport-height', height + 'px');
      root.style.setProperty('--sheet-width', naturalWidth * scale + 'px');
      root.style.setProperty('--sheet-height', naturalHeight * scale + 'px');
      root.style.setProperty('--sheet-gutter', gutter + 'px');
      root.style.setProperty('--sheet-scale', scale);
    }

    function show(target, record = false) {
      index = Math.max(0, Math.min(sheets.length - 1, target));
      images.select(index);
      hosts.forEach((host, position) => host.toggleAttribute('data-current-sheet', position === index));
      previous.disabled = index === 0;
      next.disabled = index === sheets.length - 1;
      counter.value = (index + 1) + ' / ' + sheets.length;
      const hash = '#' + sheets[index].id;
      if (record && location.hash !== hash) history.pushState(null, '', hash);
      window.scrollTo(0, 0);
      if (nav.classList.contains('is-open')) revealNavigation();
    }

    function restore() {
      show(pages.indexFor(location.hash));
    }

    const close = () => details.close();

    reader.addEventListener('click', event => {
      const link = event.target.closest('a[href^="#"]');
      if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
        const target = pages.indexFor(link.hash);
        if (target >= 0) {
          event.preventDefault();
          show(target, true);
          if (link.hash === '#contents') sheets[target].focus({preventScroll: true});
        }
      }
      const control = event.target.closest('[data-image], [data-detail]');
      if (!control) {
        const blank = event.target.matches('.bs-page, .bs-content, .toc-columns, .part-core, .part-nodes');
        if (blank && event.detail === 1 && !dialog.open && !isZoomed() && root.classList.contains('sheet-overlay')) {
          if (nav.classList.contains('is-open')) hideNavigation();
          else revealNavigation();
        }
        return;
      }
      hideNavigation();

      details.open(control);
    });

    document.getElementById('close-detail').addEventListener('click', close);
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      close();
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) close();
    });
    window.addEventListener('popstate', restore);
    window.addEventListener('hashchange', restore);
    window.addEventListener('resize', fit);
    window.visualViewport?.addEventListener('resize', () => {
      if (isZoomed()) hideNavigation();
    });
    fit();
    restore();
  }
}
