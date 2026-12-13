// Keep the first visit for inquiry emails only. Never use it to set a GA4 campaign.
(() => {
  const remember = () => {
    const visit = window.auroraAttribution;
    if (!visit) return;
    const key = 'aurora_first_touch_v1';
    let stored;
    try {
      stored = JSON.parse(window.localStorage.getItem(key) || 'null');
    } catch {
      // Invalid or unavailable storage must not block the contact controls.
    }
    const first = visit.cleanFirstTouch(stored) || {
      first_utm_source: visit.utm.utm_source || '',
      first_utm_medium: visit.utm.utm_medium || '',
      first_utm_campaign: visit.utm.utm_campaign || '',
      first_referrer: visit.externalReferrer,
      first_landing_path: visit.path,
      first_seen_at: new Date().toISOString(),
    };
    try {
      const value = JSON.stringify(first);
      if (value !== JSON.stringify(stored)) window.localStorage.setItem(key, value);
    } catch {
      // The form still works when storage is disabled.
    }
  };
  if (window.auroraAttribution) remember();
  else document.addEventListener?.('DOMContentLoaded', remember, { once: true });
})();
(() => {
  const link = document.getElementById('floating-cta-btn');
  if (!link) return;
  const hero = document.querySelector('.experience');
  const primary = document.getElementById('final-cta-group') || document.getElementById('final-cta-btn') || document.querySelector('.work-cta-link');
  const header = document.querySelector('.header');
  const gallery = document.querySelector('.work-gallery, .photography-gallery, .journal-home');
  const readingAreas = [...document.querySelectorAll('.work-detail-intro, .work-detail-body, .journal-work-reading, .studio-services')];
  const faq = document.querySelector('.home-faq');
  let scheduled = false;
  const update = () => {
    scheduled = false;
    const headerBottom = header?.getBoundingClientRect().bottom || 0;
    const primaryRect = primary?.getBoundingClientRect();
    const primaryVisible = primaryRect && primaryRect.bottom > headerBottom && primaryRect.top < window.innerHeight;
    const heroVisible = hero && hero.getBoundingClientRect().bottom > headerBottom;
    const galleryRect = gallery?.getBoundingClientRect();
    const mobileGalleryVisible = window.innerWidth <= 700 && galleryRect && galleryRect.bottom > headerBottom && galleryRect.top < window.innerHeight;
    const mobileReadingVisible = window.innerWidth <= 700 && readingAreas.some(area => {
      const rect = area.getBoundingClientRect();
      return rect.bottom > headerBottom && rect.top < window.innerHeight;
    });
    const faqRect = faq?.getBoundingClientRect();
    const faqVisible = faqRect && faqRect.bottom > headerBottom && faqRect.top < window.innerHeight;
    const modalOpen = Boolean(document.querySelector('dialog[open]'));
    // A scroll or layout shift must not remove the link while it has keyboard focus.
    const focused = document.activeElement === link;
    link.hidden = modalOpen || (!focused && Boolean(heroVisible || primaryVisible || mobileGalleryVisible || mobileReadingVisible || faqVisible));
  };
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(update);
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  link.addEventListener('blur', schedule);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(schedule);
    [hero, primary, gallery, faq, ...readingAreas].filter(Boolean).forEach(element => observer.observe(element));
  }
  if ('MutationObserver' in window) {
    const observer = new MutationObserver(schedule);
    document.querySelectorAll('dialog').forEach(dialog => {
      observer.observe(dialog, { attributes: true, attributeFilter: ['open'] });
    });
  }
  update();
})();
// 문의 구간으로 보낼 때 도착 위치를 맞춘다. PC는 구간 머리말, 모바일은 폼 바로 위 안내 줄이 메뉴 아래에 온다.
// 주소에 #contact를 달고 들어온 방문도 같은 자리에 닿게 한다.
(() => {
  const section = document.getElementById?.('contact');
  if (!section || typeof window.scrollTo !== 'function') return;
  const header = document.querySelector('.header');
  const gap = 32;
  const top = () => {
    const mobile = window.innerWidth <= 700;
    const guidance = mobile && section.querySelector('.contact-guidance');
    // 머리말은 등장 효과로 잠시 밀려 있으므로 PC는 구간의 안쪽 여백이 끝나는 곳을 기준으로 잡는다.
    const anchorTop = guidance
      ? guidance.getBoundingClientRect().top
      : section.getBoundingClientRect().top + (parseFloat(window.getComputedStyle(section).paddingTop) || 0);
    const headerBottom = header ? header.getBoundingClientRect().bottom : 0;
    return Math.max(0, window.scrollY + anchorTop - headerBottom - gap);
  };
  const go = behavior => window.scrollTo({ top: top(), behavior });

  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href="#contact"]');
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (window.location.hash !== '#contact') window.history.pushState(null, '', '#contact');
    const smooth = window.getComputedStyle(document.documentElement).scrollBehavior === 'smooth';
    go(smooth ? 'smooth' : 'instant');
    if (!section.hasAttribute('tabindex')) section.setAttribute('tabindex', '-1');
    section.focus({ preventScroll: true });
  });

  if (window.location.hash !== '#contact') return;
  // 늦게 들어오는 글꼴과 이미지가 길이를 바꾸므로 방문자가 움직이기 전까지 몇 번 다시 맞춘다.
  let settled = false;
  const stop = () => { settled = true; };
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(type => window.addEventListener(type, stop, { once: true, passive: true }));
  const arrive = () => { if (!settled) go('instant'); };
  arrive();
  window.addEventListener('load', () => {
    arrive();
    window.setTimeout(arrive, 400);
    window.setTimeout(() => { arrive(); stop(); }, 1200);
  }, { once: true });
})();
