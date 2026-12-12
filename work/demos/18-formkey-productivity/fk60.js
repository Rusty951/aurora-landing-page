// Formkey v60: 검색창(본문과 창), 단축키, 메모, 집중 타이머, 문장 복사, 팀 문의 시연. 외부 전송 없음.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('ready')));
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.up').forEach(el => io.observe(el));

  // 메뉴
  const nav = $('#fk-nav'), menu = $('[data-menu]');
  const setMenu = open => { menu.setAttribute('aria-expanded', String(open)); nav.classList.toggle('open', open); document.body.style.overflow = open ? 'hidden' : ''; };
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));

  // 검색 명령
  const commands = [
    { id: 'search', title: 'Quick Search', sub: 'Files, notes & everyday commands', ko: '검색 파일 찾기 문서', icon: 'magnifying-glass', text: '필요한 작업을 찾아 목록에서 선택해 보세요.', meta: 'Apps / Files / Commands', go: 'search' },
    { id: 'notes', title: 'Quick Notes', sub: 'Capture a thought', ko: '메모 노트 작성 생각', icon: 'note-pencil', text: '떠오른 생각을 짧게 남겨보세요. 아래 메모 칸으로 이어집니다.', meta: 'Personal workspace', go: 'notes' },
    { id: 'focus', title: 'Focus Session', sub: 'A little room for deep work', ko: '집중 타이머 시간', icon: 'timer', text: '하나의 작업에 머무르는 시간을 만들어보세요.', meta: '25 minute session', go: 'focus' },
    { id: 'clipboard', title: 'Snippets', sub: 'Your everyday words', ko: '복사 클립보드 문장 텍스트', icon: 'clipboard-text', text: '자주 쓰는 문장을 가까이 두고 꺼내 쓰세요.', meta: 'Sample text / local preview', go: 'snippets' },
    { id: 'brief', title: 'Project Brief', sub: 'Studio / Spring workspace', ko: '프로젝트 기획 문서', icon: 'file-text', text: '작업의 목적과 다음 할 일을 한곳에 정리합니다.', meta: 'Demo document / Updated today' },
    { id: 'calendar', title: 'Weekly Planning', sub: 'Make space for the week', ko: '일정 달력 주간 계획', icon: 'calendar-blank', text: '이번 주에 집중할 일을 작게 나눠봅니다.', meta: 'Demo schedule / Personal' },
    { id: 'files', title: 'Recent Files', sub: 'Keep it within reach', ko: '최근 파일 자료 찾기', icon: 'folder-open', text: '자주 찾는 작업 자료를 한곳에서 살펴보세요.', meta: '3 example files' },
  ];
  const samples = {
    brief: ['봄 컬렉션 촬영', '목적　새 유리잔의 두께와 색을 담기', '장면　아침 식탁의 잔과 창가의 그림자', '다음 작업　배경 천 고르기'],
    calendar: ['이번 주 작업', '월　촬영 구도 그리기', '수　자연광 테스트', '금　표지 사진 고르기'],
    files: ['최근 파일', '01　유리잔 연출안.pdf', '02　창가의 그림자.jpg', '03　촬영 목록.txt']
  };
  const launcher = $('#fk-launcher');

  function makePalette(root) {
    const input = $('[data-input]', root), list = $('[data-results]', root), preview = $('[data-preview]', root);
    let shown = commands, sel = 0;
    function activate(command) {
      if (!command) return;
      if (command.go) {
        if (command.go === 'search' && root.dataset.palette === 'inline') {
          input.select();
          return;
        }
        openTool(command.go);
        return;
      }
      const lines = samples[command.id];
      if (!lines) return;
      preview.innerHTML = '<small>FORMKEY　/　시연 자료</small><h3>' + esc(lines[0]) + '</h3>' +
        lines.slice(1).map(line => '<p class="fk-line">' + esc(line) + '</p>').join('') +
        '<button class="fk-small-btn light" type="button" data-back>검색으로 돌아가기</button>';
      $('[data-back]', preview).focus();
    }
    const draw = () => {
      const q = input.value.trim().toLowerCase();
      shown = commands.filter(c => `${c.title} ${c.sub} ${c.ko}`.toLowerCase().includes(q));
      sel = Math.min(sel, Math.max(0, shown.length - 1));
      list.innerHTML = shown.length
        ? `<p class="grp" lang="en">${q ? 'Search results' : 'Suggested commands'}</p>` + shown.map((c, i) => `<button type="button" class="fk-opt" role="option" id="${root.dataset.palette}-${c.id}" aria-selected="${i === sel}" data-i="${i}"><span class="ic"><img src="assets/icons/${c.icon}.svg" alt=""></span><span><b lang="en">${c.title}</b><small lang="en">${c.sub}</small></span><span class="go" aria-hidden="true">↵</span></button>`).join('')
        : '<p class="fk-empty">일치하는 작업이 없습니다. 검색어를 바꿔보세요.</p>';
      input.setAttribute('aria-activedescendant', shown[sel] ? `${root.dataset.palette}-${shown[sel].id}` : '');
      show();
    };
    const show = () => {
      const c = shown[sel];
      if (!c) { preview.innerHTML = ''; return; }
      preview.innerHTML = `<span class="pv-ic"><img src="assets/icons/${c.icon}.svg" alt=""></span><h3 lang="en">${esc(c.title)}</h3><p>${esc(c.text)}</p>${c.go ? `<button type="button" class="fk-small-btn light" data-open-tool="${c.go}">열기</button>` : '<button type="button" class="fk-small-btn light" data-sample>예시 열기</button>'}<p class="meta" lang="en">${esc(c.meta)}</p>`;
      preview.classList.remove('pop'); void preview.offsetWidth; preview.classList.add('pop');
    };
    const move = d => { if (!shown.length) return; sel = (sel + d + shown.length) % shown.length; $$('.fk-opt', list).forEach((o, i) => o.setAttribute('aria-selected', String(i === sel))); input.setAttribute('aria-activedescendant', `${root.dataset.palette}-${shown[sel].id}`); $$('.fk-opt', list)[sel]?.scrollIntoView({ block: 'nearest' }); show(); };
    input.addEventListener('input', () => { sel = 0; draw(); });
    input.addEventListener('keydown', e => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Escape' && launcher.open && launcher.contains(input)) {
        e.preventDefault();
        launcher.close();
        return;
      }
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      if (e.key === 'Enter') { e.preventDefault(); activate(shown[sel]); }
    });
    list.addEventListener('click', e => { const b = e.target.closest('.fk-opt'); if (!b) return; sel = +b.dataset.i; move(0);
      if (matchMedia('(max-width: 760px)').matches) activate(shown[sel]); });
    preview.addEventListener('click', e => { if (e.target.closest('[data-back]')) { show(); input.focus(); return; }
      if (e.target.closest('[data-open-tool],[data-sample]')) activate(shown[sel]); });
    draw();
    return { input, reset() { input.value = ''; sel = 0; draw(); } };
  }
  const inline = makePalette($('[data-palette="inline"]'));
  const dlg = makePalette($('[data-palette="dialog"]'));

  let opener = null;
  const openLauncher = from => { opener = from || document.activeElement; dlg.reset(); if (!launcher.open) launcher.showModal(); dlg.input.focus(); };
  launcher.addEventListener('close', () => opener?.focus?.());
  launcher.addEventListener('click', e => { if (e.target === launcher) launcher.close(); });
  $$('[data-close]', launcher).forEach(b => b.addEventListener('click', () => launcher.close()));
  $$('[data-launch]').forEach(b => b.addEventListener('click', () => {
    b.classList.add('pressed'); setTimeout(() => b.classList.remove('pressed'), 160);
    openLauncher(b);
  }));
  addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      $$('.fk-key').forEach(k => { k.classList.add('pressed'); setTimeout(() => k.classList.remove('pressed'), 180); });
      launcher.open ? launcher.close() : openLauncher();
    }
    if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { setMenu(false); menu.focus(); }
  });

  // 도구 열기: 해당 칸으로 이동하고 바로 쓸 수 있게 한다.
  function openTool(id) {
    if (launcher.open) { opener = null; launcher.close(); }
    if (id === 'search') { inline.reset(); $('#search').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); setTimeout(() => inline.input.focus({ preventScroll: true }), reduce ? 0 : 600); return; }
    const el = document.getElementById(id);
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    const target = id === 'notes' ? $('[data-note]') : id === 'focus' ? $('[data-timer-toggle]') : $('[data-snip]');
    setTimeout(() => target.focus({ preventScroll: true }), reduce ? 0 : 600);
  }
  $$('[data-go]').forEach(b => b.addEventListener('click', () => openTool(b.dataset.go)));

  // 메모
  const note = $('[data-note]'), noteStatus = $('[data-note-status]');
  let saved = note.value;
  $('[data-note-save]').addEventListener('click', () => { saved = note.value; noteStatus.textContent = '메모를 남겼습니다. 이 시연 안에서만 유지됩니다.'; });
  note.addEventListener('input', () => { noteStatus.textContent = note.value === saved ? '새로고침 전까지 이 시연 안에서만 유지됩니다.' : '남기지 않은 변경이 있습니다.'; });

  // 집중 타이머
  const timerEl = $('[data-timer]'), tToggle = $('[data-timer-toggle]');
  let left = 25 * 60, tid = null;
  const paint = () => { timerEl.textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`; };
  const stop = () => { clearInterval(tid); tid = null; tToggle.textContent = left < 1500 ? '이어서' : '시작'; timerEl.classList.remove('running'); };
  tToggle.addEventListener('click', () => {
    if (tid) { stop(); return; }
    tToggle.textContent = '잠시 멈춤'; timerEl.classList.add('running');
    tid = setInterval(() => { left = Math.max(0, left - 1); paint(); if (!left) { stop(); tToggle.textContent = '시작'; } }, 1000);
  });
  $('[data-timer-reset]').addEventListener('click', () => { stop(); left = 25 * 60; paint(); tToggle.textContent = '시작'; });

  // 문장 복사
  const out = $('[data-snip-out]');
  $$('[data-snip]').forEach(b => b.addEventListener('click', async () => {
    const text = b.dataset.snip;
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch { ok = false; }
    $$('[data-snip]').forEach(x => x.classList.toggle('copied', x === b));
    out.textContent = ok ? `복사했습니다: ${text}` : `이 브라우저에서는 복사를 막았습니다. 문장: ${text}`;
  }));

  // 팀 문의 시연
  const team = $('#fk-team'), tf = $('[data-team-form]'), done = $('[data-team-done]'), terr = $('.fk-err', tf);
  let teamOpener = null;
  $$('[data-team]').forEach(b => b.addEventListener('click', () => { teamOpener = b; tf.hidden = false; done.hidden = true; team.showModal(); tf.elements.team.focus(); }));
  $$('[data-close]', team).forEach(b => b.addEventListener('click', () => team.close()));
  team.addEventListener('close', () => { tf.reset(); terr.hidden = true; $$('[aria-invalid]', tf).forEach(x => x.removeAttribute('aria-invalid')); teamOpener?.focus(); });
  tf.addEventListener('submit', e => {
    e.preventDefault();
    const bad = ['team', 'email'].map(n => tf.elements[n]).filter(el => !el.value.trim() || !el.checkValidity());
    ['team', 'email'].forEach(n => tf.elements[n].setAttribute('aria-invalid', String(bad.includes(tf.elements[n]))));
    terr.hidden = !bad.length;
    if (bad.length) { bad[0].focus(); return; }
    tf.hidden = true; done.hidden = false; $('button', done).focus();
  });

  // 헤더와 배경 시차
  const header = $('[data-header]'), darks = $$('.fk-stage, .fk-teams, .fk-footer'), stageImg = $('.fk-stage-bg img');
  function tick() {
    const under = darks.some(s => { const r = s.getBoundingClientRect(); return r.top <= 40 && r.bottom > 40; });
    header.classList.toggle('on-dark', under);
    header.classList.toggle('solid', scrollY > 30 && !under);
    if (!reduce && stageImg) { const r = stageImg.parentElement.getBoundingClientRect(); stageImg.style.setProperty('--sy', `${(r.top * -.08).toFixed(1)}px`); }
  }
  let q = false;
  addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; tick(); }); } }, { passive: true });
  tick();
})();
