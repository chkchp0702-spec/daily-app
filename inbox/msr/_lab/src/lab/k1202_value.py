"""🎚 12/2 밤 — 후보 2 「값(밸류에이션)·돈줄」: 가격 말고 다른 정보가 깊은 하락의 3·6개월 뒤를 앞·뒤 시기 모두 맞히나
12/1 결론: 가격 재료 확률은 2000~2009 와 2015~ 를 구분 못 함(앞 AUC 0.41~0.47). 오늘은 가격 밖 공개 자료만 더한다.
 · FRED 공개 csv(비밀 값 없음): 하이일드 스프레드 BAMLH0A0HYM2(1996~) · Baa−10년 BAA10Y(1986~) · 장단기 금리차 T10Y3M(1982~) ·
   금융여건 NFCI(주간 · 1971~) · 연준 자산 WALCL(주간 · 2002~) · 미 10년 금리 DGS10
 · 미국 CAPE(multpl 월별 표 · 실패하면 건너뜀) → 10년 평균 대비 비싼 정도 · 이익수익률−10년 금리(주식 위험 프리미엄 대용)
 · 알 수 있는 날만: 일간 자료 하루 늦춤 · 주간 자료 한 번 + 5거래일 늦춤 · CAPE 는 그 달 값을 다음 달 5일부터
무엇을 시험하나 (깊은 날 = 1년 고점 −20% 아래 · 5거래일마다 · 3개월 h63 · 6개월 h126)
 ① 재료 하나씩: 방향은 앞(~2014)에서 정하고 뒤(2015~)에서 그대로 채점 → AUC · 5분위 실제 이익 비율 차
 ② 모델: base(2차 그대로 · 같은 회차 비교) · val(2차 재료 + 값·돈줄) · vonly(값·돈줄 + 낙폭·12개월 흐름만) — 해마다 다시 배움(표본 밖)
    val 은 손잡이(릿지 세기 lam 10 → 8·12)로 흔들어도 유지되는지
 ③ 몫: 깊은 날엔 확률 몫(40%→0 · 70%→100 · 10% 단위 · 20%p 띠) 그 밖엔 지금 규칙 → 뒤 구간 깊은 날 100만원 6개월
미리 정한 통과 기준(안 바꿈): 앞·뒤 AUC 모두 0.55↑ + 5분위 높은 칸 − 낮은 칸 앞·뒤 모두 10%p↑
 (+ 모델은 뒤 구간 100만원 6개월 지금 규칙보다 평균 높은 시장 과반 · 도중 손실 2만원 넘게 나쁘지 않음 · lam 8·12 에서도 AUC·5분위 유지)
결과: market/lab/k1202_value.json
"""
import json, os, sys, re, io, datetime as dt
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1130_graded as G, k1130_deep as D

OUT = "market/lab/k1202_value.json"
FRED = {"hy": "BAMLH0A0HYM2", "baa": "BAA10Y", "ts": "T10Y3M", "nfci": "NFCI", "fed": "WALCL", "y10": "DGS10"}
WEEKLY = {"nfci", "fed"}
VF = {"v_hy": "하이일드 스프레드(수준)", "v_hy3": "하이일드 스프레드 3개월 변화", "v_baa": "Baa−국채 금리차(수준)", "v_baa3": "Baa−국채 3개월 변화",
      "v_ts": "장단기 금리차 10년−3개월", "v_nf": "금융여건 NFCI(높을수록 빡빡)", "v_nf3": "NFCI 3개월 변화", "v_fed": "연준 자산 3개월 증가율",
      "v_cape": "미국 CAPE 10년 평균 대비", "v_erp": "미국 이익수익률−10년 금리"}
GR = {"kr": ["kospi", "kosdaq"], "us": ["sox", "sp500", "nasdaq"], "ch": ["shanghai", "shenzhen", "hsi", "hscei", "star50", "chinext", "hstech"], "jp": ["nikkei"]}
GN = {"kr": "한국", "us": "미국", "ch": "중국·홍콩", "jp": "일본"}
HKS = ["h63", "h126"]
SPLIT = G.SPLIT


def fred(code):
    url = "https://fred.stlouisfed.org/graph/fredgraph.csv?id=%s" % code
    try:
        import requests
        t = requests.get(url, timeout=40, headers={"User-Agent": "Mozilla/5.0"}).text
        df = pd.read_csv(io.StringIO(t))
    except Exception:
        df = pd.read_csv(url)
    dc = df.columns[0]; vc = df.columns[-1]
    s = pd.to_numeric(df[vc], errors="coerce"); s.index = pd.to_datetime(df[dc]); s = s.dropna().sort_index()
    if len(s) < 100: raise RuntimeError("%s %d줄" % (code, len(s)))
    return s


def cape():
    import requests
    t = requests.get("https://www.multpl.com/shiller-pe/table/by-month", timeout=40, headers={"User-Agent": "Mozilla/5.0"}).text
    rows = re.findall(r"<td>\s*([A-Z][a-z]{2} \d{1,2}, \d{4})\s*</td>\s*<td>\s*(?:&#x2002;|&#8194;| )?\s*([\d.]+)", t)
    if len(rows) < 300: raise RuntimeError("CAPE 표 %d줄" % len(rows))
    s = pd.Series([float(v) for _, v in rows], index=pd.to_datetime([d for d, _ in rows])).sort_index()
    s = s[~s.index.duplicated(keep="last")]
    s.index = (s.index + pd.offsets.MonthBegin(1)) + pd.Timedelta(days=4)      # 그 달 값은 다음 달 5일부터 앎
    return s


def lagw(s, idx, extra=5):
    """주간·월간 자료: 한 번 늦춘 뒤 내 날짜에 맞추고 extra 거래일 더 늦춤"""
    x = G.lag_to(s, idx, 1)
    return x.shift(extra) if extra else x


def vfeat(F, MV):
    idx = F.index; g = MV.get
    def ch3(s): return s - s.shift(63)
    if g("hy") is not None:
        h = G.lag_to(g("hy"), idx); F["v_hy"] = np.log(h); F["v_hy3"] = ch3(h)
    if g("baa") is not None:
        b = G.lag_to(g("baa"), idx); F["v_baa"] = b; F["v_baa3"] = ch3(b)
    if g("ts") is not None: F["v_ts"] = G.lag_to(g("ts"), idx)
    if g("nfci") is not None:
        n = lagw(g("nfci"), idx); F["v_nf"] = n; F["v_nf3"] = ch3(n)
    if g("fed") is not None:
        f = lagw(g("fed"), idx); F["v_fed"] = f / f.shift(63) - 1
    if g("cape") is not None:
        cp = g("cape"); rel = np.log(cp) - np.log(cp).rolling(120, min_periods=60).mean()
        F["v_cape"] = lagw(rel, idx, 0)
        if g("y10") is not None:
            y = g("y10").reindex(g("y10").index.union(cp.index)).ffill().reindex(cp.index)
            F["v_erp"] = lagw(100.0 / cp - y, idx, 0)
    for k in VF:
        if k not in F: F[k] = np.nan
    return F


def oriented(p, y, sign):
    p = np.asarray(p) * sign
    return D.cal(p, y)


def single(ALL, feats):
    out = {}
    for hk in HKS:
        lab = "_f_" + hk; o = {}
        rows = []
        for k, F in ALL.items():
            d = F[F["_ok"] & (F["dd"] <= D.EVAL_DD) & F[lab].notna()].iloc[::5].copy(); d["_k"] = k; rows.append(d)
        P = pd.concat(rows)
        back = P.index >= SPLIT
        for f in feats:
            ff = P[f].values.astype(float); yy = (P[lab] > 0).astype(int).values; ok = ~np.isnan(ff)
            fm, bm = ok & ~back, ok & back
            if fm.sum() < 150 or bm.sum() < 150:
                o[f] = {"n": [int(fm.sum()), int(bm.sum())], "skip": "자료 부족"}; continue
            a0 = G.auc(ff[fm], yy[fm]); sign = 1.0 if a0 >= 0.5 else -1.0
            cf, cb = oriented(ff[fm], yy[fm], sign), oriented(ff[bm], yy[bm], sign)
            grp = {}
            for gk, ks in GR.items():
                gm = np.isin(P["_k"].values, ks)
                gr = {}
                for seg, m in (("front", fm & gm), ("back", bm & gm)):
                    gr[seg] = None if m.sum() < 60 else round(G.auc(ff[m] * sign, yy[m]), 3)
                grp[GN[gk]] = gr
            yrs = [len(set(P.index[fm].year)), len(set(P.index[bm].year))]
            ok_ = (cf.get("auc") or 0) >= 0.55 and (cb.get("auc") or 0) >= 0.55 and (cf.get("spread") or -99) >= 10 and (cb.get("spread") or -99) >= 10
            o[f] = {"name": VF.get(f, f), "dir": "높을수록 이익" if sign > 0 else "낮을수록 이익", "front": cf, "back": cb, "years": yrs, "groups": grp, "pass": bool(ok_)}
        out[hk] = o
    return out


def run_model(ALL, PX, fe, lam):
    D.FE = fe
    orig = G.fit_logit
    G.fit_logit = lambda X, y, lam_=None, it=40, **kw: orig(X, y, lam=lam, it=it)
    res = {}
    try:
        for hk in HKS:
            last = D.walk(ALL, hk)
            if last is None: res[hk] = {"skip": "배울 자료 부족"}; continue
            pp, yy, dts, kk = [], [], [], []
            for k, F in ALL.items():
                d = F[F["_p_" + hk].notna() & F["_f_" + hk].notna() & (F["dd"] <= D.EVAL_DD)].iloc[::5]
                pp += list(d["_p_" + hk]); yy += list((d["_f_" + hk] > 0).astype(int)); dts += list(d.index); kk += [k] * len(d)
            pp, yy, kk = np.array(pp), np.array(yy), np.array(kk); back = pd.DatetimeIndex(dts) >= SPLIT
            grp = {}
            for gk, ks in GR.items():
                gm = np.isin(kk, ks)
                grp[GN[gk]] = {seg: (None if m.sum() < 60 else round(G.auc(pp[m], yy[m]), 3)) for seg, m in (("front", gm & ~back), ("back", gm & back))}
            r = {"front": D.cal(pp[~back], yy[~back]), "back": D.cal(pp[back], yy[back]), "groups": grp,
                 "weights": {f: round(float(w), 3) for f, w in sorted(zip(fe, last["w"][1:]), key=lambda x: -abs(x[1]))[:10]}}
            # 몫 · 깊은 날 100만원 6개월
            wins, n, dips, today = 0, 0, [], {}
            for k, F in ALL.items():
                c = PX[k]; L = G.IDX[k][2]; ma = c.rolling(L).mean(); now = (c > ma).astype(float).where(ma.notna()) * 100
                p = F["_p_" + hk]; has = p.notna().values; dd = F["dd"].values
                t = (np.round(((p.ewm(span=5).mean() - 0.40) / 0.30).clip(0, 1) * 10) * 10).where(p.notna())
                dp = pd.Series(G.band_hold(t.values), index=c.index).where(p.notna(), now)
                ix = [i for i in range(0, len(c) - 127, 5) if c.index[i] >= pd.Timestamp(SPLIT) and has[i] and dd[i] <= D.EVAL_DD]
                if len(ix) >= 8:
                    a, b = D.six(c, dp, ix), D.six(c, now, ix); n += 1; wins += int(a["avg"] > b["avg"]); dips.append(a["dip"] - b["dip"])
                i = len(F) - 1
                today[G.IDX[k][1]] = None if np.isnan(p.iloc[i]) else round(float(p.iloc[i] * 100))
            r["strategy_wins"] = [wins, n]; r["dip_diff"] = None if not dips else round(float(np.mean(dips)), 1); r["today"] = today
            f_, b_ = r["front"], r["back"]
            r["ok_auc"] = bool((f_.get("auc") or 0) >= 0.55 and (b_.get("auc") or 0) >= 0.55)
            r["ok_spread"] = bool((f_.get("spread") or -99) >= 10 and (b_.get("spread") or -99) >= 10)
            r["ok_strategy"] = bool(n > 0 and wins * 2 > n and r["dip_diff"] is not None and r["dip_diff"] >= -2)
            res[hk] = r
    finally:
        G.fit_logit = orig
    return res


def main():
    os.makedirs("market/lab", exist_ok=True)
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "split": SPLIT, "eval_dd": D.EVAL_DD, "feat_names": VF, "skip": {}, "src": {}}
    PX, M, VOL, MV = {}, {}, {}, {}
    for k, (tks, nm, L) in G.IDX.items():
        try: PX[k], src = G.fetch(tks); VOL[k] = D.fetch_vol([src]); R["src"][k] = src
        except Exception as e: R["skip"][k] = str(e)[:120]
    for k, tks in G.MAC.items():
        try: M[k], _ = G.fetch(tks)
        except Exception as e: R["skip"]["거시 " + k] = str(e)[:80]
    for k, code in FRED.items():
        try: MV[k] = fred(code); R["src"][k] = "FRED %s %s~" % (code, MV[k].index[0].date())
        except Exception as e: R["skip"]["FRED " + code] = str(e)[:100]
    try: MV["cape"] = cape(); R["src"]["cape"] = "multpl %s~" % MV["cape"].index[0].date()
    except Exception as e: R["skip"]["CAPE"] = str(e)[:100]
    ALL = {k: vfeat(D.extra(G.features(c, PX, M, k), c, VOL.get(k)), MV) for k, c in PX.items()}
    vf = [f for f in VF if any(ALL[k][f].notna().sum() > 500 for k in ALL)]
    R["vf_used"] = vf
    R["coverage"] = {f: str(min(ALL[k][f].first_valid_index() for k in ALL if ALL[k][f].notna().any()).date()) for f in vf}
    R["single"] = single(ALL, vf)
    base_fe = list(D.FE)
    R["models"] = {}
    for name, fe, lam in (("base", base_fe, 10.0), ("val", base_fe + vf, 10.0), ("val_l8", base_fe + vf, 8.0), ("val_l12", base_fe + vf, 12.0),
                          ("vonly", vf + ["dd", "m12"], 10.0)):
        R["models"][name] = run_model(ALL, PX, fe, lam)
    D.FE = base_fe
    # 판정 (미리 정한 기준)
    V = {"single_pass": {hk: [f for f, o in R["single"][hk].items() if o.get("pass")] for hk in HKS}}
    for hk in HKS:
        m = R["models"]
        for nm in ("val", "vonly"):
            r = m[nm].get(hk) or {}
            rob = nm != "val" or all((m[x].get(hk) or {}).get("ok_auc") and (m[x].get(hk) or {}).get("ok_spread") for x in ("val_l8", "val_l12"))
            V["%s_%s" % (nm, hk)] = {"auc": [(r.get("front") or {}).get("auc"), (r.get("back") or {}).get("auc")],
                                     "spread": [(r.get("front") or {}).get("spread"), (r.get("back") or {}).get("spread")],
                                     "wins": r.get("strategy_wins"), "dip_diff": r.get("dip_diff"),
                                     "pass": bool(r.get("ok_auc") and r.get("ok_spread") and r.get("ok_strategy") and rob),
                                     "half": bool((r.get("back") or {}).get("auc", 0) >= 0.55 and not r.get("ok_auc"))}
    anyp = any(v.get("pass") for k, v in V.items() if k != "single_pass") or any(V["single_pass"][hk] for hk in HKS)
    anyh = any(v.get("half") for k, v in V.items() if k != "single_pass")
    V["overall"] = "✅" if anyp else ("🟡" if anyh else "❌")
    R["verdict"] = V
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1, default=str)
    print("skip", R["skip"]); print("verdict", json.dumps(V, ensure_ascii=False, default=str))


if __name__ == "__main__":
    main()
