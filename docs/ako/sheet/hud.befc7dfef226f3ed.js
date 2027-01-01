import { traitsOf } from '/docs/ako/actions.c9deae948f76b599.js';
import { SwapPortraits } from '/docs/ako/swap-portraits.a5aedf3b5c601309.js';
import { clamp, ease } from '/docs/ako/geometry.63d07759aa15242c.js';

export const hudNeeds = {
  reads: ['$', 'asset', 'assign', 'attr', 'cutStrip', 'gameView', 'syncForte', 'ui'],
  writes: ['hasPairedIcons', 'prevRole'],
};

// The game HUD drawn over the picture.
export function createHud(sheet) {
  const portraits = new SwapPortraits(sheet.asset);
  const roleIcons = Array.from(
    sheet.gameView.querySelectorAll('.hud-action .hud-glyph-ako,.hud-action .hud-glyph-sanhua')
  );
  sheet.hasPairedIcons = false;
  sheet.prevRole = undefined;
  // Set up the existing overlay in the last few samples of a cinematic.
  // Its semantic state stays hidden and inert until the actual cue. Building
  // portrait masks and control layers must not block the return to combat.
  let hidePreview;
  function warmHud(hud, preparing) {
    if (!preparing) {
      hidePreview?.();
      hidePreview = undefined;
      return;
    }
    if (hidePreview || !CSS.supports('filter', 'opacity(0)')) return;
    const old = hud.style.cssText,
      inert = hud.inert;
    hud.inert = true;
    hud.style.setProperty('filter', 'opacity(0)', 'important');
    hud.style.setProperty('display', 'block', 'important');
    hidePreview = () => {
      hud.style.cssText = old;
      hud.inert = inert;
    };
  }
  function showHud({ state, pilotId: pilot, resources, time, route }) {
    // Have the exact visible image element request its pixels ahead of an
    // ordinary cut. No new image URL, second layout or pending control.
    if (sheet.ui.running && route.pageCuts && !route.cycleClips) {
      const at = time.cursorF + 8;
      const idx = route.cutTargets.findIndex((t) => t?.frame === at && t.mode === route.modeId);
      const img = idx >= 0 && sheet.cutStrip.children[idx]?.querySelector('img');
      if (img?.currentSrc) img.decode?.().catch(() => { });
    }
    if (traitsOf(sheet.ui.p.actionId).playsCycle && sheet.ui.mode.full) sheet.syncForte(state);
    const { swapped, p } = state;
    const portr = sheet.$('hudSwapPortrait'),
      subject = { ako: '아코', sanhua: '산화', verina: '벨리나' }[pilot],
      standby = swapped ? '아코' : '산화';
    const member = swapped ? 'ako' : 'sanhua';
    if (portr.dataset.member !== member) {
      portr.dataset.member = member;
      portr.alt = '교대 대기 ' + standby;
      portraits.show(portr, swapped);
    }
    const touch = clamp((state.swapAge + 1) / 8),
      show = state.swapAge >= 0 && state.swapAge < 7 && !traitsOf(sheet.ui.p.actionId).leavesField;
    const slot = sheet.$('hudSwapSlot');
    if (show || slot.dataset.touch === '1') {
      slot.style.setProperty('--touch-scale', 1 + 0.56 * ease(touch));
      slot.style.setProperty('--touch-opacity', show ? 1 - touch * touch : 0);
      slot.dataset.touch = show ? '1' : '0';
    }
    // The pilot can change four samples after a full cycle starts. Keep
    // both sets of action glyphs in one grid cell, using visibility rather
    // than rebuilding the button layouts on the handover.
    const retain = sheet.ui.running && sheet.ui.mode.full && traitsOf(sheet.ui.p.actionId).playsCycle;
    if (retain !== sheet.hasPairedIcons) {
      for (const icon of roleIcons) {
        icon.style.gridArea = retain ? '1 / 1' : '';
        icon.style.display = retain ? 'block' : '';
        if (!retain) icon.style.visibility = '';
      }
      sheet.hasPairedIcons = retain;
      sheet.prevRole = undefined;
    }
    if (retain && sheet.prevRole !== pilot) {
      for (const icon of roleIcons)
        icon.style.visibility =
          icon.classList.contains('hud-glyph-sanhua') === (pilot === 'sanhua')
            ? 'visible'
            : 'hidden';
      sheet.prevRole = pilot;
    }
    sheet.assign(sheet.gameView.dataset, 'actor', pilot);
    const supportPortrait = sheet.$('supportPortrait');
    if (supportPortrait) {
      const src = sheet.asset(
        pilot === 'verina' ? 'assets/portraits/sanhua.webp' : 'assets/portraits/verina.webp'
      );
      if (supportPortrait.getAttribute('src') !== src) supportPortrait.src = src;
      sheet.assign(supportPortrait, 'alt', pilot === 'verina' ? '교대 대기 산화' : '교대 대기 벨리나');
    }
    const hud = sheet.$('mobileHud');
    const film = traitsOf(p.actionId).isCutscene && !state.done;
    // Hidden HUD sprites can lose their decoded backing during the cinematic.
    // Request fresh pixels before the authored end, without revealing a sprite
    // or delaying the transport. Reuse the same nodes and native image cache.
    if (film && sheet.ui.running && state.f === (state.motionEnd ?? sheet.ui.route.last) - 12) {
      for (const image of hud.querySelectorAll('img'))
        if (image.currentSrc) image.decode?.().catch(() => { });
    }
    sheet.assign(hud, 'hidden', film);
    warmHud(
      hud,
      film && sheet.ui.running && sheet.ui.mode.full && state.f >= (state.motionEnd ?? sheet.ui.route.last) - 9
    );
    const frozen = sheet.$('frozenLegend');
    sheet.assign(frozen, 'hidden', !traitsOf(p.actionId).isCutscene || !!state.done);
    sheet.assign(
      hud.dataset,
      'skillActive',
      String(String(traitsOf(p.actionId).firesBeam && !swapped && state.f < 41))
    );
    sheet.assign(hud.dataset, 'stance', String(String(traitsOf(p.actionId).switchesStance && state.f >= 20)));
    sheet.assign(hud.dataset, 'forte', String(String(resources.display)));
    sheet.assign(hud.dataset, 'akoForte', String(state.akoForte ?? ''));
    sheet.attr(hud, 'aria-label', '조작 중 ' + subject + ' · 교대 대기 ' + standby + ', 벨리나');
  }
  return { portraits, roleIcons, warmHud, showHud };
}
