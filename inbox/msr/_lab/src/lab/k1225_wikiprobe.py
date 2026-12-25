"""📈 12/25 12시 — k1225_wikiprobe: 「그때 S&P500 구성」 자료 틀 점검(수익 계산 없음 · 3분)
k1223_spxeps2 에서 위키 변경표 읽기가 0건이었던 원인을 봄: 페이지의 표마다 id·class·캡션·앞 제목·머리줄·줄 수 · 날짜처럼 생긴 첫 칸 수
→ market/lab/k1225_wikiprobe.json
"""
from __future__ import annotations
import datetime as dt, json, re, time, signal, os
from html.parser import HTMLParser
from pathlib import Path

OUT = Path("market/lab/k1225_wikiprobe.json")


def _bye(*_):
    print('시간 초과 — 스스로 끝냄', flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(300)
except Exception:
    pass

URLS = ['https://en.wikipedia.org/wiki/List_of_S%26P_500_companies',
        'https://en.wikipedia.org/w/index.php?title=List_of_S%26P_500_companies&action=raw']
DATE = re.compile(r'^(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+(19|20)\d\d')


class TP(HTMLParser):
    def __init__(self):
        super().__init__(); self.tabs = []; self.depth = 0; self.cur = None; self.cell = None; self.row = None
        self.last_h = ''; self.in_h = False; self.htxt = ''; self.in_cap = False

    def handle_starttag(self, tag, a):
        a = dict(a)
        if tag in ('h2', 'h3'):
            self.in_h = True; self.htxt = ''
        if tag == 'table':
            self.depth += 1
            if self.depth == 1:
                self.cur = {'id': a.get('id'), 'cls': a.get('class'), 'head': self.last_h, 'cap': '', 'rows': []}
        if self.depth == 1 and self.cur is not None:
            if tag == 'caption':
                self.in_cap = True
            if tag == 'tr':
                self.row = []
            if tag in ('td', 'th') and self.row is not None:
                self.cell = ['', tag, a.get('rowspan'), a.get('colspan')]

    def handle_endtag(self, tag):
        if tag in ('h2', 'h3') and self.in_h:
            self.in_h = False; self.last_h = self.htxt.strip()[:80]
        if self.depth == 1 and self.cur is not None:
            if tag == 'caption':
                self.in_cap = False
            if tag in ('td', 'th') and self.cell is not None and self.row is not None:
                self.row.append(self.cell); self.cell = None
            if tag == 'tr' and self.row is not None:
                self.cur['rows'].append(self.row); self.row = None
        if tag == 'table':
            if self.depth == 1 and self.cur is not None:
                self.tabs.append(self.cur); self.cur = None
            self.depth -= 1

    def handle_data(self, d):
        if self.in_h:
            self.htxt += d
        if self.in_cap and self.cur is not None:
            self.cur['cap'] += d
        if self.cell is not None:
            self.cell[0] += d


def main():
    import requests
    R = {'at': dt.datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC'), 'pages': []}
    for u in URLS:
        t0 = time.time()
        try:
            r = requests.get(u, timeout=40, headers={'User-Agent': 'Mozilla/5.0 (lab research; contact none)'})
            txt = r.text
            pg = {'url': u, 'code': r.status_code, 'kb': len(txt) // 1024, 'sec': round(time.time() - t0, 1)}
            if 'action=raw' in u:
                pg['wikitable_n'] = txt.count('{|')
                pg['date_lines'] = len(re.findall(r'\|\s*(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+(19|20)\d\d', txt))
                pg['transclude'] = re.findall(r'\{\{\s*(:?[^|}]{3,80})', txt)[:40]
                pg['h2'] = re.findall(r'^==+\s*([^=]+?)\s*==+', txt, re.M)[:30]
                i = txt.find('Selected changes')
                pg['changes_snip'] = txt[i:i + 1500] if i >= 0 else txt[:0]
            else:
                p = TP(); p.feed(txt)
                tabs = []
                for tb in p.tabs:
                    rows = tb['rows']
                    first = [re.sub(r'\[.*?\]', '', r_[0][0]).strip() for r_ in rows if r_]
                    tabs.append({'id': tb['id'], 'cls': tb['cls'], 'head': tb['head'], 'cap': tb['cap'].strip()[:80],
                                 'nrows': len(rows), 'ncols_max': max((len(r_) for r_ in rows), default=0),
                                 'hdr': [[c[0].strip()[:30] for c in r_] for r_ in rows[:2]],
                                 'date_first': sum(1 for f in first if DATE.match(f)),
                                 'rowspan_first': sum(1 for r_ in rows if r_ and r_[0][2]),
                                 'sample': [[c[0].strip()[:25] for c in r_] for r_ in rows[2:6]],
                                 'last': [[c[0].strip()[:25] for c in r_] for r_ in rows[-2:]]})
                pg['tables'] = tabs
                pg['has_changes_id'] = 'id="changes"' in txt
                pg['h2'] = re.findall(r'<h2[^>]*>(.*?)</h2>', txt, re.S)[:20]
                pg['h2'] = [re.sub('<[^>]+>', '', h).strip()[:60] for h in pg['h2']]
        except Exception as e:
            pg = {'url': u, 'err': repr(e)[:300]}
        R['pages'].append(pg)
        print(json.dumps({k: v for k, v in pg.items() if k not in ('tables', 'changes_snip', 'transclude')}, ensure_ascii=False)[:600], flush=True)
        for tb in pg.get('tables', []):
            print(' 표', tb['id'], tb['cls'], tb['head'], tb['nrows'], tb['ncols_max'], '날짜첫칸', tb['date_first'], 'rowspan', tb['rowspan_first'], tb['hdr'][:1], flush=True)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(R, ensure_ascii=False, indent=1), encoding='utf-8')


if __name__ == '__main__':
    main()
