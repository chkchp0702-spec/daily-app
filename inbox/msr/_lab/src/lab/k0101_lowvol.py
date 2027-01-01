"""🌙 1/1 킥 밤 연구 #63 🐢 국면 C 꺼졌을 때만 저변동으로
질문: 국면 C 가 꺼졌을 때(주식 몫 63%)만 그 주식 몫의 SPY(또는 SPY+QQQ) 부분을 저변동(SPLV·USMV) 또는
      방어 섹터(XLP·XLU·XLV 같은 비중, 「DEF」)로 바꾸면 낙폭·2022 손실이 줄면서 수익 S&P +0.5%p·샤프 지금 킥 위가 되나?
틀 = k1229_quality 와 같은 닮은꼴(k1207_dualmom) — 기본 칸 81% + 킥 칸 19% · 「바꾸는 몫 0」이 지금 킥
그리드: X DEF·SPLV·USMV × 범위 spy(SPY 몫만)·eq(SPY+QQQ 몫) × f 0.5·1.0 × 때 off(C 꺼짐만) = 12 + 견줌 DEF 늘 4 (키 X|범위|f|때)
고르기: 앞 구간(2008-07~2016) 샤프 1등 (SPLV 2011-05~·USMV 2011-10~ 상장 전은 DEF 수익으로 채움 — 한계)
비용: 회전 × 0.1% · 판단: 그날 종가 → 다음 날 종가부터 · 매수 추천 아님
출처: Frazzini·Pedersen 2014 "Betting Against Beta" JFE 111(1) https://doi.org/10.1016/j.jfineco.2013.10.005
결과: market/lab/k0101_lowvol.json
"""
from __future__ import annotations
import datetime as dt, json, os, sys, time, importlib.util
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1])); sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd

TEST = os.environ.get('LABTEST') == '1'
OUT = Path("market/lab/k0101_lowvol.json")
XS = ['DEF', 'SPLV', 'USMV']
DEFS = ['XLP', 'XLU', 'XLV']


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
        for t, d0 in (('SPLV', '2011-05-05'), ('USMV', '2011-10-20')):
            if t in C:
                C.loc[C.index < d0, t] = np.nan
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
    allt = DM.CORE + ['SPLV', 'USMV'] + [t for t in DM.ETF if t not in DM.CORE]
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
    R3 = Rk[['SPY', 'QQQ', 'GLD']].values; bil_r = Rk['BIL'].values
    # 바꿀 상품 하루 수익 — DEF = XLP·XLU·XLV 같은 비중(매일 맞춤) · SPLV·USMV 상장 전(또는 빈 날)은 DEF 수익으로 채움
    RX, first, real = {}, {}, {}
    dr = [C1[t].pct_change() for t in DEFS if t in have]
    RX['DEF'] = pd.concat(dr, axis=1).mean(axis=1).fillna(Rk['SPY']).values if dr else Rk['SPY'].values
    first['DEF'] = 'XLP·XLU·XLV'; real['DEF'] = np.ones(len(idx), bool)
    for x in ('SPLV', 'USMV'):
        if x in have:
            px = C1[x]
            rx = px.pct_change()
            ok = px.notna() & px.shift(1).notna()
            RX[x] = np.where(ok.values, rx.fillna(0).values, RX['DEF'])
            fv = px.first_valid_index()
            first[x] = str(fv.date()) if fv is not None else None
            real[x] = ok.values
        else:
            RX[x] = RX['DEF']; first[x] = None; real[x] = np.zeros(len(idx), bool)

    def sh(a, lag):
        return np.concatenate([np.repeat(a[:1], lag, axis=0), a[:-lag]], axis=0)

    VOLS = {L: ((0.5 * Rk['SPY'] + 0.5 * Rk['QQQ']).rolling(L).std() * np.sqrt(252)).bfill().values for L in (16, 20, 24)}

    def base_x(x='DEF', scope='spy', f=0.0, when='off', lag=1, cost=COST, band=0.05, lb=20):
        eq = np.where(REG, 0.95, 0.63); gd = np.where(REG, 0.05, 0.11)
        sc = np.asarray(DM.hold_band(np.clip(0.18 / VOLS[lb], 0.5, 1.0), band))
        fx = np.full(len(idx), f) if when == 'always' else np.where(REG, 0.0, f)
        if scope == 'eq':
            W = np.column_stack([eq * 0.5 * (1 - fx), eq * 0.5 * (1 - fx), gd, eq * fx]) * sc[:, None]
        else:
            W = np.column_stack([eq * 0.5 * (1 - fx), eq * 0.5, gd, eq * 0.5 * fx]) * sc[:, None]
        Wc = 1 - W.sum(1)
        Wh = sh(W, lag); Wch = sh(Wc, lag)
        turn = np.r_[0.0, np.abs(np.diff(Wh, axis=0)).sum(1)]
        R4 = np.column_stack([R3, RX[x]])
        r = (Wh * R4).sum(1) + Wch * bil_r - turn * cost
        return r, turn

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

    def run(x='DEF', scope='spy', f=0.0, when='off', lag=1, cost=COST, sleeve=SLEEVE, lb=20):
        rb, tb = base_x(x=x, scope=scope, f=f, when=when, lag=lag, cost=cost, lb=lb)
        r, tk, trades = DM.sim(C, rb, order, None, brk, osM, sleeve, DM.SLOTS, osM, None)
        turn = (1 - sleeve) * tb; turn = turn.copy(); turn[osM] += tk / osM.sum()
        return r, turn

    res = {}; extra = {"first_day": first,
                       "real_is_pct": {x: round(float(real[x][isM].mean() * 100), 1) for x in XS}}
    rc, tsc, trc = DM.sim(C, rb0, order, None, brk, osM, SLEEVE, DM.SLOTS, osM, None)
    tc = (1 - SLEEVE) * tb0; tc = tc.copy(); tc[osM] += tsc / osM.sum()
    res["CUR"] = ev(rc, tc); res["CUR"]["trades"] = len(trc)
    r, turn = run(f=0.0)
    extra["F0"] = ev(r, turn)
    extra["sanity_cur_same"] = abs(extra["F0"]["oos"]["cagr"] - res["CUR"]["oos"]["cagr"]) < 0.01
    print("CUR", res["CUR"]["oos"], "F0", extra["F0"]["oos"], round(time.time() - t0), flush=True)
    for x in XS:
        for scope in ('spy', 'eq'):
            for f in (0.5, 1.0):
                k = f"{x}|{scope}|{f}|off"
                r, turn = run(x=x, scope=scope, f=f, when='off')
                res[k] = ev(r, turn)
                print(k, res[k]["oos"], res[k]["turn_oos_pct"], round(time.time() - t0), flush=True)
    for scope in ('spy', 'eq'):
        for f in (0.5, 1.0):
            k = f"DEF|{scope}|{f}|always"
            r, turn = run(x='DEF', scope=scope, f=f, when='always')
            res[k] = ev(r, turn)
            print(k, res[k]["oos"], res[k]["turn_oos_pct"], round(time.time() - t0), flush=True)
    # 꺼진 날 비율·꺼진 날만의 수익(그 몫이 실제로 덜 잃었나)
    offM = ~REG
    extra["off_oos_pct"] = round(float(offM[osM].mean() * 100), 1)
    extra["off_days_ann"] = {}
    for x in XS + ['SPY', 'QQQ']:
        rr = RX[x] if x in RX else Rk[x].values
        for nm, msk in (("is", offM & isM), ("oos", offM & osM)):
            extra["off_days_ann"][f"{x}|{nm}"] = round(float(np.mean(rr[msk]) * 252 * 100), 2) if msk.sum() > 20 else None
    so = ev(spy_r)
    # 견줌: 그냥 들고 있기 (상품 자체 vs SPY)
    ctrl = {}
    for x in XS:
        ctrl[f"{x} 들고 있기"] = ev(RX[x])
    extra["controls"] = ctrl
    cands = [k for k in res if "|" in k]
    pk = [k for k in cands if k.endswith("|off")]
    pick = max(pk, key=lambda k: res[k]["is"]["sharpe"])
    _p = pick.split("|"); x0, s0, f0, w0 = _p[0], _p[1], float(_p[2]), _p[3]
    base = dict(x=x0, scope=s0, f=f0, when=w0)
    shakes = {}
    sl = [(f"몫 {f0 * 0.8:.2f}", dict(f=f0 * 0.8))]
    sl.append((f"몫 {min(f0 * 1.2, 1.0):.2f}" if f0 < 1 else f"몫 {f0 * 0.6:.2f}", dict(f=min(f0 * 1.2, 1.0) if f0 < 1 else f0 * 0.6)))
    sl += [("창 16일", dict(lb=16)), ("창 24일", dict(lb=24)),
           ("칸×0.8", dict(sleeve=SLEEVE * 0.8)), ("칸×1.2", dict(sleeve=SLEEVE * 1.2)),
           ("하루 늦게", dict(lag=2)), ("비용 0.25%", dict(cost=0.0025)),
           ("때 반대(늘)", dict(when='always')),
           ("범위 바꿈", dict(scope=('eq' if s0 == 'spy' else 'spy'))),
           ("상품 바꿈", dict(x=('SPLV' if x0 != 'SPLV' else 'DEF')))]
    for lab, kq in sl:
        a = dict(base); a.update(kq)
        r, turn = run(**a)
        e = ev(r, turn); shakes[lab] = {"is": e["is"], "oos": e["oos"], "like": e["like"], "y2022": e["y2022"], "turn_oos_pct": e.get("turn_oos_pct")}
    co = res["CUR"]["oos"]; po = res[pick]["oos"]; s = so["oos"]

    def ok3(o):
        return bool(o and o["cagr"] - s["cagr"] >= 0.5 and o["mdd"] > s["mdd"] and o["sharpe"] > co["sharpe"])
    shake_core = {k: v for k, v in shakes.items() if k not in ("비용 0.25%", "때 반대(늘)", "범위 바꿈", "상품 바꿈")}
    shake_ok = all(ok3(v["oos"]) for v in shake_core.values())
    verdict = "pass" if (ok3(po) and shake_ok) else ("maybe" if (po["mdd"] > s["mdd"] and (po["sharpe"] >= co["sharpe"] or po["cagr"] >= s["cagr"])) else "reject")
    a_ = pd.Series([res[k]["is"]["sharpe"] for k in pk]); b_ = pd.Series([res[k]["oos"]["sharpe"] for k in pk])
    best_oos = max(cands, key=lambda k: res[k]["oos"]["sharpe"])
    lk = idx[like & osM]
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M KST"), "to": str(idx[-1].date()),
         "topic": "#63 국면 C 꺼졌을 때만 저변동", "is": [DM.IS0, DM.IS1], "oos": [DM.OS0, str(idx[-1].date())],
         "frame": "닮은꼴 틀(k1229 와 같음) — 기본 칸 81% + 킥 칸 19% · C 꺼진 날 기본 칸 SPY(또는 SPY+QQQ) 몫 중 f 를 X 로 · 그날 종가 판단·다음 날 종가부터 · 비용 0.1%",
         "grid": "X DEF·SPLV·USMV × 범위 spy·eq × f 0.5·1.0 × off (키 X|범위|f|때) + 견줌 DEF 늘 4 · 고르기는 off 12개",
         "limits": "SPLV 2011-05~·USMV 2011-10~ 라 앞 구간 대부분 DEF(XLP·XLU·XLV)로 채움 · DEF 는 저변동 지수의 대용일 뿐 · ETF 보수는 가격에 들어 있음",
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
