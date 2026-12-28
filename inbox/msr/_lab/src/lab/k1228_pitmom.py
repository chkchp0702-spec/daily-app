"""📈 12/28 12시 — k1228_pitmom: 「그때 S&P500 구성」 안 추세(모멘텀) 상위 N — 상대 덤 1판(Q12/24-1 ① 시험)
위키 옛 판(oldid 1361794875, 2026-06-30) 구성표+변경표로 달마다 그때 구성을 되돌리고(k1225_pitcov 와 같은 틀),
시세 있는 종목만으로 ① 같은 비중 바구니(EW) ② 지난 L일(최근 21일 뺌) 수익 상위 N 같은 비중 · 달 1회 를 비교.
판정은 절대 수익이 아니라 「같은 틀 EW 대비 상대 덤」. 앞(2008-07~2016) 고르기 → 뒤(2017~) 시험.
→ market/lab/k1228_pitmom.json
"""
from __future__ import annotations
import datetime as dt, json, re, os, signal, time, sys
from pathlib import Path
import pandas as pd, numpy as np
OUT = Path("market/lab/k1228_pitmom.json")
try:
    signal.signal(signal.SIGALRM, lambda *_: os._exit(3)); signal.alarm(1700)
except Exception:
    pass
# ── 구성 되돌리기 틀(k1225_pitcov 그대로 복사) ──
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



F0, F1, B0 = pd.Timestamp('2008-07-01'), pd.Timestamp('2016-12-31'), pd.Timestamp('2017-01-01')


def st(r: pd.Series):
    r = r.dropna()
    if len(r) < 30:
        return None
    nav = (1 + r).cumprod(); yrs = len(r) / 252
    cagr = nav.iloc[-1] ** (1 / yrs) - 1; vol = r.std() * np.sqrt(252)
    dd = (nav / nav.cummax() - 1).min()
    return {'cagr': round(100 * cagr, 2), 'vol': round(100 * vol, 1), 'mdd': round(100 * dd, 1),
            'sharpe': round(float(r.mean() * 252 / vol), 2) if vol > 0 else None}


def yearly(r):
    return {str(y): round(100 * float((1 + r[r.index.year == y]).prod() - 1), 1) for y in sorted(set(r.index.year))}


def main():
    import yfinance as yf
    t0 = time.time()
    R = {'at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%d %H:%M UTC'), 'oldid': 1361794875}
    cur, mem, rows = members(R)
    print('members ok', R.get('changes_n'), flush=True)
    U = sorted(set().union(*mem.values()) | cur)
    R['universe_n'] = len(U)
    C = {}
    for i in range(0, len(U), 150):
        ch_ = U[i:i + 150]
        try:
            df = yf.download(ch_, start='2007-03-01', auto_adjust=True, progress=False, threads=True)
            c = df['Close'] if isinstance(df.columns, pd.MultiIndex) else df[['Close']].rename(columns={'Close': ch_[0]})
            for t in c.columns:
                s = c[t].dropna()
                if len(s) > 30: C[t] = s
        except Exception as e:
            R.setdefault('dl_err', []).append(repr(e)[:120])
        print('dl', i, len(C), round(time.time() - t0), flush=True)
    px = pd.DataFrame(C).sort_index()
    px = px[px.index >= '2007-03-01']
    B = yf.download(['SPY', 'QQQ', 'RSP', '^TNX'], start='2007-03-01', auto_adjust=True, progress=False)['Close']
    B = B.reindex(px.index).ffill()
    ret = px.pct_change(fill_method=None)
    # 자료 흠 거르기: 하루 ±80% 넘는 날 있는 종목-구간은 그 날 수익 0 처리(기록)
    bad = (ret.abs() > 0.8)
    R['bad_days'] = int(bad.sum().sum())
    ret = ret.mask(bad, 0.0)
    me = px.groupby(px.index.to_period('M')).apply(lambda d: d.index[-1]).tolist()
    me = [d for d in me if d >= pd.Timestamp('2008-06-27')]
    pos = {d: i for i, d in enumerate(px.index)}
    cov = {}

    def members_at(a):
        p = pd.Period(a, 'M') + 1
        return mem.get(p, cur)  # 2026-07~ 은 6/30 구성 그대로(근사)

    NS = [5, 8, 10, 12, 16, 20, 24, 30, 40, 50]
    LBS = [101, 126, 151, 202, 252, 302]
    keys = ['EW'] + [f'M{L}_N{N}' for L in LBS for N in NS] + ['M252_N20_noNVDA', 'EW_noNVDA']
    out = {k: [] for k in keys}; turn = {k: [] for k in keys}; prevw = {k: None for k in keys}
    picks_log = {}
    for a, b in zip(me[:-1], me[1:]):
        ia = pos[a]
        S = [t for t in members_at(a) if t in px.columns and pd.notna(px[t].iat[ia])]
        if a.month == 12 or a == me[0]:
            cov[str(a.date())] = len(S)
        win = ret.index[(ret.index > a) & (ret.index <= b)]
        rw = ret.loc[win]
        sel = {'EW': S, 'EW_noNVDA': [t for t in S if t != 'NVDA']}
        for L in LBS:
            if ia - L < 0:
                continue
            p0 = px.iloc[ia - L]; p1 = px.iloc[ia - 21]
            m = (p1 / p0 - 1)[S].dropna()
            m = m[np.isfinite(m)]
            order = m.sort_values(ascending=False).index.tolist()
            for N in NS:
                sel[f'M{L}_N{N}'] = order[:N]
            if L == 252:
                sel['M252_N20_noNVDA'] = [t for t in order if t != 'NVDA'][:20]
                picks_log[str(a.date())] = order[:10]
        for k in keys:
            s_ = sel.get(k)
            if not s_:
                continue
            r = rw[s_].fillna(0.0)
            cp = (1 + r).cumprod()
            nav = cp.mean(axis=1)
            dr = nav.pct_change(); dr.iloc[0] = nav.iloc[0] - 1
            # 회전: 이전 달 끝 비중(흘러간 값) vs 새 같은 비중
            neww = pd.Series(1 / len(s_), index=s_)
            pw = prevw[k]
            to = 1.0 if pw is None else float(neww.sub(pw, fill_value=0).abs().sum())
            turn[k].append((win[0], to))
            endw = cp.iloc[-1] / cp.iloc[-1].sum(); prevw[k] = endw
            out[k].append(dr)
    D = {k: pd.concat(v) for k, v in out.items() if v}
    br = B.pct_change(fill_method=None)
    for t in ['SPY', 'QQQ', 'RSP']:
        D[t] = br[t].loc[D['EW'].index]
    def cost(k, c):
        r = D[k].copy()
        if k in turn:
            for d, to in turn[k]:
                if d in r.index: r.loc[d] -= to * c
        return r
    TO = {k: round(float(np.mean([x[1] for x in v])) * 12 * 100, 0) for k, v in turn.items() if v}
    # 지금과 비슷한 날: SPY 3년 +40% 넘음 · 10년 금리 1년 변화 > 0
    spy3 = B['SPY'] / B['SPY'].shift(756) - 1; tnx1 = B['^TNX'] - B['^TNX'].shift(252)
    sim = (spy3 > 0.40) & (tnx1 > 0)
    simd = sim[sim].index
    res = {}
    for k in D:
        r = D[k]
        rf, rb = r[(r.index >= F0) & (r.index <= F1)], r[r.index >= B0]
        rs = r[r.index.isin(simd)]
        e = {'front': st(rf), 'back': st(rb), 'back_2021': st(r[r.index >= '2021-01-01']),
             'sim_ann': round(100 * float((1 + rs).prod() ** (252 / max(1, len(rs))) - 1), 1) if len(rs) > 20 else None,
             'turn_pct_yr': TO.get(k)}
        if k in turn:
            for c in (0.001, 0.0025):
                rc = cost(k, c)
                e[f'back_c{int(c*10000)}'] = st(rc[rc.index >= B0])['cagr']
                e[f'front_c{int(c*10000)}'] = st(rc[(rc.index >= F0) & (rc.index <= F1)])['cagr']
        res[k] = e
    R['n_sim_days'] = int(len(simd))
    R['coverage_dec'] = cov
    R['res'] = res
    # 앞 구간 상대 덤 1등(EW 대비) → 뒤 시험 · ±20% 이웃
    ewf = res['EW']['front']['cagr']; ewb = res['EW']['back']['cagr']
    grid = {k: (res[k]['front']['cagr'] - ewf, res[k]['back']['cagr'] - ewb) for k in res if k.startswith('M') and 'no' not in k and res[k]['front']}
    best = max(grid, key=lambda k: grid[k][0])
    R['grid_rel'] = {k: [round(v[0], 2), round(v[1], 2)] for k, v in grid.items()}
    R['front_best'] = best
    R['back_rank_of_front_best'] = sorted(grid, key=lambda k: -grid[k][1]).index(best) + 1
    R['n_grid'] = len(grid)
    R['share_back_pos'] = round(100 * sum(1 for v in grid.values() if v[1] > 0) / len(grid), 1)
    R['share_back_ge3'] = round(100 * sum(1 for v in grid.values() if v[1] >= 3) / len(grid), 1)
    R['share_front_pos'] = round(100 * sum(1 for v in grid.values() if v[0] > 0) / len(grid), 1)
    for k in {best, 'M252_N20', 'EW', 'SPY', 'QQQ', 'M252_N20_noNVDA', 'EW_noNVDA'}:
        if k in D: res[k]['yearly'] = yearly(D[k][D[k].index >= F0])
    R['picks_top10_last'] = {k: picks_log[k] for k in list(picks_log)[-3:]}
    R['picks_top10_2016'] = {k: v for k, v in picks_log.items() if k.startswith('2016-12') or k.startswith('2020-12') or k.startswith('2023-12')}
    R['secs'] = round(time.time() - t0)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(R, ensure_ascii=False, indent=1), encoding='utf-8')
    print(json.dumps({k: R[k] for k in ('front_best', 'back_rank_of_front_best', 'share_back_pos', 'share_front_pos', 'secs')}, ensure_ascii=False))


if __name__ == '__main__':
    main()
