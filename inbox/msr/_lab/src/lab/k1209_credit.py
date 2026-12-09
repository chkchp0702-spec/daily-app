"""🌙 12/9 킥 밤 연구 #46 🌡️ 신용 스프레드 브레이크
질문: 하이일드/국채 비율(HYG÷IEF)이 N일선 아래로 꺾이면(신용 나빠짐) 기본 칸 주식 몫(SPY·QQQ)을 줄이면 S&P 를 안전하게 이기나?
틀 = k1207_dualmom 닮은꼴(기본 칸 81% 국면 C·변동성 18% + 킥 ETF 돌파 칸 19%·E24·252일·자리 5·빈 자리 = 기본 칸).
기본 칸만 바꿈: 신용 꺼짐(비율 < N일선×(1−buf)) 이면 SPY·QQQ 비중 × cut, 남는 몫은 park(BIL 또는 IEF).
그리드: N 50·100·150·200 × cut 0·0.5 × 적용 always(국면 상관없이)/conly(국면 C 일 때만) × park BIL·IEF = 32
판단: 그날 종가 → 다음 날 종가부터 · 비용 0.1% · 2008-07~2016 샤프로 고르고 2017~ 시험 · 레버리지 없음 · 매수 추천 아님
출처: Gilchrist·Zakrajšek 2012 AER 102(4) https://doi.org/10.1257/aer.102.4.1692
결과: market/lab/k1209_credit.json
"""
from __future__ import annotations
import datetime as dt, json, os, sys, time, importlib.util
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1])); sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd

TEST = os.environ.get('LABTEST') == '1'
OUT = Path("market/lab/k1209_credit.json")


def _mod(name, fn):
    spec = importlib.util.spec_from_file_location(name, HERE / fn)
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m


DM = _mod('dm', 'k1207_dualmom.py')
COST = DM.COST
SLEEVE = DM.SLEEVE
EXTRA = ['HYG', 'IEF']


def load_etf(tks):
    if TEST:
        rng = np.random.default_rng(7)
        idx = pd.bdate_range('2006-06-01', '2026-12-08')
        R = pd.DataFrame(rng.normal(0.0004, 0.012, (len(idx), len(tks))), index=idx, columns=tks)
        C = (1 + R).cumprod() * 50; O = C * (1 + rng.normal(0, 0.003, C.shape))
        C['BIL'] = (1 + 0.00008) ** np.arange(len(idx)) * 90
        C.loc[C.index < '2007-04-15', 'HYG'] = np.nan
        return O, C
    return DM.load(tks)


def held(x, lag=1):
    x = np.asarray(x, float)
    return np.r_[np.full(lag, x[0]), x[:-lag]]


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
    Rc = C1[DM.CORE + ['IEF']].pct_change().fillna(0.0)
    rb0, tb0 = DM.base_ret(C1[DM.CORE])
    # 기본 칸 비중 재현(DM.base_ret 과 같은 식)
    m200 = spy.rolling(200).mean(); m50 = spy.rolling(50).mean()
    reg = ((spy > m200) & (m50 > m200) & (m200 > m200.shift(20))).values
    v = (0.5 * Rc['SPY'] + 0.5 * Rc['QQQ']).rolling(20).std() * np.sqrt(252)
    sc = DM.hold_band(np.clip(0.18 / v.bfill().values, 0.5, 1.0))
    on = np.array([0.475, 0.475, 0.05]); off = np.array([0.315, 0.315, 0.11])
    W0 = np.where(reg[:, None], on[None, :], off[None, :]) * sc[:, None]
    ratio = (C1['HYG'] / C1['IEF'])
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
    RR = Rc[['SPY', 'QQQ', 'GLD']].values; bil_r = Rc['BIL'].values; ief_r = Rc['IEF'].values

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

    def credit_off(N, buf):
        ma = ratio.rolling(N, min_periods=int(N * 0.8)).mean()
        return (ratio < ma * (1 - buf)).fillna(False).values   # 자료 없을 땐 꺼짐 아님

    def base_cr(N, cut, apply, park, buf=0.0, lag=1, cost=COST):
        offc = credit_off(N, buf)
        if apply == 'conly':
            offc = offc & reg
        W = W0.copy()
        mult = np.where(offc, cut, 1.0)
        W[:, 0] *= mult; W[:, 1] *= mult
        freed = (W0[:, 0] + W0[:, 1]) - (W[:, 0] + W[:, 1])
        Wp = freed if park == 'IEF' else np.zeros(len(idx))
        Wc = 1 - W.sum(1) - Wp
        def sh(a):
            return np.concatenate([np.repeat(a[:1], lag, axis=0), a[:-lag]], axis=0)
        Wh = sh(W); Wph = sh(Wp); Wch = sh(Wc)
        turn = np.r_[0.0, np.abs(np.diff(Wh, axis=0)).sum(1) + np.abs(np.diff(Wph))]
        r = (Wh * RR).sum(1) + Wph * ief_r + Wch * bil_r - turn * cost
        return r, turn, offc

    def run(N, cut, apply, park, buf=0.0, lag=1, cost=COST, sleeve=SLEEVE):
        rb, tb, offc = base_cr(N, cut, apply, park, buf, lag, cost)
        r, ts, trades = DM.sim(C, rb, order, None, brk, osM, sleeve, DM.SLOTS, osM, None)
        turn = (1 - sleeve) * tb; turn = turn.copy(); turn[osM] += ts / osM.sum()
        return r, turn, offc

    res = {}; extra = {}
    rc, tsc, trc = DM.sim(C, rb0, order, None, brk, osM, SLEEVE, DM.SLOTS, osM, None)
    tc = (1 - SLEEVE) * tb0; tc = tc.copy(); tc[osM] += tsc / osM.sum()
    res["CUR"] = ev(rc, tc); res["CUR"]["trades"] = len(trc)
    extra["BASE_ONLY"] = ev(rb0, tb0)
    # 참고: S&P 혼자에 브레이크(150일·꺼지면 BIL)
    offs = held(credit_off(150, 0.0).astype(float))
    extra["SPY_brake150"] = ev(spy_r * (1 - offs) + bil_r * offs)
    print("CUR", res["CUR"]["oos"], round(time.time() - t0), flush=True)
    for N in (50, 100, 150, 200):
        for cut in (0.0, 0.5):
            for ap in ('always', 'conly'):
                for pk in ('BIL', 'IEF'):
                    k = f"{N}|{cut}|{ap}|{pk}"
                    r, turn, offc = run(N, cut, ap, pk)
                    res[k] = ev(r, turn)
                    res[k]["off_oos_pct"] = round(float(offc[osM].mean() * 100), 1)
                    res[k]["switch_per_yr_oos"] = round(float(np.abs(np.diff(offc[osM].astype(int))).sum() / yrs_os), 1)
                    print(k, res[k]["oos"], round(time.time() - t0), flush=True)
    so = ev(spy_r)
    cands = [k for k in res if "|" in k]
    pick = max(cands, key=lambda k: res[k]["is"]["sharpe"])
    N, cut, ap, pk = pick.split("|"); N = int(N); cut = float(cut)
    shakes = {}
    for lab, kw in ((f"N {int(N * 0.8)}", dict(N=int(N * 0.8))), (f"N {int(N * 1.2)}", dict(N=int(N * 1.2))),
                    ("cut " + ("0.2" if cut == 0 else f"{cut * 0.8:.2f}"), dict(cut=0.2 if cut == 0 else cut * 0.8)),
                    ("cut " + ("0.0→0.1" if cut == 0 else f"{cut * 1.2:.2f}"), dict(cut=0.1 if cut == 0 else cut * 1.2)),
                    ("buf 1%", dict(buf=0.01)), ("칸×0.8", dict(sleeve=SLEEVE * 0.8)), ("칸×1.2", dict(sleeve=SLEEVE * 1.2)),
                    ("하루 늦게", dict(lag=2)), ("비용 0.25%", dict(cost=0.0025))):
        a = dict(N=N, cut=cut, apply=ap, park=pk); a.update(kw)
        r, turn, _ = run(a.pop('N'), a.pop('cut'), a.pop('apply'), a.pop('park'), **a)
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
         "topic": "#46 신용 스프레드 브레이크(HYG÷IEF)", "is": [DM.IS0, DM.IS1], "oos": [DM.OS0, str(idx[-1].date())],
         "frame": "닮은꼴 틀(k1207_dualmom 과 같음) — 기본 칸 81% 국면 C·변동성 18% + 킥 칸 19% · 기본 칸(빈 자리 포함)만 바꿈 · 그날 종가 판단·다음 날 종가부터 · 비용 0.1%",
         "grid": "N 50·100·150·200 × cut 0·0.5 × always/conly × park BIL·IEF = 32",
         "limits": "HYG 는 2007-04 상장 — 2008-07 앞 구간 시작엔 N일선 자료가 짧음(min_periods 80%) · 하이일드 ETF 가격은 금리·유동성도 섞임(순수 스프레드 아님)",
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
