"""📈 12/21 16시 — k1221_epsfix: Q12/21-1 확인 실험(EPS 반올림 흠 고치기 · 가짜 고르기(무작위) 대조 · 망한 종목 대입 · 고른 종목 기록)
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
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1700)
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



DOOM = {'LEH': ('2008-05-30', '2008-09-15'), 'WM': ('2008-05-30', '2008-09-26')}


def eps_tables(names, idx, out, C):
    """점수: YOY(옛 판) · YOYF(앞·뒤 EPS 중 하나라도 |0.10| 미만이면 빈칸 = 반올림 구역 빼기) · DP(EPS 1년 증가 ÷ 발표날 주가, 반올림 영향 작음) · YOYT(YOY + DP 로 동점 깨기)"""
    import yfinance as yf
    S = {k: pd.DataFrame(np.nan, index=idx, columns=names) for k in ('YOY', 'YOYF', 'DP', 'YOYT')}
    meta = {}; small = {}; clip5 = []
    for t in names:
        ed = None
        for _ in range(2):
            try:
                ed = yf.Ticker(t).get_earnings_dates(limit=100); break
            except Exception as e:
                meta[t] = 'err ' + str(e)[:60]; time.sleep(1)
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
        time.sleep(0.15)
    out['eps_meta'] = meta; out['rounding_zone_n'] = small
    out['clip5_n'] = len(clip5); out['clip5_sample'] = clip5[:60]
    return {k: v.ffill(limit=130) for k, v in S.items()}


def more_baskets(out, B, C, A, R, CAP):
    names = list(R.columns)
    S = eps_tables(names, R.index, out, C)
    out['eps_cover'] = {k: {str(y): int(v.loc[f'{y}-06-15':].iloc[0].notna().sum()) for y in (2008, 2010, 2013, 2017, 2021, 2026)} for k, v in S.items()}
    # 망한 2개(리먼·WM): 뽑힐 수 있는 날 시총 맨 위 + 점수 맨 위(최악 가정) · 망한 날 −100%
    R2 = R.copy(); CAP2 = CAP.copy(); S2 = {k: v.copy() for k, v in S.items()}
    for nm_, (p0, d0) in DOOM.items():
        col = 'X_' + nm_
        r = pd.Series(np.nan, index=R.index)
        p0t = R.index[R.index >= pd.Timestamp(p0)][0]; d0t = R.index[R.index >= pd.Timestamp(d0)][0]
        r.loc[p0t:d0t] = 0.0; r.loc[d0t] = -1.0
        m = pd.Series(np.nan, index=R.index); prev = R.index[R.index.get_loc(d0t) - 1]; m.loc[p0t:prev] = 1e18
        R2[col] = r; CAP2[col] = m
        for k in S2:
            sc = pd.Series(np.nan, index=R.index); sc.loc[p0t:prev] = 1e6
            S2[k][col] = sc
    def rk_of(Cp, Rr):
        return Cp.where(Rr.notna()).rank(axis=1, ascending=False)
    RK = {'base': (R, CAP, S, rk_of(CAP, R)), 'doom': (R2, CAP2, S2, rk_of(CAP2, R2))}
    def mk(nm, sc, K, N, fq='M', excl=(), lag=1, cost=0.001, world='base', score=None, logit=False):
        Rr, Cp, Ss, rk = RK[world]
        elig = rk <= K + (1 if excl else 0)
        if score is not None:
            x = score.reindex(Rr.index).where(elig)
        elif sc:
            x = (Ss[sc].reindex(Rr.index) + 10.0).where(elig)
        else:
            x = Cp.where(elig)
        lg = {}
        b = T.basket(Rr, x, N, 'ew', fq, cost, lag=lag, start='2008-06-02', excl=excl, log=lg)
        B[nm] = b.pct_change().fillna(0.0); out['turn'][nm] = b.attrs.get('turn_per_year')
        if logit:
            out['picks'][nm] = lg
        return lg
    for sc in ('YOY', 'YOYF', 'DP', 'YOYT'):
        for K in (20, 55):
            for N in (3, 5):
                mk(f'{sc}_K{K}_N{N}', sc, K, N, logit=(K == 55 and N == 3))
    for sc in ('YOYF', 'DP'):
        mk(f'{sc}_K44_N3', sc, 44, 3); mk(f'{sc}_K55_N4', sc, 55, 4); mk(f'{sc}_K55_N2', sc, 55, 2)
        mk(f'{sc}_K55_N3_NONV', sc, 55, 3, excl=('NVDA',))
        mk(f'{sc}_K55_N3_lag6', sc, 55, 3, lag=6)
        mk(f'{sc}_K55_N3_bc25', sc, 55, 3, cost=0.0025)
    for sc in ('YOY', 'YOYF', 'DP'):
        mk(f'{sc}_K55_N3_S2', sc, 55, 3, world='doom', logit=True)
    mk('EW_K55', None, 55, 55, 'Q'); mk('EW_K20', None, 20, 20, 'Q')
    # 가짜 고르기: 같은 날 EPS 점수가 있는 후보(K55) 중 무작위 3개 · 달마다 · 40번
    has = S['YOY'].reindex(R.index).notna()
    for sd in range(40):
        rng = np.random.default_rng(1000 + sd)
        rnd = pd.DataFrame(rng.uniform(1, 2, has.shape), index=has.index, columns=has.columns).where(has)
        mk(f'RND{sd:02d}', None, 55, 3, score=rnd)
    return mk

OUT = Path("market/lab/k1221_epsfix.json")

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
           "note": "k1221_epsfix · Q_<점수>_K<후보>_N<개수> = 🎯 ACC 의 나스닥100 칸을 그 바구니로 · YOYF = 반올림 구역(|EPS|<0.10) 빼기 · DP = EPS 1년 증가÷주가 · YOYT = YOY+DP 동점 깨기 · _S2 = 리먼·WM 최악 대입 · RND = 같은 후보 무작위 3개(가짜 고르기) · _KRW = BTC 칸을 업비트 원화÷원/달러로 잼(2017-09 전 BTC-USD) · _EDV/_ZROZ = 흐름 채권 쪽(ZROZ 2009-11 전은 EDV) · BASE = N55_FIX_h50(Q12/1-1 적용 판) · B<b>_H<문턱> = 코어 b% BTC(김프 5일 평균 이틀 전 > 문턱이면 0) · _NOG 끄개 없음 · "
                   "_c25 비용 0.25% · _s0 흐름 하루 늦음 · P_ 💼 판 · h1 = 2015-07~2020 · h2 = 2021~ · 레버리지 없음 · 매수 추천 아님"}
    B0, Cx, Ax, RN, CAPN = baskets(out)
    mk = more_baskets(out, B0, Cx, Ax, RN, CAPN)
    print('바구니 끝', len(B0), flush=True)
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
    GR = [f'{a}_K{k}_N{n}' for a in ('YOY', 'YOYF', 'DP', 'YOYT') for k in (20, 55) for n in (3, 5)]
    for g in GR + ['EW_K55', 'EW_K20'] + [f'{s}_K55_N3_S2' for s in ('YOY', 'YOYF', 'DP')]:
        Q('Q_' + g, g, **CB)
    for sc in ('YOYF', 'DP'):
        m_ = f'{sc}_K55_N3'
        for suf in ('K44_N3', 'K55_N4', 'K55_N2', 'K55_N3_lag6'):
            Q(f'Q_{sc}_{suf}', f'{sc}_{suf}', **CB)
        Q(f'Q_{m_}|K4', m_, K=4, **CB); Q(f'Q_{m_}|c25', m_ + '_bc25', cost=0.0025, **CB); Q(f'Q_{m_}|s0', m_, sh=0, **CB)
        Q(f'Q_{m_}|NONV', m_ + '_NONV', bkey='N55_FIX_NONV', **CB); Q(f'P_Q_{m_}', m_)
    for sd in range(40):
        Q(f'Q_RND{sd:02d}', f'RND{sd:02d}', **CB)
    A0 = res['ACC']
    rnd = [res[f'Q_RND{sd:02d}'] for sd in range(40) if 'is' in res.get(f'Q_RND{sd:02d}', {})]
    def pct(nm, k):
        v = res[nm][k]['cagr']; xs = [r[k]['cagr'] for r in rnd]
        return round(100.0 * sum(1 for x in xs if x < v) / max(1, len(xs)), 1)
    if rnd:
        for k in ('is', 'oos', 'h2'):
            xs = sorted(r[k]['cagr'] for r in rnd)
            out.setdefault('placebo', {})[k] = {'n': len(xs), 'p10': xs[len(xs) // 10], 'p50': xs[len(xs) // 2], 'p90': xs[(9 * len(xs)) // 10], 'max': xs[-1], 'min': xs[0], 'ACC': A0[k]['cagr']}
        out['placebo_pct'] = {nm: {k: pct(nm, k) for k in ('is', 'oos', 'h2')} for nm in res if nm.startswith('Q_') and not nm.startswith('Q_RND') and '|' not in nm and 'is' in res[nm]}
    tops = {'main_YOYF': 'Q_YOYF_K55_N3', 'main_DP': 'Q_DP_K55_N3', 'old': 'Q_YOY_K55_N3'}
    out['picks_rule'] = tops
    out['rank'] = [{'n': n, 'is': res[n]['is']['cagr'], 'd_is': round(res[n]['is']['cagr'] - A0['is']['cagr'], 2), 'd_oos': round(res[n]['oos']['cagr'] - A0['oos']['cagr'], 2),
                    'd_h2': round(res[n]['h2']['cagr'] - A0['h2']['cagr'], 2), 'oos_mdd': res[n]['oos']['mdd'], 'is_mdd': res[n]['is']['mdd'], 'sharpe': res[n]['oos']['sharpe']}
                   for n in sorted([n for n in res if n.startswith('Q_') and 'is' in res[n] and not n.startswith('Q_RND')], key=lambda n: -res[n]['is']['cagr'])]
    z_ = {}
    for nm in ['N55_FIX', 'EW_K55', 'EW_K20'] + GR:
        if nm in B:
            n_ = (1 + B[nm].reindex(idx)).cumprod(); z_[nm] = {'is': seg(n_, spy, START, IS_END), 'oos': seg(n_, spy, OOS_START, END)}
    n_ = (1 + rQ.reindex(idx)).cumprod(); z_['QQQ'] = {'is': seg(n_, spy, START, IS_END), 'oos': seg(n_, spy, OOS_START, END)}
    out['alone'] = z_
    try:
        dd_ = {}
        for nm in res:
            if nm.startswith('ACC') or nm == 'P_ACC' or 'oos' not in res[nm] or nm.startswith('Q_RND'):
                continue
            bs = 'P_ACC' if nm.startswith('P_') else 'ACC'
            for suf, b_ in (('|K4', 'ACC_K4'), ('|c25', 'ACC_c25'), ('|s0', 'ACC_s0'), ('|NONV', 'ACC_NONV')):
                if nm.endswith(suf): bs = b_
            dd_[nm] = {'vs': bs, **{k_: round(res[nm][k_]['cagr'] - res[bs][k_]['cagr'], 2) for k_ in ('is', 'oos', 'h1', 'h2', 'h3')},
                       'oos_mdd': res[nm]['oos']['mdd'], 'is_mdd': res[nm]['is']['mdd'], 'oos_sharpe': res[nm]['oos']['sharpe'], 'is_sharpe': res[nm]['is']['sharpe'], 'worst': res[nm]['worst_oos']}
        out['diff'] = dd_
        out['yr_diff_vs_ACC'] = {nm: {y: round(v - A0['yr'].get(y, 0), 1) for y, v in res[nm]['yr'].items()} for nm in list(tops.values()) + ['Q_EW_K55'] if 'yr' in res.get(nm, {})}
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
        for nm in ['ACC', 'Q_EW_K55'] + sorted(set(tops.values())):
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
