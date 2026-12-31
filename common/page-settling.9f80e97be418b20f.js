// A long document opens on one page. The style sheet leaves the others out of
// the first layout, and they are laid out here one by one while the reader is
// not waiting, so opening the document never stops for all of them at once.
const waiting = [...document.querySelectorAll('.slide')];
const settle = (page) => (page.style.contentVisibility = 'visible');
const whenIdle = window.requestIdleCallback ?? ((run) => setTimeout(run, 24));

function next() {
  if (!waiting.length) return;
  // Pages close to the reader come first.
  const middle = innerHeight / 2;
  const away = (page) => Math.abs(page.getBoundingClientRect().top - middle);
  const nearest = waiting.reduce((best, page) => (away(page) < away(best) ? page : best));
  waiting.splice(waiting.indexOf(nearest), 1);
  settle(nearest);
  whenIdle(next, { timeout: 400 });
}
// Paper shows every page.
addEventListener('beforeprint', () => waiting.splice(0).forEach(settle));
if (document.readyState === 'complete') whenIdle(next);
else addEventListener('load', () => whenIdle(next), { once: true });

export {};
