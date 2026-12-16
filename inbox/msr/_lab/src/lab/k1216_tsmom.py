"""🌙 12/16 킥 밤 연구 #51 🧭 시계열 모멘텀 기본 칸
질문: 기본 칸(81%)의 국면 C 판정 대신, SPY·QQQ·GLD·IEF 를 각각 「지난 L일 수익 > 같은 기간 BIL 수익」일 때만 담고(아니면 그 몫 BIL),
      자산마다 변동성 맞춤(선택)하면 S&P 를 안전하게 이기나?
틀 = k1215_varmgd 와 같은 닮은꼴(k1207_dualmom) — 기본 칸 81% + 킥 칸 19% · 기본 칸만 바꿈 · 남는 몫 BIL
그리드: 섞기 A(SPY .35·QQQ .35·GLD .15·IEF .15)·B(각 .25) × L 126·252 × 자산별 변동성 목표 없음·0.15·0.20 × 다시 맞추기 매일(밴드 0.05)·21일 = 24
       (키 mix|L|tv|reb)
판단: 그날 종가 → 다음 날 종가부터 · 비용 0.1% · 2008-07~2016 샤프로 고르고 2017~ 시험 · 매수 추천 아님
출처: Moskowitz·Ooi·Pedersen 2012 J. Financial Economics 104(2) 228-250 "Time series momentum" https://doi.org/10.1016/j.jfineco.2011.11.003
결과: market/lab/k1216_tsmom.json
"""
from __future__ import annotations
import datetime as dt, json, os, sys, time, importlib.util
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1])); sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd

TEST = os.environ.get('LABTEST') == '1'
OUT = Path("market/lab/k1216_tsmom.json")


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
    C1['IEF'] = C1['IEF'].ffill().bfill()
    spy = C1['SPY']
    AS = ['SPY', 'QQQ', 'GLD', 'IEF']
    Rc = C1[AS + ['BIL']].pct_change().fillna(0.0)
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
    RR = Rc[AS].values; bil_r = Rc['BIL'].values
    MIX = {"A": np.array([0.35, 0.35, 0.15, 0.15]), "B": np.array([0.25, 0.25, 0.25, 0.25])}
    VOL60 = (Rc[AS].rolling(60).std() * np.sqrt(252)).bfill().values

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

    def base_v(mix, L, tv, reb, lag=1, cost=COST, band=0.05, thr_bil=True):
        L = int(L)
        ra = (C1[AS] / C1[AS].shift(L) - 1).values
        rbil = (C1['BIL'] / C1['BIL'].shift(L) - 1).values
        sig = ra > (rbil[:, None] if thr_bil else 0.0)
        sig = np.where(np.isnan(ra), True, sig)                 # 자료 모자라면 담음
        W = MIX[mix][None, :] * sig
        if tv:
            W = W * np.clip(tv / VOL60, 0.0, 1.0)
        reb = int(reb)
        if reb <= 1:
            W = np.column_stack([DM.hold_band(W[:, j], band) for j in range(W.shape[1])])
        else:
            Wk = W.copy()
            for i in range(len(W)):
                if i % reb != 0 and i > 0:
                    Wk[i] = Wk[i - 1]
            W = Wk
        Wc = 1 - W.sum(1)

        def sh(a):
            return np.concatenate([np.repeat(a[:1], lag, axis=0), a[:-lag]], axis=0)
        Wh = sh(W); Wch = sh(Wc)
        turn = np.r_[0.0, np.abs(np.diff(Wh, axis=0)).sum(1)]
        r = (Wh * RR).sum(1) + Wch * bil_r - turn * cost
        return r, turn, float(np.mean(W[osM].sum(1))), sig

    def run(mix, L, tv, reb, lag=1, cost=COST, sleeve=SLEEVE, band=0.05, thr_bil=True):
        rb, tb, msc, _ = base_v(mix, L, tv, reb, lag, cost, band, thr_bil)
        r, ts, trades = DM.sim(C, rb, order, None, brk, osM, sleeve, DM.SLOTS, osM, None)
        turn = (1 - sleeve) * tb; turn = turn.copy(); turn[osM] += ts / osM.sum()
        return r, turn, tb, msc

    res = {}; extra = {}
    rc, tsc, trc = DM.sim(C, rb0, order, None, brk, osM, SLEEVE, DM.SLOTS, osM, None)
    tc = (1 - SLEEVE) * tb0; tc = tc.copy(); tc[osM] += tsc / osM.sum()
    res["CUR"] = ev(rc, tc); res["CUR"]["trades"] = len(trc)
    extra["BASE_ONLY_CUR"] = ev(rb0, tb0)
    print("CUR", res["CUR"]["oos"], round(time.time() - t0), flush=True)
    for mix in ("A", "B"):
        for L in (126, 252):
            for tv in (0, 0.15, 0.20):
                for reb in (1, 21):
                    k = f"{mix}|{L}|{tv}|{reb}"
                    r, turn, tb, msc = run(mix, L, tv, reb)
                    res[k] = ev(r, turn)
                    res[k]["base_turn_oos_pct"] = round(float(tb[osM].sum() / yrs_os * 100), 0)
                    res[k]["mean_invested_oos"] = round(msc, 3)
                    print(k, res[k]["oos"], res[k]["turn_oos_pct"], round(time.time() - t0), flush=True)
    so = ev(spy_r)
    cands = [k for k in res if "|" in k]
    pick = max(cands, key=lambda k: res[k]["is"]["sharpe"])
    mix, L, tv, reb = pick.split("|"); L = int(L); tv = float(tv); reb = int(reb)
    rbp, tbp, _, sigp = base_v(mix, L, tv, reb)
    extra["BASE_ONLY_pick"] = ev(rbp, tbp)
    extra["sig_on_share_oos"] = {a: round(float(sigp[osM, j].mean()), 3) for j, a in enumerate(AS)}
    shakes = {}
    sl = [(f"L {round(L * 0.8)}", dict(L=round(L * 0.8))), (f"L {round(L * 1.2)}", dict(L=round(L * 1.2)))]
    if tv:
        sl += [(f"목표 {tv * 0.8:.3f}", dict(tv=tv * 0.8)), (f"목표 {tv * 1.2:.3f}", dict(tv=tv * 1.2))]
    if reb > 1:
        sl += [(f"주기 {round(reb * 0.8)}", dict(reb=round(reb * 0.8))), (f"주기 {round(reb * 1.2)}", dict(reb=round(reb * 1.2)))]
    else:
        sl += [("밴드 0.04", dict(band=0.04)), ("밴드 0.06", dict(band=0.06))]
    sl += [("기준 0(BIL 대신)", dict(thr_bil=False)), ("칸×0.8", dict(sleeve=SLEEVE * 0.8)), ("칸×1.2", dict(sleeve=SLEEVE * 1.2)),
           ("하루 늦게", dict(lag=2)), ("비용 0.25%", dict(cost=0.0025))]
    for lab, kw in sl:
        a = dict(mix=mix, L=L, tv=tv, reb=reb); a.update(kw)
        r, turn, _, _ = run(a.pop('mix'), a.pop('L'), a.pop('tv'), a.pop('reb'), **a)
        e = ev(r, turn); shakes[lab] = {"oos": e["oos"], "like": e["like"], "y2022": e["y2022"], "turn_oos_pct": e.get("turn_oos_pct")}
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
         "topic": "#51 시계열 모멘텀 기본 칸(SPY·QQQ·GLD·IEF 각자 L일 수익 > BIL 일 때만)", "is": [DM.IS0, DM.IS1], "oos": [DM.OS0, str(idx[-1].date())],
         "frame": "닮은꼴 틀(k1207_dualmom·k1215_varmgd 와 같음) — 기본 칸 81% + 킥 칸 19% · 기본 칸을 국면 C 대신 시계열 모멘텀으로 · 남는 몫 BIL · 그날 종가 판단·다음 날 종가부터 · 비용 0.1%",
         "grid": "섞기 A(.35·.35·.15·.15)·B(.25×4) × L 126·252 × 자산별 변동성 목표 0(없음)·0.15·0.20(60일) × 다시 맞추기 1(매일·밴드0.05)·21일 = 24 (키 mix|L|tv|reb)",
         "limits": "변동성 맞춤은 위 한도 1.0(레버리지 없음 — 원 논문은 자산마다 40% 목표로 레버리지) · 4개 자산만(원 논문 58개 선물) · 킥 칸은 그대로",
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
