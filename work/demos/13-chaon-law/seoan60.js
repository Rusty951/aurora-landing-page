// 법률사무소 서안 v60: 첫 화면, 기록 네 장, 업무 분야 열기, 사진 시차, 상담 양식 시연(전송 없음).
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('ready')));

  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.up').forEach(el => io.observe(el));

  // 메뉴
  const nav = $('#sa-nav'), menu = $('[data-menu]');
  const setMenu = open => { menu.setAttribute('aria-expanded', String(open)); nav.classList.toggle('open', open); document.body.style.overflow = open ? 'hidden' : ''; };
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { setMenu(false); menu.focus(); } });

  // 업무 분야 열고 닫기
  $$('[data-area] > button').forEach(btn => btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    document.getElementById(btn.getAttribute('aria-controls')).hidden = !open;
  }));

  // 상담 양식 시연: 화면 안에서만 확인한다.
  $$('[data-prepare]').forEach(link => link.addEventListener('click', () => {
    const choice = $$('input[name="area"]').find(input => input.value === link.dataset.prepare);
    if (!choice) return;
    choice.checked = true;
    choice.dispatchEvent(new Event('change', { bubbles:true }));
    $('#apply-title').focus({ preventScroll:true });
  }));
  const form = $('[data-form]'), dialog = $('#sa-dialog'), err = $('.sa-error', form), sum = $('[data-summary]', dialog);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const need = ['name', 'contact', 'message'].map(n => form.elements[n]);
    let bad = null;
    need.forEach(el => { const empty = !el.value.trim(); el.setAttribute('aria-invalid', String(empty)); if (empty && !bad) bad = el; });
    const area = form.querySelector('input[name=area]:checked');
    if (!area && !bad) bad = form.querySelector('input[name=area]');
    err.hidden = !bad;
    if (bad) { bad.focus(); return; }
    const way = form.querySelector('input[name=way]:checked');
    const rows = [['성함', form.elements.name.value], ['연락처', form.elements.contact.value], ['상담 분야', area.value], ['상담 방식', way ? way.value : '선택하지 않음'], ['문의 내용', form.elements.message.value]];
    sum.replaceChildren(...rows.map(([k, v]) => { const d = document.createElement('div'); const t = document.createElement('dt'); const dd = document.createElement('dd'); t.textContent = k; dd.textContent = v.trim(); d.append(t, dd); return d; }));
    dialog.showModal();
  });
  dialog.addEventListener('close', () => {
    if (dialog.returnValue === 'clear') { form.reset(); $$('[aria-invalid]', form).forEach(el => el.removeAttribute('aria-invalid')); }
    form.querySelector('button[type=submit]').focus();
  });

  $$('[data-file-page]').forEach(button => button.addEventListener('click', () => {
    const page = Number(button.dataset.filePage);
    const target = sheets[page];
    target.focus({ preventScroll:true });
    if (reduce || getComputedStyle(target).position !== 'absolute') {
      target.scrollIntoView({ block:'center', behavior:'instant' });
      return;
    }
    const rect = file.getBoundingClientRect();
    const offset = (rect.height - innerHeight) * ((page + .72) / 4.4);
    window.scrollTo({top:rect.top + scrollY + offset, behavior:'instant'});
  }));

  const header = $('[data-header]'), file = $('[data-file]'), sheets = $$('[data-sheet]'), steps = $$('[data-fstep]');
  const seal = $('.sa-seal'), grow = $('[data-grow]'), para = $('[data-parallax]');

  function tick() {
    const vh = innerHeight;
    header.classList.toggle('solid', scrollY > 30);
    if (reduce) return;
    if (file) {
      const r = file.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - vh)) * 4.4;
      let active = 0;
      sheets.forEach((s, i) => {
        const v = i === 0 ? clamp(p + .6) : clamp(p - i + .3);
        s.style.setProperty('--s', v.toFixed(3));
        if (v > .5) active = i;
      });
      steps.forEach((s, i) => s.classList.toggle('on', i === active));
      seal.style.setProperty('--seal-in', clamp((p - 3.6) * 2.5).toFixed(3));
    }
    if (grow) {
      const r = grow.getBoundingClientRect();
      grow.style.setProperty('--g', clamp((vh - r.top) / (vh * .9)).toFixed(3));
    }
    if (para) {
      const r = para.parentElement.getBoundingClientRect();
      para.style.setProperty('--py', `${((r.top + r.height / 2 - vh / 2) * -.12).toFixed(1)}px`);
    }
  }
  let q = false;
  const on = () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; tick(); }); } };
  addEventListener('scroll', on, { passive: true });
  addEventListener('resize', on);
  tick();
})();
