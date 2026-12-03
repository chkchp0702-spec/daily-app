"""📈 12/3 16시 — 공정 비교: 「망한 종목 대입」을 Q12/1-1(시총 근사·나스닥 55)과 Q12/2-1(거래대금 126일·미국 152) 둘 다에 같은 조건으로 (k1203_fairdoom)
  12시 k1202_survive 는 Q12/2-1 에만 벌점 → 이번엔 같은 가짜 망한 종목(리먼·워싱턴뮤추얼·와코비아 · 매년 1번)을 두 바구니에 똑같이 넣음
  + 「자」와 「후보」 떼어 보기: N55_DV126(나스닥 55 + 거래대금) · ALL_DV126(미국 152 + 거래대금) · N55_CAP(나스닥 55 + 시총 근사)
  + 「업종 상한」: 한 업종(대략 GICS 11개) 최대 1개 / 2개 — 한 업종 몰림(2008 금융 같은)을 규칙으로 막으면 망한 종목 피해가 줄어드나
  틀: k1202_survive 와 같음 — k1106_exectime3.run 예약 종가 c1 · 🎯 NEW(QQQ 코어 + 월말 흐름 1.0 · TLT) · 💼 판 · 비용 0.1%
  가짜 종목은 무조건 뽑힘(최악) · 업종 상한 판에선 금융 업종으로 들어감(같은 업종 진짜 종목 1개를 밀어냄)
→ market/lab/k1203_fairdoom.json
"""
from __future__ import annotations
import datetime as dt, json, math, sys, os, signal, time, importlib.util
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1]))
sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd

OUT = Path("market/lab/k1203_fairdoom.json")
TEST = os.environ.get('LABTEST') == '1'
A_ = math.sqrt(252) * 100

spec = importlib.util.spec_from_file_location('tc', HERE / 'k1201_topcap.py')
T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)   # T 가 20분 알람을 검 → 아래에서 25분으로 다시


def _bye(*_):
    print('시간 초과 25분 — 스스로 끝냄', flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1680)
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

    for t in N55:
        try:
            m = mcap(t)
            last = C[t].dropna()
            if m and len(last):
                sh[t] = m / float(last.iloc[-1]); src[t] = round(m / 1e9, 1)
        except Exception as e:
            src[t] = 'err ' + str(e)[:60]
        time.sleep(0.1)
    return C, A, V, sh, src



SECTOR = {}
for _s, _ts in {
    'IT': 'MSFT AAPL NVDA AVGO CSCO INTC ORCL QCOM ADBE TXN AMD AMAT MU INTU DELL PLTR APP MSTR PANW CRWD LRCX KLAC ADI CRM IBM NOW MRVL HPQ ACN ANET SMCI SNOW WDC STX FSLR',
    'COMM': 'GOOGL GOOG META NFLX CMCSA TMUS CHTR FOXA T VZ DIS ZM',
    'DISC': 'AMZN TSLA SBUX EBAY BKNG ABNB MCD NKE HD LOW TJX TGT F GM RIVN CVNA LVS',
    'STAP': 'COST PEP MDLZ KHC WMT PG KO PM MO KMB CL WBA CVS',
    'HLTH': 'AMGN GILD ISRG BIIB REGN VRTX JNJ PFE MRK ABT UNH LLY ABBV TMO BMY MDT DHR MRNA CI ELV MCK',
    'FIN': 'JPM BAC C WFC GS MS AIG AXP USB SCHW BLK SPGI BX BK MET PNC COF KKR BRK-B V MA PYPL HOOD COIN',
    'ENGY': 'XOM CVX COP SLB OXY HAL DVN APA',
    'INDU': 'HON ADP UBER GE UPS BA CAT MMM UNP RTX LMT EMR GEV DE GD',
    'MAT': 'LIN DD DOW FCX NEM',
    'UTRE': 'NEE DUK SO EXC AMT',
}.items():
    for _t in _ts.split():
        SECTOR[_t] = _s


def basket_sec(R, M, N, cap, cost=0.001, start='2008-06-02', log=None):
    """T.basket 과 같은 규칙(같은 비중·분기·하루 전 순위) + 한 업종 최대 cap 개. 가짜 망한 종목(X_*)은 금융(FIN)."""
    R = R.loc[start:]; idx = R.index
    ML = M.shift(1).reindex(idx)
    cols = list(R.columns)
    grp = [('FIN' if c.startswith('X_') else SECTOR.get(c, 'OTH')) for c in cols]
    Rv = R.values; Cv = ML[cols].values
    ok = ~np.isnan(Rv) & ~np.isnan(Cv)
    Rz = np.nan_to_num(Rv)
    flags = T.reb_flags(idx, 'Q'); flags[0] = True
    w = np.zeros(len(cols)); nav = np.ones(len(idx)); v = 1.0; turn = 0.0
    for i in range(len(idx)):
        if i > 0:
            pr = float(w @ Rz[i]); v *= (1 + pr)
            if w.sum() > 0:
                w = w * (1 + Rz[i]) / (1 + pr)
        if flags[i]:
            c = np.where(ok[i], Cv[i], -1.0)
            order = []; cnt = {}
            for j in np.argsort(-c):
                if c[j] <= 0 or len(order) >= N:
                    break
                g = grp[j]
                if cnt.get(g, 0) >= cap:
                    continue
                cnt[g] = cnt.get(g, 0) + 1; order.append(j)
            tgt = np.zeros(len(cols))
            if order:
                tgt[order] = 1.0 / len(order)
            d = float(np.abs(tgt - w).sum())
            if i > 0:
                turn += d
            v *= (1 - cost * d); w = tgt
            if log is not None:
                log[str(idx[i].date())] = [cols[j] for j in order]
        nav[i] = v
    s = pd.Series(nav, index=idx)
    s.attrs['turn_per_year'] = round(turn / max(1e-9, (idx[-1] - idx[0]).days / 365.25) * 100, 0)
    return s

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


DOOM = {   # 이름: (뽑힐 수 있는 첫날, 망한 날) — 망한 날 −100%(실제보다 나쁘게 잡은 최악) · 그 사이 수익 0
    'LEH': ('2008-05-30', '2008-09-15'),   # 리먼 파산 신청
    'WM': ('2008-05-30', '2008-09-26'),    # 워싱턴뮤추얼 은행 압류 다음 날
    'WB': ('2008-05-30', '2008-09-29'),    # 와코비아(실제 그날 −82% · 뒤에 웰스파고가 인수)
    'GMold': ('2009-03-27', '2009-06-01'), # 옛 GM 파산
}
CASES = {'S1_LEH': ['LEH'], 'S2_LEH_WM': ['LEH', 'WM'], 'S3_LEH_WM_WB': ['LEH', 'WM', 'WB'], 'S4_LEH_WM_WB_GM': ['LEH', 'WM', 'WB', 'GMold']}


def add_doom(R, M, names, yearly=False):
    """가짜 망한 종목 열을 붙임 — M 은 「뽑힐 수 있는 날」에만 아주 큼(→ 5번째 자리를 빼앗음)"""
    R = R.copy(); M = M.copy(); evs = []
    if yearly:   # 2008~2016 매년: 3월 말 분기 맞춤(첫 해는 6월 초 시작일)에 뽑히고 그 분기 중간에 −100%
        for y in range(2008, 2017):
            p0, d0 = (f'{y}-05-30', f'{y}-08-15') if y == 2008 else (f'{y}-03-25', f'{y}-05-15')
            evs.append((f'Y{y}', p0, d0))
    else:
        evs = [(n,) + DOOM[n] for n in names]
    for nm, p0, d0 in evs:
        col = 'X_' + nm
        r = pd.Series(np.nan, index=R.index)
        p0t = R.index[R.index >= pd.Timestamp(p0)][0]; d0t = R.index[R.index >= pd.Timestamp(d0)][0]
        r.loc[p0t:d0t] = 0.0; r.loc[d0t] = -1.0
        m = pd.Series(np.nan, index=M.index); m.loc[p0t:R.index[R.index.get_loc(d0t) - 1]] = 1e18
        R[col] = r; M[col] = m
    return R, M


NDX_REN = {'FB': 'META', 'BRK.B': 'BRK-B'}


def ndx_members(idx):
    """달마다 「그때 나스닥100 구성 종목」 — 돌려줌: {(해, 달): set(야후 기호)} · 실패하면 (None, 이유)"""
    try:
        try:
            from nasdaq_100_ticker_history import tickers_as_of
        except Exception:
            import subprocess
            subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', 'nasdaq-100-ticker-history'], timeout=180, check=False)
            try:
                from nasdaq_100_ticker_history import tickers_as_of
            except Exception:
                subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', 'git+https://github.com/sukhcs/n100tickers'], timeout=180, check=False)
                from nasdaq_100_ticker_history import tickers_as_of
        mem = {}
        for y in range(2014, 2027):
            for mo in range(1, 13):
                try:
                    s = tickers_as_of(y, mo, 1)
                    mem[(y, mo)] = {NDX_REN.get(t, t).replace('.', '-') for t in s}
                except Exception:
                    pass
        return mem, None
    except Exception as e:
        return None, str(e)[:200]


def build():
    C, A, V, sh, src = load_all()
    names_all = [t for t in ALL if t in A.columns and A[t].notna().sum() > 250]
    R = A[names_all].pct_change(fill_method=None)
    DVd = (C[names_all] * V[names_all])
    DV = DVd.rolling(126, min_periods=100).mean()
    capn = [t for t in names_all if t in sh]
    CAP = C[capn] * pd.Series({t: sh[t] for t in capn})
    n55c = [t for t in N55 if t in capn]
    n55 = [t for t in N55 if t in names_all]
    S0 = '2008-06-02'
    meta = {'n_all': len(names_all), 'n55_cap': len(n55c), 'missing': [t for t in ALL if t not in names_all],
            'no_cap': [t for t in N55 if t in names_all and t not in sh], 'no_sector': [t for t in names_all if t not in SECTOR], 'doom': DOOM}
    B, LOG, TURN = {}, {}, {}
    fams = {'N55_CAP': (CAP, n55c), 'N55_DV126': (DV, n55), 'ALL_DV126': (DV, names_all)}
    doomcases = {'S0': None, 'S1_LEH': ['LEH'], 'S2_LEH_WM': ['LEH', 'WM'], 'S3_LEH_WM_WB': ['LEH', 'WM', 'WB'], 'SY9': 'Y'}

    def put(tag, Rm, Mm, sec=None, N=5):
        log = {}
        if sec:
            b = basket_sec(Rm, Mm, N, sec, start=S0, log=log)
        else:
            b = T.basket(Rm, Mm, N, 'ew', 'Q', 0.001, start=S0, log=log)
        B[tag] = b.pct_change().fillna(0.0); TURN[tag] = b.attrs.get('turn_per_year')
        LOG[tag] = {k: v for k, v in log.items() if k < '2010' or k[5:7] == '12' or k == list(log)[-1]}

    for f, (M, cols) in fams.items():
        for dc, nl in doomcases.items():
            if dc in ('S1_LEH', 'S3_LEH_WM_WB') and f == 'N55_DV126':
                continue
            Rb, Mb = R[cols], M[cols]
            if nl == 'Y':
                Rb, Mb = add_doom(Rb, Mb, [], yearly=True)
            elif nl:
                Rb, Mb = add_doom(Rb, Mb, nl)
            put(f'{f}_T5_{dc}', Rb, Mb)
            if f == 'ALL_DV126' or (f == 'N55_CAP' and dc in ('S0', 'S2_LEH_WM')):
                for cp in (1, 2):
                    if (f == 'N55_CAP' and cp == 1) or dc in ('S1_LEH', 'S3_LEH_WM_WB'):
                        continue
                    put(f'{f}_SEC{cp}_T5_{dc}', Rb, Mb, sec=cp)
    meta['turn_per_year'] = TURN
    return B, LOG, meta, C, A


def main():
    B0, LOG, meta, Cx, Ax = build()
    res = {}; navs = {}
    out = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "meta": meta, "picks": LOG, "res": res,
           "note": "k1203_fairdoom · 이름 = <후보>_<자>[_SEC업종상한]_T5_<망한 종목 대입> · S0 없음 · S1 리먼 · S2 +워싱턴뮤추얼 · S3 +와코비아 · SY9 2008~16 매년 1개 · k1106_exectime3.run c1 · 비용 0.1% · 🎯 NEW = QQQ 코어+흐름 1.0 · 이름 = <후보>_<자>_[TF끄개]_T<N> · 기본은 코어 50% 바구니 · "
                   "_h40/_h60 = 섞는 몫 · _c25 = 비용 0.25% · _s0 = 하루 늦음 · P_ = 💼 판 · N55 = 나스닥 대표 55 · ALL = 미국 전체 대형주 "
                   "· CAP = 종가×지금 주식 수(근사) · DV252/63 = 거래대금 평균(그때 알 수 있던 값) · TF L = 종목이 자기 L일 평균 아래면 그 자리 QQQ "
                   "· 후보는 지금 상장된 것만(생존 편향 — 리먼·워싱턴뮤추얼 등 없음) · 레버리지 없음 · 매수 추천 아님"}
    if TEST:
        out['test'] = True
        out['basket_ann'] = {k: round(float(v.mean()) * 252 * 100, 2) for k, v in B0.items()}
        Path('/tmp').mkdir(exist_ok=True)
        print(json.dumps({k: out[k] for k in ('meta', 'basket_ann')}, ensure_ascii=False)[:3000])
        print(json.dumps(LOG.get('ALL_DV126_SEC2_T5_S2_LEH_WM'), ensure_ascii=False)[:600])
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

    go("NEW")
    for k in B:
        go(k, 0.5, k)
        OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")
    go('P_NEW', base="port")
    for k in ('N55_CAP_T5_S0', 'N55_CAP_T5_S2_LEH_WM', 'ALL_DV126_T5_S0', 'ALL_DV126_T5_S2_LEH_WM', 'ALL_DV126_SEC2_T5_S0', 'ALL_DV126_SEC2_T5_S2_LEH_WM'):
        if k in B:
            go('P_' + k, 0.5, k, base="port")
    for k in ('ALL_DV126_SEC2_T5_S0', 'ALL_DV126_SEC1_T5_S0'):
        if k in B:
            go(k + '_c25', 0.5, k, cost=0.0025); go(k + '_s0', 0.5, k, sh=0); go(k + '_h40', 0.4, k); go(k + '_h60', 0.6, k)
    # 2015/2021 나눔(나스닥100 그때 목록 비교용)
    sp = {}
    for nm, nav in navs.items():
        sp[nm] = {k_: seg(nav, spy, a_, b_) for k_, (a_, b_) in {"is15": ('2015-01-02', '2020-12-31'), "oos21": ('2021-01-01', END)}.items()}
        print(nm, '15~20', sp[nm]['is15']['cagr'], '| 21~', sp[nm]['oos21']['cagr'], sp[nm]['oos21']['mdd'], flush=True)
    out['split15_21'] = sp
    out['spy15_21'] = {k_: seg(spy, spy, a_, b_) for k_, (a_, b_) in {"is15": ('2015-01-02', '2020-12-31'), "oos21": ('2021-01-01', END)}.items()}
    mains = [k for k in B if k.endswith('_S0') or k.endswith('_S2_LEH_WM')]
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")

    # 지금과 비슷한 날(12시와 같은 정의): S&P 3년 수익 +40% 넘음 + 10년 금리가 1년 평균 위 — 하루 전 기준 · 하루 평균 × 252
    try:
        spy3 = Ax['SPY'].pct_change(756, fill_method=None)
        tnx = Cx['^TNX'].ffill()
        like = ((spy3 > 0.40) & (tnx > tnx.rolling(252).mean())).astype(float).shift(1).reindex(idx).fillna(0.0) > 0.5
        sim = {'today_like': bool(like.iloc[-1])}
        for nm in ['NEW'] + mains:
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
