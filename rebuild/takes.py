#!/usr/bin/env python3
"""ㅈ·ㅉ·ㅊ 녹음 후보 만들기 → 소리 특성 재기 → 받아쓰기 검사 → 세트별로 가장 잘 구별되는 조합 고르기.

후보: 지금 녹음(0번) + 용디쌤 목소리로 새로 6번(설정을 조금씩 바꿔서).
잰 것: 숨소리 길이(소리 시작~성대 울림 시작, ms), 모음 첫 음높이(Hz).
   한국어에서 ㅈ(예사소리)은 모음이 낮게 시작하고, ㅉ(된소리)·ㅊ(거센소리)은 높게 시작한다.
   ㅉ은 숨소리가 짧고 ㅊ은 길다. 이 차이가 클수록 아이가 듣고 구별하기 쉽다.
받아쓰기: 일레븐랩스 음성 인식(scribe)이 그 낱말로 정확히 알아들은 후보만 쓴다.
결과: rebuild/takes/<id>/t0~t6.mp3, rebuild/takes/report.json, rebuild/takes/review.html
"""
import urllib.error, array, concurrent.futures as cf, itertools, json, math, os, pathlib, re, statistics as st, subprocess, sys, urllib.request, uuid, wave, struct

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'rebuild/takes'; OUT.mkdir(parents=True, exist_ok=True)
SEC = {}
for line in open(os.path.expanduser('~/.talkbloom-secrets')):
    if '=' in line and not line.startswith('#'):
        k, v = line.strip().split('=', 1); SEC[k] = v.strip().strip('"').strip("'")
KEY = SEC['ELEVENLABS_API_KEY']; VOICE = 'L72yGesuLoTFfO1fHS6p'; SR = 44100

SETS = [  # (세트 이름, [(낱말, 파일id, 소리 종류)])  p=예사소리 ㅈ, t=된소리 ㅉ, a=거센소리 ㅊ
    ('짐/찜/침', [('짐', 'jim', 'p'), ('찜', 'jjim', 't'), ('침', 'chim', 'a')]),
    ('자/차', [('자', 'ja', 'p'), ('차', 'cha', 'a')]),
    ('종/총', [('종', 'jong', 'p'), ('총', 'chong', 'a')]),
    ('집/칩', [('집', 'jip', 'p'), ('칩', 'chip', 'a')]),
    ('자요/짜요/차요', [('자요', 'jayo', 'p'), ('짜요', 'jjayo', 't'), ('차요', 'chayo', 'a')]),
    ('줘요/춰요', [('줘요', 'jwoyo', 'p'), ('춰요', 'chwoyo', 'a')]),
    ('쪄요/쳐요', [('쪄요', 'jjyeoyo', 't'), ('쳐요', 'chyeoyo', 'a')]),
    ('주워요/추워요', [('주워요', 'juwoyo', 'p'), ('추워요', 'chuwoyo', 'a')]),
    ('지워요/치워요', [('지워요', 'jiwoyo', 'p'), ('치워요', 'chiwoyo', 'a')]),
    ('질러요/찔러요', [('질러요', 'jilleoyo', 'p'), ('찔러요', 'jjilleoyo', 't')]),
    ('좋아요/쪼아요', [('좋아요', 'joayo', 'p'), ('쪼아요', 'jjoayo', 't')]),
]
VARIANTS = [  # 새 녹음 6번: 안정도·말투·빠르기를 조금씩 바꾼다
    dict(stability=0.6, similarity_boost=0.85, style=0.15, use_speaker_boost=True, speed=0.9),
    dict(stability=0.75, similarity_boost=0.9, style=0.05, use_speaker_boost=True, speed=0.85),
    dict(stability=0.5, similarity_boost=0.85, style=0.25, use_speaker_boost=True, speed=0.9),
    dict(stability=0.85, similarity_boost=0.9, style=0.0, use_speaker_boost=True, speed=0.8),
    dict(stability=0.6, similarity_boost=0.85, style=0.35, use_speaker_boost=True, speed=0.95),
    dict(stability=0.45, similarity_boost=0.8, style=0.2, use_speaker_boost=True, speed=0.85),
]

def _retry(fn, *a):
    import time
    for k in range(6):
        try: return fn(*a)
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503) and k < 5: time.sleep(4 * (k + 1)); continue
            raise

def tts(text, vs, dst, model='eleven_multilingual_v2'): return _retry(_tts, text, vs, dst, model)
def _tts(text, vs, dst, model):
    body = {'text': text, 'model_id': model, 'voice_settings': vs}
    if 'flash' in model: body['language_code'] = 'ko'
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}?output_format=mp3_44100_128',
        data=json.dumps(body).encode(), method='POST',
        headers={'xi-api-key': KEY, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
    with urllib.request.urlopen(req, timeout=120) as r: dst.write_bytes(r.read())

def pcm(path, sr=SR):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-ac', '1', '-ar', str(sr), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return list(array.array('h', raw))

def finish(raw_mp3, dst):   # gen_audio.py 와 같은 손질: 앞뒤 무음 자르기 + 음량 맞추기 + 부드러운 시작·끝
    s = pcm(raw_mp3); n = len(s); win = int(SR * 0.02); ps = [0]
    for v in s: ps.append(ps[-1] + v * v)
    rms = lambda i: math.sqrt((ps[min(n, i + win)] - ps[max(0, i - win)]) / max(1, min(n, i + win) - max(0, i - win)))
    peak = max(rms(i) for i in range(0, n, 64)); thr = peak * 0.04
    i = 0
    while i < n and rms(i) < thr: i += 64
    j = n
    while j > 0 and rms(j - 1) < thr: j -= 64
    seg = s[max(0, i - int(SR * .04)):min(n, j + int(SR * .12))]
    tmp = dst.with_suffix('.wav')
    with wave.open(str(tmp), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(struct.pack('<%dh' % len(seg), *seg))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(tmp), '-af',
        'loudnorm=I=-16:TP=-1.5:LRA=7,afade=t=in:st=0:d=0.01,areverse,afade=t=in:st=0:d=0.03,areverse',
        '-codec:a', 'libmp3lame', '-q:a', '3', str(dst)], check=True)
    tmp.unlink()

def measure(path):   # 숨소리 길이(ms)·모음 첫 음높이(Hz)·길이(s)
    R = 16000; s = pcm(path, R); peak = max(map(abs, s)) or 1
    on = next(i for i, x in enumerate(s) if abs(x) > peak * .03); W = 640; frames = []
    for i in range(on, len(s) - W - 230, 80):
        a = s[i:i + W]; e = sum(x * x for x in a)
        if math.sqrt(e / W) < peak * .06: continue
        best, bl = 0, 0
        for L in range(44, 229):
            b = s[i + L:i + L + W]; c = sum(x * y for x, y in zip(a, b)) / math.sqrt(e * sum(y * y for y in b) + 1)
            if c > best: best, bl = c, L
        if best > .8:
            frames.append((i, R / bl))
            if len(frames) >= 5: break
    if not frames: return None
    return {'vot': round((frames[0][0] - on) / R * 1000), 'f0': round(st.median(f for _, f in frames[:4])), 'dur': round(len(s) / R, 2)}

def stt(path): return _retry(_stt, path)
def _stt(path):
    b = uuid.uuid4().hex
    body = (f'--{b}\r\nContent-Disposition: form-data; name="model_id"\r\n\r\nscribe_v1\r\n--{b}\r\nContent-Disposition: form-data; name="language_code"\r\n\r\nkor\r\n'
            f'--{b}\r\nContent-Disposition: form-data; name="file"; filename="a.mp3"\r\nContent-Type: audio/mpeg\r\n\r\n').encode() + path.read_bytes() + f'\r\n--{b}--\r\n'.encode()
    req = urllib.request.Request('https://api.elevenlabs.io/v1/speech-to-text', data=body, method='POST',
        headers={'xi-api-key': KEY, 'Content-Type': f'multipart/form-data; boundary={b}'})
    return json.load(urllib.request.urlopen(req, timeout=90)).get('text', '')

AFF = {'ㅈ', 'ㅉ', 'ㅊ'}
def onset_ok(word, heard):   # 받아쓴 말이 같은 길이이고 ㅈ·ㅉ·ㅊ 계열로 시작하면 통과('자'→'야', '차'→'가' 같은 것만 탈락)
    return len(heard) == len(word) and sb_jamo(heard[0])[0] in AFF
CHO = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ']
def sb_jamo(ch):
    c = ord(ch) - 0xAC00
    return (CHO[c // 588], (c % 588) // 28, c % 28) if 0 <= c < 11172 else (ch, 0, 0)

def make_word(word, wid):
    d = OUT / wid; d.mkdir(exist_ok=True); rows = []
    t0 = d / 't0.mp3'
    if not t0.exists(): t0.write_bytes((ROOT / 'audio' / f'{wid}.mp3').read_bytes())   # 지금 녹음
    plan = [(k, vs, 'eleven_multilingual_v2') for k, vs in enumerate(VARIANTS, start=1)] + \
           [(len(VARIANTS) + 1 + k, vs, 'eleven_flash_v2_5') for k, vs in enumerate(VARIANTS[:4])]
    for k, vs, model in plan:
        dst = d / f't{k}.mp3'
        if not dst.exists():
            raw = d / f'raw{k}.mp3'; tts(word, vs, raw, model); finish(raw, dst); raw.unlink()
    engine = {0: 'v2', **{k: ('flash' if 'flash' in m else 'v2') for k, _, m in plan}}
    cache = d / 'measure.json'; old = json.loads(cache.read_text()) if cache.exists() else {}
    for k in range(len(plan) + 1):
        if str(k) in old: rows.append(old[str(k)]); continue
        p = d / f't{k}.mp3'; m = measure(p) or {}
        heard = re.sub(r'[^가-힣]', '', stt(p))
        row = {'take': k, 'engine': engine[k], **m, 'heard': heard, 'ok': heard == word, 'onset_ok': onset_ok(word, heard)}
        rows.append(row); old[str(k)] = row
    cache.write_text(json.dumps(old, ensure_ascii=False))
    return wid, rows

def semis(a, b): return 12 * math.log2(a / b)
def rel_score(x, y, tx, ty):   # 두 후보가 얼마나 잘 구별되나(1.0 = 기준선). x,y 순서는 SETS 순서
    pair = {tx, ty}
    if pair == {'p', 'a'} or pair == {'p', 't'}:          # 예사소리 vs 거센/된소리: 첫 음높이 차이(3반음 = 1.0)
        pl, other = (x, y) if tx == 'p' else (y, x)
        sc = semis(other['f0'], pl['f0']) / 3
        if pair == {'p', 't'}: sc += max(0, pl['vot'] - other['vot']) / 100   # 된소리는 숨소리도 짧아야
        return sc
    t, a = (x, y) if tx == 't' else (y, x)                 # 된소리 vs 거센소리: 숨소리 길이 차이(50ms = 1.0)
    return (a['vot'] - t['vot']) / 50

if __name__ == '__main__':
    words = [(w, wid) for _, ws in SETS for (w, wid, _) in ws]
    data = {}
    with cf.ThreadPoolExecutor(2) as ex:
        for wid, rows in ex.map(lambda x: make_word(*x), words):
            data[wid] = rows; print(f'{wid:10} ' + ' '.join(f"t{r['take']}:{r.get('f0','-')}Hz/{r.get('vot','-')}ms{'✓' if r['ok'] else '✗'}" for r in rows), flush=True)
    report = []
    for name, ws in SETS:
        best = None
        for eng in ('v2', 'flash'):
          cands = [[r for r in data[wid] if r.get('engine', 'v2') == eng and r.get('onset_ok') and r.get('f0')] for _, wid, _ in ws]
          if not all(cands): continue
          for combo in itertools.product(*cands):
            rels = [rel_score(combo[i], combo[j], ws[i][2], ws[j][2]) for i in range(len(ws)) for j in range(i + 1, len(ws))]
            durs = [c['dur'] for c in combo]
            setwords = [w for w, _, _ in ws]
            def hscore(i, c):   # 제 낱말 +0.6 · 짝 낱말 −0.6 · 첫소리만 다르게 적힘 0 · 그 밖에 모음 등이 다르게 들림 −0.3
                w, h = ws[i][0], c['heard']
                if h == w: return 0.6
                if h in setwords: return -0.6
                if len(h) == len(w) and h[1:] == w[1:] and sb_jamo(h[0])[1:] == sb_jamo(w[0])[1:]: return 0
                return -0.3
            hear = sum(hscore(i, c) for i, c in enumerate(combo))
            key = (min(rels) - 0.5 * (max(durs) - min(durs)) + hear, sum(rels))
            if best is None or key > best[0]: best = (key, combo, rels)
        if best is None: report.append({'set': name, 'words': [w for w, _, _ in ws], 'ids': [wid for _, wid, _ in ws], 'pick': None}); continue
        cur = [next(r for r in data[wid] if r['take'] == 0) for _, wid, _ in ws]
        cur_rels = [rel_score(cur[i], cur[j], ws[i][2], ws[j][2]) for i in range(len(ws)) for j in range(i + 1, len(ws))] if all(c.get('f0') for c in cur) else []
        report.append({'set': name, 'words': [w for w, _, _ in ws], 'ids': [wid for _, wid, _ in ws], 'kinds': [k for _, _, k in ws],
                       'pick': [c['take'] for c in best[1]], 'pick_info': list(best[1]), 'pick_min': round(min(best[2]), 2),
                       'cur_info': cur, 'cur_min': round(min(cur_rels), 2) if cur_rels else None})
    (OUT / 'report.json').write_text(json.dumps({'data': data, 'report': report}, ensure_ascii=False, indent=1))
    for r in report:
        if r['pick'] is None: print(f"{r['set']:14} 첫소리 검사를 통과한 조합 없음"); continue
        print(f"{r['set']:14} 지금 {r['cur_min']} → t{r['pick']}({r['pick_info'][0].get('engine')}) {r['pick_min']}  " + ' | '.join(f"{w} {i['f0']}Hz {i['vot']}ms 들림:{i['heard']}" for w, i in zip(r['words'], r['pick_info'])))
