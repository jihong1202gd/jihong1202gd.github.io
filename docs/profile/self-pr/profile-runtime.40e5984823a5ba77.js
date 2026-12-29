(() => {
  'use strict';

  const profileRuntimeUrl = document.currentScript.src;
  const profileAssetUrl = path => new URL(path.replace(/^\//, ''), document.baseURI).href;
  let profileByteStore;

  function loadProfileByteStore() {
    return profileByteStore ??= import(
      new URL('/common/byte-store.d5644cbf355a58d0.js', profileRuntimeUrl)
    );
  }

  const profileRegistry = {"anchors":{"profile.v13-cover":"v13-cover","profile.v98-applicant-strengths":"v98-applicant-strengths","profile.v13-contents":"v13-contents","profile.v13-part1-cover":"v13-part1-cover","profile.v20-play-experience":"v20-play-experience","profile.v13-origin":"v13-origin","profile.v13-fandom-depth":"v13-fandom-depth","profile.v13-fandom-community":"v13-fandom-community","profile.v13-part2-cover":"v13-part2-cover","profile.v13-career-turn":"v13-career-turn","profile.v13-production":"v13-production","profile.v13-verification":"v13-verification","profile.v13-part3-cover":"v13-part3-cover","profile.v13-character-positioning":"v13-character-positioning","profile.v13-combat-cycle":"v13-combat-cycle","profile.v13-character-action":"v13-character-action","profile.v13-system-analysis":"v13-system-analysis","profile.v13-system-simulator":"v13-system-simulator","profile.v13-direction":"v13-direction"},"resources":{"/docs/profile/images/self-pr/mabinogi-heroes-lann.92d6f32683793216.png":{"kind":"original-image","path":"/docs/profile/images/self-pr/mabinogi-heroes-lann.92d6f32683793216.png","sha256":"92D6F3268379321671C78FDFC68D5127347C80EC1B431EAD9053307EE12276A6","useOn":["profile.v20-play-experience"]},"/docs/profile/game-posters/crimson-desert.509433cf3396545d.png":{"kind":"original-image","path":"/docs/profile/game-posters/crimson-desert.509433cf3396545d.png","sha256":"509433CF3396545D410BFAC423C8BDF55BFB20C43DFF0791E203BF52D616CA9B","useOn":["profile.v20-play-experience"]},"/docs/profile/game-posters/black-myth-wukong.66760f9c966c4ec3.png":{"kind":"original-image","path":"/docs/profile/game-posters/black-myth-wukong.66760f9c966c4ec3.png","sha256":"66760F9C966C4EC3FAB1E48CA6F8F7699C296A74302C5A387B94CF6D57F5C94C","useOn":["profile.v20-play-experience"]},"/docs/profile/game-posters/sd-gundam-capsule-fighter-user.eb0c2dabbbf1d96c.png":{"kind":"original-image","path":"/docs/profile/game-posters/sd-gundam-capsule-fighter-user.eb0c2dabbbf1d96c.png","sha256":"EB0C2DABBBF1D96C686808DB6A24FF8EE5F68AABBEC9ABD358ADC0B894B1579B","useOn":["profile.v20-play-experience"]},"/docs/profile/game-posters/overwatch.cbd79c1e522db770.jpg":{"kind":"original-image","path":"/docs/profile/game-posters/overwatch.cbd79c1e522db770.jpg","sha256":"CBD79C1E522DB77025640306D311216A495E23F03902D16493625B2BBD4C9834","useOn":["profile.v20-play-experience"]},"/docs/profile/game-posters/pubg.bb6dcbc2d4dce34d.jpg":{"kind":"original-image","path":"/docs/profile/game-posters/pubg.bb6dcbc2d4dce34d.jpg","sha256":"BB6DCBC2D4DCE34D4EEB790B907B66524B11D8077043CBA38D25512C9821F6C1","useOn":["profile.v20-play-experience"]},"/docs/profile/game-posters/blue-archive-vertical.267d960686f23131.jpg":{"kind":"original-image","path":"/docs/profile/game-posters/blue-archive-vertical.267d960686f23131.jpg","sha256":"267D960686F23131315DA050E5A233A4C55F64376B50B92B8FD041C241F0458B","useOn":["profile.v20-play-experience"]},"/docs/profile/game-posters/wuthering-waves.c26eb7726aac9dc3.webp":{"kind":"original-image","path":"/docs/profile/game-posters/wuthering-waves.c26eb7726aac9dc3.webp","sha256":"C26EB7726AAC9DC36EFC2DDE37AB2950E877664B2743FC7AA36C8E63B3B22F76","useOn":["profile.v20-play-experience"]},"/docs/profile/game-posters/fgo.f311131c6b74310d.jpg":{"kind":"original-image","path":"/docs/profile/game-posters/fgo.f311131c6b74310d.jpg","sha256":"F311131C6B74310D4C64C6F69EB1BACEE9459924A3C7BD8B61D2216955D27127","useOn":["profile.v20-play-experience"]},"/common/media/megumi-character-thumbnail.0ea56a53eeb30b2a.png":{"kind":"original-image","path":"/common/media/megumi-character-thumbnail.0ea56a53eeb30b2a.png","sha256":"0EA56A53EEB30B2A95086E9B6B3457B41537AD5921D6C1966452F8F3F5C8596D","useOn":["profile.v13-origin"]},"/docs/profile/images/self-pr/saekano-original-bluray-shelf.0bf891de84e1fbe2.jpg":{"kind":"original-image","path":"/docs/profile/images/self-pr/saekano-original-bluray-shelf.0bf891de84e1fbe2.jpg","sha256":"0BF891DE84E1FBE2BF84ECE0B0C3F69913317FEF71DD6ACDDC13FDFDE1F47032","useOn":["profile.v13-origin"]},"/docs/profile/images/self-pr/saekano-collection-display.d8c6d091f1f9a11b.jpg":{"kind":"original-image","path":"/docs/profile/images/self-pr/saekano-collection-display.d8c6d091f1f9a11b.jpg","sha256":"D8C6D091F1F9A11BB26B4762237A9EABCE393CDA1E8D7F404DE230D77D7402F7","useOn":["profile.v13-origin"]},"/docs/profile/images/self-pr/saekano-theater-poster-vertical.68686c7b7d93b3ef.jpg":{"kind":"original-image","path":"/docs/profile/images/self-pr/saekano-theater-poster-vertical.68686c7b7d93b3ef.jpg","sha256":"68686C7B7D93B3EF7B6EC7E6B54503B45590FEAA2FE9520CA9AEC50F74D3EDA2","useOn":["profile.v13-fandom-depth"]},"/docs/profile/images/self-pr/saekano-pilgrimage-hill.5ab08b3a40a8fcb7.jpg":{"kind":"original-image","path":"/docs/profile/images/self-pr/saekano-pilgrimage-hill.5ab08b3a40a8fcb7.jpg","sha256":"5AB08B3A40A8FCB75D59E141DCF65BEA700A453C7871E5DC251809DC0A1F7DFC","useOn":["profile.v13-fandom-depth"]},"/docs/profile/images/self-pr/saekano-pilgrimage-komeda.9963412f828eaf03.jpg":{"kind":"original-image","path":"/docs/profile/images/self-pr/saekano-pilgrimage-komeda.9963412f828eaf03.jpg","sha256":"9963412F828EAF03691AC49447FCD070CF5F53349F6C4C48F89B738EEDA69AAE","useOn":["profile.v13-fandom-depth"]},"/docs/profile/images/self-pr/saekano-pilgrimage-gusto.1771c4661dc3f9f7.jpg":{"kind":"original-image","path":"/docs/profile/images/self-pr/saekano-pilgrimage-gusto.1771c4661dc3f9f7.jpg","sha256":"1771C4661DC3F9F7CA0303DD4141B81747707073035DB516E0D088F2E8A6ECCD","useOn":["profile.v13-fandom-depth"]},"/docs/profile/images/self-pr/misaki-exhibition-tokyo.2fc1a319fb13822b.jpg":{"kind":"original-image","path":"/docs/profile/images/self-pr/misaki-exhibition-tokyo.2fc1a319fb13822b.jpg","sha256":"2FC1A319FB13822B2898C3662A6298D8E1EAA3232255B5616BF489352380DE4E","useOn":["profile.v13-fandom-community"]},"/docs/profile/images/self-pr/misaki-exhibition-osaka.c53e992cfe934ca8.jpg":{"kind":"original-image","path":"/docs/profile/images/self-pr/misaki-exhibition-osaka.c53e992cfe934ca8.jpg","sha256":"C53E992CFE934CA892B1320E8494DD3CB053D08DB69E71F7EE05135664D85A4C","useOn":["profile.v13-fandom-community"]},"/docs/profile/images/self-pr/megumi-birthday-party.93d350525431deb9.jpg":{"kind":"original-image","path":"/docs/profile/images/self-pr/megumi-birthday-party.93d350525431deb9.jpg","sha256":"93D350525431DEB9B40CB7B524315DD842F001B49E2A3AC6753A3759B700C273","useOn":["profile.v13-fandom-community"]},"/docs/profile/images/self-pr/developer-commentary.734cc1f791f5a89a.png":{"kind":"original-image","path":"/docs/profile/images/self-pr/developer-commentary.734cc1f791f5a89a.png","sha256":"734CC1F791F5A89A0E32F0D1340085FD1A2055DFDA0A5B979E77A71EC67A9CDD","useOn":["profile.v13-career-turn"]},"/docs/profile/images/self-pr/study-chainsawman-reze-analysis.e43253fe3a377433.png":{"kind":"original-image","path":"/docs/profile/images/self-pr/study-chainsawman-reze-analysis.e43253fe3a377433.png","sha256":"E43253FE3A3774338DD05FAAAD40F67BA1E9B389DA502372EF7ABB3C0AA3F19B","useOn":["profile.v13-verification"]},"/docs/profile/images/self-pr/study-character-template-elimination.2155c1cb0afc383a.png":{"kind":"original-image","path":"/docs/profile/images/self-pr/study-character-template-elimination.2155c1cb0afc383a.png","sha256":"2155C1CB0AFC383A55A1C4F6D7056B1D617452F95BA1F042549A6781C346F531","useOn":["profile.v13-verification"]},"/docs/profile/images/self-pr/seminar-behavioral-psychology.fca46fb2400fc623.png":{"kind":"original-image","path":"/docs/profile/images/self-pr/seminar-behavioral-psychology.fca46fb2400fc623.png","sha256":"FCA46FB2400FC6239B61CA8FBF3B6254420C43FD0ED701A4ECF13C2F7EFC1E28","useOn":["profile.v13-verification"]},"/docs/profile/images/self-pr/portfolio-ako-positioning-pr-portrait.3c2549b10ae7be8f.png":{"kind":"original-image","path":"/docs/profile/images/self-pr/portfolio-ako-positioning-pr-portrait.3c2549b10ae7be8f.png","sha256":"3C2549B10AE7BE8F5AC98BF502E839A37F677868B902432654167A6CD3DF08E4","useOn":["profile.v13-character-positioning"]},"/docs/profile/images/self-pr/portfolio-ako-cycle-loop-pr-portrait.1701e20304190319.png":{"kind":"original-image","path":"/docs/profile/images/self-pr/portfolio-ako-cycle-loop-pr-portrait.1701e20304190319.png","sha256":"1701E20304190319C2327CE81513B3A0158B50CC715286B8DEB00F8FFEAD3F0B","useOn":["profile.v13-combat-cycle"]},"/common/media/ako-blood-blink-wait-a.322e1a8d98a2c82f.png":{"kind":"original-image","path":"/common/media/ako-blood-blink-wait-a.322e1a8d98a2c82f.png","sha256":"322E1A8D98A2C82F8E008631570C94A7074A68608B3DCA0DA72472CDB44E5020","useOn":["profile.v13-character-action"]},"/common/media/ako-blood-blink-wait-b.1257101cacaef3a4.png":{"kind":"original-image","path":"/common/media/ako-blood-blink-wait-b.1257101cacaef3a4.png","sha256":"1257101CACAEF3A4DAABCCB0D150D4120B39044F1F382310B1595F03D9481C0B","useOn":["profile.v13-character-action"]},"/common/media/ako-attack5-last-strike.ce2528d3f2241e3d.png":{"kind":"original-image","path":"/common/media/ako-attack5-last-strike.ce2528d3f2241e3d.png","sha256":"CE2528D3F2241E3DD770BBBF37ECCFD062AA409C3F9CE61E319131DB9232198B","useOn":["profile.v13-character-action"]},"/common/media/ako-attack5-followup-acting.14e9dd3c6dd00090.png":{"kind":"original-image","path":"/common/media/ako-attack5-followup-acting.14e9dd3c6dd00090.png","sha256":"14E9DD3C6DD00090DF26368A715044351638BF61FB6371A197F64082F38BE391","useOn":["profile.v13-character-action"]},"/docs/profile/images/self-pr/portfolio-system-origin-crop.56103d9b2f5624a7.png":{"kind":"original-image","path":"/docs/profile/images/self-pr/portfolio-system-origin-crop.56103d9b2f5624a7.png","sha256":"56103D9B2F5624A70D7E2C190F141A260517BA1EAA9ABD0CC88470E95D4DA8BD","useOn":["profile.v13-system-analysis"]},"/docs/profile/images/self-pr/portfolio-system-simulator-crop.a94dd15d7bb6f2f1.png":{"kind":"original-image","path":"/docs/profile/images/self-pr/portfolio-system-simulator-crop.a94dd15d7bb6f2f1.png","sha256":"A94DD15D7BB6F2F1CC5A7E60E6222FDF3D3C41675876FC838FA318FE480A516C","useOn":["profile.v13-system-simulator"]}}};

  function adjustScale() {
    if (window.prMobileActive?.() && !window.matchMedia('print').matches) return;

    const pages = document.querySelectorAll('.page');
    if (window.matchMedia('print').matches) {
      pages.forEach(page => {
        page.style.removeProperty('transform');
        page.style.removeProperty('transform-origin');
        page.style.removeProperty('margin-bottom');
      });
      return;
    }

    const widthScale = window.innerWidth / 1960;
    const heightScale = window.innerHeight / 1100;
    const scale = window.portfolioReaderViewport?.().scale ?? Math.min(widthScale, heightScale, 1);
    pages.forEach(page => {
      page.style.transform = 'scale(' + scale + ')';
      page.style.transformOrigin = 'top center';
      page.style.marginBottom = '-' + (1080 - 1080 * scale) + 'px';
    });
  }

  window.addEventListener('resize', adjustScale);
  window.addEventListener('load', adjustScale);
  window.matchMedia('print').addEventListener('change', adjustScale);
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    adjustScale();
  }
  window.adjustScale = adjustScale;

  // A wheel gesture advances one visible PR page. Its inertia stays on that page.
  function bindWheelNavigation() {
    const gestureGapMs = 180;
    const thresholdPx = 30;
    let lastWheelAt = -Infinity;
    let direction = 0;
    let accumulatedPx = 0;
    let hasTurnedPage = false;
    let destination = null;
    let destinationExpiresAt = 0;
    let overlayWheelUntil = -Infinity;

    function suppressOverlayInertia(event) {
      if (event.ctrlKey || event.metaKey) return;
      const now = performance.now();
      if (document.querySelector('.origin-lightbox-v86[open]')) {
        overlayWheelUntil = now + gestureGapMs;
        return;
      }
      if (now < overlayWheelUntil) {
        overlayWheelUntil = now + gestureGapMs;
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }

    function resetNavigation() {
      destination = null;
      lastWheelAt = -Infinity;
      hasTurnedPage = false;
      accumulatedPx = 0;
      direction = 0;
    }

    function shouldScrollNatively(target) {
      if (document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]')) return true;
      if (!(target instanceof Element)) return false;
      if (target.closest('input, textarea, select, [contenteditable="true"]')) return true;

      for (let node = target; node && node !== document.body; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (/^(auto|scroll)$/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 2) {
          return true;
        }
      }
      return false;
    }

    function getPageTop(height) {
      return window.portfolioReaderPageTop?.(height) ?? Math.max(0, (window.innerHeight - height) / 2);
    }

    function findNearestPageIndex(pages) {
      let nearestDistance = Infinity;
      let nearestIndex = -1;
      pages.forEach((page, index) => {
        const rect = page.getBoundingClientRect();
        const distance = Math.abs(rect.top - getPageTop(rect.height));
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestIndex = index;
        }
      });
      return nearestIndex;
    }

    function turnPageOnWheel(event) {
      if (
        window.prMobileActive?.() || event.defaultPrevented || event.ctrlKey ||
        event.metaKey || window.matchMedia('print').matches
      ) return;
      if (
        !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY) ||
        shouldScrollNatively(event.target)
      ) return;

      const pages = [...document.querySelectorAll('main .page')].filter(
        page => page.getClientRects().length && getComputedStyle(page).visibility !== 'hidden'
      );
      if (pages.length < 2) return;
      event.preventDefault();

      const now = performance.now();
      const nextDirection = Math.sign(event.deltaY);
      if (now - lastWheelAt > gestureGapMs) {
        hasTurnedPage = false;
        accumulatedPx = 0;
        direction = nextDirection;
      }
      lastWheelAt = now;
      if (hasTurnedPage) return;
      if (direction !== nextDirection) {
        accumulatedPx = 0;
        direction = nextDirection;
      }
      const unitPx = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
      accumulatedPx += Math.abs(event.deltaY) * unitPx;
      if (accumulatedPx < thresholdPx) return;
      hasTurnedPage = true;

      let pageIndex = destination && now < destinationExpiresAt ? pages.indexOf(destination) : -1;
      if (pageIndex < 0) pageIndex = findNearestPageIndex(pages);
      const nextIndex = Math.max(0, Math.min(pages.length - 1, pageIndex + direction));
      if (nextIndex === pageIndex) return;

      destination = pages[nextIndex];
      destinationExpiresAt = now + 700;
      const rect = destination.getBoundingClientRect();
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const top = Math.max(0, Math.min(maxScroll, window.scrollY + rect.top - getPageTop(rect.height)));
      window.scrollTo({
        top,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    }

    window.addEventListener('wheel', suppressOverlayInertia, { capture: true, passive: false });
    window.addEventListener('wheel', turnPageOnWheel, { passive: false });

    // A clicked anchor, keyboard action, or scrollbar drag establishes a new reading position.
    document.addEventListener('pointerdown', resetNavigation);
    document.addEventListener('keydown', resetNavigation);
    window.addEventListener('hashchange', resetNavigation);
    window.addEventListener('resize', resetNavigation);
  }

  bindWheelNavigation();

  class OriginalImages {
    #ready = new Map();
    #triggers = new Map();
    #attempts = new Map();
    #active = null;
    #visible = new Set();
    #retryTimer;
    #priority = null;

    constructor(registry, pages) {
      this.preview = document.getElementById('origin-hover-preview-v86');
      this.dialog = document.getElementById('origin-lightbox-v86');
      if (!this.preview || !this.dialog) return;
      this.resources = registry.resources;
      this.pages = pages;
      for (const button of document.querySelectorAll('main.v13-main > .page [data-origin-image]')) {
        const path = button.dataset.originImage;
        if (!this.resources[path]) continue;
        if (!this.#triggers.has(path)) this.#triggers.set(path, []);
        this.#triggers.get(path).push(button);
        button.setAttribute('aria-disabled', 'true');
        button.addEventListener('click', () => {
          this.hidePreview();
          if (!this.#ready.has(path)) {
            this.prioritizeImage(path);
            return;
          }
          this.lastTrigger = button;
          this.fillImageBox(this.dialog, button);
          if (!this.dialog.open) this.dialog.showModal();
        });
        for (const name of ['mouseenter', 'focus']) {
          button.addEventListener(name, () => this.schedulePreview(button));
        }
        for (const name of ['mouseleave', 'blur']) {
          button.addEventListener(name, () => this.hidePreview());
        }
      }
      this.dialog.querySelector('button').addEventListener('click', () => this.dialog.close());
      this.dialog.addEventListener('click', event => {
        if (event.target === this.dialog) this.dialog.close();
      });
      this.dialog.addEventListener('close', () => {
        this.lastTrigger?.focus();
        this.hidePreview();
      });
      window.addEventListener('wheel', () => this.hidePreview(), { passive: true });
      window.addEventListener('online', () => {
        this.#attempts.clear();
        this.prepare();
      });
      document.addEventListener('visibilitychange', () => this.prepare());
      const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          const page = this.pages.get(entry.target.id);
          if (entry.isIntersecting) this.#visible.add(page);
          else this.#visible.delete(page);
        }
        if (!this.#visible.has(this.getPageForImage(this.#priority))) this.#priority = null;
        this.prepare();
      }, { rootMargin: '120px 0px' });
      for (const anchor of pages.keys()) observer.observe(document.getElementById(anchor));
    }

    getPageForImage(path) {
      const trigger = this.#triggers.get(path)?.[0];
      return this.pages.get(trigger?.closest('main.v13-main > .page')?.id);
    }

    prioritizeImage(path) {
      this.#priority = path;
      this.prepare();
    }

    fillImageBox(box, button) {
      const caption = button.dataset.originCaption || button.getAttribute('aria-label') || '';
      const image = box.querySelector('img');
      image.src = this.#ready.get(button.dataset.originImage);
      image.alt = caption;
      box.querySelector('figcaption').textContent = caption;
    }

    schedulePreview(button) {
      this.hidePreview();
      const path = button.dataset.originImage;
      if (!this.#ready.has(path)) {
        this.prioritizeImage(path);
        return;
      }
      this.previewTimer = setTimeout(() => {
        if (this.dialog.open) return;
        this.fillImageBox(this.preview, button);
        this.preview.hidden = false;
        this.preview.setAttribute('aria-hidden', 'false');
      }, 180);
    }

    hidePreview() {
      clearTimeout(this.previewTimer);
      this.preview.hidden = true;
      this.preview.setAttribute('aria-hidden', 'true');
    }

    async prepare() {
      clearTimeout(this.#retryTimer);
      if (this.#active || document.hidden || matchMedia('print').matches) return;
      const candidates = Object.entries(this.resources)
        .filter(([path, entry]) =>
          this.#triggers.has(path) &&
          !this.#ready.has(path) &&
          (path === this.#priority || entry.useOn.some(page => this.#visible.has(page)))
        )
        .map(([path]) => path);
      const priority = this.#priority;
      if (priority && candidates.includes(priority)) {
        candidates.splice(candidates.indexOf(priority), 1);
        candidates.unshift(priority);
      }
      const now = Date.now();
      const nextPath = candidates.find(path => (this.#attempts.get(path)?.retryAt ?? 0) <= now);
      if (!nextPath) {
        if (candidates.length) {
          const retryAt = Math.min(...candidates.map(path => this.#attempts.get(path).retryAt));
          this.#retryTimer = setTimeout(() => this.prepare(), Math.max(0, retryAt - now));
        }
        return;
      }

      this.#active = nextPath;
      try {
        const imageUrl = await this.decode(nextPath);
        this.#ready.set(nextPath, imageUrl);
        this.#attempts.delete(nextPath);
        for (const button of this.#triggers.get(nextPath)) {
          button.removeAttribute('aria-disabled');
          const thumbnail = button.querySelector('img');
          if (
            thumbnail?.complete && !thumbnail.naturalWidth &&
            thumbnail.src === profileAssetUrl(nextPath)
          ) {
            thumbnail.src = imageUrl;
          }
        }
      } catch {
        const count = (this.#attempts.get(nextPath)?.count ?? 0) + 1;
        this.#attempts.set(nextPath, {
          count,
          retryAt: Date.now() + Math.min(30_000, 500 * 2 ** Math.min(count, 6)),
        });
      } finally {
        this.#active = null;
        this.prepare();
      }
    }

    async decode(path) {
      const image = new Image();
      let timeout;
      const source = profileAssetUrl(path);
      let loadedUrl = source;
      if (location.protocol !== 'file:') {
        const store = await loadProfileByteStore();
        if (!store.hasAsset(source)) throw new Error('Image is missing from the shared asset catalog');
        loadedUrl = URL.createObjectURL(await (await store.assetResponse(source)).blob());
      }
      image.src = loadedUrl;
      try {
        await Promise.race([
          image.decode(),
          new Promise((_, reject) => {
            timeout = setTimeout(() => reject(new Error('Image preparation timed out')), 8000);
          }),
        ]);
        return loadedUrl;
      } catch (error) {
        if (loadedUrl !== source) URL.revokeObjectURL(loadedUrl);
        throw error;
      } finally {
        clearTimeout(timeout);
        image.removeAttribute('src');
      }
    }
  }

  function bindOriginalImages() {
    const pages = [...document.querySelectorAll('main.v13-main > article.page')];
    const anchors = Object.entries(profileRegistry.anchors);
    const pageIdsByAnchor = new Map(anchors.map(([pageId, anchor]) => [anchor, pageId]));
    if (pages.length === anchors.length && pages.every(page => pageIdsByAnchor.has(page.id))) {
      new OriginalImages(profileRegistry, pageIdsByAnchor);
    }
  }

  bindOriginalImages();
})();
