// Shared by the homepage and portfolio; the HTML link remains the destination source.
// Remember where a visitor first arrived for 30 days so the inquiry email can name it.
(() => {
  try {
    const key = 'aurora_first_touch_v1';
    const stored = JSON.parse(window.localStorage.getItem(key) || 'null');
    if (stored && Date.now() - Date.parse(stored.first_seen_at) < 30 * 24 * 60 * 60 * 1000) return;
    const search = new URLSearchParams(window.location.search);
    let referrer = document.referrer || '';
    try { if (referrer && new URL(referrer).hostname === window.location.hostname) referrer = ''; } catch { referrer = ''; }
    window.localStorage.setItem(key, JSON.stringify({
      first_utm_source: search.get('utm_source') || '',
      first_utm_medium: search.get('utm_medium') || '',
      first_utm_campaign: search.get('utm_campaign') || '',
      first_referrer: referrer,
      first_landing_path: window.location.pathname,
      first_seen_at: new Date().toISOString(),
    }));
  } catch {
    /* Storage can be unavailable; the inquiry still works without it. */
  }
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
