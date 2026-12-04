"""📈 12/4 16시 — Q12/1-1(✅ 「큰 것 5개」 절반 칸)를 「그때 실제로 공개된 시총 순위」로 다시 시험 (k1204_pittop)
  지금까지 Q12/1-1 은 시총 = 종가 × 지금 주식 수(근사) · 후보 = 지금 살아 있는 나스닥 55 → 생존 편향·근사 흠.
  이번엔 해마다 「그 해 말 실제 세계 시총 10위 안의 미국 기업」(위키백과 연말 표 · 그때 누구나 알던 값)을 다음 해 1년 동안 듦.
  뽑힌 종목(엑슨모빌·GE·AT&T·월마트·P&G·IBM·셰브런·버크셔 등)은 전부 지금도 거래돼 망한 종목 대입이 필요 없음.
  미국 기업이 5개 안 되는 해(2007·2009·2010·2012 말)는 있는 것만 같은 비중(지어내지 않음).
  틀: k1203_fairdoom 과 같음 — k1106_exectime3.run c1 · 🎯 NEW(QQQ 코어 + 월말 흐름 1.0 · TLT) · 💼 판 · 비용 0.1%
→ market/lab/k1204_pittop.json
"""
from __future__ import annotations
import datetime as dt, json, sys, os, importlib.util
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1])); sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd

spec = importlib.util.spec_from_file_location('fd', HERE / 'k1203_fairdoom.py')
F = importlib.util.module_from_spec(spec); spec.loader.exec_module(F)
T = F.T
OUT = Path("market/lab/k1204_pittop.json")
TEST = F.TEST

# 연말 실제 세계 시총 10위 안 미국 기업(순위대로) — en.wikipedia.org/wiki/List_of_public_corporations_by_market_capitalization (12/4 읽음)
PIT = {
    2007: ['XOM', 'GE', 'MSFT', 'T'],
    2008: ['XOM', 'WMT', 'PG', 'MSFT', 'T', 'JNJ', 'GE'],
    2009: ['XOM', 'MSFT', 'WMT', 'AAPL'],
    2010: ['XOM', 'AAPL', 'MSFT'],
    2011: ['XOM', 'AAPL', 'MSFT', 'IBM', 'CVX', 'WMT'],
    2012: ['AAPL', 'XOM', 'WMT', 'MSFT'],
    2013: ['AAPL', 'XOM', 'MSFT', 'GOOGL', 'BRK-B', 'GE', 'JNJ', 'WMT', 'CVX'],
    2014: ['AAPL', 'XOM', 'MSFT', 'BRK-B', 'GOOGL', 'JNJ', 'WFC', 'WMT'],
    2015: ['AAPL', 'GOOGL', 'MSFT', 'XOM', 'BRK-B', 'AMZN', 'GE', 'JNJ', 'WFC', 'JPM'],
    2016: ['AAPL', 'GOOGL', 'MSFT', 'BRK-B', 'XOM', 'AMZN', 'JNJ', 'JPM', 'GE', 'WFC'],
    2017: ['AAPL', 'GOOGL', 'MSFT', 'AMZN', 'META', 'BRK-B', 'JNJ', 'JPM'],
    2018: ['MSFT', 'AAPL', 'AMZN', 'GOOGL', 'BRK-B', 'META', 'JNJ', 'JPM'],
    2019: ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'META', 'BRK-B', 'JPM', 'V'],
    2020: ['AAPL', 'MSFT', 'AMZN', 'GOOGL', 'META', 'TSLA', 'BRK-B'],
    2021: ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'META', 'NVDA', 'BRK-B'],
    2022: ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'BRK-B', 'UNH', 'JNJ', 'XOM', 'V'],
    2023: ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA', 'META', 'TSLA', 'BRK-B', 'LLY'],
    2024: ['AAPL', 'NVDA', 'MSFT', 'GOOGL', 'AMZN', 'META', 'TSLA', 'AVGO', 'BRK-B'],
    2025: ['NVDA', 'AAPL', 'GOOGL', 'MSFT', 'AMZN', 'META', 'AVGO', 'TSLA', 'BRK-B'],
}
for t in ('IBM',):
    if t not in F.ALL:
        F.ALL.append(t)


def basket_pit(R, N, freq='Y', cost=0.001, start='2008-06-02', excl=(), log=None):
    """해마다 첫 거래일(시작일 포함)에 「지난해 말 목록」 앞 N개 같은 비중 · freq='Q' 면 분기마다 같은 이름 다시 같은 비중"""
    R = R.loc[start:]; idx = R.index; cols = list(R.columns)
    Rz = np.nan_to_num(R.values); ok = ~np.isnan(R.values)
    flags = T.reb_flags(idx, freq); flags[0] = True
    yflag = np.r_[True, idx.year[1:] != idx.year[:-1]]   # 새해 첫 거래일 = 지난해 말 순위가 공개된 뒤
    w = np.zeros(len(cols)); nav = np.ones(len(idx)); v = 1.0; turn = 0.0
    for i in range(len(idx)):
        if i > 0:
            pr = float(w @ Rz[i]); v *= (1 + pr)
            if w.sum() > 0:
                w = w * (1 + Rz[i]) / (1 + pr)
        if flags[i] or yflag[i]:
            y = idx[i].year - 1
            lst = [t for t in PIT.get(y, PIT[max(k for k in PIT if k <= y)]) if t not in excl][:N]
            sel = [cols.index(t) for t in lst if t in cols and (ok[i, cols.index(t)] or ok[min(i + 1, len(idx) - 1), cols.index(t)])]
            tgt = np.zeros(len(cols))
            if sel:
                tgt[sel] = 1.0 / len(sel)
            d = float(np.abs(tgt - w).sum())
            if i > 0:
                turn += d
            v *= (1 - cost * d); w = tgt
            if log is not None:
                log[str(idx[i].date())] = [cols[j] for j in sel]
        nav[i] = v
    s = pd.Series(nav, index=idx)
    s.attrs['turn_per_year'] = round(turn / max(1e-9, (idx[-1] - idx[0]).days / 365.25) * 100, 0)
    return s


def build():
    C, A, V, sh, src = F.load_all()
    pitn = sorted({t for v in PIT.values() for t in v})
    names_all = [t for t in F.ALL if t in A.columns and A[t].notna().sum() > 250]
    R = A[names_all].pct_change(fill_method=None)
    capn = [t for t in names_all if t in sh]
    if 'GOOGL' in sh:
        sh = dict(sh); sh['GOOGL'] = sh['GOOGL'] / 2.0   # k1201_topcap2 와 같은 바로잡기
    CAP = C[capn] * pd.Series({t: sh[t] for t in capn})
    n55c = [t for t in F.N55 if t in capn]
    S0 = '2008-06-02'
    meta = {'pit_missing': [t for t in pitn if t not in names_all], 'n55_cap': len(n55c)}
    B, LOG, TURN = {}, {}, {}

    def put(tag, b, log):
        B[tag] = b.pct_change().fillna(0.0); TURN[tag] = b.attrs.get('turn_per_year')
        if log is not None:
            LOG[tag] = log

    Rp = R[[t for t in pitn if t in names_all]]
    for N in (3, 4, 5, 7, 10):
        for fq in ('Y', 'Q'):
            lg = {} if (N == 5) else None
            put(f'PIT_T{N}_{fq}', basket_pit(Rp, N, fq, start=S0, log=lg), lg)
    for x in ('NVDA', 'AAPL', 'XOM', 'MSFT'):
        put(f'PIT_T5_Q_no{x}', basket_pit(Rp, 5, 'Q', start=S0, excl=(x,)), None)
    # 비교: Q12/1-1 그대로(시총 근사 · 나스닥 55 · 분기) + 연 1회 판
    lg = {}
    put('N55_CAP_T5_Q', T.basket(R[n55c], CAP[n55c], 5, 'ew', 'Q', 0.001, start=S0, log=lg), None)
    put('N55_CAP_T5_Y', T.basket(R[n55c], CAP[n55c], 5, 'ew', 'Y', 0.001, start=S0), None)
    LOG['N55_CAP_T5_Q'] = {k: v for k, v in lg.items() if k[5:7] in ('01', '12') or k < '2009'}
    meta['turn_per_year'] = TURN
    return B, LOG, meta, C, A


def main():
    B0, LOG, meta, Cx, Ax = build()
    res = {}; navs = {}
    out = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "meta": meta, "picks": LOG, "res": res,
           "pit_src": "https://en.wikipedia.org/wiki/List_of_public_corporations_by_market_capitalization (연말 세계 10위 표 중 미국)",
           "note": "k1204_pittop · PIT_T<N>_<Y|Q> = 지난해 말 실제 세계 시총 10위 안 미국 기업 앞 N개 같은 비중(모자라면 있는 것만) · Y 연 1회 · Q 분기마다 같은 이름 다시 맞춤 · "
                   "N55_CAP = Q12/1-1(종가×지금 주식 수 · 나스닥 55 · 알파벳 ÷2) · 기본 = 🎯 NEW 코어 50% 바구니 · _h40/_h60 섞는 몫 · _c25 비용 0.25% · _s0 하루 늦음 · P_ 💼 판 · 레버리지 없음 · 매수 추천 아님"}
    if TEST:
        out['basket_ann'] = {k: round(float(v.mean()) * 252 * 100, 2) for k, v in B0.items()}
        print(json.dumps({k: out[k] for k in ('meta', 'basket_ann')}, ensure_ascii=False)[:3000])
        print(json.dumps(LOG.get('PIT_T5_Q'), ensure_ascii=False)[:900])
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

    def go(nm, w=0.0, bk=None, base="conc", f=1.0, sh=1, K=5, cost=0.001, t_mul=1.0):
        try:
            t0, fl0, G, Rd = TG[base]
            sc = (t0 * t_mul / (rQ.rolling(20).std() * F.A_)).clip(upper=1.0, lower=fl0).fillna(1.0)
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
        OUT.parent.mkdir(parents=True, exist_ok=True)
        OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")
    # 바구니 혼자(틀 없이) 연수익 참고
    out['basket_alone'] = {k: {kk: seg((1 + v.reindex(idx).fillna(0)).cumprod(), spy, a, b) for kk, (a, b) in {"is": (START, IS_END), "oos": (OOS_START, END)}.items()} for k, v in B.items() if k in ('PIT_T5_Q', 'PIT_T5_Y', 'N55_CAP_T5_Q')}
    go('P_NEW', base="port")
    for k in ('PIT_T5_Q', 'PIT_T5_Y', 'N55_CAP_T5_Q'):
        go('P_' + k, 0.5, k, base="port")
    k = 'PIT_T5_Q'
    go(k + '_c25', 0.5, k, cost=0.0025); go('NEW_c25', cost=0.0025)
    go(k + '_s0', 0.5, k, sh=0); go('NEW_s0', sh=0)
    for wv in (0.4, 0.6, 0.33, 0.75):
        go(f'{k}_h{int(wv*100)}', wv, k)
    go(k + '_t08', 0.5, k, t_mul=0.8); go(k + '_t12', 0.5, k, t_mul=1.2)
    for kk in ('PIT_T4_Q', 'PIT_T7_Q'):
        go(kk + '_h60', 0.6, kk)
    out['yr_diff_vs_NEW'] = {nm: {y: round(v - res['NEW']['yr'].get(y, 0), 1) for y, v in res[nm]['yr'].items()} for nm in ('PIT_T5_Q', 'PIT_T5_Y', 'N55_CAP_T5_Q') if 'yr' in res.get(nm, {})}
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")
    try:
        spy3 = Ax['SPY'].pct_change(756, fill_method=None)
        tnx = Cx['^TNX'].ffill()
        like = ((spy3 > 0.40) & (tnx > tnx.rolling(252).mean())).astype(float).shift(1).reindex(idx).fillna(0.0) > 0.5
        sim = {'today_like': bool(like.iloc[-1])}
        for nm in ('NEW', 'PIT_T5_Q', 'PIT_T5_Y', 'N55_CAP_T5_Q'):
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
