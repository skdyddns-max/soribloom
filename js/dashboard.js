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
    // 진급·후퇴 판단은 선생님이 설정을 마지막으로 바꾼 뒤의 기록만 쓴다(바꾸기 전 점수로 또 올리지 않게)
    const since = num(cfg.updated), judge = cur.filter(x => !since || Date.parse(x.at) >= since);
    if (judge.length >= 2 && num(judge[0].pct) >= 85 && num(judge[1].pct) >= 85) sig.push(['up', '진급 기준 충족(85% 이상 2번)']);
    if (judge.length >= 2 && num(judge[0].pct) < 70 && num(judge[1].pct) < 70) sig.push(['down', '후퇴 기준(70% 미만 2번)']);
    if (!rs.length) sig.push(['idle', `아직 연습 없음 · 등록 ${Math.max(0, daysAgo(new Date(cfg.created || cfg.updated || Date.now()).toISOString()))}일째`]);
    else if (daysAgo(last.at) >= 7) sig.push(['idle', `${daysAgo(last.at)}일째 연습 없음`]);
    const agg = {};
    cur.forEach(s => Object.entries(s.byPair || {}).forEach(([id, b]) => { if (pairById[id]?.retired) return; const a = agg[id] || (agg[id] = [0, 0]); a[0] += num(b.first); a[1] += num(b.n); }));
    const weak = Object.entries(agg).filter(([, v]) => v[1] >= 3 && v[0] / v[1] < 0.85).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).slice(0, 3);
    const week = rs.filter(x => Date.now() - Date.parse(x.at) < 7 * DAY).length;
    // 옛 앱에 멈춘 폰: 가장 최근 기록의 앱 버전이 v11(인터넷 먼저 받는 방식) 전이면
    const lastVer = ((rs.find(x => x.ver) || all.find(x => x.ver)) || {}).ver,   // 연습한 앱의 버전이 기준(링크 열기만 새 창에서 했을 수 있음)
     oldApp = lastVer && +lastVer < 11 ? +lastVer : 0;
    if (oldApp) sig.push(['old', `폰이 옛 앱(v${oldApp})에 멈춤`]);
    const res = { all, opens, rs, full, cur, last, lastOpen, sig, agg, weak, week, oldApp };
    res.next = nextStep(cfg, res);
    return res;
  }

  /* ---- 다음 단계 추천 ---- 진급(85% 이상 2번)·후퇴(70% 미만 2번) 때 한 칸만 바꾸는 안을 만든다. 적용은 선생님이 누를 때만. */
  const LADDER = { syl: [['big', 'len', 'vow']], jong: [['k', 'n', 't', 'l', 'm', 'p', 'ng', 'jong2', 'lc', 'cc']], cho: [['jd', 'jd2'], ['affr', 'jjc1', 'jjc2', 'jjc3'], ['front'], ['stop'], ['asp']] };
  const ADD_MAX = 4, PAIRS_MAX = 24;
  const groupOf = id => pairById[id]?.group, kindOf = id => pairById[id]?.kind;
  const shortCfg = c => ({ pairs: [...(c.pairs || [])], n: c.n, choices: c.choices, showText: c.showText, showJamo: c.showJamo, retry: c.retry });
  function nextStep(cfg, a) {
    const up = a.sig.some(s => s[0] === 'up'), down = a.sig.some(s => s[0] === 'down');
    if (!up && !down) return null;
    const pairs = cfg.pairs || [], foil3 = +cfg.choices === 3 && pairs.some(id => !pairById[id]?.c);
    if (down) {
      if (cfg.retry === false) return { dir: 'down', text: "틀렸을 때 '한 번 더 듣기' 도움을 다시 켜기", patch: { retry: true } };
      if (foil3) return { dir: 'down', text: '보기 3개 → 2개로 줄이기', patch: { choices: 2 } };
      if (cfg.showText === false && kindOf(pairs[0]) !== 'cho') return { dir: 'down', text: '그림 밑 글자 다시 보여 주기', patch: { showText: true, showJamo: true } };
      if (cfg.prev) return { dir: 'down', text: '지난번 올리기 전 설정으로 되돌리기', undo: true };
      const worst = a.weak[0]; return { dir: 'down', text: worst ? `자동으로 바꿀 것이 없어요. 가장 약한 쌍(${SB_PAIR_LABEL(pairById[worst[0]])})을 치료실에서 먼저 다뤄 주세요.` : '자동으로 바꿀 것이 없어요.', none: true };
    }
    if (cfg.showText !== false) return { dir: 'up', text: '그림 밑 글자·자모 숨기기 (귀로만 구별)', patch: { showText: false, showJamo: false } };
    const kind = kindOf(pairs[0]); const have = new Set(pairs), groups = new Set(pairs.map(groupOf));
    for (const chain of LADDER[kind] || []) {
      if (!chain.some(g => groups.has(g))) continue;
      const top = Math.max(...chain.map((g, i) => groups.has(g) ? i : -1));
      for (const g of chain.slice(top)) {
        const add = PAIRS.filter(p => p.group === g && !p.retired && !p.count && !have.has(p.id)).slice(0, ADD_MAX).map(p => p.id);
        if (!add.length) continue;
        let keep = [...pairs];
        const mastered = Object.entries(a.agg).filter(([id, v]) => v[1] >= 5 && v[0] / v[1] >= 0.9).sort((x, y) => y[1][0] / y[1][1] - x[1][0] / x[1][1]).map(([id]) => id);
        const drop = [];
        while (keep.length + add.length > PAIRS_MAX && mastered.length) { const id = mastered.shift(); keep = keep.filter(x => x !== id); drop.push(id); }
        const gl = (groupLabel[g] || g).split(' (')[0];
        return { dir: 'up', text: `새 소리 ${add.length}쌍 더하기 — ${gl}: ${add.map(id => SB_PAIR_LABEL(pairById[id])).join(', ')}${drop.length ? ` (다 익힌 ${drop.length}쌍은 빼기: ${drop.map(id => SB_PAIR_LABEL(pairById[id])).join(', ')})` : ''}`, patch: { pairs: [...keep, ...add] } };
      }
    }
    return { dir: 'up', text: '지금 목표의 마지막 단계예요. 듣기는 유지하고 말하기 연습으로 넘어갈 때예요.', none: true };
  }
  async function applyStep(c, step) {
    let cfg;
    if (step.undo) { if (!c.prev) return; cfg = { ...c, ...c.prev }; delete cfg.prev; delete cfg.prev_at; }
    else cfg = { ...c, ...step.patch, prev: shortCfg(c), prev_at: Date.now() };
    cfg.updated = Date.now();
    const r = await SBStore.saveChild(cfg);
    toast(r.online ? '바꿨어요. 아이가 다음에 링크를 열면 새 설정으로 연습해요.' : '서버에 저장하지 못했어요. 인터넷을 확인해 주세요.');
    load(false);
  }

  /* ---- 양육자 소식지(카톡에 붙여 넣는 글) ---- */
  const TIPS = {
    big: "낱말을 들려줄 때 손뼉을 한 번씩 치며 몇 소리인지 함께 세어 보세요.", len: "낱말을 들려줄 때 손뼉을 한 번씩 치며 몇 소리인지 함께 세어 보세요.", cnt: "낱말을 들려줄 때 손뼉을 한 번씩 치며 몇 소리인지 함께 세어 보세요.",
    vow: "'소'와 '새'처럼 모음만 다른 낱말을 입 모양을 보여 주며 천천히 들려주세요.",
    jong: "낱말 끝소리(받침)를 또렷하게 들려주세요. '무'와 '묵'처럼 번갈아 말하고 어느 쪽인지 맞혀 보게 해 주세요.",
    lc: "받침이 다른 두 낱말을 입 모양을 보여 주며 들려주세요. 'ㅁ'은 입술을 닫고, 'ㄴ'은 혀끝을 윗잇몸에 대요.", cc: "받침이 다른 두 낱말을 입 모양을 보여 주며 들려주세요. 'ㅁ'은 입술을 닫고, 'ㄴ'은 혀끝을 윗잇몸에 대요.",
    jjc: "'자-짜-차'를 천천히 들려주세요. 'ㅉ'은 힘주어 짧게, 'ㅊ'은 바람이 많이 나와요. 손바닥을 입 앞에 대면 'ㅊ'의 바람을 느낄 수 있어요.",
    jd: "'잠'과 '담'처럼 첫소리만 다른 낱말을 천천히 들려주고 어느 쪽인지 골라 보게 해 주세요.",
    front: "'굴'과 '둘'처럼 첫소리만 다른 낱말을 천천히 들려주고 어느 쪽인지 골라 보게 해 주세요.", stop: "'솔'과 '돌'처럼 첫소리만 다른 낱말을 천천히 들려주고 어느 쪽인지 골라 보게 해 주세요.",
    asp: "'불'과 '풀'처럼 첫소리만 다른 낱말을 들려주세요. 손바닥을 입 앞에 대면 바람이 많이 나오는 쪽을 느낄 수 있어요.",
  };
  function tipFor(cfg) {
    const cnt = {}; (cfg.pairs || []).forEach(id => { let g = groupOf(id); if (!g) return; if (['k', 'n', 't', 'l', 'm', 'p', 'ng', 'jong2'].includes(g)) g = 'jong'; if (['affr', 'jjc1', 'jjc2', 'jjc3'].includes(g)) g = 'jjc'; if (g === 'jd2') g = 'jd'; cnt[g] = (cnt[g] || 0) + 1; });
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
    return (top && TIPS[top[0]]) || '두 낱말을 천천히 번갈아 들려주고 어느 쪽인지 골라 보게 해 주세요.';
  }
  function newsletter(c, d) {
    const now = new Date(), mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
    const key = x => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
    const days = new Set(d.rs.filter(x => num(x.n) >= 5).map(x => key(new Date(x.at))));
    const marks = ['월', '화', '수', '목', '금', '토', '일'].map((nm, i) => { const t = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i); return `${nm}${days.has(key(t)) ? '🌼' : '·'}`; }).join(' ');
    const weekN = ['월', '화', '수', '목', '금', '토', '일'].filter((nm, i) => days.has(key(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i)))).length;
    const recent = d.full.slice(0, 3).reverse().map(s => `${num(s.pct)}%`);
    const pairs = Object.entries(d.agg).filter(([, v]) => v[1] >= 3);
    const good = pairs.filter(([, v]) => v[0] / v[1] >= 0.9).sort((a, b) => b[1][1] - a[1][1]).slice(0, 3).map(([id]) => SB_PAIR_LABEL(pairById[id]));
    const weak = d.weak.filter(([, v]) => v[0] / v[1] < 0.8).map(([id]) => SB_PAIR_LABEL(pairById[id]));
    const weekS = d.rs.filter(x => num(x.n) >= 5 && Date.parse(x.at) >= mon.getTime()).length;
    const lines = [`[소리블룸 이번 주 소식] ${c.nick || ''}`, '', `📅 이번 주 연습: ${weekN}일${weekS > weekN ? `(${weekS}번)` : ''}  ${marks}`];
    if (recent.length) lines.push(`📈 최근 점수: ${recent.join(' → ')}`);
    if (good.length) lines.push(`👍 잘 구별하는 소리: ${good.join(', ')}`);
    if (weak.length) lines.push(`🌱 조금 더 들어 볼 소리: ${weak.join(', ')}`);
    lines.push('', `🏠 집에서 이렇게 해 주세요: ${tipFor(c)}`, '');
    lines.push(weekN ? '하루 5분이면 충분해요. 꾸준히 함께해 주셔서 감사합니다 😊' : '이번 주에는 아직 연습 기록이 없어요. 하루 5분, 링크를 눌러 한 번 해 볼까요? 😊');
    return lines.join('\n');
  }
  const OLD_APP_MSG = '소리블룸이 휴대폰에 예전 버전으로 남아 있어요. 인터넷 창(카톡에서 열었다면 카톡 안의 창)을 완전히 닫고, 링크를 다시 두 번 열어 주세요. 그러면 새 버전으로 바뀌어요.';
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
        ${d.next ? `<div class="next ${d.next.dir}">${d.next.dir === 'up' ? '⬆︎' : '⬇︎'} 추천: ${esc(d.next.text)}</div>` : ''}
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
      ${d.next ? `<div class="nextbox ${d.next.dir}"><b>${d.next.dir === 'up' ? '⬆︎ 올릴 때예요' : '⬇︎ 조금 쉽게 할 때예요'}</b> — ${esc(d.next.text)}${d.next.none ? '' : ' <button class="btn sm" id="apply">이대로 바꾸기</button>'}</div>` : ''}
      ${c.prev && !(d.next && d.next.undo) ? `<p class="muted">지난 변경: ${c.prev_at ? esc(fmt(new Date(c.prev_at).toISOString())) : ''} <button class="btn ghost sm" id="undo">바꾸기 전으로 되돌리기</button></p>` : ''}
      ${d.oldApp ? `<div class="nextbox old"><b>📱 폰이 옛 앱(v${d.oldApp})에 멈춰 있어요</b> — 양육자에게 다시 열기를 부탁해 주세요. <button class="btn ghost sm" id="oldmsg">안내 문구 복사</button></div>` : ''}
      <div class="row" style="margin:8px 0"><button class="btn ghost sm" id="news">양육자 소식지 만들기</button></div>
      <pre id="newsbox" class="newsbox hidden"></pre>
      <p class="muted">완료 ${d.full.length}회 · 중간 저장 ${d.rs.length - d.full.length}회 · 링크 연 날 ${d.opens.length}일 · 이번 주 ${d.week}회</p>
      <div class="cols">
        <div><h3>연습 기록</h3><table><tr><th>날짜</th><th>맞힘</th><th>정확도</th><th>보기</th><th>첫 오답</th></tr>${rows || '<tr><td colspan="5" class="muted">아직 기록이 없어요</td></tr>'}</table></div>
        <div><h3>지금 단계 대립쌍별 정확도</h3><table><tr><th>대립쌍</th><th>맞힘</th><th>정확도</th></tr>${pairs.map(([id, v]) => { const p = Math.round(v[0] / v[1] * 100) || 0; return `<tr><td>${lbl(id)}</td><td class="num">${v[0]}/${v[1]}</td><td class="num" style="color:${p < 70 ? 'var(--danger)' : 'inherit'}">${p}%</td></tr>`; }).join('') || '<tr><td colspan="3" class="muted">지금 단계 기록 없음</td></tr>'}</table>
        <h3 style="margin-top:14px">자주 헷갈린 것 (들은 말 → 고른 그림)</h3><table>${confTop.map(([k, n]) => `<tr><td>${esc(k)}</td><td class="num">${n}번</td></tr>`).join('') || '<tr><td class="muted">없음</td></tr>'}</table></div>
      </div>`;
    const copy = (t, m) => navigator.clipboard?.writeText(t).then(() => toast(m), () => toast('복사하지 못했어요'));
    if ($('#apply')) $('#apply').onclick = () => { if (confirm(`${c.nick}: ${d.next.text}\n\n이대로 바꿀까요? (나중에 되돌릴 수 있어요)`)) applyStep(c, d.next); };
    if ($('#undo')) $('#undo').onclick = () => { if (confirm(`${c.nick}: 지난번 바꾸기 전 설정으로 되돌릴까요?`)) applyStep(c, { undo: true }); };
    if ($('#oldmsg')) $('#oldmsg').onclick = () => copy(OLD_APP_MSG, '안내 문구를 복사했어요. 카톡에 붙여 넣어 주세요.');
    $('#news').onclick = () => { const t = newsletter(c, d), box = $('#newsbox'); box.textContent = t; box.classList.remove('hidden'); copy(t, '소식지를 복사했어요. 읽어 보고 카톡에 붙여 넣어 주세요.'); };
    $('#close').onclick = () => { selected = null; box.classList.add('hidden'); render([]); };
    $('#copylink').onclick = () => { const base = 'https://skdyddns-max.github.io/soribloom/'; const link = base + 'index.html?c=' + c.code + '#' + SBStore.encodeConfig(c); navigator.clipboard?.writeText(link).then(() => toast('링크를 복사했어요'), () => toast('복사하지 못했어요')); };
  }

  document.addEventListener('DOMContentLoaded', gate);
})();
