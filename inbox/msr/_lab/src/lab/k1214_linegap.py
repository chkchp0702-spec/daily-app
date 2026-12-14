"""🎚 12/14 후보 6 「선까지 남은 거리」 — 깊이 빠진 장에서 선(지금 규칙의 이동평균)에 가까울수록 3·6개월에 더 올랐나
→ 그렇다면 거리에 따라 10% 단위로 미리 담는 몫이 지금 규칙(선 위 100 · 아래 0)보다 나은가.
점수(미리 정함 · 클수록 오를 것 · 모두 그날 종가까지 · 다음 날 종가부터 셈):
 gap   선 아래 거리 = 종가 ÷ 선 − 1 (음수 · 0 에 가까울수록 높음)
 gapz  같은 거리를 최근 60일 하루 변동폭으로 나눈 것(시장마다 흔들림 크기 맞춤)
 고르기 = 앞(~2014) 3개월 AUC 1등 하나만.
채점 우주 = 깊은 날(1년 고점 −20% 아래 · 5거래일마다) 중 「선 아래」인 날(규칙이 0% 인 날 = 미리 담을지 정하는 날).
미리 정한 기준(바꾸지 않음):
 점수형 — AUC 앞·뒤 모두 0.55↑ + 높은 5분위 실제 이익 비율이 낮은 5분위보다 앞·뒤 모두 10%p↑ · 앞·뒤 각 100건↑
   · 손잡이 ±20%(문턱 −16·−24% · 선 길이 ×0.8·×1.2) 모두 유지.
 몫 방법 — 깊은 장(최근 63일 안 −20%↓)에서 선 아래일 때 몫 = 50 × (1 + 거리 ÷ X) 를 10% 단위로 내림(0~50 · 선에 닿기 전 최대 50) ·
   선 위 100 · 깊은 장 밖은 지금 규칙. X 는 5·10·15% 중 앞 구간 샤프 승수(같으면 연수익)로 고름.
   고른 X 가 뒤·앞 모두 ① 샤프 나은 시장 과반 ② 평균 연수익 낮지 않음 ③ 평균 최대 낙폭 3%p 넘게 나쁘지 않음
   ④ 깊은 날 100만원 6개월 평균 높은 시장 과반 · 도중 손실 2만원 넘게 나쁘지 않음 + X×0.8·×1.2 도 유지.
거리 칸 표(참고): 선 아래 0~2 · 2~5 · 5~10 · 10~20 · 20%↑ + 선 위 · 깊은 날 3·6개월 이익 비율·평균·도중 손실 · 앞/뒤 · 해 수.
지금과 비슷한 장만 = 1년 고점 −30% 아래.
결과: market/lab/k1214_linegap.json
"""
import json, os, sys, datetime as dt
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1130_graded as G, k1130_deep as D

HS = {"h63": 63, "h126": 126}
SPLIT = G.SPLIT; DD = -0.20
SC = {"gap": "선 아래 거리(종가÷선−1)", "gapz": "선 아래 거리 ÷ 최근 60일 하루 변동폭"}
BINS = [(-0.02, 0.0, "선 아래 0~2%"), (-0.05, -0.02, "2~5%"), (-0.10, -0.05, "5~10%"), (-0.20, -0.10, "10~20%"), (-9, -0.20, "20%↑ 아래")]


def auc2(s, y):
    r = pd.Series(s).rank(method="average").values; n1 = int(y.sum()); n0 = len(y) - n1
    return float((r[y == 1].sum() - n1 * (n1 + 1) / 2) / (n1 * n0)) if n1 and n0 else None


def build(PX, lmul=1.0):
    rows = {}
    for k, c in PX.items():
        L = max(5, int(round(G.IDX[k][2] * lmul)))
        ma = c.rolling(L).mean(); gap = (c / ma - 1).values
        vol = c.pct_change().rolling(60, min_periods=40).std().values
        dd = (c / c.rolling(252, min_periods=120).max() - 1).values
        fwd, dip = {}, {}; a = c.values
        for hk, h in HS.items():
            f = np.full(len(a), np.nan); dp = np.full(len(a), np.nan)
            for i in range(len(a) - h - 1):
                p = a[i + 1:i + h + 2] / a[i + 1] - 1; f[i] = p[-1]; dp[i] = min(0.0, p.min())
            fwd[hk] = f; dip[hk] = dp
        ctx = pd.Series(dd).rolling(63, min_periods=1).min().values <= DD
        rows[k] = {"idx": c.index, "dd": dd, "gap": gap, "fwd": fwd, "dip": dip, "ctx": ctx, "L": L, "name": G.IDX[k][1],
                   "S": {"gap": gap, "gapz": gap / np.where(vol > 0, vol, np.nan)}}
    return rows


def gather(rows, key, h, seg, th):
    sc, y, yrs = [], [], set()
    for k, R in rows.items():
        s = R["S"][key]; dd = R["dd"]; f = R["fwd"][h]; idx = R["idx"]; g = R["gap"]; back = idx >= SPLIT
        segm = back if seg.endswith("back") else ~back
        for i in range(250, len(dd), 5):
            if segm[i] and dd[i] <= th and g[i] < 0 and not np.isnan(f[i]) and not np.isnan(s[i]):
                sc.append(s[i]); y.append(int(f[i] > 0)); yrs.add(idx[i].year)
    return np.array(sc), np.array(y), len(yrs)


def score_tab(rows, key, h, th=DD):
    out = {}
    for seg in ("front", "back", "deep30_front", "deep30_back"):
        tt = -0.30 if seg.startswith("deep30") else th
        sc, y, ny = gather(rows, key, h, seg, tt)
        if len(y) < 30 or np.std(sc) == 0: out[seg] = {"n": int(len(y))}; continue
        q = pd.qcut(pd.Series(sc).rank(method="first"), 5, labels=False).values
        qr = [round(float(y[q == j].mean() * 100)) for j in range(5)]
        out[seg] = {"n": int(len(y)), "years": ny, "auc": round(auc2(sc, y), 3), "q": qr, "diff": qr[4] - qr[0], "base": round(float(y.mean() * 100))}
    return out


def ok(t):
    f, b = t.get("front", {}), t.get("back", {})
    return bool((f.get("auc") or 0) >= 0.55 and (b.get("auc") or 0) >= 0.55 and (f.get("diff") or -99) >= 10 and (b.get("diff") or -99) >= 10
                and f.get("n", 0) >= 100 and b.get("n", 0) >= 100)


def bin_table(rows):
    out = {}
    for seg in ("front", "back", "deep30_front", "deep30_back"):
        th = -0.30 if seg.startswith("deep30") else DD
        for lo, hi, nm in BINS + [(0.0, 9, "선 위")]:
            o = {}
            for hk in HS:
                ys, dps, yrs = [], [], set()
                for k, R in rows.items():
                    back = R["idx"] >= SPLIT; segm = back if seg.endswith("back") else ~back
                    for i in range(250, len(R["dd"]), 5):
                        g = R["gap"][i]
                        if segm[i] and R["dd"][i] <= th and not np.isnan(g) and lo <= g < hi and not np.isnan(R["fwd"][hk][i]):
                            ys.append(R["fwd"][hk][i]); dps.append(R["dip"][hk][i]); yrs.add(R["idx"][i].year)
                if ys:
                    o[hk] = {"n": len(ys), "years": len(yrs), "up": round(100 * float(np.mean(np.array(ys) > 0))),
                             "avg": round(100 * float(np.mean(ys)), 1), "dip": round(100 * float(np.mean(dps)), 1)}
            out["%s|%s" % (seg, nm)] = o
    return out


def strategy(rows, PX, seg, X):
    st = {"markets": {}}; sw, cg, md, w6, dips = [0, 0], [[], []], [[], []], [0, 0], []
    for k, Rk in rows.items():
        c = PX[k]; ma = c.rolling(Rk["L"]).mean()
        now = (c > ma).astype(float).where(ma.notna()) * 100
        g = pd.Series(Rk["gap"], index=c.index)
        pre = (np.floor(np.clip(50 * (1 + g / X), 0, 50) / 10) * 10)
        dp = now.copy(); deep = Rk["ctx"] & (g < 0).values & ma.notna().values
        dp[deep] = pre[deep]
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
               and w6[1] > 0 and w6[0] * 2 > w6[1] and st["dip_diff"] is not None and st["dip_diff"] >= -2)
    return st, okk


def main():
    os.makedirs("market/lab", exist_ok=True)
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "split": SPLIT, "scores": SC, "dd": DD,
         "how": "깊은 날(−20%↓·5일마다) 중 선 아래인 날 · 다음 날 종가부터 3·6개월 · 비용 0.1% · 현금 연 2%", "skip": {}}
    PX = {}
    for k in G.IDX:
        try: PX[k], _ = G.fetch(G.IDX[k][0])
        except Exception as e: R["skip"][k] = str(e)[:120]
    rows = build(PX)
    R["score"] = {s: {hk: score_tab(rows, s, hk) for hk in HS} for s in SC}
    R["bins"] = bin_table(rows)
    cand = [((R["score"][s]["h63"]["front"].get("auc") or 0), s) for s in SC if R["score"][s]["h63"]["front"].get("n", 0) >= 100]
    pick = max(cand)[1] if cand else None
    V = {"pick": pick}
    if pick:
        r08, r12 = build(PX, 0.8), build(PX, 1.2)
        for hk in HS:
            V["score_" + hk] = ok(R["score"][pick][hk])
            rob = {"dd16": ok(score_tab(rows, pick, hk, th=-0.16)), "dd24": ok(score_tab(rows, pick, hk, th=-0.24)),
                   "line08": ok(score_tab(r08, pick, hk)), "line12": ok(score_tab(r12, pick, hk))}
            V["robust_" + hk] = rob; V["robust_all_" + hk] = all(rob.values())
    # 몫: 앞에서 X 고르기
    fr = {}
    for X in (0.05, 0.10, 0.15):
        s_, o_ = strategy(rows, PX, "front", X); fr[str(X)] = (s_.get("sharpe_wins", [0, 1])[0], s_.get("cagr", [-99])[0], s_, o_)
    Xp = float(max(fr, key=lambda x: (fr[x][0], fr[x][1])))
    R["strategy_pick_table"] = {x: {"sharpe_wins": v[2].get("sharpe_wins"), "cagr": v[2].get("cagr"), "ok": v[3]} for x, v in fr.items()}
    stf, okf = fr[str(Xp)][2], fr[str(Xp)][3]; stb, okb = strategy(rows, PX, "back", Xp)
    R["strategy_X"] = Xp; R["strategy_back"] = stb; R["strategy_front"] = stf; V["strategy_back"] = okb; V["strategy_front"] = okf
    rob_s = {}
    for mul in (0.8, 1.2):
        rob_s["x%s_back" % mul] = strategy(rows, PX, "back", Xp * mul)[1]; rob_s["x%s_front" % mul] = strategy(rows, PX, "front", Xp * mul)[1]
    V["strategy_robust"] = rob_s
    sc_pass = bool(pick and V.get("score_h63") and V.get("robust_all_h63"))
    st_pass = bool(okb and okf and all(rob_s.values()))
    V["pass_score"] = sc_pass; V["pass_strategy"] = st_pass; V["pass"] = bool(sc_pass or st_pass)
    V["half"] = bool(not V["pass"] and (okb or okf or any(((R["score"][s][hk].get("back") or {}).get("auc") or 0) >= 0.55 for s in SC for hk in HS)))
    R["verdict"] = V
    td = {}
    for k, Rk in rows.items():
        i = len(Rk["dd"]) - 1; g = Rk["gap"][i]
        td[k] = {"name": Rk["name"], "last": str(Rk["idx"][-1].date()), "dd": round(float(Rk["dd"][i] * 100), 1), "deep_ctx": bool(Rk["ctx"][i]),
                 "gap": round(float(g * 100), 1) if not np.isnan(g) else None,
                 "pre_share_X": (float(np.floor(np.clip(50 * (1 + g / Xp), 0, 50) / 10) * 10) if (g < 0 and Rk["ctx"][i]) else (100.0 if g >= 0 else 0.0)) if not np.isnan(g) else None}
    R["today"] = td
    json.dump(R, open("market/lab/k1214_linegap.json", "w"), ensure_ascii=False, indent=1)
    print("skip", R["skip"]); print("verdict", json.dumps(V, ensure_ascii=False))
    for s in SC:
        print(s, {hk: {g: (R["score"][s][hk].get(g) or {}).get("auc") for g in ("front", "back")} for hk in HS})


if __name__ == "__main__":
    main()
