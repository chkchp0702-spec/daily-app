"""🌙 12/14 킥 밤 연구 #49 🗓️ 기본 칸 판정 주기 늦추기
질문: 기본 칸(국면 C + 변동성 맞춤 배율)을 매일 대신 f일마다(5·10·21) 판정하고, 배율 밴드를 넓히면(0.05→0.10·0.15)
      회전·비용이 줄어 S&P 를 안전하게 이기나? 「급할 땐 바로」(위험을 줄이는 쪽 변화는 판정일이 아니어도 바로) 선택 포함.
틀 = k1211_vixts 와 같은 닮은꼴(k1207_dualmom) — 기본 칸 81% 국면 C·변동성 18% + 킥 칸 19% · 기본 칸만 바꿈 · 남는 몫 BIL
그리드: f 1·5·10·21 × 밴드 0.05·0.10·0.15 × 급할 땐 바로 off/on = 24 (키 f|band|fast)
판단: 그날 종가 → 다음 날 종가부터 · 비용 0.1% · 2008-07~2016 샤프로 고르고 2017~ 시험 · 레버리지 없음 · 매수 추천 아님
출처: Novy-Marx·Velikov 2016 RFS 29(1) "A Taxonomy of Anomalies and Their Trading Costs" https://doi.org/10.1093/rfs/hhv063
결과: market/lab/k1214_slowjudge.json
"""
from __future__ import annotations
import datetime as dt, json, os, sys, time, importlib.util
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1])); sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd

TEST = os.environ.get('LABTEST') == '1'
OUT = Path("market/lab/k1214_slowjudge.json")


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
    v = (0.5 * Rc['SPY'] + 0.5 * Rc['QQQ']).rolling(20).std() * np.sqrt(252)
    xraw = np.clip(0.18 / v.bfill().values, 0.5, 1.0)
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

    def weights(f, band, fast, phase=0):
        """f일마다 판정(국면·배율) · band = 배율 밴드 · fast = 위험 줄이는 변화는 아무 날이나 바로."""
        n = len(idx); W = np.empty((n, 3))
        rg = bool(reg[0]); sc = float(xraw[0]); ndec = 0
        for i in range(n):
            dec = ((i + phase) % f == 0)
            if dec:
                rg = bool(reg[i]); ndec += 1
                if abs(xraw[i] - sc) > band:
                    sc = float(xraw[i])
            elif fast:
                if rg and not reg[i]:
                    rg = False
                if xraw[i] < sc - band:
                    sc = float(xraw[i])
            W[i] = (on if rg else off) * sc
        return W

    def base_v(f, band, fast, phase=0, lag=1, cost=COST):
        W = weights(f, band, fast, phase)
        Wc = 1 - W.sum(1)

        def sh(a):
            return np.concatenate([np.repeat(a[:1], lag, axis=0), a[:-lag]], axis=0)
        Wh = sh(W); Wch = sh(Wc)
        turn = np.r_[0.0, np.abs(np.diff(Wh, axis=0)).sum(1)]
        r = (Wh * RR).sum(1) + Wch * bil_r - turn * cost
        return r, turn

    def run(f, band, fast, phase=0, lag=1, cost=COST, sleeve=SLEEVE):
        rb, tb = base_v(f, band, fast, phase, lag, cost)
        r, ts, trades = DM.sim(C, rb, order, None, brk, osM, sleeve, DM.SLOTS, osM, None)
        turn = (1 - sleeve) * tb; turn = turn.copy(); turn[osM] += ts / osM.sum()
        return r, turn, tb

    res = {}; extra = {}
    rc, tsc, trc = DM.sim(C, rb0, order, None, brk, osM, SLEEVE, DM.SLOTS, osM, None)
    tc = (1 - SLEEVE) * tb0; tc = tc.copy(); tc[osM] += tsc / osM.sum()
    res["CUR"] = ev(rc, tc); res["CUR"]["trades"] = len(trc)
    extra["BASE_ONLY"] = ev(rb0, tb0)
    # 같은 틀 안에서 다시 짠 「매일·0.05·바로 아님」 = 지금과 같은지 확인
    r1, t1, _ = run(1, 0.05, False)
    extra["CUR_rebuilt"] = ev(r1, t1)
    rcc, _, _ = run(1, 0.05, False, cost=0.0025)
    extra["CUR_cost025"] = ev(rcc)
    print("CUR", res["CUR"]["oos"], extra["CUR_rebuilt"]["oos"], round(time.time() - t0), flush=True)
    for f in (1, 5, 10, 21):
        for band in (0.05, 0.10, 0.15):
            for fast in (0, 1):
                k = f"{f}|{band}|{fast}"
                r, turn, tb = run(f, band, fast)
                res[k] = ev(r, turn)
                res[k]["base_turn_oos_pct"] = round(float(tb[osM].sum() / yrs_os * 100), 0)
                print(k, res[k]["oos"], res[k]["turn_oos_pct"], round(time.time() - t0), flush=True)
    so = ev(spy_r)
    cands = [k for k in res if "|" in k]
    pick = max(cands, key=lambda k: res[k]["is"]["sharpe"])
    f, band, fast = pick.split("|"); f = int(f); band = float(band); fast = int(fast)
    f_lo = max(1, int(round(f * 0.8))) if f > 1 else 1; f_hi = int(round(f * 1.2)) if f > 1 else 2
    shakes = {}
    for lab, kw in ((f"f {f_lo}", dict(f=f_lo)), (f"f {f_hi}", dict(f=f_hi)),
                    (f"밴드 {band * 0.8:.2f}", dict(band=band * 0.8)), (f"밴드 {band * 1.2:.2f}", dict(band=band * 1.2)),
                    ("판정일 반 칸 밀기", dict(phase=max(1, f // 2))),
                    ("급할 땐 바로 반대로", dict(fast=1 - fast)),
                    ("칸×0.8", dict(sleeve=SLEEVE * 0.8)), ("칸×1.2", dict(sleeve=SLEEVE * 1.2)),
                    ("하루 늦게", dict(lag=2)), ("비용 0.25%", dict(cost=0.0025))):
        a = dict(f=f, band=band, fast=fast); a.update(kw)
        r, turn, _ = run(a.pop('f'), a.pop('band'), a.pop('fast'), **a)
        e = ev(r, turn); shakes[lab] = {"oos": e["oos"], "like": e["like"], "turn_oos_pct": e.get("turn_oos_pct")}
    co = res["CUR"]["oos"]; po = res[pick]["oos"]; s = so["oos"]

    def ok3(o):
        return bool(o and o["cagr"] - s["cagr"] >= 0.5 and o["mdd"] > s["mdd"] and o["sharpe"] > co["sharpe"])
    shake_core = {k: v for k, v in shakes.items() if k not in ("비용 0.25%", "급할 땐 바로 반대로")}
    shake_ok = all(ok3(v["oos"]) for v in shake_core.values())
    verdict = "pass" if (ok3(po) and shake_ok) else ("maybe" if (po["mdd"] > s["mdd"] and (po["sharpe"] >= co["sharpe"] or po["cagr"] >= s["cagr"])) else "reject")
    a_ = pd.Series([res[k]["is"]["sharpe"] for k in cands]); b_ = pd.Series([res[k]["oos"]["sharpe"] for k in cands])
    best_oos = max(cands, key=lambda k: res[k]["oos"]["sharpe"])
    lk = idx[like & osM]
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M KST"), "to": str(idx[-1].date()),
         "topic": "#49 기본 칸 판정 주기 늦추기(f일마다 판정·밴드 넓히기·급할 땐 바로)", "is": [DM.IS0, DM.IS1], "oos": [DM.OS0, str(idx[-1].date())],
         "frame": "닮은꼴 틀(k1207_dualmom·k1211_vixts 와 같음) — 기본 칸 81% 국면 C·변동성 18% + 킥 칸 19% · 기본 칸만 바꿈 · 남는 몫 BIL · 그날 종가 판단·다음 날 종가부터 · 비용 0.1%",
         "grid": "f 1·5·10·21 × 밴드 0.05·0.10·0.15 × 급할 땐 바로 0/1 = 24 (키 f|band|fast · f=1 이면 fast 의미 없음)",
         "limits": "기본 칸 비중은 판정 사이 고정(값 흘러감 무시 — 지금 틀과 같음) · 판정일은 거래일 순번 기준 · 회전 줄임 효과는 비용 0.1% 가정에 따라 달라짐(0.25% 흔들기 참고)",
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
