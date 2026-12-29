(() => {
  'use strict';
  const panel = document.querySelector('.echo-info');
  const loadout = document.querySelector('.echo-loadout');
  const detail = document.querySelector('.echo-equipped-detail');
  const slotButtons = [...loadout.querySelectorAll('.echo-equipped-slot')];
  const primaryStats = [
    '크리티컬 피해 +44%',
    '응결 피해 보너스 +30%',
    '공격력 +30%',
    '공격력 +18%',
    '공격력 +18%'
  ];
  let activeButton = null;

  function closeDetail() {
    detail.hidden = true;
    activeButton = null;
    slotButtons.forEach(button => button.setAttribute('aria-pressed', 'false'));
  }
  function positionDetail() {
    if (detail.hidden || !activeButton) return;
    const host = detail.offsetParent;
    const hostBounds = host.getBoundingClientRect();
    const slotBounds = activeButton.getBoundingClientRect();
    const scaleX = hostBounds.width / host.clientWidth;
    const scaleY = hostBounds.height / host.clientHeight;
    const gap = 16,
      margin = 12;
    let left = (slotBounds.left - hostBounds.left) / scaleX - detail.offsetWidth - gap;
    let top =
      (slotBounds.top - hostBounds.top + slotBounds.height / 2) / scaleY - detail.offsetHeight / 2;
    left = Math.max(margin, Math.min(left, host.clientWidth - detail.offsetWidth - margin));
    top = Math.max(margin, Math.min(top, host.clientHeight - detail.offsetHeight - margin));
    detail.style.setProperty('--echo-detail-left', left + 'px');
    detail.style.setProperty('--echo-detail-top', top + 'px');
  }
  slotButtons.forEach((button, slotIndex) =>
    button.addEventListener('click', () => {
      const wasSelected = button.getAttribute('aria-pressed') === 'true';
      closeDetail();
      if (wasSelected) return;
      activeButton = button;
      button.setAttribute('aria-pressed', 'true');
      detail.querySelector('h3').textContent =
        slotIndex === 0 ? '메인 에코 · COST 4' : '장착 에코 · COST ' + button.dataset.cost;
      detail.querySelector('.echo-slot-primary').textContent =
        '주옵션 · ' + primaryStats[slotIndex];
      detail.querySelector('.echo-slot-passive').textContent =
        slotIndex === 0
          ? '메인 장착: 아코의 일반공격 피해 보너스 +25%'
          : '아코 전용 신규 세트 · 5세트 장착';
      detail.dataset.slot = String(slotIndex + 1);
      detail.hidden = false;
      positionDetail();
    })
  );
  document.addEventListener('click', event => {
    if (
      detail.hidden ||
      detail.contains(event.target) ||
      slotButtons.some(button => button.contains(event.target))
    )
      return;
    closeDetail();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeDetail();
  });
  window.addEventListener('resize', positionDetail);
  window.akoEchoUI = {
    select(isVisible) {
      panel.hidden = !isVisible;
      loadout.hidden = !isVisible;
      closeDetail();
      if (isVisible) panel.scrollTop = 0;
    }
  };
})();
