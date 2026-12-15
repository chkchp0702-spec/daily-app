"""🌙 12/15 킥 밤 연구 #50 📐 분산에 반비례하는 기본 칸
질문: 기본 칸 변동성 배율을 지금 (목표/실현 변동성)^1 대신 ^2(분산 반비례)로, 기간 20·60일, 아래 한도 0.3·0.5, 목표 15·18·21% 로 바꾸면
      S&P 를 안전하게 이기나? (위 한도 1.0 — 레버리지 없음)
틀 = k1214_slowjudge 와 같은 닮은꼴(k1207_dualmom) — 기본 칸 81% 국면 C·변동성 맞춤 + 킥 칸 19% · 기본 칸 배율만 바꿈 · 남는 몫 BIL · 밴드 0.05 매일
그리드: p 1·2 × lb 20·60 × 목표 0.15·0.18·0.21 × 바닥 0.3·0.5 = 24 (키 p|lb|tgt|flo · 1|20|0.18|0.5 = 지금)
판단: 그날 종가 → 다음 날 종가부터 · 비용 0.1% · 2008-07~2016 샤프로 고르고 2017~ 시험 · 매수 추천 아님
출처: Moreira·Muir 2017 J. Finance 72(4) "Volatility-Managed Portfolios" https://doi.org/10.1111/jofi.12513
      Cederburg·O'Doherty·Wang·Yan 2020 JFE 138(1) "On the performance of volatility-managed portfolios" https://doi.org/10.1016/j.jfineco.2020.04.015
결과: market/lab/k1215_varmgd.json
"""
from __future__ import annotations
import datetime as dt, json, os, sys, time, importlib.util
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1])); sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd

TEST = os.environ.get('LABTEST') == '1'
OUT = Path("market/lab/k1215_varmgd.json")


def _mod(name, fn):
    spec = importlib.util.spec_from_file_location(name, HERE / fn)
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m


DM = _mod('dm', 'k1207_dualmom.py')
COST = DM.COST
SLEEVE = DM.SLEEVE
EXTRA = ['IEF']


def load_etf(tks):
    if TEST:
        rng = np.random.default_rng(7)
        idx = pd.bdate_range('2006-06-01', '2026-12-08')
        R = pd.DataFrame(rng.normal(0.0004, 0.012, (len(idx), len(tks))), index=idx, columns=tks)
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
    allt = DM.CORE + [t for t in DM.ETF if t not in DM.CORE] + EXTRA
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
    Rc = C1[DM.CORE + ['IEF']].pct_change().fillna(0.0)
    rb0, tb0 = DM.base_ret(C1[DM.CORE])
    m200 = spy.rolling(200).mean(); m50 = spy.rolling(50).mean()
    reg = ((spy > m200) & (m50 > m200) & (m200 > m200.shift(20))).values
    on = np.array([0.475, 0.475, 0.05]); off = np.array([0.315, 0.315, 0.11])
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

    def xraw_of(p, lb, tgt, flo):
        vv = (0.5 * Rc['SPY'] + 0.5 * Rc['QQQ']).rolling(int(lb)).std() * np.sqrt(252)
        return np.clip((tgt / vv.bfill().values) ** p, flo, 1.0)

    def base_v(p, lb, tgt, flo, lag=1, cost=COST):
        sc = DM.hold_band(xraw_of(p, lb, tgt, flo), 0.05)
        W = np.where(reg[:, None], on[None, :], off[None, :]) * sc[:, None]
        Wc = 1 - W.sum(1)

        def sh(a):
            return np.concatenate([np.repeat(a[:1], lag, axis=0), a[:-lag]], axis=0)
        Wh = sh(W); Wch = sh(Wc)
        turn = np.r_[0.0, np.abs(np.diff(Wh, axis=0)).sum(1)]
        r = (Wh * RR).sum(1) + Wch * bil_r - turn * cost
        return r, turn, float(np.mean(sc[osM]))

    def run(p, lb, tgt, flo, lag=1, cost=COST, sleeve=SLEEVE):
        rb, tb, msc = base_v(p, lb, tgt, flo, lag, cost)
        r, ts, trades = DM.sim(C, rb, order, None, brk, osM, sleeve, DM.SLOTS, osM, None)
        turn = (1 - sleeve) * tb; turn = turn.copy(); turn[osM] += ts / osM.sum()
        return r, turn, tb, msc

    res = {}; extra = {}
    rc, tsc, trc = DM.sim(C, rb0, order, None, brk, osM, SLEEVE, DM.SLOTS, osM, None)
    tc = (1 - SLEEVE) * tb0; tc = tc.copy(); tc[osM] += tsc / osM.sum()
    res["CUR"] = ev(rc, tc); res["CUR"]["trades"] = len(trc)
    extra["BASE_ONLY"] = ev(rb0, tb0)
    extra["CUR_cost025"] = ev(run(1, 20, 0.18, 0.5, cost=0.0025)[0])
    print("CUR", res["CUR"]["oos"], round(time.time() - t0), flush=True)
    for p in (1, 2):
        for lb in (20, 60):
            for tgt in (0.15, 0.18, 0.21):
                for flo in (0.3, 0.5):
                    k = f"{p}|{lb}|{tgt}|{flo}"
                    r, turn, tb, msc = run(p, lb, tgt, flo)
                    res[k] = ev(r, turn)
                    res[k]["base_turn_oos_pct"] = round(float(tb[osM].sum() / yrs_os * 100), 0)
                    res[k]["mean_scale_oos"] = round(msc, 3)
                    print(k, res[k]["oos"], res[k]["turn_oos_pct"], round(time.time() - t0), flush=True)
    extra["BASE_ONLY_p2_20_018_05"] = ev(base_v(2, 20, 0.18, 0.5)[0])
    so = ev(spy_r)
    cands = [k for k in res if "|" in k]
    pick = max(cands, key=lambda k: res[k]["is"]["sharpe"])
    p, lb, tgt, flo = pick.split("|"); p = int(p); lb = int(lb); tgt = float(tgt); flo = float(flo)
    shakes = {}
    for lab, kw in ((f"p {p * 0.8:.1f}", dict(p=p * 0.8)), (f"p {p * 1.2:.1f}", dict(p=p * 1.2)),
                    (f"기간 {round(lb * 0.8)}", dict(lb=round(lb * 0.8))), (f"기간 {round(lb * 1.2)}", dict(lb=round(lb * 1.2))),
                    (f"목표 {tgt * 0.8:.3f}", dict(tgt=tgt * 0.8)), (f"목표 {tgt * 1.2:.3f}", dict(tgt=tgt * 1.2)),
                    (f"바닥 {flo * 0.8:.2f}", dict(flo=flo * 0.8)), (f"바닥 {flo * 1.2:.2f}", dict(flo=flo * 1.2)),
                    ("칸×0.8", dict(sleeve=SLEEVE * 0.8)), ("칸×1.2", dict(sleeve=SLEEVE * 1.2)),
                    ("하루 늦게", dict(lag=2)), ("비용 0.25%", dict(cost=0.0025))):
        a = dict(p=p, lb=lb, tgt=tgt, flo=flo); a.update(kw)
        r, turn, _, _ = run(a.pop('p'), a.pop('lb'), a.pop('tgt'), a.pop('flo'), **a)
        e = ev(r, turn); shakes[lab] = {"oos": e["oos"], "like": e["like"], "y2022": e["y2022"], "turn_oos_pct": e.get("turn_oos_pct")}
    co = res["CUR"]["oos"]; po = res[pick]["oos"]; s = so["oos"]

    def ok3(o):
        return bool(o and o["cagr"] - s["cagr"] >= 0.5 and o["mdd"] > s["mdd"] and o["sharpe"] > co["sharpe"])
    shake_core = {k: v for k, v in shakes.items() if k != "비용 0.25%"}
    shake_ok = all(ok3(v["oos"]) for v in shake_core.values())
    verdict = "pass" if (ok3(po) and shake_ok) else ("maybe" if (po["mdd"] > s["mdd"] and (po["sharpe"] >= co["sharpe"] or po["cagr"] >= s["cagr"])) else "reject")
    a_ = pd.Series([res[k]["is"]["sharpe"] for k in cands]); b_ = pd.Series([res[k]["oos"]["sharpe"] for k in cands])
    best_oos = max(cands, key=lambda k: res[k]["oos"]["sharpe"])
    p1 = [k for k in cands if k.startswith("1|")]; p2 = [k for k in cands if k.startswith("2|")]
    lk = idx[like & osM]
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M KST"), "to": str(idx[-1].date()),
         "topic": "#50 분산에 반비례하는 기본 칸(배율 (목표/변동성)^p · p 1 vs 2)", "is": [DM.IS0, DM.IS1], "oos": [DM.OS0, str(idx[-1].date())],
         "frame": "닮은꼴 틀(k1207_dualmom·k1214_slowjudge 와 같음) — 기본 칸 81% 국면 C·변동성 맞춤 + 킥 칸 19% · 기본 칸 배율만 바꿈 · 밴드 0.05 · 남는 몫 BIL · 그날 종가 판단·다음 날 종가부터 · 비용 0.1%",
         "grid": "p 1·2 × lb 20·60 × 목표 0.15·0.18·0.21 × 바닥 0.3·0.5 = 24 (키 p|lb|tgt|flo · 1|20|0.18|0.5 = 지금)",
         "limits": "위 한도 1.0(Moreira·Muir 원 논문은 레버리지 허용 — 여기선 안 함) · 변동성은 SPY·QQQ 반반 실현 변동성 · 킥 칸은 그대로",
         "missing": [t for t in allt if t not in have], "test_mode": TEST,
         "like_doc": like_doc, "like_from": str(lk[0].date()) if len(lk) else None, "like_to": str(lk[-1].date()) if len(lk) else None,
         "spy": so, "pick": pick, "best_oos": best_oos, "res": res, "extra": extra,
         "shakes": shakes, "shake_ok": shake_ok,
         "mean_oos_sharpe_p1": round(float(np.mean([res[k]["oos"]["sharpe"] for k in p1])), 3),
         "mean_oos_sharpe_p2": round(float(np.mean([res[k]["oos"]["sharpe"] for k in p2])), 3),
         "mean_oos_cagr_p1": round(float(np.mean([res[k]["oos"]["cagr"] for k in p1])), 2),
         "mean_oos_cagr_p2": round(float(np.mean([res[k]["oos"]["cagr"] for k in p2])), 2),
         "n_beat_sharpe": sum(1 for k in cands if res[k]["oos"]["sharpe"] > co["sharpe"]),
         "n_beat_spy_cagr05": sum(1 for k in cands if res[k]["oos"]["cagr"] - s["cagr"] >= 0.5),
         "n_mdd_ok": sum(1 for k in cands if res[k]["oos"]["mdd"] > s["mdd"]),
         "n_all3": sum(1 for k in cands if ok3(res[k]["oos"])), "verdict": verdict,
         "rank_corr_is_oos": round(float(a_.rank().corr(b_.rank())), 2), "secs": round(time.time() - t0)}
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1)
    print("S&P", s, "| 지금", co, "| 고른", pick, po, "|", verdict, "shake_ok", shake_ok, "secs", R["secs"])


if __name__ == "__main__":
    main()
