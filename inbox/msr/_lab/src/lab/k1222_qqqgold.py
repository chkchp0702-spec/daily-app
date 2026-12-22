"""🌙 12/22 킥 밤 연구 #55 🥇 늘 나스닥 더 + 금 더
질문: 기본 칸 국면 C 때 주식 나눔을 SPY:QQQ 30:70·0:100 으로 고정하고 금 몫을 5→10·15·20% 로 늘려 낙폭을 메우면 S&P 를 안전하게 이기나?
틀 = k1218_reltilt 와 같은 닮은꼴(k1207_dualmom) — 기본 칸 81% + 킥 칸 19%
그리드: q(QQQ 몫) 0.7·1.0 × G(국면 C 때 금) 0.05·0.10·0.15·0.20 × 목표 변동성 0.15·0.18 × off 나눔 같은 q·반반 = 32 (키 q|G|tgt|off)
견줌: q 0.5(반반) + 금만 늘리기 — 금 덕인지 나스닥 덕인지 가르기
판단: 그날 종가 → 다음 날 종가부터 · 비용 0.1% · 2008-07~2016 샤프로 고르고 2017~ 시험 · 매수 추천 아님
출처: Baur·Lucey 2010 "Is Gold a Hedge or a Safe Haven?" Financial Review 45(2)
결과: market/lab/k1222_qqqgold.json
"""
from __future__ import annotations
import datetime as dt, json, os, sys, time, importlib.util
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1])); sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd

TEST = os.environ.get('LABTEST') == '1'
OUT = Path("market/lab/k1222_qqqgold.json")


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

    # 기본 칸 재료 (DM.base_ret 와 같은 계산)
    Rk = C1[DM.CORE].pct_change().fillna(0.0)
    m200 = spy.rolling(200).mean(); m50 = spy.rolling(50).mean()
    REG = ((spy > m200) & (m50 > m200) & (m200 > m200.shift(20))).values
    VOL = ((0.5 * Rk['SPY'] + 0.5 * Rk['QQQ']).rolling(20).std() * np.sqrt(252)).bfill().values
    R3 = Rk[['SPY', 'QQQ', 'GLD']].values; bil_r = Rk['BIL'].values

    def base_x(q, G=0.05, target=0.18, offq=0.5, lag=1, cost=COST, band=0.05, floor=0.5, gold_off=0.11):
        qv = np.where(REG, q, offq)
        eq = np.where(REG, 0.95 + 0.05 - G, 0.63); gd = np.where(REG, G, gold_off)
        sc = DM.hold_band(np.clip(target / VOL, floor, 1.0), band)
        W = np.column_stack([eq * (1 - qv), eq * qv, gd]) * sc[:, None]
        Wc = 1 - W.sum(1)

        def sh(a):
            return np.concatenate([np.repeat(a[:1], lag, axis=0), a[:-lag]], axis=0)
        Wh = sh(W); Wch = sh(Wc)
        turn = np.r_[0.0, np.abs(np.diff(Wh, axis=0)).sum(1)]
        r = (Wh * R3).sum(1) + Wch * bil_r - turn * cost
        return r, turn, float(np.mean(W[osM, :2].sum(1)))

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

    def run(sleeve=SLEEVE, **kw):
        rb, tb, meq = base_x(**kw)
        r, ts, trades = DM.sim(C, rb, order, None, brk, osM, sleeve, DM.SLOTS, osM, None)
        turn = (1 - sleeve) * tb; turn = turn.copy(); turn[osM] += ts / osM.sum()
        return r, turn

    res = {}; extra = {}
    rc, tsc, trc = DM.sim(C, rb0, order, None, brk, osM, SLEEVE, DM.SLOTS, osM, None)
    tc = (1 - SLEEVE) * tb0; tc = tc.copy(); tc[osM] += tsc / osM.sum()
    res["CUR"] = ev(rc, tc); res["CUR"]["trades"] = len(trc)
    extra["regime_on_share_oos"] = round(float(REG[osM].mean()), 3)
    r, turn = run(q=0.5)
    extra["HALF"] = ev(r, turn)
    print("CUR", res["CUR"]["oos"], "HALF", extra["HALF"]["oos"], round(time.time() - t0), flush=True)
    for q in (0.7, 1.0):
        for G in (0.05, 0.10, 0.15, 0.20):
            for tg in (0.15, 0.18):
                for off in ('q', 'half'):
                    k = f"{q}|{G}|{tg}|{off}"
                    r, turn = run(q=q, G=G, target=tg, offq=(q if off == 'q' else 0.5))
                    res[k] = ev(r, turn)
                    print(k, res[k]["oos"], res[k]["turn_oos_pct"], round(time.time() - t0), flush=True)
    ctrl = {}
    for G in (0.10, 0.15, 0.20):
        r, turn = run(q=0.5, G=G); ctrl[f"반반 금 {G}"] = ev(r, turn)
    extra["controls"] = ctrl
    so = ev(spy_r)
    cands = [k for k in res if "|" in k]
    pick = max(cands, key=lambda k: res[k]["is"]["sharpe"])
    _p = pick.split("|"); q, G, tg, off = float(_p[0]), float(_p[1]), float(_p[2]), _p[3]
    base = dict(q=q, G=G, target=tg, offq=(q if off == 'q' else 0.5))
    extra["sanity_cur_same"] = abs(extra["HALF"]["oos"]["cagr"] - res["CUR"]["oos"]["cagr"]) < 0.01
    shakes = {}
    q1, q2 = max(0.5, q * 0.8), min(1.0, q * 1.2)
    sl = [(f"QQQ 몫 {q1:.2f}", dict(q=q1, offq=(q1 if off == 'q' else 0.5)), {}),
          (f"QQQ 몫 {q2:.2f}", dict(q=q2, offq=(q2 if off == 'q' else 0.5)), {}),
          (f"금 {G * 0.8:.2f}", dict(G=G * 0.8), {}), (f"금 {G * 1.2:.2f}", dict(G=G * 1.2), {}),
          (f"목표 {tg * 0.8:.3f}", dict(target=tg * 0.8), {}), (f"목표 {tg * 1.2:.3f}", dict(target=tg * 1.2), {}),
          ("off 금 0.09", dict(gold_off=0.088), {}), ("off 금 0.13", dict(gold_off=0.132), {}),
          ("칸×0.8", {}, dict(sleeve=SLEEVE * 0.8)), ("칸×1.2", {}, dict(sleeve=SLEEVE * 1.2)),
          ("하루 늦게", dict(lag=2), {}), ("비용 0.25%", dict(cost=0.0025), {})]
    for lab, kq, kw in sl:
        a = dict(base); a.update(kq); a.update(kw)
        r, turn = run(**a)
        e = ev(r, turn); shakes[lab] = {"is": e["is"], "oos": e["oos"], "like": e["like"], "y2022": e["y2022"], "turn_oos_pct": e.get("turn_oos_pct")}
    co = res["CUR"]["oos"]; po = res[pick]["oos"]; s = so["oos"]

    def ok3(o):
        return bool(o and o["cagr"] - s["cagr"] >= 0.5 and o["mdd"] > s["mdd"] and o["sharpe"] > co["sharpe"])
    shake_core = {k: v for k, v in shakes.items() if k != "비용 0.25%"}
    shake_ok = all(ok3(v["oos"]) for v in shake_core.values())
    verdict = "pass" if (ok3(po) and shake_ok) else ("maybe" if (po["mdd"] > s["mdd"] and (po["sharpe"] >= co["sharpe"] or po["cagr"] >= s["cagr"])) else "reject")
    a_ = pd.Series([res[k]["is"]["sharpe"] for k in cands]); b_ = pd.Series([res[k]["oos"]["sharpe"] for k in cands])
    best_oos = max(cands, key=lambda k: res[k]["oos"]["sharpe"])
    lk = idx[like & osM]
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M KST"), "to": str(idx[-1].date()),
         "topic": "#55 늘 나스닥 더 + 금 더", "is": [DM.IS0, DM.IS1], "oos": [DM.OS0, str(idx[-1].date())],
         "frame": "닮은꼴 틀(k1218_reltilt 와 같음) — 기본 칸 81% + 킥 칸 19% · 국면 C 때 SPY:QQQ 나눔·금 몫·목표 변동성만 바꿈 · 그날 종가 판단·다음 날 종가부터 · 비용 0.1%",
         "grid": "q 0.7·1.0 × G 0.05·0.10·0.15·0.20 × tgt 0.15·0.18 × off q·half (키 q|G|tgt|off)",
         "limits": "나스닥이 두 구간 모두 S&P 보다 강했음을 알고 고르는 셈 · 레버리지 없음",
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
