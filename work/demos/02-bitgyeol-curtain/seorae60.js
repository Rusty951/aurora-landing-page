// 서래커튼 v60: 커튼 열림, 사진 틀 확장, 낱말 진하게, 하루의 빛, 제작 단계, 사진 시차.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // 처음 열 때 커튼이 걷히고 제목이 올라온다.
  const intro = $('.sr-intro');
  requestAnimationFrame(() => requestAnimationFrame(() => {
    document.body.classList.add('ready');
    intro?.classList.add('open');
    setTimeout(() => intro?.classList.add('gone'), 2100);
  }));

  // 나타나는 요소
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -10% 0px' });
  $$('.rv').forEach(el => io.observe(el));

  // 메뉴
  const nav = $('#sr-nav'), menu = $('[data-menu]');
  const setMenu = open => { menu.setAttribute('aria-expanded', String(open)); nav.classList.toggle('open', open); document.body.style.overflow = open ? 'hidden' : ''; };
  menu?.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu?.getAttribute('aria-expanded') === 'true') { setMenu(false); menu.focus(); } });

  // 상담 안내 창 (외부 전송 없음)
  const dialog = $('#consult-dialog');
  let opener = null;
  $$('[data-open-consult]').forEach(b => b.addEventListener('click', () => { opener = b; dialog.showModal(); }));
  dialog?.addEventListener('close', () => opener?.focus());
  dialog?.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });

  // 선언 문장을 낱말로 나눈다.
  const words = $('[data-words]');
  if (words) {
    const text = words.textContent.trim();
    words.setAttribute('aria-label', text);
    words.innerHTML = text.split(/\s+/).map(w => `<span class="w" aria-hidden="true">${w}</span>`).join(' ');
  }
  const wordEls = $$('.w');

  // 하루의 빛
  const light = $('[data-light]');
  const times = [
    { t: '오전 9시', n: '낮게 들어오는 아침 빛', warm: .18, dark: .02 },
    { t: '오후 1시', n: '가장 밝은 한낮', warm: 0, dark: 0 },
    { t: '오후 6시', n: '길게 눕는 저녁 빛', warm: .55, dark: .12 },
    { t: '밤 10시', n: '조명만 남은 밤', warm: .35, dark: .58 },
  ];
  const fabrics = {
    sheer: { tint:1, shade:0, note:'쉬어 너머로 번지는 빛' },
    linen: { tint:1.14, shade:.14, note:'린넨 결 사이로 스미는 빛' },
    black: { tint:.35, shade:.42, note:'암막을 친 방' },
    layer: { tint:.8, shade:.27, note:'두 겹 사이로 잦아든 빛' }
  };
  let mode = 'sheer', timeIndex = -1;
  const hour = $('[data-hour]');
  let manualAt = null;
  hour.addEventListener('input', () => {
    manualAt = scrollY;
    applyLight(hour.valueAsNumber / (times.length - 1), true);
  });
  const timeEl = $('[data-time]'), noteEl = $('[data-time-note]');
  $$('[data-mode]').forEach(b => b.addEventListener('click', () => {
    mode = b.dataset.mode;
    $$('[data-mode]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    tick(true);
  }));

  // 맞춤 제작 단계
  const steps = $$('[data-step]'), stepImgs = $$('[data-step-img]');
  const stepIo = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    const i = e.target.dataset.step;
    steps.forEach(s => s.classList.toggle('on', s.dataset.step === i));
    stepImgs.forEach(img => img.classList.toggle('on', img.dataset.stepImg === i));
  }), { rootMargin: '-45% 0px -45% 0px' });
  steps.forEach(s => stepIo.observe(s));

  const header = $('[data-header]'), hero = $('[data-hero]'), frame = $('.sr-hero-frame'), stage = $('.sr-hero-stage');
  const float = $('.sr-float'), speeds = $$('[data-speed]');

  function tick(force) {
    const vh = innerHeight, y = scrollY;
    header.classList.toggle('solid', y > 40);
    float?.classList.toggle('show', y > vh * 1.2);
    if (reduce) {
      if (force || timeIndex < 0) applyLight(hour.valueAsNumber / (times.length - 1), true);
      return;
    }

    // 사진 틀이 화면 가득 열린다.
    if (stage && frame) {
      const r = stage.getBoundingClientRect();
      const p = clamp(-r.top / (vh * .7) + .32);
      frame.style.setProperty('--p', p.toFixed(3));
      frame.style.setProperty('--gutter-pct', `${(parseFloat(getComputedStyle($('.sr-hero-copy')).paddingLeft) || 40) / innerWidth * 100}%`);
    }

    // 낱말이 차례로 진해진다.
    if (words) {
      const r = words.getBoundingClientRect();
      const p = clamp((vh * .85 - r.top) / (r.height + vh * .35));
      const n = wordEls.length;
      wordEls.forEach((w, i) => w.style.setProperty('--o', clamp(p * n * 1.15 - i).toFixed(2)));
    }

    if (light) {
      const r = light.getBoundingClientRect();
      if (manualAt !== null && Math.abs(scrollY - manualAt) > 36) manualAt = null;
      const p = innerWidth > 960 && innerHeight >= 680 && manualAt === null ? clamp(-r.top / Math.max(1, r.height - vh)) : hour.valueAsNumber / (times.length - 1);
      applyLight(p, force);
    }

    speeds.forEach(f => {
      const r = f.getBoundingClientRect();
      const mid = r.top + r.height / 2 - vh / 2;
      f.firstElementChild.style.setProperty('--ty', `${(mid * parseFloat(f.dataset.speed)).toFixed(1)}px`);
    });
  }

  function applyLight(p, force) {
    if (!light) return;
    light.style.setProperty('--lp', p.toFixed(3));
    const pos = p * (times.length - 1);
    const i = Math.min(times.length - 2, Math.floor(pos)), f = pos - i;
    const a = times[i], b = times[i + 1];
    let warm = a.warm + (b.warm - a.warm) * f;
    let dark = a.dark + (b.dark - a.dark) * f;
    // 암막은 창으로 드는 빛을 대부분 막는다.
    const fabric = fabrics[mode];
    warm *= fabric.tint;
    dark = Math.min(.79, dark * (1 - fabric.shade) + fabric.shade);
    light.style.setProperty('--warm', warm.toFixed(3));
    light.style.setProperty('--dark', dark.toFixed(3));
    const idx = Math.round(pos);
    if (idx !== timeIndex || force) {
      timeIndex = idx;
      hour.value = String(idx);
      hour.setAttribute('aria-valuetext', times[idx].t);
      timeEl.textContent = times[idx].t;
      noteEl.textContent = times[idx].n + " / " + fabric.note;
    }
  }

  let queued = false;
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; tick(); }); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  tick(true);
})();
