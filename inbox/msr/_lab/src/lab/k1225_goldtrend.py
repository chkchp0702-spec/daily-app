"""🌙 12/25 킥 밤 연구 #58 🪙 금 몫도 추세 따라
질문: 국면 C 때 금 몫 g(5·10·15·20%)를 GLD 추세(200·100일선 위 / 126·252일 수익 > BIL)가 켜졌을 때만 담고,
      꺼지면 그 몫을 QQQ·SPY/QQQ 반반·BIL 로 옮기면 지금 킥(금 늘 5%)보다 안전하게 S&P 를 이기나?
      scope C = 국면 C 때만 금 추세 적용 / both = 국면 off 때 금 11% 도 꺼지면 BIL.
틀 = k1224_lev 와 같은 닮은꼴(k1207_dualmom) — 기본 칸 81% + 킥 칸 19%
그리드: none(늘 금) 4 + g 4 × sig 4 × dest 3 × scope 2 = 100 (키 g|sig|dest|scope)
판단: 그날 종가 → 다음 날 종가부터 · 비용 회전×0.1% · 2008-07~2016 샤프로 고르고 2017~ 시험 · 매수 추천 아님
출처: Erb·Harvey 2013 "The Golden Dilemma" FAJ 69(4) https://doi.org/10.2469/faj.v69.n4.1
결과: market/lab/k1225_goldtrend.json
"""
from __future__ import annotations
import datetime as dt, json, os, sys, time, importlib.util
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1])); sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd

TEST = os.environ.get('LABTEST') == '1'
OUT = Path("market/lab/k1225_goldtrend.json")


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

    Rk = C1[DM.CORE].pct_change().fillna(0.0)
    m200 = spy.rolling(200).mean(); m50 = spy.rolling(50).mean()
    REG = ((spy > m200) & (m50 > m200) & (m200 > m200.shift(20))).values
    VOL = ((0.5 * Rk['SPY'] + 0.5 * Rk['QQQ']).rolling(20).std() * np.sqrt(252)).bfill().values
    R4 = Rk[['SPY', 'QQQ', 'GLD', 'BIL']].values
    gld = C1['GLD']; bilc = C1['BIL']

    def sh(a, lag):
        return np.concatenate([np.repeat(a[:1], lag, axis=0), a[:-lag]], axis=0)

    def gsig(sig, w):
        if sig == 'none':
            return np.ones(len(idx), bool)
        if sig == 'ma':
            s = (gld > gld.rolling(w, min_periods=int(w * 0.8)).mean())
        else:
            s = (gld.pct_change(w) > bilc.pct_change(w))
        return s.fillna(True).values.astype(bool)

    def base_x(g=0.05, sig='none', w=200, dest='QQQ', scope='C', lag=1, cost=COST, band=0.05):
        on = gsig(sig, w)
        eq = np.where(REG, 1 - g, 0.63); gd = np.where(REG, g, 0.11)
        ws = eq * 0.5; wq = eq * 0.5; wg = gd.copy(); wb = np.zeros(len(idx))
        offC = REG & ~on
        if dest == 'QQQ':
            wq = wq + np.where(offC, g, 0)
        elif dest == 'SPLIT':
            ws = ws + np.where(offC, g / 2, 0); wq = wq + np.where(offC, g / 2, 0)
        else:
            wb = wb + np.where(offC, g, 0)
        wg = np.where(offC, 0, wg)
        if scope == 'both':
            offO = (~REG) & ~on
            wb = wb + np.where(offO, 0.11, 0); wg = np.where(offO, 0, wg)
        sc = DM.hold_band(np.clip(0.18 / VOL, 0.5, 1.0), band)
        W = np.column_stack([ws, wq, wg, wb]) * sc[:, None]
        W[:, 3] += 1 - W.sum(1)
        Wh = sh(W, lag)
        turn = np.r_[0.0, np.abs(np.diff(Wh[:, :3], axis=0)).sum(1)]
        r = (Wh * R4).sum(1) - turn * cost
        return r, turn, on

    def ev(r, turn=None):
        e = {"is": DM.stats(r[isM]), "oos": DM.stats(r[osM]),
             "like": DM.stats(r[like & osM]) if (like & osM).sum() > 60 else None,
             "y2022": round(float((np.prod(1 + r[yr == 2022]) - 1) * 100), 2),
             "y2020": round(float((np.prod(1 + r[yr == 2020]) - 1) * 100), 2),
             "y2013": round(float((np.prod(1 + r[yr == 2013]) - 1) * 100), 2),
             "y2008h2": round(float((np.prod(1 + r[(idx >= '2008-07-01') & (idx <= '2008-12-31')]) - 1) * 100), 2)}
        if turn is not None:
            e["turn_oos_pct"] = round(float(turn[osM].sum() / yrs_os * 100), 0)
        return e

    def run(sleeve=SLEEVE, cost=COST, **kw):
        rb, tb, on = base_x(cost=cost, **kw)
        r, tk, trades = DM.sim(C, rb, order, None, brk, osM, sleeve, DM.SLOTS, osM, None)
        turn = (1 - sleeve) * tb; turn = turn.copy(); turn[osM] += tk / osM.sum()
        return r, turn, on

    res = {}; extra = {}
    rc, tsc, trc = DM.sim(C, rb0, order, None, brk, osM, SLEEVE, DM.SLOTS, osM, None)
    tc = (1 - SLEEVE) * tb0; tc = tc.copy(); tc[osM] += tsc / osM.sum()
    res["CUR"] = ev(rc, tc); res["CUR"]["trades"] = len(trc)
    r, turn, _ = run()
    extra["G5none"] = ev(r, turn)
    extra["sanity_cur_same"] = abs(extra["G5none"]["oos"]["cagr"] - res["CUR"]["oos"]["cagr"]) < 0.02
    print("CUR", res["CUR"]["oos"], "G5none", extra["G5none"]["oos"], round(time.time() - t0), flush=True)
    SIGS = {'none': ('none', 0), 'ma200': ('ma', 200), 'ma100': ('ma', 100), 'mom252': ('mom', 252), 'mom126': ('mom', 126)}
    on_pct = {}
    for sk, (sg, w) in SIGS.items():
        o = gsig(sg, w); on_pct[sk] = {"is": round(float(o[isM].mean() * 100), 1), "oos": round(float(o[osM].mean() * 100), 1)}
    extra["gold_on_pct"] = on_pct
    # 금 혼자 구간 수익(켜진 날 vs 꺼진 날, 다음 날 GLD)
    gr = np.r_[R4[1:, 2], 0.0]
    gstat = {}
    for sk, (sg, w) in SIGS.items():
        if sk == 'none':
            continue
        o = gsig(sg, w)
        d = {}
        for nm, M in (("is", isM), ("oos", osM)):
            a = gr[M & o]; b = gr[M & ~o]
            d[nm] = {"on_ann": round(float(a.mean() * 252 * 100), 2) if len(a) else None,
                     "off_ann": round(float(b.mean() * 252 * 100), 2) if len(b) else None}
        gstat[sk] = d
    extra["gold_next_day_by_signal"] = gstat
    for g in (0.05, 0.10, 0.15, 0.20):
        k = f"{g}|none|-|-"
        r, turn, _ = run(g=g)
        res[k] = ev(r, turn)
        for sk in ('ma200', 'ma100', 'mom252', 'mom126'):
            sg, w = SIGS[sk]
            for dest in ('QQQ', 'SPLIT', 'BIL'):
                for scope in ('C', 'both'):
                    k = f"{g}|{sk}|{dest}|{scope}"
                    r, turn, _ = run(g=g, sig=sg, w=w, dest=dest, scope=scope)
                    res[k] = ev(r, turn)
        print(g, round(time.time() - t0), flush=True)
    so = ev(spy_r)
    cands = [k for k in res if "|" in k]
    pick = max(cands, key=lambda k: res[k]["is"]["sharpe"])
    _p = pick.split("|"); g = float(_p[0]); sk = _p[1]
    sg, w = SIGS[sk]
    base = dict(g=g, sig=sg, w=w)
    if sk != 'none':
        base.update(dest=_p[2], scope=_p[3])
    shakes = {}
    sl = [(f"금 {g * 0.8:.3f}", dict(g=g * 0.8)), (f"금 {g * 1.2:.3f}", dict(g=g * 1.2)),
          ("하루 늦게", dict(lag=2)), ("비용 0.25%", dict(cost=0.0025)),
          ("칸×0.8", dict(sleeve=SLEEVE * 0.8)), ("칸×1.2", dict(sleeve=SLEEVE * 1.2))]
    if sk != 'none':
        sl += [(f"창 {int(w * 0.8)}", dict(w=int(w * 0.8))), (f"창 {int(w * 1.2)}", dict(w=int(w * 1.2)))]
        sl += [(f"옮길 곳 {d}", dict(dest=d)) for d in ('QQQ', 'SPLIT', 'BIL') if d != _p[2]]
    for lab, kq in sl:
        a = dict(base); a.update(kq)
        r, turn, _ = run(**a)
        e = ev(r, turn); shakes[lab] = {"is": e["is"], "oos": e["oos"], "like": e["like"], "y2022": e["y2022"], "turn_oos_pct": e.get("turn_oos_pct")}
    co = res["CUR"]["oos"]; po = res[pick]["oos"]; s = so["oos"]

    def ok3(o):
        return bool(o and o["cagr"] - s["cagr"] >= 0.5 and o["mdd"] > s["mdd"] and o["sharpe"] > co["sharpe"])
    shake_core = {k: v for k, v in shakes.items() if k not in ("비용 0.25%",) and "옮길 곳" not in k}
    shake_ok = all(ok3(v["oos"]) for v in shake_core.values())
    verdict = "pass" if (ok3(po) and shake_ok) else ("maybe" if (po["mdd"] > s["mdd"] and (po["sharpe"] >= co["sharpe"] or po["cagr"] >= s["cagr"])) else "reject")
    a_ = pd.Series([res[k]["is"]["sharpe"] for k in cands]); b_ = pd.Series([res[k]["oos"]["sharpe"] for k in cands])
    best_oos = max(cands, key=lambda k: res[k]["oos"]["sharpe"])
    # 신호 종류별 평균(시험 샤프)
    by_sig = {}
    for sk2 in SIGS:
        ks = [k for k in cands if k.split("|")[1] == sk2]
        by_sig[sk2] = {"is_sh": round(float(np.mean([res[k]["is"]["sharpe"] for k in ks])), 3),
                       "oos_sh": round(float(np.mean([res[k]["oos"]["sharpe"] for k in ks])), 3),
                       "oos_cagr": round(float(np.mean([res[k]["oos"]["cagr"] for k in ks])), 2)}
    extra["by_sig"] = by_sig
    lk = idx[like & osM]
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M KST"), "to": str(idx[-1].date()),
         "topic": "#58 금 몫도 추세 따라", "is": [DM.IS0, DM.IS1], "oos": [DM.OS0, str(idx[-1].date())],
         "frame": "닮은꼴 틀(k1224 와 같음) — 기본 칸 81% + 킥 칸 19% · 국면 C 때 금 g, GLD 추세 꺼지면 그 몫을 dest 로 · 그날 종가 판단·다음 날 종가부터 · 비용 0.1%",
         "grid": "g 0.05·0.10·0.15·0.20 × sig none·ma200·ma100·mom252·mom126 × dest QQQ·SPLIT·BIL × scope C·both (키 g|sig|dest|scope)",
         "limits": "ETF 대용 닮은꼴 틀 · GLD 2004~ 라 앞 구간 금 강세(2008~11)·약세(2013) 한 번씩만 · 금이 2017~ 강했던 것을 모른 채 앞 구간으로 고름",
         "missing": [t for t in allt if t not in have], "test_mode": TEST,
         "like_doc": like_doc, "like_from": str(lk[0].date()) if len(lk) else None, "like_to": str(lk[-1].date()) if len(lk) else None,
         "spy": so, "pick": pick, "best_oos": best_oos, "res": res, "extra": extra,
         "shakes": shakes, "shake_ok": shake_ok,
         "n_cands": len(cands),
         "n_beat_sharpe": sum(1 for k in cands if res[k]["oos"]["sharpe"] > co["sharpe"]),
         "n_beat_spy_cagr05": sum(1 for k in cands if res[k]["oos"]["cagr"] - s["cagr"] >= 0.5),
         "n_mdd_ok": sum(1 for k in cands if res[k]["oos"]["mdd"] > s["mdd"]),
         "n_all3": sum(1 for k in cands if ok3(res[k]["oos"])),
         "all3_keys": [k for k in cands if ok3(res[k]["oos"])][:20], "verdict": verdict,
         "rank_corr_is_oos": round(float(a_.rank().corr(b_.rank())), 2), "secs": round(time.time() - t0)}
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1)
    print("S&P", s, "| 지금", co, "| 고른", pick, po, "|", verdict, "shake_ok", shake_ok, "secs", R["secs"])


if __name__ == "__main__":
    main()
