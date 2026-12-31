"""🌙 12/31 킥 밤 연구 #62 🕐 여러 창 평균 국면
질문: 국면 C(200일선) 켜짐/꺼짐(0·1) 대신 여러 길이 이평 신호의 평균(0~1)으로 기본 칸 주식 몫을 계단식으로 바꾸면
      낙폭은 S&P 보다 작게 남으면서 수익 S&P +0.5%p·샤프 지금 킥 위가 되나?
틀 = k1230_brakevote 와 같은 닮은꼴(k1207_dualmom) — 기본 칸 81% + 킥 칸 19% · 「C 200 하나」가 지금 킥
그리드: 창 묶음 4 × 신호 꼴 2(px·C) × 계단/과반 2 = 16 (키 묶음|신호|방식)
고르기: 앞 구간(2008-07~2016) 샤프 1등 · 시험 2017~
비용: 회전 × 0.1% · 판단: 그날 종가 → 다음 날 종가부터 · 매수 추천 아님
출처: Levine·Pedersen 2016 "Which Trend Is Your Friend?" FAJ 72(4) https://doi.org/10.2469/faj.v72.n4.3
결과: market/lab/k1231_multitrend.json
"""
from __future__ import annotations
import datetime as dt, json, os, sys, time, importlib.util
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1])); sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd

TEST = os.environ.get('LABTEST') == '1'
OUT = Path("market/lab/k1231_multitrend.json")
EXTRA = []


def _mod(name, fn):
    spec = importlib.util.spec_from_file_location(name, HERE / fn)
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m


DM = _mod('dm', 'k1207_dualmom.py')
COST = DM.COST
SLEEVE = DM.SLEEVE


def load_etf(tks):
    if TEST:
        rng = np.random.default_rng(7)
        idx = pd.bdate_range('2006-06-01', '2026-12-08')
        R = pd.DataFrame(rng.normal(0.0003, 0.011, (len(idx), len(tks))), index=idx, columns=tks)
        C = (1 + R).cumprod() * 50; O = C * (1 + rng.normal(0, 0.003, C.shape))
        C['BIL'] = (1 + 0.00008) ** np.arange(len(idx)) * 90
        C.loc[C.index < '2007-04-11', 'HYG'] = np.nan
        return O, C
    return DM.load(tks)


def yf_close(sym):
    if TEST:
        rng = np.random.default_rng(abs(hash(sym)) % 1000)
        idx = pd.bdate_range('2006-06-01', '2026-12-08')
        return pd.Series(20 * np.exp(np.cumsum(rng.normal(0, 0.02, len(idx)))), index=idx)
    import yfinance as yf
    s = yf.download(sym, start="2006-06-01", auto_adjust=False, progress=False)["Close"]
    if isinstance(s, pd.DataFrame):
        s = s.iloc[:, 0]
    s.index = pd.to_datetime(s.index).tz_localize(None)
    return s.dropna()


def main():
    t0 = time.time()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    allt = DM.CORE + EXTRA + [t for t in DM.ETF if t not in DM.CORE]
    O1, C1 = load_etf(allt)
    ext = {}
    for sym in ("^TNX", "^VIX", "^VIX3M"):
        try:
            ext[sym] = yf_close(sym)
        except Exception as e:                                # noqa
            print(sym, "실패", e); ext[sym] = None
    idx = C1['SPY'].dropna().index
    idx = idx[idx >= '2007-06-01']
    C1 = C1.reindex(idx).ffill(limit=5); O1 = O1.reindex(idx)
    C1['BIL'] = C1['BIL'].ffill().bfill()
    spy = C1['SPY']
    rb0, tb0 = DM.base_ret(C1[DM.CORE])
    like = (spy / spy.shift(756) - 1 >= 0.30).values
    like_doc = "S&P 3년 +30%↑"
    if ext.get("^TNX") is not None:
        t = ext["^TNX"].reindex(idx).ffill().values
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

    Rk = C1[DM.CORE].pct_change().fillna(0.0)
    R3 = Rk[['SPY', 'QQQ', 'GLD']].values; bil_r = Rk['BIL'].values

    # ── 여러 창 추세 점수 (그날 종가까지) ──
    def one(L, kind):
        m = spy.rolling(L).mean()
        if kind == 'px':
            return (spy > m).values.astype(float)
        ms = spy.rolling(max(L // 4, 10)).mean()
        return ((spy > m) & (ms > m) & (m > m.shift(20))).values.astype(float)

    def score(Ls, kind, mp, scale=1.0):
        f = np.mean([one(int(round(L * scale)), kind) for L in Ls], axis=0)
        if mp == 'maj':
            return (f >= 0.5).astype(float)
        return f

    def c_bad(L=200):
        return one(L, 'C') < 0.5

    def sh(a, lag):
        return np.concatenate([np.repeat(a[:1], lag, axis=0), a[:-lag]], axis=0)

    VOLS = {L: ((0.5 * Rk['SPY'] + 0.5 * Rk['QQQ']).rolling(L).std() * np.sqrt(252)).bfill().values for L in (16, 20, 24)}

    def base_reg(REG, lag=1, cost=COST, band=0.05, lb=20):
        f = np.asarray(REG, float)
        eq = 0.63 + 0.32 * f; gd = 0.11 - 0.06 * f
        sc = np.asarray(DM.hold_band(np.clip(0.18 / VOLS[lb], 0.5, 1.0), band))
        W = np.column_stack([eq * 0.5, eq * 0.5, gd]) * sc[:, None]
        Wc = 1 - W.sum(1)
        Wh = sh(W, lag); Wch = sh(Wc, lag)
        turn = np.r_[0.0, np.abs(np.diff(Wh, axis=0)).sum(1)]
        r = (Wh * R3).sum(1) + Wch * bil_r - turn * cost
        return r, turn

    def ev(r, turn=None, REG=None):
        e = {"is": DM.stats(r[isM]), "oos": DM.stats(r[osM]),
             "like": DM.stats(r[like & osM]) if (like & osM).sum() > 60 else None,
             "y2022": round(float((np.prod(1 + r[yr == 2022]) - 1) * 100), 2),
             "y2020": round(float((np.prod(1 + r[yr == 2020]) - 1) * 100), 2),
             "y2018": round(float((np.prod(1 + r[yr == 2018]) - 1) * 100), 2),
             "y2008h2": round(float((np.prod(1 + r[(idx >= '2008-07-01') & (idx <= '2008-12-31')]) - 1) * 100), 2)}
        if turn is not None:
            e["turn_oos_pct"] = round(float(turn[osM].sum() / yrs_os * 100), 0)
        if REG is not None:
            e["on_oos_pct"] = round(float(REG[osM].mean() * 100), 1)
            e["flips_oos_per_yr"] = round(float(np.abs(np.diff(np.asarray(REG[osM], float))).sum() / yrs_os), 1)
        return e

    def run(REG, lag=1, cost=COST, sleeve=SLEEVE, lb=20):
        rb, tb = base_reg(REG, lag=lag, cost=cost, lb=lb)
        r, tk, trades = DM.sim(C, rb, order, None, brk, osM, sleeve, DM.SLOTS, osM, None)
        turn = (1 - sleeve) * tb; turn = turn.copy(); turn[osM] += tk / osM.sum()
        return r, turn

    res = {}; extra = {}
    rc, tsc, trc = DM.sim(C, rb0, order, None, brk, osM, SLEEVE, DM.SLOTS, osM, None)
    tc = (1 - SLEEVE) * tb0; tc = tc.copy(); tc[osM] += tsc / osM.sum()
    REG0 = ~c_bad(200)
    res["CUR"] = ev(rc, tc, REG0); res["CUR"]["trades"] = len(trc)
    r, turn = run(REG0)
    extra["C_only"] = ev(r, turn, REG0)
    extra["sanity_cur_same"] = abs(extra["C_only"]["oos"]["cagr"] - res["CUR"]["oos"]["cagr"]) < 0.01
    print("CUR", res["CUR"]["oos"], "C_only", extra["C_only"]["oos"], round(time.time() - t0), flush=True)
    SETS = {"S1": (100, 150, 200, 250), "S2": (50, 100, 200), "S3": (150, 200, 250), "S4": (50, 100, 150, 200)}
    for sn, Ls in SETS.items():
        for kind in ("px", "C"):
            for mp in ("step", "maj"):
                key = f"{sn}|{kind}|{mp}"
                REG = score(Ls, kind, mp)
                r, turn = run(REG)
                res[key] = ev(r, turn, REG)
                print(key, res[key]["oos"], res[key]["turn_oos_pct"], res[key]["on_oos_pct"], round(time.time() - t0), flush=True)
    ctrl = {}
    for lab, Ls, kind in (("200일선 하나(px)", (200,), "px"), ("C 100일 하나", (100,), "C"), ("C 250일 하나", (250,), "C")):
        REG = score(Ls, kind, "step"); r, turn = run(REG); ctrl[lab] = ev(r, turn, REG)
    # 판정 날짜 운: C 하나를 하루씩 밀었을 때 vs 고른 점수
    extra["controls"] = ctrl
    so = ev(spy_r)
    cands = [k for k in res if "|" in k]
    pick = max(cands, key=lambda k: res[k]["is"]["sharpe"])
    sn0, kd0, mp0 = pick.split("|"); Ls0 = SETS[sn0]
    shakes = {}
    for lab, sc in (("창 길이 ×0.8", 0.8), ("창 길이 ×1.2", 1.2)):
        REG = score(Ls0, kd0, mp0, scale=sc); r, turn = run(REG)
        e = ev(r, turn, REG); shakes[lab] = {kk: e.get(kk) for kk in ("is", "oos", "like", "y2022", "turn_oos_pct", "on_oos_pct")}
    REGp = score(Ls0, kd0, mp0)
    for lab, kq in (("칸×0.8", dict(sleeve=SLEEVE * 0.8)), ("칸×1.2", dict(sleeve=SLEEVE * 1.2)),
                    ("하루 늦게", dict(lag=2)), ("비용 0.25%", dict(cost=0.0025)), ("변동성 창 16일", dict(lb=16)), ("변동성 창 24일", dict(lb=24))):
        r, turn = run(REGp, **kq)
        e = ev(r, turn, REGp); shakes[lab] = {kk: e.get(kk) for kk in ("is", "oos", "like", "y2022", "turn_oos_pct", "on_oos_pct")}
    co = res["CUR"]["oos"]; po = res[pick]["oos"]; s = so["oos"]

    def ok3(o):
        return bool(o and o["cagr"] - s["cagr"] >= 0.5 and o["mdd"] > s["mdd"] and o["sharpe"] > co["sharpe"])
    shake_core = {k: v for k, v in shakes.items() if k not in ("비용 0.25%",)}
    shake_ok = all(ok3(v["oos"]) for v in shake_core.values())
    verdict = "pass" if (ok3(po) and shake_ok) else ("maybe" if (po["mdd"] > s["mdd"] and (po["sharpe"] >= co["sharpe"] or po["cagr"] >= s["cagr"])) else "reject")
    a_ = pd.Series([res[k]["is"]["sharpe"] for k in cands]); b_ = pd.Series([res[k]["oos"]["sharpe"] for k in cands])
    best_oos = max(cands, key=lambda k: res[k]["oos"]["sharpe"])
    byk = {}
    for grp in list(SETS) + ["px", "C", "step", "maj"]:
        ks = [c for c in cands if grp in c.split("|")]
        byk[grp] = {m: round(float(np.mean([res[c]["oos"][m] for c in ks])), 3) for m in ("cagr", "mdd", "sharpe")}
    lk = idx[like & osM]
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M KST"), "to": str(idx[-1].date()),
         "topic": "#62 여러 창 평균 국면", "is": [DM.IS0, DM.IS1], "oos": [DM.OS0, str(idx[-1].date())],
         "frame": "닮은꼴 틀(k1230 와 같음) — 기본 칸 81% + 킥 칸 19% · 주식 몫 = 63% + 32% × 점수(0~1) · 그날 종가 판단·다음 날 종가부터 · 비용 0.1%",
         "grid": "창 묶음 S1(100·150·200·250) S2(50·100·200) S3(150·200·250) S4(50·100·150·200) × 신호 px(종가>이평)·C(국면 C 꼴) × 계단 step·과반 maj (키 묶음|신호|방식)",
         "limits": "계단이 늘어 회전↑ · 250일선은 2008-06 부터 자료",
         "missing": [t for t in allt if t not in have], "test_mode": TEST,
         "like_doc": like_doc, "like_from": str(lk[0].date()) if len(lk) else None, "like_to": str(lk[-1].date()) if len(lk) else None,
         "spy": so, "pick": pick, "best_oos": best_oos, "res": res, "extra": extra, "by_group": byk,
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
