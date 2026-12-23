"""📈 12/23 16시 — k1223_spxeps2: k1222_spxeps 가벼운 판(두 번 회차 안에 안 돎) — EPS 받기 8갈래 동시·종목당 25초 한도·전체 9분 한도 · 가짜 고르기 20번 · 흔들기는 주 판 통과 때 다음 회차 · 중간 결과 먼저 씀
  (옛 설명) k1222_spxeps: 실적 고르기를 「그때 실제 S&P500 구성(위키 변경표 되돌림)」 안 거래대금 상위 50 에서 재시험 · 가짜 고르기 40번 · 생존 편향 줄이기
  (옛 설명) k1221_epsfix: Q12/21-1 확인 실험(EPS 반올림 흠 고치기 · 가짜 고르기(무작위) 대조 · 망한 종목 대입 · 고른 종목 기록)
  이전 설명(k1218_epsgrow 바탕):: 「그때 큰 종목」 안에서 **실적(주당순이익)이 가장 빨리 크는 5개** 고르기 (가격·크기가 아니라 실적으로 고르는 첫 실험 · 레버리지 없음 · 매수 추천 아님)
  미리 정한 주 판: 그때 시총 상위 20개(나스닥 55 후보) 안 · 최근 발표 분기 EPS 의 1년 전 대비 증가 1~5등 · 달마다 · 같은 비중
  자: YOY(1년 전 대비) · TTM(4분기 합 증가) · SUE(증가폭÷그 흔들림) · SUR(예상 대비 놀람 4분기 평균) × 후보 K 10·20·55 × N 3·5
  들어가는 자리: R_ = 큰 것 5개 칸을 바꿈 · Q_ = 나스닥100 칸을 바꿈 · 대조군 EW_K = 같은 후보 전부 같은 비중(고르는 힘 vs 후보 편향)
  발표 다음 거래일에 점수가 바뀌고, 그 다음 거래일부터 순위에 씀(미래 자료 없음)
  + 같이: SEC 공시의 「그때 주식 수」(희석 가중평균 · 공시일 기준)로 시총을 다시 계산한 큰 것 5개(PIT5) — Q12/14-2 ③ 보류 조건 확인용
→ market/lab/k1218_epsgrow.json
"""
from __future__ import annotations
import datetime as dt, json, sys, os, signal, importlib.util, time
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1])); sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd


def _bye(*_):
    print('시간 초과 28분 — 스스로 끝냄', flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1650)
except Exception:
    pass

spec = importlib.util.spec_from_file_location('pt', HERE / 'k1204_pittop.py')
P = importlib.util.module_from_spec(spec); spec.loader.exec_module(P)
F = P.F; T = P.T


def baskets(out):
    C, A, V, sh, src = F.load_all()
    names_all = [t for t in F.ALL if t in A.columns and A[t].notna().sum() > 250]
    R = A[names_all].pct_change(fill_method=None)
    capn = [t for t in names_all if t in sh]
    n55c = [t for t in F.N55 if t in capn]
    g = sh.get('GOOGL')
    lastg = float(C['GOOGL'].dropna().iloc[-1]) if 'GOOGL' in C else None
    out['googl'] = {'shares_bn_raw': round(g / 1e9, 2) if g else None, 'mcap_bn_raw': round(g * lastg / 1e9, 1) if g else None,
                    'fix_rule': '주식 수 > 180억이면 ÷2'}
    B = {}
    for tag in ('RAW', 'HALF', 'FIX'):
        s2 = dict(sh)
        if g:
            if tag == 'HALF' or (tag == 'FIX' and g > 18e9):
                s2['GOOGL'] = g / 2.0
        CAP = C[capn] * pd.Series({t: s2[t] for t in capn})
        lg = {}
        b = T.basket(R[n55c], CAP[n55c], 5, 'ew', 'Q', 0.001, start='2008-06-02', log=lg)
        B[f'N55_{tag}'] = b.pct_change().fillna(0.0)
        out.setdefault('turn', {})[f'N55_{tag}'] = b.attrs.get('turn_per_year')
        if tag == 'FIX':
            out.setdefault('picks', {})['N55_FIX_Q'] = {k: v for k, v in lg.items()}
            for nm, kw in (('N55_FIX_M', dict(freq='M', wt='ew', excl=())), ('N55_FIX_CW', dict(freq='Q', wt='cw', excl=())),
                           ('N55_FIX_NONV', dict(freq='Q', wt='ew', excl=('NVDA',)))):
                lg2 = {}
                b2 = T.basket(R[n55c], CAP[n55c], 5, kw['wt'], kw['freq'], 0.001, start='2008-06-02', excl=kw['excl'], log=lg2)
                B[nm] = b2.pct_change().fillna(0.0)
                out['turn'][nm] = b2.attrs.get('turn_per_year')
                if nm == 'N55_FIX_M':
                    ks = sorted(lg2); ch = sum(1 for a, c in zip(ks, ks[1:]) if set(lg2[a]) != set(lg2[c]))
                    out['m_changes'] = {'months': len(ks), 'changed': ch}
    out['googl']['fix_applied_half'] = bool(g and g > 18e9)
    return B, C, A, R[n55c], CAP[n55c]



def eps_tables(names, idx, out, C):
    """점수: YOY(옛 판) · YOYF(앞·뒤 EPS 중 하나라도 |0.10| 미만이면 빈칸 = 반올림 구역 빼기) · DP(EPS 1년 증가 ÷ 발표날 주가, 반올림 영향 작음) · YOYT(YOY + DP 로 동점 깨기)"""
    import yfinance as yf
    S = {k: pd.DataFrame(np.nan, index=idx, columns=names) for k in ('YOY', 'YOYF', 'DP', 'YOYT')}
    meta = {}; small = {}; clip5 = []
    from concurrent.futures import ThreadPoolExecutor, wait
    def _get(t):
        for _ in range(2):
            try:
                return yf.Ticker(t).get_earnings_dates(limit=100)
            except Exception as e:
                meta[t] = 'err ' + str(e)[:60]; time.sleep(1)
        return None
    EDS = {}; tq = time.time()
    ex_ = ThreadPoolExecutor(max_workers=8)
    futs = {ex_.submit(_get, t): t for t in names}
    done, notdone = wait(futs, timeout=540)
    for f_ in done:
        try:
            EDS[futs[f_]] = f_.result()
        except Exception as e:
            meta[futs[f_]] = 'err3 ' + str(e)[:60]
    out['eps_fetch'] = {'asked': len(names), 'done': len(done), 'timeout_left': len(notdone), 'sec': round(time.time() - tq)}
    ex_.shutdown(wait=False, cancel_futures=True)
    print('EPS 받기', out['eps_fetch'], flush=True)
    for t in names:
        ed = EDS.get(t)
        if ed is None or not len(ed):
            continue
        try:
            d = ed.copy(); ix = pd.DatetimeIndex(d.index)
            d.index = ix.tz_convert('America/New_York').tz_localize(None).normalize() if ix.tz is not None else ix.normalize()
            d = d[~d.index.duplicated()].sort_index()
            d = d[d['Reported EPS'].notna()]
            e = d['Reported EPS'].astype(float)
            meta[t] = [int(len(e)), str(e.index[0].date()), str(e.index[-1].date())]
            cl = C[t].dropna() if t in C else pd.Series(dtype=float)
            ns = 0
            for i, (dt_, v) in enumerate(e.items()):
                k = idx.searchsorted(dt_, side='right')
                if k >= len(idx):
                    continue
                D0 = idx[k]
                if i >= 4 and 300 <= (dt_ - e.index[i - 4]).days <= 430:
                    p = float(e.iloc[i - 4])
                    y = float(np.clip((v - p) / max(abs(p), 0.02), -2, 5))
                    S['YOY'].at[D0, t] = y
                    if y >= 5:
                        clip5.append([t, str(D0.date()), p, float(v)])
                    if abs(p) >= 0.10 and abs(v) >= 0.10:
                        S['YOYF'].at[D0, t] = y
                    else:
                        ns += 1
                    pr = cl.asof(dt_) if len(cl) else np.nan
                    if pr == pr and pr > 0:
                        dp = float(np.clip((v - p) / pr, -0.2, 0.2))
                        S['DP'].at[D0, t] = dp
                        S['YOYT'].at[D0, t] = y + dp
            small[t] = ns
        except Exception as ex:
            meta[t] = 'err2 ' + str(ex)[:80]
    out['eps_meta'] = meta; out['rounding_zone_n'] = small
    out['clip5_n'] = len(clip5); out['clip5_sample'] = clip5[:60]
    return {k: v.ffill(limit=130) for k, v in S.items()}



WIKI = 'https://en.wikipedia.org/wiki/List_of_S%26P_500_companies'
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


def sp500_members(out):
    """달마다 「그때 S&P500 구성」 = 지금 목록에서 위키 변경표를 거꾸로 되돌림. 돌려줌 {Period('M'): set}"""
    import requests, re
    r = requests.get(WIKI, timeout=40, headers={'User-Agent': 'Mozilla/5.0 (lab research; contact none)'})
    p = _TP(); p.feed(r.text)
    tabs = p.tabs
    out['wiki_tables'] = {k: len(v) for k, v in tabs.items()}
    cons = tabs.get('constituents') or []
    norm = lambda s: re.sub(r'\[.*?\]', '', s).strip().upper().replace('.', '-')
    cur = {norm(r_[0][0]) for r_ in cons if r_ and not r_[0][1] and r_[0][0].strip()}
    ch = tabs.get('changes') or []
    rows = []
    for r_ in ch:
        if len(r_) < 5 or r_[0][1]:
            continue
        d = pd.to_datetime(re.sub(r'\[.*?\]', '', r_[0][0]), errors='coerce')
        if d is pd.NaT or d != d:
            continue
        rows.append((d, norm(r_[1][0]), norm(r_[3][0])))
    rows.sort(key=lambda x: x[0], reverse=True)
    out['wiki'] = {'current_n': len(cur), 'changes_n': len(rows), 'oldest_change': str(rows[-1][0].date()) if rows else None,
                   'per_year': {str(y): sum(1 for x in rows if x[0].year == y) for y in range(2006, 2027)}}
    months = pd.period_range('2006-01', pd.Timestamp.today().strftime('%Y-%m'), freq='M')
    st = set(cur); k = 0; mem = {}
    for m in reversed(months):
        m0 = m.to_timestamp()           # 그 달 1일 구성
        while k < len(rows) and rows[k][0] > m0:
            d, ad, rm = rows[k]
            if ad: st.discard(ad)
            if rm: st.add(rm)
            k += 1
        mem[m] = set(st)
    out['wiki']['n_by_year'] = {str(m.year): len(v) for m, v in mem.items() if m.month == 6}
    return mem


def pit_baskets(out, B):
    import yfinance as yf
    t0 = time.time()
    mem = sp500_members(out)
    U = sorted(set().union(*[v for m, v in mem.items() if m.year >= 2007]))
    out['pit_universe_n'] = len(U)
    frames = []
    for i in range(0, len(U), 150):
        ch_ = U[i:i + 150]
        try:
            df = yf.download(ch_, start='2006-06-01', auto_adjust=False, progress=False, threads=True)
            frames.append(df)
        except Exception as e:
            out.setdefault('dl_err', []).append(str(e)[:100])
    df = pd.concat(frames, axis=1)
    Cl = df['Close'].copy(); A = df['Adj Close'].copy(); V = df['Volume'].copy()
    Cl.index = pd.to_datetime(Cl.index).tz_localize(None); A.index = Cl.index; V.index = Cl.index
    have = [t for t in U if t in A.columns and A[t].notna().sum() > 120]
    out['pit_have_n'] = len(have); out['dl_sec'] = round(time.time() - t0)
    A = A[have]; Cl = Cl[have]; V = V[have]
    R = A.pct_change(fill_method=None)
    R = R.where(R.abs() < 1.5)          # 엉터리 튐(다른 회사가 기호 재사용 등) 막기
    DV = (Cl * V).rolling(126, min_periods=100).mean()
    per = R.index.to_period('M')
    E = pd.DataFrame(False, index=R.index, columns=have)
    for m in per.unique():
        s_ = mem.get(m, set()); cols = [t for t in have if t in s_]
        E.loc[per == m, cols] = True
    rk = DV.where(E & R.notna()).rank(axis=1, ascending=False)
    # 빠진 종목(그때 구성인데 가격 없음) 비율
    cov = {}
    for y in range(2008, 2027):
        m = pd.Period(f'{y}-06', 'M')
        if m in mem:
            s_ = mem[m]; cov[str(y)] = {'members': len(s_), 'no_price': sum(1 for t in s_ if t not in have or A[t].loc[f'{y}-06'].notna().sum() == 0)}
    out['pit_coverage'] = cov
    cand = sorted({t for t in have if (rk[t].loc['2007-06-01':] <= 65).any()})
    out['eps_cand_n'] = len(cand)
    S = eps_tables(cand, R.index, out, Cl)
    out['eps_sec'] = round(time.time() - t0)
    R = R[cand]; rk = rk[cand]
    out['eps_cover_top50'] = {str(y): int(((rk.loc[f'{y}-06-15':].iloc[0] <= 50) & S['YOY'].loc[f'{y}-06-15':].iloc[0].notna()).sum()) for y in (2008, 2010, 2013, 2017, 2021, 2026)}
    out.setdefault('turn', {}); out.setdefault('picks', {})
    def mk(nm, sc, K, N, fq='M', lag=1, cost=0.001, score=None, logit=False, excl=()):
        elig = rk <= K
        if score is not None:
            x = score.reindex(R.index).where(elig)
        elif sc:
            x = (S[sc].reindex(R.index) + 10.0).where(elig)
        else:
            x = DV[cand].where(elig)
        lg = {}
        b = T.basket(R, x, N, 'ew', fq, cost, lag=lag, start='2008-06-02', excl=excl, log=lg)
        B[nm] = b.pct_change().fillna(0.0); out['turn'][nm] = b.attrs.get('turn_per_year')
        if logit:
            out['picks'][nm] = {k: v for i, (k, v) in enumerate(lg.items()) if i % 6 == 0 or i >= len(lg) - 3}
    for sc in ('YOYF', 'DP', 'YOY'):
        mk(f'P{sc}_K50_N3', sc, 50, 3, logit=(sc != 'YOY'))
    for sc in ('YOYF', 'DP'):
        mk(f'P{sc}_K50_N3_bc25', sc, 50, 3, cost=0.0025)
    mk('PEW_K50', None, 50, 50, 'Q'); mk('PTOP5_DV', None, 50, 5, 'Q')
    has = S['YOY'].reindex(R.index).notna()
    for sd in range(20):
        rng = np.random.default_rng(2000 + sd)
        rnd = pd.DataFrame(rng.uniform(1, 2, has.shape), index=has.index, columns=has.columns).where(has)
        mk(f'PRND{sd:02d}', None, 50, 3, score=rnd)
    out['pit_sec'] = round(time.time() - t0)
    print('PIT 바구니 끝', out['pit_sec'], '초', flush=True)

OUT = Path("market/lab/k1223_spxeps2.json")

def upbit_krw():
    import requests
    rows = {}; to = None
    for _ in range(25):
        q = {'market': 'KRW-BTC', 'count': 200}
        if to:
            q['to'] = to
        r = requests.get('https://api.upbit.com/v1/candles/days', params=q, timeout=20)
        js = r.json()
        if not isinstance(js, list) or not js:
            break
        for x in js:
            rows[x['candle_date_time_utc'][:10]] = float(x['trade_price'])
        to = js[-1]['candle_date_time_utc'].replace('T', ' ')
        time.sleep(0.15)
        if len(js) < 200:
            break
    s = pd.Series(rows); s.index = pd.to_datetime(s.index)
    return s.sort_index()


def main():
    res = {}; navs = {}
    out = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "res": res,
           "note": "k1223_spxeps2(가벼운 판) · Q_P<점수>_K<후보>_N<개수> = 🎯 ACC 의 나스닥100 칸을 「그때 S&P500 구성 중 거래대금 126일 상위 K」 안 EPS 점수 1~N등 바구니로(달마다·같은 비중) · PRND = 같은 후보 무작위 3개 · PEW_K50 = 상위 50 같은 비중 · PTOP5_DV = 거래대금 상위 5 · YOYF = 반올림 구역(|EPS|<0.10) 빼기 · DP = EPS 1년 증가÷주가 · YOYT = YOY+DP 동점 깨기 · _S2 = 리먼·WM 최악 대입 · RND = 같은 후보 무작위 3개(가짜 고르기) · _KRW = BTC 칸을 업비트 원화÷원/달러로 잼(2017-09 전 BTC-USD) · _EDV/_ZROZ = 흐름 채권 쪽(ZROZ 2009-11 전은 EDV) · BASE = N55_FIX_h50(Q12/1-1 적용 판) · B<b>_H<문턱> = 코어 b% BTC(김프 5일 평균 이틀 전 > 문턱이면 0) · _NOG 끄개 없음 · "
                   "_c25 비용 0.25% · _s0 흐름 하루 늦음 · P_ 💼 판 · h1 = 2015-07~2020 · h2 = 2021~ · 레버리지 없음 · 매수 추천 아님"}
    B0, Cx, Ax, RN, CAPN = baskets(out)
    try:
        pit_baskets(out, B0)
    except Exception as e:
        import traceback; out['pit_err'] = traceback.format_exc()[-800:]; print('PIT 실패', e, flush=True)
        OUT.parent.mkdir(parents=True, exist_ok=True); OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding='utf-8'); raise
    print('바구니 끝', len(B0), flush=True)
    OUT.parent.mkdir(parents=True, exist_ok=True); OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding='utf-8')
    from src.conc_bt import SECT, START, IS_END, OOS_START, regimes
    from k1011_size import load, seg
    from src.kick_ideas_bt import ydl, cash_daily, trend_run, TREND_U
    from k1028_qflow import drifts, make, G_CONC, RD_CONC, G_PORT, RD_PORT
    from k1106_exectime3 import run, KEYS
    from k1112_strongcore import yearly
    PLC = []
    C = load()
    px = ydl(["^IRX", "IEF", "SPY", "QQQ", "GLD", "BTC-USD", "KRW=X", "EDV", "ZROZ", "SOXX"] + PLC + TREND_U, start="2006-01-01")
    edv = px.pop("EDV")["close"].reindex(C.index).ffill()
    zroz = px.pop("ZROZ")["close"].reindex(C.index).ffill()
    irx = px.pop("^IRX")["close"]
    soxx = px.pop("SOXX")["close"].reindex(C.index).ffill()
    C["IEF"] = px.pop("IEF")["close"].reindex(C.index).ffill()
    btc_raw = px.pop("BTC-USD")["close"]
    krw = px.pop("KRW=X")["close"]
    for k in ["SPY", "QQQ", "GLD"]:
        px.pop(k, None)
    C["TLT"] = px["TLT"]["close"].reindex(C.index).ffill()
    allidx = pd.DatetimeIndex(sorted(set().union(*[set(px[s].index) for s in TREND_U if s in px])))
    cdl = cash_daily(irx, allidx)
    common = max(px[s].index[0] for s in TREND_U if s in px)
    reg = regimes(C["SPY"], C[[t for t in SECT if t in C.columns]])["A"].reindex(C.index).fillna(False).astype(bool)
    idx = C.index[C.index >= pd.Timestamp(START)]
    spy = C["SPY"].reindex(idx); END = str(idx[-1].date())
    s, _, _ = trend_run({k: px[k] for k in TREND_U if k in px}, cdl, 100, 50, "risk", start=str(common.date()))
    C["TRD"] = (1 + s.reindex(C.index).fillna(0.0)).cumprod()
    DM, DQ = drifts(C)
    rQ = C["QQQ"].pct_change().fillna(0.0)
    rT = C["TLT"].pct_change().fillna(0.0)
    rE = edv.pct_change().fillna(0.0)
    rZ = zroz.pct_change()
    BND = {"TLT": rT, "EDV": rE, "ZROZ": rZ.where(zroz.notna() & zroz.shift(1).notna(), rE).fillna(0.0)}
    out['bond_start'] = {'EDV': str(edv.first_valid_index().date()), 'ZROZ': str(zroz.first_valid_index().date())}
    B = {k: v.reindex(C.index).fillna(0.0) for k, v in B0.items()}
    bk = B["N55_FIX"]

    # BTC: 주식 거래일 종가로 맞춤(주말 몫은 다음 거래일에 들어감)
    btc_raw.index = pd.to_datetime(btc_raw.index).tz_localize(None) if getattr(btc_raw.index, 'tz', None) else pd.to_datetime(btc_raw.index)
    btc = btc_raw.reindex(C.index, method='ffill')
    rB = btc.pct_change()
    has_btc = btc.notna() & btc.shift(1).notna()
    rB = rB.where(has_btc, 0.0).fillna(0.0)
    out['btc_start'] = str(btc_raw.first_valid_index().date())
    # 김프
    kp = None
    try:
        up = upbit_krw()
        krw.index = pd.to_datetime(krw.index).tz_localize(None) if getattr(krw.index, 'tz', None) else pd.to_datetime(krw.index)
        dd = pd.concat({'up': up, 'usd': btc_raw, 'fx': krw.reindex(btc_raw.index, method='ffill')}, axis=1).dropna()
        kpd = dd['up'] / (dd['usd'] * dd['fx']) - 1
        kp5 = kpd.rolling(5).mean()
        kp = kp5.reindex(C.index, method='ffill').shift(2)
        out['kimchi'] = {'upbit_days': int(len(up)), 'from': str(up.index[0].date()), 'mean_pct': round(float(kpd.mean()) * 100, 2),
                         'max_pct': round(float(kpd.max()) * 100, 1), 'last_pct': round(float(kpd.iloc[-1]) * 100, 2),
                         'yr_mean': {str(y): round(float(v) * 100, 1) for y, v in kpd.groupby(kpd.index.year).mean().items()}}
    except Exception as e:
        out['kimchi_err'] = str(e)[:300]
        print('김프 자료 실패', e, flush=True)

    rBK = rB.copy()
    try:
        upu = (up / krw.reindex(up.index, method='ffill')).dropna()
        upc = upu.reindex(C.index, method='ffill')
        ok = upc.notna() & upc.shift(1).notna()
        rU = upc.pct_change()
        rBK = rB.where(~ok, rU).fillna(0.0)
        out['krw_from'] = str(upu.index[0].date())
        out['krw_vs_usd_yr'] = {str(y): {'usd': round(float((1 + rB[rB.index.year == y]).prod() - 1) * 100, 1),
                                         'krw_in_usd': round(float((1 + rBK[rBK.index.year == y]).prod() - 1) * 100, 1)}
                                for y in range(2017, int(END[:4]) + 1)}
    except Exception as e:
        out['krw_err'] = str(e)[:300]; print('원화 BTC 실패', e, flush=True)
    RBS = {'USD': rB, 'KRW': rBK}

    Z = pd.DataFrame(0.0, index=C.index, columns=KEYS)
    FL = {}

    def flow(f=1.0, sh=1, K=5):
        key = (f, sh, K)
        if key not in FL:
            ms_, fs_ = make(C, DM, DQ, f=f, K=K)
            FL[key] = (ms_.shift(-sh).fillna(0.0), fs_.shift(-sh).fillna(0.0))
        return FL[key]

    TG = {"conc": (22.0, 0.70, G_CONC, RD_CONC), "port": (15.0, 0.30, G_PORT, RD_PORT)}

    def btc_w(b, H):
        w = pd.Series(b, index=C.index) * has_btc.astype(float)
        if H is not None and kp is not None:
            w = w.where(~(kp > H), 0.0)
        return w

    def go(nm, w=0.5, b=0.10, H=0.08, base="port", sh=1, cost=0.001, bond="EDV", K=5, src="KRW", bkey="N55_FIX", alt=None, qalt=None, gt=None, gfl=None, sym=None):
        try:
            t0, fl0, G, Rd = TG[base]
            if sym is not None:
                t0 = sym
            vol = rQ.rolling(20).std() * F.A_
            sc = (t0 / vol).clip(upper=1.0, lower=fl0).fillna(1.0)
            if gt is not None:
                scg = pd.Series(1.0, index=C.index) if gt == 'off' else (gt / vol).clip(upper=1.0, lower=(gfl if gfl is not None else fl0)).fillna(1.0)
                sc = sc.where(~reg, scg)
            sig, fs = flow(1.0, sh, K)
            wb = btc_w(b, H) if b > 0 else pd.Series(0.0, index=C.index)
            bkk = B[bkey]
            q_ = rQ
            if qalt is not None:      # C: 나스닥100 몫 안에서 SOXX 로
                q_ = (1 - qalt) * rQ + qalt * rS - cost * 2 * qalt.diff().abs().fillna(0.0)
            stk = (1 - w) * q_ + w * bkk
            if alt is not None:       # A: 눌림 날 주식 몫 전부 X 로 (갈아타는 비용 = 팔고 사고)
                d_, rX, ov = alt
                stk = (1 - d_) * stk + d_ * rX - cost * 2 * ov * d_.diff().abs().fillna(0.0)
            core = (1 - wb) * stk + wb * RBS[src]
            D = pd.DataFrame(0.0, index=C.index, columns=KEYS)
            D["SPY"] = core; D["QQQ"] = core
            D["GLD"] = C["GLD"].pct_change().fillna(0.0)
            D["BND"] = BND[bond]
            D["TRD"] = C["TRD"].pct_change().fillna(0.0)
            nav, td = run(C, Z, D, reg, idx, sc, sig, fs, G, Rd, "c1", cost)
            per = {"is": (START, IS_END), "oos": (OOS_START, END), "h1": ("2015-07-01", "2020-12-31"), "h2": ("2021-01-01", END), "h3": ("2024-01-01", END)}
            r = {k: seg(nav, spy, a, b_) for k, (a, b_) in per.items()}
            yr = yearly(nav)
            r.update({"yr": yr, "worst_oos": min(v for y, v in yr.items() if int(y) >= 2017),
                      "sc_avg_oos": round(float(sc.reindex(idx).loc[OOS_START:].mean()) * 100, 1),
                      "sc_avg_green_oos": round(float(sc.reindex(idx).loc[OOS_START:][reg.reindex(idx).loc[OOS_START:]].mean()) * 100, 1)})
            res[nm] = r; navs[nm] = nav
            print(nm, "앞", r["is"]["cagr"], r["is"]["mdd"], "| 뒤", r["oos"]["cagr"], r["oos"]["mdd"], r["oos"].get("sharpe"),
                  "| h2", r["h2"]["cagr"], r["h2"]["mdd"], "최악", r["worst_oos"], "배율", r["sc_avg_oos"], flush=True)
        except Exception as e:
            res[nm] = {"err": str(e)[:200]}; print(nm, "ERR", str(e)[:200], flush=True)
        OUT.parent.mkdir(parents=True, exist_ok=True)
        OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")

    rS = soxx.pct_change().fillna(0.0)
    one = pd.Series(1.0, index=C.index)
    CB = dict(base="conc")
    go("ACC", **CB); go("ACC_K4", K=4, **CB); go("ACC_c25", cost=0.0025, **CB); go("ACC_s0", sh=0, **CB)
    go("ACC_NONV", bkey='N55_FIX_NONV', **CB); go("P_ACC")
    soxx0 = rS.copy()
    def Q(nm, key, **kw):      # 나스닥100 칸을 key 로
        nonlocal rS
        rS = B[key]; go(nm, qalt=one, **kw); rS = soxx0
    GR = [k for k in B if k.startswith('P') and not k.startswith('PRND')]
    for g in GR:
        if g.endswith('_bc25'):
            Q(f'Q_{g[:-5]}|c25', g, cost=0.0025, **CB)
        elif g.endswith('_NONV'):
            Q(f'Q_{g[:-5]}|NONV', g, bkey='N55_FIX_NONV', **CB)
        else:
            Q('Q_' + g, g, **CB)
    for sd in range(20):
        if f'PRND{sd:02d}' in B:
            Q(f'Q_PRND{sd:02d}', f'PRND{sd:02d}', **CB)
    A0 = res['ACC']
    rnd = [res[f'Q_PRND{sd:02d}'] for sd in range(20) if 'is' in res.get(f'Q_PRND{sd:02d}', {})]
    def pct(nm, k):
        v = res[nm][k]['cagr']; xs = [r[k]['cagr'] for r in rnd]
        return round(100.0 * sum(1 for x in xs if x < v) / max(1, len(xs)), 1)
    if rnd:
        for k in ('is', 'oos', 'h2'):
            xs = sorted(r[k]['cagr'] for r in rnd)
            out.setdefault('placebo', {})[k] = {'n': len(xs), 'p10': xs[len(xs) // 10], 'p50': xs[len(xs) // 2], 'p90': xs[(9 * len(xs)) // 10], 'max': xs[-1], 'min': xs[0], 'ACC': A0[k]['cagr']}
        out['placebo_pct'] = {nm: {k: pct(nm, k) for k in ('is', 'oos', 'h2')} for nm in res if nm.startswith('Q_') and not nm.startswith('Q_PRND') and '|' not in nm and 'is' in res[nm]}
    tops = {'main_YOYF': 'Q_PYOYF_K50_N3', 'main_DP': 'Q_PDP_K50_N3', 'old': 'Q_PYOY_K50_N3', 'ew': 'Q_PEW_K50'}
    out['picks_rule'] = tops
    out['gate'] = '미리 정한 통과(주 판 둘 중 하나라도 모두): 뒤 2017~ ACC +3 이상 · 앞 ≥ ACC · 뒤 낙폭이 SPY 보다 얕음 · 가짜 고르기 20번 대비 앞·뒤 90 백분위 위 · 흔들기(c25 만 이번 · K30/40/60·N2/4/5·lag6·K4·s0·NONV 는 통과 때 다음 회차) 뒤 +2 이상'
    out['rank'] = [{'n': n, 'is': res[n]['is']['cagr'], 'd_is': round(res[n]['is']['cagr'] - A0['is']['cagr'], 2), 'd_oos': round(res[n]['oos']['cagr'] - A0['oos']['cagr'], 2),
                    'd_h2': round(res[n]['h2']['cagr'] - A0['h2']['cagr'], 2), 'oos_mdd': res[n]['oos']['mdd'], 'is_mdd': res[n]['is']['mdd'], 'sharpe': res[n]['oos']['sharpe']}
                   for n in sorted([n for n in res if n.startswith('Q_') and 'is' in res[n] and not n.startswith('Q_PRND')], key=lambda n: -res[n]['is']['cagr'])]
    z_ = {}
    for nm in ['N55_FIX'] + GR:
        if nm in B:
            n_ = (1 + B[nm].reindex(idx)).cumprod(); z_[nm] = {'is': seg(n_, spy, START, IS_END), 'oos': seg(n_, spy, OOS_START, END)}
    n_ = (1 + rQ.reindex(idx)).cumprod(); z_['QQQ'] = {'is': seg(n_, spy, START, IS_END), 'oos': seg(n_, spy, OOS_START, END)}
    out['alone'] = z_
    try:
        dd_ = {}
        for nm in res:
            if nm.startswith('ACC') or nm == 'P_ACC' or 'oos' not in res[nm] or nm.startswith('Q_PRND'):
                continue
            bs = 'P_ACC' if nm.startswith('P_') else 'ACC'
            for suf, b_ in (('|K4', 'ACC_K4'), ('|c25', 'ACC_c25'), ('|s0', 'ACC_s0'), ('|NONV', 'ACC_NONV')):
                if nm.endswith(suf): bs = b_
            dd_[nm] = {'vs': bs, **{k_: round(res[nm][k_]['cagr'] - res[bs][k_]['cagr'], 2) for k_ in ('is', 'oos', 'h1', 'h2', 'h3')},
                       'oos_mdd': res[nm]['oos']['mdd'], 'is_mdd': res[nm]['is']['mdd'], 'oos_sharpe': res[nm]['oos']['sharpe'], 'is_sharpe': res[nm]['is']['sharpe'], 'worst': res[nm]['worst_oos']}
        out['diff'] = dd_
        out['yr_diff_vs_ACC'] = {nm: {y: round(v - A0['yr'].get(y, 0), 1) for y, v in res[nm]['yr'].items()} for nm in list(tops.values()) if 'yr' in res.get(nm, {})}
        out['yr_ACC'] = A0['yr']
    except Exception as e:
        out['diff_err'] = str(e)[:200]
    try:
        spy3 = Ax['SPY'].pct_change(756, fill_method=None)
        tnx = Cx['^TNX'].ffill()
        like = ((spy3 > 0.40) & (tnx > tnx.rolling(252).mean())).astype(float).shift(1).reindex(idx).fillna(0.0) > 0.5
        sim = {'today_like': bool(like.iloc[-1])}
        mm = like.loc[OOS_START:]; dd = mm[mm].index
        s2 = {}
        for nm in ['ACC'] + sorted(set(tops.values())):
            if nm not in navs: continue
            rp = navs[nm].reindex(idx).pct_change().fillna(0)
            sim[nm] = {'days': int(len(dd)), 'like_ann': round(float(rp.reindex(dd).mean()) * 252 * 100, 1), 'other_ann': round(float(rp.loc[mm.index][~mm].mean()) * 252 * 100, 1)}
            s2[nm] = seg(navs[nm], spy, '2022-10-01', END)
        sim['SPY'] = {'days': int(len(dd)), 'like_ann': round(float(spy.pct_change().fillna(0).reindex(dd).mean()) * 252 * 100, 1)}
        out['similar(뒤 · 3년 +40%·금리 오름세 날)'] = sim
        s2['SPY'] = seg(spy, spy, '2022-10-01', END); out['since_2022_10'] = s2
    except Exception as e:
        out['similar_err'] = str(e)[:200]
    out['spy'] = {k_: seg(spy, spy, a, b) for k_, (a, b) in {"is": (START, IS_END), "oos": (OOS_START, END),
                                                            "h1": ("2015-07-01", "2020-12-31"), "h2": ("2021-01-01", END)}.items()}
    out['spy_yr'] = yearly(spy); out['from'] = START; out['to'] = END
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")


if __name__ == "__main__":
    main()
