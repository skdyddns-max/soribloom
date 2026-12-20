#!/usr/bin/env python3
"""녹음 방식 비교: 같은 낱말을 여러 방식으로 만들어 받아쓰기로 알아듣는 비율을 잰다."""
import json, os, pathlib, re, subprocess, sys, time, urllib.request, urllib.error
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import takes as T
OUT = T.OUT / '_engines'; OUT.mkdir(exist_ok=True)
WORDS = [('자', 'ja'), ('차', 'cha'), ('짜요', 'jjayo'), ('차요', 'chayo'), ('쪄요', 'jjyeoyo'), ('쪼아요', 'jjoayo'), ('춰요', 'chwoyo'), ('칩', 'chip'), ('짐', 'jim'), ('침', 'chim')]
VS = dict(stability=0.6, similarity_boost=0.85, style=0.15, use_speaker_boost=True, speed=0.9)

def el(text, dst, model, extra=None):
    body = {'text': text, 'model_id': model, 'voice_settings': VS}
    if extra: body.update(extra)
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{T.VOICE}?output_format=mp3_44100_128', data=json.dumps(body).encode(), method='POST',
        headers={'xi-api-key': T.KEY, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
    with urllib.request.urlopen(req, timeout=120) as r: dst.write_bytes(r.read())

def mac(text, dst, voice):
    aiff = dst.with_suffix('.aiff'); subprocess.run(['say', '-v', voice, '-r', '150', '-o', str(aiff), text], check=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(aiff), '-codec:a', 'libmp3lame', '-q:a', '3', str(dst)], check=True); aiff.unlink()

ENGINES = {
    'v2_클론': lambda w, d: T._retry(el, w, d, 'eleven_multilingual_v2'),
    'v3_클론': lambda w, d: T._retry(el, w, d, 'eleven_v3'),
    'flash_클론_ko': lambda w, d: T._retry(el, w, d, 'eleven_flash_v2_5', {'language_code': 'ko'}),
}
for v in sys.argv[1:]:
    ENGINES['mac_' + v] = (lambda vv: (lambda w, d: mac(w, d, vv)))(v)

res = {}
for name, fn in ENGINES.items():
    ok = 0; heard = []
    for w, wid in WORDS:
        raw = OUT / f'{name}_{wid}_raw.mp3'; dst = OUT / f'{name}_{wid}.mp3'
        try:
            if not dst.exists(): fn(w, raw); T.finish(raw, dst); raw.unlink(missing_ok=True)
            h = re.sub(r'[^가-힣]', '', T.stt(dst)); good = h == w; ok += good; heard.append(f"{w}→{h or '∅'}{'✓' if good else ''}")
        except Exception as e:
            heard.append(f'{w}→오류({str(e)[:40]})')
    res[name] = (ok, heard); print(f'{name:16} {ok}/{len(WORDS)}  ' + ' '.join(heard), flush=True)
