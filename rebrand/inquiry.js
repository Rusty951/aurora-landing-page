// Inquiry form on the homepage and /contact: validates, sends to /api/inquiry and reports the outcome in place.
(() => {
  const form = document.getElementById('final-cta-group');
  if (!form || form.tagName !== 'FORM') return;
  const status = form.querySelector('.inquiry-status');
  const submit = form.querySelector('button[type="submit"]');
  const fallback = '지금은 접수가 어렵습니다. 카카오톡이나 contact@aurorasound.kr로 문의해 주세요.';

  const readFirstTouch = () => {
    try {
      const stored = JSON.parse(window.localStorage.getItem('aurora_first_touch_v1') || 'null');
      return window.auroraAttribution?.cleanFirstTouch(stored) || {};
    } catch {
      return {};
    }
  };

  const setStatus = (message, tone) => {
    status.textContent = message;
    status.dataset.tone = tone || '';
  };

  const clearField = field => {
    const id = 'error-' + field.name;
    document.getElementById(id)?.remove();
    field.removeAttribute('aria-invalid');
    if (field.getAttribute('aria-describedby') === id) field.removeAttribute('aria-describedby');
  };

  const clearErrors = () => {
    form.querySelectorAll('[aria-invalid="true"]').forEach(clearField);
  };

  const markErrors = errors => {
    let first = null;
    for (const [name, message] of Object.entries(errors || {})) {
      const field = form.elements.namedItem(name);
      if (!(field instanceof HTMLInputElement)) continue;
      const label = field.closest('label');
      const note = document.createElement('span');
      note.id = 'error-' + name;
      note.className = 'field-error';
      note.textContent = message;
      // Keep the consent link and error on the text side of the checkbox.
      const container = field.type === 'checkbox' ? label.querySelector('span') : label;
      if (!field.hasAttribute('aria-label')) {
        field.setAttribute('aria-label', label.querySelector('span').textContent.trim());
      }
      container.append(note);
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', note.id);
      first ||= field;
    }
    if (first) {
      first.focus({ preventScroll: true });
      first.closest('label').scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  };

  const localErrors = data => {
    const errors = {};
    if (data.name.trim().length < 2) errors.name = '이름 또는 회사명을 두 글자 이상 적어 주세요.';
    const digits = data.contact.replace(/[^\d]/g, '');
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.contact.trim());
    if (!email && (digits.length < 9 || digits.length > 12)) errors.contact = '연락받을 전화번호나 이메일을 적어 주세요.';
    if (data.industry.trim().length < 2) errors.industry = '업종을 두 글자 이상 적어 주세요.';
    if (!data.privacyConsent) errors.privacyConsent = '연락을 위해 동의가 필요합니다.';
    return errors;
  };

  form.addEventListener('input', ({ target }) => {
    if (!target.matches('[aria-invalid="true"]')) return;
    const errors = localErrors({
      name: form.elements.name.value,
      contact: form.elements.contact.value,
      industry: form.elements.industry.value,
      privacyConsent: form.elements.privacyConsent.checked,
    });
    if (!errors[target.name]) clearField(target);
    if (!form.querySelector('[aria-invalid="true"]')) setStatus('', '');
  });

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
    const visit = window.auroraAttribution;
    const utm = visit?.utm || {};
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
      referrer: visit?.referrer || '',
      utm_source: utm.utm_source || '',
      utm_medium: utm.utm_medium || '',
      utm_campaign: utm.utm_campaign || '',
      utm_content: utm.utm_content || '',
      utm_term: utm.utm_term || '',
      submitted_at: new Date().toISOString(),
      user_agent: navigator.userAgent,
      ...readFirstTouch(),
    };
    const errors = localErrors(data);
    if (Object.keys(errors).length) {
      setStatus('', '');
      markErrors(errors);
      return;
    }
    form.dataset.sending = 'true';
    submit.disabled = true;
    setStatus('보내는 중입니다.', '');
    try {
      const response = await fetch('/api/inquiry', {
        method: 'POST',
        referrerPolicy: 'no-referrer',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.ok !== true) {
        setStatus(result.message || fallback, 'error');
        markErrors(result.errors);
        return;
      }
      form.reset();
      form.classList.add('is-sent');
      setStatus(result.message, 'success');
      // 자동 입력을 걸러낸 요청에도 API는 동일한 성공 화면을 돌려준다.
      if (!data.website.trim() && typeof window.gaTrack === 'function') {
        const type = ['브랜딩 디자인', '마케팅 운영', '기타 문의'].includes(data.inquiryType) ? data.inquiryType : '';
        try {
          window.gaTrack('submit_inquiry', { button_id: submit.id, cta_location: /^\/contact\/?$/.test(window.location.pathname) ? 'contact_page' : 'final', inquiry_type: type });
        } catch {
          // 측정이 차단돼도 이미 접수된 문의를 실패로 표시하지 않는다.
        }
      }
    } catch {
      setStatus(fallback, 'error');
    } finally {
      form.dataset.sending = 'false';
      submit.disabled = false;
    }
  });
})();
