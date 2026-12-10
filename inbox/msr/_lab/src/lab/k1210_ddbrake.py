"""🌙 12/10 킥 밤 연구 #47 🪂 낙폭 브레이크 (CPPI·Grossman-Zhou 식)
질문: 기본 칸 주식 몫(SPY·QQQ)을 「기본 칸 자기 고점 대비 낙폭」에 비례해 줄이면 S&P 를 안전하게 이기나?
틀 = k1207_dualmom 닮은꼴(기본 칸 81% 국면 C·변동성 18% + 킥 ETF 돌파 칸 19%·E24·252일·자리 5·빈 자리 = 기본 칸).
기본 칸만 바꿈: 어제 종가까지 기본 칸 NAV 의 낙폭 dd(고점 = 전체 또는 최근 pw일) → 주식 배수 m = clip(k·(L+dd)/L, flo, 1),
m 은 5%p 넘게 바뀔 때만 따라감 · 남는 몫 BIL.
그리드: L 10·15·20% × k 1·2·4 × flo 0·0.3 × 고점 all/252일 = 36
판단: 그날 종가 → 다음 날 종가부터 · 비용 0.1% · 2008-07~2016 샤프로 고르고 2017~ 시험 · 레버리지 없음 · 매수 추천 아님
출처: Grossman·Zhou 1993 Mathematical Finance 3(3) https://doi.org/10.1111/j.1467-9965.1993.tb00044.x
결과: market/lab/k1210_ddbrake.json
"""
from __future__ import annotations
import datetime as dt, json, os, sys, time, importlib.util
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1])); sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd

TEST = os.environ.get('LABTEST') == '1'
OUT = Path("market/lab/k1210_ddbrake.json")


def _mod(name, fn):
    spec = importlib.util.spec_from_file_location(name, HERE / fn)
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m


DM = _mod('dm', 'k1207_dualmom.py')
COST = DM.COST
SLEEVE = DM.SLEEVE
EXTRA = []


def load_etf(tks):
    if TEST:
        rng = np.random.default_rng(7)
        idx = pd.bdate_range('2006-06-01', '2026-12-08')
        R = pd.DataFrame(rng.normal(0.0004, 0.012, (len(idx), len(tks))), index=idx, columns=tks)
        C = (1 + R).cumprod() * 50; O = C * (1 + rng.normal(0, 0.003, C.shape))
        C['BIL'] = (1 + 0.00008) ** np.arange(len(idx)) * 90
        return O, C
    return DM.load(tks)


def dd_path(W0, RR, bil_r, L, k, flo, pw, lag=1, cost=COST, band=0.05, eq=(0, 1)):
    """W0: 날짜×[SPY,QQQ,GLD] 그날 종가에 정한 비중(브레이크 전). 낙폭 브레이크를 길 따라 돌림.
    → (하루 수익, 회전, 배수 m(정한 날 기준))"""
    n = len(RR); eq = list(eq)
    Wd = np.zeros_like(W0); mh = np.ones(n)
    Wu = np.zeros_like(W0); r = np.zeros(n); turn = np.zeros(n)
    navs = np.ones(n); nav = 1.0; m_cur = 1.0
    for t in range(n):
        if t >= lag:
            Wu[t] = Wd[t - lag]
        else:
            Wu[t] = W0[0]
        cash = 1 - Wu[t].sum()
        tr = np.abs(Wu[t] - Wu[t - 1]).sum() if t > 0 else 0.0
        turn[t] = tr
        r[t] = float((Wu[t] * RR[t]).sum() + cash * bil_r[t] - tr * cost)
        nav *= (1 + r[t]); navs[t] = nav
        pk = navs[:t + 1].max() if pw is None else navs[max(0, t - pw + 1):t + 1].max()
        dd = nav / pk - 1
        m_new = min(1.0, max(flo, k * (L + dd) / L))
        if abs(m_new - m_cur) > band or (m_new == 1.0 and m_cur < 1.0) or (m_new == flo and m_cur > flo):
            m_cur = m_new
        mh[t] = m_cur
        w = W0[t].copy(); w[eq] *= m_cur
        Wd[t] = w
    return r, turn, mh


def main():
    t0 = time.time()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    allt = DM.CORE + [t for t in DM.ETF if t not in DM.CORE] + EXTRA
    O1, C1 = load_etf(allt)
    tn = None
    if not TEST:
        try:
            import yfinance as yf
            tn = yf.download("^TNX", start="2006-06-01", auto_adjust=False, progress=False)["Close"]
            if isinstance(tn, pd.DataFrame):
                tn = tn.iloc[:, 0]
            tn.index = pd.to_datetime(tn.index).tz_localize(None)
        except Exception as e:                                # noqa
            print("TNX 실패", e); tn = None
    idx = C1['SPY'].dropna().index
    idx = idx[idx >= '2007-06-01']
    C1 = C1.reindex(idx).ffill(limit=5); O1 = O1.reindex(idx)
    C1['BIL'] = C1['BIL'].ffill().bfill()
    spy = C1['SPY']
    Rc = C1[DM.CORE].pct_change().fillna(0.0)
    rb0, tb0 = DM.base_ret(C1[DM.CORE])
    # 기본 칸 비중 재현(DM.base_ret 과 같은 식)
    m200 = spy.rolling(200).mean(); m50 = spy.rolling(50).mean()
    reg = ((spy > m200) & (m50 > m200) & (m200 > m200.shift(20))).values
    v = (0.5 * Rc['SPY'] + 0.5 * Rc['QQQ']).rolling(20).std() * np.sqrt(252)
    sc = DM.hold_band(np.clip(0.18 / v.bfill().values, 0.5, 1.0))
    on = np.array([0.475, 0.475, 0.05]); off = np.array([0.315, 0.315, 0.11])
    W0 = np.where(reg[:, None], on[None, :], off[None, :]) * sc[:, None]
    like = (spy / spy.shift(756) - 1 >= 0.30).values
    like_doc = "S&P 3년 +30%↑"
    if tn is not None:
        t = tn.reindex(idx).ffill().values
        like = like & (t >= 4.0); like_doc += " · 미 10년 금리 4%↑"
    like = np.nan_to_num(like, nan=0).astype(bool)
    isM = (idx >= DM.IS0) & (idx <= DM.IS1); osM = idx >= DM.OS0
    yrs_os = osM.sum() / 252
    have = set(C1.columns)
    cols = [t for t in DM.ETF if t in have]
    C = C1[cols]
    win = 252
    brk = (C >= C.rolling(win, min_periods=int(win * 0.8)).max()) & (C.shift(1) < C.shift(1).rolling(win, min_periods=int(win * 0.8)).max())
    order = C.pct_change(63).sub(spy.pct_change(63), axis=0)
    spy_r = spy.pct_change().fillna(0).values
    yr = idx.year
    RR = Rc[['SPY', 'QQQ', 'GLD']].values; bil_r = Rc['BIL'].values

    def ev(r, turn=None):
        e = {"is": DM.stats(r[isM]), "oos": DM.stats(r[osM]),
             "like": DM.stats(r[like & osM]) if (like & osM).sum() > 60 else None,
             "y2022": round(float((np.prod(1 + r[yr == 2022]) - 1) * 100), 2),
             "y2020": round(float((np.prod(1 + r[yr == 2020]) - 1) * 100), 2),
             "y2018": round(float((np.prod(1 + r[yr == 2018]) - 1) * 100), 2),
             "y2008h2": round(float((np.prod(1 + r[(idx >= '2008-07-01') & (idx <= '2008-12-31')]) - 1) * 100), 2)}
        if turn is not None:
            e["turn_oos_pct"] = round(float(turn[osM].sum() / yrs_os * 100), 0)
        return e

    def run(L, k, flo, pw, lag=1, cost=COST, sleeve=SLEEVE):
        rb, tb, mh = dd_path(W0, RR, bil_r, L, k, flo, pw, lag, cost)
        r, ts, trades = DM.sim(C, rb, order, None, brk, osM, sleeve, DM.SLOTS, osM, None)
        turn = (1 - sleeve) * tb; turn = turn.copy(); turn[osM] += ts / osM.sum()
        return r, turn, mh

    res = {}; extra = {}
    rc, tsc, trc = DM.sim(C, rb0, order, None, brk, osM, SLEEVE, DM.SLOTS, osM, None)
    tc = (1 - SLEEVE) * tb0; tc = tc.copy(); tc[osM] += tsc / osM.sum()
    res["CUR"] = ev(rc, tc); res["CUR"]["trades"] = len(trc)
    extra["BASE_ONLY"] = ev(rb0, tb0)
    # 참고: S&P 혼자(100%)에 낙폭 브레이크 L15·k2·flo0·252일
    rS, tS, _ = dd_path(np.c_[np.ones(len(idx)), np.zeros(len(idx)), np.zeros(len(idx))], RR, bil_r, 0.15, 2.0, 0.0, 252, eq=(0,))
    extra["SPY_dd15k2"] = ev(rS, tS)
    print("CUR", res["CUR"]["oos"], round(time.time() - t0), flush=True)
    PW = {"all": None, "252": 252}
    for L in (0.10, 0.15, 0.20):
        for kk in (1.0, 2.0, 4.0):
            for flo in (0.0, 0.3):
                for pwk in ("all", "252"):
                    key = f"{L}|{kk}|{flo}|{pwk}"
                    r, turn, mh = run(L, kk, flo, PW[pwk])
                    res[key] = ev(r, turn)
                    res[key]["m_avg_oos"] = round(float(mh[osM].mean()), 3)
                    res[key]["m_lt1_oos_pct"] = round(float((mh[osM] < 0.999).mean() * 100), 1)
                    print(key, res[key]["oos"], round(time.time() - t0), flush=True)
    so = ev(spy_r)
    cands = [k for k in res if "|" in k]
    pick = max(cands, key=lambda k: res[k]["is"]["sharpe"])
    L, kk, flo, pwk = pick.split("|"); L = float(L); kk = float(kk); flo = float(flo); pw = PW[pwk]
    shakes = {}
    pw_s = [("고점 200일", 200), ("고점 300일", 300)] if pw else [("고점 1000일", 1000), ("고점 252일", 252)]
    for lab, kw in ((f"L {L * 0.8:.2f}", dict(L=L * 0.8)), (f"L {L * 1.2:.2f}", dict(L=L * 1.2)),
                    (f"k {kk * 0.8:.1f}", dict(k=kk * 0.8)), (f"k {kk * 1.2:.1f}", dict(k=kk * 1.2)),
                    ("flo " + (f"{flo * 0.8:.2f}" if flo else "0.06"), dict(flo=flo * 0.8 if flo else 0.06)),
                    ("flo " + (f"{flo * 1.2:.2f}" if flo else "0.0→0.1"), dict(flo=flo * 1.2 if flo else 0.1)),
                    (pw_s[0][0], dict(pw=pw_s[0][1])), (pw_s[1][0], dict(pw=pw_s[1][1])),
                    ("칸×0.8", dict(sleeve=SLEEVE * 0.8)), ("칸×1.2", dict(sleeve=SLEEVE * 1.2)),
                    ("하루 늦게", dict(lag=2)), ("비용 0.25%", dict(cost=0.0025))):
        a = dict(L=L, k=kk, flo=flo, pw=pw); a.update(kw)
        r, turn, _ = run(a.pop('L'), a.pop('k'), a.pop('flo'), a.pop('pw'), **a)
        e = ev(r, turn); shakes[lab] = {"oos": e["oos"], "like": e["like"], "turn_oos_pct": e.get("turn_oos_pct")}
    co = res["CUR"]["oos"]; po = res[pick]["oos"]; s = so["oos"]

    def ok3(o):
        return bool(o and o["cagr"] - s["cagr"] >= 0.5 and o["mdd"] > s["mdd"] and o["sharpe"] > co["sharpe"])
    shake_core = {k: v for k, v in shakes.items() if k not in ("비용 0.25%",)}
    shake_ok = all(ok3(v["oos"]) for v in shake_core.values())
    verdict = "pass" if (ok3(po) and shake_ok) else ("maybe" if (po["mdd"] > s["mdd"] and (po["sharpe"] >= co["sharpe"] or po["cagr"] >= s["cagr"])) else "reject")
    a_ = pd.Series([res[k]["is"]["sharpe"] for k in cands]); b_ = pd.Series([res[k]["oos"]["sharpe"] for k in cands])
    best_oos = max(cands, key=lambda k: res[k]["oos"]["sharpe"])
    lk = idx[like & osM]
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M KST"), "to": str(idx[-1].date()),
         "topic": "#47 낙폭 브레이크(CPPI·Grossman-Zhou)", "is": [DM.IS0, DM.IS1], "oos": [DM.OS0, str(idx[-1].date())],
         "frame": "닮은꼴 틀(k1207_dualmom 과 같음) — 기본 칸 81% 국면 C·변동성 18% + 킥 칸 19% · 기본 칸(빈 자리 포함)만 바꿈 · 그날 종가 판단·다음 날 종가부터 · 비용 0.1%",
         "grid": "L 10·15·20% × k 1·2·4 × flo 0·0.3 × 고점 all/252일 = 36 (키 L|k|flo|pw)",
         "limits": "낙폭은 기본 칸 자기 NAV 기준(킥 칸 제외) · 2007-06 부터 길을 이어 돌림(2008 낙폭이 2017 시험 시작에도 이어질 수 있음, all 고점이면 특히) · 12/7 듀얼 모멘텀 줄에는 안 얹음(지금 틀에만)",
         "missing": [t for t in allt if t not in have], "test_mode": TEST,
         "like_doc": like_doc, "like_from": str(lk[0].date()) if len(lk) else None, "like_to": str(lk[-1].date()) if len(lk) else None,
         "spy": so, "pick": pick, "best_oos": best_oos, "res": res, "extra": extra,
         "shakes": shakes, "shake_ok": shake_ok,
         "n_beat_sharpe": sum(1 for k in cands if res[k]["oos"]["sharpe"] > co["sharpe"]),
         "n_beat_spy_cagr05": sum(1 for k in cands if res[k]["oos"]["cagr"] - s["cagr"] >= 0.5),
         "n_mdd_ok": sum(1 for k in cands if res[k]["oos"]["mdd"] > s["mdd"]),
         "n_all3": sum(1 for k in cands if ok3(res[k]["oos"])), "verdict": verdict,
         "rank_corr_is_oos": round(float(a_.rank().corr(b_.rank())), 2), "secs": round(time.time() - t0)}
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1)
    print("S&P", s, "| 지금", co, "| 고른", pick, po, "|", verdict, "shake_ok", shake_ok, "secs", R["secs"])


if __name__ == "__main__":
    main()
