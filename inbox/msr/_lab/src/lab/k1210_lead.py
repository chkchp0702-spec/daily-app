"""🎚 12/10 후보 4 「다른 시장이 먼저 알려 주나」 — 깊이 빠진 장에서 다른 시장·달러 신호로 3·6개월을 가를 수 있나
점수(모두 하루 늦춤 · 방향은 미리 정함 = 클수록 오를 것):
 br_lvl  다른 12곳 중 자기 선 위 시장 비율
 br_chg  그 비율의 20일 변화(좋아지는 중인가)
 us_lvl  미국 3곳(반도체·S&P500·나스닥100) 중 선 위 비율 — 미국 밖 10곳만
 sox     미국 반도체의 50일선까지 거리 — 미국 밖 10곳만
 dx      −(달러지수 20일 변화) = 달러가 꺾이는 중
 krw     −(원/달러 20일 변화) = 원화 강세로 꺾이는 중 — 코스피·코스닥만
채점 우주 = 깊은 날(1년 고점 −20% 아래 · 5거래일마다 · 다음 날 종가부터 3·6개월).
미리 정한 기준(바꾸지 않음): 점수형 — 깊은 날 AUC 앞(~2014)·뒤(2015~) 모두 0.55↑ + 점수 높은 5분위 실제 이익 비율이 낮은 5분위보다 앞·뒤 모두 10%p↑
 (앞·뒤 각 100건↑) · 손잡이 ±20%(문턱 −16·−24% · 창/선 길이 ×0.8·×1.2) 모두 유지.
 고르기는 앞 구간 3개월 AUC 1등 하나만(뒤를 보고 고르지 않음).
 몫 방법(고른 점수 · 깊은 장에서 점수가 앞 구간 깊은 날 상위 20% 문턱 위면 100%, 그 밖엔 지금 규칙) — 뒤 구간에서 지금 규칙보다
 ① 샤프 나은 시장 과반 ② 평균 연수익 낮지 않음 ③ 평균 최대 낙폭 3%p 넘게 나쁘지 않음 ④ 깊은 날 100만원 6개월 평균 높은 시장 과반 · 도중 손실 2만원 넘게 나쁘지 않음.
사건 연구(참고): 미국 반도체가 50일선을 넘은 첫날 · S&P500 이 200일선을 넘은 첫날 · 달러지수 60일 고점에서 −3% 첫날 · 원/달러 60일 고점에서 −3% 첫날(한국)
 → 그 뒤 깊은 장(최근 63일 안 −20%↓)인 시장의 3·6개월 vs 깊은 장 전체.
결과: market/lab/k1210_lead.json
"""
import json, os, sys, datetime as dt
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1130_graded as G, k1130_deep as D

SC = {"br_lvl": "다른 12곳 선 위 비율", "br_chg": "다른 12곳 선 위 비율 20일 변화", "us_lvl": "미국 3곳 선 위 비율(미국 밖만)",
      "sox": "미국 반도체 50일선 거리(미국 밖만)", "dx": "달러지수 꺾임(−20일 변화)", "krw": "원/달러 꺾임(−20일 변화 · 한국만)"}
EVN = {"sox_x": "미국 반도체 50일선 위로 첫날", "sp_x": "S&P500 200일선 위로 첫날", "dx_pk": "달러지수 60일 고점 −3% 첫날", "krw_pk": "원/달러 60일 고점 −3% 첫날(한국)"}
HS = {"h63": 63, "h126": 126}
US = ("sox", "sp500", "nasdaq"); KR = ("kospi", "kosdaq")
SPLIT = G.SPLIT; DD = -0.20


def refractory(flag, n=20):
    out = np.zeros(len(flag), bool); last = -10 ** 9
    for i, f in enumerate(flag):
        if f and i - last > n: out[i] = True; last = i
    return out


def above(s, L):
    ma = s.rolling(L).mean()
    return (s > ma).astype(float).where(ma.notna())


def scores(k, c, PX, M, mult=1.0):
    idx = c.index; S = {}
    L = lambda kk: max(5, int(round(G.IDX[kk][2] * mult)))
    w = max(5, int(round(20 * mult)))
    ab = [G.lag_to(above(PX[k2], L(k2)), idx) for k2 in PX if k2 != k]
    br = pd.concat(ab, axis=1).mean(axis=1) if ab else pd.Series(np.nan, index=idx)
    S["br_lvl"] = br.values; S["br_chg"] = (br - br.shift(w)).values
    if k not in US:
        us = [G.lag_to(above(PX[k2], L(k2)), idx) for k2 in US if k2 in PX]
        S["us_lvl"] = pd.concat(us, axis=1).mean(axis=1).values if us else np.full(len(idx), np.nan)
        sx = PX.get("sox")
        if sx is not None:
            n50 = max(5, int(round(50 * mult)))
            S["sox"] = G.lag_to(sx / sx.rolling(n50).mean() - 1, idx).values
    if M.get("dxy") is not None: S["dx"] = G.lag_to(-(M["dxy"] / M["dxy"].shift(w) - 1), idx).values
    if k in KR and M.get("krw") is not None: S["krw"] = G.lag_to(-(M["krw"] / M["krw"].shift(w) - 1), idx).values
    return S


def events(k, c, PX, M):
    idx = c.index; E = {}
    def cross(s, L):
        ma = s.rolling(L).mean(); a = (s > ma); return refractory((a & ~a.shift(1, fill_value=False) & ma.notna()).values)
    def pk(s):
        hi = s.rolling(60).max(); f = (s <= hi * 0.97); return refractory((f & ~f.shift(1, fill_value=False) & hi.notna()).values)
    def on(flag, s):
        e = pd.Series(flag.astype(float), index=s.index).shift(1)            # 하루 늦춤
        return (e.reindex(e.index.union(idx)).fillna(0).rolling(3, min_periods=1).max().reindex(idx).fillna(0).values > 0)
    if k not in US:
        if "sox" in PX: E["sox_x"] = refractory(on(cross(PX["sox"], 50), PX["sox"]))
        if "sp500" in PX: E["sp_x"] = refractory(on(cross(PX["sp500"], 200), PX["sp500"]))
    if M.get("dxy") is not None: E["dx_pk"] = refractory(on(pk(M["dxy"]), M["dxy"]))
    if k in KR and M.get("krw") is not None: E["krw_pk"] = refractory(on(pk(M["krw"]), M["krw"]))
    return E


def gather(rows, key, h, seg, th):
    sc, y, yrs = [], [], set()
    for k, R in rows.items():
        s = R["S"].get(key)
        if s is None: continue
        dd = R["dd"]; f = R["fwd"][h]; idx = R["idx"]; back = idx >= SPLIT
        segm = back if seg.endswith("back") else ~back
        for i in range(250, len(dd), 5):
            if segm[i] and dd[i] <= th and not np.isnan(f[i]) and not np.isnan(s[i]):
                sc.append(s[i]); y.append(int(f[i] > 0)); yrs.add(idx[i].year)
    return np.array(sc), np.array(y), len(yrs)


def score_tab(rows, key, h, th=DD):
    out = {}
    for seg in ("front", "back", "deep30_front", "deep30_back"):
        tt = -0.30 if seg.startswith("deep30") else th
        sc, y, ny = gather(rows, key, h, seg, tt)
        if len(y) < 100 or np.std(sc) == 0: out[seg] = {"n": int(len(y))}; continue
        q = np.quantile(sc, [0.2, 0.8]); lo = y[sc <= q[0]]; hi = y[sc >= q[1]]
        qs = np.quantile(sc, [0, .2, .4, .6, .8, 1]); rows5 = []
        for a, b in zip(qs[:-1], qs[1:]):
            m = (sc >= a) & (sc <= b); rows5.append(round(float(y[m].mean() * 100)) if m.sum() else None)
        out[seg] = {"n": int(len(y)), "years": ny, "auc": round(G.auc(sc, y), 3), "q5": rows5,
                    "hi": round(float(hi.mean() * 100)) if len(hi) else None, "lo": round(float(lo.mean() * 100)) if len(lo) else None,
                    "diff": round(float((hi.mean() - lo.mean()) * 100), 1) if len(hi) and len(lo) else None, "base": round(float(y.mean() * 100))}
    return out


def ok(t):
    f, b = t.get("front", {}), t.get("back", {})
    return bool((f.get("auc") or 0) >= 0.55 and (b.get("auc") or 0) >= 0.55 and (f.get("diff") or -99) >= 10 and (b.get("diff") or -99) >= 10
                and f.get("n", 0) >= 100 and b.get("n", 0) >= 100)


def event_study(rows, key, h):
    out = {}
    for seg in ("front", "back"):
        ev, base = [], []
        for k, R in rows.items():
            e = R["E"].get(key)
            if e is None: continue
            idx = R["idx"]; f = R["fwd"][h]; dip = R["dip"][h]; ctx = R["ctx"]
            back = idx >= SPLIT; segm = back if seg == "back" else ~back
            for i in range(250, len(f)):
                if not segm[i] or not ctx[i] or np.isnan(f[i]): continue
                if e[i]: ev.append((f[i], dip[i], idx[i].year))
                if i % 5 == 0: base.append((f[i], dip[i]))
        o = {}
        for nm, Lx in (("event", ev), ("all_deep", base)):
            if len(Lx) < 5: o[nm] = {"n": len(Lx)}; continue
            A = np.array([x[:2] for x in Lx]) * 100
            o[nm] = {"n": len(Lx), "up": round(float((A[:, 0] > 0).mean() * 100)), "avg": round(float(A[:, 0].mean()), 1), "dip": round(float(A[:, 1].mean()), 1)}
            if nm == "event": o[nm]["years"] = len(set(x[2] for x in Lx))
        out[seg] = o
    return out


def build(PX, M, mult=1.0):
    rows = {}
    for k, c in PX.items():
        dd = (c / c.rolling(252, min_periods=120).max() - 1).values
        fwd, dip = {}, {}; a = c.values
        for hk, h in HS.items():
            f = np.full(len(a), np.nan); dp = np.full(len(a), np.nan)
            for i in range(len(a) - h - 1):
                p = a[i + 1:i + h + 2] / a[i + 1] - 1; f[i] = p[-1]; dp[i] = min(0.0, p.min())
            fwd[hk] = f; dip[hk] = dp
        ctx = pd.Series(dd).rolling(63, min_periods=1).min().values <= DD
        rows[k] = {"idx": c.index, "dd": dd, "fwd": fwd, "dip": dip, "S": scores(k, c, PX, M, mult), "E": events(k, c, PX, M) if mult == 1.0 else {},
                   "ctx": ctx, "line": G.IDX[k][2], "name": G.IDX[k][1]}
    return rows


def strategy(rows, PX, key, thr, seg):
    st = {"markets": {}}; sw, cg, md, w6, dips = [0, 0], [[], []], [[], []], [0, 0], []
    for k, Rk in rows.items():
        s = Rk["S"].get(key)
        if s is None: continue
        c = PX[k]; L = Rk["line"]; ma = c.rolling(L).mean()
        now = (c > ma).astype(float).where(ma.notna()) * 100
        sig = pd.Series(np.nan_to_num(s, nan=-1e9) >= thr, index=c.index) & pd.Series(Rk["ctx"], index=c.index)
        dp = now.where(~sig, 100.0)
        back = c.index >= SPLIT
        m = (back if seg == "back" else ~back) & (np.arange(len(c)) >= 250)
        a_, b_ = G.perf(c, dp, m), G.perf(c, now, m)
        if not a_ or not b_: continue
        ix = [i for i in range(250, len(c) - 127, 5) if m[i] and Rk["dd"][i] <= DD]
        o = {"dp": a_, "now": b_}
        sw[1] += 1; sw[0] += int(a_["sharpe"] > b_["sharpe"]); cg[0].append(a_["cagr"]); cg[1].append(b_["cagr"]); md[0].append(a_["mdd"]); md[1].append(b_["mdd"])
        if len(ix) >= 8:
            x6, y6 = D.six(c, dp, ix), D.six(c, now, ix); o["six"] = {"n": len(ix), "dp": x6, "now": y6}
            w6[1] += 1; w6[0] += int(x6["avg"] > y6["avg"]); dips.append(x6["dip"] - y6["dip"])
        st["markets"][k] = o
    if not sw[1]: return st, False
    st["sharpe_wins"] = sw; st["cagr"] = [round(float(np.mean(x)), 2) for x in cg]; st["mdd"] = [round(float(np.mean(x)), 1) for x in md]
    st["six_wins"] = w6; st["dip_diff"] = round(float(np.mean(dips)), 1) if dips else None
    okk = bool(sw[0] * 2 > sw[1] and st["cagr"][0] >= st["cagr"][1] and st["mdd"][0] >= st["mdd"][1] - 3
               and w6[0] * 2 > w6[1] and st["dip_diff"] is not None and st["dip_diff"] >= -2)
    return st, okk


def main():
    os.makedirs("market/lab", exist_ok=True)
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "split": SPLIT, "scores": SC, "events": EVN, "dd": DD,
         "how": "깊은 날(−20%↓·5일마다) 점수 = 다른 시장·달러 신호(하루 늦춤) · 다음 날 종가부터 3·6개월 · 비용 0.1% · 현금 연 2%", "skip": {}}
    PX, M = {}, {}
    for k, (tks, nm, L) in G.IDX.items():
        try: PX[k], _ = G.fetch(tks)
        except Exception as e: R["skip"][k] = str(e)[:120]
    for k in ("dxy", "krw"):
        try: M[k], _ = G.fetch(G.MAC[k])
        except Exception as e: R["skip"][k] = str(e)[:120]
    rows = build(PX, M)
    R["score"] = {s: {hk: score_tab(rows, s, hk) for hk in HS} for s in SC}
    R["study"] = {e: {hk: event_study(rows, e, hk) for hk in HS} for e in EVN}
    cand = [((R["score"][s]["h63"]["front"].get("auc") or 0), s) for s in SC if R["score"][s]["h63"]["front"].get("n", 0) >= 300]
    pick = max(cand)[1] if cand else None
    V = {"pick": pick}
    if pick:
        rows8, rows12 = build(PX, M, 0.8), build(PX, M, 1.2)
        for hk in HS:
            V["score_" + hk] = ok(R["score"][pick][hk])
            rob = {"dd16": ok(score_tab(rows, pick, hk, th=-0.16)), "dd24": ok(score_tab(rows, pick, hk, th=-0.24)),
                   "x0.8": ok(score_tab(rows8, pick, hk)), "x1.2": ok(score_tab(rows12, pick, hk))}
            V["robust_" + hk] = rob; V["robust_all_" + hk] = all(rob.values())
        scf, _, _ = gather(rows, pick, "h63", "front", DD)
        thr = float(np.quantile(scf, 0.8)); V["thr_front_top20"] = round(thr, 4)
        stb, okb = strategy(rows, PX, pick, thr, "back"); stf, okf = strategy(rows, PX, pick, thr, "front")
        R["strategy_back"] = stb; R["strategy_front"] = stf; V["strategy_back"] = okb; V["strategy_front"] = okf
        V["pass"] = bool(V["score_h63"] and V["robust_all_h63"] and okb and okf)
        V["half"] = bool(not V["pass"] and (okb or any(((R["score"][pick][hk].get("back") or {}).get("auc") or 0) >= 0.55 for hk in HS)))
    R["verdict"] = V
    td = {}
    for k, Rk in rows.items():
        i = len(Rk["dd"]) - 1
        td[k] = {"name": Rk["name"], "last": str(Rk["idx"][-1].date()), "dd": round(float(Rk["dd"][i] * 100), 1), "deep_ctx": bool(Rk["ctx"][i]),
                 "s": {s: (None if np.isnan(v[i]) else round(float(v[i]), 4)) for s, v in Rk["S"].items()}}
    R["today"] = td
    json.dump(R, open("market/lab/k1210_lead.json", "w"), ensure_ascii=False, indent=1)
    print("skip", R["skip"]); print("verdict", json.dumps(V, ensure_ascii=False))
    for s in SC:
        print(s, {hk: {g: (R["score"][s][hk].get(g) or {}).get("auc") for g in ("front", "back")} for hk in HS})


if __name__ == "__main__":
    main()
