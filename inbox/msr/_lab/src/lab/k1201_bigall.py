"""📈 12/1 16시 — Q12/1-1(「그때 큰 것 5개」 절반 칸)의 남은 약점 셋을 직접 찌르는 실험 + 새 처방 둘
  약점 ① 시총 = 종가 × 「지금」 주식 수(근사)   → 「그때 정말 알 수 있던」 크기 자: 거래대금(종가 × 거래량) 1년 평균 순위(DV252) · 3달(DV63)
  약점 ② 후보가 나스닥 대표 55개(지금 상장)     → 미국 전체 대형주(옛 1등 엑슨·GE·월마트·씨티 등 포함) 약 150개로 넓힘(ALL)
  약점 ③ 이득이 엔비디아·애플에 몰림·2022 손실 → 종목별 추세 끄개(TF): 종목이 자기 L일 평균 아래면 그 자리만 나스닥100 으로(이틀 전 종가 판단)
  틀: 12시 k1201_topcap3 과 같음 — k1106_exectime3.run 예약 종가 c1 · 🎯 NEW(QQQ 코어 + 월말 흐름 1.0 · TLT) · 💼 판
  바꾸는 것: 주식 칸 하루 수익 = (1−f)·QQQ + f·바구니 · f = 0.5(처방)·0.4·0.6(흔들기)
  앞 2008-07~2016 에서 고르고 뒤 2017~ 에서 시험 · 레버리지 없음 · 비용 0.1%(0.25% 도)
→ market/lab/k1201_bigall.json
"""
from __future__ import annotations
import datetime as dt, json, math, sys, os, signal, time, importlib.util
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1]))
sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd

OUT = Path("market/lab/k1201_bigall.json")
TEST = os.environ.get('LABTEST') == '1'
A_ = math.sqrt(252) * 100

spec = importlib.util.spec_from_file_location('tc', HERE / 'k1201_topcap.py')
T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)   # T 가 20분 알람을 검 → 아래에서 25분으로 다시


def _bye(*_):
    print('시간 초과 25분 — 스스로 끝냄', flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1500)
except Exception:
    pass

N55 = list(T.UNIV)
MORE = ['XOM', 'GE', 'WMT', 'PG', 'JNJ', 'CVX', 'JPM', 'BAC', 'C', 'WFC', 'T', 'VZ', 'PFE', 'MRK', 'KO', 'BRK-B', 'PM', 'MO', 'COP', 'SLB',
        'HPQ', 'MCD', 'ABT', 'DIS', 'UNH', 'V', 'MA', 'HD', 'LLY', 'ABBV', 'GS', 'MS', 'AIG', 'UPS', 'BA', 'CAT', 'MMM', 'UNP', 'NKE', 'TMO',
        'ACN', 'BMY', 'CVS', 'OXY', 'F', 'GM', 'AXP', 'USB', 'LOW', 'MDT', 'DHR', 'NEE', 'RTX', 'LMT', 'SCHW', 'BLK', 'SPGI', 'BX', 'WBA', 'TGT',
        'DD', 'DOW', 'FCX', 'EMR', 'BK', 'MET', 'PNC', 'COF', 'DUK', 'SO', 'AMT', 'EXC', 'HAL', 'DVN', 'APA', 'NEM', 'KMB', 'CL', 'LVS', 'GEV',
        'ANET', 'COIN', 'SMCI', 'SNOW', 'MRNA', 'ZM', 'RIVN', 'HOOD', 'CVNA', 'FSLR', 'DE', 'TJX', 'AMD', 'GD', 'CI', 'ELV', 'MCK', 'KKR', 'WDC', 'STX']
ALL = N55 + [t for t in MORE if t not in N55]
EXTRA = ['SPY', 'QQQ', '^TNX', 'GOOG']


def load_all():
    """돌려줌: Close(분할 반영) · Adj Close · Volume(분할 반영) · 지금 주식 수 dict"""
    if TEST:
        rng = np.random.default_rng(3)
        idx = pd.bdate_range('2006-01-03', '2026-11-27')
        cols = ALL + EXTRA
        R = pd.DataFrame(rng.normal(0.0005, 0.02, (len(idx), len(cols))), index=idx, columns=cols)
        P = (1 + R).cumprod() * 50
        P.loc[:'2012-05-17', 'META'] = np.nan
        P['^TNX'] = 4.0 + np.cumsum(rng.normal(0, 0.03, len(idx)))
        V = pd.DataFrame(rng.uniform(1e6, 5e7, P.shape), index=idx, columns=cols)
        sh = {t: float(rng.uniform(1e9, 1e10)) for t in ALL}
        return P.copy(), P.copy(), V, sh, {}
    import yfinance as yf
    df = yf.download(ALL + EXTRA, start='2006-01-01', auto_adjust=False, progress=False, threads=True)
    C = df['Close'].copy(); A = df['Adj Close'].copy(); V = df['Volume'].copy()
    C.index = pd.to_datetime(C.index).tz_localize(None); A.index = C.index; V.index = C.index
    sh, src = {}, {}

    def mcap(t):
        tk = yf.Ticker(t); b = None
        try:
            fi = tk.fast_info
            b = float(fi['market_cap']) if fi['market_cap'] else None
        except Exception:
            b = None
        if not b:
            try:
                b = float(tk.info.get('marketCap') or 0) or None
            except Exception:
                b = None
        return b

    for t in ALL:
        try:
            m = mcap(t)
            last = C[t].dropna()
            if m and len(last):
                sh[t] = m / float(last.iloc[-1]); src[t] = round(m / 1e9, 1)
        except Exception as e:
            src[t] = 'err ' + str(e)[:60]
        time.sleep(0.1)
    return C, A, V, sh, src


def tf_returns(R, A, rq, L, cost=0.001):
    """종목별 추세 끄개: 이틀 전 종가가 자기 L일 평균 위 → 그 종목 수익 · 아니면 나스닥100 수익. 갈아탈 때 그 자리 왕복 비용(2 × cost)."""
    ok = (A > A.rolling(L, min_periods=int(L * 0.8)).mean())
    known = A.rolling(L, min_periods=int(L * 0.8)).mean().notna()
    ok = (ok | ~known).shift(2)
    ok = ok.where(ok.notna(), True).astype(bool)          # 자료가 모자란 초반은 그냥 종목
    ok = ok.reindex(R.index).ffill().astype(bool)
    q = pd.DataFrame(np.repeat(rq.reindex(R.index).fillna(0.0).values[:, None], R.shape[1], axis=1), index=R.index, columns=R.columns)
    out = R.where(ok, q)
    out = out.where(R.notna())                              # 상장 전은 그대로 비움(바구니가 못 고르게)
    flip = (ok.astype(int).diff().abs().fillna(0) > 0)
    out = out - 2 * cost * flip.astype(float)
    return out, ok


def build():
    C, A, V, sh, src = load_all()
    if 'GOOGL' in sh and not TEST:
        pass   # fast_info 는 A주 한 종류 기준(12시 판의 A+C 두 번 더하기 없음)
    names_all = [t for t in ALL if t in A.columns and A[t].notna().sum() > 250]
    R = A[names_all].pct_change(fill_method=None)
    rq = A['QQQ'].pct_change(fill_method=None).fillna(0.0)
    DVd = (C[names_all] * V[names_all])
    DV252 = DVd.rolling(252, min_periods=200).mean()
    DV63 = DVd.rolling(63, min_periods=50).mean()
    capn = [t for t in names_all if t in sh]
    CAP = C[capn] * pd.Series({t: sh[t] for t in capn})
    n55 = [t for t in N55 if t in names_all]
    S0 = '2008-06-02'
    meta = {'n_all': len(names_all), 'n_cap': len(capn), 'n55': len(n55), 'missing': [t for t in ALL if t not in names_all],
            'no_cap': [t for t in names_all if t not in sh]}
    B, LOG, TURN = {}, {}, {}

    def mk(tag, Rm, M, cols, N=5, cost=0.001, excl=()):
        cols = [c for c in cols if c in M.columns]
        log = {}
        b = T.basket(Rm[cols], M[cols], N, 'ew', 'Q', cost, start=S0, excl=excl, log=log)
        B[tag] = b.pct_change().fillna(0.0)
        TURN[tag] = b.attrs.get('turn_per_year')
        LOG[tag] = {k: v for k, v in log.items() if k[5:7] == '12' or k == list(log)[-1] or k == list(log)[0]}

    fams = {'N55_CAP': (CAP, [t for t in n55 if t in capn]), 'ALL_CAP': (CAP, capn),
            'ALL_DV252': (DV252, names_all), 'ALL_DV63': (DV63, names_all), 'N55_DV252': (DV252, n55)}
    for f, (M, cols) in fams.items():
        for N in (4, 5, 6):
            mk(f'{f}_T{N}', R, M, cols, N)
        mk(f'{f}_T5_c25', R, M, cols, 5, cost=0.0025)
    for x in ('NVDA', 'AAPL', 'TSLA'):
        mk(f'ALL_DV252_T5_no{x}', R, DV252, names_all, 5, excl=(x,))
        mk(f'ALL_CAP_T5_no{x}', R, CAP, capn, 5, excl=(x,))
    tfshare = {}
    for L in (100, 160, 200, 240):
        Rt, ok = tf_returns(R, A[names_all], rq, L)
        Rt25, _ = tf_returns(R, A[names_all], rq, L, cost=0.0025)
        for f in ('N55_CAP', 'ALL_CAP', 'ALL_DV252'):
            M, cols = fams[f]
            if L == 200 or f == 'N55_CAP':
                mk(f'{f}_TF{L}_T5', Rt, M, cols, 5)
            if L == 200:
                mk(f'{f}_TF{L}_T4', Rt, M, cols, 4); mk(f'{f}_TF{L}_T6', Rt, M, cols, 6)
                mk(f'{f}_TF{L}_T5_c25', Rt25, M, cols, 5, cost=0.0025)
                for x in ('NVDA', 'AAPL'):
                    mk(f'{f}_TF{L}_T5_no{x}', Rt, M, cols, 5, excl=(x,))
        tfshare[L] = round(float(ok[[t for t in n55 if t in ok.columns]].loc['2008-07-01':].mean().mean()) * 100, 1)
    meta['tf_on_pct(N55 종목이 평균 위에 있던 날 %)'] = tfshare
    meta['turn_per_year'] = TURN
    return B, LOG, meta, C, A


def main():
    B0, LOG, meta, Cx, Ax = build()
    res = {}; navs = {}
    out = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "meta": meta, "picks": LOG, "res": res,
           "note": "k1106_exectime3.run c1 · 비용 0.1% · 🎯 NEW = QQQ 코어+흐름 1.0 · 이름 = <후보>_<자>_[TF끄개]_T<N> · 기본은 코어 50% 바구니 · "
                   "_h40/_h60 = 섞는 몫 · _c25 = 비용 0.25% · _s0 = 하루 늦음 · P_ = 💼 판 · N55 = 나스닥 대표 55 · ALL = 미국 전체 대형주 "
                   "· CAP = 종가×지금 주식 수(근사) · DV252/63 = 거래대금 평균(그때 알 수 있던 값) · TF L = 종목이 자기 L일 평균 아래면 그 자리 QQQ "
                   "· 후보는 지금 상장된 것만(생존 편향 — 리먼·워싱턴뮤추얼 등 없음) · 레버리지 없음 · 매수 추천 아님"}
    if TEST:
        out['test'] = True
        out['basket_ann'] = {k: round(float(v.mean()) * 252 * 100, 2) for k, v in B0.items()}
        Path('/tmp').mkdir(exist_ok=True)
        print(json.dumps({k: out[k] for k in ('meta', 'basket_ann')}, ensure_ascii=False)[:3000])
        print(json.dumps(LOG.get('ALL_DV252_T5'), ensure_ascii=False)[:600])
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
    Z = pd.DataFrame(0.0, index=C.index, columns=KEYS)
    FL = {}

    def flow(f=1.0, sh=1, K=5):
        key = (f, sh, K)
        if key not in FL:
            ms_, fs_ = make(C, DM, DQ, f=f, K=K)
            FL[key] = (ms_.shift(-sh).fillna(0.0), fs_.shift(-sh).fillna(0.0))
        return FL[key]

    TG = {"conc": (22.0, 0.70, G_CONC, RD_CONC), "port": (15.0, 0.30, G_PORT, RD_PORT)}

    def go(nm, w=0.0, bk=None, base="conc", f=1.0, sh=1, K=5, cost=0.001):
        try:
            t0, fl0, G, Rd = TG[base]
            sc = (t0 / (rQ.rolling(20).std() * A_)).clip(upper=1.0, lower=fl0).fillna(1.0)
            sig, fs = flow(f, sh, K)
            core = (1 - w) * rQ + (w * B[bk] if w > 0 else 0.0)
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

    go("NEW"); go("NEW_c25", cost=0.0025); go("NEW_s0", sh=0); go("P_NEW", base="port")
    mains = ['N55_CAP', 'ALL_CAP', 'ALL_DV252', 'ALL_DV63', 'N55_DV252', 'N55_CAP_TF200', 'ALL_CAP_TF200', 'ALL_DV252_TF200']
    for m in mains:
        go(m + '_T5', 0.5, m + '_T5')
    for L in (100, 160, 240):
        go(f'N55_CAP_TF{L}_T5', 0.5, f'N55_CAP_TF{L}_T5')
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")
    for m in mains:
        if m in ('ALL_DV63', 'N55_DV252'):
            continue
        b5 = m + '_T5'
        go(b5 + '_h40', 0.4, b5); go(b5 + '_h60', 0.6, b5); go(b5 + '_h100', 1.0, b5)
        go(m + '_T4', 0.5, m + '_T4'); go(m + '_T6', 0.5, m + '_T6')
        go(b5 + '_c25', 0.5, b5 + '_c25', cost=0.0025)
        go(b5 + '_s0', 0.5, b5, sh=0)
        go('P_' + b5, 0.5, b5, base="port")
        for x in ('NVDA', 'AAPL', 'TSLA'):
            if b5 + '_no' + x in B:
                go(b5 + '_no' + x, 0.5, b5 + '_no' + x)
        OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")

    # 지금과 비슷한 날(12시와 같은 정의): S&P 3년 수익 +40% 넘음 + 10년 금리가 1년 평균 위 — 하루 전 기준 · 하루 평균 × 252
    try:
        spy3 = Ax['SPY'].pct_change(756, fill_method=None)
        tnx = Cx['^TNX'].ffill()
        like = ((spy3 > 0.40) & (tnx > tnx.rolling(252).mean())).astype(float).shift(1).reindex(idx).fillna(0.0) > 0.5
        sim = {'today_like': bool(like.iloc[-1])}
        for nm in ['NEW'] + [m + '_T5' for m in mains]:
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
