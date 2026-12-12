// 스위치조명 v60: 첫 화면 스위치, 이름 위 사진, 옆으로 흐르는 공간, 안내 창(전송 없음).
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = matchMedia('(min-width: 961px)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.up').forEach(el => io.observe(el));

  // 첫 화면 스위치: 잠시 뒤 저절로 켜지고, 누르면 켜고 끈다.
  const hero = $('[data-hero]'), sw = $('[data-switch]'), state = $('[data-switch-state]');
  let touched = false;
  const setLight = on => {
    hero.classList.toggle('lit', on);
    sw.setAttribute('aria-checked', String(on));
    sw.setAttribute('aria-label', on ? '첫 화면 조명 끄기' : '첫 화면 조명 켜기');
    state.textContent = on ? 'ON' : 'OFF';
  };
  sw.addEventListener('click', () => { touched = true; setLight(sw.getAttribute('aria-checked') !== 'true'); });
  if (reduce) setLight(true);
  else setTimeout(() => { if (!touched) setLight(true); }, 1100);

  // 메뉴
  const nav = $('#sw-nav'), menu = $('[data-menu]');
  const setMenu = open => { menu.setAttribute('aria-expanded', String(open)); nav.classList.toggle('open', open); document.body.style.overflow = open ? 'hidden' : ''; };
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { setMenu(false); menu.focus(); } });

  // 안내 창
  const dialog = $('#sw-dialog');
  let opener = null;
  $$('[data-open]').forEach(b => b.addEventListener('click', () => { opener = b; dialog.showModal(); }));
  dialog.addEventListener('close', () => opener?.focus());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });

  const inspect = $('.sw-inspect');
  const types = $$('[data-types] li');
  let fixtureIndex = 0;
  function showFixture(li) {
    fixtureIndex = types.indexOf(li);
    $('[data-fixture-count]').textContent = 'LIGHT　0' + (fixtureIndex + 1) + ' / 0' + types.length;
    const image = $('img', inspect);
    image.src = li.dataset.img;
    image.alt = $('img', li).alt;
    $('h3', inspect).textContent = $('.nm', li).textContent;
    $('p', inspect).textContent = $('.ds', li).textContent;
    if (!inspect.open) inspect.showModal();
  }
  function turnFixture(direction) {
    showFixture(types[(fixtureIndex + direction + types.length) % types.length]);
  }
  $('[data-prev-light]').addEventListener('click', () => turnFixture(-1));
  $('[data-next-light]').addEventListener('click', () => turnFixture(1));
  inspect.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') turnFixture(-1);
    if (event.key === 'ArrowRight') turnFixture(1);
  });
  types.forEach(li => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', $('.nm', li).textContent + ' 조명 사진 확대');
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', () => showFixture(li));
    li.append(button);
  });
  $$('[data-fixture]').forEach(link => link.addEventListener('click', e => {
    e.preventDefault();
    showFixture(types[Number(link.dataset.fixture)]);
  }));
  inspect.addEventListener('click', e => { if (e.target === inspect) inspect.close(); });

  // 조명 이름 위에서 사진이 마우스를 따라온다.
  const cursor = $('[data-cursor]'), cImg = $('img', cursor);
  if (!reduce) {
    $$('[data-types] li').forEach(li => {
      li.addEventListener('mouseenter', () => { if (!wide.matches) return; cImg.src = li.dataset.img; cursor.classList.add('show'); });
      li.addEventListener('mouseleave', () => cursor.classList.remove('show'));
    });
    addEventListener('mousemove', e => { cursor.style.setProperty('--x', `${e.clientX}px`); cursor.style.setProperty('--y', `${e.clientY}px`); }, { passive: true });
  }

  // 공간별 조명: 세로 스크롤 거리를 가로 이동으로 바꾼다.
  const rooms = $('[data-rooms]'), track = $('[data-track]'), bar = $('.sw-rooms-bar');
  let travel = 0;
  const sizeRooms = () => {
    if (reduce || !wide.matches) { rooms.style.height = ''; travel = 0; return; }
    const pin = $('.sw-rooms-pin');
    travel = Math.max(0, track.scrollWidth - (pin.clientWidth - $('.sw-rooms-head').offsetWidth));
    rooms.style.height = `${innerHeight + travel}px`;
  };

  const header = $('[data-header]'), zoom = $('[data-zoom]');
  const darks = [hero, rooms, $('.sw-consult'), $('.sw-footer')];
  function tick() {
    const vh = innerHeight;
    // 헤더 아래가 어두운 구간이면 어두운 헤더를 쓴다.
    const under = darks.some(s => { const r = s.getBoundingClientRect(); return r.top <= 40 && r.bottom > 40; });
    header.classList.toggle('on-dark', scrollY > 30 && under);
    header.classList.toggle('solid', scrollY > 30 && !under);
    if (reduce) return;
    if (travel) {
      const r = rooms.getBoundingClientRect();
      const p = clamp(-r.top / travel);
      track.style.setProperty('--tx', `${(-p * travel).toFixed(1)}px`);
      bar.style.setProperty('--rp', p.toFixed(3));
    }
    if (zoom) {
      const r = zoom.parentElement.getBoundingClientRect();
      zoom.style.setProperty('--z', clamp((vh - r.top) / (vh + r.height)).toFixed(3));
    }
  }
  let q = false;
  const on = () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; tick(); }); } };
  addEventListener('scroll', on, { passive: true });
  addEventListener('resize', () => { sizeRooms(); on(); });
  addEventListener('load', () => { sizeRooms(); tick(); });
  sizeRooms();
  tick();
})();
