"""📈 12/1 12시(11/30 16시 것 다시 올림 · 내용 같음 + 20분 멈춤 방지)
📈 11/30 16시 — 「그때 시가총액 상위 N개 몰기」(당시 알 수 있던 초대형 기술주 N개만 들기)
갈래 ① 코어를 「강한 것 몰기」 중 아직 안 해 본 것: 모멘텀이 아니라 **크기(시가총액) 순위**로 고름.
 · 후보: 미국 상장 대형 기술·나스닥 대표주 약 55개(지금 상장돼 있는 것만 — 생존 편향 있음, 결과에 적음)
 · 그날 시총 ≈ 액면분할 반영 종가 × 지금 주식 수(자사주 매입·증자 이력은 반영 못 함 — 근사, 흔들기로 확인)
 · 순위는 하루 전 종가 기준 → 다음 거래일부터 · 매년/분기/달 말에 다시 고름 · 비용 사고판 양 × 0.1%(0.25% 도)
 · 틀(🎯 닮은꼴 · 월말 흐름은 뺌): S&P500 200일선 아래 3일 🔴(칸 50%+현금 50%) · 위 3일 🟢(칸 100%)
   + 변동성 맞춤 min(1, 22% ÷ 나스닥100 20일 변동성)·아래 한도 70%·5%p 띠 · 판단 다음 날부터
 · 앞 2008-07~2016 에서 고르고 뒤 2017~ 에서 시험 · 레버리지 없음
결과: market/lab/k1201_topcap.json
"""
import json, os, sys, math, time, datetime as dt
from pathlib import Path
import numpy as np, pandas as pd

OUT = Path('market/lab/k1201_topcap.json')
if not Path('market/lab').exists():
    OUT = Path(__file__).resolve().parents[2] / 'market' / 'lab' / 'k1201_topcap.json'
TEST = os.environ.get('LABTEST') == '1'
# 12/1 다시 올림(11/30 16시 요청이 서버에서 안 돌았음) — 멈춤 방지: 20분 넘으면 스스로 끝냄
import signal
def _bye(*_):
    print('시간 초과 20분 — 스스로 끝냄', flush=True); os._exit(3)
try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1200)
except Exception:
    pass
UNIV = ['MSFT', 'AAPL', 'GOOGL', 'AMZN', 'META', 'NVDA', 'TSLA', 'AVGO', 'COST', 'NFLX', 'CSCO', 'INTC', 'ORCL', 'QCOM',
        'AMGN', 'GILD', 'CMCSA', 'PEP', 'ADBE', 'TXN', 'SBUX', 'EBAY', 'AMD', 'PYPL', 'TMUS', 'LIN', 'BKNG', 'AMAT', 'MU',
        'ISRG', 'INTU', 'HON', 'DELL', 'MDLZ', 'KHC', 'PLTR', 'APP', 'MSTR', 'BIIB', 'ADP', 'CHTR', 'REGN', 'VRTX', 'PANW',
        'CRWD', 'LRCX', 'KLAC', 'ADI', 'CRM', 'IBM', 'NOW', 'UBER', 'ABNB', 'MRVL', 'FOXA']
EXTRA = ['SPY', 'QQQ', 'BIL', '^GSPC', '^TNX', '^NDX', '^IRX', 'GOOG']
IS0, IS1, OS0 = '2008-07-01', '2016-12-31', '2017-01-01'


def load():
    if TEST:
        rng = np.random.default_rng(1)
        idx = pd.bdate_range('1994-01-03', '2026-11-27')
        cols = UNIV + EXTRA
        R = pd.DataFrame(rng.normal(0.0005, 0.02, (len(idx), len(cols))), index=idx, columns=cols)
        P = (1 + R).cumprod() * 50
        P.loc[:'2012-05-17', 'META'] = np.nan
        P.loc[:'2007-05-30', 'BIL'] = np.nan
        P['BIL'] = 90 * (1 + 0.0001) ** np.arange(len(idx)); P.loc[:'2007-05-30', 'BIL'] = np.nan
        P['^TNX'] = 4.0 + np.cumsum(rng.normal(0, 0.03, len(idx))); P['^IRX'] = 3.0
        sh = {t: float(rng.uniform(1e9, 1e10)) for t in UNIV}
        return P.copy(), P.copy(), sh, {}
    import yfinance as yf
    df = yf.download(UNIV + EXTRA, start='1994-01-01', auto_adjust=False, progress=False, threads=True)
    C = df['Close'].copy(); A = df['Adj Close'].copy()
    C.index = pd.to_datetime(C.index).tz_localize(None); A.index = C.index
    sh, src = {}, {}
    def mcap(t):
        tk = yf.Ticker(t); a = b = None
        try:
            a = float(tk.info.get('marketCap') or 0) or None
        except Exception:
            a = None
        try:
            fi = tk.fast_info
            b = float(fi['market_cap']) if fi['market_cap'] else None
        except Exception:
            try:
                b = float(tk.fast_info.market_cap)
            except Exception:
                b = None
        return a, b
    for t in UNIV:
        try:
            a, b = mcap(t)
            if t == 'GOOGL':
                a2, b2 = mcap('GOOG')
                if b and b2:
                    b = b + b2          # A주 + C주 (B주는 빠짐)
            m = max([x for x in (a, b) if x] or [0])
            last = C[t].dropna()
            if m > 0 and len(last):
                sh[t] = m / float(last.iloc[-1]); src[t] = {'mcap_bn': round(m / 1e9, 1), 'info': bool(a), 'fast': bool(b)}
        except Exception as e:
            src[t] = {'err': str(e)[:80]}
        time.sleep(0.2)
    return C, A, sh, src


def stats(nav, cash_r=None):
    nav = nav.dropna()
    if len(nav) < 30:
        return None
    r = nav.pct_change().dropna()
    yrs = (nav.index[-1] - nav.index[0]).days / 365.25
    cagr = (nav.iloc[-1] / nav.iloc[0]) ** (1 / yrs) - 1
    mdd = (nav / nav.cummax() - 1).min()
    vol = r.std() * math.sqrt(252)
    ex = r - (cash_r.reindex(r.index).fillna(0) if cash_r is not None else 0)
    sharpe = ex.mean() * 252 / vol if vol > 0 else 0
    yr = {}
    for y, g in nav.groupby(nav.index.year):
        prev = nav[nav.index.year < y]
        base = prev.iloc[-1] if len(prev) else g.iloc[0]
        yr[str(y)] = round((g.iloc[-1] / base - 1) * 100, 1)
    return {'cagr': round(cagr * 100, 2), 'mdd': round(mdd * 100, 1), 'vol': round(vol * 100, 1), 'sharpe': round(sharpe, 2),
            'worst_year': min(yr.items(), key=lambda x: x[1]), 'yr': yr}


def cut(nav, a, b=None):
    s = nav.loc[a:b] if b else nav.loc[a:]
    return s / s.iloc[0] if len(s) else s


def reb_flags(idx, freq):
    s = pd.Series(idx, index=idx)
    if freq == 'Y':
        key = idx.year
    elif freq == 'Q':
        key = idx.year * 10 + idx.quarter
    else:
        key = idx.year * 100 + idx.month
    last = s.groupby(key).transform('max')
    f = np.array((s == last).values, dtype=bool)
    f[-1] = False   # 마지막 날은 아직 기간 끝이 아닐 수 있음
    return f


def basket(R, CAP, N, wt, freq, cost, lag=1, start='2008-06-02', excl=(), noise=None, log=None):
    """R: 하루 수익(배당 포함) · CAP: 그날 시총 근사. 돌려줌: 바구니 NAV(start 부터)"""
    R = R.loc[start:]; idx = R.index
    capL = CAP.shift(lag).reindex(idx)
    cols = [c for c in R.columns if c not in excl]
    Rv = R[cols].values; Cv = capL[cols].values.copy()
    if noise is not None:
        Cv = Cv * noise[None, :len(cols)]
    ok = ~np.isnan(Rv) & ~np.isnan(Cv)
    Rz = np.nan_to_num(Rv)
    flags = reb_flags(idx, freq); flags[0] = True
    w = np.zeros(len(cols)); nav = np.ones(len(idx)); v = 1.0; turn = 0.0
    for i in range(len(idx)):
        if i > 0:
            pr = float(w @ Rz[i])
            v *= (1 + pr)
            if w.sum() > 0:
                w = w * (1 + Rz[i]) / (1 + pr)
        if flags[i]:
            c = np.where(ok[i], Cv[i], -1.0)
            order = np.argsort(-c)[:N]
            order = [j for j in order if c[j] > 0]
            tgt = np.zeros(len(cols))
            if order:
                if wt == 'cw':
                    tgt[order] = c[order] / c[order].sum()
                else:
                    tgt[order] = 1.0 / len(order)
            d = float(np.abs(tgt - w).sum())
            if i > 0:
                turn += d
            v *= (1 - cost * d)
            w = tgt
            if log is not None:
                log[str(idx[i].date())] = [cols[j] for j in order]
        nav[i] = v
    s = pd.Series(nav, index=idx)
    s.attrs['turn_per_year'] = round(turn / max(1e-9, (idx[-1] - idx[0]).days / 365.25) * 100, 0)
    return s


def regime(spx):
    ma = spx.rolling(200).mean()
    above = (spx > ma)
    on = []; cur = None; ru = rd = 0
    for a, m in zip(above.values, ma.values):
        if np.isnan(m):
            on.append(True); continue
        if cur is None:
            cur = bool(a)
        ru = ru + 1 if a else 0; rd = rd + 1 if not a else 0
        if cur and rd >= 3:
            cur = False
        elif (not cur) and ru >= 3:
            cur = True
        on.append(cur)
    return pd.Series(on, index=spx.index)


def hold_band(x, band=0.05):
    out = []; cur = None
    for v in x:
        if np.isnan(v):
            out.append(1.0 if cur is None else cur); continue
        if cur is None or abs(v - cur) > band:
            cur = v
        out.append(cur)
    return np.array(out)


def frame(ra, rc, on, volref, cost=0.001, target=0.22, floor=0.70, off_w=0.5, lag=1, use_reg=True, use_vol=True):
    """ra: 칸 하루 수익 · rc: 현금 하루 수익 · on: 🟢 여부(그날 종가 판단) · volref: 나스닥100 하루 수익"""
    idx = ra.index
    vol = volref.reindex(idx).rolling(20).std() * math.sqrt(252)
    raw = (target / vol).clip(upper=1.0, lower=floor)
    sc = pd.Series(hold_band(raw.values), index=idx) if use_vol else pd.Series(1.0, index=idx)
    base = on.reindex(idx).fillna(True).map(lambda b: 1.0 if b else off_w) if use_reg else pd.Series(1.0, index=idx)
    w = (sc * base).shift(lag).fillna(1.0)
    r = w * ra.fillna(0) + (1 - w) * rc.reindex(idx).fillna(0) - cost * w.diff().abs().fillna(0)
    nav = (1 + r).cumprod()
    nav.attrs['avg_w'] = round(float(w.mean()) * 100, 1)
    return nav


def split(nav, rc):
    return {'is': stats(cut(nav, IS0, IS1), rc), 'oos': stats(cut(nav, OS0), rc)}


def main():
    C, A, sh, src = load()
    end = str(C['SPY'].dropna().index[-1].date())
    names = [t for t in UNIV if t in sh and t in A.columns and A[t].notna().sum() > 250]
    R = A[names].pct_change(fill_method=None)
    CAP = C[names] * pd.Series({t: sh[t] for t in names})
    spx = C['^GSPC'].dropna() if C['^GSPC'].notna().sum() > 1000 else C['SPY'].dropna()
    on = regime(spx)
    rq = A['QQQ'].pct_change(fill_method=None); rs = A['SPY'].pct_change(fill_method=None)
    rc = A['BIL'].pct_change(fill_method=None).fillna(0)
    res = {'at': dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime('%Y-%m-%d %H:%M KST'), 'end': end,
           'test': TEST, 'n_univ': len(names), 'univ': names, 'missing': [t for t in UNIV if t not in names],
           'cap_src': src,
           'note': '틀 = 🎯 닮은꼴(200일선 3일 국면 + 변동성 맞춤 22%·아래 70%) · 월말 흐름은 뺌 → 장부 🎯 숫자와 수준이 다름. 차이(새 칸 − QQQ 칸)만 본다. '
                   '시총 = 분할 반영 종가 × 지금 주식 수(근사). 후보는 지금 상장된 종목만(생존 편향).'}
    S0 = '2008-06-02'
    idx = R.loc[S0:].index

    def fr(ra, **k):
        return frame(ra.reindex(idx), rc, on, rq, **k)

    base = {'SQ(S&P½·나스닥½ 예전 코어)': 0.5 * rs + 0.5 * rq, 'QQQ(지금 코어 닮은꼴)': rq}
    res['base'] = {k: split(fr(v), rc) for k, v in base.items()}
    res['hold'] = {'SPY': split((1 + rs.reindex(idx).fillna(0)).cumprod(), rc), 'QQQ': split((1 + rq.reindex(idx).fillna(0)).cumprod(), rc)}
    q_is = res['base']['QQQ(지금 코어 닮은꼴)']['is']['cagr']; q_os = res['base']['QQQ(지금 코어 닮은꼴)']['oos']['cagr']

    grid = {}; navs = {}
    for N in (3, 5, 7, 10):
        for wt in ('ew', 'cw'):
            for fq in ('Y', 'Q', 'M'):
                k = f'T{N}_{wt}_{fq}'
                b = basket(R, CAP, N, wt, fq, 0.001, start=S0)
                rb = b.pct_change().fillna(0)
                n = fr(rb); navs[k] = (b, rb)
                s = split(n, rc)
                grid[k] = {'is': s['is']['cagr'], 'oos': s['oos']['cagr'], 'is_mdd': s['is']['mdd'], 'oos_mdd': s['oos']['mdd'],
                           'is_d': round(s['is']['cagr'] - q_is, 2), 'oos_d': round(s['oos']['cagr'] - q_os, 2),
                           'turn': b.attrs.get('turn_per_year')}
    res['grid'] = grid
    res['grid_sum'] = {'n': len(grid), 'is_beat': sum(1 for v in grid.values() if v['is_d'] > 0),
                       'oos_beat': sum(1 for v in grid.values() if v['oos_d'] > 0),
                       'oos_d_avg': round(float(np.mean([v['oos_d'] for v in grid.values()])), 2),
                       'is_d_avg': round(float(np.mean([v['is_d'] for v in grid.values()])), 2),
                       'oos_mdd_worst': min(v['oos_mdd'] for v in grid.values())}
    pick = max(grid, key=lambda k: grid[k]['is']); res['pick'] = pick
    N0, wt0, fq0 = int(pick.split('_')[0][1:]), pick.split('_')[1], pick.split('_')[2]
    b0, rb0 = navs[pick]
    log = {}
    basket(R, CAP, N0, wt0, 'Y', 0.001, start=S0, log=log)
    res['picks_by_year(연말 기준 상위)'] = log
    log2 = {}
    basket(R, CAP, 10, 'ew', 'Y', 0.001, start=S0, log=log2)
    res['top10_by_year'] = log2
    n0 = fr(rb0)
    res['pick_full'] = {'frame': split(n0, rc), 'hold': split(b0, rc), 'avg_w': n0.attrs.get('avg_w'),
                        'no_reg_no_vol': split(fr(rb0, use_reg=False, use_vol=False), rc)}
    nq = fr(rq)
    res['yr_diff(pick−QQQ, 틀 안)'] = {y: round(v - res['base']['QQQ(지금 코어 닮은꼴)']['oos']['yr'].get(y, 0), 1)
                                     for y, v in res['pick_full']['frame']['oos']['yr'].items()}
    res['yr_diff_is'] = {y: round(v - res['base']['QQQ(지금 코어 닮은꼴)']['is']['yr'].get(y, 0), 1)
                         for y, v in res['pick_full']['frame']['is']['yr'].items()}

    # 섞기: QQQ 와 반반·⅓
    mix = {}
    for f in (0.33, 0.5, 0.67):
        s = split(fr(f * rb0 + (1 - f) * rq.reindex(idx).fillna(0)), rc)
        mix[f'pick {int(f*100)}% + QQQ'] = {'is': s['is']['cagr'], 'oos': s['oos']['cagr'], 'oos_mdd': s['oos']['mdd'],
                                           'is_d': round(s['is']['cagr'] - q_is, 2), 'oos_d': round(s['oos']['cagr'] - q_os, 2),
                                           'worst': s['oos']['worst_year']}
    res['mix'] = mix

    # 흔들기
    sh_ = {}

    def one(tag, N=N0, wt=wt0, fq=fq0, cost=0.001, lag=1, excl=(), noise=None, **fk):
        b = basket(R, CAP, N, wt, fq, cost, lag=lag, start=S0, excl=excl, noise=noise)
        s = split(fr(b.pct_change().fillna(0), cost=cost, **fk), rc)
        sq = split(fr(rq, cost=cost, **fk), rc)
        sh_[tag] = {'is': s['is']['cagr'], 'oos': s['oos']['cagr'], 'oos_mdd': s['oos']['mdd'],
                    'is_d': round(s['is']['cagr'] - sq['is']['cagr'], 2), 'oos_d': round(s['oos']['cagr'] - sq['oos']['cagr'], 2)}

    for n_ in sorted({max(2, N0 - 1), N0 + 1, max(2, int(round(N0 * 0.8))), int(round(N0 * 1.2))} - {N0}):
        one(f'N={n_}', N=n_)
    for f_ in ('Y', 'Q', 'M'):
        if f_ != fq0:
            one(f'주기 {f_}', fq=f_)
    one('가중 ' + ('cw' if wt0 == 'ew' else 'ew'), wt=('cw' if wt0 == 'ew' else 'ew'))
    one('비용 0.25%', cost=0.0025)
    one('순위 21일 전 종가', lag=21)
    one('순위 63일 전 종가', lag=63)
    one('목표 변동성 ×0.8', target=0.176); one('목표 변동성 ×1.2', target=0.264)
    one('아래 한도 0.56', floor=0.56); one('아래 한도 0.84', floor=0.84)
    for x in ('NVDA', 'AAPL', 'TSLA', 'MSFT', 'AMZN', 'GOOGL', 'META', 'AVGO'):
        if x in names:
            one(f'{x} 없이', excl=(x,))
    one('NVDA·TSLA·AVGO 없이', excl=('NVDA', 'TSLA', 'AVGO'))
    last_pick = list(log.values())[-1] if log else []
    if last_pick:
        one('지금 1등(' + last_pick[0] + ') 없이', excl=(last_pick[0],))
    res['shake'] = sh_
    rng = np.random.default_rng(7); nz = []
    for s_ in range(20):
        noise = np.exp(rng.normal(0, 0.3, len(names)))
        b = basket(R, CAP, N0, wt0, fq0, 0.001, start=S0, noise=noise)
        s = split(fr(b.pct_change().fillna(0)), rc)
        nz.append((round(s['is']['cagr'] - q_is, 2), round(s['oos']['cagr'] - q_os, 2)))
    res['cap_noise(시총 ±30% 흔들기 20판 · (앞 차이, 뒤 차이))'] = {
        'all': nz, 'oos_min': min(x[1] for x in nz), 'oos_med': float(np.median([x[1] for x in nz])),
        'oos_pos': sum(1 for x in nz if x[1] > 0), 'oos_ge2': sum(1 for x in nz if x[1] >= 2), 'is_pos': sum(1 for x in nz if x[0] > 0)}

    # 지금과 비슷한 날: S&P 3년 수익 +40% 넘음 + 10년 금리가 1년 평균 위(금리 오름세) — 하루 전 기준
    try:
        spy3 = A['SPY'].pct_change(756, fill_method=None)
        tnx = C['^TNX'].ffill()
        like = ((spy3 > 0.40) & (tnx > tnx.rolling(252).mean())).astype(float).shift(1).reindex(idx).fillna(0.0) > 0.5
        rp = n0.pct_change().fillna(0); rqf = nq.pct_change().fillna(0)
        sim = {}
        for tag, a, b in (('앞', IS0, IS1), ('뒤', OS0, None)):
            m = like.loc[a:b] if b else like.loc[a:]
            d = m[m].index
            sim[tag] = {'days': int(len(d)), 'pct': round(len(d) / max(1, len(m)) * 100, 1),
                        'pick_ann': round(float(rp.reindex(d).mean()) * 252 * 100, 1), 'qqq_ann': round(float(rqf.reindex(d).mean()) * 252 * 100, 1),
                        'pick_worst_day': round(float(rp.reindex(d).min()) * 100, 1) if len(d) else None,
                        'other_pick_ann': round(float(rp.loc[m.index][~m].mean()) * 252 * 100, 1),
                        'other_qqq_ann': round(float(rqf.loc[m.index][~m].mean()) * 252 * 100, 1)}
        sim['today_like'] = bool(like.iloc[-1])
        res['similar(3년 +40%·금리 오름세 날)'] = sim
    except Exception as e:
        res['similar_err'] = str(e)[:200]

    # 닷컴 시기(1995~2004) — 살아남은 종목만(월드컴·선마이크로·JDS 등 없음 → 위쪽으로 치우침, 참고만)
    try:
        D0 = '1994-12-01'
        ndx = C['^NDX'].dropna(); rn = ndx.pct_change()
        gs = C['^GSPC'].dropna(); ond = regime(gs)
        irx = (C['^IRX'].ffill() / 100 / 252)
        old = [t for t in names if A[t].loc[:'1995-01-03'].notna().sum() > 200]
        Rd = A[old].pct_change(fill_method=None).loc[D0:'2004-12-31']
        CAPd = CAP[old].loc[:'2004-12-31']
        idd = Rd.index
        dot = {'univ': old, 'warn': '살아남은 종목만 · 시총은 지금 주식 수 근사 · 지수는 배당 뺀 값'}
        logd = {}
        bd = basket(Rd, CAPd, N0, wt0, fq0, 0.001, start=D0, log=logd)
        dot['picks'] = {k: v for k, v in logd.items() if k[5:7] == '12' or k == list(logd)[0]}
        fd = frame(bd.pct_change().fillna(0), irx, ond, rn, )
        fn = frame(rn.reindex(idd).fillna(0), irx, ond, rn)
        hn = (1 + rn.reindex(idd).fillna(0)).cumprod()
        for tag, a, b in (('상승 1995~2000-03-27', '1995-01-03', '2000-03-27'), ('하락 2000-03-27~2002-10-09', '2000-03-27', '2002-10-09'),
                          ('전체 1995~2004', '1995-01-03', '2004-12-31')):
            dot[tag] = {}
            for nm, s in (('pick 틀', fd), ('나스닥100 틀', fn), ('pick 그냥 들기', bd), ('나스닥100 그냥 들기', hn)):
                st = stats(cut(s, a, b), irx)
                dot[tag][nm] = {'cagr': st['cagr'], 'mdd': st['mdd']} if st else None
        res['dotcom'] = dot
    except Exception as e:
        res['dotcom_err'] = str(e)[:200]

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(res, ensure_ascii=False, indent=1, default=str))
    print('pick', pick, grid[pick], 'QQQ', q_is, q_os, res['grid_sum'])


if __name__ == '__main__':
    main()
