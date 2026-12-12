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
