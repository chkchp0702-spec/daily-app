"""🎚 11/30 밤 — 후보 1 「왜 2014 이전엔 거꾸로였나」
2차(k1130_deep · 크게 빠진 날만으로 배운 확률)는 2015~ 엔 맞고(3개월 AUC 0.62) 그 전엔 거꾸로(0.43)였다. 원인을 쪼개 보고, 고치는 방법 8가지를 같은 기준으로 시험한다.
 ① 쪼개 보기: 표본 밖 확률의 AUC 를 5년 구간별 · 시장 묶음별(한국/미국/중국·홍콩/일본)로 · 배운 자료가 어느 묶음에 쏠렸는지(해마다)
 ② 재료 하나씩: 깊은 날에서 재료별 AUC 를 앞·뒤로 — 방향이 뒤집힌 재료 · 앞 구간에 값이 비어 있던 재료(거시 자료는 2006~07년부터)
 ③ 앞에서만 배운 모델 / 뒤에서만 배운 모델의 가중치 부호 비교
 ④ 고치기(전부 해마다 다시 배움 = 표본 밖): base(그대로) · roll12/15/18(최근 N년만으로 배움) · grp(시장 묶음별 따로) · eqw(시장×해 칸마다 같은 무게) ·
    price(가격 재료만 — 비어 있던 거시 재료 뺌) · stable(배운 구간 앞 절반·뒤 절반에서 방향이 같은 재료만) · price_roll15
미리 정한 통과 기준(k1130_deep 과 같음 · 안 바꿈): 깊은 날(−20% 아래) AUC 앞(~2014)·뒤(2015~) 모두 0.55↑ + 5분위 높은 칸 − 낮은 칸 실제 이익 비율 앞·뒤 모두 10%p↑
 + 뒤 구간 깊은 날 100만원 6개월에서 지금 규칙보다 평균 높은 시장 과반 · 도중 손실 2만원 넘게 나쁘지 않음. roll 은 12·15·18 셋 다 넘어야(±20% 손잡이).
결과: market/lab/k1130_whyflip.json
"""
import json, os, sys, datetime as dt
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1130_graded as G, k1130_deep as D

OUT = "market/lab/k1130_whyflip.json"
GR = {"kr": ["kospi", "kosdaq"], "us": ["sox", "sp500", "nasdaq"], "ch": ["shanghai", "shenzhen", "hsi", "hscei", "star50", "chinext", "hstech"], "jp": ["nikkei"]}
GN = {"kr": "한국", "us": "미국", "ch": "중국·홍콩", "jp": "일본"}
K2G = {k: g for g, ks in GR.items() for k in ks}
PRICE = [f for f in D.FE if not f.startswith("g_")]
HKS = ["h63", "h126"]
VAR = {"base": dict(), "roll12": dict(win=12), "roll15": dict(win=15), "roll18": dict(win=18), "grp": dict(by_group=True), "eqw": dict(eqw=True),
       "price": dict(feats=PRICE), "stable": dict(stable=True), "price_roll15": dict(feats=PRICE, win=15)}
VN = {"base": "그대로(2차)", "roll12": "최근 12년만으로 배움", "roll15": "최근 15년만으로 배움", "roll18": "최근 18년만으로 배움", "grp": "시장 묶음별 따로 배움",
      "eqw": "시장×해 칸마다 같은 무게", "price": "가격 재료만", "stable": "방향이 한결같은 재료만", "price_roll15": "가격 재료만 + 최근 15년"}
PERIODS = [(1985, 1994), (1995, 1999), (2000, 2004), (2005, 2009), (2010, 2014), (2015, 2019), (2020, 2024), (2025, 2099)]


def fit_w(X, y, sw=None, lam=10.0, it=40):
    n, k = X.shape; Xb = np.c_[np.ones(n), X]; w = np.zeros(k + 1)
    if sw is None: sw = np.ones(n)
    R = np.eye(k + 1) * lam; R[0, 0] = 0
    for _ in range(it):
        z = np.clip(Xb @ w, -30, 30); p = 1 / (1 + np.exp(-z)); W = np.clip(p * (1 - p), 1e-6, None) * sw
        g = Xb.T @ (sw * (p - y)) + R @ w; Hs = (Xb * W[:, None]).T @ Xb + R
        st = np.linalg.solve(Hs, g); w = w - st
        if np.abs(st).max() < 1e-7: break
    return w


def corr(x, y):
    m = ~np.isnan(x)
    if m.sum() < 60 or np.std(x[m]) == 0 or np.std(y[m]) == 0: return None
    return float(np.corrcoef(x[m], y[m])[0, 1])


def prep(tr, fs):
    Xr = tr[fs]; lo = Xr.quantile(0.01); hi = Xr.quantile(0.99)
    Xc = Xr.clip(lo, hi, axis=1); mu = Xc.mean(); sd = Xc.std().replace(0, 1).fillna(1)
    return ((Xc - mu) / sd).fillna(0.0).values, (lo, hi, mu, sd)


def apply(F, m, fs, st, w):
    lo, hi, mu, sd = st
    Zt = ((F.loc[m, fs].clip(lo, hi, axis=1) - mu) / sd).fillna(0.0).values
    return 1 / (1 + np.exp(-np.clip(np.c_[np.ones(len(Zt)), Zt] @ w, -30, 30)))


def pool(ALL, lab, feats):
    rows = []
    for k, F in ALL.items():
        d = F[F["_ok"] & (F["dd"] <= D.TRAIN_DD)][list(feats) + [lab]].copy(); d["_k"] = k; d["_g"] = K2G[k]; rows.append(d)
    return pd.concat(rows).sort_index()


def walk2(ALL, hk, col, feats=None, win=None, by_group=False, eqw=False, stable=False):
    feats = list(feats or D.FE); h = D.HS[hk]; lab = "_f_" + hk
    P = pool(ALL, lab, feats); info = {}
    for k in ALL: ALL[k][col] = np.nan
    for y in sorted(set(P.index.year)):
        cut = pd.Timestamp(y, 1, 1) - pd.Timedelta(days=int(h * 1.5))
        base = P[(P.index <= cut) & P[lab].notna()]
        if win: base = base[base.index > cut - pd.Timedelta(days=int(365.25 * win))]
        for g in (list(GR) if by_group else [None]):
            tr = base[base["_g"] == g] if g else base
            if len(tr) < (600 if g else 2500) or tr.index.year.nunique() < (5 if g else 6): continue
            tr = tr.iloc[::3]; fs = list(feats)
            yv = (tr[lab] > 0).astype(float).values
            if yv.min() == yv.max(): continue
            if stable:
                a = np.arange(len(tr)) < len(tr) // 2; keep = []
                for f in fs:
                    x = tr[f].values.astype(float); c1 = corr(x[a], yv[a]); c2 = corr(x[~a], yv[~a])
                    if c1 is not None and c2 is not None and c1 * c2 > 0 and min(abs(c1), abs(c2)) >= 0.02: keep.append(f)
                if len(keep) < 3: continue
                fs = keep
            Z, st = prep(tr, fs); sw = None
            if eqw:
                cell = pd.Series([a_ + str(b_) for a_, b_ in zip(tr["_k"].values, tr.index.year)])
                sw = (1.0 / cell.map(cell.value_counts())).values; sw = sw / sw.mean()
            w = fit_w(Z, yv, sw)
            if not g:
                vc = tr["_g"].value_counts(normalize=True)
                info[int(y)] = {"n": int(len(tr)), "base": round(float(yv.mean() * 100)), "share": {GN[q]: round(float(vc.get(q, 0) * 100)) for q in GR}, "feats": len(fs)}
            for k, F in ALL.items():
                if g and K2G[k] != g: continue
                m = (F.index.year == y) & F["_ok"] & (F["dd"] <= D.TRAIN_DD)
                if m.any(): F.loc[m, col] = apply(F, m, fs, st, w)
    return info


def rows_eval(ALL, hk, col=None):
    lab = "_f_" + hk; out = []
    for k, F in ALL.items():
        m = F[lab].notna() & (F["dd"] <= D.EVAL_DD) & F["_ok"]
        if col: m = m & F[col].notna()
        d = F[m].iloc[::5].copy(); d["_k"] = k; d["_g"] = K2G[k]; d["_y"] = (d[lab] > 0).astype(int); out.append(d)
    return pd.concat(out)


def mini(p, y, dates):
    n = len(p)
    if n < 60 or y.min() == y.max(): return {"n": int(n)}
    return {"n": int(n), "years": int(len(set(dates.year))), "base": round(float(y.mean() * 100)), "auc": round(G.auc(p, y), 3)}


def evalv(ALL, hk, col):
    E = rows_eval(ALL, hk, col); p = E[col].values; y = E["_y"].values; back = (E.index >= D.SPLIT)
    o = {"front": D.cal(p[~back], y[~back]), "back": D.cal(p[back], y[back]), "period": {}, "group": {}}
    o["front"]["years"] = int(len(set(E.index[~back].year))); o["back"]["years"] = int(len(set(E.index[back].year)))
    for a, b in PERIODS:
        m = (E.index.year >= a) & (E.index.year <= b)
        if m.any(): o["period"]["%d~%d" % (a, min(b, 2026))] = mini(p[m], y[m], E.index[m])
    for g in GR:
        mg = (E["_g"] == g).values
        o["group"][GN[g]] = {"front": mini(p[mg & ~back], y[mg & ~back], E.index[mg & ~back]), "back": mini(p[mg & back], y[mg & back], E.index[mg & back])}
    return o


def strat(ALL, PX, col):
    """뒤 구간 깊은 날 100만원 6개월: 깊은 날엔 확률 몫(40% → 0 · 70% → 100), 그 밖엔 지금 규칙 vs 지금 규칙"""
    w_, n_, dips, each = 0, 0, [], {}
    for k, F in ALL.items():
        c = PX[k]; L = G.IDX[k][2]; ma = c.rolling(L).mean(); now = (c > ma).astype(float).where(ma.notna()) * 100
        p = F[col]; has = p.notna().values; dd = F["dd"].values
        t = (np.round(((p.ewm(span=5).mean() - 0.40) / 0.30).clip(0, 1) * 10) * 10).where(p.notna())
        dp = pd.Series(G.band_hold(t.values), index=c.index).where(p.notna(), now)
        m = c.index >= D.SPLIT
        ix = [i for i in range(0, len(c) - 127, 5) if m[i] and has[i] and dd[i] <= D.EVAL_DD]
        if len(ix) < 8: continue
        a, b = D.six(c, dp, ix), D.six(c, now, ix)
        n_ += 1; w_ += int(a["avg"] > b["avg"]); dips.append(a["dip"] - b["dip"]); each[k] = {"n": len(ix), "dp": a, "now": b}
    return {"wins": w_, "n": n_, "dip_diff": round(float(np.mean(dips)), 1) if dips else None, "each": each}


def judge(e, s):
    f, b = e["front"], e["back"]
    ok_auc = (f.get("auc") or 0) >= 0.55 and (b.get("auc") or 0) >= 0.55
    ok_sp = (f.get("spread") if f.get("spread") is not None else -99) >= 10 and (b.get("spread") if b.get("spread") is not None else -99) >= 10
    ok_st = s["n"] > 0 and s["wins"] * 2 > s["n"] and s["dip_diff"] is not None and s["dip_diff"] >= -2
    return {"auc": [f.get("auc"), b.get("auc")], "spread": [f.get("spread"), b.get("spread")], "n": [f.get("n"), b.get("n")], "years": [f.get("years"), b.get("years")],
            "strategy_wins": [s["wins"], s["n"]], "dip_diff": s["dip_diff"], "ok_auc": bool(ok_auc), "ok_spread": bool(ok_sp), "ok_strategy": bool(ok_st), "pass": bool(ok_auc and ok_sp and ok_st)}


def main():
    os.makedirs("market/lab", exist_ok=True)
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "split": D.SPLIT, "train_dd": D.TRAIN_DD, "eval_dd": D.EVAL_DD,
         "how": "k1130_deep 과 같은 자료·재료·채점 · 배우는 법만 바꿔 8가지 · 전부 해마다 다시 배운 표본 밖 확률 · 깊은 날(−20% 아래) 5거래일마다 채점",
         "var_names": VN, "group_names": GN, "feat_names": {**G.FN, **D.XF}, "skip": {}, "first": {}, "h": {}}
    PX, M, VOL = {}, {}, {}
    for k, (tks, nm, L) in G.IDX.items():
        try:
            PX[k], src = G.fetch(tks); VOL[k] = D.fetch_vol([src]); R["first"][k] = str(PX[k].index[0].date())
        except Exception as e: R["skip"][k] = str(e)[:120]
    for k, tks in G.MAC.items():
        try: M[k], _ = G.fetch(tks); R["first"]["거시 " + k] = str(M[k].index[0].date())
        except Exception as e: R["skip"]["거시 " + k] = str(e)[:80]
    ALL = {k: D.extra(G.features(c, PX, M, k), c, VOL.get(k)) for k, c in PX.items()}
    for hk in HKS:
        H_ = {"var": {}, "verdict": {}}; lab = "_f_" + hk
        # ④ 고치기 8가지 + base
        for v, kw in VAR.items():
            col = "_q_%s_%s" % (hk, v)
            try:
                info = walk2(ALL, hk, col, **kw)
                e = evalv(ALL, hk, col); s = strat(ALL, PX, col)
                H_["var"][v] = {"eval": e, "strategy": {q: s[q] for q in ("wins", "n", "dip_diff")}}
                H_["verdict"][v] = judge(e, s)
                if v == "base": H_["train_mix"] = {y: info[y] for y in info if y % 5 == 0 or y == max(info)}
            except Exception as ex:
                H_["var"][v] = {"error": str(ex)[:200]}
        # ② 재료 하나씩 (깊은 날 · 앞/뒤)
        E = rows_eval(ALL, hk); back = (E.index >= D.SPLIT); y = E["_y"].values; uni = {}
        for f in D.FE:
            x = E[f].values.astype(float); o = {}
            for seg, m in (("front", ~back), ("back", back)):
                ok = m & ~np.isnan(x)
                o[seg] = {"cover": round(float(ok.sum() / max(1, m.sum()) * 100)), "auc": (round(G.auc(x[ok], y[ok]), 3) if ok.sum() >= 150 and y[ok].min() != y[ok].max() else None)}
            a, b = o["front"]["auc"], o["back"]["auc"]
            o["flip"] = bool(a is not None and b is not None and (a - 0.5) * (b - 0.5) < 0 and min(abs(a - 0.5), abs(b - 0.5)) >= 0.03)
            o["same"] = bool(a is not None and b is not None and (a - 0.5) * (b - 0.5) > 0 and min(abs(a - 0.5), abs(b - 0.5)) >= 0.03)
            uni[f] = o
        H_["uni"] = uni
        H_["uni_summary"] = {"flip": [R["feat_names"][f] for f in D.FE if uni[f]["flip"]], "same": [R["feat_names"][f] for f in D.FE if uni[f]["same"]],
                             "empty_front": [R["feat_names"][f] for f in D.FE if uni[f]["front"]["cover"] < 50]}
        H_["base_rate"] = {"front": round(float(y[~back].mean() * 100)), "back": round(float(y[back].mean() * 100)), "n": [int((~back).sum()), int(back.sum())]}
        # ③ 앞에서만 / 뒤에서만 배운 모델
        try:
            P = pool(ALL, lab, D.FE); P = P[P[lab].notna()]
            gap = pd.Timedelta(days=int(D.HS[hk] * 1.5))
            trF = P[P.index <= pd.Timestamp(D.SPLIT) - gap].iloc[::3]; trB = P[P.index >= D.SPLIT].iloc[::3]
            ZF, stF = prep(trF, D.FE); wF = fit_w(ZF, (trF[lab] > 0).astype(float).values)
            ZB, stB = prep(trB, D.FE); wB = fit_w(ZB, (trB[lab] > 0).astype(float).values)
            Zx = ((E[D.FE].clip(stF[0], stF[1], axis=1) - stF[2]) / stF[3]).fillna(0.0).values; pF = np.c_[np.ones(len(Zx)), Zx] @ wF
            Zx = ((E[D.FE].clip(stB[0], stB[1], axis=1) - stB[2]) / stB[3]).fillna(0.0).values; pB = np.c_[np.ones(len(Zx)), Zx] @ wB
            ws = sorted(D.FE, key=lambda f: -abs(wF[1 + D.FE.index(f)]) - abs(wB[1 + D.FE.index(f)]))
            H_["two_models"] = {"n": [int(len(trF)), int(len(trB))],
                                "front_model_on_back": round(G.auc(pF[back], y[back]), 3), "back_model_on_front_거꾸로본것": round(G.auc(pB[~back], y[~back]), 3),
                                "weights": [{"n": R["feat_names"][f], "front": round(float(wF[1 + D.FE.index(f)]), 2), "back": round(float(wB[1 + D.FE.index(f)]), 2)} for f in ws[:14]],
                                "sign_flip": [R["feat_names"][f] for f in D.FE if wF[1 + D.FE.index(f)] * wB[1 + D.FE.index(f)] < 0 and min(abs(wF[1 + D.FE.index(f)]), abs(wB[1 + D.FE.index(f)])) >= 0.10]}
        except Exception as ex:
            H_["two_models"] = {"error": str(ex)[:200]}
        R["h"][hk] = H_
    # 판정: roll 은 12·15·18 셋 다 넘어야
    V = {}
    for hk in HKS:
        vd = R["h"][hk]["verdict"]; ps = [v for v in vd if vd[v]["pass"]]
        roll_ok = all(vd.get(v, {}).get("pass") for v in ("roll12", "roll15", "roll18"))
        final = [v for v in ps if not v.startswith("roll")] + (["roll15"] if roll_ok else [])
        half = [v for v in vd if not vd[v]["pass"] and (vd[v]["auc"][1] or 0) >= 0.55 and (vd[v]["spread"][1] if vd[v]["spread"][1] is not None else -99) >= 10]
        V[hk] = {"pass": final, "half_back_only": half, "best_front_auc": max(vd, key=lambda v: vd[v]["auc"][0] or 0) if vd else None}
    R["verdict"] = V
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1)
    print("skip", R["skip"]); print("verdict", json.dumps(V, ensure_ascii=False))
    for hk in HKS:
        for v, j in R["h"][hk]["verdict"].items(): print(hk, v, j["auc"], j["spread"], j["strategy_wins"], j["dip_diff"], "PASS" if j["pass"] else "")
        print(hk, "period(base)", json.dumps(R["h"][hk]["var"]["base"].get("eval", {}).get("period"), ensure_ascii=False))
        print(hk, "uni", json.dumps(R["h"][hk]["uni_summary"], ensure_ascii=False))


if __name__ == "__main__":
    main()
