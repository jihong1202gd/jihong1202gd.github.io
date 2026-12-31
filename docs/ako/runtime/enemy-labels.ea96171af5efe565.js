import { clamp } from '/docs/ako/geometry.eb39cfdfd1283f05.js';

export function makeLabels(canvas) {
  const layer = document.createElement('div');
  layer.className = 'combat-enemy-labels';
  layer.setAttribute('aria-hidden', 'true');
  canvas.after(layer);
  return layer;
}
export function placeLabels(layer, frame, widthPx, heightPx) {
  if (layer.hidden !== frame.hidden) layer.hidden = frame.hidden;
  const laidOut = [];
  const points = frame.points;
  while (layer.childElementCount > points.length) layer.lastElementChild.remove();

  // Apply text, visibility and style flags before reading label sizes.
  const markers = points.map(({ id, hit, past, contact, tag, onScreen }, index) => {
    let marker = layer.children[index];
    if (!marker) {
      marker = document.createElement('span');
      layer.append(marker);
    }
    const hitText = String(hit),
      pastText = String(past);
    if (marker.dataset.hit !== hitText) marker.dataset.hit = hitText;
    if (marker.dataset.past !== pastText) marker.dataset.past = pastText;
    const text = contact && (hit || past) ? id + (hit ? ' ✓' : ' ○') : id;
    if (marker.textContent !== text) marker.textContent = text;
    if (marker.hidden === onScreen) marker.hidden = !onScreen;
    return { marker, tag, onScreen };
  });
  const sizes = markers.map(({ marker, onScreen }) =>
    onScreen ? [marker.offsetWidth, marker.offsetHeight] : null
  );
  for (const [i, { marker, tag, onScreen }] of markers.entries()) {
    if (!onScreen) continue;
    const [width, height] = sizes[i];
    const center = clamp((0.5 + 0.5 * tag.x) * widthPx, width / 2 + 2, widthPx - width / 2 - 3);
    const base = clamp((0.5 - 0.5 * tag.y) * heightPx, height + 2, heightPx - 4);
    const overlaps = (y) =>
      laidOut.some(
        (other) =>
          Math.abs(other.x - center) < (other.w + width) / 2 + 2 &&
          y > other.y - other.h - 1 &&
          y - height < other.y + 1
      );
    const y = [0, -1, 1, -2, 2, -3, 3]
      .map((k) => base + k * (height + 2))
      .find((k) => k >= height + 2 && k < heightPx - 2 && !overlaps(k));
    if (y === undefined) {
      marker.hidden = true;
      continue;
    }
    laidOut.push({ x: center, y, w: width, h: height });
    const left = center + 'px',
      top = y + 'px';
    if (marker.style.left !== left) marker.style.left = left;
    if (marker.style.top !== top) marker.style.top = top;
  }
}
