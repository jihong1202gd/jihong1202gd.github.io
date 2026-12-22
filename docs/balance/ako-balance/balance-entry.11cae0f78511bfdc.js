(() => {
  'use strict';
  const reader = window.balanceReader;
  const capture = new URLSearchParams(location.search).has('capture');
  const mobile = new BalanceMobileReader();
  if (!capture) mobile.watchMode();
  if (!capture && window.paperDevice.matches) {
    if (reader.claim('mobile')) mobile.start(reader);
  } else if (reader.claim('desktop')) {
    new BalanceDesktopReader().start(reader);
  }
})();
