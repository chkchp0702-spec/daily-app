"""🎚 12/9 후보 3 「바닥 사건 신호」 — 깊이 빠진 장에서 사건이 난 뒤 3·6개월이 더 좋았나 (사건 연구)
사건(모두 그날 종가까지 알 수 있는 것 · 다음 날 종가부터 셈):
 ftd  팔로스루 데이: 20일 저점 뒤 4~12일째 +1.7%↑ (거래량이 전날보다 많을 때 · 거래량 없으면 가격만) · 저점마다 첫 번째
 cap  투매 뒤 반전: 10일 변동성÷250일 변동성이 최근 10일 안에 2배↑ 찍고 그 75% 아래로 꺾임 + 5일 전보다 높음
 thr  10일 급반등: 10일 +10%↑ 첫날
 hl2  저점 높이기 2번: 최근 10일 저점 > 그 전 20일 저점 > 그 전 20일 저점 첫날
 nh20 / nh50: 20일·50일 신고가 첫날(그 전 20일 동안 없었음)
채점 우주 = 깊은 날(1년 고점 −20% 아래 · 5거래일마다). 점수 = 「최근 20거래일 안에 사건이 있었나」(0/1).
미리 정한 기준(바꾸지 않음): 점수형 — 깊은 날 AUC 앞(~2014)·뒤(2015~) 모두 0.55↑ + 사건 있음 vs 없음 실제 이익 비율 차 앞·뒤 모두 10%p↑
 (사건 있는 깊은 날 앞·뒤 각 30건↑ · 5개 해↑) · 손잡이 ±20%(창 16·24일 · 문턱 −16·−24%) 모두 유지.
 사건 고르기는 앞 구간 3개월 AUC 1등 하나만(뒤를 보고 고르지 않음).
 몫 방법(고른 사건 · 깊은 장에서 사건 뒤 20일은 100%, 그 밖엔 지금 규칙) — 뒤 구간에서 지금 규칙보다 ① 샤프 나은 시장 과반 ② 평균 연수익 낮지 않음
 ③ 평균 최대 낙폭 3%p 넘게 나쁘지 않음 ④ 깊은 날 100만원 6개월 평균 높은 시장 과반 · 도중 손실 평균 2만원 넘게 나쁘지 않음.
결과: market/lab/k1209_floorev.json
"""
import json, os, sys, datetime as dt
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1130_graded as G, k1130_deep as D

EV = {"ftd": "팔로스루 데이", "cap": "투매 뒤 반전", "thr": "10일 급반등(+10%)", "hl2": "저점 높이기 2번", "nh20": "20일 신고가 첫날", "nh50": "50일 신고가 첫날"}
HS = {"h63": 63, "h126": 126}
SPLIT = G.SPLIT; WIN = 20; DD = -0.20


def refractory(flag, n=20):
    out = np.zeros(len(flag), bool); last = -10 ** 9
    for i, f in enumerate(flag):
        if f and i - last > n: out[i] = True; last = i
    return out


def events(c, vol):
    r = c.pct_change(); a = c.values; n = len(a); E = {}
    # 팔로스루 데이
    lo20 = c.rolling(20, min_periods=20).min().values
    v = None if vol is None else vol.reindex(c.index).values
    has_v = v is not None and np.nansum(v > 0) > 0.8 * n
    ftd = np.zeros(n, bool); ds = 10 ** 6; used = True; rv = r.values
    for i in range(n):
        if not np.isnan(lo20[i]) and a[i] <= lo20[i]: ds = 0; used = False
        else: ds += 1
        if used or not (4 <= ds <= 12): continue
        if rv[i] >= 0.017 and (not has_v or (v[i] > 0 and v[i - 1] > 0 and v[i] > v[i - 1])):
            ftd[i] = True; used = True
    E["ftd"] = ftd
    # 투매 뒤 반전
    vr = (r.rolling(10).std() / r.rolling(250, min_periods=120).std())
    pk = vr.rolling(10).max()
    cap = (pk >= 2.0) & (vr <= 0.75 * pk) & (c > c.shift(5))
    E["cap"] = refractory(cap.fillna(False).values)
    t10 = c / c.shift(10) - 1
    E["thr"] = refractory(((t10 >= 0.10) & ~(t10.shift(1) >= 0.10)).fillna(False).values)
    L1 = c.rolling(10).min(); L2 = c.shift(10).rolling(20).min(); L3 = c.shift(30).rolling(20).min()
    hl = (L1 > L2) & (L2 > L3)
    E["hl2"] = refractory((hl & ~hl.shift(1, fill_value=False)).fillna(False).values)
    for w, k in ((20, "nh20"), (50, "nh50")):
        nh = (c >= c.rolling(w).max()).fillna(False).values
        E[k] = refractory(nh)
    return E, bool(has_v)


def recent(e, w):
    s = pd.Series(e.astype(float)).rolling(w, min_periods=1).max().values
    return s > 0


def score_tab(rows, key, h, w=WIN, th=DD):
    """rows: 시장별 dict → 깊은 날(5일마다) 점수/답 모아 앞·뒤 AUC·이익 비율 차"""
    out = {}
    for seg in ("front", "back", "deep30_front", "deep30_back"):
        sc, y, yrs, n1 = [], [], set(), 0
        for k, R in rows.items():
            dd = R["dd"]; f = R["fwd"][h]; idx = R["idx"]; rec = recent(R["E"][key], w)
            tt = th if not seg.startswith("deep30") else -0.30
            back = idx >= SPLIT; segm = back if seg.endswith("back") else ~back
            ix = [i for i in range(250, len(dd), 5) if segm[i] and dd[i] <= tt and not np.isnan(f[i])]
            for i in ix:
                sc.append(float(rec[i])); y.append(int(f[i] > 0))
                if rec[i]: yrs.add((k, idx[i].year)); n1 += 1
        sc, y = np.array(sc), np.array(y)
        if len(y) < 50 or sc.sum() < 5 or (1 - sc).sum() < 5: out[seg] = {"n": int(len(y)), "n_ev": int(sc.sum()) if len(sc) else 0}; continue
        h1 = float(y[sc == 1].mean() * 100); h0 = float(y[sc == 0].mean() * 100)
        out[seg] = {"n": int(len(y)), "n_ev": int(n1), "ev_years": len(set(yy for _, yy in yrs)), "ev_mkt_years": len(yrs), "auc": round(G.auc(sc, y), 3),
                    "hit_ev": round(h1), "hit_no": round(h0), "diff": round(h1 - h0, 1), "base": round(float(y.mean() * 100))}
    return out


def event_study(rows, key, h):
    """사건 날 그 자체 · 깊은 장(최근 63일 안에 −20%↓)에서 사건 뒤 h일: 이익 비율·평균·도중 손실 vs 같은 장 전체"""
    out = {}
    for seg in ("front", "back"):
        ev, base = [], []
        for k, R in rows.items():
            idx = R["idx"]; f = R["fwd"][h]; dip = R["dip"][h]; ctx = R["ctx"]
            back = idx >= SPLIT; segm = back if seg == "back" else ~back
            e = R["E"][key]
            for i in range(250, len(f)):
                if not segm[i] or not ctx[i] or np.isnan(f[i]): continue
                if e[i]: ev.append((f[i], dip[i], idx[i].year))
                if i % 5 == 0: base.append((f[i], dip[i]))
        o = {}
        for nm, L in (("event", ev), ("all_deep", base)):
            if len(L) < 5: o[nm] = {"n": len(L)}; continue
            A = np.array([x[:2] for x in L]) * 100
            o[nm] = {"n": len(L), "up": round(float((A[:, 0] > 0).mean() * 100)), "avg": round(float(A[:, 0].mean()), 1), "dip": round(float(A[:, 1].mean()), 1)}
            if nm == "event": o[nm]["years"] = len(set(x[2] for x in L))
        out[seg] = o
    return out


def main():
    os.makedirs("market/lab", exist_ok=True)
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "split": SPLIT, "events": EV, "win": WIN, "dd": DD,
         "how": "깊은 날(−20%↓·5일마다) 점수 = 최근 20일 안 사건 유무 · 다음 날 종가부터 3·6개월 · 비용 0.1% · 현금 연 2%", "skip": {}, "vol": {}}
    rows, PX = {}, {}
    for k, (tks, nm, L) in G.IDX.items():
        try:
            c, src = G.fetch(tks); vol = D.fetch_vol([src])
        except Exception as e: R["skip"][k] = str(e)[:120]; continue
        PX[k] = c
        E, hv = events(c, vol); R["vol"][k] = hv
        dd = (c / c.rolling(252, min_periods=120).max() - 1).values
        fwd, dip = {}, {}
        a = c.values
        for hk, h in HS.items():
            f = np.full(len(a), np.nan); dp = np.full(len(a), np.nan)
            for i in range(len(a) - h - 1):
                p = a[i + 1:i + h + 2] / a[i + 1] - 1; f[i] = p[-1]; dp[i] = min(0.0, p.min())
            fwd[hk] = f; dip[hk] = dp
        ctx = pd.Series(dd).rolling(63, min_periods=1).min().values <= DD
        rows[k] = {"idx": c.index, "dd": dd, "fwd": fwd, "dip": dip, "E": E, "ctx": ctx, "line": L, "name": nm}
    # 1) 점수형 표 (모든 사건 · 3·6개월)
    R["score"] = {e: {hk: score_tab(rows, e, hk) for hk in HS} for e in EV}
    R["study"] = {e: {hk: event_study(rows, e, hk) for hk in HS} for e in EV}
    # 2) 앞 구간 3개월 AUC 1등 고르기 (사건 있는 깊은 날 30건↑)
    cand = [(R["score"][e]["h63"]["front"].get("auc") or 0, e) for e in EV if (R["score"][e]["h63"]["front"].get("n_ev") or 0) >= 30]
    pick = max(cand)[1] if cand else None
    R["pick"] = pick
    V = {"pick": pick}
    if pick:
        def ok(t):
            f, b = t.get("front", {}), t.get("back", {})
            return bool((f.get("auc") or 0) >= 0.55 and (b.get("auc") or 0) >= 0.55 and (f.get("diff") or -99) >= 10 and (b.get("diff") or -99) >= 10
                        and (f.get("n_ev") or 0) >= 30 and (b.get("n_ev") or 0) >= 30 and (f.get("ev_years") or 0) >= 5 and (b.get("ev_years") or 0) >= 5)
        for hk in HS:
            V["score_" + hk] = ok(R["score"][pick][hk])
            rob = {}
            for w in (16, 24): rob["win%d" % w] = ok(score_tab(rows, pick, hk, w=w))
            for th in (-0.16, -0.24): rob["dd%d" % int(-th * 100)] = ok(score_tab(rows, pick, hk, th=th))
            V["robust_" + hk] = rob; V["robust_all_" + hk] = all(rob.values())
        # 3) 몫 방법
        st = {"markets": {}}; sw, cg, md, w6, dips = [0, 0], [[], []], [[], []], [0, 0], []
        for k, Rk in rows.items():
            c = PX[k]; L = Rk["line"]; ma = c.rolling(L).mean()
            now = (c > ma).astype(float).where(ma.notna()) * 100
            ev = pd.Series(recent(Rk["E"][pick], WIN) & Rk["ctx"], index=c.index)
            dp = now.where(~ev, 100.0)
            m = (c.index >= SPLIT) & (np.arange(len(c)) >= 250)
            a_, b_ = G.perf(c, dp, m), G.perf(c, now, m)
            if not a_ or not b_: continue
            ix = [i for i in range(250, len(c) - 127, 5) if m[i] and Rk["dd"][i] <= DD]
            o = {"dp": a_, "now": b_}
            sw[1] += 1; sw[0] += int(a_["sharpe"] > b_["sharpe"]); cg[0].append(a_["cagr"]); cg[1].append(b_["cagr"]); md[0].append(a_["mdd"]); md[1].append(b_["mdd"])
            if len(ix) >= 8:
                x6, y6 = D.six(c, dp, ix), D.six(c, now, ix); o["six"] = {"n": len(ix), "dp": x6, "now": y6}
                w6[1] += 1; w6[0] += int(x6["avg"] > y6["avg"]); dips.append(x6["dip"] - y6["dip"])
            st["markets"][k] = o
        st["sharpe_wins"] = sw; st["cagr"] = [round(float(np.mean(x)), 2) for x in cg]; st["mdd"] = [round(float(np.mean(x)), 1) for x in md]
        st["six_wins"] = w6; st["dip_diff"] = round(float(np.mean(dips)), 1) if dips else None
        V["strategy"] = bool(sw[0] * 2 > sw[1] and st["cagr"][0] >= st["cagr"][1] and st["mdd"][0] >= st["mdd"][1] - 3
                             and w6[0] * 2 > w6[1] and st["dip_diff"] is not None and st["dip_diff"] >= -2)
        R["strategy_back"] = st
        V["pass"] = bool(V["score_h63"] and V["robust_all_h63"] and V["strategy"])
        V["half"] = bool(not V["pass"] and any(((R["score"][pick][hk].get("back") or {}).get("auc") or 0) >= 0.55 for hk in HS))
    R["verdict"] = V
    # 오늘: 시장별 최근 20일 사건 · 낙폭
    td = {}
    for k, Rk in rows.items():
        i = len(Rk["dd"]) - 1
        td[k] = {"name": Rk["name"], "last": str(Rk["idx"][-1].date()), "dd": round(float(Rk["dd"][i] * 100), 1), "deep_ctx": bool(Rk["ctx"][i]),
                 "recent": [EV[e] for e in EV if recent(Rk["E"][e], WIN)[i]]}
    R["today"] = td
    json.dump(R, open("market/lab/k1209_floorev.json", "w"), ensure_ascii=False, indent=1)
    print("skip", R["skip"]); print("verdict", json.dumps(V, ensure_ascii=False))
    for e in EV:
        print(e, {hk: {s: (R["score"][e][hk].get(s) or {}).get("auc") for s in ("front", "back")} for hk in HS})


if __name__ == "__main__":
    main()
