/* 소리블룸 선생님 대시보드 — 아이별 연습 기록을 30초마다 새로 불러와 보여 준다(바탕화면 앱 '소리블룸 선생님'). */
(function () {
  const $ = s => document.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = v => (Number.isFinite(+v) ? +v : 0);
  const PAIRS = window.SB_PAIRS, GROUPS = window.SB_GROUPS;
  const pairById = Object.fromEntries(PAIRS.map(p => [p.id, p]));
  const groupLabel = Object.fromEntries([...GROUPS.syl, ...GROUPS.jong, ...GROUPS.cho].map(g => [g.id, g.label]));
  const lbl = id => esc(SB_PAIR_LABEL(pairById[id]) || id);
  const DAY = 864e5;
  const fmt = iso => { const d = new Date(iso); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const daysAgo = iso => Math.floor((Date.now() - Date.parse(iso)) / DAY);
  const agoText = iso => { const n = daysAgo(iso); return n <= 0 ? '오늘' : n === 1 ? '어제' : `${n}일 전`; };
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 2200); }

  let kids = [], data = {}, selected = null, seen = null, timer = null, legacyMode = false;

  /* ---- 열쇠 ---- 바탕화면 앱(이 맥)에서는 비공개 폴더의 열쇠 파일을 바로 읽는다. 다른 곳에서는 한 번 입력. */
  async function getKey() {
    try { const r = await fetch('private/teacher-key.txt', { cache: 'no-store' }); if (r.ok) { const k = (await r.text()).trim(); if (k) return k; } } catch {}
    try { return localStorage.getItem('sb.teacherKey') || ''; } catch { return ''; }
  }
  async function gate() {
    const k = await getKey();
    if (k && await SBStore.checkTeacherKey(k) === true) return start(k);
    $('#keybox').classList.remove('hidden');
    $('#keyform').onsubmit = async e => {
      e.preventDefault(); const v = $('#key').value.trim(); if (!v) return;
      const ok = await SBStore.checkTeacherKey(v);
      if (ok === true) { try { localStorage.setItem('sb.teacherKey', v); } catch {} $('#keybox').classList.add('hidden'); start(v); }
      else $('#keyerr').textContent = ok === false ? '열쇠가 맞지 않아요.' : '서버에 연결하지 못했어요.';
    };
  }
  function start(k) {
    SBStore.setTeacherKey(k); $('#main').classList.remove('hidden');
    $('#reload').onclick = () => load(true);
    $('#auto').onchange = schedule;
    load(false); schedule();
  }
  function schedule() { clearInterval(timer); if ($('#auto').checked) timer = setInterval(() => load(false), 30000); }

  /* ---- 단계·신호 계산 ---- */
  function analyze(cfg, rows) {
    const all = SB_SESSIONS(rows), opens = all.filter(x => x.kind === 'open'), rs = all.filter(x => x.kind !== 'open');
    const full = rs.filter(x => !x.partial), cur = full.filter(x => SB_SAME_STAGE(x, cfg));   // 최신순
    const last = rs[0] || null, lastOpen = opens[0] || null;
    const sig = [];
    if (cur.length >= 2 && num(cur[0].pct) >= 85 && num(cur[1].pct) >= 85) sig.push(['up', '진급 기준 충족(85% 이상 2번)']);
    if (cur.length >= 2 && num(cur[0].pct) < 70 && num(cur[1].pct) < 70) sig.push(['down', '후퇴 기준(70% 미만 2번)']);
    if (!rs.length) sig.push(['idle', `아직 연습 없음 · 등록 ${Math.max(0, daysAgo(new Date(cfg.created || cfg.updated || Date.now()).toISOString()))}일째`]);
    else if (daysAgo(last.at) >= 7) sig.push(['idle', `${daysAgo(last.at)}일째 연습 없음`]);
    const agg = {};
    cur.forEach(s => Object.entries(s.byPair || {}).forEach(([id, b]) => { if (pairById[id]?.retired) return; const a = agg[id] || (agg[id] = [0, 0]); a[0] += num(b.first); a[1] += num(b.n); }));
    const weak = Object.entries(agg).filter(([, v]) => v[1] >= 3).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).slice(0, 3);
    const week = rs.filter(x => Date.now() - Date.parse(x.at) < 7 * DAY).length;
    return { all, opens, rs, full, cur, last, lastOpen, sig, agg, weak, week };
  }
  const stageText = cfg => {
    const gs = [...new Set((cfg.pairs || []).map(id => pairById[id]?.group).filter(Boolean))].map(g => (groupLabel[g] || g).split(' (')[0]);
    return `${gs.join(' · ')} — ${(cfg.pairs || []).length}쌍 · ${num(cfg.n)}문항 · ${+cfg.choices === 3 ? '3택1' : '2택1'} · 글자 ${cfg.showText === false ? '숨김' : '표시'}`;
  };

  /* ---- 불러오기 ---- */
  async function load(manual) {
    $('#stamp').textContent = '불러오는 중…';
    const lr = await SBStore.listChildren();
    kids = lr.children.filter(c => c && c.code);
    const fresh = [];
    await Promise.all(kids.map(async c => {
      const r = await SBStore.listResults(c.code);
      const before = data[c.code] ? data[c.code].all.length : null;
      data[c.code] = analyze(c, r.results || []);
      if (seen && before !== null && data[c.code].all.length > before) fresh.push(c.code);
    }));
    seen = true;
    legacyMode = !(await serverProtected());
    render(fresh);
    $('#stamp').textContent = (lr.online ? '마지막 확인 ' : '서버 연결 안 됨 · 이 맥에 저장된 것만 · ') + fmt(new Date().toISOString());
    if (fresh.length) toast(`새 기록: ${fresh.map(code => kids.find(k => k.code === code)?.nick || code).join(', ')}`);
    else if (manual) toast('새로 들어온 기록이 없어요');
  }
  async function serverProtected() {   // 보호 SQL(서버 함수)이 적용됐는지
    try {
      const r = await fetch(SUPABASE_CONFIG.url + '/rest/v1/rpc/sb_get_child', { method: 'POST', headers: { apikey: SUPABASE_CONFIG.anonKey, Authorization: 'Bearer ' + SUPABASE_CONFIG.anonKey, 'Content-Type': 'application/json' }, body: '{"p_code":"------"}' });
      return r.ok;
    } catch { return true; }
  }

  /* ---- 그리기 ---- */
  function render(fresh) {
    $('#notice').innerHTML = legacyMode ? '<div class="notice" style="margin-bottom:14px">⚠️ 보호 SQL이 아직 적용되지 않았어요. 기록은 정상으로 모이지만, 지금은 누구나 기록을 읽을 수 있는 상태예요.</div>' : '';
    const today = kids.reduce((n, c) => n + data[c.code].rs.filter(x => daysAgo(x.at) === 0).length, 0);
    const week = kids.reduce((n, c) => n + data[c.code].week, 0);
    const active = kids.filter(c => data[c.code].rs.some(x => Date.now() - Date.parse(x.at) < 7 * DAY)).length;
    $('#summary').innerHTML = [[kids.length, '등록한 아이'], [active, '이번 주 연습한 아이'], [week, '이번 주 연습 횟수'], [today, '오늘 연습 횟수']]
      .map(([v, t]) => `<div class="tile"><b>${v}</b><span>${t}</span></div>`).join('');
    const order = [...kids].sort((a, b) => (data[b.code].last?.at || '') < (data[a.code].last?.at || '') ? -1 : 1);
    $('#cards').innerHTML = order.map(c => {
      const d = data[c.code], bars = [...d.cur].slice(0, 8).reverse();
      return `<div class="kid ${selected === c.code ? 'sel' : ''} ${fresh.includes(c.code) ? 'fresh' : ''}" data-code="${esc(c.code)}">
        <div class="top"><span class="name">${esc(c.nick || '(별칭 없음)')}</span><span class="code">${esc(c.code)}</span></div>
        <div class="stage">${esc(stageText(c))}</div>
        ${d.sig.map(([k, t]) => `<span class="sig ${k}">${esc(t)}</span>`).join('')}${fresh.includes(c.code) ? '<span class="sig new">방금 새 기록</span>' : ''}
        <div class="bars">${bars.length ? bars.map(s => `<b class="${num(s.pct) < 70 ? 'low' : ''}" style="height:${Math.max(4, Math.min(100, num(s.pct)))}%" title="${esc(fmt(s.at))} ${num(s.pct)}%"></b>`).join('') : '<span class="none">지금 단계 기록 없음</span>'}</div>
        <div class="line">마지막 연습: <b>${d.last ? `${agoText(d.last.at)} · ${num(d.last.first)}/${num(d.last.n)} (${num(d.last.pct)}%)${d.last.partial ? ' · 중간 저장' : ''}` : '없음'}</b></div>
        <div class="line">링크 연 날: ${d.lastOpen ? agoText(d.lastOpen.at) : '기록 없음'}</div>
        ${d.weak.length ? `<div class="line muted">약한 쌍: ${d.weak.map(([id, v]) => `${lbl(id)} ${v[0]}/${v[1]}`).join(' · ')}</div>` : ''}
      </div>`;
    }).join('') || '<p class="muted">등록한 아이가 없어요.</p>';
    document.querySelectorAll('.kid').forEach(el => el.onclick = () => { selected = el.dataset.code; render([]); detail(); });
    if (selected) detail();
  }
  function detail() {
    const c = kids.find(k => k.code === selected); if (!c) return;
    const d = data[c.code], box = $('#detail'); box.classList.remove('hidden');
    let prev = null;
    const rows = d.rs.map(s => {
      const st = SB_STAGE(s), div = prev !== null && st !== prev ? '<tr class="div"><td colspan="5">── 이전 단계 ──</td></tr>' : ''; prev = st;
      const errs = (s.items || []).filter(i => i && !i.first), other = errs.filter(i => i.errType === 'other').length;
      return div + `<tr><td>${esc(fmt(s.at))}${s.partial ? ' <span class="partial">중간</span>' : ''}</td><td class="num">${num(s.first)}/${num(s.n)}${s.partial ? `<span class="muted"> /${num(s.planned)}</span>` : ''}</td><td class="num">${num(s.pct)}%</td><td>${num(s.choices) === 3 ? '3택1' : '2택1'}${(s.speeds || []).some(v => v !== 4) ? ` · 속도 ${esc((s.speeds || []).join('·'))}` : ''}</td><td class="muted">${errs.some(i => i.errType) ? `혼동 ${errs.length - other} · 다른 그림 ${other}` : ''}</td></tr>`;
    }).join('');
    const conf = {};
    d.cur.forEach(s => (s.items || []).forEach(i => { if (i && !i.first && i.firstPick && !pairById[i.pair]?.retired) { const k = `${i.target} → ${i.firstPick}`; conf[k] = (conf[k] || 0) + 1; } }));
    const confTop = Object.entries(conf).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const pairs = Object.entries(d.agg).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]);
    box.innerHTML = `<div class="row between"><h2>${esc(c.nick)} <span class="muted" style="font-size:14px">${esc(c.code)}</span></h2>
        <div class="row"><button class="btn ghost sm" id="copylink">부모 링크 복사</button><button class="btn ghost sm" id="close">닫기</button></div></div>
      <p class="muted">${esc(stageText(c))}</p>
      <p class="muted">완료 ${d.full.length}회 · 중간 저장 ${d.rs.length - d.full.length}회 · 링크 연 날 ${d.opens.length}일 · 이번 주 ${d.week}회</p>
      <div class="cols">
        <div><h3>연습 기록</h3><table><tr><th>날짜</th><th>맞힘</th><th>정확도</th><th>보기</th><th>첫 오답</th></tr>${rows || '<tr><td colspan="5" class="muted">아직 기록이 없어요</td></tr>'}</table></div>
        <div><h3>지금 단계 대립쌍별 정확도</h3><table><tr><th>대립쌍</th><th>맞힘</th><th>정확도</th></tr>${pairs.map(([id, v]) => { const p = Math.round(v[0] / v[1] * 100) || 0; return `<tr><td>${lbl(id)}</td><td class="num">${v[0]}/${v[1]}</td><td class="num" style="color:${p < 70 ? 'var(--danger)' : 'inherit'}">${p}%</td></tr>`; }).join('') || '<tr><td colspan="3" class="muted">지금 단계 기록 없음</td></tr>'}</table>
        <h3 style="margin-top:14px">자주 헷갈린 것 (들은 말 → 고른 그림)</h3><table>${confTop.map(([k, n]) => `<tr><td>${esc(k)}</td><td class="num">${n}번</td></tr>`).join('') || '<tr><td class="muted">없음</td></tr>'}</table></div>
      </div>`;
    $('#close').onclick = () => { selected = null; box.classList.add('hidden'); render([]); };
    $('#copylink').onclick = () => { const base = 'https://skdyddns-max.github.io/soribloom/'; const link = base + 'index.html?c=' + c.code + '#' + SBStore.encodeConfig(c); navigator.clipboard?.writeText(link).then(() => toast('링크를 복사했어요'), () => toast('복사하지 못했어요')); };
  }

  document.addEventListener('DOMContentLoaded', gate);
})();
