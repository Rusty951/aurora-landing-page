/* Banana Black v60: 셔터 히어로, 분야 목록, 밀착 인화지 보기. 문의와 전송은 보관 모드가 막는다. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const data = window.BANANABK_ARCHIVE_PHOTOS || { categories: [], images: {} };
  const desc = {
    product: ['Commercial product', '질감을 또렷하게 담습니다'],
    food: ['Food styling', '맛의 결을 선명하게 남깁니다'],
    dessert: ['Dessert editorial', '달콤한 결을 차분하게 정리합니다'],
    space: ['Spatial mood', '공간의 분위기를 정밀하게 담습니다'],
    portrait: ['Portrait direction', '인상의 핵심을 정리합니다']
  };

  /* header */
  const header = $('[data-header]');
  const onScroll = () => header.classList.toggle('is-solid', scrollY > 30);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const menu = $('[data-menu]'), sheet = $('[data-sheet]');
  const setMenu = open => { menu.setAttribute('aria-expanded', open); sheet.hidden = !open; $('.bb-sr', menu).textContent = open ? '메뉴 닫기' : '메뉴 열기'; document.body.style.overflow = open ? 'hidden' : ''; };
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  sheet.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) { setMenu(false); menu.focus(); } });

  /* shutter hero */
  const shutter = $('[data-shutter]');
  const shots = $$('[data-shot]', shutter);
  const names = ['Product', 'Food', 'Dessert', 'Space', 'Portrait'];
  const toggle = $('[data-shutter-toggle]');
  let cur = 0, timer = null, paused = reduce;
  shots[0].classList.add('is-on');
  const show = i => {
    shutter.classList.add('is-closing');
    setTimeout(() => {
      shots[cur].classList.remove('is-on');
      cur = i; shots[cur].classList.add('is-on');
      $('[data-shot-no]', shutter).textContent = String(cur + 1).padStart(2, '0');
      $('[data-shot-name]', shutter).textContent = names[cur];
      shutter.classList.remove('is-closing');
    }, reduce ? 0 : 270);
  };
  const play = () => { clearInterval(timer); if (!paused) timer = setInterval(() => show((cur + 1) % shots.length), 2600); };
  const syncToggle = () => { toggle.setAttribute('aria-pressed', paused); toggle.textContent = paused ? '재생' : '멈춤'; };
  toggle.addEventListener('click', () => { paused = !paused; syncToggle(); play(); });
  syncToggle(); play();
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearInterval(timer); else play(); });

  /* statement words */
  const st = $('[data-words]');
  const marks = ['본질을', '증명합니다.'];
  st.innerHTML = st.textContent.trim().split(/\s+/).map(w => `<span class="w${marks.includes(w) ? ' is-mark-ready' : ''}">${w}</span>`).join(' ');
  const words = $$('.w', st);
  const lightWords = () => {
    const r = st.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * .85 - r.top) / (r.height + innerHeight * .4)));
    const n = Math.round(p * words.length);
    words.forEach((w, i) => { w.classList.toggle('is-lit', i < n); w.classList.toggle('is-mark', i < n && w.classList.contains('is-mark-ready')); });
  };
  if (reduce) words.forEach(w => w.classList.add('is-lit')); else { addEventListener('scroll', lightWords, { passive: true }); lightWords(); }

  /* index rows */
  const rows = $('[data-rows]');
  const imgs = slug => (data.images[slug] || []);
  data.categories.forEach((c, i) => {
    const [en, ko] = desc[c.slug] || ['', ''];
    const li = document.createElement('li');
    li.className = 'bb-row rv';
    const strip = imgs(c.slug).slice(0, 4).map(p => `<img src="${p.archive_path}" alt="${p.caption}" loading="lazy">`).join('');
    li.innerHTML = `<a href="/works/${c.slug}"><span class="bb-row-no">${String(i + 1).padStart(2, '0')} / ${imgs(c.slug).length} cuts</span><span class="bb-row-name">${c.title}</span><span class="bb-row-desc"><b>${en}</b>${ko}</span><span class="bb-row-arrow" aria-hidden="true">→</span></a><div class="bb-row-strip">${strip}</div>`;
    rows.append(li);
  });
  const rowEls = $$('.bb-row', rows);
  const fine = matchMedia('(hover: hover) and (min-width: 761px)');
  const open = el => rowEls.forEach(r => r.classList.toggle('is-open', r === el));
  rowEls.forEach(r => {
    r.addEventListener('mouseenter', () => fine.matches && open(r));
    r.querySelector('a').addEventListener('focus', () => open(r));
  });
  rows.addEventListener('mouseleave', () => fine.matches && open(null));

  /* contact sheet */
  const all = data.categories.flatMap(c => imgs(c.slug).map(p => ({ ...p, cat: c.slug, title: c.title })));
  const frames = $('[data-frames]');
  all.forEach((p, i) => {
    const li = document.createElement('li');
    li.className = 'bb-frame'; li.dataset.cat = p.cat;
    li.innerHTML = `<button type="button" data-i="${i}" aria-label="${p.caption} 크게 보기"><img src="${p.archive_path}" alt="" loading="lazy"><svg viewBox="0 0 120 120" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="60" cy="60" rx="57" ry="55" transform="rotate(-4 60 60)"/></svg><span>${String(i + 1).padStart(2, '0')}A<i>${p.title}</i></span></button>`;
    frames.append(li);
  });
  const filters = $('[data-filters]');
  const count = $('[data-frames-count]');
  const cats = [{ slug: 'all', title: 'All' }, ...data.categories];
  let visible = all.map((_, i) => i);
  cats.forEach(c => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = c.title; b.setAttribute('aria-pressed', c.slug === 'all');
    b.addEventListener('click', () => {
      $$('button', filters).forEach(x => x.setAttribute('aria-pressed', x === b));
      visible = [];
      $$('.bb-frame', frames).forEach((f, i) => { const on = c.slug === 'all' || f.dataset.cat === c.slug; f.hidden = !on; if (on) visible.push(i); });
      count.textContent = `${c.slug === 'all' ? '전체' : c.title} ${visible.length}컷`;
    });
    filters.append(b);
  });
  count.textContent = `전체 ${all.length}컷`;

  $$('a[href="#photos"]').forEach(link => link.addEventListener('click', () => {
    const allButton = $('button', filters);
    if (allButton) allButton.click();
  }));

  /* viewer */
  const viewer = $('#bb-viewer');
  const vImg = $('[data-viewer-img]'), vMeta = $('[data-viewer-meta]'), vText = $('[data-viewer-text]');
  let vi = 0, opener = null;
  const render = () => { const p = all[vi]; vImg.src = p.archive_path; vImg.alt = p.caption; vMeta.textContent = `${String(vi + 1).padStart(2, '0')}A  ${p.title}   ${visible.indexOf(vi) + 1} / ${visible.length}`; vText.textContent = p.caption; };
  const step = d => { const k = visible.indexOf(vi); vi = visible[(k + d + visible.length) % visible.length]; render(); };
  frames.addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (!b) return; opener = b; vi = +b.dataset.i; render(); viewer.showModal(); });
  $('[data-viewer-prev]').addEventListener('click', () => step(-1));
  $('[data-viewer-next]').addEventListener('click', () => step(1));
  $('[data-viewer-close]').addEventListener('click', () => viewer.close());
  viewer.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
  viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener('close', () => opener && opener.focus());

  let swipe;
  vImg.addEventListener('touchstart', e => {
    swipe = e.touches.length === 1 && (window.visualViewport?.scale ?? 1) <= 1 ? e.touches[0] : null;
  }, { passive:true });
  vImg.addEventListener('touchcancel', () => { swipe = null; });
  vImg.addEventListener('touchend', e => {
    if (!swipe) return;
    const dx = e.changedTouches[0].clientX - swipe.clientX;
    const dy = e.changedTouches[0].clientY - swipe.clientY;
    swipe = null;
    if (Math.abs(dx) > 44 && Math.abs(dx) > 1.5 * Math.abs(dy)) step(dx < 0 ? 1 : -1);
  }, { passive:true });

  /* reveal */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: .15 });
  $$('.rv').forEach(el => reduce ? el.classList.add('is-in') : io.observe(el));
})();
