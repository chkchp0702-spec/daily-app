"""📈 12/9 12시 — ⚡ 킥 포트에 「월말 흐름」 칸 얹기 (k1209_kickflow)
  사실: 💼·🎯 은 10/29~ 월말 흐름(Q10/28-3 · 연기금 리밸런싱 맞은편)을 쓰는데 ⚡ 은 안 씀(kick.json 에 month_flow 없음).
        흐름 이득 맞대기: 2008~16 26.8bp(t 2.41) · 2017~22 17.9bp · 2023~26 15.0bp(k1118_fastback) · 💼 이득 대부분이 흐름 몫(k1118_portattack).
        12/8 16시: ⚡ 의 「주식 칸 키우기」 손잡이는 전부 샤프를 떨어뜨림(k1208_eqdial) → 이번엔 샤프를 올리는 수익원만 찾음.
  규칙(💼·🎯 과 같은 숫자 · 미리 정함): 달 마지막 K=5 거래일 · 이틀 전 종가 기준 60/40 쏠림 > 0.5%p 면 「주식 → 채권」 —
        주식 칸 e 의 f=100% 를 TLT 로 · < −0.5%p 면 「주식 더」 — 금·현금 칸의 f=100% 를 주식(SPY½·QQQ½)으로. 레버리지 없음.
  체결: 그날 들고 있는 칸은 sig[t](이틀 전 종가 쏠림) — 하루 전 아침에 알고 밤에 장 마감 지정가(LOC)로 넣는 실전과 같음 · 하루 늦음(lag 3) 흔들기.
  미리 정한 후보: CUR_F(지금 ⚡ 닮은꼴 + 흐름 TLT f1.0 K5 th0.5). 참고 격자: 채권 TLT/EDV/IEF × f 0.5/0.8/1.0 × K 4/5/6 · 앞 샤프 1등도 같이.
→ market/lab/k1209_kickflow.json · 매수 추천 아님
"""
from __future__ import annotations
import datetime as dt, json, sys, time, importlib.util, itertools, signal, os
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1])); sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd

OUT = Path("market/lab/k1209_kickflow.json")


def _bye(*_):
    print("시간 초과 25분 — 스스로 끝냄", flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1500)
except Exception:
    pass


def _mod(name, fn):
    spec = importlib.util.spec_from_file_location(name, HERE / fn)
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m


DM = _mod('dm', 'k1207_dualmom.py')
COST = 0.001


# ── k1028_qflow.drifts / make 와 같은 규칙(그대로 옮김) ──
def drifts(C):
    S = C["SPY"].pct_change().fillna(0.0).values; B = C["IEF"].pct_change().fillna(0.0).values
    idx = C.index
    dm = np.zeros(len(idx)); dq = np.zeros(len(idx))
    ms = mb = qs = qb = 1.0
    for i, d in enumerate(idx):
        newm = i == 0 or idx[i - 1].month != d.month
        if newm:
            ms, mb = 0.6, 0.4
            if d.month in (1, 4, 7, 10):
                qs, qb = 0.6, 0.4
        ms *= 1 + S[i]; mb *= 1 + B[i]; qs *= 1 + S[i]; qb *= 1 + B[i]
        dm[i] = ms / (ms + mb) - 0.6; dq[i] = qs / (qs + qb) - 0.6
    return pd.Series(dm, index=idx), pd.Series(dq, index=idx)


def rfe(idx):
    mon = pd.Series(idx.month, index=idx)
    return mon.groupby((mon != mon.shift()).cumsum()).cumcount(ascending=False)


def make(idx, DMs, K=5, th=0.005, lag=2):
    """월 단위(mode M) — +1 = 펀드가 주식 팔 차례(우리는 채권으로) · −1 = 주식 살 차례(우리는 주식 더)."""
    r = rfe(idx)
    pm = DMs.shift(lag).fillna(0.0)
    w = (r < K)
    sig = pd.Series(0.0, index=idx)
    sig[w & (pm > th)] = 1.0; sig[w & (pm < -th)] = -1.0
    return sig.values


def kick_base(C1, regC, sig, rbond, f=1.0, mode="both", tgt=0.18, floor=0.5, cost=COST):
    """k1207_dualmom.base_ret 과 같은 기본 칸 + 흐름. sig 는 '그날 들고 있는 날' 기준(이미 정렬됨)."""
    R = C1[['SPY', 'QQQ', 'GLD', 'BIL']].pct_change().fillna(0.0)
    v = (0.5 * R['SPY'] + 0.5 * R['QQQ']).rolling(20).std() * np.sqrt(252)
    sc = DM.hold_band(np.clip(tgt / v.bfill().values, floor, 1.0))
    on = np.array([0.475, 0.475, 0.05]); off = np.array([0.315, 0.315, 0.11])
    W = np.where(regC[:, None], on[None, :], off[None, :]) * sc[:, None]       # 그날 종가 판단
    Wh = np.vstack([W[:1], W[:-1]])                                            # 다음 날부터 들고 있음
    e = Wh[:, 0] + Wh[:, 1]; g = Wh[:, 2].copy(); c = 1 - e - g; b = np.zeros(len(e))
    if f > 0 and sig is not None:
        up = sig > 0; dn = sig < 0
        if mode in ("both", "sell"):
            b[up] = e[up] * f; e = np.where(up, e * (1 - f), e)
        if mode in ("both", "buy"):
            add = (g + c) * f
            e = np.where(dn, e + add, e); g = np.where(dn, g * (1 - f), g); c = np.where(dn, c * (1 - f), c)
    H = np.column_stack([e / 2, e / 2, g, b, c])
    turn = np.r_[0.0, np.abs(np.diff(H[:, :4], axis=0)).sum(1)]   # base_ret 처럼 현금 다리는 비용 안 셈
    rr = np.column_stack([R['SPY'].values, R['QQQ'].values, R['GLD'].values, rbond, R['BIL'].values])
    return (H * rr).sum(1) - turn * cost, H


def main():
    t0 = time.time()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    out = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M KST"), "topic": "⚡ + 월말 흐름",
           "note": "틀 = k1207_dualmom ⚡ 닮은꼴(기본 칸 SPY½·QQQ½ 95/63% + 금 5/11% · 국면 C · 변동성 18%·하한 0.5 · 킥 돌파 칸 19%) · "
                   "흐름 = k1028_qflow 와 같은 쏠림 계산(월 단위) · CUR = 지금 · CUR_F = 지금 + 흐름 TLT f1.0 K5 th0.5(미리 정한 후보) · "
                   "BASE_F = 킥 칸 없이 기본 칸 + 흐름 · 판 이름 G_<채권>_f<f>_K<K> = 킥 칸 포함 · 비용 0.1% · 레버리지 없음 · 매수 추천 아님"}
    allt = DM.CORE + [t for t in DM.ETF if t not in DM.CORE] + ['TLT', 'EDV', 'IEF']
    O1, C1 = DM.load(allt)
    tn = None
    try:
        import yfinance as yf
        tn = yf.download("^TNX", start="2006-06-01", auto_adjust=False, progress=False)["Close"]
        if isinstance(tn, pd.DataFrame):
            tn = tn.iloc[:, 0]
        tn.index = pd.to_datetime(tn.index).tz_localize(None)
    except Exception as e:  # noqa
        print("TNX 실패", e)
    idx = C1['SPY'].dropna().index
    idx = idx[idx >= '2007-06-01']
    C1 = C1.reindex(idx).ffill(limit=5); O1 = O1.reindex(idx)
    C1['BIL'] = C1['BIL'].ffill().bfill()
    for b in ('TLT', 'EDV', 'IEF'):
        if b not in C1.columns:
            print("채권 없음", b)
    # EDV 상장(2007-12) 전은 TLT 로 채움(앞 구간 2008-07~ 엔 영향 없음)
    if 'EDV' in C1.columns:
        C1['EDV'] = C1['EDV'].fillna(C1['TLT'] * (C1['EDV'].dropna().iloc[0] / C1['TLT'].reindex(C1['EDV'].dropna().index).iloc[0]))
    spy = C1['SPY']
    m200 = spy.rolling(200).mean(); m50 = spy.rolling(50).mean()
    regC = ((spy > m200) & (m50 > m200) & (m200 > m200.shift(20))).fillna(False).values
    like = (spy / spy.shift(756) - 1 >= 0.30).fillna(False).values
    like_doc = "S&P 3년 +30%↑"
    if tn is not None:
        like = like & (tn.reindex(idx).ffill().values >= 4.0); like_doc += " · 미 10년 금리 4%↑"
    isM = (idx >= DM.IS0) & (idx <= DM.IS1); osM = idx >= DM.OS0; allM = idx >= DM.IS0
    yr = idx.year
    spy_r = spy.pct_change().fillna(0).values
    RB = {b: C1[b].pct_change().fillna(0).values for b in ('TLT', 'EDV', 'IEF') if b in C1.columns}
    DMs, _ = drifts(C1)

    def ev(r):
        e = {"is": DM.stats(r[isM]), "oos": DM.stats(r[osM]), "like": DM.stats(r[like & osM]) if (like & osM).sum() > 60 else None,
             "yr": {int(y): round(float((np.prod(1 + r[(yr == y) & allM]) - 1) * 100), 1) for y in sorted(set(yr[allM]))}}
        e["worst_oos"] = min(v for y, v in e["yr"].items() if y >= 2017)
        return e

    res = {}

    def put(nm, r, quiet=False):
        res[nm] = ev(r)
        if not quiet:
            o = res[nm]["oos"]; i_ = res[nm]["is"]
            print(nm, "앞", i_["cagr"], i_["sharpe"], i_["mdd"], "| 뒤", o["cagr"], o["mdd"], o["sharpe"], round(time.time() - t0), flush=True)
        out["res"] = res

    cols = [t for t in DM.ETF if t in C1.columns]
    C = C1[cols]; win = 252
    brk = (C >= C.rolling(win, min_periods=int(win * 0.8)).max()) & (C.shift(1) < C.shift(1).rolling(win, min_periods=int(win * 0.8)).max())
    order = C.pct_change(63).sub(spy.pct_change(63), axis=0)

    def with_kick(rb, sleeve=DM.SLEEVE):
        r, _, _ = DM.sim(C, rb, order, None, brk, allM, sleeve, DM.SLOTS, osM, None)
        return r

    rb0, _ = DM.base_ret(C1[DM.CORE])
    put("CUR", with_kick(rb0))
    put("BASE_ONLY", rb0)
    chk, _ = kick_base(C1, regC, None, RB['TLT'], f=0.0)
    put("BASE_CHK", chk)        # BASE_ONLY 와 같아야 함

    SIG = {}

    def sg(K=5, th=0.005, lag=2):
        k = (K, th, lag)
        if k not in SIG:
            SIG[k] = make(idx, DMs, K=K, th=th, lag=lag)
        return SIG[k]

    def run(bond="TLT", f=1.0, K=5, th=0.005, lag=2, mode="both", kick=True, cost=COST, sleeve=DM.SLEEVE):
        rb, H = kick_base(C1, regC, sg(K, th, lag), RB[bond], f=f, mode=mode, cost=cost)
        return (with_kick(rb, sleeve) if kick else rb), H

    r_main, H_main = run()
    put("CUR_F", r_main)
    put("BASE_F", run(kick=False)[0])
    # 흐름 날 비율 · 맞대기(흐름 날 SPY½QQQ½ − TLT)
    s0 = sg()
    eq = 0.5 * C1['SPY'].pct_change().fillna(0).values + 0.5 * C1['QQQ'].pct_change().fillna(0).values
    edge = {}
    for tag, m in (("앞", isM), ("뒤", osM), ("2023~", idx >= '2023-01-01')):
        mm = m & (s0 != 0)
        x = -s0[mm] * (eq[mm] - RB['TLT'][mm]) * 1e4
        edge[tag] = {"days": int(mm.sum()), "share_pct": round(float(mm.sum() / max(m.sum(), 1) * 100), 1),
                     "bp": round(float(x.mean()), 1) if len(x) else None,
                     "t": round(float(x.mean() / x.std() * np.sqrt(len(x))), 2) if len(x) > 5 else None,
                     "sell_days": int((m & (s0 > 0)).sum()), "buy_days": int((m & (s0 < 0)).sum())}
    out["edge_eq_minus_tlt"] = edge
    out["avg_weights_oos"] = {k: round(float(H_main[osM, i].mean() * 100), 1) for i, k in enumerate(["SPY", "QQQ", "GLD", "BOND", "CASH"])}

    # 흔들기(미리 정한 후보)
    shk = {}
    for nm, kw in (("K4", dict(K=4)), ("K6", dict(K=6)), ("th0.4", dict(th=0.004)), ("th0.6", dict(th=0.006)),
                   ("f0.8", dict(f=0.8)), ("lag3_하루늦음", dict(lag=3)), ("c25", dict(cost=0.0025)),
                   ("sellonly", dict(mode="sell")), ("buyonly", dict(mode="buy")),
                   ("EDV", dict(bond="EDV")), ("IEF", dict(bond="IEF")), ("kick15", dict(sleeve=0.15)), ("kick23", dict(sleeve=0.23))):
        try:
            put("CUR_F_" + nm, run(**kw)[0]); shk["CUR_F_" + nm] = nm
        except Exception as e:  # noqa
            res["CUR_F_" + nm] = {"err": str(e)[:200]}; print(nm, "ERR", e, flush=True)
    put("CUR_c25", with_kick(kick_base(C1, regC, None, RB['TLT'], f=0.0, cost=0.0025)[0]))   # 지금 ⚡ 기본 칸 비용 0.25%(CUR_F_c25 와 맞대기)
    out["shakes"] = shk

    # 참고 격자(킥 칸 포함) — 앞 샤프 1등
    grid = {}
    for bond, f, K in itertools.product([b for b in ('TLT', 'EDV', 'IEF') if b in RB], (0.5, 0.8, 1.0), (4, 5, 6)):
        nm = f"G_{bond}_f{int(f*100)}_K{K}"
        put(nm, run(bond=bond, f=f, K=K)[0], quiet=True); grid[nm] = (bond, f, K)
    print("격자 끝", len(grid), round(time.time() - t0), flush=True)
    pick = max(grid, key=lambda k: res[k]["is"]["sharpe"])
    out["grid_pick_rule"] = "격자(킥 칸 포함) 중 앞(2008-07~2016) 샤프 1등"; out["grid_pick"] = pick
    a = pd.Series({k: res[k]["is"]["sharpe"] for k in grid}); b_ = pd.Series({k: res[k]["oos"]["sharpe"] for k in grid})
    out["grid_is_oos_sharpe_rank_corr"] = round(float(a.rank().corr(b_.rank())), 3)
    out["grid_oos_range"] = [min(res[k]["oos"]["cagr"] for k in grid), max(res[k]["oos"]["cagr"] for k in grid)]
    out["grid_oos_mdd_worst"] = min(res[k]["oos"]["mdd"] for k in grid)

    out["spy"] = ev(spy_r); out["qqq"] = ev(C1['QQQ'].pct_change().fillna(0).values)
    so = out["spy"]["oos"]; co = res["CUR"]["oos"]; ci = res["CUR"]["is"]
    out["vs"] = {k: {"oos_minus_cur": round(res[k]["oos"]["cagr"] - co["cagr"], 2), "oos_minus_spy": round(res[k]["oos"]["cagr"] - so["cagr"], 2),
                     "is_minus_cur": round(res[k]["is"]["cagr"] - ci["cagr"], 2), "sharpe_oos_minus_cur": round(res[k]["oos"]["sharpe"] - co["sharpe"], 3),
                     "mdd_ok": res[k]["oos"]["mdd"] > so["mdd"]} for k in res if "oos" in res[k] and res[k]["oos"]}
    keys = ["CUR_F", "BASE_F", pick, "CUR_F_lag3_하루늦음", "CUR_F_EDV"]
    out["yr_diff_vs_CUR"] = {k: {y: round(v - res["CUR"]["yr"].get(y, 0), 1) for y, v in res[k]["yr"].items()} for k in keys if k in res and "yr" in res[k]}
    lk = idx[like & osM]
    out.update({"like_doc": like_doc, "like_from": str(lk[0].date()) if len(lk) else None, "like_to": str(lk[-1].date()) if len(lk) else None,
                "like_days": int((like & osM).sum()), "is": [DM.IS0, DM.IS1], "oos": [DM.OS0, str(idx[-1].date())],
                "reg_on_oos_pct": round(float(regC[osM].mean() * 100), 1), "secs": round(time.time() - t0)})
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")
    print("끝", res["CUR_F"]["oos"], pick, res[pick]["oos"], "secs", out["secs"])


if __name__ == "__main__":
    main()
