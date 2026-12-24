/* 소리블룸 — 부모용 연습 화면(듣고 고르기 2택1) */
(function () {
  const $ = s => document.querySelector(s);
  const W = window.SB_WORDS, PAIRS = window.SB_PAIRS, PH = window.SB_PHRASES, JAMO = window.SB_JAMO;
  const pairById = Object.fromEntries(PAIRS.map(p => [p.id, p]));
  const V = 'v=' + (typeof SB_VER !== 'undefined' ? SB_VER : '1');

  /* ---------- 설정 로드(URL 해시 → 서버 → 기본) ---------- */
  const qs = new URLSearchParams(location.search);
  const code = qs.get('c') || '';
  let config = null;

  async function loadConfig() {
    const h = location.hash.slice(1);
    if (h) config = SBStore.decodeConfig(h);
    if (!config && code) config = await SBStore.getChild(code);
    if (!config) config = { code: code || 'demo', nick: '', pairs: PAIRS.filter(p => p.kind === 'jong').map(p => p.id), ...SB_DEFAULTS, demo: true };
    config = { ...SB_DEFAULTS, ...config };
    config.pairs = (config.pairs || []).filter(id => pairById[id] && !pairById[id].retired);
    if (!config.pairs.length) config.pairs = PAIRS.filter(p => p.kind === 'jong' && !p.retired && !['lc', 'cc'].includes(p.group)).map(p => p.id);
    // 서버에 최신 설정이 있으면 갱신(선생님이 목표를 바꾼 경우)
    if (code && !config.demo) SBStore.getChild(code).then(c => { if (c && c.updated && c.updated > (config.updated || 0)) { config = { ...SB_DEFAULTS, ...c, pairs: (c.pairs || []).filter(id => pairById[id] && !pairById[id].retired) }; if (!config.pairs.length) config.pairs = PAIRS.filter(p => p.kind === 'jong' && !p.retired && !['lc', 'cc'].includes(p.group)).map(p => p.id); if (!$('#s-start').classList.contains('hidden')) renderStart(); } });
  }

  /* ---------- 오디오 ---------- */
  const cache = {};
  function audio(id) { if (!cache[id]) { const a = new Audio('audio/' + id + '.mp3?' + V); a.preload = 'auto'; cache[id] = a; } return cache[id]; }
  // 낱말 속도 1~7(4 = 보통). 음높이는 그대로 두고 빠르기만 바꾼다(ㅈ·ㅉ·ㅊ 구별 단서가 음높이라서). 안내 음성(p-)은 늘 보통.
  const RATES = { 1: 0.5, 2: 0.6, 3: 0.75, 4: 1, 5: 1.15, 6: 1.3, 7: 1.5 };
  let speed = 4; try { speed = +localStorage.getItem('sb.speed') || 4; } catch {} if (!RATES[speed]) speed = 4;
  const rateOf = id => (String(id).startsWith('p-') ? 1 : RATES[speed]);
  function play(id) {
    return new Promise(res => {
      const a = audio(id); let done = false; const fin = () => { if (!done) { done = true; a.onended = a.onerror = null; res(); } };
      try { a.currentTime = 0; } catch {}
      const r = rateOf(id); a.playbackRate = r; a.defaultPlaybackRate = r; a.preservesPitch = true; a.webkitPreservesPitch = true;
      a.onended = fin; a.onerror = fin; a.play().catch(fin);
      setTimeout(fin, 4000 / r + 1000);
    });
  }
  function setSpeed(v) {
    speed = RATES[v] ? v : 4; try { localStorage.setItem('sb.speed', String(speed)); } catch {}
    document.querySelectorAll('.speedbtn').forEach(b => b.classList.toggle('on', +b.dataset.v === speed));
    const chip = $('#speedchip'); if (chip) { chip.textContent = `속도 ${speed}${speed < 4 ? ' · 느리게' : speed > 4 ? ' · 빠르게' : ''}`; chip.classList.toggle('hidden', speed === 4); }
  }
  // 선생님이 화면을 길게 누르면 '잠깐 멈춤' — 멈춘 동안에는 다음 단계로 넘어가지 않는다(설명할 시간). 단계 사이의 wait 에서 기다린다.
  let paused = false;
  const holdWhilePaused = async () => { while (paused) await new Promise(r => setTimeout(r, 120)); };
  const wait = ms => new Promise(r => setTimeout(r, ms)).then(holdWhilePaused);
  function unlockAudio() { Object.values(PH).forEach(p => audio(p.file)); }

  /* ---------- 문항 구성 ---------- */
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function buildItems() {
    // 쌍을 한 바퀴씩 고르게 돈다(바퀴마다 순서 섞기, 같은 쌍 연속 금지).
    // 쌍 안의 목표 단어는 개수를 고르게 맞춘 뒤 순서를 섞는다(번갈아 나오면 아이가 순서를 외울 수 있어서, 2026-12).
    const n = +config.n || 10; const ids = shuffle([...config.pairs]);
    const left = {}, bag = {};
    ids.forEach((id, i) => {
      const k = Math.floor(n / ids.length) + (i < n % ids.length ? 1 : 0); left[id] = k;
      const p = pairById[id], opts = p.c ? [p.a, p.b, p.c] : [p.a, p.b], start = Math.floor(Math.random() * opts.length);
      bag[id] = shuffle(Array.from({ length: k }, (_, j) => opts[(start + j) % opts.length]));
    });
    const items = [];
    while (items.length < n) {
      const round = shuffle(ids.filter(id => left[id] > 0)); if (!round.length) break;
      if (items.length && round.length > 1 && round[0] === items[items.length - 1].pair) [round[0], round[1]] = [round[1], round[0]];
      for (const id of round) {
        const p = pairById[id]; const target = bag[id].pop(); left[id]--;
        const it = p.count ? { pair: id, word: p.a, target: String([...p.a].length), count: true }
          : { pair: id, target, other: target === p.a ? p.b : p.a, left: Math.random() < .5 ? p.a : p.b };
        if (items.length && items[items.length - 1].pair === id) {   // 마지막 바퀴에 한 쌍만 남은 경우: 앞쪽 빈자리에 끼워 넣기
          let j = items.length - 1; while (j > 0 && (items[j].pair === id || items[j - 1].pair === id)) j--;
          items.splice(j, 0, it);
        } else items.push(it);
      }
    }
    return items;
  }

  /* ---------- 렌더 ---------- */
  // 두 단어의 첫 차이 위치 [음절, 자모(0초성·1중성·2종성)]
  function diffPos(pair, w) {   // 다른 단어와의 첫 차이 위치 [음절, 자모]
    const other = w && w !== pair.a ? pair.a : pair.b;
    const x = w || pair.a;
    for (let k = 0; k < Math.max(x.length, other.length); k++) {
      const a = JAMO(x[k] || ' '), b = JAMO(other[k] || ' ');
      for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return [k, i];
    }
    return [0, 2];
  }
  function picHTML(w) {
    const d = W[w];
    if (d.number != null) return `<span class="num">${d.number}</span>`;
    return `<img src="img/${d.img}.jpg?${V}" alt="${w}" onerror="this.replaceWith(Object.assign(document.createElement('span'),{textContent:'${d.emoji}'}))">`;
  }
  function jamoHTML(w, pair) {
    if (pair.kind === 'syl' && (pair.group === 'big' || pair.a.length !== pair.b.length)) {   // 낱말·길이 변별: 음절(글자) 칩, 음절 수 변별은 더 긴 부분 강조
      const m = Math.min(pair.a.length, pair.b.length);
      return '<div class="jamo">' + [...w].map((ch, k) => `<i class="${pair.group === 'len' && k >= m ? 'hl' : ''}">${ch}</i>`).join('') + '</div>';
    }
    const inPair = w === pair.a || w === pair.b || w === pair.c; const [dk, di] = inPair ? diffPos(pair, w) : [-1, -1], multi = w.length > 1;
    return '<div class="jamo">' + [...w].map((ch, k) => {
      const j = JAMO(ch);
      return '<span class="syl">' + j.map((c, i) => {
        const hl = k === dk && i === di;
        if (i === 2 && !c) return (hl || !multi) ? `<i class="${hl ? 'none hl' : 'none'}">·</i>` : '';
        return `<i class="${hl ? 'hl' : ''}">${c}</i>`;
      }).join('') + '</span>';
    }).join('') + '</div>';
  }
  function choiceHTML(w, pair) {
    return `<button class="choice" data-w="${w}" aria-label="${w}">
      <div class="pic">${picHTML(w)}</div>
      ${config.showText ? `<div class="word${w.length > 1 ? ' long' : ''}">${w}</div>` : ''}
      ${config.showText && config.showJamo ? jamoHTML(w, pair) : ''}
    </button>`;
  }

  const screens = { start: $('#s-start'), play: $('#s-play'), end: $('#s-end') };
  function show(k) { Object.entries(screens).forEach(([n, el]) => el.classList.toggle('hidden', n !== k)); window.scrollTo(0, 0); }

  /* ---------- 진행 ---------- */
  let items = [], idx = 0, log = [], busy = false, t0 = 0;
  const SPK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>`;

  function renderProgress() {
    $('#progress').classList.toggle('many', items.length > 20);
    $('#progress').innerHTML = items.map((it, i) => {
      const r = log[i]; let cls = i === idx ? 'cur' : '';
      if (r) cls += r.first ? ' ok' : (r.second ? ' half' : ' bad');
      return `<i class="${cls.trim()}"></i>`;
    }).join('');
  }
  // 고른 그림이 같은 대립 세트 안의 단어면 '소리 혼동', 3택1에서 다른 세트 그림이면 '다른 그림'
  const pickType = (it, w) => { const p = pairById[it.pair]; return it.count ? 'count' : [p.a, p.b, p.c].includes(w) ? 'contrast' : 'other'; };
  let suppressClick = false, pausedAt = 0;
  function setPaused(v) {
    if (v && !paused) pausedAt = Date.now(); else if (!v && paused && t0) t0 += Date.now() - pausedAt;   // 멈춘 시간은 반응 시간에서 뺀다
    paused = v; $('#pausebar').classList.toggle('hidden', !v); $('#s-play').classList.toggle('paused', v);
    if (navigator.vibrate && v) try { navigator.vibrate(30); } catch {}
  }
  let sid = '', startedAt = '', finished = false, sentPartialN = 0;
  const stageKey = () => [...config.pairs].sort().join(',') + '|' + (+config.choices === 3 ? 3 : 2) + '|' + (config.showText === false ? 'h' : 't');
  async function startSet() {
    setPaused(false); unlockAudio(); items = buildItems(); idx = 0; log = []; countIntro = false; sid = Math.random().toString(36).slice(2, 10); startedAt = new Date().toISOString(); finished = false; sentPartialN = 0;
    show('play'); renderProgress();
    await play(PH.intro.file); await wait(200);
    trial();
  }
  let countIntro = false;
  function countHTML(it) {
    const w = it.word, max = Math.max(3, ...items.filter(x => x.count).map(x => +x.target));
    const target = `<div class="count-target"><div class="pic">${picHTML(w)}</div>${config.showText ? `<div class="word${w.length > 1 ? ' long' : ''}">${w}</div>` : ''}<div class="claps" id="claps"></div></div>`;
    const opts = Array.from({ length: max }, (_, i) => i + 1).map(n =>
      `<button class="choice cnt" data-w="${n}" aria-label="${n}번"><div class="dots">${'<i></i>'.repeat(n)}</div><div class="cnum">${n}번</div></button>`).join('');
    return target + opts;
  }
  async function clapModel(it) {   // 끊어 읽기 음성에 맞춰 손뼉 표시
    const box = $('#claps'); if (!box) return; box.innerHTML = '';
    const n = +it.target, a = audio(SB_SEG(it.word));
    const dur = (isFinite(a.duration) && a.duration > 0 ? a.duration : n * 0.7) / RATES[speed];
    const timers = Array.from({ length: n }, (_, i) => setTimeout(() => box.insertAdjacentHTML('beforeend', '<span>👏</span>'), (i + 0.15) * dur / n * 1000));
    await play(SB_SEG(it.word)); timers.forEach(clearTimeout);
    box.innerHTML = '<span>👏</span>'.repeat(n);
  }
  async function trial() {
    const it = items[idx], pair = pairById[it.pair]; busy = true;
    $('#hint').textContent = ''; $('#hint').className = 'hint';
    if (it.count) {
      $('#choices').className = 'choices count';
      $('#choices').innerHTML = countHTML(it);
      $('#counter').textContent = `${idx + 1} / ${items.length}`;
      renderProgress();
      document.querySelectorAll('.choice').forEach(b => b.addEventListener('click', () => answer(b)));
      if (!countIntro) { countIntro = true; await wait(300); await play(PH.count.file); }
      $('#hint').textContent = '손뼉 몇 번일까요?';
      await wait(350); await sayTarget(); busy = false; t0 = Date.now(); return;
    }
    $('#choices').className = 'choices';
    const right = it.left === pair.a ? pair.b : pair.a;
    let ws = pair.c ? shuffle([pair.a, pair.b, pair.c]) : [it.left, right];
    if (!pair.c && +config.choices === 3) {
      const others = [...new Set(config.pairs.filter(id => id !== it.pair).flatMap(id => [pairById[id].a, pairById[id].b, pairById[id].c].filter(Boolean)))].filter(w => w !== pair.a && w !== pair.b);
      const foil = others.length ? others[Math.floor(Math.random() * others.length)] : null;
      if (foil) { ws.splice(Math.floor(Math.random() * 3), 0, foil); it.foil = foil; }
    }
    $('#choices').classList.toggle('three', ws.length === 3);
    $('#choices').innerHTML = ws.map(w => choiceHTML(w, pair)).join('');
    $('#counter').textContent = `${idx + 1} / ${items.length}`;
    renderProgress();
    document.querySelectorAll('.choice').forEach(b => b.addEventListener('click', () => answer(b)));
    await wait(350); await sayTarget(); busy = false; t0 = Date.now();
  }
  async function sayTarget() {
    const it = items[idx]; const sp = $('#speaker'); sp.classList.add('playing');
    await play(W[it.count ? it.word : it.target].img); sp.classList.remove('playing');
  }
  let attempt = 0;
  function sayCard(btn) {   // 멈춤 중: 누른 그림의 낱말(음절 세기는 끊어 읽기)을 들려준다
    const it = items[idx], w = btn.dataset.w;
    btn.classList.add('listen'); setTimeout(() => btn.classList.remove('listen'), 700);
    if (it && it.count) play(SB_SEG(it.word)); else if (W[w]) play(W[w].img);
  }
  async function answer(btn) {
    if (suppressClick) { suppressClick = false; return; }
    if (paused) { sayCard(btn); return; }
    if (busy) return; busy = true;
    const it = items[idx], w = btn.dataset.w, ok = w === it.target, rt = Date.now() - t0;
    const cards = [...document.querySelectorAll('.choice')]; cards.forEach(c => c.classList.add('locked'));
    if (ok) {
      btn.classList.add('correct'); cards.filter(c => c !== btn).forEach(c => c.classList.add('dim'));
      if (attempt === 0) log[idx] = { pair: it.pair, target: it.target, first: true, second: null, rt, speed };
      else log[idx].second = true;
      $('#hint').textContent = '맞았어요! 잘했어요 👏'; $('#hint').className = 'hint good';
      renderProgress(); await play(PH.correct.file); await wait(400);
      attempt = 0; next(); return;
    }
    btn.classList.add('wrong');
    if (attempt === 0 && config.retry) {
      attempt = 1; log[idx] = { pair: it.pair, target: it.target, first: false, second: null, rt, firstPick: w, errType: pickType(it, w), speed };
      $('#hint').textContent = '다시 한번 들어 볼까요?'; $('#hint').className = 'hint bad';
      await play(PH.retry.file); await wait(200);
      btn.classList.remove('wrong');
      if (it.count) {
        await play(PH.clap.file); await wait(150); await clapModel(it); await wait(400);
        $('#hint').textContent = '이번엔 손뼉 몇 번일까요?'; $('#hint').className = 'hint';
        await sayTarget(); cards.forEach(c => c.classList.remove('locked')); busy = false; t0 = Date.now(); return;
      }
      // 두 단어를 차례로 들려주며 카드 강조
      for (const c of cards) {
        c.classList.add('listen'); await play(W[c.dataset.w].img); await wait(350); c.classList.remove('listen');
      }
      $('#hint').textContent = '이번엔 어떤 소리일까요?'; $('#hint').className = 'hint';
      await wait(200); await sayTarget();
      cards.forEach(c => c.classList.remove('locked')); busy = false; t0 = Date.now(); return;
    }
    // 두 번째 오답(또는 재시도 꺼짐): 정답 보여주기
    if (attempt === 0) log[idx] = { pair: it.pair, target: it.target, first: false, second: null, rt, firstPick: w, errType: pickType(it, w), speed };
    else log[idx].second = false;
    const good = cards.find(c => c.dataset.w === it.target); good.classList.add('correct'); btn.classList.add('dim');
    $('#hint').textContent = it.count ? `정답은 ${it.target}번이에요` : `정답은 '${it.target}'이에요`; $('#hint').className = 'hint';
    renderProgress(); await play(PH.reveal.file); await wait(150);
    if (it.count) await clapModel(it); else await play(W[it.target].img);
    await wait(500);
    attempt = 0; next();
  }
  async function next() {
    idx++;
    if (idx >= items.length) return finish();
    if (items.length >= 30 && idx % 20 === 0 && idx < items.length) await halfBreak(idx * 2 === items.length);
    trial();
  }
  function halfBreak(isHalf) {
    return new Promise(res => {
      renderProgress(); $('#choices').innerHTML = ''; $('#hint').textContent = '';
      $('#break').classList.remove('hidden'); $('#speaker').classList.add('hidden');
      $('#break-title').textContent = isHalf ? '벌써 절반 했어요!' : '잘하고 있어요!';
      $('#break-score').textContent = `지금까지 ${log.filter(r => r.first).length} / ${idx} 맞혔어요`;
      play(isHalf ? PH.half.file : PH.rest.file);
      $('#btn-continue').onclick = () => { $('#break').classList.add('hidden'); $('#speaker').classList.remove('hidden'); res(); };
    });
  }

  /* ---------- 결과 ---------- */
  function summarize() {
    const byPair = {};
    log.filter(Boolean).forEach(r => { const b = byPair[r.pair] || (byPair[r.pair] = { n: 0, first: 0, second: 0 }); b.n++; if (r.first) b.first++; else if (r.second) b.second++; });
    const first = log.filter(r => r && r.first).length, second = log.filter(r => r && !r.first && r.second).length;
    const done = log.filter(Boolean);
    return { code: config.code, nick: config.nick || '', at: startedAt || new Date().toISOString(), sid, stage: stageKey(), partial: !finished, planned: items.length, n: done.length, choices: +config.choices === 3 ? 3 : 2, first, second, speeds: [...new Set(log.filter(Boolean).map(r => r.speed || 4))], pct: Math.round(first / Math.max(1, log.filter(Boolean).length) * 100), items: log.filter(Boolean), byPair, ver: (typeof SB_VER !== 'undefined' ? SB_VER : '1') };
  }
  async function finish() {
    finished = true; setPaused(false);
    const s = summarize(); show('end');
    $('#score').textContent = `${s.first} / ${s.n}`;
    const stars = s.pct >= 90 ? 3 : s.pct >= 70 ? 2 : 1; $('#stars').textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
    $('#endmsg').textContent = s.pct >= 90 ? '정말 잘했어요! 소리를 아주 잘 구별했어요.' : s.pct >= 70 ? '잘했어요! 조금만 더 연습하면 완벽해요.' : '잘 듣고 있어요. 내일 또 해 봐요!';
    $('#pairtable').innerHTML = `<tr><th>대립쌍</th><th>맞힘</th><th>정확도</th></tr>` + Object.entries(s.byPair).map(([id, b]) => {
      const p = pairById[id], pct = Math.round(b.first / b.n * 100);
      return `<tr><td>${SB_PAIR_LABEL(p)}</td><td class="num">${b.first}${b.second ? `<span class="muted"> (+${b.second})</span>` : ''} / ${b.n}</td><td style="width:38%"><div class="bar ${pct < 60 ? 'low' : ''}"><b style="width:${pct}%"></b></div></td></tr>`;
    }).join('');
    play(PH.done.file);
    $('#stamps-end').innerHTML = config.demo ? '' : stampsHTML(s, true);
    renderTrend(s);
    if (config.demo) { $('#sync').innerHTML = '<div class="notice">체험 모드예요. 선생님이 만든 링크로 열면 결과가 자동 전송돼요.</div>'; return; }
    $('#sync').innerHTML = '<div class="notice">결과 전송 중…</div>';
    const r = await SBStore.saveResult(s);
    $('#sync').innerHTML = r.online && r.pending === 0
      ? '<div class="notice ok">✅ 선생님께 결과가 전송됐어요.</div>'
      : `<div class="notice">📱 결과를 이 폰에 저장했어요. 인터넷이 연결되면 자동으로 전송돼요.${r.pending ? ` (대기 ${r.pending}건)` : ''}</div>`;
    $('#sync').insertAdjacentHTML('beforeend', `<div class="row center" style="margin-top:10px"><button class="btn ghost sm" id="copyres">결과 복사</button></div>`);
    $('#copyres').onclick = () => {
      const txt = `[소리블룸] ${s.nick} ${new Date(s.at).toLocaleDateString('ko-KR')} — ${s.first}/${s.n} (${s.pct}%)\n` + Object.entries(s.byPair).map(([id, b]) => `${SB_PAIR_LABEL(pairById[id])} ${b.first}/${b.n}`).join(', ');
      navigator.clipboard?.writeText(txt).then(() => toast('복사했어요. 카톡으로 보내 주세요.'));
    };
  }

  async function renderTrend(s) {
    const box = $('#trend-end'); box.innerHTML = '';
    let prev = SBStore.localHistory(config.code).filter(h => h.at !== s.at);
    if (!config.demo) { try { const r = await SBStore.listResults(config.code); if (r.online) prev = r.results.filter(h => h.at !== s.at); } catch {} }
    prev = SB_SESSIONS(prev).filter(h => h.kind !== 'open' && !h.partial && SB_STAGE(h) === s.stage && h.sid !== s.sid)
      .filter(h => Number.isFinite(+h.pct) && !isNaN(Date.parse(h.at))).map(h => ({ at: h.at, pct: Math.max(0, Math.min(100, Math.round(+h.pct))) }));
    const hist = [...prev].sort((a, b) => a.at < b.at ? -1 : 1).slice(-9).concat([s]);
    if (hist.length < 2) return;
    const last = hist[hist.length - 2]; const diff = s.pct - last.pct;
    const msg = diff > 0 ? `지난번보다 ${diff}%p 올랐어요 📈` : diff < 0 ? `지난번보다 ${-diff}%p 내려갔어요. 괜찮아요, 다음에 또 해 봐요` : '지난번과 같아요. 꾸준히 잘하고 있어요';
    box.innerHTML = `<h3 style="margin-top:14px">지금까지의 연습</h3><div class="trend">${hist.map(h => `<div class="tcol"><span class="tv">${h.pct}</span><b class="${h.pct < 60 ? 'low' : ''}${h === s ? ' now' : ''}" style="height:${Math.max(6, h.pct)}%"></b><span class="td">${new Date(h.at).getMonth() + 1}/${new Date(h.at).getDate()}</span></div>`).join('')}</div><p style="text-align:center;font-weight:700;margin-top:8px">${msg}</p>`;
  }
  /* ---------- 이번 주 연습 도장판 ---------- 연습한 날(5문항 이상, 중간 저장 포함)에 도장. 이 폰 기록 + 서버 기록. */
  let serverHist = [];
  const dayKey = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  function practicedDays(extra) {
    const days = new Set();
    [...SBStore.localHistory(config.code), ...serverHist, ...(extra ? [extra] : [])].forEach(h => {
      if (!h || h.kind === 'open' || !(+h.n >= 5) || isNaN(Date.parse(h.at))) return; days.add(dayKey(new Date(h.at)));
    });
    return days;
  }
  function stampsHTML(extra, popToday) {
    const now = new Date(), mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
    const days = practicedDays(extra), names = ['월', '화', '수', '목', '금', '토', '일'];
    let count = 0;
    const cells = names.map((nm, i) => {
      const d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i), on = days.has(dayKey(d)), today = dayKey(d) === dayKey(now);
      if (on) count++;
      return `<div class="stp${on ? ' on' : ''}${today ? ' today' : ''}${on && today && popToday ? ' pop' : ''}"><span class="sd">${nm}</span><span class="ss" aria-label="${on ? '연습함' : '아직'}">${on ? '🌼' : ''}</span></div>`;
    }).join('');
    return `<div class="stampbox"><div class="stamps">${cells}</div><p class="stampmsg">${count ? `이번 주 <b>${count}번</b> 연습했어요${count >= 5 ? ' 🎉' : ''}` : '오늘 첫 도장을 받아 봐요!'}</p></div>`;
  }
  function loadServerHist() {
    if (config.demo || !config.code) return;
    SBStore.listResults(config.code).then(r => { if (r && r.online) { serverHist = r.results || []; if (!$('#s-start').classList.contains('hidden')) $('#stamps-start').innerHTML = stampsHTML(); } }).catch(() => {});
  }
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 1800); }

  /* ---------- 시작 화면 ---------- */
  function renderStart() {
    const nick = config.nick ? `${config.nick}${/[가-힣]$/.test(config.nick) && (config.nick.charCodeAt(config.nick.length - 1) - 0xAC00) % 28 ? '아' : '야'}, ` : '';
    $('#greet').textContent = `${nick}잘 듣고 골라 보자!`;
    const groups = [...new Set(config.pairs.map(id => pairById[id].group))];
    const labels = [...window.SB_GROUPS.syl, ...window.SB_GROUPS.jong, ...window.SB_GROUPS.cho].filter(g => groups.includes(g.id)).map(g => g.label);
    $('#targets').innerHTML = labels.map(l => `<span class="chip wash">${l}</span>`).join(' ');
    $('#setinfo').textContent = `한 번에 ${config.n}문항 · 대립쌍 ${config.pairs.length}개`;
    const hist = SBStore.localHistory(config.code);
    $('#history').innerHTML = hist.length ? `<p class="muted">최근 기록: ${hist.slice(0, 5).map(h => `${new Date(h.at).getMonth() + 1}/${new Date(h.at).getDate()} ${Math.round(+h.pct) || 0}%`).join(' · ')}</p>` : '';
    $('#stamps-start').innerHTML = config.demo ? '' : stampsHTML();
    if (config.demo) $('#demo').classList.remove('hidden');
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await loadConfig(); renderStart(); show('start'); loadServerHist();
    $('#speaker').innerHTML = SPK + '<span>다시 듣기</span>';
    $('#btn-start').onclick = startSet;
    $('#speaker').onclick = () => { if (!busy) { busy = true; sayTarget().then(() => { busy = false; }); } };
    $('#btn-again').onclick = startSet;
    $('#btn-home').onclick = () => { renderStart(); show('start'); };
    SBStore.flushOutbox();
    // 길게 누르기(0.6초) → 잠깐 멈춤. 다시 짧게 누르면 그림 소리, '계속하기'로 이어 가기.
    const play$ = $('#s-play'); let pressT = null;
    const startPress = e => { if (paused || play$.classList.contains('hidden')) return; clearTimeout(pressT); pressT = setTimeout(() => { suppressClick = true; setPaused(true); }, 600); };
    // 길게 누른 손가락을 뗄 때 생기는 클릭 하나만 거른다. 그런 클릭이 안 생겼으면 곧 해제(다음 진짜 누르기가 무시되지 않게)
    const endPress = () => { clearTimeout(pressT); if (suppressClick) setTimeout(() => { suppressClick = false; }, 350); };
    play$.addEventListener('pointerdown', startPress);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => play$.addEventListener(ev, endPress));
    play$.addEventListener('contextmenu', e => e.preventDefault());
    $('#btn-resume').onclick = () => setPaused(false);
    document.querySelectorAll('.speedbtn').forEach(b => b.onclick = e => { e.stopPropagation(); setSpeed(+b.dataset.v); });
    $('#speedchip').onclick = () => setSpeed(4);
    setSpeed(speed);
    // 연습 도중 화면을 떠나면(앱 전환·닫기) 지금까지 푼 것을 '중간 저장'으로 남긴다(5문항 이상). 끝까지 하면 완료 기록이 같은 세션 번호로 대신한다.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'hidden' || finished || !sid || config.demo) return;
      const done = log.filter(Boolean).length; if (done < 5 || done === sentPartialN) return;
      sentPartialN = done; SBStore.saveResult(summarize(), { keepalive: true });
    });
    // 링크를 연 날 기록(하루 한 번) — 선생님이 '열어 봤는지'를 알 수 있게
    if (!config.demo && config.code) {
      const k = 'sb.opened.' + config.code, today = new Date().toISOString().slice(0, 10);
      let last = ''; try { last = localStorage.getItem(k) || ''; } catch {}
      if (last !== today) { try { localStorage.setItem(k, today); } catch {} SBStore.saveResult({ code: config.code, nick: config.nick || '', at: new Date().toISOString(), kind: 'open', ver: (typeof SB_VER !== 'undefined' ? SB_VER : '1') }, { quiet: true }); }
    }
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  });
})();
