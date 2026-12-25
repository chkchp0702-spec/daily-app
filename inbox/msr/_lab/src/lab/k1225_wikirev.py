"""📈 12/25 12시 — k1225_wikirev: 위키 S&P500 페이지에서 「Selected changes」 표가 빠진 때 찾기 · 옛 판(oldid)엔 변경표가 있는지(수익 계산 없음 · 3분)
→ market/lab/k1225_wikirev.json
"""
from __future__ import annotations
import datetime as dt, json, re, os, signal
from pathlib import Path
OUT = Path("market/lab/k1225_wikirev.json")
try:
    signal.signal(signal.SIGALRM, lambda *_: os._exit(3)); signal.alarm(300)
except Exception:
    pass
API = 'https://en.wikipedia.org/w/api.php'
IDX = 'https://en.wikipedia.org/w/index.php'
H = {'User-Agent': 'Mozilla/5.0 (lab research; contact none)'}
MON = r'(January|February|March|April|May|June|July|August|September|October|November|December)'


def main():
    import requests
    R = {'at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%d %H:%M UTC'), 'revs': []}
    for start in ('2024-12-31', '2025-06-30', '2025-12-31', '2026-03-31', '2026-06-30', '2026-08-31', '2026-10-31', '2026-11-30', '2026-12-20'):
        row = {'asof': start}
        try:
            j = requests.get(API, params={'action': 'query', 'prop': 'revisions', 'titles': 'List of S&P 500 companies', 'rvlimit': 1,
                                          'rvstart': start + 'T23:59:59Z', 'rvdir': 'older', 'rvprop': 'ids|timestamp|size|comment', 'format': 'json'},
                             headers=H, timeout=30).json()
            pg = list(j['query']['pages'].values())[0]; rv = pg['revisions'][0]
            row.update({'oldid': rv['revid'], 'ts': rv['timestamp'], 'size': rv['size']})
            t = requests.get(IDX, params={'oldid': rv['revid'], 'action': 'raw'}, headers=H, timeout=30).text
            row['wikitables'] = t.count('{|')
            row['has_selected_changes'] = 'Selected changes' in t
            dl = re.findall(r'\|\s*' + MON + r'\s+\d{1,2},\s+((?:19|20)\d\d)', t)
            row['date_lines'] = len(dl)
            yrs = sorted({int(y) for _, y in dl})
            row['years'] = [yrs[0], yrs[-1]] if yrs else None
            row['n_per_year_2008_2016'] = {str(y): sum(1 for _, yy in dl if int(yy) == y) for y in range(2008, 2017)}
        except Exception as e:
            row['err'] = repr(e)[:200]
        R['revs'].append(row); print(row, flush=True)
    try:  # 빠진 판 찾기: 최근 판들 크기 변화
        j = requests.get(API, params={'action': 'query', 'prop': 'revisions', 'titles': 'List of S&P 500 companies', 'rvlimit': 200,
                                      'rvprop': 'ids|timestamp|size|comment', 'format': 'json'}, headers=H, timeout=30).json()
        rv = list(j['query']['pages'].values())[0]['revisions']
        drops = []
        for a, b in zip(rv, rv[1:]):
            if b['size'] - a['size'] > 20000:
                drops.append({'oldid': a['revid'], 'ts': a['timestamp'], 'size_before': b['size'], 'size_after': a['size'], 'comment': (a.get('comment') or '')[:160]})
        R['big_drops'] = drops; R['rev_span'] = [rv[-1]['timestamp'], rv[0]['timestamp']]
        print('drops', drops, flush=True)
    except Exception as e:
        R['drops_err'] = repr(e)[:200]
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(R, ensure_ascii=False, indent=1), encoding='utf-8')


if __name__ == '__main__':
    main()
