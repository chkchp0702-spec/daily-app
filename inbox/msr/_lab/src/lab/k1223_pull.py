"""🪃 12/23 사용자 「ㅇㅇ 돌려봐」 — 추세 업종 안에서 「50일선에 가까운(아직 살 수 있는 자리) 종목」 칸 검증
배경: 앱 「📈 추세 주도 종목」(정배열 + 1년 고점 10% 안 · 석 달 순 = alhi)이 12/23 한국에서 안랩(50일선 +127%)·윈스테크넷(+86%)처럼 멀리 달아난 종목만 냄.
      12/22 k1222_trend 에서 「50일선 +20% 넘는 것 빼기」(alhi_ne)는 한국 +0.44%p 로 불합격 · 미국 −1.11%p. → 그래서 다른 길 세 가지를 물음.
묻는 것 ① 거리별 성적: 추세 업종의 정배열·고점 근처 종목을 50일선에서 떨어진 거리(0~10 · 10~20 · 20~50 · 50%↑)로 나눠 20·60거래일 뒤 지수 대비 — 달아난 종목이 정말 더 나쁜가.
묻는 것 ② 가까운 자리 고르기: 정배열 + 50일선 위 0~10%(5% · 15% 도) + 석 달 지수보다 셈 → 석 달 순 3개 — 지금 추세 종목(alhi)·지금 순서(20일 순)와 견줌.
묻는 것 ③ 눌림 기다리기(두뇌가 쓰는 「쫓지 말고 눌림」): 50일선 +20% 넘게 달아난 추세 종목을 바로 사기 vs 20거래일 안에 50일선 +10% 안으로 내려오면 그때 사기(안 오면 안 삼 = 지수와 같음) — 같은 60거래일 창.
그날 종가 판단 → 다음 날 종가 삼 · 비용 0.3% · 5거래일마다 · bear = 지수 200일선 아래(지금과 비슷) · 앞(~2015)·뒤(2016~).
미리 정한 합격선(결과 보기 전 고정): bear 에서 견주는 쪽보다 +0.5%p↑ · 앞·뒤 둘 다 + · 지수 이긴 비율 50%↑ · 100번↑ · 손잡이(5·10·15%) 셋 중 둘 이상 같은 방향.
한계: 종목·업종 목록이 오늘 기준(없어진 회사 빠짐) → 순서끼리 비교만. 결과: market/lab/k1223_pull.json · 앱은 결과 보고 정함
"""
import json, os, sys, signal, datetime as dt
import numpy as np, pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1222_trend as K


def _bye(*_):
    print("시간 초과 — 스스로 끝냄", flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1500)
except Exception:
    pass

FEE = K.FEE; STEP = 5; HS = (20, 60); N = 3
OUT = "market/lab/k1223_pull.json"
BK = (("b00", 0.0, 0.10, "50일선 위 0~10%"), ("b10", 0.10, 0.20, "10~20%"), ("b20", 0.20, 0.50, "20~50%"), ("b50", 0.50, 99, "50% 넘게"))
PMODE = {"alhi": "지금 추세 종목(정배열 + 고점 10% 안 · 석 달 순)", "now": "20일 많이 오른 순", "near5": "정배열 + 50일선 위 0~5% + 석 달 지수보다 셈 · 석 달 순",
         "near10": "정배열 + 50일선 위 0~10% + 석 달 지수보다 셈 · 석 달 순", "near15": "정배열 + 50일선 위 0~15% + 석 달 지수보다 셈 · 석 달 순",
         "near10hi": "near10 + 1년 고점 10% 안", "ne30": "alhi 에서 50일선 +30% 넘는 것 빼기"}
WAIT_EXT = 0.20; WAIT_IN = 0.10; WAIT_D = 20


def run(GR, idx_of, reg_idx, start):
    tks = sorted({t for v in GR.values() for t in v})
    idxs = sorted(set(idx_of(t) for t in tks) | {reg_idx})
    px = K.dl(tks + idxs, start)
    if reg_idx not in px:
        return {"err": "지수 자료 없음"}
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
    T = len(cal); HM = max(HS)
    pres = {m: [] for m in PMODE}; bres = {b[0]: [] for b in BK}; wres = []; wn = [0, 0]; extlog = []

    def seg(j, ij, s, e):
        p0 = Cv[s, j]; p1 = Cv[e, j]; i0 = Iv[s, ij]; i1 = Iv[e, ij]
        if not (p0 > 0 and p1 > 0 and i0 > 0 and i1 > 0):
            return None
        raw = p1 / p0 - 1 - FEE
        return None if abs(raw) > 4 else raw - (i1 / i0 - 1)

    def fwd(j, ij, t, h):
        return seg(j, ij, t + 1, t + 1 + h)

    def mean(xs):
        xs = [x for x in xs if x is not None]
        return float(np.mean(xs)) if xs else None

    for t in range(280, T - HM - 3, STEP):
        if np.isnan(ma200i[t]):
            continue
        base = {"d": str(cal[t].date()), "bear": bool(riv[t] < ma200i[t]), "reb": bool(riv[t] / riv[t - 20] - 1 > 0)}
        x1, x3, x6 = fi["r21"][t, rj], fi["r63"][t, rj], fi["r126"][t, rj]
        if np.isnan(x1) or np.isnan(x3) or np.isnan(x6):
            continue
        G = {}
        for g, v in gr.items():
            j = [col[x] for x in v]
            ok = ~np.isnan(a["r126"][t, j]) & (a["age"][t, j] >= 260)
            if ok.sum() < 3:
                continue
            jj = [q for q, o in zip(j, ok) if o]
            m1 = float(np.nanmedian(a["r21"][t, jj])); m3 = float(np.nanmedian(a["r63"][t, jj])); m6 = float(np.nanmedian(a["r126"][t, jj]))
            e1, e3, e6 = m1 - x1, m3 - x3, m6 - x6
            s = ("T" if e6 > 0 else "N") if (e1 > 0 and e3 > 0 and m1 > 0 and m3 > 0) else "x"
            G[g] = {"e1": e1, "e3": e3, "e6": e6, "s": s, "jj": jj}
        if len(G) < 6:
            continue
        names = list(G)
        def rk(key):
            o = sorted(names, key=lambda g: -G[g][key]); return {g: i for i, g in enumerate(o)}
        R1, R3, R6 = rk("e1"), rk("e3"), rk("e6")
        gs = sorted([g for g in names if G[g]["s"] in "TN"], key=lambda g: (R1[g] + R3[g] + R6[g]) / 3)[:6]
        cand = {}
        for g in gs:
            for q in G[g]["jj"]:
                x = C.columns[q]; ij = icol.get(idx_of(x))
                if ij is None or x in cand:
                    continue
                f20 = fwd(q, ij, t, 20)
                if f20 is None:
                    continue
                c = Cv[t, q]; m50 = a["ma50"][t, q]; m200 = a["ma200"][t, q]
                if not (m50 > 0):
                    continue
                cand[x] = {"q": q, "ij": ij, "r20": a["r20"][t, q], "x20": fi["r20"][t, ij], "r63": a["r63"][t, q], "x63": fi["r63"][t, ij],
                           "al": bool(c > m50 > m200), "hd": c / a["hi"][t, q] - 1, "ext": c / m50 - 1, "e20": f20, "e60": fwd(q, ij, t, 60)}
        if not cand:
            continue
        L = list(cand.values())
        by63 = lambda vs_: sorted(vs_, key=lambda v: -(v["r63"] if not np.isnan(v["r63"]) else -9))
        alhi_all = by63([v for v in L if v["al"] and v["hd"] >= -0.10])
        def near(mx):
            return by63([v for v in L if v["al"] and 0 <= v["ext"] <= mx and v["r63"] > v["x63"]])
        pk = {"alhi": alhi_all[:N], "now": sorted([v for v in L if v["r20"] > 0 and v["r20"] > v["x20"]], key=lambda v: -v["r20"])[:N],
              "near5": near(0.05)[:N], "near10": near(0.10)[:N], "near15": near(0.15)[:N],
              "near10hi": [v for v in near(0.10) if v["hd"] >= -0.10][:N], "ne30": [v for v in alhi_all if v["ext"] <= 0.30][:N]}
        for m, ps in pk.items():
            if not ps:
                continue
            r = dict(base); r["e20"] = mean([v["e20"] for v in ps]); r["e60"] = mean([v["e60"] for v in ps]); pres[m].append(r)
        if alhi_all[:N]:
            extlog.append(float(np.median([v["ext"] for v in alhi_all[:N]])) if base["bear"] else np.nan)
        for k, lo, hi, _ in BK:
            ps = [v for v in alhi_all if lo <= v["ext"] < hi]
            if ps:
                r = dict(base); r["e20"] = mean([v["e20"] for v in ps]); r["e60"] = mean([v["e60"] for v in ps]); r["k"] = len(ps); bres[k].append(r)
        # ③ 눌림 기다리기 — 달아난 추세 종목(top3 중 50일선 +20% 넘는 것)
        nw = []; wt = []
        for v in alhi_all[:N]:
            if v["ext"] <= WAIT_EXT or v["e60"] is None:
                continue
            q, ij = v["q"], v["ij"]; end = t + 1 + 60; got = None
            for u in range(t + 1, t + 1 + WAIT_D):
                c = Cv[u, q]; m = a["ma50"][u, q]
                if c > 0 and m > 0 and c / m - 1 <= WAIT_IN:
                    got = u; break
            wn[0] += 1
            if got is None:
                w = 0.0
            else:
                wn[1] += 1
                w = seg(q, ij, got + 1, end)
                if w is None:
                    continue
            nw.append(v["e60"]); wt.append(w)
        if nw:
            r = dict(base); r["now"] = float(np.mean(nw)); r["wait"] = float(np.mean(wt)); r["k"] = len(nw); wres.append(r)

    out = {"n_stock": int(C.shape[1]), "n_group": len(gr), "first": str(cal[280].date()), "last": str(cal[-1].date())}
    out["pick"] = {m: {"e20": K.cuts(pres[m], "e20"), "e60": K.cuts(pres[m], "e60")} for m in PMODE}
    out["pick_vs"] = {}
    for b in ("alhi", "now"):
        v20 = K.vs(pres, b, "e20")
        out["pick_vs"][b] = {"e20": v20, "e60": K.vs(pres, b, "e60"), "pass": K.passed(v20, {m: out["pick"][m]["e20"]["bear"] for m in PMODE})}
    out["bucket"] = {k: {"name": nm, "e20": K.cuts(bres[k], "e20"), "e60": K.cuts(bres[k], "e60")} for k, _, _, nm in BK}
    out["wait60"] = {"now": K.cuts(wres, "now"), "wait": K.cuts(wres, "wait"), "tried": wn[0], "came": wn[1],
                     "vs": K.vs({"now": wres, "wait": [dict(r, now=r["wait"]) for r in wres]}, "now", "now").get("wait")}
    e = np.array(extlog, float); e = e[~np.isnan(e)]
    out["alhi_ext_bear"] = None if len(e) < 10 else {"med": round(100 * float(np.median(e)), 1), "p90": round(100 * float(np.percentile(e, 90)), 1), "over20": round(100 * float((e > 0.2).mean()))}
    return out


def main():
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"),
         "why": "🪃 추세 업종 안 「50일선에 가까운 종목」 칸 검증(사용자 12/23 「돌려봐」)",
         "how": "추세·새 추세 업종 6곳 안 · 그날 종가 판단 · 다음 날 종가 삼 · 20·60거래일 뒤 · 비용 0.3% · 5거래일마다 · 값 = 지수 대비 · bear = 지수 200일선 아래 · a ~2015 / b 2016~",
         "names": {"pick": PMODE, "wait": "달아난 추세 종목(50일선 +20%↑)을 바로 사기 vs 20거래일 안에 +10% 안으로 오면 사기(안 오면 지수와 같음) · 같은 60거래일"},
         "pass_rule": "bear 에서 견주는 쪽보다 20일 뒤 +0.5%p↑ · 앞·뒤 둘 다 + · 지수 이긴 비율 50%↑ · 100번↑ · near5·10·15 중 둘 이상 같은 방향",
         "note": "종목·업종 목록이 오늘 기준(없어진 회사 빠짐) — 순서끼리 비교만 믿을 것 · 매수 추천 아님"}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    for tag, fn in (("kr", lambda: run(K.KR, lambda t: "^KQ11" if t.endswith(".KQ") else "^KS11", "^KS11", "2004-01-01")),
                    ("us", lambda: run(K.US, lambda t: "^GSPC", "^GSPC", "2004-01-01"))):
        try:
            R[tag] = fn()
        except Exception as e:
            import traceback; traceback.print_exc()
            R[tag] = {"err": repr(e)[:300]}
        json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1); print(tag, "끝", flush=True)
    for tag in ("kr", "us"):
        o = R.get(tag) or {}
        for m, v in (o.get("pick") or {}).items():
            print(tag, "고르기", m, v["e20"].get("bear"), "| 60", v["e60"].get("bear"))
        for b in ("alhi", "now"):
            for m, v in ((o.get("pick_vs") or {}).get(b, {}).get("e20") or {}).items():
                print(tag, "vs", b, m, v.get("bear"), v.get("bear_a"), v.get("bear_b"), o["pick_vs"][b]["pass"].get(m))
        for k, v in (o.get("bucket") or {}).items():
            print(tag, "거리", v["name"], v["e20"].get("bear"), "| 60", v["e60"].get("bear"))
        print(tag, "기다리기", o.get("wait60"), o.get("alhi_ext_bear"))


if __name__ == "__main__":
    main()
