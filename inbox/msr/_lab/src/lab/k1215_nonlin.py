"""🎚 12/15 후보 7 「비선형」 — 선형(릿지 로지스틱)으로 못 잡는 재료 조합이 깊은 장의 3·6개월을 더 잘 가르나
두 가지(미리 정함 · 결과 보고 안 바꿈):
 A. 얕은 나무 묶음(HistGradientBoosting · 깊이 3 · 150번 · 배움 속도 0.05 · 잎 최소 200개 · L2 1.0) — 서버에 scikit-learn 이 없으면 건너뜀
    재료 = 2차(k1130_deep)와 같은 33개 · 배우는 날 = 1년 고점 −15% 아래 · 해마다 다시 배움(그 해 이전 · 답 아는 날까지) → 전부 표본 밖
 B. 재료 2개 구간 표(numpy 만) — 미리 고른 10개 재료(dd·dmax·up·ddur·dsl·m12·g_vix·vr·thr10·d200)의 45쌍 각각
    배운 구간의 3등분 × 3등분 = 9칸 실제 이익 비율(전체 평균 쪽으로 20건만큼 당김)을 확률로 · 해마다 다시 배움.
    쌍 고르기 = 앞(~2014) 3개월 AUC 1등 하나만.
채점: 깊은 날(−20%↓ · 시장마다 5일마다) · 다음 날 종가부터 3개월(주) · 6개월(참고).
미리 정한 기준(바꾸지 않음):
 점수형 — 3개월 AUC 앞·뒤 모두 0.55↑ + 높은 5분위 실제 이익 비율이 낮은 5분위보다 앞·뒤 모두 10%p↑ · 앞·뒤 각 150건↑
   · 손잡이 ±20% 모두 유지: 채점 문턱 −16·−24% + (A) 배움 속도·잎 크기 ×0.8·×1.2 다시 배움 / (B) 당김 16·24건.
 몫 방법(A만 · 2차와 같은 꼴) — 깊은 날(−15%↓)엔 확률 몫(40% → 0 · 70% → 100 · 10% 단위 · 20%p 띠), 그 밖엔 지금 규칙.
   앞·뒤 모두 ① 샤프 나은 시장 과반 ② 평균 연수익 낮지 않음 ③ 평균 최대 낙폭 3%p 넘게 나쁘지 않음
   ④ 깊은 날 100만원 6개월 평균 높은 시장 과반 · 도중 손실 2만원 넘게 나쁘지 않음 + 0 문턱 0.32·0.48 도 유지.
비교 줄: 2차 선형(k1130_deep.walk)을 같은 채점으로.
지금과 비슷한 장만 = 1년 고점 −30% 아래. 5년 구간별 AUC 도 같이.
결과: market/lab/k1215_nonlin.json
"""
import json, os, sys, time, itertools, datetime as dt
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1130_graded as G, k1130_deep as D

FE = D.FE; HS = {"h63": 63, "h126": 126}; SPLIT = G.SPLIT
TRAIN_DD, EVAL_DD = -0.15, -0.20
POOL = ["dd", "dmax", "up", "ddur", "dsl", "m12", "g_vix", "vr", "thr10", "d200"]
TREE = dict(max_depth=3, max_iter=150, learning_rate=0.05, min_samples_leaf=200, l2_regularization=1.0)
FNM = {**G.FN, **D.XF}


def pool(ALL):
    rows = []
    for k, F in ALL.items():
        d = F[F["_ok"] & (F["dd"] <= TRAIN_DD)].copy(); d["_k"] = k
        d["_e"] = False
        ev = np.where((F["dd"] <= EVAL_DD).values)[0]
        mk = pd.Series(False, index=F.index)
        mk.iloc[ev[::5]] = True                       # 시장마다 깊은 날 5일마다
        d["_e"] = mk.reindex(d.index).values
        rows.append(d)
    P = pd.concat(rows); P["_d"] = P.index; P["_y"] = P.index.year
    return P.reset_index(drop=True)


def walk_gen(P, hk, make):
    """make(trX, try) → predict(X) · P 행마다 표본 밖 확률"""
    h = HS[hk]; lab = "_f_" + hk; out = np.full(len(P), np.nan); d = pd.to_datetime(P["_d"])
    for y in sorted(P["_y"].unique()):
        cut = pd.Timestamp(int(y), 1, 1) - pd.Timedelta(days=int(h * 1.5))
        tm = (d <= cut) & P[lab].notna()
        tr = P[tm.values]
        if len(tr) < 2500 or tr["_y"].nunique() < 6: continue
        tr = tr.iloc[::3]
        pred = make(tr, (tr[lab] > 0).astype(int).values)
        te = (P["_y"] == y).values
        out[te] = pred(P[te])
    return out


def mk_tree(**kw):
    from sklearn.ensemble import HistGradientBoostingClassifier as HGB
    def make(tr, y):
        m = HGB(random_state=0, **kw).fit(tr[FE].values, y)
        return lambda X: m.predict_proba(X[FE].values)[:, 1]
    return make


def mk_pair(a, b, shrink=20):
    def make(tr, y):
        base = y.mean(); qa = np.nanquantile(tr[a], [1 / 3, 2 / 3]); qb = np.nanquantile(tr[b], [1 / 3, 2 / 3])
        ia = np.searchsorted(qa, tr[a].values); ib = np.searchsorted(qb, tr[b].values)
        ok = ~(np.isnan(tr[a].values) | np.isnan(tr[b].values)); tab = np.full((3, 3), base)
        for i in range(3):
            for j in range(3):
                m = ok & (ia == i) & (ib == j); n = m.sum()
                tab[i, j] = (y[m].sum() + shrink * base) / (n + shrink)
        def pred(X):
            xa, xb = X[a].values, X[b].values; o = np.full(len(X), base)
            g = ~(np.isnan(xa) | np.isnan(xb))
            o[g] = tab[np.searchsorted(qa, xa[g]), np.searchsorted(qb, xb[g])]
            return o
        return pred
    return make


def mk_logit():
    def make(tr, y):
        Xr = tr[FE]; lo = Xr.quantile(0.01); hi = Xr.quantile(0.99); Xc = Xr.clip(lo, hi, axis=1); mu = Xc.mean(); sd = Xc.std().replace(0, 1).fillna(1)
        w = G.fit_logit(((Xc - mu) / sd).fillna(0.0).values, y.astype(float), lam=10.0)
        def pred(X):
            Z = ((X[FE].clip(lo, hi, axis=1) - mu) / sd).fillna(0.0).values
            return 1 / (1 + np.exp(-np.clip(np.c_[np.ones(len(Z)), Z] @ w, -30, 30)))
        return pred
    return make


def score(P, p, hk, th=EVAL_DD, every=True):
    lab = "_f_" + hk; d = pd.to_datetime(P["_d"]); back = (d >= SPLIT).values
    base = P[lab].notna().values & ~np.isnan(p) & (P["dd"].values <= th)
    if every and th == EVAL_DD: base &= P["_e"].values.astype(bool)
    elif every: base &= (np.arange(len(P)) % 5 == 0)
    out = {}
    for seg, sm in (("front", ~back), ("back", back)):
        m = base & sm; y = (P[lab].values[m] > 0).astype(int); pp = p[m]
        if m.sum() < 30 or np.std(pp) == 0: out[seg] = {"n": int(m.sum())}; continue
        q = pd.qcut(pd.Series(pp).rank(method="first"), 5, labels=False).values
        qr = [round(float(y[q == j].mean() * 100)) for j in range(5)]
        out[seg] = {"n": int(m.sum()), "years": int(pd.Series(P["_y"].values[m]).nunique()), "auc": round(G.auc(pp, y), 3), "q": qr,
                    "diff": qr[4] - qr[0], "base": round(float(y.mean() * 100))}
    return out


def ok(t):
    f, b = t.get("front", {}), t.get("back", {})
    return bool((f.get("auc") or 0) >= 0.55 and (b.get("auc") or 0) >= 0.55 and (f.get("diff") or -99) >= 10 and (b.get("diff") or -99) >= 10
                and f.get("n", 0) >= 150 and b.get("n", 0) >= 150)


def blocks(P, p, hk):
    lab = "_f_" + hk; out = {}
    m0 = P[lab].notna().values & ~np.isnan(p) & P["_e"].values.astype(bool)
    for a in range(1990, 2030, 5):
        m = m0 & (P["_y"].values >= a) & (P["_y"].values < a + 5); y = (P[lab].values[m] > 0).astype(int)
        if m.sum() >= 40 and 0 < y.sum() < len(y): out["%d~%d" % (a, a + 4)] = {"n": int(m.sum()), "auc": round(G.auc(p[m], y), 3)}
    return out


def strategy(PX, ALL, P, p, seg, lo=0.40):
    st = {"markets": {}}; sw, cg, md, w6, dips = [0, 0], [[], []], [[], []], [0, 0], []
    for k, F in ALL.items():
        c = PX[k]; ma = c.rolling(G.IDX[k][2]).mean()
        now = (c > ma).astype(float).where(ma.notna()) * 100
        sel = (P["_k"] == k).values
        ps = pd.Series(np.nan, index=c.index)
        ps.loc[pd.to_datetime(P["_d"].values[sel])] = p[sel]
        t = (np.round(((ps.ewm(span=5).mean() - lo) / 0.30).clip(0, 1) * 10) * 10).where(ps.notna())
        dp = pd.Series(G.band_hold(t.values), index=c.index).where(ps.notna(), now)
        back = c.index >= SPLIT
        m = (back if seg == "back" else ~back) & (np.arange(len(c)) >= 250)
        a_, b_ = G.perf(c, dp, m), G.perf(c, now, m)
        if not a_ or not b_: continue
        dd = F["dd"].values
        ix = [i for i in range(250, len(c) - 127, 5) if m[i] and ps.notna().values[i] and dd[i] <= EVAL_DD]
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
    t0 = time.time(); os.makedirs("market/lab", exist_ok=True)
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "split": SPLIT, "tree": TREE, "pool": POOL,
         "how": "−15%↓ 날로 해마다 다시 배움 · −20%↓ 날(시장마다 5일마다) 채점 · 다음 날 종가부터 · 비용 0.1% · 현금 연 2%", "skip": {}}
    PX, M, VOL = {}, {}, {}
    for k, (tks, nm, L) in G.IDX.items():
        try: PX[k], src = G.fetch(tks); VOL[k] = D.fetch_vol([src])
        except Exception as e: R["skip"][k] = str(e)[:120]
    for k, tks in G.MAC.items():
        try: M[k], _ = G.fetch(tks)
        except Exception as e: R["skip"]["거시 " + k] = str(e)[:80]
    ALL = {k: D.extra(G.features(c, PX, M, k), c, VOL.get(k)) for k, c in PX.items()}
    P = pool(ALL); R["pool_rows"] = int(len(P)); R["t_fetch"] = round(time.time() - t0)
    try:
        import sklearn; R["sklearn"] = sklearn.__version__; has_sk = True
    except Exception as e:
        R["sklearn"] = None; has_sk = False; R["skip"]["sklearn"] = str(e)[:80]
    V = {}; PR = {}
    # 비교: 2차 선형
    for hk in HS:
        PR["logit_" + hk] = walk_gen(P, hk, mk_logit())
    R["logit"] = {hk: score(P, PR["logit_" + hk], hk) for hk in HS}
    # A. 나무 묶음
    if has_sk:
        A = {}
        for hk in HS:
            PR["tree_" + hk] = walk_gen(P, hk, mk_tree(**TREE))
            A[hk] = {"score": score(P, PR["tree_" + hk], hk), "deep30": score(P, PR["tree_" + hk], hk, th=-0.30), "blocks": blocks(P, PR["tree_" + hk], hk)}
        R["t_tree"] = round(time.time() - t0)
        rob = {"dd16": ok(score(P, PR["tree_h63"], "h63", th=-0.16)), "dd24": ok(score(P, PR["tree_h63"], "h63", th=-0.24))}
        for nm_, mul in (("knob08", 0.8), ("knob12", 1.2)):
            kw = dict(TREE); kw["learning_rate"] = TREE["learning_rate"] * mul; kw["min_samples_leaf"] = int(TREE["min_samples_leaf"] * mul)
            pr = walk_gen(P, "h63", mk_tree(**kw)); t_ = score(P, pr, "h63"); rob[nm_] = ok(t_); A["h63_" + nm_] = t_
        A["robust"] = rob
        V["tree_score_h63"] = ok(A["h63"]["score"]); V["tree_score_h126"] = ok(A["h126"]["score"]); V["tree_robust_all"] = all(rob.values())
        # 몫
        sf, of_ = strategy(PX, ALL, P, PR["tree_h63"], "front"); sb, ob = strategy(PX, ALL, P, PR["tree_h63"], "back")
        A["strategy_front"], A["strategy_back"] = sf, sb; V["tree_strategy_front"], V["tree_strategy_back"] = of_, ob
        rs = {}
        for lo in (0.32, 0.48):
            rs["lo%s_front" % lo] = strategy(PX, ALL, P, PR["tree_h63"], "front", lo)[1]; rs["lo%s_back" % lo] = strategy(PX, ALL, P, PR["tree_h63"], "back", lo)[1]
        A["strategy_robust"] = rs; V["tree_strategy_robust"] = rs
        R["A_tree"] = A
    # B. 재료 2개 구간 표
    B = {"pairs": {}}
    for a, b in itertools.combinations(POOL, 2):
        p_ = walk_gen(P, "h63", mk_pair(a, b)); PR["pair_%s|%s" % (a, b)] = p_
        B["pairs"]["%s|%s" % (a, b)] = score(P, p_, "h63")
        if time.time() - t0 > 1000: B["cut_short"] = True; break
    cand = [((v.get("front") or {}).get("auc") or 0, k) for k, v in B["pairs"].items() if (v.get("front") or {}).get("n", 0) >= 150]
    if cand:
        pick = max(cand)[1]; a, b = pick.split("|"); B["pick"] = pick; B["pick_name"] = FNM.get(a, a) + " × " + FNM.get(b, b)
        pk = PR["pair_" + pick]
        B["pick_h63"] = B["pairs"][pick]; B["pick_h126"] = score(P, walk_gen(P, "h126", mk_pair(a, b)), "h126")
        B["pick_deep30"] = score(P, pk, "h63", th=-0.30); B["pick_blocks"] = blocks(P, pk, "h63")
        rob = {"dd16": ok(score(P, pk, "h63", th=-0.16)), "dd24": ok(score(P, pk, "h63", th=-0.24)),
               "shr16": ok(score(P, walk_gen(P, "h63", mk_pair(a, b, 16)), "h63")), "shr24": ok(score(P, walk_gen(P, "h63", mk_pair(a, b, 24)), "h63"))}
        B["robust"] = rob; V["pair_score"] = ok(B["pick_h63"]); V["pair_robust_all"] = all(rob.values())
        top = sorted(cand, reverse=True)[:5]
        B["top5_front"] = [{"pair": k, "front": v, "back": (B["pairs"][k].get("back") or {}).get("auc")} for v, k in top]
        bk = [((v.get("back") or {}).get("auc") or 0) for v in B["pairs"].values()]
        B["back_auc_spread"] = {"min": round(min(bk), 3), "median": round(float(np.median(bk)), 3), "max": round(max(bk), 3), "n_ge055": int(sum(x >= 0.55 for x in bk)), "n": len(bk)}
        fb = [(((v.get("front") or {}).get("auc") or 0) >= 0.55 and ((v.get("back") or {}).get("auc") or 0) >= 0.55) for v in B["pairs"].values()]
        B["n_both_055"] = int(sum(fb))
    R["B_pair"] = B
    tree_sc = bool(V.get("tree_score_h63") and V.get("tree_robust_all"))
    tree_st = bool(V.get("tree_strategy_front") and V.get("tree_strategy_back") and V.get("tree_strategy_robust") and all(V["tree_strategy_robust"].values()))
    pair_sc = bool(V.get("pair_score") and V.get("pair_robust_all"))
    V["pass_tree_score"], V["pass_tree_strategy"], V["pass_pair"] = tree_sc, tree_st, pair_sc
    V["pass"] = bool(tree_sc or tree_st or pair_sc)
    backs = []
    if has_sk: backs += [((R["A_tree"][hk]["score"].get("back") or {}).get("auc") or 0) for hk in HS] + [1 if V.get("tree_strategy_back") else 0]
    if cand: backs.append(((B["pick_h63"].get("back") or {}).get("auc") or 0))
    V["half"] = bool(not V["pass"] and any(x >= 0.55 for x in backs))
    R["verdict"] = V
    # 오늘
    td = {}
    for k, F in ALL.items():
        sel = np.where((P["_k"] == k).values)[0]; i = len(F) - 1; d_last = F.index[i]
        row = {"name": G.IDX[k][1], "last": str(d_last.date()), "dd": round(float(F["dd"].iloc[i] * 100), 1), "deep": bool(F["dd"].iloc[i] <= TRAIN_DD)}
        if len(sel) and pd.Timestamp(P["_d"].values[sel[-1]]) == d_last:
            j = sel[-1]
            for nm_ in ("logit_h63", "logit_h126", "tree_h63", "tree_h126"):
                if nm_ in PR and not np.isnan(PR[nm_][j]): row[nm_] = round(float(PR[nm_][j] * 100))
            if cand and not np.isnan(PR["pair_" + B["pick"]][j]): row["pair_h63"] = round(float(PR["pair_" + B["pick"]][j] * 100))
        td[k] = row
    R["today"] = td; R["t_total"] = round(time.time() - t0)
    json.dump(R, open("market/lab/k1215_nonlin.json", "w"), ensure_ascii=False, indent=1, default=str)
    print("skip", R["skip"]); print("verdict", json.dumps(V, ensure_ascii=False, default=str)); print("t", R["t_total"])
    print("logit", {hk: {s: (R["logit"][hk].get(s) or {}).get("auc") for s in ("front", "back")} for hk in HS})
    if has_sk: print("tree", {hk: {s: (R["A_tree"][hk]["score"].get(s) or {}).get("auc") for s in ("front", "back")} for hk in HS})
    if cand: print("pair", B["pick"], B["pick_h63"])


if __name__ == "__main__":
    main()
