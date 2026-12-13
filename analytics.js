/*
 * 오로라의소리 — analytics.js v10
 * 운영 도메인의 GA4와 광고 전용 Meta 클릭 측정
 */
(() => {
  if (window.auroraAttribution) return;

  const GA_MEASUREMENT_ID = 'G-YQJ3DC2SQN';
  const hosts = ['www.aurorasound.kr', 'aurorasound.kr'];
  const production = hosts.includes(window.location.hostname);
  const utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_id', 'utm_content', 'utm_term'];
  const extraKeys = ['utm_source_platform', 'utm_creative_format', 'utm_marketing_tactic'];
  const adKeys = ['gclid', 'gbraid', 'wbraid', 'dclid', 'gad_source', 'gad_campaignid'];

  // 공개 경로와 캠페인 값만 사용한다. 메일, 전화번호, 임의 URL과 자유 입력은 제외한다.
  const phone = /(?:^|\D)(?:(?:\+?82[ .-]?)?0?1[016789]|0[2-6]\d?)[ .-]?\d{3,4}[ .-]?\d{4}(?:$|\D)/;
  const cleanPath = path => typeof path === 'string' && !phone.test(path)
    && /^\/(?:index\.html|interview\/?|contact\/?|(?:work|journal)(?:\/[a-z0-9-]+)?\/?|(?:privacy|terms)(?:\.html)?)?$/.test(path) ? path : '';
  const cleanCampaign = value => typeof value === 'string' && !phone.test(value)
    && /^[\p{L}\p{M}\p{N} ._~()+,-]{1,100}$/u.test(value) ? value.trim() : '';

  function cleanReferrer(value, externalOnly = false) {
    if (!value || typeof value !== 'string') return '';
    try {
      const url = new URL(value);
      if (!['http:', 'https:'].includes(url.protocol)) return '';
      if (hosts.includes(url.hostname) || url.hostname === window.location.hostname) {
        return externalOnly ? '' : url.origin + (cleanPath(url.pathname) || '/');
      }
      return url.origin + '/';
    } catch {
      return '';
    }
  }

  // 문의 메일용 30일 최초 유입 정보는 GA4 세션에 섞지 않는다.
  function cleanFirstTouch(stored) {
    const seen = Date.parse(stored?.first_seen_at);
    const age = Date.now() - seen;
    const firstPath = cleanPath(stored?.first_landing_path);
    if (!firstPath || !(age >= 0 && age < 30 * 86400000)) return null;
    return {
      first_utm_source: cleanCampaign(stored.first_utm_source),
      first_utm_medium: cleanCampaign(stored.first_utm_medium),
      first_utm_campaign: cleanCampaign(stored.first_utm_campaign),
      first_referrer: cleanReferrer(stored.first_referrer, true),
      first_landing_path: firstPath,
      first_seen_at: new Date(seen).toISOString(),
    };
  }

  // 로드 시점만 읽는다. 이후 필터나 앵커 이동이 유입 정보를 바꾸지 않도록 한다.
  const path = cleanPath(window.location.pathname);
  if (!path) return;
  const page = new URL(path, window.location.origin);
  const search = new URLSearchParams(window.location.search);
  const utm = {};
  for (const key of [...utmKeys, ...extraKeys, ...adKeys, 'category']) {
    const input = search.get(key);
    if (!input) continue;
    let value = cleanCampaign(input);
    if (adKeys.includes(key)) value = /^[\w.~-]{1,512}={0,2}$/.test(input) && !phone.test(input) ? input : '';
    if (key === 'category' && (path !== '/work' || !/^[a-z-]{1,32}$/.test(input))) continue;
    if (!value) continue;
    page.searchParams.set(key, value);
    if (utmKeys.includes(key)) utm[key] = value;
  }
  const referrer = cleanReferrer(document.referrer);
  window.auroraAttribution = Object.freeze({
    path, utm: Object.freeze(utm), referrer,
    externalReferrer: cleanReferrer(document.referrer, true), cleanFirstTouch,
  });
  if (!production) return;

  // GA4가 원래 URL의 UTM과 광고 ID로 세션을 판정한다. 내부 링크에 UTM을 재부여하지 않는다.
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', GA_MEASUREMENT_ID, {
    page_location: page.href,
    page_referrer: referrer,
  });

  const script = document.createElement('script');
  script.async = true;
  script.referrerPolicy = 'strict-origin';
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_MEASUREMENT_ID;
  document.head.appendChild(script);

  // landing_type은 보고 있는 페이지의 종류다. 트래픽 소스나 세션 첫 페이지를 덮어쓰지 않는다.
  let landingType = 'other';
  if (path === '/' || path === '/index.html') landingType = 'organic_root';
  else if (/^\/interview\/?$/.test(path)) landingType = 'paid_interview';
  else if (/^\/work(?:\/|$)/.test(path)) landingType = 'portfolio';
  else if (/^\/journal(?:\/|$)/.test(path)) landingType = 'journal';
  else if (/^\/contact\/?$/.test(path)) landingType = 'contact';

  const trackingParams = params => ({ landing_type: landingType, landing_path: path, ...utm, ...params });
  function gaTrack(eventName, params) {
    if (typeof window.gtag === 'function') window.gtag('event', eventName, trackingParams(params));
  }
  window.gaTrack = gaTrack;

  function metaTrackContactClick(params) {
    if (landingType !== 'paid_interview' || typeof window.fbq !== 'function') return;
    window.fbq('track', 'Contact', trackingParams({
      contact_method: 'kakao_openchat',
      contact_stage: 'outbound_click',
      ...params,
    }));
  }

  /* 보이는 탭에서 누적 10초가 되면 해당 경로에 한 번만 기록한다. */
  (function trackTenSecondEngagement() {
    var storageKey = 'aurora_engaged_10s:' + path;
    var activeMs = 0;
    var visibleSince = document.visibilityState === 'visible' ? Date.now() : null;
    var timer = null;
    var sent = false;

    try {
      if (window.sessionStorage.getItem(storageKey) === '1') return;
    } catch (error) {
      /* 저장소를 사용할 수 없어도 측정은 계속한다. */
    }

    function cleanup() {
      if (timer) window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }

    function sendEvent() {
      if (sent) return;
      sent = true;

      try {
        window.sessionStorage.setItem(storageKey, '1');
      } catch (error) {
        /* 저장 실패는 이벤트 전송을 막지 않는다. */
      }

      gaTrack('engaged_10s', { engagement_seconds: 10 });
      cleanup();
    }

    function schedule() {
      if (sent || visibleSince === null) return;
      if (timer) window.clearTimeout(timer);

      timer = window.setTimeout(function () {
        activeMs += Date.now() - visibleSince;
        visibleSince = Date.now();

        if (activeMs >= 10000) sendEvent();
        else schedule();
      }, Math.max(0, 10000 - activeMs));
    }

    function onVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        if (visibleSince !== null) activeMs += Date.now() - visibleSince;
        visibleSince = null;
        if (timer) window.clearTimeout(timer);
        timer = null;
        return;
      }

      visibleSince = Date.now();
      if (activeMs >= 10000) sendEvent();
      else schedule();
    }

    document.addEventListener('visibilitychange', onVisibilityChange);
    schedule();
  })();

  /* HTML의 data-track 값을 단일 계약으로 사용한다. */
  (function bindTrackedLinks() {
    const guideIds = {
      header: 'nav-cta-btn',
      work_footer: 'work-footer-cta-btn',
      journal_consult: 'journal-consult-cta-btn',
    };
    var eventNames = {
      contact_guide: 'click_contact_guide',
      naver_blog: 'click_blog',
      instagram: 'click_instagram',
      youtube: 'click_youtube',
      email: 'click_email'
    };

    document.addEventListener('click', function (event) {
      var target = event.target;
      var link = target && target.closest ? target.closest('[data-track]') : null;
      if (!link) return;

      var trackType = link.getAttribute('data-track');
      const location = link.getAttribute('data-cta-location') || '';
      var params = {
        button_id: link.id || (trackType === 'contact_guide' && guideIds[location]) || '',
        cta_location: location,
        is_primary_cta: link.getAttribute('data-primary-cta') === 'true'
      };

      if (trackType === 'kakao') {
        if (params.is_primary_cta) gaTrack('click_cta_primary', params);
        gaTrack('click_kakao_openchat', params);
        metaTrackContactClick(params);
        return;
      }

      if (eventNames[trackType]) gaTrack(eventNames[trackType], params);
    });
  })();

  /* FAQ 질문을 처음 펼칠 때 질문마다 한 번만 기록한다. toggle은 버블링하지 않아 캡처로 받는다. */
  (function trackFaqOpen() {
    var sent = [];
    document.addEventListener('toggle', function (event) {
      var detail = event.target;
      if (!detail || !detail.open || !detail.closest || !detail.closest('.home-faq')) return;
      var question = detail.querySelector('.home-faq-question');
      var text = question ? question.textContent.trim().slice(0, 100) : '';
      if (sent.indexOf(text) !== -1) return;
      sent.push(text);
      gaTrack('open_faq', { faq_question: text });
    }, true);
  })();
})();
