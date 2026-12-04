"""📈 12/4 12시 — 새 수익원: 「한국 대형주 중 지난 6달 거래대금 상위 5개」 칸 (k1204_krtop)
  Q12/1-1·Q12/2-1 은 미국 「큰 것 5개」. 이번엔 한국(코스피·코스닥 지금 대형주 ≈70개) 거래대금 126일 평균 상위 5 같은 비중·분기 · 하루 전 순위
  달러로 바꿔(원/달러 KRW=X) 🎯 NEW 틀(예약 종가 c1 · QQQ 코어 + 월말 흐름 1.0 · 비용 0.1%)의 코어 일부를 바꿈
  비교: EWY(한국 지수 ETF) 같은 몫 = 「한국 베타」 몫 · 미국 거래대금 5(Q12/2-1 재현) · 미국5 + 한국5 동시
  한국 종가는 같은 날 미국 종가보다 먼저 나옴(미래 자료 아님) · 후보는 지금 상장 종목만(생존 편향) · 레버리지 없음 · 매수 추천 아님
→ market/lab/k1204_krtop.json
"""
from __future__ import annotations
import datetime as dt, json, math, sys, os, signal, time, importlib.util
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1]))
sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd

OUT = Path("market/lab/k1204_krtop.json")
TEST = os.environ.get('LABTEST') == '1'
A_ = math.sqrt(252) * 100
spec = importlib.util.spec_from_file_location('tc', HERE / 'k1201_topcap.py')
T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)
spec2 = importlib.util.spec_from_file_location('fd', HERE / 'k1203_fairdoom.py')
F = importlib.util.module_from_spec(spec2); spec2.loader.exec_module(F)


def _bye(*_):
    print('시간 초과 27분 — 스스로 끝냄', flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1620)
except Exception:
    pass

KS = ('005930 000660 005380 000270 005490 051910 006400 035420 035720 068270 207940 012330 028260 105560 055550 086790 316140 015760 '
      '017670 030200 034730 003550 066570 096770 010950 009150 018260 032830 000810 033780 010130 011170 009540 329180 042660 012450 '
      '034020 010140 003670 373220 259960 352820 323410 377300 086280 011200 047050 000100 128940 090430 051900 004020 024110 267260 '
      '064350 042700 006800 036570 251270 097950 023530 139480 078930 402340 000720 010120 001040 302440 271560').split()
KQ = '247540 086520 028300 196170 293490 263750 035900 041510 058470 240810 039030 145020 214150 141080'.split()
KR = [k + '.KS' for k in KS] + [k + '.KQ' for k in KQ]
US = list(F.ALL)
EXTRA = ['SPY', 'QQQ', '^TNX', 'EWY', 'KRW=X']


def load_all():
    if TEST:
        rng = np.random.default_rng(5)
        idx = pd.bdate_range('2006-01-03', '2026-12-02')
        cols = KR + US + EXTRA
        R = pd.DataFrame(rng.normal(0.0005, 0.02, (len(idx), len(cols))), index=idx, columns=cols)
        P = (1 + R).cumprod() * 50
        P['^TNX'] = 4.0 + np.cumsum(rng.normal(0, 0.03, len(idx))); P['KRW=X'] = 1200 + np.cumsum(rng.normal(0, 3, len(idx)))
        V = pd.DataFrame(rng.uniform(1e6, 5e7, P.shape), index=idx, columns=cols)
        return P.copy(), P.copy(), V
    import yfinance as yf
    out = []
    for grp in (US + EXTRA, KR):
        df = yf.download(grp, start='2006-01-01', auto_adjust=False, progress=False, threads=True)
        c = df['Close'].copy(); a = df['Adj Close'].copy(); v = df['Volume'].copy()
        for x in (c, a, v):
            x.index = pd.to_datetime(x.index).tz_localize(None)
        out.append((c, a, v))
    (c1, a1, v1), (c2, a2, v2) = out
    base = c1['SPY'].dropna().index
    # 한국: 미국 영업일로 맞춤(그날까지 나온 마지막 한국 종가) · 달러로
    fx = c1['KRW=X'].reindex(base).ffill()
    u = c2.index.union(base)
    a2u = a2.reindex(u).ffill(limit=10).reindex(base).div(fx, axis=0)
    c2u = c2.reindex(u).ffill(limit=10).reindex(base)
    dv2 = (c2 * v2).reindex(u).rolling(1).mean().reindex(base)   # 그날 한국 거래대금(원) — 휴장일 NaN
    C = pd.concat([c1.reindex(base), c2u], axis=1); A = pd.concat([a1.reindex(base), a2u], axis=1)
    V = pd.concat([v1.reindex(base), (dv2 / c2u.replace(0, np.nan))], axis=1)
    return C, A, V


def build():
    C, A, V = load_all()
    kr = [t for t in KR if t in A.columns and A[t].notna().sum() > 250]
    us = [t for t in US if t in A.columns and A[t].notna().sum() > 250]
    R = A[kr + us].pct_change(fill_method=None)
    DVd = C[kr + us] * V[kr + us]
    DV = {w: DVd.rolling(w, min_periods=int(w * 0.8)).mean() for w in (100, 126, 151)}
    S0 = '2008-06-02'
    B, LOG, TURN = {}, {}, {}

    def put(tag, cols, w=126, N=5, freq='Q'):
        log = {}
        b = T.basket(R[cols], DV[w][cols], N, 'ew', freq, 0.001, start=S0, log=log)
        B[tag] = b.pct_change().fillna(0.0); TURN[tag] = b.attrs.get('turn_per_year')
        LOG[tag] = {k: v for k, v in log.items() if k < '2010' or k[5:7] == '12' or k == list(log)[-1]}

    put('KR5', kr); put('KR4', kr, N=4); put('KR6', kr, N=6); put('KR3', kr, N=3)
    put('KR5_w100', kr, w=100); put('KR5_w151', kr, w=151); put('KR5_M', kr, freq='M')
    put('US5', us)
    meta = {'n_kr': len(kr), 'n_us': len(us), 'missing_kr': [t for t in KR if t not in kr], 'missing_us': [t for t in US if t not in us],
            'kr_first': {t: str(A[t].first_valid_index().date()) for t in kr}, 'turn_per_year': TURN}
    return B, LOG, meta, C, A


def main():
    B0, LOG, meta, Cx, Ax = build()
    res = {}; navs = {}
    out = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "meta": meta, "picks": LOG, "res": res,
           "note": "k1204_krtop · 이름 = 코어에서 QQQ 대신 넣은 칸과 몫 · KR5 = 한국 대형주 ≈80개 중 126일 거래대금 평균 상위 5 같은 비중·분기(달러) · KR4/6/3 = 종목 수 · w100/151 = 창 · M = 달 1회 · "
                   "US5 = 미국 152 거래대금 126일 상위 5(Q12/2-1) · EWY = 한국 지수 ETF · _c25 비용 0.25% · _s0 하루 늦음 · P_ 💼 판 · k1106_exectime3.run c1 · 🎯 NEW = QQQ 코어+흐름 1.0 · "
                   "후보는 지금 상장 종목만(생존 편향) · 레버리지 없음 · 매수 추천 아님"}
    if TEST:
        out['test'] = True
        print(json.dumps({'meta': {k: meta[k] for k in ('n_kr', 'n_us', 'turn_per_year')}, 'ann': {k: round(float(v.mean()) * 252 * 100, 2) for k, v in B0.items()}}, ensure_ascii=False)[:2000])
        print(json.dumps(LOG.get('KR5'), ensure_ascii=False)[:400])
        return
    from src.conc_bt import SECT, START, IS_END, OOS_START, regimes
    from k1011_size import load, seg
    from src.kick_ideas_bt import ydl, cash_daily, trend_run, TREND_U
    from k1028_qflow import drifts, make, G_CONC, RD_CONC, G_PORT, RD_PORT
    from k1106_exectime3 import run, KEYS
    from k1112_strongcore import yearly
    C = load()
    px = ydl(["^IRX", "IEF", "SPY", "QQQ", "GLD"] + TREND_U, start="2006-01-01")
    irx = px.pop("^IRX")["close"]
    C["IEF"] = px.pop("IEF")["close"].reindex(C.index).ffill()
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
    B = {k: v.reindex(C.index).fillna(0.0) for k, v in B0.items()}
    B["EWY"] = Ax["EWY"].reindex(C.index).ffill().pct_change(fill_method=None).fillna(0.0)
    Z = pd.DataFrame(0.0, index=C.index, columns=KEYS)
    FL = {}

    def flow(f=1.0, sh=1, K=5):
        key = (f, sh, K)
        if key not in FL:
            ms_, fs_ = make(C, DM, DQ, f=f, K=K)
            FL[key] = (ms_.shift(-sh).fillna(0.0), fs_.shift(-sh).fillna(0.0))
        return FL[key]

    TG = {"conc": (22.0, 0.70, G_CONC, RD_CONC), "port": (15.0, 0.30, G_PORT, RD_PORT)}

    def go(nm, mix=None, base="conc", f=1.0, sh=1, K=5, cost=0.001):
        mix = mix or {}
        try:
            t0, fl0, G, Rd = TG[base]
            sc = (t0 / (rQ.rolling(20).std() * A_)).clip(upper=1.0, lower=fl0).fillna(1.0)
            sig, fs = flow(f, sh, K)
            core = (1 - sum(mix.values())) * rQ
            for bk_, w_ in mix.items():
                core = core + w_ * B[bk_]
            D = pd.DataFrame(0.0, index=C.index, columns=KEYS)
            D["SPY"] = core; D["QQQ"] = core
            D["GLD"] = C["GLD"].pct_change().fillna(0.0)
            D["BND"] = rT
            D["TRD"] = C["TRD"].pct_change().fillna(0.0)
            nav, td = run(C, Z, D, reg, idx, sc, sig, fs, G, Rd, "c1", cost)
            r = {k: seg(nav, spy, a, b, td) for k, (a, b) in {"is": (START, IS_END), "oos": (OOS_START, END)}.items()}
            yr = yearly(nav)
            r.update({"yr": yr, "worst_oos": min(v for y, v in yr.items() if int(y) >= 2017)})
            res[nm] = r; navs[nm] = nav
            print(nm, "앞", r["is"]["cagr"], "| 뒤", r["oos"]["cagr"], r["oos"]["mdd"], r["oos"].get("sharpe"), "최악", r["worst_oos"], flush=True)
        except Exception as e:
            res[nm] = {"err": str(e)[:200]}; print(nm, "ERR", str(e)[:200], flush=True)

    go("NEW")
    V = [('KR5_h20', {'KR5': 0.2}), ('KR5_h35', {'KR5': 0.35}), ('KR5_h50', {'KR5': 0.5}),
         ('EWY_h20', {'EWY': 0.2}), ('EWY_h35', {'EWY': 0.35}),
         ('US5_h50', {'US5': 0.5}), ('US5_h50_KR5_h20', {'US5': 0.5, 'KR5': 0.2}), ('US5_h40_KR5_h30', {'US5': 0.4, 'KR5': 0.3}),
         ('KR4_h35', {'KR4': 0.35}), ('KR6_h35', {'KR6': 0.35}), ('KR3_h35', {'KR3': 0.35}),
         ('KR5w100_h35', {'KR5_w100': 0.35}), ('KR5w151_h35', {'KR5_w151': 0.35}), ('KR5M_h35', {'KR5_M': 0.35}),
         ('KR5_h28', {'KR5': 0.28}), ('KR5_h42', {'KR5': 0.42})]
    for nm, mx in V:
        go(nm, mx)
        OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")
    for nm, mx in (('KR5_h35', {'KR5': 0.35}), ('US5_h50_KR5_h20', {'US5': 0.5, 'KR5': 0.2})):
        go(nm + '_c25', mx, cost=0.0025); go(nm + '_s0', mx, sh=0)
    go('P_NEW', base="port"); go('P_KR5_h35', {'KR5': 0.35}, base="port"); go('P_US5_h50', {'US5': 0.5}, base="port")
    go('P_US5_h50_KR5_h20', {'US5': 0.5, 'KR5': 0.2}, base="port")
    out['basket_alone'] = {}
    for k in ('KR5', 'US5', 'EWY'):
        nav = (1 + B[k].reindex(idx).fillna(0)).cumprod()
        out['basket_alone'][k] = {k_: seg(nav, spy, a, b) for k_, (a, b) in {"is": (START, IS_END), "oos": (OOS_START, END)}.items()}
        out['basket_alone'][k]['yr'] = yearly(nav)
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")
    try:
        spy3 = Ax['SPY'].pct_change(756, fill_method=None)
        tnx = Cx['^TNX'].ffill()
        like = ((spy3 > 0.40) & (tnx > tnx.rolling(252).mean())).astype(float).shift(1).reindex(idx).fillna(0.0) > 0.5
        sim = {'today_like': bool(like.iloc[-1])}
        for nm in ['NEW', 'KR5_h35', 'EWY_h35', 'US5_h50', 'US5_h50_KR5_h20']:
            if nm not in navs:
                continue
            rp = navs[nm].reindex(idx).pct_change().fillna(0)
            sim[nm] = {}
            for tag, a, b in (('앞', START, IS_END), ('뒤', OOS_START, None)):
                mm = like.loc[a:b] if b else like.loc[a:]
                d = mm[mm].index
                sim[nm][tag] = {'days': int(len(d)), 'like_ann': round(float(rp.reindex(d).mean()) * 252 * 100, 1),
                                'other_ann': round(float(rp.loc[mm.index][~mm].mean()) * 252 * 100, 1)}
        out['similar(3년 +40%·금리 오름세 날)'] = sim
    except Exception as e:
        out['similar_err'] = str(e)[:200]
    out['spy'] = {k_: seg(spy, spy, a, b) for k_, (a, b) in {"is": (START, IS_END), "oos": (OOS_START, END)}.items()}
    out['spy_yr'] = yearly(spy); out['from'] = START; out['to'] = END
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")


if __name__ == "__main__":
    main()
