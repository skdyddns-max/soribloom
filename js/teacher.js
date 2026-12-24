/* 소리블룸 — 선생님 화면(선생님 열쇠 · 아동 설정 · 링크 · 결과) */
(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = v => (Number.isFinite(+v) ? +v : 0);
  const lbl = id => esc(SB_PAIR_LABEL(pairById[id]) || id);
  const PAIRS = window.SB_PAIRS, GROUPS = window.SB_GROUPS;
  const pairById = Object.fromEntries(PAIRS.map(p => [p.id, p]));
  const groupLabel = Object.fromEntries([...GROUPS.syl, ...GROUPS.jong, ...GROUPS.cho].map(g => [g.id, g.label]));
  let children = [], current = null, editing = null;

  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 1800); }
  const fmtDate = iso => { const d = new Date(iso); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const genCode = () => { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 6; i++) s += A[Math.floor(Math.random() * A.length)]; return s; };

  /* ---- 선생님 열쇠 ---- 서버 함수가 열쇠를 확인한다(화면 PIN은 보호 수단이 아니어서 없앰). 이 기기에만 기억. */
  const KEY_LS = 'sb.teacherKey';
  const getSaved = () => { try { return localStorage.getItem(KEY_LS) || ''; } catch { return ''; } };
  const saveKey = k => { try { localStorage.setItem(KEY_LS, k); } catch {} };
  function enter(k) { SBStore.setTeacherKey(k); $('#t-pin').classList.add('hidden'); $('#t-main').classList.remove('hidden'); boot(); }
  async function gate() {
    let saved = getSaved();
    // 이 맥에서 연 화면(바탕화면 앱)이면 비공개 폴더의 열쇠를 바로 읽는다 — 공개 사이트에는 이 파일이 없다(바탕화면 대시보드와 같은 방식)
    if (!saved && ['127.0.0.1', 'localhost'].includes(location.hostname)) { try { const r = await fetch('private/teacher-key.txt', { cache: 'no-store' }); if (r.ok) saved = (await r.text()).trim(); } catch {} }
    if (saved && await SBStore.checkTeacherKey(saved) === true) return enter(saved);
    $('#t-pin').classList.remove('hidden');
    $('#pinform').onsubmit = async e => {
      e.preventDefault();
      const k = $('#pin').value.trim(); if (!k) return;
      $('#pinerr').textContent = '확인 중…';
      const ok = await SBStore.checkTeacherKey(k);
      if (ok === true) { saveKey(k); $('#pinerr').textContent = ''; enter(k); }
      else $('#pinerr').textContent = ok === false ? '열쇠가 맞지 않아요.' : '서버에 연결하지 못했어요. 잠시 뒤 다시 해 주세요.';
    };
  }
  $('#logout') && ($('#logout').onclick = () => { try { localStorage.removeItem(KEY_LS); } catch {} location.reload(); });

  /* ---- 탭 ---- */
  function showTab(k) {
    $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === k));
    $('#tab-list').classList.toggle('hidden', k !== 'list');
    $('#tab-new').classList.toggle('hidden', k !== 'new');
    $('#tab-detail-body').classList.toggle('hidden', k !== 'detail');
    if (k === 'detail') $('#tab-detail').classList.remove('hidden');
    window.scrollTo(0, 0);
  }

  /* ---- 목록 ---- */
  async function loadList() {
    const r = await SBStore.listChildren(); children = r.children;
    $('#online').textContent = r.online ? '● 서버 연결됨' : '○ 서버 연결 안 됨(로컬)';
    $('#netnotice').innerHTML = r.online ? '' : `<div class="notice" style="margin-bottom:12px">⚠️ Supabase에 연결되지 않아 이 브라우저에 저장된 목록만 보여요. 링크는 설정이 동봉돼 있어 부모님 폰에서는 정상 작동하지만, 결과는 서버가 복구된 뒤 수집돼요.${r.error ? ` <span class="muted">(${esc(r.error)})</span>` : ''}</div>`;
    $('#children').innerHTML = children.length ? children.map(c => `
      <div class="item" data-code="${esc(c.code)}">
        <span style="font-size:22px">🧒</span>
        <div class="grow"><div class="title">${esc(c.nick || '(별칭 없음)')} <span class="muted">· ${esc(c.code)}</span></div>
        <div class="meta">${num((c.pairs || []).length)}쌍 · ${num(c.n)}문항 · ${esc([...new Set((c.pairs || []).map(id => pairById[id]?.group))].map(g => groupLabel[g]?.split(' ')[0]).join(', '))}</div></div>
        <span class="muted">›</span>
      </div>`).join('') : '<p class="muted">아직 등록한 아동이 없어요. ‘＋ 새 아동’에서 만들어 주세요.</p>';
    $$('#children .item').forEach(el => el.onclick = () => openDetail(el.dataset.code));
  }

  /* ---- 새 아동 폼 ---- */
  function renderGroups() {
    const box = (kind) => GROUPS[kind].map(g => {
      const ps = PAIRS.filter(p => p.group === g.id && !p.retired);
      return `<div class="group-box" data-g="${g.id}">
        <label class="chk"><input type="checkbox" class="gchk" data-g="${g.id}"><span><b>${g.label}</b><br><span class="desc">${g.desc}</span></span></label>
        <div class="pairs">${ps.map(p => `<label><input type="checkbox" class="pchk" data-g="${g.id}" value="${p.id}">${SB_PAIR_LABEL(p)}</label>`).join('')}</div>
      </div>`;
    }).join('');
    $('#groups-syl').innerHTML = box('syl'); $('#groups-jong').innerHTML = box('jong'); $('#groups-cho').innerHTML = box('cho');
    $$('.gchk').forEach(g => g.onchange = () => { $$(`.pchk[data-g="${g.dataset.g}"]`).forEach(p => p.checked = g.checked); count(); });
    $$('.pchk').forEach(p => p.onchange = () => { const g = p.dataset.g; $(`.gchk[data-g="${g}"]`).checked = $$(`.pchk[data-g="${g}"]`).every(x => x.checked); count(); });
  }
  /* 아티렌즈에서 넘어온 소리 짝(?pre=ㅈ>ㄷ,받침ㄱ,받침ㅇ>ㄴ) → 맞는 대립쌍을 미리 골라 둔다. 주소에는 소리 짝만 있고 아이 이름은 없다. */
  const JREP = { 'ㄲ': 'ㄱ', 'ㅋ': 'ㄱ', 'ㅅ': 'ㄷ', 'ㅆ': 'ㄷ', 'ㅈ': 'ㄷ', 'ㅊ': 'ㄷ', 'ㅌ': 'ㄷ', 'ㅎ': 'ㄷ', 'ㅍ': 'ㅂ' };
  const jrep = c => JREP[c] || c;
  function contrast(a, b) {      // 두 낱말이 딱 한 자리만 다를 때 그 대립을 글자로: 'ㅈ>ㄷ' · '받침ㄱ' · '받침ㅇ>ㄴ'
    const A = [...a].map(SB_JAMO), B = [...b].map(SB_JAMO); if (A.length !== B.length) return [];
    const d = []; A.forEach((x, i) => [0, 1, 2].forEach(k => { if ((x[k] || '') !== (B[i][k] || '')) d.push([k, x[k] || '', B[i][k] || '']); }));
    if (d.length !== 1) return [];
    const [k, x, y] = d[0];
    if (k === 0) return [x + '>' + y, y + '>' + x];
    if (k === 2) return (!x || !y) ? ['받침' + jrep(x || y)] : ['받침' + jrep(x) + '>' + jrep(y), '받침' + jrep(y) + '>' + jrep(x)];
    return [];
  }
  function prefill() {
    const want = (new URLSearchParams(location.search).get('pre') || '').split(',').map(t => t.trim()).filter(t => /^(받침)?[ㄱ-ㅎ](>[ㄱ-ㅎ])?$/.test(t)).slice(0, 30);
    if (!want.length) return;
    const hit = new Set(), ids = new Set();
    PAIRS.filter(p => !p.retired && !p.count).forEach(p => {
      const ws = [p.a, p.b, p.c].filter(Boolean), cs = new Set();
      ws.forEach((x, i) => ws.slice(i + 1).forEach(y => contrast(x, y).forEach(c => cs.add(c))));
      want.forEach(t => { if (cs.has(t)) { hit.add(t); ids.add(p.id); } });
    });
    $$('.pchk').forEach(p => p.checked = ids.has(p.value));
    $$('.gchk').forEach(g => g.checked = $$(`.pchk[data-g="${g.dataset.g}"]`).every(x => x.checked));
    count(); showTab('new');
    const miss = want.filter(t => !hit.has(t)), note = document.createElement('div');
    note.id = 'prenote'; note.style.cssText = 'background:#FFF4D6;border:1px solid #E0A800;border-radius:12px;padding:10px 14px;margin:10px 0;font-size:15px;line-height:1.6';
    note.innerHTML = `<b>아티렌즈에서 넘어온 소리</b>: ${want.map(esc).join(' · ')}<br>` + (ids.size ? `맞는 대립쌍 <b>${ids.size}개</b>를 골라 두었어요. 별칭을 쓰고 저장하면 링크가 만들어져요.` : '맞는 대립쌍이 아직 없어요. 아래에서 직접 골라 주세요.')
      + (miss.length && ids.size ? `<br><span style="color:#8a6d00">소리블룸에 아직 없는 대립: ${miss.map(esc).join(' · ')}</span>` : '');
    $('#formtitle').after(note);
  }
  function selected() { return $$('.pchk:checked').map(p => p.value); }
  function count() { const n = selected().length; $('#selcount').textContent = n ? `선택된 대립쌍 ${n}개` : '대립쌍을 1개 이상 선택해 주세요.'; }
  function fillForm(c) {
    editing = c || null; $('#formtitle').textContent = c ? `목표 수정 · ${c.nick}` : '새 아동';
    $('#nick').value = c?.nick || ''; $('#n').value = c?.n || 10; $('#retry').checked = c ? !!c.retry : true; $('#choices').value = c && +c.choices === 3 ? '3' : '2';
    $('#showText').checked = c ? c.showText !== false : true; $('#showJamo').checked = c ? c.showJamo !== false : true;
    const set = new Set(c?.pairs || []); $$('.pchk').forEach(p => p.checked = set.has(p.value));
    $$('.gchk').forEach(g => g.checked = $$(`.pchk[data-g="${g.dataset.g}"]`).every(x => x.checked));
    count();
  }
  async function save() {
    const pairs = selected(); if (!pairs.length) { toast('대립쌍을 선택해 주세요'); return; }
    const nick = $('#nick').value.trim(); if (!nick) { toast('별칭을 입력해 주세요'); $('#nick').focus(); return; }
    const c = { ...(editing || { code: genCode(), created: Date.now() }), nick, pairs, n: +$('#n').value, choices: +$('#choices').value, retry: $('#retry').checked, showText: $('#showText').checked, showJamo: $('#showJamo').checked, updated: Date.now() };
    $('#save').disabled = true; const r = await SBStore.saveChild(c); $('#save').disabled = false;
    toast(r.online ? '저장했어요' : '이 브라우저에 저장했어요(서버 미연결)');
    await loadList(); openDetail(c.code);
  }

  /* ---- 상세 ---- */
  async function openDetail(code) {
    current = children.find(c => c.code === code) || await SBStore.getChild(code); if (!current) return;
    showTab('detail');
    $('#d-title').textContent = `${current.nick} · ${current.code}`;
    $('#d-meta').textContent = `${current.n}문항/세트 · ${+current.choices === 3 ? '3택1' : '2택1'} · 재시도 ${current.retry ? '켬' : '끔'} · 글자 ${current.showText === false ? '숨김' : '표시'} · 만든 날 ${new Date(current.created).toLocaleDateString('ko-KR')}`;
    $('#d-targets').innerHTML = current.pairs.map(id => `<span class="chip wash">${lbl(id)}</span>`).join('');
    const link = SBStore.childLink(current); $('#d-link').value = link;
    $('#qr').innerHTML = ''; if (window.qrcode) { try { const q = qrcode(0, 'M'); q.addData(link); q.make(); $('#qr').innerHTML = q.createSvgTag({ cellSize: 3, margin: 3, scalable: true }); $('#qr svg').style.width = '200px'; } catch (e) { $('#qr').innerHTML = '<p class="muted">QR을 만들 수 없어요(링크가 너무 길어요)</p>'; } }
    $('#copy').onclick = () => navigator.clipboard.writeText(link).then(() => toast('링크를 복사했어요'));
    $('#copymsg').onclick = () => navigator.clipboard.writeText(`[소리블룸 홈워크] ${current.nick} 어머님/아버님, 오늘 배운 소리 구별 연습이에요. 하루 1~2번, 아이가 소리를 듣고 그림을 누르게 해 주세요. 끝나면 결과가 저에게 자동으로 전달돼요 🌱\n${link}`).then(() => toast('안내 문구를 복사했어요'));
    $('#share').onclick = () => { if (navigator.share) navigator.share({ title: '소리블룸', text: `${current.nick} 소리 구별 연습`, url: link }).catch(() => {}); else { navigator.clipboard.writeText(link); toast('링크를 복사했어요'); } };
    $('#preview').onclick = () => window.open(link, '_blank');
    $('#edit').onclick = () => { fillForm(current); showTab('new'); };
    $('#del').onclick = async () => { if (confirm(`${current.nick}(${current.code}) 설정을 삭제할까요? 기록은 서버에 남아요.`)) { await SBStore.deleteChild(current.code); toast('삭제했어요'); await loadList(); showTab('list'); } };
    renderResults(code);
  }
  async function renderResults(code) {
    $('#d-sessions').innerHTML = '<p class="muted">불러오는 중…</p>';
    const r = await SBStore.listResults(code);
    const all = SB_SESSIONS(r.results), opens = all.filter(x => x.kind === 'open'), rs = all.filter(x => x.kind !== 'open');
    const full = rs.filter(x => !x.partial), parts = rs.filter(x => x.partial);
    const lastOpen = opens.length ? fmtDate(opens[0].at) : '없음';
    $('#d-count').textContent = `완료 ${full.length}회 · 중간 저장 ${parts.length}회 · 링크 연 날 ${opens.length}일(최근 ${lastOpen})${r.online ? '' : ' (로컬)'}`;
    if (!rs.length) { $('#d-trend').innerHTML = '<p class="muted" style="margin:auto">아직 기록이 없어요</p>'; $('#d-pairs').innerHTML = ''; $('#d-sessions').innerHTML = '<p class="muted">부모님이 연습을 하면 여기에 쌓여요.</p>'; return; }
    const cur = full.filter(x => SB_SAME_STAGE(x, current));
    const asc = [...cur].reverse().slice(-20);
    $('#d-trend').innerHTML = asc.length ? asc.map(s => `<b class="${num(s.pct) < 60 ? 'low' : ''}" style="height:${Math.max(6, Math.min(100, num(s.pct)))}%" title="${esc(fmtDate(s.at))} ${num(s.pct)}%"></b>`).join('') : '<p class="muted" style="margin:auto">지금 단계로 끝까지 한 기록이 아직 없어요</p>';
    const agg = {}; cur.forEach(s => Object.entries(s.byPair || {}).forEach(([id, b]) => { if (pairById[id]?.retired) return; const a = agg[id] || (agg[id] = { n: 0, first: 0 }); a.n += num(b.n); a.first += num(b.first); }));
    $('#d-pairs').innerHTML = '<tr><th>대립쌍 (지금 단계)</th><th>맞힘</th><th>정확도</th></tr>' + Object.entries(agg).sort((a, b) => (a[1].first / a[1].n) - (b[1].first / b[1].n)).map(([id, a]) => {
      const p = pairById[id] || {}, pct = Math.round(a.first / a.n * 100) || 0;
      return `<tr><td>${lbl(id)} <span class="muted">${esc(groupLabel[p.group]?.split(' ')[0] || '')}</span></td><td class="num">${a.first}/${a.n}</td><td style="width:40%"><div class="row" style="gap:6px"><div class="bar ${pct < 60 ? 'low' : ''}" style="flex:1"><b style="width:${pct}%"></b></div><span class="num" style="min-width:38px;text-align:right">${pct}%</span></div></td></tr>`;
    }).join('');
    let prevStage = null;
    $('#d-sessions').innerHTML = rs.map(s => {
      const st = SB_STAGE(s), divider = prevStage !== null && st !== prevStage ? '<div class="muted" style="font-size:12px;margin:6px 0 2px">── 이전 단계 ──</div>' : ''; prevStage = st;
      const worst = Object.entries(s.byPair || {}).filter(([, b]) => b.first < b.n).map(([id, b]) => `${lbl(id)} ${num(b.first)}/${num(b.n)}`).join(', ');
      const errs = (s.items || []).filter(i => i && !i.first), other = errs.filter(i => i.errType === 'other').length;
      const errNote = errs.length && errs.some(i => i.errType) ? `<br><span class="muted" style="font-size:12px">첫 오답 ${errs.length}개 중 비슷한 소리 혼동 ${errs.length - other} · 다른 그림 ${other}</span>` : '';
      const chips = (num(s.choices) === 3 ? '<br><span class="chip warn" style="min-height:22px;font-size:12px">3택1</span>' : '') + (s.partial ? '<br><span class="chip danger" style="min-height:22px;font-size:12px">중간 저장</span>' : '') + ((s.speeds || []).some(v => v !== 4) ? `<br><span class="chip wash" style="min-height:22px;font-size:12px">속도 ${esc((s.speeds || []).join('·'))}</span>` : '');
      return divider + `<div class="session"><span class="muted">${esc(fmtDate(s.at))}${chips}</span><span>${num(s.first)}/${num(s.n)}${s.partial ? ` <span class="muted">(${num(s.planned)}문항 중)</span>` : ''}${num(s.second) ? ` <span class="muted">(+${num(s.second)} 재시도)</span>` : ''}${worst ? `<br><span class="muted" style="font-size:13px">틀린 쌍: ${worst}</span>` : ''}${errNote}</span><span class="pct">${num(s.pct)}%</span></div>`;
    }).join('');
  }

  async function boot() {
    renderGroups(); fillForm(null);
    prefill();
    $$('.tabs button').forEach(b => b.onclick = () => { if (b.dataset.tab === 'new') fillForm(null); showTab(b.dataset.tab); });
    $('#save').onclick = save; $('#cancel').onclick = () => showTab(current ? 'detail' : 'list');
    $('#refresh').onclick = loadList;
    await loadList();
    const qs = new URLSearchParams(location.search); if (qs.get('c')) openDetail(qs.get('c'));
  }
  document.addEventListener('DOMContentLoaded', gate);
})();
