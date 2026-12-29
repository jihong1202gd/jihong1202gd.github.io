(function bindContents() {
  if (!window.portfolioDocumentRoute) {
    addEventListener('portfolio-route-ready', bindContents, {once:true});
    return;
  }
  'use strict';
  const storageKey = 'jihong-portfolio-opened-v1';
  const routes = new Set(Object.keys(window.portfolioDocumentRoute.documents));
  const practiceKey = 'jihong-portfolio-practice-launched';
  const practice = document.querySelector('a.chapter-play');
  const rows = [...document.querySelectorAll('.contents li')].map(element => {
    const link = element.querySelector('a.chapter');
    const route = new URL(link.href).pathname.split('/').pop();
    const marker = document.createElement('span');
    marker.className = 'chapter-opened'; marker.hidden = true;
    marker.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.className = 'opened-label'; label.hidden = true;
    label.textContent = link === practice ? ' (실행한 전투 연습)' : ' (열어본 문서)';
    link.querySelector('.chapter-number').append(marker);
    link.append(label);
    return { element, link, route, marker, label };
  });
  function updateOpened() {
    let opened = [];
    let launched = false;
    try {
      launched = localStorage.getItem(practiceKey) === '1';
      const value = JSON.parse(localStorage.getItem(storageKey) || '[]');
      if (Array.isArray(value)) opened = value.filter(route => routes.has(route));
    } catch (_) {}
    for (const row of rows) {
      const seen = row.link === practice ? launched : opened.includes(row.route);
      row.element.dataset.opened = String(seen);
      row.marker.hidden = !seen; row.label.hidden = !seen;
      const number = row.link.querySelector('.chapter-number');
      if (seen) number.title = row.link === practice ? '실행한 전투 연습' : '열어본 문서';
      else number.removeAttribute('title');
    }
  }
  function launchPractice(event) {
    if (event.defaultPrevented || event.button > 1) return;
    window.dispatchEvent(new Event('portfolio-bgm-pause'));
    try { localStorage.setItem(practiceKey, '1'); } catch (_) {}
    updateOpened();
  }
  practice?.addEventListener('click', launchPractice);
  practice?.addEventListener('auxclick', launchPractice);
  updateOpened();
  addEventListener('storage', event => {
    if (event.key === storageKey || event.key === practiceKey || event.key === null) updateOpened();
  });
  addEventListener('pageshow', updateOpened);
  addEventListener('focus', updateOpened);

})();
