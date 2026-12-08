"""📈 12/8 16시 — ⚡ 「주식 칸 키우기」 다이얼 (k1208_eqdial)
  사실: ⚡ 닮은꼴 틀(k1207_dualmom)에서 킥 돌파 칸 19% 는 손해(빼면 뒤 +0.12) · 그 자리를 QQQ 로 늘 채우면 30%/40% 뒤 15.78/16.32 (k1208_kickbig2).
  질문: 레버리지 없이 ⚡ 의 주식 몫을 키우는 손잡이 3개 — ① 킥 칸 → QQQ 크기 s ② 변동성 맞춤 목표 tgt(지금 18%) ③ 국면 C 아닐 때 주식 몫 e_off(지금 63%)
        — 를 함께 돌리면 뒤(2017~) +3 이 위험 한도(낙폭 SPY 보다 얕음 · 앞 구간 지금 이상) 안에서 나오나.
  미리 정한 고르기: 앞(2008-07~2016) 연수익이 지금 ⚡ 보다 +1 이상인 판 중 앞 샤프 1등 → 뒤에서 시험.
  흔들기: 손잡이 각각 ±20% · 비용 0.25% · 국면 하루 늦게 · 해별 · 지금과 비슷한 구간(S&P 3년 +30%·10년 금리 4%↑) · 레버리지 없음(합계 ≤ 1)
→ market/lab/k1208_eqdial.json · 매수 추천 아님
"""
from __future__ import annotations
import datetime as dt, json, os, sys, time, importlib.util, itertools
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1])); sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd

OUT = Path("market/lab/k1208_eqdial.json")


def _mod(name, fn):
    spec = importlib.util.spec_from_file_location(name, HERE / fn)
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m


DM = _mod('dm', 'k1207_dualmom.py')
COST = 0.001


def base_var(C, regC, e_on=0.95, g_on=0.05, e_off=0.63, g_off=0.11, tgt=0.18, floor=0.5, cost=COST):
    """k1207_dualmom.base_ret 과 같은 규칙 · 손잡이만 열어 둠(e_on/e_off = SPY½·QQQ½ 합 · tgt ≥ 1 이면 변동성 맞춤 끔)."""
    R = C[['SPY', 'QQQ', 'GLD', 'BIL']].pct_change().fillna(0.0)
    v = (0.5 * R['SPY'] + 0.5 * R['QQQ']).rolling(20).std() * np.sqrt(252)
    if tgt >= 1:
        sc = np.ones(len(C))
    else:
        sc = DM.hold_band(np.clip(tgt / v.bfill().values, floor, 1.0))
    on = np.array([e_on / 2, e_on / 2, g_on]); off = np.array([e_off / 2, e_off / 2, g_off])
    W = np.where(regC[:, None], on[None, :], off[None, :]) * sc[:, None]
    W = W / np.maximum(W.sum(1), 1.0)[:, None]
    Wc = 1 - W.sum(1)
    Wh = np.vstack([W[:1], W[:-1]]); Wch = np.r_[Wc[0], Wc[:-1]]
    turn = np.r_[0.0, np.abs(np.diff(Wh, axis=0)).sum(1)]
    return (Wh * R[['SPY', 'QQQ', 'GLD']].values).sum(1) + Wch * R['BIL'].values - turn * cost


idx_month = None


def mix_run(parts, W, cost=COST):
    n, k = W.shape
    R = np.column_stack(parts)
    w = W[0].copy(); out = np.zeros(n); tgt_prev = W[0].copy(); mon = None
    for i in range(n):
        if i > 0:
            out[i] = float(w @ R[i])
            g = w * (1 + R[i]); s = g.sum(); w = g / s if s > 0 else g
        t = W[i - 1] if i > 0 else W[0]
        m = idx_month[i]
        if np.abs(t - tgt_prev).sum() > 1e-9 or m != mon:
            out[i] -= float(np.abs(t - w).sum()) * cost; w = t.copy(); tgt_prev = t.copy(); mon = m
    return out


def main():
    global idx_month
    t0 = time.time()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    out = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M KST"), "topic": "⚡ 주식 칸 키우기 다이얼",
           "note": "틀 = k1207_dualmom 닮은꼴 · 판 이름 S<s>_T<tgt>_O<e_off> = 킥 칸 s% 를 QQQ 로 늘 듦(돌파 칸 없앰) · 기본 칸 변동성 목표 tgt%(100=끔) · "
                   "국면 C 아닐 때 주식 몫 e_off% · CUR = 지금 ⚡ 닮은꼴(돌파 칸 19%) · 다음 날 종가 · 비용 0.1% · 레버리지 없음 · 매수 추천 아님"}
    allt = DM.CORE + [t for t in DM.ETF if t not in DM.CORE]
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
    idx_month = np.asarray(idx.year * 100 + idx.month)
    spy = C1['SPY']
    m200 = spy.rolling(200).mean(); m50 = spy.rolling(50).mean()
    regC = ((spy > m200) & (m50 > m200) & (m200 > m200.shift(20))).fillna(False).values
    regC_lag = np.r_[False, regC[:-1]]
    like = (spy / spy.shift(756) - 1 >= 0.30).fillna(False).values
    like_doc = "S&P 3년 +30%↑"
    if tn is not None:
        like = like & (tn.reindex(idx).ffill().values >= 4.0); like_doc += " · 미 10년 금리 4%↑"
    isM = (idx >= DM.IS0) & (idx <= DM.IS1); osM = idx >= DM.OS0; allM = idx >= DM.IS0
    yr = idx.year
    rq = C1['QQQ'].pct_change().fillna(0).values
    spy_r = spy.pct_change().fillna(0).values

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

    # 지금 ⚡ 닮은꼴
    cols = [t for t in DM.ETF if t in C1.columns]
    C = C1[cols]; win = 252
    brk = (C >= C.rolling(win, min_periods=int(win * 0.8)).max()) & (C.shift(1) < C.shift(1).rolling(win, min_periods=int(win * 0.8)).max())
    order = C.pct_change(63).sub(spy.pct_change(63), axis=0)
    rb0, _ = DM.base_ret(C1[DM.CORE])
    r_cur, _, tr = DM.sim(C, rb0, order, None, brk, allM, DM.SLEEVE, DM.SLOTS, osM, None)
    put("CUR", r_cur)
    put("BASE_ONLY", rb0)
    rb_chk = base_var(C1, regC)
    put("BASE_CHK", rb_chk)       # base_ret 과 같아야 함

    def run(s, tgt, eoff, cost=COST, reg=regC, eon=0.95, gon=0.05, goff=0.11):
        rb = base_var(C1, reg, e_on=eon, g_on=gon, e_off=eoff, g_off=goff, tgt=tgt, cost=cost)
        if s <= 0:
            return rb
        W = np.column_stack([np.full(len(idx), 1 - s), np.full(len(idx), s)])
        return mix_run([rb, rq], W, cost)

    S_ = [0.0, 0.19, 0.30, 0.40, 0.50]; T_ = [0.18, 0.22, 0.26, 1.0]; E_ = [0.63, 0.80, 0.95]
    grid = {}
    for s, tg, eo in itertools.product(S_, T_, E_):
        nm = f"S{int(s*100)}_T{int(tg*100)}_O{int(eo*100)}"
        put(nm, run(s, tg, eo), quiet=True); grid[nm] = (s, tg, eo)
    print("격자 끝", len(grid), round(time.time() - t0), flush=True)
    cur_is = res["CUR"]["is"]["cagr"]
    ok = [k for k in grid if res[k]["is"]["cagr"] >= cur_is + 1.0]
    pick = max(ok, key=lambda k: res[k]["is"]["sharpe"]) if ok else None
    # 참고 고르기 2: 앞 낙폭이 앞 SPY 낙폭 2/3 안(약 −31)인 판 중 앞 연수익 1등
    sp_is = DM.stats(spy_r[isM])
    ok2 = [k for k in grid if res[k]["is"]["mdd"] >= sp_is["mdd"] * 2 / 3]
    pick2 = max(ok2, key=lambda k: res[k]["is"]["cagr"]) if ok2 else None
    out["pick_rule"] = "앞 연수익 ≥ 지금 ⚡ +1 인 판 중 앞 샤프 1등"; out["pick"] = pick
    out["pick2_rule"] = "앞 낙폭이 앞 SPY 낙폭의 2/3 안인 판 중 앞 연수익 1등(참고)"; out["pick2"] = pick2
    shk = {}
    for tag, pk in (("p1", pick), ("p2", pick2)):
        if not pk:
            continue
        s, tg, eo = grid[pk]
        print("고른 판", tag, pk, flush=True)
        for lab, ss, tt, ee in (("s×0.8", s * 0.8, tg, eo), ("s×1.2", min(s * 1.2, 0.9), tg, eo),
                                ("tgt×0.8", s, tg * 0.8 if tg < 1 else 0.8, eo), ("tgt×1.2", s, min(tg * 1.2, 1.0), eo),
                                ("off×0.8", s, tg, eo * 0.8), ("off×1.2", s, tg, min(eo * 1.2, 1.0))):
            nm = f"{tag}_{lab}"; put(nm, run(ss, tt, ee)); shk[nm] = pk
        put(f"{tag}_c25", run(s, tg, eo, cost=0.0025)); shk[f"{tag}_c25"] = pk
        put(f"{tag}_lag", run(s, tg, eo, reg=regC_lag)); shk[f"{tag}_lag"] = pk
        put(f"{tag}_on100", run(s, tg, eo, eon=1.0, gon=0.0)); shk[f"{tag}_on100"] = pk
        put(f"{tag}_nogold", run(s, tg, eo, gon=0.0, goff=0.0)); shk[f"{tag}_nogold"] = pk
    out["shakes"] = shk
    out["spy"] = ev(spy_r); out["qqq"] = ev(rq)
    so = out["spy"]["oos"]; co = res["CUR"]["oos"]
    out["vs"] = {k: {"oos_minus_cur": round(res[k]["oos"]["cagr"] - co["cagr"], 2), "oos_minus_spy": round(res[k]["oos"]["cagr"] - so["cagr"], 2),
                     "is_minus_cur": round(res[k]["is"]["cagr"] - cur_is, 2), "mdd_ok": res[k]["oos"]["mdd"] > so["mdd"]} for k in res}
    keys = ["BASE_ONLY"] + [k for k in (pick, pick2) if k] + ["S40_T18_O63", "S30_T18_O63"]
    out["yr_diff_vs_CUR"] = {k: {y: round(v - res["CUR"]["yr"].get(y, 0), 1) for y, v in res[k]["yr"].items() if y >= 2008} for k in keys if k in res}
    # 앞/뒤 순위 상관(격자)
    a = pd.Series({k: res[k]["is"]["cagr"] for k in grid}); b = pd.Series({k: res[k]["oos"]["cagr"] for k in grid})
    out["is_oos_rank_corr"] = round(float(a.rank().corr(b.rank())), 3)
    lk = idx[like & osM]
    out.update({"like_doc": like_doc, "like_from": str(lk[0].date()) if len(lk) else None, "like_to": str(lk[-1].date()) if len(lk) else None,
                "like_days": int((like & osM).sum()), "is": [DM.IS0, DM.IS1], "oos": [DM.OS0, str(idx[-1].date())],
                "reg_on_oos_pct": round(float(regC[osM].mean() * 100), 1), "secs": round(time.time() - t0)})
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")
    print("끝", pick, res[pick]["oos"] if pick else None, pick2, "secs", out["secs"])


if __name__ == "__main__":
    main()
