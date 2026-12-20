#!/usr/bin/env python3
"""takes.py 가 고른 녹음을 audio/ 에 넣고(예전 녹음은 rebuild/takes/_backup_20261220/ 에 보관), 비교 페이지를 만든다."""
import json, shutil, pathlib, html
R = json.load(open('rebuild/takes/report.json')); D = R['data']
override = {'짐/찜/침': [8, 7, 9], '집/칩': [10, 10]}   # 시아의 짐/집 받침 쌍과 같은 모델(flash)로 맞춤
bk = pathlib.Path('rebuild/takes/_backup_20261220'); bk.mkdir(exist_ok=True)
rows, changed = [], []
for r in R['report']:
    picks = override.get(r['set'], r['pick'])
    for w, wid, t in zip(r['words'], r['ids'], picks):
        dst = pathlib.Path(f'audio/{wid}.mp3')
        if not (bk / f'{wid}.mp3').exists(): shutil.copy(dst, bk / f'{wid}.mp3')
        if t != 0: shutil.copy(f'rebuild/takes/{wid}/t{t}.mp3', dst); changed.append(wid)
        info = next(x for x in D[wid] if x['take'] == t); cur = next(x for x in D[wid] if x['take'] == 0)
        rows.append((r['set'], w, wid, t, info, cur))
pathlib.Path('rebuild/takes/applied.json').write_text(json.dumps({'override': override, 'changed': changed}, ensure_ascii=False))
def desc(x): return f"첫 음높이 {x.get('f0', '-')}Hz · 숨소리 {x.get('vot', '-')}ms · 받아쓰기 '{html.escape(x.get('heard', ''))}'"
body, last = [], None
for s, w, wid, t, info, cur in rows:
    if s != last:
        if last: body.append('</table>')
        body.append(f'<h2>{html.escape(s)}</h2><table><tr><th>낱말</th><th>예전 녹음</th><th>새 녹음</th></tr>'); last = s
    label = '예전 녹음 그대로' if t == 0 else f"후보 {t}번({info.get('engine')})"
    body.append(f"<tr><td><b>{w}</b></td><td><audio controls src='_backup_20261220/{wid}.mp3'></audio><div class=m>{desc(cur)}</div></td>"
                f"<td><audio controls src='{wid}/t{t}.mp3'></audio><div class=m>{label} · {desc(info)}</div></td></tr>")
body.append('</table>')
css = ("body{font-family:-apple-system,'Apple SD Gothic Neo',sans-serif;max-width:1000px;margin:24px auto;padding:0 16px;color:#2E5D44;background:#FAF7F0}"
       "h1,h2{color:#173F2B}h2{margin-top:26px}table{width:100%;border-collapse:collapse;background:#fff}td,th{padding:8px;border-bottom:1px solid #ECE5D8;text-align:left;vertical-align:top}"
       "th{background:#F1ECE1}audio{width:260px}.m{font-size:12px;color:#5C6B62;margin-top:4px}p{line-height:1.6}")
page = ("<!DOCTYPE html><html lang=ko><head><meta charset=utf-8><title>ㅈ·ㅉ·ㅊ 녹음 비교</title><style>" + css + "</style></head><body>"
        "<h1>ㅈ·ㅉ·ㅊ 녹음 비교 (2026-12-20)</h1>"
        "<p>같은 용디쌤 목소리로 낱말마다 후보 11개를 만들고, 세트 안에서 가장 잘 구별되는 조합을 골랐습니다. 한국어에서 <b>ㅈ은 모음이 낮게</b>, <b>ㅉ·ㅊ은 높게</b> 시작하고, "
        "<b>ㅉ은 숨소리가 짧고 ㅊ은 깁니다</b>. 그 차이가 클수록 아이가 듣고 구별하기 쉽습니다. 받아쓰기는 자주 쓰는 말 쪽으로 기우는 경향이 있어(예: 쪼아요 → '좋아요') 참고로만 봐 주세요.</p>"
        + ''.join(body) + "</body></html>")
pathlib.Path('rebuild/takes/review.html').write_text(page)
print('changed', len(changed), changed)
