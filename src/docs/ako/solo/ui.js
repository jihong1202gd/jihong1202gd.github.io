export const $ = (id) => document.getElementById(id);
export const statusText = (s) => ($('loading-text').textContent = s);
export function fatal(err) {
  console.error('[load]', err.message, err.stack?.slice(0, 240));
  document.body.classList.add('failed');
  document.body.append($('loading'));
  $('loading').hidden = false;
  $('retry').hidden = false;
  statusText(
    '장면을 열지 못했습니다. WebGL 2를 지원하는 최신 Chrome 또는 Edge에서 다시 열어 주세요.'
  );
}
