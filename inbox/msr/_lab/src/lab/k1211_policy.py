"""🎚 12/11 후보 5 「정책 바닥(중국·한국)」 — 정부·중앙은행 발표 뒤 깊이 빠진 장은 3·6개월에 더 올랐나
사건(발표일 · 단계 1 말 / 2 제도·세금·공매도 / 3 돈 = 금리·유동성·국가 매수):
 중국 사건 → 상해·심천·과창판50·창업판(본토 4) + 항셍·H주·항셍테크(홍콩 3 · 따로도 셈) · 한국 사건 → 코스피·코스닥.
 발표일이 휴일이면 다음 거래일 · 그날 종가까지 알 수 있다고 보고 다음 날 종가부터 3·6개월(비용 0.1% · 현금 연 2%).
점수(미리 정함 · 클수록 오를 것):
 stage60  최근 60거래일 안 가장 최근 발표의 단계(0 없음 · 1 말 · 2 제도 · 3 돈)
 money60  최근 60거래일 안 「돈」 발표가 있었나(0/1)
 고르기 = 앞(~2014) 3개월 AUC 1등 하나만(뒤를 보고 고르지 않음).
채점 우주 = 깊은 날(1년 고점 −20% 아래 · 5거래일마다) — 사건이 있는 9곳만.
미리 정한 기준(바꾸지 않음): 점수형 — AUC 앞·뒤 모두 0.55↑ + 점수 있는 쪽(>0) 실제 이익 비율이 없는 쪽(0)보다 앞·뒤 모두 10%p↑(0/1 점수라 5분위 대신)
 · 앞·뒤 각 100건↑ · 손잡이 ±20%(문턱 −16·−24% · 창 48·72일) 모두 유지.
 몫 방법 — 깊은 장(최근 63일 안 −20%↓)에서 「돈」 발표 뒤 63거래일은 100%, 그 밖엔 지금 규칙 — 뒤·앞 모두 지금 규칙보다
 ① 샤프 나은 시장 과반 ② 평균 연수익 낮지 않음 ③ 평균 최대 낙폭 3%p 넘게 나쁘지 않음 ④ 깊은 날 100만원 6개월 평균 높은 시장 과반 · 도중 손실 2만원 넘게 나쁘지 않음.
사건 연구(참고): 사건마다 시장별 5·20·63·126일 · 발표 전 20일 저점을 60일 안에 다시 깼나 · 단계별 · 깊은 장 전체와 비교.
AUC 는 같은 점수(0 이 많음)를 평균 순위로 처리(G.auc 는 같은 값 순서를 안 섞어서 0/1 점수에 못 씀).
결과: market/lab/k1211_policy.json
"""
import json, os, sys, datetime as dt
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1130_graded as G, k1130_deep as D

CN4 = ("shanghai", "shenzhen", "star50", "chinext"); HK3 = ("hsi", "hscei", "hstech"); KR = ("kospi", "kosdaq")
EV_CN = [
    ("2008-04-24", 2, "인지세 0.3→0.1% 인하"),
    ("2008-09-19", 3, "인지세 한쪽만 · 중앙회금 3대 은행 주식 매수"),
    ("2008-11-10", 3, "4조 위안 경기부양"),
    ("2014-11-21", 3, "2년 만의 금리 인하"),
    ("2015-06-27", 3, "금리·지준율 동시 인하"),
    ("2015-07-05", 3, "증권사 21곳 1,200억 위안 구제 · IPO 중단"),
    ("2015-07-08", 3, "증권금융공사 구제(장외 레버리지 큼)"),
    ("2015-08-25", 3, "금리·지준율 동시 인하"),
    ("2016-01-07", 2, "서킷브레이커 중단"),
    ("2018-10-19", 1, "류허·이강·궈수칭 동시 시장 안정 발언"),
    ("2018-11-01", 1, "시진핑 민영기업 좌담회"),
    ("2019-01-04", 3, "지준율 1%p 인하"),
    ("2020-02-02", 3, "인민은행 1.2조 위안 유동성(춘절 뒤 개장 전)"),
    ("2022-03-16", 1, "류허 금융안정위 「시장 안정」"),
    ("2022-04-29", 1, "정치국회의 경기·시장 지지"),
    ("2022-11-11", 2, "방역 20조 · 부동산 16조"),
    ("2023-07-24", 1, "정치국회의 「자본시장 활성화」"),
    ("2023-08-27", 2, "인지세 절반 인하"),
    ("2023-10-23", 3, "중앙회금 ETF 매수 · 1조 위안 특별국채"),
    ("2024-01-22", 1, "국무원 증시 안정 대책 언급"),
    ("2024-02-06", 3, "중앙회금 ETF 매수 확대"),
    ("2024-09-24", 3, "924 종합 부양(금리·수단 2종)"),
    ("2025-04-07", 3, "관세 충격 · 회금 준 평준기금 + 인민은행 재대출"),
    ("2026-11-04", 2, "인민은행 자사주 재대출 금리 1%"),
    ("2026-11-06", 1, "국무원 「자본시장 안정 메커니즘 보완」"),
    ("2026-11-27", 2, "국무원 「국가대표팀」 첫 명기"),
    ("2026-12-07", 2, "정치국회의 「자본시장 안정 메커니즘 완비」"),
]
EV_KR = [
    ("2008-10-19", 3, "은행 외화채무 1,000억 달러 지급보증"),
    ("2008-10-27", 3, "한은 0.75%p 긴급 금리 인하"),
    ("2008-10-30", 3, "한미 통화스와프 300억 달러"),
    ("2011-08-10", 2, "공매도 금지(3개월)"),
    ("2020-03-13", 2, "공매도 금지(6개월)"),
    ("2020-03-16", 3, "한은 0.5%p 긴급 금리 인하"),
    ("2020-03-19", 3, "한미 통화스와프 600억 달러"),
    ("2020-03-24", 3, "100조 금융안정 · 증안펀드 10.7조"),
    ("2022-10-23", 3, "50조+ 유동성 공급(레고랜드)"),
    ("2023-11-05", 2, "공매도 전면 금지"),
    ("2024-02-26", 2, "기업 밸류업 지원 방안"),
    ("2024-12-04", 1, "「무제한 유동성」·증안펀드 대기(계엄 뒤)"),
]
HS = {"h63": 63, "h126": 126}
SPLIT = G.SPLIT; DD = -0.20
SC = {"stage60": "최근 60일 안 가장 최근 발표 단계(0~3)", "money60": "최근 60일 안 「돈」 발표 있음"}


def evlist(k):
    return EV_CN if (k in CN4 or k in HK3) else (EV_KR if k in KR else [])


def ev_pos(idx, d):
    p = int(idx.searchsorted(pd.Timestamp(d)))
    return p if p < len(idx) else None


def auc2(s, y):
    r = pd.Series(s).rank(method="average").values; n1 = int(y.sum()); n0 = len(y) - n1
    return float((r[y == 1].sum() - n1 * (n1 + 1) / 2) / (n1 * n0)) if n1 and n0 else None


def scores(k, c, win=60):
    n = len(c); st = np.zeros(n); mo = np.zeros(n)
    pos = [(ev_pos(c.index, d), s) for d, s, _ in evlist(k)]
    for p, s in pos:
        if p is None or p < 1: continue
        for j in range(p, min(n, p + win + 1)):
            st[j] = s if True else st[j]                 # 뒤 사건이 앞 사건을 덮음(가장 최근 단계)
            if s == 3: mo[j] = 1
    # 가장 최근 단계: 날짜 순으로 덮어썼으므로 그대로
    return {"stage60": st, "money60": mo}


def build(PX, win=60):
    rows = {}
    for k, c in PX.items():
        if not evlist(k): continue
        dd = (c / c.rolling(252, min_periods=120).max() - 1).values
        fwd, dip = {}, {}; a = c.values
        for hk, h in HS.items():
            f = np.full(len(a), np.nan); dp = np.full(len(a), np.nan)
            for i in range(len(a) - h - 1):
                p = a[i + 1:i + h + 2] / a[i + 1] - 1; f[i] = p[-1]; dp[i] = min(0.0, p.min())
            fwd[hk] = f; dip[hk] = dp
        ctx = pd.Series(dd).rolling(63, min_periods=1).min().values <= DD
        rows[k] = {"idx": c.index, "dd": dd, "fwd": fwd, "dip": dip, "S": scores(k, c, win), "ctx": ctx, "line": G.IDX[k][2], "name": G.IDX[k][1]}
    return rows


def gather(rows, key, h, seg, th, only=None):
    sc, y, yrs = [], [], set()
    for k, R in rows.items():
        if only and k not in only: continue
        s = R["S"][key]; dd = R["dd"]; f = R["fwd"][h]; idx = R["idx"]; back = idx >= SPLIT
        segm = back if seg.endswith("back") else ~back
        for i in range(250, len(dd), 5):
            if segm[i] and dd[i] <= th and not np.isnan(f[i]):
                sc.append(s[i]); y.append(int(f[i] > 0)); yrs.add(idx[i].year)
    return np.array(sc), np.array(y), len(yrs)


def score_tab(rows, key, h, th=DD, only=None):
    out = {}
    for seg in ("front", "back", "deep30_front", "deep30_back"):
        tt = -0.30 if seg.startswith("deep30") else th
        sc, y, ny = gather(rows, key, h, seg, tt, only)
        if len(y) < 30 or np.std(sc) == 0: out[seg] = {"n": int(len(y)), "on": int((sc > 0).sum()) if len(sc) else 0}; continue
        on = y[sc > 0]; off = y[sc == 0]
        out[seg] = {"n": int(len(y)), "years": ny, "on": int(len(on)), "auc": round(auc2(sc, y), 3),
                    "hi": round(float(on.mean() * 100)) if len(on) else None, "lo": round(float(off.mean() * 100)) if len(off) else None,
                    "diff": round(float((on.mean() - off.mean()) * 100), 1) if len(on) and len(off) else None, "base": round(float(y.mean() * 100))}
    return out


def ok(t):
    f, b = t.get("front", {}), t.get("back", {})
    return bool((f.get("auc") or 0) >= 0.55 and (b.get("auc") or 0) >= 0.55 and (f.get("diff") or -99) >= 10 and (b.get("diff") or -99) >= 10
                and f.get("n", 0) >= 100 and b.get("n", 0) >= 100)


def event_table(PX):
    out = []
    for grp, EV, mk in (("cn", EV_CN, CN4 + HK3), ("kr", EV_KR, KR)):
        for d, s, what in EV:
            row = {"d": d, "grp": grp, "stage": s, "what": what, "m": {}}
            for k in mk:
                c = PX.get(k)
                if c is None: continue
                p = ev_pos(c.index, d)
                if p is None or p < 252 or p > len(c) - 1: continue
                a = c.values; dd = float(a[p] / a[max(0, p - 251):p + 1].max() - 1)
                pre = float(a[max(0, p - 20):p + 1].min()); r = {"dd": round(dd * 100, 1)}
                for h in (5, 20, 63, 126):
                    r["r%d" % h] = round((a[p + 1 + h] / a[p + 1] - 1) * 100, 1) if p + 1 + h < len(a) else None
                if p + 61 < len(a): r["rebreak60"] = bool(a[p + 1:p + 61].min() < pre)
                if p + 64 < len(a): r["dip63"] = round(float(min(0, (a[p + 1:p + 65] / a[p + 1] - 1).min()) * 100), 1)
                row["m"][k] = r
            out.append(row)
    return out


def ev_summary(tab, PX, rows):
    """단계 × 앞/뒤 × (중국 본토 / 홍콩 / 한국) · 깊은 장(발표일 1년 고점 −20%↓)만 · 깊은 장 전체와 비교"""
    out = {}
    for gname, mk, grp in (("cn4", CN4, "cn"), ("hk3", HK3, "cn"), ("kr", KR, "kr")):
        for seg in ("front", "back"):
            for stg in ("1", "2", "3", "all"):
                v63, v126, rb, dp, yrs = [], [], [], [], set()
                for e in tab:
                    if e["grp"] != grp or (stg != "all" and str(e["stage"]) != stg): continue
                    if (e["d"] >= SPLIT) != (seg == "back"): continue
                    for k, r in e["m"].items():
                        if k not in mk or r["dd"] > DD * 100: continue
                        if r.get("r63") is not None: v63.append(r["r63"]); yrs.add(e["d"][:4])
                        if r.get("r126") is not None: v126.append(r["r126"])
                        if "rebreak60" in r: rb.append(r["rebreak60"])
                        if "dip63" in r: dp.append(r["dip63"])
                if not v63: continue
                o = {"n": len(v63), "years": len(yrs), "up63": round(100 * float(np.mean(np.array(v63) > 0))), "avg63": round(float(np.mean(v63)), 1)}
                if v126: o.update({"n126": len(v126), "up126": round(100 * float(np.mean(np.array(v126) > 0))), "avg126": round(float(np.mean(v126)), 1)})
                if rb: o["rebreak60"] = round(100 * float(np.mean(rb)))
                if dp: o["dip63"] = round(float(np.mean(dp)), 1)
                out["%s_%s_s%s" % (gname, seg, stg)] = o
            # 깊은 장 전체(같은 시장 · 5일마다)
            for hk in HS:
                ys, dps = [], []
                for k in mk:
                    R = rows.get(k)
                    if R is None: continue
                    back = R["idx"] >= SPLIT; segm = back if seg == "back" else ~back
                    for i in range(250, len(R["dd"]), 5):
                        if segm[i] and R["dd"][i] <= DD and not np.isnan(R["fwd"][hk][i]):
                            ys.append(R["fwd"][hk][i]); dps.append(R["dip"][hk][i])
                if ys:
                    out["%s_%s_base_%s" % (gname, seg, hk)] = {"n": len(ys), "up": round(100 * float(np.mean(np.array(ys) > 0))), "avg": round(100 * float(np.mean(ys)), 1), "dip": round(100 * float(np.mean(dps)), 1)}
    return out


def strategy(rows, PX, seg, win=63):
    st = {"markets": {}}; sw, cg, md, w6, dips = [0, 0], [[], []], [[], []], [0, 0], []
    for k, Rk in rows.items():
        c = PX[k]; L = Rk["line"]; ma = c.rolling(L).mean()
        now = (c > ma).astype(float).where(ma.notna()) * 100
        mo = np.zeros(len(c), bool)
        for d, s, _ in evlist(k):
            p = ev_pos(c.index, d)
            if s == 3 and p is not None: mo[p:p + win] = True
        sig = pd.Series(mo & Rk["ctx"], index=c.index)
        if not sig.any(): continue
        dp = now.where(~sig, 100.0)
        back = c.index >= SPLIT
        m = (back if seg == "back" else ~back) & (np.arange(len(c)) >= 250)
        a_, b_ = G.perf(c, dp, m), G.perf(c, now, m)
        if not a_ or not b_ or abs(a_["avg_share"] - b_["avg_share"]) < 0.5 and a_["cagr"] == b_["cagr"]: continue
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
         "how": "깊은 날(−20%↓·5일마다) · 발표일 종가까지 알 수 있다고 보고 다음 날 종가부터 3·6개월 · 비용 0.1% · 현금 연 2%",
         "events_cn": EV_CN, "events_kr": EV_KR, "skip": {}}
    PX = {}
    for k in CN4 + HK3 + KR:
        try: PX[k], _ = G.fetch(G.IDX[k][0])
        except Exception as e: R["skip"][k] = str(e)[:120]
    rows = build(PX)
    R["score"] = {s: {hk: score_tab(rows, s, hk) for hk in HS} for s in SC}
    R["score_by_group"] = {g: {s: score_tab(rows, s, "h63", only=mk) for s in SC} for g, mk in (("cn4", CN4), ("hk3", HK3), ("kr", KR))}
    tab = event_table(PX); R["event_table"] = tab; R["event_summary"] = ev_summary(tab, PX, rows)
    cand = [((R["score"][s]["h63"]["front"].get("auc") or 0), s) for s in SC if R["score"][s]["h63"]["front"].get("n", 0) >= 100]
    pick = max(cand)[1] if cand else None
    V = {"pick": pick}
    if pick:
        r48, r72 = build(PX, 48), build(PX, 72)
        for hk in HS:
            V["score_" + hk] = ok(R["score"][pick][hk])
            rob = {"dd16": ok(score_tab(rows, pick, hk, th=-0.16)), "dd24": ok(score_tab(rows, pick, hk, th=-0.24)),
                   "win48": ok(score_tab(r48, pick, hk)), "win72": ok(score_tab(r72, pick, hk))}
            V["robust_" + hk] = rob; V["robust_all_" + hk] = all(rob.values())
    stb, okb = strategy(rows, PX, "back"); stf, okf = strategy(rows, PX, "front")
    R["strategy_back"] = stb; R["strategy_front"] = stf; V["strategy_back"] = okb; V["strategy_front"] = okf
    rob_s = {}
    for w in (50, 76):
        rob_s["win%d_back" % w] = strategy(rows, PX, "back", w)[1]; rob_s["win%d_front" % w] = strategy(rows, PX, "front", w)[1]
    V["strategy_robust"] = rob_s
    sc_pass = bool(pick and V.get("score_h63") and V.get("robust_all_h63"))
    st_pass = bool(okb and okf and all(rob_s.values()))
    V["pass_score"] = sc_pass; V["pass_strategy"] = st_pass; V["pass"] = bool(sc_pass or st_pass)
    V["half"] = bool(not V["pass"] and (okb or okf or any(((R["score"][s][hk].get("back") or {}).get("auc") or 0) >= 0.55 for s in SC for hk in HS)))
    R["verdict"] = V
    td = {}
    for k, Rk in rows.items():
        i = len(Rk["dd"]) - 1
        td[k] = {"name": Rk["name"], "last": str(Rk["idx"][-1].date()), "dd": round(float(Rk["dd"][i] * 100), 1), "deep_ctx": bool(Rk["ctx"][i]),
                 "s": {s: float(v[i]) for s, v in Rk["S"].items()}}
    R["today"] = td
    json.dump(R, open("market/lab/k1211_policy.json", "w"), ensure_ascii=False, indent=1)
    print("skip", R["skip"]); print("verdict", json.dumps(V, ensure_ascii=False))
    for s in SC:
        print(s, {hk: {g: (R["score"][s][hk].get(g) or {}).get("auc") for g in ("front", "back")} for hk in HS})


if __name__ == "__main__":
    main()
