"""📈 12/2 16시 — Q12/2-1(거래대금 126일 상위 5 절반 칸)의 생존 편향 크기 재기 (k1202_survive)
  ① 망한 종목 대입(스트레스): 후보 목록에 없는 2008~09 파산·헐값 종목(리먼·워싱턴뮤추얼·와코비아·옛 GM 등)이
     「상위 5 안에 들었다면」 — 가짜 종목이 5번째 자리를 빼앗고 실제 망한 날 −100% · 앞 구간이 얼마나 줄어드나
     + 매년 1번씩 망한 종목이 섞이는 극단(9번)
  ② 그때 목록으로 고르기: 나스닥100 「그때 구성 종목」(nasdaq_100_ticker_history · 2015~) 안에서 거래대금 126일 상위 5
     → 지금 고른 152개 목록(사후 지식)과 같은 기간(2015~20 / 2021~) 비교
  (아래는 12시 원본 설명)
📈 12/1 16시 — Q12/1-1(「그때 큰 것 5개」 절반 칸)의 남은 약점 셋을 직접 찌르는 실험 + 새 처방 둘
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

OUT = Path("market/lab/k1202_survive.json")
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

    for t in []:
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
    M = DVd.rolling(126, min_periods=100).mean()
    S0 = '2008-06-02'
    meta = {'n_all': len(names_all), 'missing': [t for t in ALL if t not in names_all], 'doom': DOOM}
    B, LOG, TURN = {}, {}, {}

    def put(tag, Rm, Mm, N=5, cost=0.001, keep_all=False):
        log = {}
        b = T.basket(Rm, Mm, N, 'ew', 'Q', cost, start=S0, log=log)
        B[tag] = b.pct_change().fillna(0.0); TURN[tag] = b.attrs.get('turn_per_year')
        LOG[tag] = log if keep_all else {k: v for k, v in log.items() if k < '2010' or k == list(log)[-1]}

    put('ALL_DV126_T5', R, M)
    for cs, nl in CASES.items():
        Rx, Mx = add_doom(R, M, nl)
        put('ALL_DV126_T5_' + cs, Rx, Mx)
    Rx, Mx = add_doom(R, M, [], yearly=True)
    put('ALL_DV126_T5_SY9', Rx, Mx)
    # 진짜 자료로: 패니메이·프레디맥(장외 기호 FNMA·FMCC) 을 후보에 넣었을 때
    if not TEST:
        try:
            import yfinance as yf
            g = yf.download(['FNMA', 'FMCC'], start='2006-01-01', auto_adjust=False, progress=False, threads=True)
            gc = g['Close'].copy(); ga = g['Adj Close'].copy(); gv = g['Volume'].copy()
            for X in (gc, ga, gv):
                X.index = pd.to_datetime(X.index).tz_localize(None)
            okg = [t for t in ['FNMA', 'FMCC'] if t in ga.columns and ga[t].notna().sum() > 250]
            meta['gse_first'] = {t: str(ga[t].dropna().index[0].date()) for t in okg}
            if okg:
                Rg = pd.concat([R, ga[okg].reindex(R.index).pct_change(fill_method=None)], axis=1)
                Mg = pd.concat([M, (gc[okg] * gv[okg]).reindex(R.index).rolling(126, min_periods=100).mean()], axis=1)
                put('ALL_GSE_DV126_T5', Rg, Mg)
        except Exception as e:
            meta['gse_err'] = str(e)[:200]
    # ② 그때 나스닥100 구성 종목
    mem, err = (None, 'TEST') if TEST else ndx_members(R.index)
    meta['ndx_err'] = err
    if mem:
        uni = sorted(set().union(*mem.values()))
        meta['ndx_months'] = [f'{min(mem)}', f'{max(mem)}']; meta['ndx_union'] = len(uni)
        import yfinance as yf
        need = [t for t in uni]
        d2 = yf.download(need, start='2013-06-01', auto_adjust=False, progress=False, threads=True)
        c2 = d2['Close'].copy(); a2 = d2['Adj Close'].copy(); v2 = d2['Volume'].copy()
        for X in (c2, a2, v2):
            X.index = pd.to_datetime(X.index).tz_localize(None)
        got = [t for t in need if t in a2.columns and a2[t].notna().sum() > 60]
        meta['ndx_no_price'] = [t for t in need if t not in got]
        a2 = a2[got].reindex(R.index); c2 = c2[got].reindex(R.index); v2 = v2[got].reindex(R.index)
        R2 = a2.pct_change(fill_method=None)
        M2 = (c2 * v2).rolling(126, min_periods=100).mean()
        mask = pd.DataFrame(False, index=R.index, columns=got)
        for (y, mo), s in mem.items():
            rows = (R.index.year == y) & (R.index.month == mo)
            cols = [t for t in got if t in s]
            if cols:
                mask.loc[rows, cols] = True
        # 그때 목록인데 가격이 없는 종목이 「거래대금 상위 5」였을 가능성: 아래 meta 에 그 이름들 — 대형주가 아니면 영향 없음
        M2p = M2.where(mask.shift(1).fillna(False).astype(bool))
        for L in (100, 126, 151):
            Mx = (c2 * v2).rolling(L, min_periods=int(L * 0.8)).mean().where(mask.shift(1).fillna(False).astype(bool))
            put(f'NDXPIT_DV{L}_T5', R2, Mx, keep_all=(L == 126))
        put('NDXPIT_DV126_T4', R2, M2p, N=4); put('NDXPIT_DV126_T6', R2, M2p, N=6)
        # 같은 기호들인데 「지금 목록」 처럼 구성 여부를 안 따진 판(그때 목록 효과만 떼어 보기)
        put('NDXUNION_DV126_T5', R2, M2)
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

    go("NEW")
    for k in B:
        go(k, 0.5, k)
        OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")
    go('P_NEW', base="port"); go('P_ALL_DV126_T5', 0.5, 'ALL_DV126_T5', base="port")
    if 'ALL_DV126_T5_S2_LEH_WM' in B:
        go('P_ALL_DV126_T5_S2_LEH_WM', 0.5, 'ALL_DV126_T5_S2_LEH_WM', base="port")
    if 'NDXPIT_DV126_T5' in B:
        go('NDXPIT_DV126_T5_h100', 1.0, 'NDXPIT_DV126_T5'); go('NDXPIT_DV126_T5_c25', 0.5, 'NDXPIT_DV126_T5', cost=0.0025)
        go('NDXPIT_DV126_T5_s0', 0.5, 'NDXPIT_DV126_T5', sh=0)
    # 2015/2021 나눔(나스닥100 그때 목록 비교용)
    sp = {}
    for nm, nav in navs.items():
        sp[nm] = {k_: seg(nav, spy, a_, b_) for k_, (a_, b_) in {"is15": ('2015-01-02', '2020-12-31'), "oos21": ('2021-01-01', END)}.items()}
        print(nm, '15~20', sp[nm]['is15']['cagr'], '| 21~', sp[nm]['oos21']['cagr'], sp[nm]['oos21']['mdd'], flush=True)
    out['split15_21'] = sp
    out['spy15_21'] = {k_: seg(spy, spy, a_, b_) for k_, (a_, b_) in {"is15": ('2015-01-02', '2020-12-31'), "oos21": ('2021-01-01', END)}.items()}
    mains = [k for k in B if k in ('ALL_DV126_T5', 'NDXPIT_DV126_T5', 'NDXUNION_DV126_T5', 'ALL_DV126_T5_S2_LEH_WM')]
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
