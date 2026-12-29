const previewURLs = {"assets/conti/page-14/01-contempt-wait.png":"/docs/ako/conti/page-14/01-contempt-wait.view.c049d5f72304584d.webp","assets/conti/page-14/02-frightened-wait.png":"/docs/ako/conti/page-14/02-frightened-wait.view.6ae559138d4ece70.webp","assets/conti/page-15/01-recovery-cough.png":"/docs/ako/conti/page-15/01-recovery-cough.view.4013691b7812f08f.webp","assets/conti/page-15/02-recovery-smile.png":"/docs/ako/conti/page-15/02-recovery-smile.view.3b7e548ef0bdff04.webp","assets/conti/page-15/03-blink-envelopment.png":"/docs/ako/conti/page-15/03-blink-envelopment.view.ec2576ef888dc984.webp","assets/conti/page-15/04-blink-rupture.png":"/docs/ako/conti/page-15/04-blink-rupture.view.554b8c39c0af991e.webp","assets/conti/page-16/01-expiry-frustration.png":"/docs/ako/conti/page-16/01-expiry-frustration.view.536b3b3a37e10b5f.webp","assets/conti/page-16/02-expiry-relief.png":"/docs/ako/conti/page-16/02-expiry-relief.view.9ee39fc5d04750e5.webp","assets/conti/page-18/page-18-cut-01.png":"/docs/ako/conti/page-18/page-18-cut-01.view.34d843dc7d267fb2.webp","assets/conti/page-18/page-18-cut-02.png":"/docs/ako/conti/page-18/page-18-cut-02.view.e4501237d577cc1c.webp","assets/conti/page-18/page-18-cut-03.png":"/docs/ako/conti/page-18/page-18-cut-03.view.128873cf7a4e9372.webp","assets/conti/page-18/page-18-cut-04.png":"/docs/ako/conti/page-18/page-18-cut-04.view.9df77739a5272bb1.webp","assets/conti/page-18/page-18-cut-05.png":"/docs/ako/conti/page-18/page-18-cut-05.view.0cdc3f8d54264905.webp","assets/conti/page-19-cut-01.png":"/docs/ako/conti/page-19/page-19-cut-01.view.8433edf158611987.webp","assets/conti/page-19-cut-02.png":"/docs/ako/conti/page-19/page-19-cut-02.view.febd5f2531d11fd7.webp","assets/conti/page-19-cut-03.png":"/docs/ako/conti/page-19/page-19-cut-03.view.05d5eabc2e38cfbd.webp","assets/conti/page-19-cut-04.png":"/docs/ako/conti/page-19/page-19-cut-04.view.4296663e25c0bc9a.webp","assets/conti/page-20/page-20-cut-01.png":"/docs/ako/conti/page-20/page-20-cut-01.view.3942d7b72f0c1bb6.webp","assets/conti/page-20/page-20-cut-02.png":"/docs/ako/conti/page-20/page-20-cut-02.view.54d5bd823efb920b.webp","assets/conti/page-20/page-20-cut-03.png":"/docs/ako/conti/page-20/page-20-cut-03.view.1ca1d4cc019bc44a.webp","assets/conti/page-21/page-21-cut-01-bloodsword-forming-square-v1.png":"/docs/ako/conti/page-21/page-21-cut-01-bloodsword-forming-square-v1.view.4837995cbabe2934.webp","assets/conti/page-21/page-21-cut-02-recoil-effects-square-v2.png":"/docs/ako/conti/page-21/page-21-cut-02-recoil-effects-square-v2.view.56eaa330ddcd0f37.webp","assets/conti/page-21/page-21-cut-03.png":"/docs/ako/conti/page-21/page-21-cut-03.view.acb621e7516b48b8.webp","assets/conti/page-21/page-21-cut-04.png":"/docs/ako/conti/page-21/page-21-cut-04.view.f8145ac3cb3e1600.webp","assets/conti/page-21/page-21-cut-05.png":"/docs/ako/conti/page-21/page-21-cut-05.view.fe15a1918a314ed3.webp","assets/conti/page-22/page-22-cut-01.png":"/docs/ako/conti/page-22/page-22-cut-01.view.91a9f201defa46ab.webp","assets/conti/page-22/page-22-cut-02-sword-gathering-v4.png":"/docs/ako/conti/page-22/page-22-cut-02-sword-gathering-v4.view.e614a9fb6d58c8fd.webp","assets/conti/page-22/page-22-cut-03.png":"/docs/ako/conti/page-22/page-22-cut-03.view.fda72fc786ce32a8.webp","assets/conti/page-22/page-22-cut-04.png":"/docs/ako/conti/page-22/page-22-cut-04.view.1fa2335ad2f7d916.webp","assets/conti/page-22/page-22-cut-05.png":"/docs/ako/conti/page-22/page-22-cut-05.view.1617ecac8eb1d216.webp","assets/conti/page-23/page-23-cut-01.png":"/docs/ako/conti/page-23/page-23-cut-01.view.f98b0eb1d35d8a3d.webp","assets/conti/page-23/page-23-cut-02.png":"/docs/ako/conti/page-23/page-23-cut-02.view.f022e189bfc2590b.webp","assets/conti/page-23/page-23-cut-03.png":"/docs/ako/conti/page-23/page-23-cut-03.view.fa810100cd5877cd.webp","assets/conti/page-23/page-23-cut-04.png":"/docs/ako/conti/page-23/page-23-cut-04.view.5f73f12a40c56afe.webp","assets/conti/page-23/page-23-cut-05.png":"/docs/ako/conti/page-23/page-23-cut-05.view.7e62a2bddf680446.webp","assets/conti/page-24/page-24-cut-01.png":"/docs/ako/conti/page-24/page-24-cut-01.view.930d817af1bedf56.webp","assets/conti/page-24/page-24-cut-02.png":"/docs/ako/conti/page-24/page-24-cut-02.view.030b9108207d2bf2.webp","assets/conti/page-24/page-24-cut-03.png":"/docs/ako/conti/page-24/page-24-cut-03.view.651df19d8f9ce308.webp","assets/conti/page-24/page-24-cut-04.png":"/docs/ako/conti/page-24/page-24-cut-04.view.791ab070a4ce050a.webp","assets/conti/page-24/page-24-cut-05.png":"/docs/ako/conti/page-24/page-24-cut-05.view.3e13416e175863ba.webp","assets/conti/page-25/page-25-cut-01.png":"/docs/ako/conti/page-25/page-25-cut-01.view.7d02682e713778cb.webp","assets/conti/page-25/page-25-cut-02.png":"/docs/ako/conti/page-25/page-25-cut-02.view.0bdc6dfff71d1f42.webp","assets/conti/page-25/page-25-cut-03.png":"/docs/ako/conti/page-25/page-25-cut-03.view.ed6490cf7171eb8f.webp","assets/conti/page-25/page-25-cut-04.png":"/docs/ako/conti/page-25/page-25-cut-04.view.f08f53a0406a8dee.webp","assets/conti/page-25/page-25-cut-05.png":"/docs/ako/conti/page-25/page-25-cut-05.view.ca0311ea28d08e59.webp","assets/conti/page-25/page-25-cut-06.png":"/docs/ako/conti/page-25/page-25-cut-06.view.45bfb741df89add1.webp","assets/conti/page-26/page-26-cut-01.png":"/docs/ako/conti/page-26/page-26-cut-01.view.9d6cea4dea0fd358.webp","assets/conti/page-26/page-26-cut-02.png":"/docs/ako/conti/page-26/page-26-cut-02.view.33280116deefe4ac.webp","assets/conti/page-26/page-26-cut-03.png":"/docs/ako/conti/page-26/page-26-cut-03.view.a38f606675a949a0.webp","assets/conti/page-26/page-26-cut-04.png":"/docs/ako/conti/page-26/page-26-cut-04.view.073188e56d311d9f.webp","assets/conti/page-27/page-27-cut-01.png":"/docs/ako/conti/page-27/page-27-cut-01.view.0cdac90f1220452f.webp","assets/conti/page-27/page-27-cut-02.png":"/docs/ako/conti/page-27/page-27-cut-02.view.37cd399579492796.webp","assets/conti/page-27/page-27-cut-03.png":"/docs/ako/conti/page-27/page-27-cut-03.view.345908702855d283.webp","assets/conti/page-27/page-27-cut-04.png":"/docs/ako/conti/page-27/page-27-cut-04.view.988d077660cdc25f.webp","assets/conti/page-27/page-27-cut-05.png":"/docs/ako/conti/page-27/page-27-cut-05.view.f40f24acf1208ed5.webp","assets/conti/page-27/page-27-cut-06.png":"/docs/ako/conti/page-27/page-27-cut-06.view.1a7bf0d9a1548122.webp","assets/conti/page-28/page-28-cut-01.png":"/docs/ako/conti/page-28/page-28-cut-01.view.b2e348c0cd30f285.webp","assets/conti/page-28/page-28-cut-02.png":"/docs/ako/conti/page-28/page-28-cut-02.view.e8835eb0db94216c.webp","assets/conti/page-28/page-28-cut-03.png":"/docs/ako/conti/page-28/page-28-cut-03.view.8c52718930ff0a7f.webp","assets/conti/page-28/page-28-cut-04.png":"/docs/ako/conti/page-28/page-28-cut-04.view.159179fbdf68110c.webp","assets/conti/page-28/page-28-cut-05.png":"/docs/ako/conti/page-28/page-28-cut-05.view.a42c7ae72c997da4.webp","assets/conti/page-28/page-28-cut-06.png":"/docs/ako/conti/page-28/page-28-cut-06.view.697036a7066fe33d.webp","assets/conti/page-29/page-29-cut-01-wink-heart-v5.png":"/docs/ako/conti/page-29/page-29-cut-01-wink-heart-v5.view.7ce8ca03ae0a4d09.webp","assets/conti/page-29/page-29-cut-02-grab-effects-v2.png":"/docs/ako/conti/page-29/page-29-cut-02-grab-effects-v2.view.bafb3c2269e29990.webp","assets/conti/page-29/page-29-cut-03-spin-overflow-v6.png":"/docs/ako/conti/page-29/page-29-cut-03-spin-overflow-v6.view.696f4a61786a6fc0.webp","assets/conti/page-29/page-29-cut-04-transformation-aura-v2.png":"/docs/ako/conti/page-29/page-29-cut-04-transformation-aura-v2.view.e9a95422168fac19.webp","assets/conti/page-30/page30-cut01-v-claw-feline-aura-effects-v5.png":"/docs/ako/conti/page-30/page30-cut01-v-claw-feline-aura-effects-v5.view.9aad5b7f424e64b8.webp","assets/conti/page-30/page30-cut02-claw-swipes-v30.png":"/docs/ako/conti/page-30/page30-cut02-claw-swipes-v30.view.7ae29457b55dc129.webp","assets/conti/page-30/page30-cut03-sleeve-thorn-vines-binding-boulder-v19.png":"/docs/ako/conti/page-30/page30-cut03-sleeve-thorn-vines-binding-boulder-v19.view.29fa98e9f6805a2a.webp","assets/conti/page-30/page30-cut04-ground-surrounding-effects-v65.png":"/docs/ako/conti/page-30/page30-cut04-ground-surrounding-effects-v65.view.7b9fd7637812641d.webp","assets/conti/page-31/page31-cut01-spiral-intake-noise-clean-v13.png":"/docs/ako/conti/page-31/page31-cut01-spiral-intake-noise-clean-v13.view.ba99125224388315.webp","assets/conti/page-31/page31-cut02-character-crimson-mist-under-existing-attack-v9.png":"/docs/ako/conti/page-31/page31-cut02-character-crimson-mist-under-existing-attack-v9.view.f3398837e85cf239.webp","assets/conti/page-31/page31-cut03-creeping-blood-pool-selected-v4.png":"/docs/ako/conti/page-31/page31-cut03-creeping-blood-pool-selected-v4.view.f3d91b1b3514f07c.webp","assets/conti/page-31/page31-cut04-thicker-floor-link-v4.png":"/docs/ako/conti/page-31/page31-cut04-thicker-floor-link-v4.view.b63a86cc7ccbb5ab.webp","assets/conti/page-32/page32-cut01-even-crimson-mist-v5.png":"/docs/ako/conti/page-32/page32-cut01-even-crimson-mist-v5.view.1910a3e075be85dc.webp","assets/conti/page-32/page32-cut02-light-crimson-mist-v7.png":"/docs/ako/conti/page-32/page32-cut02-light-crimson-mist-v7.view.1b4e00cff0fbfa1c.webp","assets/conti/page-32/page32-cut03-single-blood-rose-selected-v5.png":"/docs/ako/conti/page-32/page32-cut03-single-blood-rose-selected-v5.view.94c6a0490c70a8ef.webp","assets/conti/page-33/page33-cut01-diffuse-mist-selected-v5.png":"/docs/ako/conti/page-33/page33-cut01-diffuse-mist-selected-v5.view.3bb837eead08caab.webp","assets/conti/page-33/page33-cut02-light-mist-selected-v4.png":"/docs/ako/conti/page-33/page33-cut02-light-mist-selected-v4.view.cbef327c43b9f308.webp","assets/conti/page-33/page33-cut03-body-overlap-tornado-selected-v8.png":"/docs/ako/conti/page-33/page33-cut03-body-overlap-tornado-selected-v8.view.888d8d932da59c86.webp","assets/conti/page-33/page33-cut04-irregular-pool-selected-v5.png":"/docs/ako/conti/page-33/page33-cut04-irregular-pool-selected-v5.view.019f008e2223b4ed.webp","assets/conti/page-33/page33-cut05-deep-bow-light-fade-v4.png":"/docs/ako/conti/page-33/page33-cut05-deep-bow-light-fade-v4.view.7bda0a2c99638159.webp"};
// Only the active sheet has a decode window. Reuse the browser image
// resource, keep the zoom URL separate and never attach cache nodes to the DOM.
export class StoryboardBuffer {
  #images = new Map();
  #cuts = [];
  #index;
  constructor(resolve) {
    this.resolve = resolve;
  }
  preview(path) {
    const url = this.resolve(path);
    if (path === 'assets/portraits/sanhua.webp')
      return new URL('/docs/ako/conti/sanhua.view.252e17e4be11ab37.webp', import.meta.url).href;
    return previewURLs[path] ? new URL(previewURLs[path], import.meta.url).href : url;
  }
  bind(image, path) {
    const full = this.resolve(path),
      src = this.preview(path);
    image.dataset.original = full;
    if (full !== src)
      image.addEventListener(
        'error',
        () => {
          image.src = full;
        },
        { once: true }
      );
    image.src = src;
  }
  select(route, tick) {
    this.release();
    this.#cuts = route.cycleClips?.map((clip) => clip.step) ?? route.pageCuts;
    const index = route.cutTargets.findLastIndex((t) => t && t.frame <= tick);
    this.move(index);
  }
  move(cut) {
    if (this.#index === cut || !this.#cuts.length) return;
    this.#index = cut;
    const wanted = new Set();
    for (let n = Math.max(cut, 0); n < this.#cuts.length && wanted.size < 4; n++) {
      const src = this.#cuts[n]?.image;
      if (src) wanted.add(this.preview(src));
    }
    for (const src of this.#images.keys()) if (!wanted.has(src)) this.#images.delete(src);
    for (const src of wanted) {
      if (this.#images.has(src)) continue;
      const image = new Image();
      image.decoding = 'async';
      image.src = src;
      this.#images.set(src, image);
      // The visible image still owns its native load/error behavior.
      image.decode?.().catch(() => this.#images.get(src) === image && this.#images.delete(src));
    }
  }
  release() {
    this.#index = undefined;
    this.#images.clear();
    this.#cuts = [];
  }
}
