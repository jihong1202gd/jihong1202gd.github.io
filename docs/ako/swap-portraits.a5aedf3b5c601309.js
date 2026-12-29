// A swapped portrait appears on a hit boundary. Prepare its original pixels
// outside playback and release the extra surface when its owning page closes.
export class SwapPortraits {
  #asset;
  #image;
  #pixels;
  #slot;
  #generation = 0;
  constructor(asset) {
    this.#asset = asset;
  }
  select(route) {
    if (!route?.read(route.last)?.swapped) {
      this.release();
      return;
    }
    if (this.#image) return;
    const generation = ++this.#generation;
    const image = (this.#image = new Image());
    image.decoding = 'async';
    image.src = this.#asset('assets/portraits/ako-portrait.png');
    image
      .decode()
      .then(() => {
        if (generation !== this.#generation) return;
        const pixels = document.createElement('canvas');
        // Preserve native pixels even at 4x document scale on a high-DPR phone.
        // The original is retained for zoom, print and renderer fallback.
        const size = Math.min(image.naturalWidth, Math.max(384, Math.ceil(132 * devicePixelRatio)));
        pixels.width = pixels.height = size;
        const ctx = pixels.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(image, 0, 0, size, size);
        pixels.setAttribute('aria-hidden', 'true');
        pixels.style.cssText =
          'display:block;width:100%;height:100%;object-fit:cover;border-radius:50%;pointer-events:none;position:absolute;left:0;top:0;will-change:transform';
        this.#pixels = pixels;
      })
      .catch(() => {
        if (generation === this.#generation) this.release();
      });
  }
  show(slot, swapped) {
    if (this.#slot === slot && !swapped) this.#detach();
    if (!swapped || !this.#pixels) {
      const url = this.#asset('assets/portraits/' + (swapped ? 'ako-portrait.png' : 'sanhua.webp'));
      if (slot.src !== url) slot.src = url;
      return;
    }
    if (this.#slot === slot) return;
    this.#detach();
    this.#slot = slot;
    slot.style.opacity = '0';
    slot.after(this.#pixels);
  }
  #detach() {
    if (!this.#slot) return;
    const target = this.#slot;
    target.style.removeProperty('opacity');
    this.#pixels?.remove();
    this.#slot = undefined;
  }
  release() {
    if (this.#slot && this.#slot.dataset.member === 'ako')
      this.#slot.src = this.#asset('assets/portraits/ako-portrait.png');
    this.#detach();
    ++this.#generation;
    if (this.#pixels) this.#pixels.width = this.#pixels.height = 1;
    this.#image = this.#pixels = undefined;
  }
}
