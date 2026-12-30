import { renderSizing } from '/docs/ako/runtime/render-sizing.a2e254839f588cef.js';
// Keep each page's real heading, folio and navigation in the document.
// Construct its controls once, immediately before the existing reader mounts it.
function controls(name, page) {
  const source = document.getElementById(name);
  const fragment = document.importNode(source.content, true);
  for (const node of fragment.querySelectorAll('[id],[for],[aria-labelledby],[aria-controls]')) {
    for (const key of ['id', 'for', 'aria-labelledby', 'aria-controls']) {
      const value = node.getAttribute(key);
      if (value?.includes('visual-base-')) {
        node.setAttribute(key, value.replaceAll('visual-base-', 'visual-' + page + '-'));
      }
    }
  }
  return fragment;
}

export function populateSheet(slot) {
  if (slot.querySelector('[data-ako-ref="originalFramePins"]')) return;
  const { page, folio } = slot.dataset;
  const content = controls(folio === '08' ? 'ako-cycle-body' : 'ako-action-body', page);
  const diagram = content.querySelector('[data-ako-ref="diagram"]');
  const { w, h } = renderSizing.diagram();
  diagram.width = w;
  diagram.height = h;
  const dialogs = controls('ako-sheet-dialogs', page);
  if (folio === '15' || folio === '16' || folio === '17') {
    content.querySelector('[data-ako-ref="diagramZoom"]').before(controls('ako-blink-navigation', page));
  }
  if (folio === '15') {
    dialogs.querySelector('[data-ako-ref="specDialog"]').before(controls('ako-reading-guide', page));
  }
  slot.querySelector('.sheet-pending').replaceWith(content);
  slot.append(dialogs);
}
