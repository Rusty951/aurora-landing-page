// 수집노트 v60: 제호 등장, 레코드 재생과 두 면, 기록 분류, 알림과 협업 시연(전송 없음).
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('ready')));

  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.up').forEach(el => io.observe(el));

  // 메뉴
  const nav = $('#nt-nav'), menu = $('[data-menu]');
  const setMenu = open => { menu.setAttribute('aria-expanded', String(open)); nav.classList.toggle('open', open); document.body.style.overflow = open ? 'hidden' : ''; };
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { setMenu(false); menu.focus(); } });

  // 헤더
  const header = $('[data-header]'), mast = $('.nt-masthead');
  const onScroll = () => header.classList.toggle('solid', mast.getBoundingClientRect().bottom < 60);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 레코드: 재생과 정지, A면과 B면
  const record = $('[data-record]'), disc = $('[data-disc]'), play = $('[data-play]');
  const setPlay = on => {
    record.dataset.playing = String(on);
    disc.style.setProperty('--play', on ? 'running' : 'paused');
    play.setAttribute('aria-pressed', String(on));
    play.textContent = on ? '정지' : '재생';
  };
  setPlay(!reduce);
  play.addEventListener('click', () => setPlay(record.dataset.playing !== 'true'));
  const tabs = $$('[data-side]');
  const pick = tab => {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      pick(next); next.focus();
    });
  });

  // 목차에서 항목을 선택하면 현재 필터에 가려진 글도 바로 읽을 수 있다.
  $$('.nt-contents a').forEach(link => link.addEventListener('click', () => {
    const card = document.querySelector(link.hash);
    if (card.hidden) $('[data-filter="all"]').click();
    card.classList.add('in');
    card.focus({ preventScroll: true });
  }));

  // 기록 분류
  const cards = $$('[data-grid] .nt-card'), count = $('[data-count]');
  $$('[data-filter]').forEach(b => b.addEventListener('click', () => {
    const f = b.dataset.filter;
    $$('[data-filter]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    let n = 0;
    cards.forEach(c => {
      const show = f === 'all' || c.dataset.cat === f;
      c.hidden = !show;
      if (show) { n++; c.classList.add('in'); c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); }
    });
    count.textContent = `기록 ${n}편`;
  }));

  const reader = $('.nt-reader');
  const pageTitle = $('#reader-title');
  const nextNote = $('[data-next-note]');
  let current;
  function read(card) {
    current = card;
    const source = $('img', card);
    const photo = $('img', reader);
    photo.src = source.currentSrc || source.src;
    photo.alt = source.alt;
    $('[data-folio]').textContent = 'Nº 0' + (cards.indexOf(card) + 1) + '　/　' + $('.cat',card).textContent.split(',')[0];
    pageTitle.textContent = $('h3',card).textContent;
    $('[data-essay]').replaceChildren($('template',card).content.cloneNode(true));
    const more = cards.slice(cards.indexOf(card)+1).find(item => !item.hidden);
    nextNote.textContent = more ? '다음 기록　' + $('h3',more).textContent + ' →' : '목록으로 돌아가기 ↑';
    if (!reader.open) reader.showModal();
    else pageTitle.focus({preventScroll:true});
    reader.scrollTop = 0;
  }
  cards.forEach(card => $('[data-read]',card).addEventListener('click', () => read(card)));
  nextNote.addEventListener('click', () => {
    const next = cards.slice(cards.indexOf(current)+1).find(item => !item.hidden);
    if (next) read(next);
    else reader.close();
  });
  reader.addEventListener('click', e => { if (e.target === reader) reader.close(); });

  // 알림 신청 시연
  const nf = $('[data-notify]'), msg = $('[data-notify-msg]');
  nf.addEventListener('submit', e => {
    e.preventDefault();
    const input = $('input', nf);
    if (!input.checkValidity() || !input.value.trim()) {
      input.setAttribute('aria-invalid', 'true');
      msg.classList.remove('ok');
      msg.textContent = '이메일 주소를 확인해 주세요. 시연이라 저장하거나 전송하지 않습니다.';
      input.focus();
      return;
    }
    input.removeAttribute('aria-invalid');
    msg.classList.add('ok');
    msg.textContent = '알림 신청 시연을 확인했습니다. 입력한 이메일은 저장하거나 전송하지 않았습니다.';
    nf.reset();
  });

  // 협업 안내 창
  const dialog = $('#nt-dialog');
  let opener = null;
  $$('[data-open]').forEach(b => b.addEventListener('click', () => { opener = b; dialog.showModal(); }));
  dialog.addEventListener('close', () => opener?.focus());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
})();
