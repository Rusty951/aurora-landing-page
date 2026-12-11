// Homepage inquiry form: validates, sends to /api/inquiry and reports the outcome in place.
(() => {
  const form = document.getElementById('final-cta-group');
  if (!form || form.tagName !== 'FORM') return;
  const status = form.querySelector('.inquiry-status');
  const submit = form.querySelector('button[type="submit"]');
  const fallback = '지금은 접수가 어렵습니다. 카카오톡이나 contact@aurorasound.kr로 문의해 주세요.';

  const readFirstTouch = () => {
    try {
      return JSON.parse(window.localStorage.getItem('aurora_first_touch_v1') || 'null') || {};
    } catch {
      return {};
    }
  };

  const setStatus = (message, tone) => {
    status.textContent = message;
    status.dataset.tone = tone || '';
  };

  const clearErrors = () => {
    form.querySelectorAll('[aria-invalid="true"]').forEach(field => field.removeAttribute('aria-invalid'));
  };

  const markErrors = errors => {
    let first = null;
    Object.keys(errors || {}).forEach(name => {
      const field = form.elements[name];
      if (!field || !field.setAttribute) return;
      field.setAttribute('aria-invalid', 'true');
      first = first || field;
    });
    if (first) first.focus();
  };

  const localErrors = data => {
    const errors = {};
    if (data.name.trim().length < 2) errors.name = '이름 또는 회사명을 적어 주세요.';
    const digits = data.contact.replace(/[^\d]/g, '');
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.contact.trim());
    if (!email && (digits.length < 9 || digits.length > 12)) errors.contact = '연락받을 전화번호나 이메일을 적어 주세요.';
    if (data.industry.trim().length < 2) errors.industry = '업종을 적어 주세요.';
    if (!data.privacyConsent) errors.privacyConsent = '연락을 위해 동의가 필요합니다.';
    return errors;
  };

  // 구간별 문의 버튼은 그 일에 맞는 문의 유형을 미리 골라 둔다.
  document.addEventListener('click', event => {
    const trigger = event.target.closest?.('[data-inquiry-type]');
    if (!trigger) return;
    const choice = [...form.querySelectorAll('input[name="inquiryType"]')].find(input => input.value === trigger.dataset.inquiryType);
    if (choice) choice.checked = true;
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (form.dataset.sending === 'true') return;
    clearErrors();
    const search = new URLSearchParams(window.location.search);
    const data = {
      name: form.elements.name.value,
      contact: form.elements.contact.value,
      industry: form.elements.industry.value,
      inquiryType: form.querySelector('input[name="inquiryType"]:checked')?.value || '',
      url: form.elements.url.value,
      message: form.elements.message.value,
      website: form.elements.website.value,
      privacyConsent: form.elements.privacyConsent.checked,
      landing_path: window.location.pathname,
      referrer: document.referrer || '',
      utm_source: search.get('utm_source') || '',
      utm_medium: search.get('utm_medium') || '',
      utm_campaign: search.get('utm_campaign') || '',
      utm_content: search.get('utm_content') || '',
      utm_term: search.get('utm_term') || '',
      submitted_at: new Date().toISOString(),
      user_agent: navigator.userAgent,
      ...readFirstTouch(),
    };
    const errors = localErrors(data);
    if (Object.keys(errors).length) {
      setStatus(Object.values(errors)[0], 'error');
      markErrors(errors);
      return;
    }
    form.dataset.sending = 'true';
    submit.disabled = true;
    setStatus('보내는 중입니다.', '');
    try {
      const response = await fetch('/api/inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) {
        setStatus(result.message || fallback, 'error');
        markErrors(result.errors);
        return;
      }
      form.reset();
      form.classList.add('is-sent');
      setStatus(result.message, 'success');
      if (typeof window.gaTrack === 'function') {
        window.gaTrack('submit_inquiry', { cta_location: 'final', inquiry_type: data.inquiryType });
      }
    } catch {
      setStatus(fallback, 'error');
    } finally {
      form.dataset.sending = 'false';
      submit.disabled = false;
    }
  });
})();
