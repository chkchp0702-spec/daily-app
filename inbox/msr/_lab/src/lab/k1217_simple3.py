"""🎚 12/17 후보 9 「앞·뒤 방향이 한결같았던 재료만으로 단순 점수」
재료 3개(12/1 재료 하나씩 표에서 앞·뒤 같은 방향이었던 것 · ⚠ 앞·뒤를 다 본 뒤 고른 것이라 통과해도 그림자 검증감):
  VIX 높음(g_vix · 하루 늦춤) · 최근 12개월 많이 빠짐(−m12) · 고점 뒤 오래됨(ddur)
점수 s = z(VIX) − z(12개월 흐름) + z(고점 뒤 지난 날) — z 는 그 해 이전 배운 날(−15%↓)의 평균·표준편차(1~99% 자름) · 방향은 고정(배우지 않음).
몫용 확률 = 배운 날에서 s 하나로 맞춘 로지스틱(눈금만 맞춤 · 순서는 s 그대로).
미리 정한 것(결과 보고 안 바꿈):
 점수형(주: S3 · 3개월) — 깊은 날(−20%↓ · 시장마다 5일마다) AUC 앞·뒤 모두 0.55↑ + 높은 5분위 − 낮은 5분위 실제 이익 앞·뒤 모두 10%p↑ · 각 150건↑
   + 손잡이 ±20% 모두 유지: 채점 문턱 −16·−24% · 재료 무게 하나씩 ×0.8·×1.2(6칸).
 몫(S3 확률 · 2차와 같은 꼴 k1215_nonlin.strategy) — 앞·뒤 모두 ①~④ + 0 문턱 0.32·0.48 유지.
 참고 줄: S2(VIX − 12개월 흐름) · 재료 하나씩 · 6개월 · −30%↓(지금과 비슷한 장) · 5년 구간 · 시장 묶음별.
👻 오늘 줄을 market/lab/simple3_shadow.json 에 적고 63·126거래일 지난 줄을 채점(규칙·앱엔 안 씀).
결과: market/lab/k1217_simple3.json
"""
import json, os, sys, time, datetime as dt
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1130_graded as G, k1130_deep as D, k1215_nonlin as K

OUT = "market/lab/k1217_simple3.json"; SHOUT = "market/lab/simple3_shadow.json"
W3 = {"g_vix": 1.0, "m12": -1.0, "ddur": 1.0}
W2 = {"g_vix": 1.0, "m12": -1.0}
GRP = {"한국": ["kospi", "kosdaq"], "일본": ["nikkei"], "중국·홍콩": ["shanghai", "shenzhen", "hsi", "hscei", "star50", "chinext", "hstech"], "미국": ["sox", "sp500", "nasdaq"]}


def mk_simple(w, cal=False):
    cols = list(w)
    def make(tr, y):
        X = tr[cols]; lo = X.quantile(0.01); hi = X.quantile(0.99); Xc = X.clip(lo, hi, axis=1); mu = Xc.mean(); sd = Xc.std().replace(0, 1).fillna(1)
        wv = np.array([w[c] for c in cols])
        def raw(Z):
            return ((Z[cols].clip(lo, hi, axis=1) - mu) / sd).fillna(0.0).values @ wv
        if not cal:
            return raw
        s = raw(tr); sm, ss = s.mean(), (s.std() or 1.0)
        b = G.fit_logit(((s - sm) / ss).reshape(-1, 1), y.astype(float), lam=10.0)
        def pred(Z):
            v = (raw(Z) - sm) / ss
            return 1 / (1 + np.exp(-np.clip(b[0] + b[1] * v, -30, 30)))
        pred.slope = float(b[1])
        return pred
    return make


def grp_score(P, p, hk):
    out = {}; kk = P["_k"].values
    for g, ms in GRP.items():
        q = p.copy(); q[~np.isin(kk, ms)] = np.nan; t = K.score(P, q, hk)
        out[g] = {s: {x: (t.get(s) or {}).get(x) for x in ("auc", "diff", "n", "years")} for s in ("front", "back")}
    return out


def shadow(PX, ALL, P, prob, R):
    try: S = json.load(open(SHOUT))
    except Exception: S = {"start": None, "rows": {}}
    kk = P["_k"].values; day = None; rows = {}
    for k, F in ALL.items():
        c = PX[k]; i = len(c) - 1; sel = np.where(kk == k)[0]
        r = {"d": str(c.index[i].date()), "c": round(float(c.iloc[i]), 4), "dd": round(float(F["dd"].iloc[i] * 100), 1)}
        if len(sel) and pd.Timestamp(P["_d"].values[sel[-1]]) == c.index[i] and not np.isnan(prob[sel[-1]]):
            r["p63"] = round(float(prob[sel[-1]] * 100))
        rows[k] = r; day = max(day or r["d"], r["d"])
    key = dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d")
    S["rows"][key] = rows; S["start"] = S["start"] or key
    hit = {"hi55": [0, 0], "lo45": [0, 0]}; graded = 0
    for dk, rr in S["rows"].items():
        for k, r in rr.items():
            if k not in PX or "p63" not in r: continue
            c = PX[k]; d0 = pd.Timestamp(r["d"]); pos = c.index.searchsorted(d0)
            if pos + 63 < len(c):
                up = bool(c.iloc[pos + 63] > c.iloc[pos]); r["up63"] = up; graded += 1
                if r["p63"] >= 55: hit["hi55"][1] += 1; hit["hi55"][0] += int(up)
                if r["p63"] <= 45: hit["lo45"][1] += 1; hit["lo45"][0] += int(up)
    S["tally"] = {"graded63": graded, **hit, "days": len(S["rows"])}
    json.dump(S, open(SHOUT, "w"), ensure_ascii=False, indent=1)
    R["shadow"] = S["tally"]


def main():
    t0 = time.time(); os.makedirs("market/lab", exist_ok=True)
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "split": K.SPLIT, "w3": W3, "w2": W2,
         "caution": "재료 3개는 앞·뒤를 다 본 뒤 고른 것(12/1) — 통과해도 그림자 검증으로만", "skip": {}}
    PX, M, VOL = {}, {}, {}
    for k, (tks, nm, L) in G.IDX.items():
        try: PX[k], src = G.fetch(tks); VOL[k] = D.fetch_vol([src])
        except Exception as e: R["skip"][k] = str(e)[:120]
    for k, tks in G.MAC.items():
        try: M[k], _ = G.fetch(tks)
        except Exception as e: R["skip"]["거시 " + k] = str(e)[:80]
    ALL = {k: D.extra(G.features(c, PX, M, k), c, VOL.get(k)) for k, c in PX.items()}
    K.HS = {"h63": 63, "h126": 126}
    P = K.pool(ALL); R["pool_rows"] = int(len(P)); R["t_fetch"] = round(time.time() - t0)
    V = {}; PR = {}
    for hk in K.HS:
        PR["s3_" + hk] = K.walk_gen(P, hk, mk_simple(W3))
        PR["s2_" + hk] = K.walk_gen(P, hk, mk_simple(W2))
    PR["s3cal"] = K.walk_gen(P, "h63", mk_simple(W3, cal=True))
    S3 = {hk: {"score": K.score(P, PR["s3_" + hk], hk), "deep30": K.score(P, PR["s3_" + hk], hk, th=-0.30), "blocks": K.blocks(P, PR["s3_" + hk], hk),
               "groups": grp_score(P, PR["s3_" + hk], hk)} for hk in K.HS}
    S2 = {hk: {"score": K.score(P, PR["s2_" + hk], hk), "deep30": K.score(P, PR["s2_" + hk], hk, th=-0.30)} for hk in K.HS}
    single = {}
    for c_, sg in W3.items():
        p_ = K.walk_gen(P, "h63", mk_simple({c_: sg})); single[c_] = {"h63": K.score(P, p_, "h63"), "deep30": K.score(P, p_, "h63", th=-0.30)}
    R["S3"], R["S2"], R["single"] = S3, S2, single
    R["calib"] = K.score(P, PR["s3cal"], "h63")
    # 손잡이
    rob = {"dd16": K.ok(K.score(P, PR["s3_h63"], "h63", th=-0.16)), "dd24": K.ok(K.score(P, PR["s3_h63"], "h63", th=-0.24))}
    knob = {}
    for c_ in W3:
        for m in (0.8, 1.2):
            w = dict(W3); w[c_] = W3[c_] * m; t_ = K.score(P, K.walk_gen(P, "h63", mk_simple(w)), "h63")
            knob["%s_x%s" % (c_, m)] = t_; rob["%s_x%s" % (c_, m)] = K.ok(t_)
    R["knob"] = knob; R["robust"] = rob
    V["score_S3"] = K.ok(S3["h63"]["score"]); V["robust"] = rob
    V["score_S3_h126"] = K.ok(S3["h126"]["score"]); V["score_S2"] = K.ok(S2["h63"]["score"])
    R["t_score"] = round(time.time() - t0)
    # 몫
    sf, of_ = K.strategy(PX, ALL, P, PR["s3cal"], "front"); sb, ob = K.strategy(PX, ALL, P, PR["s3cal"], "back")
    rs = {}
    for lo in (0.32, 0.48):
        rs["lo%s_front" % lo] = K.strategy(PX, ALL, P, PR["s3cal"], "front", lo)[1]; rs["lo%s_back" % lo] = K.strategy(PX, ALL, P, PR["s3cal"], "back", lo)[1]
    R["strategy_front"], R["strategy_back"], R["strategy_robust"] = sf, sb, rs
    V["strategy"] = [of_, ob]; V["strategy_robust"] = rs
    sc_pass = bool(V["score_S3"] and all(rob.values()))
    st_pass = bool(of_ and ob and all(rs.values()))
    V["pass_score"], V["pass_strategy"] = sc_pass, st_pass
    V["pass"] = bool(sc_pass or st_pass)
    bk = (S3["h63"]["score"].get("back") or {}).get("auc") or 0
    V["half"] = bool(not V["pass"] and (bk >= 0.55 or ob))
    R["verdict"] = V
    # 오늘
    td = {}; kk = P["_k"].values
    for k, F in ALL.items():
        sel = np.where(kk == k)[0]; i = len(F) - 1; d_last = F.index[i]
        row = {"name": G.IDX[k][1], "last": str(d_last.date()), "dd": round(float(F["dd"].iloc[i] * 100), 1), "deep": bool(F["dd"].iloc[i] <= K.TRAIN_DD),
               "vix": round(float(np.exp(F["g_vix"].iloc[i]) * 20), 1) if pd.notna(F["g_vix"].iloc[i]) else None,
               "m12": round(float(F["m12"].iloc[i] * 100), 1) if pd.notna(F["m12"].iloc[i]) else None,
               "ddur_days": int(round(float(F["ddur"].iloc[i] * 252))) if pd.notna(F["ddur"].iloc[i]) else None}
        if len(sel) and pd.Timestamp(P["_d"].values[sel[-1]]) == d_last:
            j = sel[-1]
            if not np.isnan(PR["s3cal"][j]): row["p63"] = round(float(PR["s3cal"][j] * 100))
            if not np.isnan(PR["s3_h63"][j]): row["s3"] = round(float(PR["s3_h63"][j]), 2)
        td[k] = row
    R["today"] = td
    try: shadow(PX, ALL, P, PR["s3cal"], R)
    except Exception as e: R["skip"]["shadow"] = str(e)[:120]
    R["t_total"] = round(time.time() - t0)
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1, default=str)
    print("skip", R["skip"]); print("verdict", json.dumps(V, ensure_ascii=False, default=str)); print("t", R["t_total"])
    print("S3", {hk: {s: (S3[hk]["score"].get(s) or {}) for s in ("front", "back")} for hk in K.HS})
    print("S2", {hk: {s: (S2[hk]["score"].get(s) or {}).get("auc") for s in ("front", "back")} for hk in K.HS})
    print("strategy", of_, ob, sf.get("sharpe_wins"), sb.get("sharpe_wins"))


if __name__ == "__main__":
    main()
