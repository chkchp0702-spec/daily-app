"""🎯 12/23 사용자 「70% 이상의 확률이 되게 지금 강한 업종과 종목을 선정할 수 있는 모든 방법」 → 「ㅇㅇ」(1·2번 검증)
지금까지: 종목 3개 · 20일 뒤 지수 이긴 비율은 어떤 순서로도 45~55%. 가장 높았던 것 = 한국 추세 업종 종목 전부 60일 65%.
묻는 것: ① 종목 3개 대신 「업종 통째(종목 전부 같은 비중)」·「그 업종의 정배열+고점 10% 안 종목 전부」로, 20일 대신 60·120일로 보면 이긴 비율이 얼마나 오르나
         ② 조건이 겹칠 때만 말하면(상태 · 50일선 위 비율 · 고점 근처 비율 · 순위 · 추세가 이어진 기간) 70% 를 넘는 조합이 있나
한 건 = (날짜, 업종). 그날 종가 판단 → 다음 날 종가 삼 · 비용 0.3% · 5거래일마다 · 이김 = 지수보다 더 오름(rel) · 참고로 그냥 오름(abs).
regime: bear = 지수 200일선 아래(지금과 비슷) · bull · all. 앞(~2015)·뒤(2016~).
미리 정한 합격선(결과 보기 전 고정 · 바꾸지 않음): 지수 이긴 비율 70%↑ 가 앞·뒤 둘 다 · 건수 100↑ · 서로 다른 해 6↑ · 평균 지수 대비 + · bear 에서.
  조합을 수백 개 보므로 우연히 넘는 것이 섞임 → 이웃 조합(조건 하나만 다른 것)의 절반 이상이 65%↑ 일 때만 「튼튼」으로 표시.
한계: 종목·업종 목록이 오늘 기준(없어진 회사 빠짐) → 이긴 비율이 실제보다 좋게 나옴 · 같은 흐름의 여러 주가 따로 세어짐(해 수 같이 봄). 결과: market/lab/k1223_p70.json
"""
import json, os, sys, signal, itertools, datetime as dt
import numpy as np, pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1222_trend as K


def _bye(*_):
    print("시간 초과 — 스스로 끝냄", flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1500)
except Exception:
    pass

FEE = K.FEE; STEP = 5; HS = (20, 60, 120); SPLIT = K.SPLIT
OUT = "market/lab/k1223_p70.json"
GRID = {"st": ("T", "TN", "any"), "b50": (0.0, 0.6, 0.8), "nh": (0.0, 0.3), "rk": (1, 3, 99), "per": (1, 4)}
NAMES = {"st": {"T": "추세(1·3·6개월 모두 지수보다 셈)", "TN": "추세·새 추세", "any": "상태 안 가림"}, "b50": "종목 중 50일선 위 비율 이상", "nh": "종목 중 1년 고점 10% 안 비율 이상",
         "rk": "1·3·6개월 지수 대비 순위 평균 몇 위 안(99=안 가림)", "per": "추세 상태가 이어진 점검 횟수(5거래일마다) 이상",
         "tg": {"grp": "업종 종목 전부", "alhi": "그 업종의 정배열 + 고점 10% 안 종목 전부"}}


def events(GR, idx_of, reg_idx, start):
    tks = sorted({t for v in GR.values() for t in v})
    idxs = sorted(set(idx_of(t) for t in tks) | {reg_idx})
    px = K.dl(tks + idxs, start)
    if reg_idx not in px:
        return None, {"err": "지수 자료 없음"}
    cal = pd.to_datetime(px[reg_idx].index)
    cal = cal.tz_localize(None) if getattr(cal, "tz", None) is not None else cal
    C = K.frame({t: px[t] for t in tks if t in px}, cal); I = K.frame({t: px[t] for t in idxs if t in px}, cal)
    F = K.feats(C); FI = K.feats(I)
    ri = I[reg_idx]; ma200i = ri.rolling(200, min_periods=150).mean().values; riv = ri.values
    have = set(C.columns)
    gr = {g: [t for t in v if t in have] for g, v in GR.items()}
    gr = {g: v for g, v in gr.items() if len(v) >= 3}
    a = {k: v.values for k, v in F.items()}; col = {t: j for j, t in enumerate(C.columns)}
    Cv = C.values; Iv = I.values; icol = {t: j for j, t in enumerate(I.columns)}
    fi = {k: v.values for k, v in FI.items()}; rj = icol[reg_idx]
    T = len(cal); HM = max(HS); rows = []; run = {g: 0 for g in gr}

    def fw(q, ij, t, h):
        p0 = Cv[t + 1, q]; p1 = Cv[t + 1 + h, q]; i0 = Iv[t + 1, ij]; i1 = Iv[t + 1 + h, ij]
        if not (p0 > 0 and p1 > 0 and i0 > 0 and i1 > 0):
            return None
        raw = p1 / p0 - 1 - FEE
        return None if abs(raw) > 4 else (raw, raw - (i1 / i0 - 1))

    def bas(qs, t, h):
        xs = [fw(q, icol.get(idx_of(C.columns[q])), t, h) for q in qs if icol.get(idx_of(C.columns[q])) is not None]
        xs = [x for x in xs if x is not None]
        if len(xs) < 2:
            return (np.nan, np.nan)
        return (float(np.mean([x[0] for x in xs])), float(np.mean([x[1] for x in xs])))

    for t in range(280, T - HM - 3, STEP):
        if np.isnan(ma200i[t]):
            continue
        x1, x3, x6 = fi["r21"][t, rj], fi["r63"][t, rj], fi["r126"][t, rj]
        if np.isnan(x1) or np.isnan(x3) or np.isnan(x6):
            continue
        G = {}
        for g, v in gr.items():
            j = [col[x] for x in v]
            ok = ~np.isnan(a["r126"][t, j]) & (a["age"][t, j] >= 260)
            if ok.sum() < 3:
                run[g] = 0; continue
            jj = [q for q, o in zip(j, ok) if o]
            m1 = float(np.nanmedian(a["r21"][t, jj])); m3 = float(np.nanmedian(a["r63"][t, jj])); m6 = float(np.nanmedian(a["r126"][t, jj]))
            e1, e3, e6 = m1 - x1, m3 - x3, m6 - x6
            c = Cv[t, jj]; m50 = a["ma50"][t, jj]; m200 = a["ma200"][t, jj]; hd = c / a["hi"][t, jj] - 1
            al = (c > m50) & (m50 > m200)
            s = ("T" if e6 > 0 else "N") if (e1 > 0 and e3 > 0 and m1 > 0 and m3 > 0) else "x"
            run[g] = run[g] + 1 if s in "TN" else 0
            G[g] = {"e1": e1, "e3": e3, "e6": e6, "s": s, "jj": jj, "b50": float(np.nanmean(c > m50)), "nh": float(np.nanmean(hd >= -0.10)),
                    "ah": [q for q, o1, o2 in zip(jj, al, hd >= -0.10) if o1 and o2], "per": run[g]}
        if len(G) < 6:
            continue
        names = list(G)
        def rk(key):
            o = sorted(names, key=lambda g: -G[g][key]); return {g: i for i, g in enumerate(o)}
        R1, R3, R6 = rk("e1"), rk("e3"), rk("e6")
        order = sorted(names, key=lambda g: (R1[g] + R3[g] + R6[g]) / 3); pos = {g: i + 1 for i, g in enumerate(order)}
        d = str(cal[t].date()); bear = bool(riv[t] < ma200i[t])
        for g in names:
            o = G[g]; r = {"d": d, "y": int(d[:4]), "bear": bear, "g": g, "s": o["s"], "b50": o["b50"], "nh": o["nh"], "rk": pos[g], "per": o["per"]}
            for h in HS:
                r["ga%d" % h], r["gr%d" % h] = bas(o["jj"], t, h)
                r["aa%d" % h], r["ar%d" % h] = bas(o["ah"], t, h) if len(o["ah"]) >= 2 else (np.nan, np.nan)
            rows.append(r)
    return pd.DataFrame(rows), {"n_stock": int(C.shape[1]), "n_group": len(gr), "first": str(cal[280].date()), "last": str(cal[-1].date())}


def stat(x, a_, y):
    """x = 지수 대비 · a_ = 그냥 등락"""
    ok = ~np.isnan(x)
    x = x[ok]; a_ = a_[ok]; y = y[ok]
    if len(x) == 0:
        return {"n": 0}
    return {"n": int(len(x)), "win": round(100 * float((x > 0).mean())), "up": round(100 * float((a_ > 0).mean())), "ex": round(100 * float(x.mean()), 2),
            "med": round(100 * float(np.median(x)), 2), "ny": int(len(set(y)))}


def mask(D, c):
    m = np.ones(len(D), bool)
    if c["st"] == "T":
        m &= (D["s"] == "T").values
    elif c["st"] == "TN":
        m &= D["s"].isin(["T", "N"]).values
    m &= (D["b50"] >= c["b50"]).values & (D["nh"] >= c["nh"]).values & (D["rk"] <= c["rk"]).values
    if c["per"] > 1:
        m &= (D["per"] >= c["per"]).values
    return m


def one(D, c, tg, h, reg):
    m = mask(D, c)
    if reg == "bear":
        m &= D["bear"].values
    elif reg == "bull":
        m &= ~D["bear"].values
    S = D[m]
    rc = ("gr%d" if tg == "grp" else "ar%d") % h; ac = ("ga%d" if tg == "grp" else "aa%d") % h
    x = S[rc].values; ab = S[ac].values; y = S["y"].values; A = (S["d"] < SPLIT).values
    return {"all": stat(x, ab, y), "a": stat(x[A], ab[A], y[A]), "b": stat(x[~A], ab[~A], y[~A])}


def ok70(r, lo=70):
    al, A, B = r["all"], r["a"], r["b"]
    return bool(al.get("n", 0) >= 100 and al.get("ny", 0) >= 6 and A.get("n", 0) >= 20 and B.get("n", 0) >= 20 and A["win"] >= lo and B["win"] >= lo and al["ex"] > 0)


def analyse(D):
    keys = list(GRID); combos = [dict(zip(keys, v)) for v in itertools.product(*GRID.values())]
    out = {"tested": 0, "pass": [], "top": {}, "ladder": {}}
    for reg in ("bear", "all", "bull"):
        res = {}
        for tg in ("grp", "alhi"):
            for h in HS:
                for c in combos:
                    res[(tg, h) + tuple(c[k] for k in keys)] = one(D, c, tg, h, reg)
        out["tested"] += len(res)
        cand = []
        for k, r in res.items():
            if r["all"].get("n", 0) < 100 or r["a"].get("n", 0) < 20 or r["b"].get("n", 0) < 20:
                continue
            c = dict(zip(keys, k[2:]))
            # 이웃(조건 하나만 다른 조합)
            nb = []
            for kk in keys:
                for v in GRID[kk]:
                    if v != c[kk]:
                        c2 = dict(c); c2[kk] = v; r2 = res.get((k[0], k[1]) + tuple(c2[q] for q in keys))
                        if r2 and r2["all"].get("n", 0) >= 50:
                            nb.append(min(r2["a"].get("win", 0), r2["b"].get("win", 0)) >= 65)
            item = {"tg": k[0], "h": k[1], "c": c, "r": r, "minwin": min(r["a"]["win"], r["b"]["win"]), "nb65": round(100 * float(np.mean(nb))) if nb else None}
            cand.append(item)
            if ok70(r):
                item2 = dict(item); item2["reg"] = reg; item2["solid"] = bool(nb and np.mean(nb) >= 0.5); out["pass"].append(item2)
        cand.sort(key=lambda z: (-z["minwin"], -z["r"]["all"]["n"]))
        out["top"][reg] = cand[:12]
        # 사다리: 조건을 하나씩 얹을 때 60일 업종 통째 이긴 비율
        steps = [("아무 업종", {"st": "any", "b50": 0.0, "nh": 0.0, "rk": 99, "per": 1}), ("추세·새 추세", {"st": "TN", "b50": 0.0, "nh": 0.0, "rk": 99, "per": 1}),
                 ("추세(6개월까지)", {"st": "T", "b50": 0.0, "nh": 0.0, "rk": 99, "per": 1}), ("+ 종목 60%↑ 50일선 위", {"st": "T", "b50": 0.6, "nh": 0.0, "rk": 99, "per": 1}),
                 ("+ 종목 30%↑ 고점 근처", {"st": "T", "b50": 0.6, "nh": 0.3, "rk": 99, "per": 1}), ("+ 순위 3위 안", {"st": "T", "b50": 0.6, "nh": 0.3, "rk": 3, "per": 1}),
                 ("+ 4번(20일) 넘게 이어짐", {"st": "T", "b50": 0.6, "nh": 0.3, "rk": 3, "per": 4})]
        out["ladder"][reg] = [{"name": nm, "grp": {h: res[("grp", h) + tuple(c[k] for k in keys)] for h in HS}, "alhi": {h: res[("alhi", h) + tuple(c[k] for k in keys)] for h in HS}} for nm, c in steps]
    return out


def main():
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"),
         "why": "🎯 70% 넘는 업종·종목 고르기가 있는지 — 업종 통째·긴 기간·조건 겹치기(사용자 12/23)",
         "how": "한 건 = (날짜, 업종) · 다음 날 종가 삼 · 비용 0.3% · 5거래일마다 · win = 지수 이긴 비율 · up = 그냥 오른 비율 · bear = 지수 200일선 아래 · a ~2015 / b 2016~",
         "names": NAMES, "pass_rule": "bear 에서 지수 이긴 비율 70%↑ 가 앞·뒤 둘 다 · 100건↑ · 6개 해↑ · 평균 + · solid = 이웃 조합 절반 이상이 65%↑",
         "note": "목록이 오늘 기준(없어진 회사 빠짐) — 이긴 비율이 실제보다 좋게 나옴 · 조합을 많이 봐서 우연히 넘는 것이 섞임 · 매수 추천 아님"}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    for tag, fn in (("kr", lambda: events(K.KR, lambda t: "^KQ11" if t.endswith(".KQ") else "^KS11", "^KS11", "2004-01-01")),
                    ("us", lambda: events(K.US, lambda t: "^GSPC", "^GSPC", "2004-01-01"))):
        try:
            D, meta = fn()
            if D is None:
                R[tag] = meta
            else:
                meta["events"] = int(len(D)); meta.update(analyse(D)); R[tag] = meta
        except Exception as e:
            import traceback; traceback.print_exc()
            R[tag] = {"err": repr(e)[:300]}
        json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1, default=str); print(tag, "끝", flush=True)
    for tag in ("kr", "us"):
        o = R.get(tag) or {}
        print(tag, "본 조합", o.get("tested"), "합격", len(o.get("pass") or []))
        for reg in ("bear", "all"):
            for s in (o.get("ladder") or {}).get(reg, []):
                print(tag, reg, s["name"], {h: (v["all"].get("n"), v["all"].get("win"), v["a"].get("win"), v["b"].get("win")) for h, v in s["grp"].items()})
            for z in (o.get("top") or {}).get(reg, [])[:5]:
                print(tag, reg, "top", z["tg"], z["h"], z["c"], z["r"]["all"], z["r"]["a"].get("win"), z["r"]["b"].get("win"), z["nb65"])


if __name__ == "__main__":
    main()
