"""🎚 12/18 후보 10 「금융여건 NFCI 를 몫으로」 — 깊이 빠진 장(−20%↓)에서 금융여건이 빡빡할 때만 선을 기다리지 않고 미리 담기
결과를 보기 전에 정한 것(안 바꿈):
 NFCI = FRED 주간 값 · 한 번 + 5거래일 늦춤(12/8 과 같음) · 높을수록 빡빡 · 방향 고정(12/8: 빡빡할수록 이익)
 「빡빡함」 문턱 2가지: T0 = 0 위(시카고 연은이 정한 역사 평균) · Tq = 그 해 이전 깊은 날(13곳 모음) NFCI 의 60% 자리(해마다 다시 · 앞날 안 봄)
 몫 5가지(깊은 장에서만 · 그 밖과 자료 없는 날은 지금 규칙 · 지금 규칙보다 줄이지 않음):
   T0_100 · T0_50 · Tq_100 · Tq_50 = 빡빡하면 100/50% · grad = 이전 깊은 날 중 몇 % 자리인지를 10% 단위 몫으로(20%p 띠)
 앞(~2014) 평균 샤프 1등 하나만 고름 → 뒤(2015~)에서 채점.
 통과: 고른 것이 앞·뒤 모두 ① 샤프 나은 시장 과반 ② 평균 연수익 낮지 않음 ③ 최대 낙폭 3%p 넘게 나쁘지 않음 ④ 깊은 날 100만원 6개월 평균 높은 시장 과반·도중 손실 2만원 넘게 나쁘지 않음
   + 손잡이 ±20%: 깊은 문턱 −16·−24% · 빡빡함 문턱(T0 ±0.2 · Tq 48·72%) · NFCI 늦춤 4·6일 모두 유지. 🟡 = 뒤만.
 우연 검사(참고 · 판정엔 안 씀): NFCI 를 2년 넘게 빙 돌려 붙인 가짜 100벌로 같은 몫 → 「신호」인지 「그냥 더 담김」인지. 「깊은 날 늘 100」도 나란히.
 덤: 12/8 점수 검사의 표본 시작점 흔들기(그때 버그) 다시 — 시작 0~4 · 6개월 · 3개월.
 ⚠ NFCI 는 해마다 과거 값이 다시 계산되는 지수 — 여기 쓴 과거 값은 그때 발표된 값과 다를 수 있음.
결과: market/lab/k1218_nfshare.json · 👻 simple3_shadow.json 오늘 줄도 적음
"""
import json, os, sys, time, datetime as dt
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1130_graded as G, k1130_deep as D, k1202_value as V, k1215_nonlin as K, k1217_simple3 as S3

OUT = "market/lab/k1218_nfshare.json"; SPLIT = pd.Timestamp(G.SPLIT)
METHODS = ["T0_100", "T0_50", "Tq_100", "Tq_50", "grad"]


def past_deep(ALL, NF, dd):
    """해 → 그 해 이전 깊은 날 NFCI 값들(정렬) · 500줄 안 되면 없음"""
    v = pd.concat([NF[k][(F["dd"] <= dd) & NF[k].notna()] for k, F in ALL.items()]); yr = v.index.year.values; x = v.values
    out = {}
    for y in range(1985, 2028):
        a = x[yr < y]
        if len(a) >= 500: out[y] = np.sort(a)
    return out


def share(k, F, c, nf, past, meth, dd=-0.20, t0=0.0, q=0.60):
    ma = c.rolling(G.IDX[k][2]).mean(); now = (c > ma).astype(float).where(ma.notna()) * 100
    if meth == "now": return now
    deep = (F["dd"] <= dd).values
    if meth == "always": return now.where(~(deep & now.notna().values), 100.0)
    x = nf.values; yr = c.index.year.values
    if meth.startswith("T0"): on = x > t0
    else:
        th = {y: np.quantile(a, q) for y, a in past.items()}
        if meth.startswith("Tq"): on = x > np.array([th.get(y, np.inf) for y in yr])
        else:
            pc = np.full(len(x), np.nan)
            for y, a in past.items():
                m = yr == y
                if m.any(): pc[m] = np.searchsorted(a, x[m]) / len(a)
            t = np.where(deep & ~np.isnan(x) & ~np.isnan(pc), np.round(pc * 10) * 10, np.nan)
            h = pd.Series(G.band_hold(t), index=c.index).where(~np.isnan(t))
            return pd.concat([now, h], axis=1).max(axis=1).where(now.notna())
    lv = 100.0 if meth.endswith("100") else 50.0
    on = on & deep & ~np.isnan(x) & now.notna().values
    return now.where(~on, np.maximum(now.values, lv))


def evaluate(PX, ALL, SH, BASE, seg, th=-0.20):
    """SH: {k: 몫} vs BASE(지금 규칙 성과 미리 계산)"""
    st = {"markets": {}}; sw, w6 = [0, 0], [0, 0]; cg, md, sh = [[], []], [[], []], [[], []]; dips, gain = [], []
    for k, c in PX.items():
        b = BASE[(k, seg, th)]
        if not b: continue
        a_ = G.perf(c, SH[k], b["m"])
        if not a_: continue
        b_ = b["perf"]; sw[1] += 1; sw[0] += int(a_["sharpe"] > b_["sharpe"])
        for L, n in ((cg, "cagr"), (md, "mdd"), (sh, "sharpe")): L[0].append(a_[n]); L[1].append(b_[n])
        o = {"m": a_, "now": b_}
        if b["six"]:
            x = D.six(c, SH[k], b["ix"]); o["six"] = {"n": len(b["ix"]), "m": x, "now": b["six"]}
            w6[1] += 1; w6[0] += int(x["avg"] > b["six"]["avg"]); dips.append(x["dip"] - b["six"]["dip"]); gain.append(x["avg"] - b["six"]["avg"])
        st["markets"][k] = o
    if not sw[1]: return st, False
    f = lambda L, r: [round(float(np.mean(x)), r) for x in L]
    st.update(sharpe_wins=sw, cagr=f(cg, 2), mdd=f(md, 1), sharpe=f(sh, 3), six_wins=w6, dip_diff=round(float(np.mean(dips)), 1) if dips else None,
              six_gain=round(float(np.mean(gain)), 1) if gain else None)
    c1 = sw[0] * 2 > sw[1]; c2 = st["cagr"][0] >= st["cagr"][1]; c3 = st["mdd"][0] >= st["mdd"][1] - 3
    c4 = w6[1] > 0 and w6[0] * 2 > w6[1] and st["dip_diff"] >= -2
    st["checks"] = [bool(x) for x in (c1, c2, c3, c4)]
    return st, bool(c1 and c2 and c3 and c4)


def base_of(PX, ALL, ths=(-0.20, -0.30)):
    B = {}
    for k, c in PX.items():
        now = share(k, ALL[k], c, None, None, "now"); dd = ALL[k]["dd"].values; back = c.index >= SPLIT
        for seg in ("front", "back"):
            m = (back if seg == "back" else ~back) & (np.arange(len(c)) >= 250); pf = G.perf(c, now, m)
            for th in ths:
                ix = [i for i in range(250, len(c) - 127, 5) if m[i] and dd[i] <= th]
                B[(k, seg, th)] = {"m": m, "perf": pf, "ix": ix, "six": D.six(c, now, ix) if len(ix) >= 8 else None,
                                   "yrs": sorted(set(int(y) for y in c.index[ix].year))} if pf else None
    return B


def slim(st): return {k: v for k, v in st.items() if k != "markets"}


def offs(ALL, NF):
    """표본 시작점 흔들기: 시장마다 깊은 날 [o::5] · 방향 고정(높을수록 이익)"""
    out = {}
    for hk, h in (("h126", 126), ("h63", 63)):
        for th in (-0.20, -0.30):
            for o in range(5):
                x, y, d = [], [], []
                for k, F in ALL.items():
                    s = F[(F["dd"] <= th)].iloc[o::5]; s = s[s["_f_" + hk].notna() & NF[k].reindex(s.index).notna()]
                    x += list(NF[k].reindex(s.index)); y += list((s["_f_" + hk] > 0).astype(int)); d += list(s.index)
                x, y, d = np.array(x), np.array(y), pd.DatetimeIndex(d); r = {}
                for seg, m in (("front", d < SPLIT), ("back", d >= SPLIT)):
                    t = {"n": int(m.sum())}
                    if m.sum() >= 150:
                        q = pd.qcut(pd.Series(x[m]).rank(method="first"), 5, labels=False).values; qr = [round(float(y[m][q == j].mean() * 100)) for j in range(5)]
                        t.update(auc=round(G.auc(x[m], y[m]), 3), q=qr, diff=qr[4] - qr[0], years=int(len(set(d[m].year))))
                    r[seg] = t
                r["pass"] = all((r[s].get("auc") or 0) >= 0.55 and (r[s].get("diff") or -99) >= 10 for s in ("front", "back"))
                out["%s_dd%d_off%d" % (hk, int(-th * 100), o)] = r
    return out


def main():
    t0 = time.time(); os.makedirs("market/lab", exist_ok=True)
    now_s = lambda: dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M")
    R = {"at": now_s(), "skip": {}, "caution": "NFCI 과거 값은 나중에 다시 계산된 값(그때 발표된 값 아님)"}
    PX, M, VOL = {}, {}, {}
    for k, (tks, nm, L) in G.IDX.items():
        try: PX[k], src = G.fetch(tks); VOL[k] = D.fetch_vol([src])
        except Exception as e: R["skip"][k] = str(e)[:120]
    for k, tks in G.MAC.items():
        try: M[k], _ = G.fetch(tks)
        except Exception as e: R["skip"]["거시 " + k] = str(e)[:80]
    nf = V.fred("NFCI"); R["nfci"] = [str(nf.index[0].date()), str(nf.index[-1].date()), round(float(nf.iloc[-1]), 3)]
    ALL = {k: D.extra(G.features(c, PX, M, k), c, VOL.get(k)) for k, c in PX.items()}; R["t_fetch"] = round(time.time() - t0)
    mkNF = lambda s, lag=5: {k: V.lagw(s, c.index, lag) for k, c in PX.items()}
    NF = mkNF(nf); PD = past_deep(ALL, NF, -0.20); BASE = base_of(PX, ALL)

    def run(meth, NF_=NF, PD_=PD, th=-0.20, **kw):
        SH = {k: share(k, ALL[k], c, NF_[k], PD_, meth, **kw) for k, c in PX.items()}
        return {s: evaluate(PX, ALL, SH, BASE, s, th) for s in ("front", "back")}
    res = {m: run(m) for m in METHODS + ["always"]}
    R["methods"] = {m: {s: {**slim(v[0]), "ok": v[1]} for s, v in r.items()} for m, r in res.items()}
    best = max(METHODS, key=lambda m: res[m]["front"][0]["sharpe"][0]); R["picked"] = best
    R["picked_markets"] = {s: res[best][s][0]["markets"] for s in ("front", "back")}
    R["years"] = {s: len(set(y for k in PX for y in ((BASE[(k, s, -0.20)] or {}).get("yrs") or []))) for s in ("front", "back")}
    # 손잡이
    kn = {}
    for d_ in (-0.16, -0.24): kn["dd%d" % int(-d_ * 100)] = run(best, PD_=past_deep(ALL, NF, d_), dd=d_)
    if best.startswith("T0"): kn["t-0.2"] = run(best, t0=-0.2); kn["t+0.2"] = run(best, t0=0.2)
    elif best.startswith("Tq"): kn["q48"] = run(best, q=0.48); kn["q72"] = run(best, q=0.72)
    for lg in (4, 6): n2 = mkNF(nf, lg); kn["lag%d" % lg] = run(best, NF_=n2, PD_=past_deep(ALL, n2, -0.20))
    R["knobs"] = {a: {s: {**slim(v[0]), "ok": v[1]} for s, v in r.items()} for a, r in kn.items()}
    a30 = run(best, th=-0.30)
    R["alike_dd30"] = {s: {x: a30[s][0].get(x) for x in ("six_wins", "six_gain", "dip_diff")} for s in a30}
    R["alike_dd30_groups"] = {}
    for g, ks in S3.GRP.items():
        R["alike_dd30_groups"][g] = {s: {k: {"n": v["six"]["n"], "m": v["six"]["m"]["avg"], "now": v["six"]["now"]["avg"]} for k, v in a30[s][0]["markets"].items() if k in ks and v.get("six")} for s in a30}
    R["offsets"] = offs(ALL, NF); R["t_main"] = round(time.time() - t0)
    # 우연 검사
    rng = np.random.default_rng(18); n = len(nf); fk = {"front": [], "back": []}; okc = {"front": 0, "back": 0, "both": 0}; nrun = 0
    while nrun < 100 and time.time() - t0 < 780:
        sft = int(rng.integers(104, n - 104)); n2 = mkNF(pd.Series(np.roll(nf.values, sft), index=nf.index)); r = run(best, NF_=n2, PD_=past_deep(ALL, n2, -0.20)); nrun += 1
        for s in fk: fk[s].append([r[s][0]["sharpe"][0], r[s][0]["cagr"][0], r[s][0]["six_gain"]]); okc[s] += int(r[s][1])
        okc["both"] += int(r["front"][1] and r["back"][1])
    R["placebo"] = {"n": nrun, "ok": okc}
    for s in fk:
        a = np.array(fk[s], float); real = res[best][s][0]; rv = [real["sharpe"][0], real["cagr"][0], real["six_gain"]]
        R["placebo"][s] = {nm: {"real": rv[j], "fake_med": round(float(np.median(a[:, j])), 3), "beats_pct": round(float((rv[j] > a[:, j]).mean() * 100))} for j, nm in enumerate(("sharpe", "cagr", "six_gain"))}
    f_ok, b_ok = res[best]["front"][1], res[best]["back"][1]; rob = {a: bool(r["front"][1] and r["back"][1]) for a, r in kn.items()}
    R["verdict"] = {"picked": best, "front": f_ok, "back": b_ok, "robust": rob, "robust_back": {a: r["back"][1] for a, r in kn.items()},
                    "mark": "✅" if f_ok and b_ok and all(rob.values()) else "🟡" if b_ok else "❌",
                    "offsets_dd20_h126_pass": [R["offsets"]["h126_dd20_off%d" % o]["pass"] for o in range(5)]}
    td = {}
    for k, c in PX.items():
        F = ALL[k]; x = float(NF[k].iloc[-1]); a = PD.get(c.index[-1].year)
        td[k] = {"last": str(c.index[-1].date()), "dd": round(float(F["dd"].iloc[-1] * 100), 1), "nfci": round(x, 3), "pct": None if a is None else round(float(np.searchsorted(a, x) / len(a) * 100)),
                 "th60": None if a is None else round(float(np.quantile(a, 0.6)), 3), "now": float(share(k, F, c, NF[k], PD, "now").iloc[-1]), "m": float(share(k, F, c, NF[k], PD, best).iloc[-1])}
    R["today"] = td
    try:      # 👻 12/17 단순 점수 그림자 한 줄(k1217_simple3 함수 그대로)
        K.HS = {"h63": 63, "h126": 126}; P = K.pool(ALL); pr = K.walk_gen(P, "h63", S3.mk_simple(S3.W3, cal=True)); S3.shadow(PX, ALL, P, pr, R)
    except Exception as e: R["skip"]["shadow"] = str(e)[:150]
    R["t_total"] = round(time.time() - t0)
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1, default=str)
    print("skip", R["skip"], "t", R["t_total"]); print("verdict", json.dumps(R["verdict"], ensure_ascii=False)); print("placebo", R["placebo"])


if __name__ == "__main__":
    main()
