"""🌙 12/8 킥 밤 연구 #45 🎯 킥 칸을 국면 C 일 때 나스닥(QQQ)으로
질문: 킥 돌파 칸 19%(ETF 돌파 거래당 평균 −0.15%·자리 절반만 참)를 국면 C(상승장) 일 때 QQQ 로 바꾸면 S&P 를 안전하게 이기나?
틀 = k1207_dualmom 닮은꼴(기본 칸 81% 국면 C·변동성 18% + 킥 ETF 돌파 칸 19%·E24·252일·자리 5·빈 자리 = 기본 칸).
방식(mode):
  qall — 국면 C 이면 킥 칸의 frac 을 QQQ, 나머지는 기본 칸 · 아니면 킥 칸 = 기본 칸(돌파 안 함)
  qbrk — 국면 C 이면 킥 칸의 frac 을 QQQ, 나머지는 돌파 칸 · 아니면 돌파 칸 (돌파 칸 수익은 늘 돌린 가상 줄 — 한계)
  park — 돌파 자리는 그대로 · 빈 자리만 국면 C 일 때 frac 을 QQQ
× frac 0.5·1.0 × QQQ 에 기본 칸 변동성 배율 곱함(0/1) × 국면 신호 SPY 국면 C / QQQ 국면 C = 24조합
판단: 그날 종가 → 다음 날 종가부터(하루 밀어 듦) · 비용 0.1% · 2008-07~2016 샤프로 고르고 2017~ 시험 · 레버리지 없음 · 매수 추천 아님
결과: market/lab/k1208_kickqqq.json
"""
from __future__ import annotations
import datetime as dt, json, os, sys, time, importlib.util
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1])); sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd

TEST = os.environ.get('LABTEST') == '1'
OUT = Path("market/lab/k1208_kickqqq.json")


def _mod(name, fn):
    spec = importlib.util.spec_from_file_location(name, HERE / fn)
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m


DM = _mod('dm', 'k1207_dualmom.py')
COST = DM.COST
SLEEVE = DM.SLEEVE


def load_etf(tks):
    if TEST:
        rng = np.random.default_rng(7)
        idx = pd.bdate_range('2006-06-01', '2026-12-07')
        R = pd.DataFrame(rng.normal(0.0004, 0.012, (len(idx), len(tks))), index=idx, columns=tks)
        C = (1 + R).cumprod() * 50; O = C * (1 + rng.normal(0, 0.003, C.shape))
        C['BIL'] = (1 + 0.00008) ** np.arange(len(idx)) * 90
        return O, C
    return DM.load(tks)


def reg_line(px, L=200, S=50, slope=20):
    mL = px.rolling(L).mean(); mS = px.rolling(S).mean()
    return ((px > mL) & (mS > mL) & (mL > mL.shift(slope))).fillna(False).values


def held(x, lag=1):
    x = np.asarray(x, float)
    return np.r_[np.full(lag, x[0]), x[:-lag]]


def main():
    t0 = time.time()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    allt = DM.CORE + [t for t in DM.ETF if t not in DM.CORE]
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
    spy = C1['SPY']; qqq = C1['QQQ']
    rb, tb = DM.base_ret(C1[DM.CORE])
    Rc = C1[DM.CORE].pct_change().fillna(0.0)
    q_r = Rc['QQQ'].values; bil_r = Rc['BIL'].values
    v = (0.5 * Rc['SPY'] + 0.5 * Rc['QQQ']).rolling(20).std() * np.sqrt(252)
    sc = DM.hold_band(np.clip(0.18 / v.bfill().values, 0.5, 1.0))
    sc_h = held(sc)
    like = (spy / spy.shift(756) - 1 >= 0.30).values
    like_doc = "S&P 3년 +30%↑"
    if tn is not None:
        t = tn.reindex(idx).ffill().values
        like = like & (t >= 4.0); like_doc += " · 미 10년 금리 4%↑"
    like = np.nan_to_num(like, nan=0).astype(bool)
    isM = (idx >= DM.IS0) & (idx <= DM.IS1); osM = idx >= DM.OS0; allM = idx >= DM.IS0
    yrs_os = osM.sum() / 252
    have = set(C1.columns)
    cols = [t for t in DM.ETF if t in have]
    C = C1[cols]
    win = 252
    brk = (C >= C.rolling(win, min_periods=int(win * 0.8)).max()) & (C.shift(1) < C.shift(1).rolling(win, min_periods=int(win * 0.8)).max())
    order = C.pct_change(63).sub(spy.pct_change(63), axis=0)
    spy_r = spy.pct_change().fillna(0).values
    yr = idx.year

    def ev(r, turn=None):
        e = {"is": DM.stats(r[isM]), "oos": DM.stats(r[osM]),
             "like": DM.stats(r[like & osM]) if (like & osM).sum() > 60 else None,
             "y2022": round(float((np.prod(1 + r[yr == 2022]) - 1) * 100), 2),
             "y2020": round(float((np.prod(1 + r[yr == 2020]) - 1) * 100), 2),
             "y2018": round(float((np.prod(1 + r[yr == 2018]) - 1) * 100), 2)}
        if turn is not None:
            e["turn_oos_pct"] = round(float(turn[osM].sum() / yrs_os * 100), 0)
        return e

    # 돌파 칸 가상 줄(킥 칸만의 하루 수익) · 지금 규칙
    brk_cache = {}

    def brk_run(sleeve, rp=None):
        key = (round(sleeve, 4), None if rp is None else id(rp))
        r, turn_sum, trades = DM.sim(C, rb, order, None, brk, osM, sleeve, DM.SLOTS, osM, rp)
        used = DM.sim.used
        return r, turn_sum, trades, used

    base_turn = tb  # 기본 칸 하루 회전

    def run(mode, frac, volsc, sigk, sleeve=SLEEVE, L=200, lag=1, cost=COST):
        sig = SIG[sigk](L)
        on = held(sig.astype(float), lag) * frac                 # 킥 칸 안 「QQQ 쪽」 몫(어제 판단)
        sch = held(sc, lag) if volsc else np.ones(len(idx))
        w = on * sch                                             # 실제 QQQ 몫 · on−w 는 BIL
        qx = w * q_r + (on - w) * bil_r
        rest = 1 - on
        dq = np.r_[0.0, np.abs(np.diff(w))]
        if mode == 'qall':
            k = qx + rest * rb
            r = (1 - sleeve) * rb + sleeve * k - sleeve * dq * 2 * cost
            turn = (1 - sleeve) * base_turn + sleeve * dq * 2
            return r, turn, None
        if mode == 'qbrk':
            rs, ts, trades, used = brk_run(sleeve)
            ks = (rs - (1 - sleeve) * rb) / sleeve               # 돌파 칸만의 하루 수익(가상 줄)
            k = qx + rest * ks
            r = (1 - sleeve) * rb + sleeve * k - sleeve * dq * 2 * cost
            turn = (1 - sleeve) * base_turn + sleeve * dq * 2
            turn = turn.copy(); turn[osM] += ts / osM.sum() * rest[osM]
            return r, turn, (len(trades), used)
        if mode == 'park':
            rp = qx + rest * rb
            rs, ts, trades, used = brk_run(sleeve, rp)
            u = used if used is not None else 0.5
            r = rs - sleeve * (1 - u) * dq * 2 * cost
            turn = (1 - sleeve) * base_turn + sleeve * (1 - u) * dq * 2
            turn = turn.copy(); turn[osM] += ts / osM.sum()
            return r, turn, (len(trades), used)
        raise ValueError(mode)

    SIG = {"SPY-C": lambda L: reg_line(spy, L, int(round(L / 4)), int(round(L / 10))),
           "QQQ-C": lambda L: reg_line(qqq, L, int(round(L / 4)), int(round(L / 10)))}

    res = {}; extra = {}
    rc, tsc, trc = DM.sim(C, rb, order, None, brk, osM, SLEEVE, DM.SLOTS, osM, None)
    used_cur = DM.sim.used
    tc = (1 - SLEEVE) * base_turn; tc = tc.copy(); tc[osM] += tsc / osM.sum()
    res["CUR"] = ev(rc, tc); res["CUR"]["trades"] = len(trc); res["CUR"]["slot_used_oos_pct"] = round(used_cur * 100, 1) if used_cur else None
    res["CUR"]["avg_trade"] = round(float(np.mean(trc)), 2) if trc else None
    extra["BASE_ONLY"] = ev(rb, base_turn)
    extra["QQQ_ALWAYS"] = ev((1 - SLEEVE) * rb + SLEEVE * q_r, (1 - SLEEVE) * base_turn)
    extra["QQQ_alone"] = ev(q_r)
    regS = reg_line(spy); regQ = reg_line(qqq)
    extra["reg_on_oos_pct"] = {"SPY-C": round(float(regS[osM].mean() * 100), 1), "QQQ-C": round(float(regQ[osM].mean() * 100), 1),
                               "same_pct": round(float((regS[osM] == regQ[osM]).mean() * 100), 1)}
    print("CUR", res["CUR"]["oos"], round(time.time() - t0), flush=True)
    for mode in ('qall', 'qbrk', 'park'):
        for frac in (0.5, 1.0):
            for vs in (0, 1):
                for sk in ("SPY-C", "QQQ-C"):
                    k = f"{mode}|{frac}|{'변동' if vs else '그대로'}|{sk}"
                    r, turn, info = run(mode, frac, bool(vs), sk)
                    res[k] = ev(r, turn)
                    if info:
                        res[k]["trades"] = info[0]; res[k]["slot_used_oos_pct"] = round(info[1] * 100, 1) if info[1] else None
                    print(k, res[k]["oos"], round(time.time() - t0), flush=True)
    so = ev(spy_r)
    cands = [k for k in res if "|" in k]
    pick = max(cands, key=lambda k: res[k]["is"]["sharpe"])
    mode, frac, vs, sk = pick.split("|"); frac = float(frac); vsb = vs == '변동'
    shakes = {}
    for lab, kw in (("칸×0.8", dict(sleeve=SLEEVE * 0.8)), ("칸×1.2", dict(sleeve=SLEEVE * 1.2)),
                    ("이평 160일", dict(L=160)), ("이평 240일", dict(L=240)),
                    ("하루 늦게", dict(lag=2)), ("비용 0.25%", dict(cost=0.0025))):
        r, turn, _ = run(mode, frac, vsb, sk, **kw)
        e = ev(r, turn); shakes[lab] = {"oos": e["oos"], "like": e["like"], "turn_oos_pct": e.get("turn_oos_pct")}
    for f2 in ([0.8] if frac == 1.0 else [frac * 0.8, frac * 1.2]):
        r, turn, _ = run(mode, f2, vsb, sk)
        e = ev(r, turn); shakes[f"몫 {f2:.2f}"] = {"oos": e["oos"], "like": e["like"], "turn_oos_pct": e.get("turn_oos_pct")}
    co = res["CUR"]["oos"]; po = res[pick]["oos"]; s = so["oos"]

    def ok3(o):
        return bool(o and o["cagr"] - s["cagr"] >= 0.5 and o["mdd"] > s["mdd"] and o["sharpe"] > co["sharpe"])
    shake_core = {k: v for k, v in shakes.items() if k not in ("비용 0.25%",)}
    shake_ok = all(ok3(v["oos"]) for v in shake_core.values())
    verdict = "pass" if (ok3(po) and shake_ok) else ("maybe" if (po["mdd"] > s["mdd"] and (po["sharpe"] >= co["sharpe"] or po["cagr"] >= s["cagr"])) else "reject")
    a = pd.Series([res[k]["is"]["sharpe"] for k in cands]); b = pd.Series([res[k]["oos"]["sharpe"] for k in cands])
    best_oos = max(cands, key=lambda k: res[k]["oos"]["sharpe"])
    groups = {}
    for g in ('qall', 'qbrk', 'park'):
        ks = [k for k in cands if k.startswith(g)]
        groups[g] = {m: round(float(np.mean([res[k]["oos"][m] for k in ks])), 3) for m in ("cagr", "mdd", "sharpe")}
    lk = idx[like & osM]
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M KST"), "to": str(idx[-1].date()),
         "topic": "#45 킥 칸을 국면 C 일 때 나스닥(QQQ)으로", "is": [DM.IS0, DM.IS1], "oos": [DM.OS0, str(idx[-1].date())],
         "frame": "닮은꼴 틀(k1207_dualmom 과 같음) — 기본 칸 81% 국면 C·변동성 18% + 킥 칸 19% · 킥 칸만 바꿈 · 그날 종가 판단·다음 날 종가부터 · 비용 0.1%",
         "grid": "mode qall/qbrk/park × frac 0.5·1.0 × QQQ 변동성 배율 그대로·곱함 × 신호 SPY 국면 C / QQQ 국면 C = 24",
         "limits": "qbrk 의 돌파 칸은 늘 돌린 가상 줄을 국면에 따라 갈아 끼움(실제로는 자리 넘김 비용·시점 차이) · 회전은 근사",
         "missing": [t for t in allt if t not in have], "test_mode": TEST,
         "like_doc": like_doc, "like_from": str(lk[0].date()) if len(lk) else None, "like_to": str(lk[-1].date()) if len(lk) else None,
         "spy": so, "pick": pick, "best_oos": best_oos, "res": res, "extra": extra, "groups_oos_avg": groups,
         "shakes": shakes, "shake_ok": shake_ok,
         "n_beat_sharpe": sum(1 for k in cands if res[k]["oos"]["sharpe"] > co["sharpe"]),
         "n_beat_spy_cagr05": sum(1 for k in cands if res[k]["oos"]["cagr"] - s["cagr"] >= 0.5),
         "n_mdd_ok": sum(1 for k in cands if res[k]["oos"]["mdd"] > s["mdd"]),
         "n_all3": sum(1 for k in cands if ok3(res[k]["oos"])), "verdict": verdict,
         "rank_corr_is_oos": round(float(a.rank().corr(b.rank())), 2), "secs": round(time.time() - t0)}
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1)
    print("S&P", s, "| 지금", co, "| 고른", pick, po, "|", verdict, "shake_ok", shake_ok, "secs", R["secs"])


if __name__ == "__main__":
    main()
