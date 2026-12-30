"""🌙 12/30 킥 밤 연구 #61 🗳️ 브레이크 투표
질문: 국면 C(200일선) 하나로 기본 칸 주식 몫을 줄이는 대신, 4개 신호 중 k개 이상이 「나쁨」일 때만 줄이면
      (① 국면 C 꺼짐 ② 신용 HYG÷IEF 가 Lc일 평균 아래 ③ VIX÷VIX3M 의 s일 평균 > 1 ④ 섹터 9개 중 200일선 위 비율 < th)
      낙폭은 S&P 보다 작게 남으면서 수익 S&P +0.5%p·샤프 지금 킥 위가 되나?
틀 = k1229_quality 와 같은 닮은꼴(k1207_dualmom) — 기본 칸 81% + 킥 칸 19% · 「C 하나·k=1」이 지금 킥
그리드: k 1·2·3·4 × Lc 100·200 × th 0.4·0.5 = 16 (키 k|Lc|th)
고르기: 앞 구간(2008-07~2016) 샤프 1등 · 시험 2017~
비용: 회전 × 0.1% · 판단: 그날 종가 → 다음 날 종가부터 · 매수 추천 아님
한계: VIX3M·HYG 자료가 없는 날은 그 표를 「좋음」으로 셈 · 손잡이 3개라 고르기 과적합 주의
출처: Rapach·Strauss·Zhou 2010 "Out-of-Sample Equity Premium Prediction: Combination Forecasts and Links to the Real Economy"
      RFS 23(2) https://doi.org/10.1093/rfs/hhp063
결과: market/lab/k1230_brakevote.json
"""
from __future__ import annotations
import datetime as dt, json, os, sys, time, importlib.util
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1])); sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd

TEST = os.environ.get('LABTEST') == '1'
OUT = Path("market/lab/k1230_brakevote.json")
EXTRA = ['HYG', 'IEF']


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

    # ── 4개 신호 「나쁨」 줄 (그날 종가까지) ──
    def c_bad(L=200):
        m = spy.rolling(L).mean(); m50 = spy.rolling(50).mean()
        reg = (spy > m) & (m50 > m) & (m > m.shift(20))
        return ~reg.values

    avail = {}

    def credit_bad(Lc):
        if 'HYG' not in have or 'IEF' not in have:
            avail['credit'] = False; return np.zeros(len(idx), bool)
        r = (C1['HYG'] / C1['IEF'])
        ma = r.rolling(Lc, min_periods=int(Lc * 0.9)).mean()
        b = (r < ma) & ma.notna()
        avail['credit'] = True
        return b.values

    def vix_bad(s=5, th=1.0):
        v, v3 = ext.get("^VIX"), ext.get("^VIX3M")
        if v is None or v3 is None:
            avail['vix'] = False; return np.zeros(len(idx), bool)
        q = (v.reindex(idx).ffill(limit=5) / v3.reindex(idx).ffill(limit=5)).rolling(s, min_periods=s).mean()
        avail['vix'] = True
        avail['vix_from'] = str(v3.index[0].date())
        return ((q > th) & q.notna()).values

    SECT = [t for t in DM.SECT if t in have]
    abv = pd.DataFrame({t: C1[t] > C1[t].rolling(200, min_periods=180).mean() for t in SECT})
    cnt = pd.DataFrame({t: C1[t].rolling(200, min_periods=180).mean().notna() for t in SECT}).sum(1)
    frac = (abv.sum(1) / cnt.replace(0, np.nan))

    def breadth_bad(th):
        return ((frac < th) & frac.notna()).values

    def votes(k, Lc, th, s=5, cL=200, use=('C', 'credit', 'vix', 'breadth')):
        parts = {'C': c_bad(cL), 'credit': credit_bad(Lc), 'vix': vix_bad(s), 'breadth': breadth_bad(th)}
        n = sum(parts[u].astype(int) for u in use)
        return n < k                                          # True = 주식 몫 그대로(켜짐)

    def sh(a, lag):
        return np.concatenate([np.repeat(a[:1], lag, axis=0), a[:-lag]], axis=0)

    VOLS = {L: ((0.5 * Rk['SPY'] + 0.5 * Rk['QQQ']).rolling(L).std() * np.sqrt(252)).bfill().values for L in (16, 20, 24)}

    def base_reg(REG, lag=1, cost=COST, band=0.05, lb=20):
        eq = np.where(REG, 0.95, 0.63); gd = np.where(REG, 0.05, 0.11)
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
            e["flips_oos_per_yr"] = round(float(np.abs(np.diff(REG[osM].astype(int))).sum() / yrs_os), 1)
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
    # 신호별 「나쁨」 날 비율 · 나쁨일 때 다음 20일 S&P 수익(그 신호가 정말 나쁜 날을 고르는지)
    fwd = (spy.shift(-20) / spy - 1).values * 100
    sig = {'C': c_bad(200), 'credit(200)': credit_bad(200), 'credit(100)': credit_bad(100), 'vix': vix_bad(5),
           'breadth(0.5)': breadth_bad(0.5), 'breadth(0.4)': breadth_bad(0.4)}
    sd = {}
    for nm, b in sig.items():
        d = {}
        for lab, M in (("is", isM), ("oos", osM)):
            mb = M & b & ~np.isnan(fwd); mg = M & ~b & ~np.isnan(fwd)
            d[lab] = {"bad_pct": round(float(b[M].mean() * 100), 1),
                      "fwd20_bad": round(float(np.nanmean(fwd[mb])), 2) if mb.sum() > 20 else None,
                      "fwd20_good": round(float(np.nanmean(fwd[mg])), 2) if mg.sum() > 20 else None}
        sd[nm] = d
    extra["signals"] = sd
    for k in (1, 2, 3, 4):
        for Lc in (100, 200):
            for th in (0.4, 0.5):
                key = f"{k}|{Lc}|{th}"
                REG = votes(k, Lc, th)
                r, turn = run(REG)
                res[key] = ev(r, turn, REG)
                print(key, res[key]["oos"], res[key]["turn_oos_pct"], res[key]["on_oos_pct"], round(time.time() - t0), flush=True)
    # 견줌: C 빼고 3개 투표(k 1·2)
    ctrl = {}
    for k in (1, 2):
        REG = votes(k, 200, 0.5, use=('credit', 'vix', 'breadth'))
        r, turn = run(REG); ctrl[f"C 뺀 3표 k={k}"] = ev(r, turn, REG)
    extra["controls"] = ctrl
    extra["avail"] = avail
    so = ev(spy_r)
    cands = [k for k in res if "|" in k]
    pick = max(cands, key=lambda k: res[k]["is"]["sharpe"])
    _p = pick.split("|"); k0, L0, t0_ = int(_p[0]), int(_p[1]), float(_p[2])
    shakes = {}
    sl = [(f"신용 {int(L0 * 0.8)}일", dict(Lc=int(L0 * 0.8))), (f"신용 {int(L0 * 1.2)}일", dict(Lc=int(L0 * 1.2))),
          (f"폭 {t0_ * 0.8:.2f}", dict(th=t0_ * 0.8)), (f"폭 {t0_ * 1.2:.2f}", dict(th=t0_ * 1.2)),
          ("VIX 4일", dict(s=4)), ("VIX 6일", dict(s=6)),
          ("200일선→160", dict(cL=160)), ("200일선→240", dict(cL=240))]
    for lab, kq in sl:
        a = dict(k=k0, Lc=L0, th=t0_); a.update(kq)
        REG = votes(**a); r, turn = run(REG)
        e = ev(r, turn, REG); shakes[lab] = {kk: e.get(kk) for kk in ("is", "oos", "like", "y2022", "turn_oos_pct", "on_oos_pct")}
    REGp = votes(k0, L0, t0_)
    for lab, kq in (("칸×0.8", dict(sleeve=SLEEVE * 0.8)), ("칸×1.2", dict(sleeve=SLEEVE * 1.2)),
                    ("하루 늦게", dict(lag=2)), ("비용 0.25%", dict(cost=0.0025)), ("창 16일", dict(lb=16)), ("창 24일", dict(lb=24))):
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
    for k in (1, 2, 3, 4):
        ks = [c for c in cands if c.startswith(f"{k}|")]
        byk[str(k)] = {m: round(float(np.mean([res[c]["oos"][m] for c in ks])), 3) for m in ("cagr", "mdd", "sharpe")}
        byk[str(k)]["on_oos_pct"] = round(float(np.mean([res[c]["on_oos_pct"] for c in ks])), 1)
    lk = idx[like & osM]
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M KST"), "to": str(idx[-1].date()),
         "topic": "#61 브레이크 투표", "is": [DM.IS0, DM.IS1], "oos": [DM.OS0, str(idx[-1].date())],
         "frame": "닮은꼴 틀(k1229 와 같음) — 기본 칸 81% + 킥 칸 19% · 국면 켜짐 = 「나쁨」 표 < k · 그날 종가 판단·다음 날 종가부터 · 비용 0.1%",
         "grid": "k 1·2·3·4 × 신용 Lc 100·200 × 섹터 폭 th 0.4·0.5 (키 k|Lc|th) · VIX 5일 평균 > 1",
         "limits": "VIX3M·HYG 없는 날은 「좋음」 · 손잡이 3개 과적합 주의",
         "missing": [t for t in allt if t not in have], "test_mode": TEST,
         "like_doc": like_doc, "like_from": str(lk[0].date()) if len(lk) else None, "like_to": str(lk[-1].date()) if len(lk) else None,
         "spy": so, "pick": pick, "best_oos": best_oos, "res": res, "extra": extra, "by_k": byk,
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
