"""🌙 12/23 킥 밤 연구 #56 🌊 길게·짧게 추세 위성
질문: 기본 칸에서 S(10·20%)를 떼어 SPY·TLT·GLD·DBC·UUP 를 「L일 수익 > 현금」이면 사고, 아니면 팔기(공매도, LS) 또는 비우기(LO),
      자산마다 변동성 맞춤(목표 σa ÷ 60일 변동성, 상한 2배, 5등분)으로 담으면 S&P 를 안전하게 이기나?
틀 = k1222_qqqgold 와 같은 닮은꼴(k1207_dualmom) — 기본 칸 81% + 킥 칸 19% · 위성은 기본 칸 안에서 떼어 냄
그리드: S 0.10·0.20 × L 126·252 × LS·LO × σa 0.10·0.15 × 주기 21·5일 = 32 (키 S|L|mode|sa|reb)
비용: 회전 × 0.1% · 공매도 몫에 연 0.5% 빌림 비용 · 사는 몫 합이 1 넘으면 넘는 몫에 BIL+0.5%
판단: 그날 종가 → 다음 날 종가부터 · 2008-07~2016 샤프로 고르고 2017~ 시험 · 매수 추천 아님
출처: Harvey 외 2019 "The Best of Strategies for the Worst of Times" J. Portfolio Management 45(5)
결과: market/lab/k1223_lssat.json
"""
from __future__ import annotations
import datetime as dt, json, os, sys, time, importlib.util
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1])); sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd

TEST = os.environ.get('LABTEST') == '1'
OUT = Path("market/lab/k1223_lssat.json")
SAT = ['SPY', 'TLT', 'GLD', 'DBC', 'UUP']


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
    allt = DM.CORE + [t for t in DM.ETF if t not in DM.CORE] + ['TLT', 'DBC', 'UUP']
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

    def base_x(lag=1, cost=COST, band=0.05):
        eq = np.where(REG, 0.95, 0.63); gd = np.where(REG, 0.05, 0.11)
        sc = DM.hold_band(np.clip(0.18 / VOL, 0.5, 1.0), band)
        W = np.column_stack([eq * 0.5, eq * 0.5, gd]) * sc[:, None]
        Wc = 1 - W.sum(1)
        Wh = sh(W, lag); Wch = sh(Wc, lag)
        turn = np.r_[0.0, np.abs(np.diff(Wh, axis=0)).sum(1)]
        r = (Wh * R3).sum(1) + Wch * bil_r - turn * cost
        return r, turn

    # 위성 재료
    satc = [t for t in SAT if t in have]
    PX = C1[satc]
    RS = PX.pct_change().fillna(0.0).values
    BILP = C1['BIL']
    V60 = (PX.pct_change().rolling(60, min_periods=40).std() * np.sqrt(252))

    def sat_x(L=252, mode='LS', sa=0.10, reb=21, lag=1, cost=COST):
        mom = (PX / PX.shift(L) - 1).values
        bm = (BILP / BILP.shift(L) - 1).values[:, None]
        s = np.where(np.isnan(mom), 0.0, np.where(mom > bm, 1.0, (-1.0 if mode == 'LS' else 0.0)))
        v = V60.values
        w = np.where(np.isnan(v) | (v <= 0), 0.0, np.minimum(sa / np.where(v > 0, v, 1), 2.0)) / len(satc)
        W = s * w
        g = np.abs(W).sum(1)
        W = W * np.where(g > 1.5, 1.5 / np.where(g > 0, g, 1), 1.0)[:, None]
        # reb 일마다만 바꿈
        Wr = W.copy()
        last = W[0].copy()
        for i in range(len(W)):
            if i % reb == 0:
                last = W[i].copy()
            Wr[i] = last
        Wh = sh(Wr, lag)
        turn = np.r_[0.0, np.abs(np.diff(Wh, axis=0)).sum(1)]
        lng = np.clip(Wh, 0, None).sum(1); sht = np.clip(-Wh, 0, None).sum(1)
        r = (Wh * RS).sum(1) + (1 - lng) * bil_r - np.clip(lng - 1, 0, None) * 0.005 / 252 - sht * 0.005 / 252 - turn * cost
        return r, turn, float(np.mean(lng[osM])), float(np.mean(sht[osM]))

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

    def run(S=0.10, L=252, mode='LS', sa=0.10, reb=21, lag=1, cost=COST, sleeve=SLEEVE, sat=None):
        rb, tb = base_x(lag=lag, cost=cost)
        if sat is None:
            rs, ts, _, _ = sat_x(L=L, mode=mode, sa=sa, reb=reb, lag=lag, cost=cost)
        else:
            rs, ts = sat
        rb2 = (1 - S) * rb + S * rs; tb2 = (1 - S) * tb + S * ts
        r, tk, trades = DM.sim(C, rb2, order, None, brk, osM, sleeve, DM.SLOTS, osM, None)
        turn = (1 - sleeve) * tb2; turn = turn.copy(); turn[osM] += tk / osM.sum()
        return r, turn

    res = {}; extra = {}
    rc, tsc, trc = DM.sim(C, rb0, order, None, brk, osM, SLEEVE, DM.SLOTS, osM, None)
    tc = (1 - SLEEVE) * tb0; tc = tc.copy(); tc[osM] += tsc / osM.sum()
    res["CUR"] = ev(rc, tc); res["CUR"]["trades"] = len(trc)
    r, turn = run(S=0.0)
    extra["S0"] = ev(r, turn)
    extra["sanity_cur_same"] = abs(extra["S0"]["oos"]["cagr"] - res["CUR"]["oos"]["cagr"]) < 0.01
    print("CUR", res["CUR"]["oos"], "S0", extra["S0"]["oos"], round(time.time() - t0), flush=True)
    sat_alone = {}
    for S in (0.10, 0.20):
        for L in (126, 252):
            for mode in ('LS', 'LO'):
                for sa in (0.10, 0.15):
                    for reb in (21, 5):
                        k = f"{S}|{L}|{mode}|{sa}|{reb}"
                        rs, ts, lg, st = sat_x(L=L, mode=mode, sa=sa, reb=reb)
                        r, turn = run(S=S, sat=(rs, ts))
                        res[k] = ev(r, turn)
                        sk = f"{L}|{mode}|{sa}|{reb}"
                        if sk not in sat_alone:
                            e = ev(rs, ts); e["long_avg"] = round(lg, 2); e["short_avg"] = round(st, 2)
                            sat_alone[sk] = e
                        print(k, res[k]["oos"], res[k]["turn_oos_pct"], round(time.time() - t0), flush=True)
    extra["sat_alone"] = sat_alone
    ctrl = {}
    for S in (0.10, 0.20):
        r, turn = run(S=S, sat=(bil_r.copy(), np.zeros(len(idx)))); ctrl[f"위성 대신 현금 {S}"] = ev(r, turn)
    extra["controls"] = ctrl
    so = ev(spy_r)
    cands = [k for k in res if "|" in k]
    pick = max(cands, key=lambda k: res[k]["is"]["sharpe"])
    _p = pick.split("|"); S, L, mode, sa, reb = float(_p[0]), int(_p[1]), _p[2], float(_p[3]), int(_p[4])
    base = dict(S=S, L=L, mode=mode, sa=sa, reb=reb)
    shakes = {}
    sl = [(f"S {S * 0.8:.2f}", dict(S=S * 0.8)), (f"S {S * 1.2:.2f}", dict(S=S * 1.2)),
          (f"L {int(L * 0.8)}", dict(L=int(L * 0.8))), (f"L {int(L * 1.2)}", dict(L=int(L * 1.2))),
          (f"σa {sa * 0.8:.2f}", dict(sa=sa * 0.8)), (f"σa {sa * 1.2:.2f}", dict(sa=sa * 1.2)),
          (f"주기 {max(1, int(round(reb * 0.8)))}", dict(reb=max(1, int(round(reb * 0.8))))),
          (f"주기 {int(round(reb * 1.2))}", dict(reb=int(round(reb * 1.2)))),
          ("모드 반대", dict(mode=('LO' if mode == 'LS' else 'LS'))),
          ("칸×0.8", dict(sleeve=SLEEVE * 0.8)), ("칸×1.2", dict(sleeve=SLEEVE * 1.2)),
          ("하루 늦게", dict(lag=2)), ("비용 0.25%", dict(cost=0.0025))]
    for lab, kq in sl:
        a = dict(base); a.update(kq)
        r, turn = run(**a)
        e = ev(r, turn); shakes[lab] = {"is": e["is"], "oos": e["oos"], "like": e["like"], "y2022": e["y2022"], "turn_oos_pct": e.get("turn_oos_pct")}
    co = res["CUR"]["oos"]; po = res[pick]["oos"]; s = so["oos"]

    def ok3(o):
        return bool(o and o["cagr"] - s["cagr"] >= 0.5 and o["mdd"] > s["mdd"] and o["sharpe"] > co["sharpe"])
    shake_core = {k: v for k, v in shakes.items() if k not in ("비용 0.25%", "모드 반대")}
    shake_ok = all(ok3(v["oos"]) for v in shake_core.values())
    verdict = "pass" if (ok3(po) and shake_ok) else ("maybe" if (po["mdd"] > s["mdd"] and (po["sharpe"] >= co["sharpe"] or po["cagr"] >= s["cagr"])) else "reject")
    a_ = pd.Series([res[k]["is"]["sharpe"] for k in cands]); b_ = pd.Series([res[k]["oos"]["sharpe"] for k in cands])
    best_oos = max(cands, key=lambda k: res[k]["oos"]["sharpe"])
    lk = idx[like & osM]
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M KST"), "to": str(idx[-1].date()),
         "topic": "#56 길게·짧게 추세 위성", "is": [DM.IS0, DM.IS1], "oos": [DM.OS0, str(idx[-1].date())],
         "frame": "닮은꼴 틀(k1222 와 같음) — 기본 칸 81% + 킥 칸 19% · 기본 칸에서 S 를 떼어 5자산 추세 위성 · 그날 종가 판단·다음 날 종가부터 · 비용 0.1% · 공매도 연 0.5%",
         "grid": "S 0.10·0.20 × L 126·252 × LS·LO × σa 0.10·0.15 × reb 21·5 (키 S|L|mode|sa|reb)",
         "limits": "실전은 공매도 대신 인버스 ETF 필요 · UUP 는 2007 시작 · 공매도 빌림 비용은 어림 · 자산 5개뿐",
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
