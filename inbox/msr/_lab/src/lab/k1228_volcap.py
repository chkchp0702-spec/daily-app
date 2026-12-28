"""🌙 12/28 킥 밤 연구 #59 🎚️ 변동성 배율 위 한도 풀기
질문: 기본 칸 「목표 18% ÷ 실현 변동성」 배율의 위 한도 1.0 을 1.1·1.2·1.35·1.5 로 풀면(조용할 때만 100% 넘게,
      빌린 몫 BIL+0.5%) 낙폭은 S&P 보다 작게 남으면서 수익 S&P +0.5%p·샤프 지금 킥 위가 되나? 늘 vs 국면 C 때만.
틀 = k1224_lev 와 같은 닮은꼴(k1207_dualmom) — 기본 칸 81% + 킥 칸 19% · 「한도 1.0·20일」이 지금 킥
그리드: cap 1.1·1.2·1.35·1.5 × when always·C × 변동성 창 20·40일 = 16 (키 cap|when|lb)
비용: 회전 × 0.1% · 빌린 몫(비중 합 − 1 > 0)에 BIL+0.5%(연)
판단: 그날 종가 → 다음 날 종가부터 · 2008-07~2016 샤프로 고르고 2017~ 시험 · 매수 추천 아님
출처: Moreira·Muir 2017 "Volatility-Managed Portfolios" JF 72(4) https://doi.org/10.1111/jofi.12513
결과: market/lab/k1228_volcap.json
"""
from __future__ import annotations
import datetime as dt, json, os, sys, time, importlib.util
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1])); sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd

TEST = os.environ.get('LABTEST') == '1'
OUT = Path("market/lab/k1228_volcap.json")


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
        return O, C
    return DM.load(tks)


def yf_close(sym):
    import yfinance as yf
    s = yf.download(sym, start="2006-06-01", auto_adjust=False, progress=False)["Close"]
    if isinstance(s, pd.DataFrame):
        s = s.iloc[:, 0]
    s.index = pd.to_datetime(s.index).tz_localize(None)
    return s.dropna()


def main():
    t0 = time.time()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    allt = DM.CORE + [t for t in DM.ETF if t not in DM.CORE] 
    O1, C1 = load_etf(allt)
    tn = None
    if not TEST:
        try:
            tn = yf_close("^TNX")
        except Exception as e:                                # noqa
            print("TNX 실패", e); tn = None
    idx = C1['SPY'].dropna().index
    idx = idx[idx >= '2007-06-01']
    C1 = C1.reindex(idx).ffill(limit=5); O1 = O1.reindex(idx)
    C1['BIL'] = C1['BIL'].ffill().bfill()
    spy = C1['SPY']
    rb0, tb0 = DM.base_ret(C1[DM.CORE])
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

    # 기본 칸 (k1222 base_x 와 같은 계산 — 반반·금 5%·목표 18% 가 지금 킥)
    Rk = C1[DM.CORE].pct_change().fillna(0.0)
    m200 = spy.rolling(200).mean(); m50 = spy.rolling(50).mean()
    REG = ((spy > m200) & (m50 > m200) & (m200 > m200.shift(20))).values
    VOL = ((0.5 * Rk['SPY'] + 0.5 * Rk['QQQ']).rolling(20).std() * np.sqrt(252)).bfill().values
    R3 = Rk[['SPY', 'QQQ', 'GLD']].values; bil_r = Rk['BIL'].values

    def sh(a, lag):
        return np.concatenate([np.repeat(a[:1], lag, axis=0), a[:-lag]], axis=0)

    VOLS = {L: ((0.5 * Rk['SPY'] + 0.5 * Rk['QQQ']).rolling(L).std() * np.sqrt(252)).bfill().values for L in (16, 20, 24, 32, 40, 48)}

    def base_x(lag=1, cost=COST, band=0.05, cap=1.0, when='C', lb=20, target=0.18, spread=0.005):
        eq = np.where(REG, 0.95, 0.63); gd = np.where(REG, 0.05, 0.11)
        V = VOLS[lb]
        hi = np.full(len(idx), cap) if when == 'always' else np.where(REG, cap, 1.0)
        raw = np.clip(target / V, 0.5, None)
        sc = DM.hold_band(np.minimum(raw, hi), band)
        W = np.column_stack([eq * 0.5, eq * 0.5, gd]) * np.asarray(sc)[:, None]
        Wc = 1 - W.sum(1)
        Wh = sh(W, lag); Wch = sh(Wc, lag)
        turn = np.r_[0.0, np.abs(np.diff(Wh, axis=0)).sum(1)]
        r = (Wh * R3).sum(1) + Wch * bil_r + np.minimum(Wch, 0) * spread / 252 - turn * cost
        return r, turn, Wh.sum(1)

    REGL = sh(REG.astype(float), 1).astype(bool)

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

    def run(cap=1.0, when='C', lb=20, lag=1, cost=COST, sleeve=SLEEVE, spread=0.005, target=0.18):
        rb, tb, ex = base_x(lag=lag, cost=cost, cap=cap, when=when, lb=lb, target=target, spread=spread)
        r, tk, trades = DM.sim(C, rb, order, None, brk, osM, sleeve, DM.SLOTS, osM, None)
        turn = (1 - sleeve) * tb; turn = turn.copy(); turn[osM] += tk / osM.sum()
        return r, turn, ex

    res = {}; extra = {}
    rc, tsc, trc = DM.sim(C, rb0, order, None, brk, osM, SLEEVE, DM.SLOTS, osM, None)
    tc = (1 - SLEEVE) * tb0; tc = tc.copy(); tc[osM] += tsc / osM.sum()
    res["CUR"] = ev(rc, tc); res["CUR"]["trades"] = len(trc)
    r, turn, _ = run(cap=1.0)
    extra["CAP1"] = ev(r, turn)
    extra["sanity_cur_same"] = abs(extra["CAP1"]["oos"]["cagr"] - res["CUR"]["oos"]["cagr"]) < 0.01
    extra["reg_on_oos_pct"] = round(float(REGL[osM].mean() * 100), 1)
    print("CUR", res["CUR"]["oos"], "CAP1", extra["CAP1"]["oos"], round(time.time() - t0), flush=True)
    for cap in (1.1, 1.2, 1.35, 1.5):
        for when in ('always', 'C'):
            for lb in (20, 40):
                k = f"{cap}|{when}|{lb}"
                r, turn, ex = run(cap=cap, when=when, lb=lb)
                res[k] = ev(r, turn)
                res[k]["base_exp_avg_oos"] = round(float(ex[osM].mean()), 3)
                res[k]["days_over1_oos_pct"] = round(float((ex[osM] > 1.0001).mean() * 100), 1)
                print(k, res[k]["oos"], res[k]["turn_oos_pct"], round(time.time() - t0), flush=True)
    so = ev(spy_r)
    # 견줌: S&P 를 같은 낙폭까지 키우면? (SPY 1.1~1.3배)
    ctrl = {}
    for m in (1.1, 1.2, 1.3):
        mm = np.full(len(idx), m)
        r2 = mm * spy_r - (mm - 1) * (bil_r + 0.005 / 252)
        ctrl[f"SPY {m}배"] = ev(r2)
    extra["controls"] = ctrl
    cands = [k for k in res if "|" in k]
    pick = max(cands, key=lambda k: res[k]["is"]["sharpe"])
    _p = pick.split("|"); cap, when, lb = float(_p[0]), _p[1], int(_p[2])
    base = dict(cap=cap, when=when, lb=lb)
    ex = cap - 1
    shakes = {}
    lbs = sorted(VOLS)
    lo_lb = min(lbs, key=lambda x: abs(x - lb * 0.8)); hi_lb = min(lbs, key=lambda x: abs(x - lb * 1.2))
    sl = [(f"한도 {1 + ex * 0.8:.2f}", dict(cap=1 + ex * 0.8)), (f"한도 {1 + ex * 1.2:.2f}", dict(cap=1 + ex * 1.2)),
          (f"창 {lo_lb}일", dict(lb=lo_lb)), (f"창 {hi_lb}일", dict(lb=hi_lb)),
          ("목표 14.4%", dict(target=0.144)), ("목표 21.6%", dict(target=0.216)),
          ("빌림 BIL+1.0%", dict(spread=0.010)), ("빌림 BIL+1.5%", dict(spread=0.015)),
          ("때 반대", dict(when=('C' if when == 'always' else 'always'))),
          ("칸×0.8", dict(sleeve=SLEEVE * 0.8)), ("칸×1.2", dict(sleeve=SLEEVE * 1.2)),
          ("하루 늦게", dict(lag=2)), ("비용 0.25%", dict(cost=0.0025))]
    for lab, kq in sl:
        a = dict(base); a.update(kq)
        r, turn, _ = run(**a)
        e = ev(r, turn); shakes[lab] = {"is": e["is"], "oos": e["oos"], "like": e["like"], "y2022": e["y2022"], "turn_oos_pct": e.get("turn_oos_pct")}
    co = res["CUR"]["oos"]; po = res[pick]["oos"]; s = so["oos"]

    def ok3(o):
        return bool(o and o["cagr"] - s["cagr"] >= 0.5 and o["mdd"] > s["mdd"] and o["sharpe"] > co["sharpe"])
    shake_core = {k: v for k, v in shakes.items() if k not in ("비용 0.25%", "때 반대", "빌림 BIL+1.5%", "목표 14.4%", "목표 21.6%")}
    shake_ok = all(ok3(v["oos"]) for v in shake_core.values())
    verdict = "pass" if (ok3(po) and shake_ok) else ("maybe" if (po["mdd"] > s["mdd"] and (po["sharpe"] >= co["sharpe"] or po["cagr"] >= s["cagr"])) else "reject")
    a_ = pd.Series([res[k]["is"]["sharpe"] for k in cands]); b_ = pd.Series([res[k]["oos"]["sharpe"] for k in cands])
    best_oos = max(cands, key=lambda k: res[k]["oos"]["sharpe"])
    lk = idx[like & osM]
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M KST"), "to": str(idx[-1].date()),
         "topic": "#59 변동성 배율 위 한도 풀기", "is": [DM.IS0, DM.IS1], "oos": [DM.OS0, str(idx[-1].date())],
         "frame": "닮은꼴 틀(k1224 와 같음) — 기본 칸 81% + 킥 칸 19% · 기본 칸 변동성 배율 위 한도 cap · 빌린 몫 BIL+0.5% · 그날 종가 판단·다음 날 종가부터 · 비용 0.1%",
         "grid": "cap 1.1·1.2·1.35·1.5 × when always·C × lb 20·40 (키 cap|when|lb)",
         "limits": "배율은 5%p 밴드로만 바뀜 · 빌림 금리는 어림 · 실전은 신용·선물·레버리지 ETF 필요 · 강제 청산 없음 가정",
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
