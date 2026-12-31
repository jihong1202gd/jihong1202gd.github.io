(() => {
  'use strict';
  const reader = window.balanceReader;
  const isCaptureMode = new URLSearchParams(location.search).has('capture');
  const mobileReader = new BalanceMobileReader();
  if (!isCaptureMode) mobileReader.watchMode();
  if (!isCaptureMode && window.paperDevice.matches) {
    if (reader.claim('mobile')) mobileReader.start(reader);
  } else if (reader.claim('desktop')) {
    new BalanceDesktopReader().start(reader);
  }
})();
