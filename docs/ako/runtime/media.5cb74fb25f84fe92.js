import { renderSizing } from '/docs/ako/runtime/render-sizing.a2e254839f588cef.js';
// In rotated paper mode, keep the native decoder but present frames through
// one 2D surface. There is no polling loop or second video download.
class InlineReference {
  constructor(video, signal) {
    this.video = video;
    this.page = video.closest('.slide');
    const sync = () => this.sync();
    const observer = new MutationObserver(sync);
    observer.observe(this.page, { attributes: true, attributeFilter: ['class'] });
    video.ownerDocument.addEventListener('visibilitychange', sync, { signal });
    signal.addEventListener(
      'abort',
      () => {
        observer.disconnect();
        this.stop();
      },
      { once: true }
    );
    this.sync();
  }
  sync() {
    if (this.video.ownerDocument.hidden || !this.page.classList.contains('paper-current')) {
      this.stop();
    } else if (!this.surface && !this.failed) {
      this.start();
    }
  }
  start() {
    const video = this.video;
    const surface = video.ownerDocument.createElement('canvas');
    const ctx = surface.getContext('2d', { alpha: false });
    if (!ctx) return;
    const fallback = () => {
      if (this.surface !== surface) return;
      this.failed = true;
      this.stop();
    };
    this.surface = surface;
    surface.className = 'paper-video-frame';
    surface.setAttribute('aria-hidden', 'true');
    surface.addEventListener('contextlost', fallback, { once: true });
    const paint = (now) => {
      if (this.surface !== surface) return;
      if (video.readyState >= 2 && video.videoWidth && video.videoHeight) {
        const { w, h } = renderSizing.fit(video.videoWidth, video.videoHeight);
        if (surface.width !== w || surface.height !== h) {
          surface.width = w;
          surface.height = h;
        }
        try {
          ctx.drawImage(video, 0, 0, w, h);
        } catch {
          return fallback();
        }
        if (surface.hidden) {
          // Hand off only when the very first decoded image is on the canvas.
          video.dataset.paperPreview = '';
          surface.hidden = false;
        }
        if (now !== undefined) clearTimeout(this.deadline);
      }
      if (now !== undefined) this.callback = video.requestVideoFrameCallback(paint);
    };
    surface.hidden = true;
    video.after(surface);
    // A decoded frame may already be available when returning to this page.
    // Draw it without waiting for a second presentation or adding a second loop.
    this.onFirst = () => {
      if (surface.hidden) paint();
    };
    video.addEventListener('loadeddata', this.onFirst, { once: true });
    this.onFirst();
    if (this.surface !== surface) return;
    this.callback = video.requestVideoFrameCallback(paint);
    // A browser may suppress frame callbacks for an inline preview. In that
    // case keep its native output, including any playback policy controls.
    this.deadline = setTimeout(fallback, 600);
  }
  stop() {
    if (!this.surface) return;
    this.video.removeEventListener('loadeddata', this.onFirst);
    if (this.callback !== undefined) this.video.cancelVideoFrameCallback(this.callback);
    this.callback = undefined;
    clearTimeout(this.deadline);
    delete this.video.dataset.paperPreview;
    this.surface.remove();
    this.surface.width = this.surface.height = 0;
    this.surface = null;
  }
}

// The paper's original static help and the storyboard's seek pins are distinct.
export class MediaController {
  constructor(doc, router, overlays) {
    this.doc = doc;
    this.router = router;
    this.overlays = overlays;
    this.life = new AbortController();
    this.unbind = [];
  }
  on(node, event, fn, options = {}) {
    node?.addEventListener(event, fn, { ...options, signal: this.life.signal });
  }
  mount() {
    const preview = this.doc.querySelector('.p3r3-p10-reference [data-profile-video] video');
    if (
      preview?.requestVideoFrameCallback &&
      preview.cancelVideoFrameCallback &&
      window.paperDevice?.matches
    ) {
      new InlineReference(preview, this.life.signal);
    }
    this.profile();
    this.detail();
    this.marker();
    this.help();
  }
  profile() {
    const box = this.doc.getElementById('profile-stigma-lightbox-v2');
    if (!box) return;
    const image = box.querySelector('img'),
      video = box.querySelector('video');
    const caption = box.querySelector('figcaption'),
      close = box.querySelector('.profile-stigma-close-v2');
    if (!image || !video || !caption) return;
    // The preview and the dialog have a single playback owner. Preserve
    // manual pauses on tab changes and resume only the still-visible source.
    const inline = this.doc.querySelector('[data-profile-video] video');
    let opener,
      isCovered = Boolean(inline),
      isBackground = false,
      isVisible = false;
    const sync = () => {
      if (inline) {
        if (box.open || !isVisible || this.doc.hidden) {
          if (!inline.paused || inline.autoplay) isCovered = true;
          inline.pause();
        } else if (isCovered) {
          isCovered = false;
          inline.play().catch(() => {});
        }
      }
      if (!box.open || this.doc.hidden) {
        if (box.open && !video.paused) isBackground = true;
        video.pause();
      } else if (isBackground) {
        isBackground = false;
        video.play().catch(() => {});
      }
    };
    if (inline) {
      const io = new IntersectionObserver((entries) => {
        isVisible = !!entries.at(-1)?.isIntersecting;
        sync();
      });
      io.observe(inline.closest('[data-profile-video]') || inline);
      this.life.signal.addEventListener(
        'abort',
        () => {
          io.disconnect();
          inline.pause();
        },
        { once: true }
      );
      this.on(inline, 'play', sync);
    }
    this.on(this.doc, 'visibilitychange', sync);
    this.on(this.doc.defaultView, 'pageshow', sync);
    this.on(video, 'play', sync);
    const stop = () => {
      if (!video.hasAttribute('src')) return;
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
    for (const trigger of this.doc.querySelectorAll('[data-profile-image],[data-profile-video]')) {
      this.on(trigger, 'click', () => {
        opener = trigger;
        const title = trigger.dataset.profileCaption || trigger.getAttribute('aria-label') || '';
        const movie = !!trigger.dataset.profileVideo;
        image.hidden = caption.hidden = movie;
        video.hidden = !movie;
        caption.textContent = title;
        box.setAttribute('aria-label', movie ? '참고 영상 확대 보기' : '레퍼런스 이미지 확대 보기');
        close?.setAttribute('aria-label', movie ? '확대 영상 닫기' : '확대 이미지 닫기');
        if (movie) {
          video.src = trigger.dataset.profileVideo;
          video.setAttribute('aria-label', title);
        } else {
          image.src = trigger.dataset.profileImage;
          image.alt = title;
        }
        box.showModal();
        sync();
        if (movie && !this.doc.hidden) video.play().catch(() => {});
      });
    }
    this.on(close, 'click', () => box.close());
    this.on(box, 'click', (e) => {
      if (e.target === box) box.close();
    });
    this.on(box, 'close', () => {
      stop();
      isBackground = false;
      sync();
      opener?.focus({ preventScroll: true });
    });
    this.life.signal.addEventListener('abort', stop, { once: true });
  }
  detail() {
    const box = this.doc.getElementById('blink-success-detail');
    if (!box) return;
    this.on(this.doc.querySelector('[data-blink-detail-open]'), 'click', () => box.showModal());
    this.on(box.querySelector('[data-blink-detail-close]'), 'click', () => box.close());
    this.on(box, 'click', (e) => {
      if (e.target !== box) return;
      const r = box.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        box.close();
    });
  }
  marker() {
    const overlay = this.doc.getElementById('markerPopupOverlay');
    const markers = this.doc.querySelectorAll('.timeline-marker');
    if (!overlay || !markers.length) return;
    const titleEl = overlay.querySelector('#markerPopupTitle');
    const descEl = overlay.querySelector('#markerPopupDesc');
    const close = () => {
      overlay.classList.remove('show');
      this.overlays.leave(overlay);
    };
    this.on(overlay.querySelector('#markerPopupClose'), 'click', close);
    this.on(overlay, 'click', (e) => {
      if (e.target === overlay) close();
    });
    this.unbind.push(
      this.router.bind('marker', (e) => {
        e.preventDefault();
        close();
      })
    );
    for (const marker of markers)
      this.on(marker, 'click', () => {
        const text = marker.innerText;
        const { title, desc } = markerContent(text);
        titleEl.textContent = title;
        descEl.innerHTML = desc;
        this.overlays.enter(overlay, marker);
        overlay.classList.add('show');
      });
  }
  help() {
    const tip = this.doc.getElementById('pin-tooltip');
    const pins = this.doc.querySelectorAll('.time-pin:not([data-ako-ref])');
    if (!tip || !pins.length) return;
    let active,
      isLocked = false;
    const place = () => {
      if (!active) return;
      const r = active.getBoundingClientRect(),
        w = tip.offsetWidth,
        h = tip.offsetHeight;
      const x = Math.min(
          window.paperView.width - w - 12,
          Math.max(12, r.left + r.width / 2 - w / 2)
        ),
        y = r.top - h - 12;
      tip.style.left = x + 'px';
      tip.style.top = (y < 12 ? r.bottom + 12 : y) + 'px';
    };
    const hide = () => {
      active?.classList.remove('is-open');
      active = null;
      isLocked = false;
      tip.hidden = true;
    };
    const show = (pin, keep = false) => {
      if (active && active !== pin) hide();
      active = pin;
      isLocked = keep;
      pin.classList.add('is-open');
      tip.querySelector('strong').textContent = pin.dataset.title;
      tip.querySelector('p').textContent = pin.dataset.description;
      tip.hidden = false;
      place();
    };
    for (const pin of pins) {
      for (const type of ['mouseenter', 'focus']) this.on(pin, type, () => show(pin));
      for (const type of ['mouseleave', 'blur'])
        this.on(pin, type, () => {
          if (active === pin && !isLocked) hide();
        });
      this.on(pin, 'click', (e) => {
        e.stopPropagation();
        if (active === pin && isLocked) hide();
        else show(pin, true);
      });
    }
    this.on(this.doc, 'click', (e) => {
      if (isLocked && !e.target.closest('.time-pin')) hide();
    });
    this.on(window, 'resize', place);
    this.on(window, 'beforeprint', hide);
    this.on(window, 'scroll', place, { capture: true });
    this.on(window, 'wheel', hide, { passive: true });
    this.unbind.push(
      this.router.bind('pin', () => {
        if (active) {
          hide();
          return true;
        }
      })
    );
  }
  dispose() {
    this.life.abort();
    this.unbind.splice(0).forEach((release) => release());
  }
}

function markerContent(text) {
  let title = '타임라인 마커';
  let desc = '마커에 대한 설명입니다.';

  if (text.includes('교대 시점') || text.includes('스왑 시점')) {
    title = '오프필드 교대 가능 시점';
    desc =
      '이 시점부터 다른 캐릭터로 교대(태그)하더라도, 현재 시전 중인 캐릭터의 남은 스킬 모션과 타격 판정이 오프필드에서 끊기지 않고 유지됩니다.';
  } else if (text.includes('타격 시작 시점') || text.includes('타격 시작')) {
    title = '실제 공격 판정 발생';
    desc =
      '이펙트가 발생하며 적의 피격 박스(Collider)에 실제 데미지 및 경직 판정이 들어가기 시작하는 프레임입니다.';
  } else if (text.includes('취소 시점') || text.includes('캔슬 시점') || text.includes('취소')) {
    title = '후속 공격 연계 가능 시점 (공격 캔슬)';
    desc =
      "현재 모션의 딜레이를 강제로 취소하고, <b>다음 일반 공격이나 스킬을 이어서 발동할 수 있는 타이밍</b>입니다.<br><br><span class='ako-static-ab38940c'>(※ 회피는 프레임과 무관하게 언제든 애니메이션을 취소할 수 있으므로, 본 마커는 철저히 '공격 연계'를 위한 캔슬 포인트를 의미합니다.)</span>";
  } else if (text.includes('전체') || text.includes('액션 종료')) {
    title = '스킬 시퀀스 완전 종료';
    desc =
      '캔슬하지 않고 가만히 두었을 때, 모든 후속 연출(캐릭터 연기 구간)이 끝나고 기본 대기 상태(Idle)로 복귀하는 최종 프레임입니다.';
  } else if (text.trim() === '0f' || text.includes('시전 시작') || text.includes('[시전 시작]')) {
    title = '액션의 시작 (0 프레임)';
    desc = '스킬 버튼을 입력하여 애니메이션 재생과 프레임 카운팅이 시작되는 기준점입니다.';
  }
  return { title, desc };
}
