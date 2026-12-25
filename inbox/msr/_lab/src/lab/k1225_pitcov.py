"""📈 12/25 16시 — k1225_pitcov: 「그때 S&P500 구성」 자료 틀 점검(수익 전략 아님)
위키 옛 판(oldid 1361794875, 2026-06-30)의 구성표+변경표로 달마다 구성을 되돌려 만들고
① 해마다 구성 수(≈500 이어야) ② yfinance 에 시세가 있는 몫(빠진 종목 = 상폐·인수) ③ 그때 구성 같은 비중 vs 지금 목록 같은 비중(생존 편향 크기)을 잰다.
→ market/lab/k1225_pitcov.json
"""
from __future__ import annotations
import datetime as dt, json, re, os, signal, time
from pathlib import Path
import pandas as pd, numpy as np
OUT = Path("market/lab/k1225_pitcov.json")
try:
    signal.signal(signal.SIGALRM, lambda *_: os._exit(3)); signal.alarm(1500)
except Exception:
    pass
IDX = 'https://en.wikipedia.org/w/index.php'
H = {'User-Agent': 'Mozilla/5.0 (lab research; contact none)'}
OLDID = 1361794875
from html.parser import HTMLParser


class _TP(HTMLParser):
    """표(id 있는 것)를 줄·칸 글자로 — rowspan 채움"""
    def __init__(self):
        super().__init__(); self.tabs = {}; self.stack = []; self.cell = None; self.row = None
    def handle_starttag(self, tag, at):
        at = dict(at)
        if tag == 'table':
            self.stack.append({'id': at.get('id') or f'_t{len(self.tabs)}_{len(self.stack)}', 'rows': [], 'span': {}})
        elif not self.stack:
            return
        elif tag == 'tr' and len(self.stack):
            self.row = []
        elif tag in ('td', 'th') and self.row is not None:
            self.cell = {'t': '', 'h': tag == 'th', 'rs': int((at.get('rowspan') or '1').split()[0] or 1) if str(at.get('rowspan') or '1').strip().isdigit() else 1}
    def handle_endtag(self, tag):
        if not self.stack:
            return
        T_ = self.stack[-1]
        if tag in ('td', 'th') and self.cell is not None and self.row is not None:
            self.row.append(self.cell); self.cell = None
        elif tag == 'tr' and self.row is not None:
            out = []; ci = 0; cells = list(self.row); sp = T_['span']
            while cells or ci in sp:
                if ci in sp:
                    txt, h, left = sp[ci]; out.append((txt, h))
                    if left <= 1: del sp[ci]
                    else: sp[ci] = (txt, h, left - 1)
                else:
                    c = cells.pop(0); out.append((c['t'].strip(), c['h']))
                    if c['rs'] > 1: sp[ci] = (c['t'].strip(), c['h'], c['rs'] - 1)
                ci += 1
            T_['rows'].append(out); self.row = None
        elif tag == 'table':
            t = self.stack.pop(); self.tabs[t['id']] = t['rows']
    def handle_data(self, d):
        if self.cell is not None:
            self.cell['t'] += d




def norm(s):
    return re.sub(r'\[.*?\]', '', s).strip().upper().replace('.', '-')


def members(R):
    import requests
    r = requests.get(IDX, params={'oldid': OLDID}, timeout=60, headers=H)
    p = _TP(); p.feed(r.text); tabs = p.tabs
    R['tables'] = {k: len(v) for k, v in tabs.items()}
    cons = tabs.get('constituents') or []
    cur = {norm(x[0][0]) for x in cons if x and not x[0][1] and x[0][0].strip()}
    ch = tabs.get('changes') or []
    if not ch:  # id 가 다르면 가장 긴 비-구성 표
        cand = [(len(v), k) for k, v in tabs.items() if k != 'constituents']
        if cand: ch = tabs[max(cand)[1]]; R['changes_table_guess'] = max(cand)[1]
    rows = []
    for x in ch:
        if len(x) < 5 or x[0][1]:
            continue
        d = pd.to_datetime(re.sub(r'\[.*?\]', '', x[0][0]), errors='coerce')
        if d is pd.NaT or d != d:
            continue
        rows.append((d, norm(x[1][0]), norm(x[3][0])))
    rows.sort(key=lambda z: z[0], reverse=True)
    R['current_n'] = len(cur); R['changes_n'] = len(rows)
    R['per_year'] = {str(y): sum(1 for z in rows if z[0].year == y) for y in range(2006, 2027)}
    R['per_year_add'] = {str(y): sum(1 for z in rows if z[0].year == y and z[1]) for y in range(2006, 2027)}
    R['per_year_rm'] = {str(y): sum(1 for z in rows if z[0].year == y and z[2]) for y in range(2006, 2027)}
    months = pd.period_range('2008-01', '2026-06', freq='M')
    st = set(cur); k = 0; mem = {}
    for m in reversed(months):
        m0 = m.to_timestamp()
        while k < len(rows) and rows[k][0] > m0:
            d, ad, rm = rows[k]
            if ad: st.discard(ad)
            if rm: st.add(rm)
            k += 1
        mem[m] = set(st)
    R['n_by_june'] = {str(m.year): len(v) for m, v in mem.items() if m.month == 6}
    return cur, mem, rows


def main():
    import yfinance as yf
    t0 = time.time()
    R = {'at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%d %H:%M UTC'), 'oldid': OLDID}
    cur, mem, rows = members(R)
    print('members ok', R.get('changes_n'), R.get('n_by_june'), flush=True)
    U = sorted(set().union(*[v for m, v in mem.items() if m.year <= 2016]) | cur)
    R['universe_n'] = len(U)
    C = {}
    for i in range(0, len(U), 120):
        ch_ = U[i:i + 120]
        try:
            df = yf.download(ch_, start='2008-05-01', end='2017-01-31', auto_adjust=True, progress=False, threads=True)
            c = df['Close'] if isinstance(df.columns, pd.MultiIndex) else df[['Close']].rename(columns={'Close': ch_[0]})
            for t in c.columns:
                s = c[t].dropna()
                if len(s) > 5: C[t] = s
        except Exception as e:
            R.setdefault('dl_err', []).append(repr(e)[:120])
        print('dl', i, len(C), round(time.time() - t0), flush=True)
    px = pd.DataFrame(C).sort_index()
    # ② 시세 있는 몫
    cov = {}
    for y in range(2008, 2017):
        m = pd.Period(f'{y}-07' if y == 2008 else f'{y}-01', 'M')
        S = mem[m]; d0 = m.to_timestamp(); w = px.loc[d0:d0 + pd.Timedelta(days=10)]
        have = [t for t in S if t in w.columns and w[t].notna().any()]
        gone = sorted(set(S) - set(have))
        cov[str(m)] = {'n': len(S), 'have': len(have), 'pct': round(100 * len(have) / max(1, len(S)), 1),
                       'in_current': len(S & cur), 'missing_sample': gone[:25]}
    R['coverage'] = cov
    # 빠진 종목 운명: 변경표에서 빠진 종목 중 시세 없는 몫
    rm08 = [z[2] for z in rows if z[2] and pd.Timestamp('2008-07-01') <= z[0] <= pd.Timestamp('2016-12-31')]
    R['removed_2008_16'] = {'n': len(rm08), 'with_px': sum(1 for t in rm08 if t in px.columns)}
    # ③ 같은 비중 달 리밸 · 2008-07~2016-12 · 그때 구성(시세 있는 것만) vs 지금 목록(2026-06)
    ret = px.pct_change(fill_method=None)
    me = px.resample('ME').last().index
    def ew(get_set):
        nav = [1.0]; out = []
        for a, b in zip(me[:-1], me[1:]):
            if a < pd.Timestamp('2008-06-30') or b > pd.Timestamp('2016-12-31'):
                continue
            S = [t for t in get_set(a) if t in px.columns and pd.notna(px[t].asof(a)) ]
            r = ret.loc[(ret.index > a) & (ret.index <= b), S]
            g = (1 + r.fillna(0)).prod() - 1  # 중간 상폐 = 마지막 값에서 멈춤(0 수익)
            out.append((b, float(g.mean()) if len(g) else 0.0, len(S)))
        s = pd.Series([x[1] for x in out], index=[x[0] for x in out])
        n = (1 + s).prod(); yrs = len(s) / 12
        dd = ((1 + s).cumprod() / (1 + s).cumprod().cummax() - 1).min()
        return {'cagr': round(100 * (n ** (1 / yrs) - 1), 2), 'mdd_m': round(100 * dd, 1), 'avg_n': round(float(np.mean([x[2] for x in out])), 1),
                'yearly': {str(y): round(100 * float((1 + s[s.index.year == y]).prod() - 1), 1) for y in range(2008, 2017)}}
    R['ew_pit'] = ew(lambda a: mem[pd.Period(a, 'M') + 1] if (pd.Period(a, 'M') + 1) in mem else set())
    R['ew_now'] = ew(lambda a: cur)
    try:
        spy = yf.download('SPY', start='2008-05-01', end='2017-01-31', auto_adjust=True, progress=False)['Close'].squeeze()
        sm = spy.resample('ME').last(); sm = sm[(sm.index >= '2008-06-30') & (sm.index <= '2016-12-31')]
        R['spy_cagr'] = round(100 * ((sm.iloc[-1] / sm.iloc[0]) ** (12 / (len(sm) - 1)) - 1), 2)
        rsp = yf.download('RSP', start='2008-05-01', end='2017-01-31', auto_adjust=True, progress=False)['Close'].squeeze()
        rm_ = rsp.resample('ME').last(); rm_ = rm_[(rm_.index >= '2008-06-30') & (rm_.index <= '2016-12-31')]
        R['rsp_cagr'] = round(100 * ((rm_.iloc[-1] / rm_.iloc[0]) ** (12 / (len(rm_) - 1)) - 1), 2)
    except Exception as e:
        R['bench_err'] = repr(e)[:120]
    R['secs'] = round(time.time() - t0)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(R, ensure_ascii=False, indent=1), encoding='utf-8')
    print(json.dumps({k: R[k] for k in R if k not in ('coverage',)}, ensure_ascii=False)[:3000])


if __name__ == '__main__':
    main()
