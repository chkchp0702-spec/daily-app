"""🎚 12/16 후보 8 「기간 바꾸기」 — 2차(크게 빠진 날만으로 배운 확률)를 1·2·3·4·6개월 뒤로 각각 배우면 어느 기간이 앞·뒤 모두 맞나
(11/30: 3개월이 가장 나았지만 앞 구간 거꾸로). 모양·재료·배움은 2차 그대로(k1215_nonlin 의 mk_logit · walk_gen · score · strategy 코드 공유).
미리 정한 것(결과 보고 안 바꿈):
 A. 한 기간 고르기 — h21·h42·h63·h84·h126 각각 표본 밖 확률 · 고르기 = 앞(~2014) AUC 1등 하나만(앞 150건↑).
    점수형 통과 = 고른 기간 AUC 앞·뒤 모두 0.55↑ + 높은 5분위 − 낮은 5분위 실제 이익 앞·뒤 모두 10%p↑ · 각 150건↑
    + 손잡이 ±20% 모두 유지(채점 문턱 −16·−24% · 기간 ×0.8·×1.2 다시 배움).
 B. 시장 묶음별 기간 — 한국(코스피·코스닥) · 일본 · 중국·홍콩(7곳) · 미국(3곳) 마다 앞 AUC 1등 기간을 따로 고르고,
    깊은 날마다 그 묶음의 기간 확률·그 기간 답으로 모아 채점(같은 점수형 기준 · 문턱 −16·−24% 유지).
 C. 기간 섞기 — 5개 기간 확률 평균을 3개월 답으로 채점(같은 기준).
 몫(A 고른 기간 · B) — 2차와 같은 꼴(깊은 날 −15%↓ 확률 몫 40→0 · 70→100 · 10% 단위 · 20%p 띠 · 그 밖엔 지금 규칙)
    앞·뒤 모두 ① 샤프 나은 시장 과반 ② 연수익 낮지 않음 ③ 최대 낙폭 3%p 넘게 나쁘지 않음 ④ 깊은 날 100만원 6개월 과반 · 도중 손실 2만원 넘게 나쁘지 않음
    + 0 문턱 0.32·0.48 유지.
지금과 비슷한 장만 = −30%↓ · 5년 구간별 AUC · 시장 묶음별 기간표 같이.
결과: market/lab/k1216_horizon.json
"""
import json, os, sys, time, datetime as dt
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1130_graded as G, k1130_deep as D, k1215_nonlin as K

HZ = {"h21": 21, "h42": 42, "h63": 63, "h84": 84, "h126": 126}
GRP = {"한국": ["kospi", "kosdaq"], "일본": ["nikkei"], "중국·홍콩": ["shanghai", "shenzhen", "hsi", "hscei", "star50", "chinext", "hstech"], "미국": ["sox", "sp500", "nasdaq"]}
OUT = "market/lab/k1216_horizon.json"


def knob_keys():
    ks = {}
    for hk, h in HZ.items():
        for m in (0.8, 1.2):
            ks["%s_x%s" % (hk, m)] = int(round(h * m))
    return ks


def score_sub(P, p, hk, sub, th=K.EVAL_DD):
    """sub: 행 마스크 · K.score 와 같은 채점을 일부 행에서"""
    q = p.copy(); q[~sub] = np.nan
    return K.score(P, q, hk, th=th)


def score_mixed(P, p, lab, th=K.EVAL_DD):
    """행마다 다른 기간의 확률·답 · 시장마다 깊은 날 5일마다"""
    d = pd.to_datetime(P["_d"]); back = (d >= K.SPLIT).values
    base = ~np.isnan(lab) & ~np.isnan(p) & (P["dd"].values <= th)
    base &= P["_e"].values.astype(bool) if th == K.EVAL_DD else (np.arange(len(P)) % 5 == 0)
    out = {}
    for seg, sm in (("front", ~back), ("back", back)):
        m = base & sm; y = (lab[m] > 0).astype(int); pp = p[m]
        if m.sum() < 30 or np.std(pp) == 0: out[seg] = {"n": int(m.sum())}; continue
        qq = pd.qcut(pd.Series(pp).rank(method="first"), 5, labels=False).values
        qr = [round(float(y[qq == j].mean() * 100)) for j in range(5)]
        out[seg] = {"n": int(m.sum()), "years": int(pd.Series(P["_y"].values[m]).nunique()), "auc": round(G.auc(pp, y), 3), "q": qr,
                    "diff": qr[4] - qr[0], "base": round(float(y.mean() * 100))}
    return out


def main():
    t0 = time.time(); os.makedirs("market/lab", exist_ok=True)
    KN = knob_keys()
    allh = dict(HZ); allh.update(KN)
    D.HS = dict(allh); K.HS = dict(allh)
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "split": K.SPLIT, "horizons": HZ, "groups": GRP,
         "how": "2차와 같음: −15%↓ 날로 해마다 다시 배움(릿지 로지스틱 · 재료 33개) · −20%↓ 날(시장마다 5일마다) 채점 · 비용 0.1% · 현금 연 2%", "skip": {}}
    PX, M, VOL = {}, {}, {}
    for k, (tks, nm, L) in G.IDX.items():
        try: PX[k], src = G.fetch(tks); VOL[k] = D.fetch_vol([src])
        except Exception as e: R["skip"][k] = str(e)[:120]
    for k, tks in G.MAC.items():
        try: M[k], _ = G.fetch(tks)
        except Exception as e: R["skip"]["거시 " + k] = str(e)[:80]
    ALL = {k: D.extra(G.features(c, PX, M, k), c, VOL.get(k)) for k, c in PX.items()}
    P = K.pool(ALL); R["pool_rows"] = int(len(P)); R["t_fetch"] = round(time.time() - t0)
    PR = {hk: K.walk_gen(P, hk, K.mk_logit()) for hk in HZ}
    V = {}
    # A
    A = {hk: {"score": K.score(P, PR[hk], hk), "deep30": K.score(P, PR[hk], hk, th=-0.30), "blocks": K.blocks(P, PR[hk], hk)} for hk in HZ}
    cand = [((A[hk]["score"].get("front") or {}).get("auc") or 0, hk) for hk in HZ if (A[hk]["score"].get("front") or {}).get("n", 0) >= 150]
    pick = max(cand)[1] if cand else None
    R["A"] = A; R["A_pick"] = pick
    if pick:
        rob = {"dd16": K.ok(K.score(P, PR[pick], pick, th=-0.16)), "dd24": K.ok(K.score(P, PR[pick], pick, th=-0.24))}
        for m in (0.8, 1.2):
            kk = "%s_x%s" % (pick, m); pr = K.walk_gen(P, kk, K.mk_logit()); t_ = K.score(P, pr, kk); rob["h_x%s" % m] = K.ok(t_); A[pick]["knob_x%s" % m] = t_
        A[pick]["robust"] = rob
        V["A_score"] = K.ok(A[pick]["score"]); V["A_robust"] = rob
        sf, of_ = K.strategy(PX, ALL, P, PR[pick], "front"); sb, ob = K.strategy(PX, ALL, P, PR[pick], "back")
        rs = {}
        for lo in (0.32, 0.48):
            rs["lo%s_front" % lo] = K.strategy(PX, ALL, P, PR[pick], "front", lo)[1]; rs["lo%s_back" % lo] = K.strategy(PX, ALL, P, PR[pick], "back", lo)[1]
        A[pick]["strategy_front"], A[pick]["strategy_back"], A[pick]["strategy_robust"] = sf, sb, rs
        V["A_strategy"] = [of_, ob]; V["A_strategy_robust"] = rs
    R["t_A"] = round(time.time() - t0)
    # B 시장 묶음별
    B = {"table": {}, "pick": {}}
    kk = P["_k"].values
    for g, ms in GRP.items():
        sub = np.isin(kk, ms); B["table"][g] = {}
        for hk in HZ:
            t_ = score_sub(P, PR[hk], hk, sub); B["table"][g][hk] = {s: {x: (t_.get(s) or {}).get(x) for x in ("auc", "diff", "n", "years")} for s in ("front", "back")}
        cg = [((B["table"][g][hk]["front"].get("auc") or 0), hk) for hk in HZ if (B["table"][g][hk]["front"].get("n") or 0) >= 40]
        B["pick"][g] = max(cg)[1] if cg else "h63"
    pB = np.full(len(P), np.nan); lB = np.full(len(P), np.nan)
    for g, ms in GRP.items():
        sub = np.isin(kk, ms); hk = B["pick"][g]; pB[sub] = PR[hk][sub]; lB[sub] = P["_f_" + hk].values[sub]
    B["score"] = score_mixed(P, pB, lB); B["deep30"] = score_mixed(P, pB, lB, th=-0.30)
    rb = {"dd16": K.ok(score_mixed(P, pB, lB, th=-0.16)), "dd24": K.ok(score_mixed(P, pB, lB, th=-0.24))}
    B["robust"] = rb; V["B_score"] = K.ok(B["score"]); V["B_robust"] = rb
    sfB, ofB = K.strategy(PX, ALL, P, pB, "front"); sbB, obB = K.strategy(PX, ALL, P, pB, "back")
    rsB = {}
    for lo in (0.32, 0.48):
        rsB["lo%s_front" % lo] = K.strategy(PX, ALL, P, pB, "front", lo)[1]; rsB["lo%s_back" % lo] = K.strategy(PX, ALL, P, pB, "back", lo)[1]
    B["strategy_front"], B["strategy_back"], B["strategy_robust"] = sfB, sbB, rsB
    V["B_strategy"] = [ofB, obB]; V["B_strategy_robust"] = rsB
    R["B"] = B
    # C 섞기
    pC = np.nanmean(np.vstack([PR[hk] for hk in HZ]), axis=0)
    C = {"score": K.score(P, pC, "h63"), "deep30": K.score(P, pC, "h63", th=-0.30)}
    C["robust"] = {"dd16": K.ok(K.score(P, pC, "h63", th=-0.16)), "dd24": K.ok(K.score(P, pC, "h63", th=-0.24))}
    V["C_score"] = K.ok(C["score"]); V["C_robust"] = C["robust"]; R["C"] = C
    # 판정
    a_sc = bool(V.get("A_score") and pick and all(V["A_robust"].values()))
    a_st = bool(pick and all(V["A_strategy"]) and all(V["A_strategy_robust"].values()))
    b_sc = bool(V["B_score"] and all(rb.values())); b_st = bool(all(V["B_strategy"]) and all(rsB.values()))
    c_sc = bool(V["C_score"] and all(C["robust"].values()))
    V.update({"pass_A_score": a_sc, "pass_A_strategy": a_st, "pass_B_score": b_sc, "pass_B_strategy": b_st, "pass_C_score": c_sc})
    V["pass"] = bool(a_sc or a_st or b_sc or b_st or c_sc)
    backs = [((A[h]["score"].get("back") or {}).get("auc") or 0) for h in HZ] + [((B["score"].get("back") or {}).get("auc") or 0), ((C["score"].get("back") or {}).get("auc") or 0)]
    V["half"] = bool(not V["pass"] and (any(x >= 0.55 for x in backs) or (pick and V["A_strategy"][1]) or V["B_strategy"][1]))
    R["verdict"] = V
    # 오늘
    td = {}
    for k, F in ALL.items():
        sel = np.where(kk == k)[0]; i = len(F) - 1; d_last = F.index[i]
        row = {"name": G.IDX[k][1], "last": str(d_last.date()), "dd": round(float(F["dd"].iloc[i] * 100), 1), "deep": bool(F["dd"].iloc[i] <= K.TRAIN_DD)}
        if len(sel) and pd.Timestamp(P["_d"].values[sel[-1]]) == d_last:
            j = sel[-1]
            for hk in HZ:
                if not np.isnan(PR[hk][j]): row[hk] = round(float(PR[hk][j] * 100))
        td[k] = row
    R["today"] = td; R["t_total"] = round(time.time() - t0)
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1, default=str)
    print("skip", R["skip"]); print("verdict", json.dumps(V, ensure_ascii=False, default=str)); print("t", R["t_total"], "pick", pick, "Bpick", B["pick"])
    print("A", {hk: {s: (A[hk]["score"].get(s) or {}).get("auc") for s in ("front", "back")} for hk in HZ})
    print("B", B["score"]); print("C", C["score"])


if __name__ == "__main__":
    main()
