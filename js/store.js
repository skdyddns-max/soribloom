/* 소리블룸 저장 계층 — Supabase REST + localStorage 캐시/아웃박스
 * 서버가 꺼져 있어도(일시중지·오프라인) 앱은 동작하고, 결과는 아웃박스에 쌓였다가 다음 기회에 전송된다. */
window.SBStore = (function () {
  const cfg = (typeof SUPABASE_CONFIG !== 'undefined' && SUPABASE_CONFIG) || window.SUPABASE_CONFIG || {};
  const enabled = !!(cfg.url && cfg.anonKey && !/xxxx/.test(cfg.url));
  const LS = {
    children: 'sb.children',   // 선생님 화면 로컬 캐시 {code: config}
    outbox: 'sb.outbox',       // 미전송 결과 [result]
    history: 'sb.history.',    // + code → [result] (부모 폰 로컬 이력)
  };
  const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  async function rest(path, opt = {}) {
    if (!enabled) throw new Error('supabase-disabled');
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), opt.timeout || 8000);
    try {
      const r = await fetch(cfg.url + '/rest/v1/' + path, {
        method: opt.method || 'GET', signal: ctl.signal,
        headers: { apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey, 'Content-Type': 'application/json', Prefer: opt.prefer || 'return=representation' },
        body: opt.body ? JSON.stringify(opt.body) : undefined,
      });
      if (!r.ok) throw new Error('http-' + r.status + ' ' + (await r.text()).slice(0, 120));
      const txt = await r.text(); return txt ? JSON.parse(txt) : null;
    } finally { clearTimeout(t); }
  }

  /* 서버 함수(RPC) — 표에는 직접 접근하지 않는다(2026-12 보호 조치).
   * 부모 화면: 자기 코드의 설정 읽기·결과 보내기·자기 결과 읽기만 가능.
   * 선생님 화면: 선생님 열쇠가 있어야 목록·저장·삭제 가능. */
  let teacherKey = '';
  function setTeacherKey(k) { teacherKey = k || ''; }
  const rpc = (fn, args, opt = {}) => rest('rpc/' + fn, { method: 'POST', body: args, ...opt });

  /* ---- 아동 설정 ---- */
  async function saveChild(config) {
    const all = lsGet(LS.children, {}); all[config.code] = config; lsSet(LS.children, all);
    if (!enabled) return { online: false };
    try { await rpc('sb_t_save', { p_key: teacherKey, p_code: config.code, p_data: config }); return { online: true }; }
    catch (e) { return { online: false, error: String(e.message || e) }; }
  }
  async function getChild(code) {
    if (enabled) {
      try {
        const data = await rpc('sb_get_child', { p_code: code });
        if (data && data.code) { const all = lsGet(LS.children, {}); all[code] = data; lsSet(LS.children, all); return data; }
      } catch {}
    }
    return lsGet(LS.children, {})[code] || null;
  }
  async function listChildren() {
    const local = lsGet(LS.children, {});
    const sorted = () => Object.values(local).sort((a, b) => (b.created || 0) - (a.created || 0));
    if (enabled) {
      try {
        const rows = await rpc('sb_t_list', { p_key: teacherKey });
        (rows || []).forEach(d => { if (d && d.code) local[d.code] = d; }); lsSet(LS.children, local);
        return { online: true, children: sorted() };
      } catch (e) { return { online: false, error: String(e.message || e), children: sorted() }; }
    }
    return { online: false, children: sorted() };
  }
  async function deleteChild(code) {
    const all = lsGet(LS.children, {}); delete all[code]; lsSet(LS.children, all);
    if (enabled) { try { await rpc('sb_t_delete', { p_key: teacherKey, p_code: code }); } catch {} }
  }
  async function checkTeacherKey(k) {   // 열쇠가 맞으면 true, 틀리면 false, 서버 연결 실패면 null
    try { await rpc('sb_t_list', { p_key: k }, { timeout: 8000 }); return true; }
    catch (e) { return /http-(401|403)|42501|not allowed/i.test(String(e.message || e)) ? false : null; }
  }

  /* ---- 결과 ---- */
  async function saveResult(result) {
    const h = lsGet(LS.history + result.code, []); h.unshift(result); lsSet(LS.history + result.code, h.slice(0, 200));
    const out = lsGet(LS.outbox, []); out.push(result); lsSet(LS.outbox, out);
    return flushOutbox();
  }
  async function flushOutbox() {
    const out = lsGet(LS.outbox, []);
    if (!out.length) return { sent: 0, pending: 0, online: enabled };
    if (!enabled) return { sent: 0, pending: out.length, online: false };
    let sent = 0;
    for (const r of [...out]) {
      try {
        await rpc('sb_add_result', { p_code: r.code, p_at: r.at, p_data: r });
        out.splice(out.indexOf(r), 1); sent++; lsSet(LS.outbox, out);
      } catch (e) { return { sent, pending: out.length, online: false, error: String(e.message || e) }; }
    }
    return { sent, pending: 0, online: true };
  }
  function localHistory(code) { return lsGet(LS.history + code, []); }
  async function listResults(code) {
    if (enabled) {
      try {
        const rows = await rpc('sb_child_results', { p_code: code });
        return { online: true, results: (rows || []).map(r => r.data) };
      } catch (e) { return { online: false, error: String(e.message || e), results: localHistory(code) }; }
    }
    return { online: false, results: localHistory(code) };
  }
  async function ping() {
    if (!enabled) return { ok: false, reason: 'disabled' };
    try { await rpc('sb_get_child', { p_code: '------' }, { timeout: 5000 }); return { ok: true }; }
    catch (e) { return { ok: false, reason: String(e.message || e) }; }
  }

  /* ---- 링크 인코딩(설정을 URL 해시에 동봉 → 서버 없이도 열림) ---- */
  const b64u = {
    enc: s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
    dec: s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))),
  };
  function encodeConfig(c) { return b64u.enc(JSON.stringify(c)); }
  function decodeConfig(s) { try { return JSON.parse(b64u.dec(s)); } catch { return null; } }
  function childLink(config) {
    const base = location.href.replace(/[^/]*$/, '').replace(/teacher\.html.*$/, '');
    return base + 'index.html?c=' + config.code + '#' + encodeConfig(config);
  }

  return { enabled, setTeacherKey, checkTeacherKey, saveChild, getChild, listChildren, deleteChild, saveResult, flushOutbox, listResults, localHistory, ping, encodeConfig, decodeConfig, childLink };
})();
