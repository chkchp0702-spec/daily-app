"""🧺 12/23 사용자 「해봐」 — 종목 칸 기준을 「이긴 비율」에서 「여러 종목 묶음의 평균」으로 다시 짜기 전 검증
오늘 알게 된 것: 종목 하나씩은 어떤 조건에서도 이긴 비율 50% 안팎인데 평균은 + → 벌이가 「가끔 크게 이김」에서 나옴 → 3개만 고르면 그 한두 개를 놓칠 수 있음.
묻는 것: 추세·새 추세 업종 6곳의 「정배열 + 1년 고점 10% 안」 종목을 몇 개 묶어야 하나 — 3개(지금 검증된 것) · 5개 · 10개 · 전부 · 업종당 2개씩(앱이 실제로 보여 주는 방식 · 5개까지 / 전부).
날짜마다 묶음 하나(같은 비중) → 20·60·120거래일 뒤 지수 대비. 평균 · 가운데값 · 이긴 비율 · 나쁜 10% 구간(bad10) · 흔들림(sd) · 평균/흔들림.
그날 종가 판단 → 다음 날 종가 삼 · 비용 0.3% · 5거래일마다 · bear = 지수 200일선 아래(지금과 비슷) · 앞(~2015)·뒤(2016~).
미리 정한 채택 기준(결과 보기 전 고정): bear · 60일에서 ① 평균 지수 대비가 앞·뒤 둘 다 + ② 「20일 많이 오른 순 3개」보다 평균이 낮지 않음 ③ 지금 3개 묶음보다 bad10 이 1.5%p↑ 얕음
  → 통과한 것 중 평균/흔들림이 가장 큰 묶음을 채택. 하나도 없으면 3개 그대로.
한계: 목록이 오늘 기준(없어진 회사 빠짐) → 평균이 실제보다 좋게 나옴 · 묶음끼리 비교만. 결과: market/lab/k1223_basket.json
"""
import json, os, sys, signal, datetime as dt
import numpy as np, pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1222_trend as K


def _bye(*_):
    print("시간 초과 — 스스로 끝냄", flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1300)
except Exception:
    pass

FEE = K.FEE; STEP = 5; HS = (20, 60, 120); SPLIT = K.SPLIT
OUT = "market/lab/k1223_basket.json"
MODE = {"now": "20일 많이 오른 순 3개(옛 순서)", "top3": "석 달 센 순 3개(지금 검증된 것)", "top5": "석 달 센 순 5개", "top10": "석 달 센 순 10개", "all": "정배열+고점 근처 전부",
        "sec2_5": "업종당 2개까지 · 석 달 순 5개(앱 화면)", "sec2": "업종당 2개까지 전부(많으면 12개)", "sec3": "업종당 3개까지 전부(많으면 18개)"}


def st(a):
    a = np.array([x for x in a if x is not None and x == x], float)
    if len(a) == 0:
        return {"n": 0}
    sd = float(a.std(ddof=1)) if len(a) > 2 else None
    return {"n": int(len(a)), "ex": round(100 * float(a.mean()), 2), "med": round(100 * float(np.median(a)), 2), "win": round(100 * float((a > 0).mean())),
            "bad10": round(100 * float(np.percentile(a, 10)), 1), "sd": None if not sd else round(100 * sd, 1), "ir": None if not sd else round(float(a.mean()) / sd, 3)}


def cuts(rows, key):
    f = lambda c: [r.get(key) for r in rows if c(r)]
    return {"all": st(f(lambda r: True)), "bear": st(f(lambda r: r["bear"])), "bear_a": st(f(lambda r: r["bear"] and r["d"] < SPLIT)), "bear_b": st(f(lambda r: r["bear"] and r["d"] >= SPLIT)),
            "bull": st(f(lambda r: not r["bear"]))}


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
    res = {m: [] for m in MODE}; single = []; sizes = {m: [] for m in MODE}

    def fwd(j, ij, t, h):
        p0 = Cv[t + 1, j]; p1 = Cv[t + 1 + h, j]; i0 = Iv[t + 1, ij]; i1 = Iv[t + 1 + h, ij]
        if not (p0 > 0 and p1 > 0 and i0 > 0 and i1 > 0):
            return None
        raw = p1 / p0 - 1 - FEE
        return None if abs(raw) > 4 else raw - (i1 / i0 - 1)

    for t in range(280, T - HM - 3, STEP):
        if np.isnan(ma200i[t]):
            continue
        base = {"d": str(cal[t].date()), "bear": bool(riv[t] < ma200i[t])}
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
            G[g] = {"e1": e1, "e3": e3, "e6": e6, "tn": bool(e1 > 0 and e3 > 0 and m1 > 0 and m3 > 0), "jj": jj}
        if len(G) < 6:
            continue
        names = list(G)
        def rk(key):
            o = sorted(names, key=lambda g: -G[g][key]); return {g: i for i, g in enumerate(o)}
        R1, R3, R6 = rk("e1"), rk("e3"), rk("e6")
        gs = sorted([g for g in names if G[g]["tn"]], key=lambda g: (R1[g] + R3[g] + R6[g]) / 3)[:6]
        cand = {}
        for g in gs:
            for q in G[g]["jj"]:
                x = C.columns[q]; ij = icol.get(idx_of(x))
                if ij is None or x in cand:
                    continue
                c = Cv[t, q]; m50 = a["ma50"][t, q]; m200 = a["ma200"][t, q]
                f = {h: fwd(q, ij, t, h) for h in HS}
                if f[20] is None:
                    continue
                cand[x] = {"g": g, "r20": a["r20"][t, q], "x20": fi["r20"][t, ij], "r63": a["r63"][t, q], "x63": fi["r63"][t, ij], "r21": a["r21"][t, q],
                           "al": bool(c > m50 > m200), "hd": c / a["hi"][t, q] - 1, "f": f}
        if not cand:
            continue
        L = list(cand.values())
        alhi = sorted([v for v in L if v["al"] and v["hd"] >= -0.10], key=lambda v: -(v["r63"] if v["r63"] == v["r63"] else -9))
        def per_sec(k, strict=False):
            out = []; cnt = {}
            for v in alhi:
                if strict and not (v["r63"] > v["x63"] and v["r21"] > 0):
                    continue
                if cnt.get(v["g"], 0) < k:
                    cnt[v["g"]] = cnt.get(v["g"], 0) + 1; out.append(v)
            return out
        pk = {"now": sorted([v for v in L if v["r20"] > 0 and v["r20"] > v["x20"]], key=lambda v: -v["r20"])[:3], "top3": alhi[:3], "top5": alhi[:5], "top10": alhi[:10], "all": alhi,
              "sec2_5": per_sec(2, True)[:5], "sec2": per_sec(2, True), "sec3": per_sec(3, True)}
        for m, ps in pk.items():
            if not ps:
                continue
            r = dict(base)
            for h in HS:
                xs = [v["f"][h] for v in ps if v["f"][h] is not None]
                r["e%d" % h] = float(np.mean(xs)) if xs else None
            res[m].append(r); sizes[m].append(len(ps))
        for v in alhi:                                            # 종목 하나씩(묶음과 견줄 것)
            r = dict(base)
            for h in HS:
                r["e%d" % h] = v["f"][h]
            single.append(r)
    out = {"n_stock": int(C.shape[1]), "first": str(cal[280].date()), "last": str(cal[-1].date())}
    out["mode"] = {m: {"size_med": (float(np.median(sizes[m])) if sizes[m] else None), **{"e%d" % h: cuts(res[m], "e%d" % h) for h in HS}} for m in MODE}
    out["single"] = {"e%d" % h: cuts(single, "e%d" % h) for h in HS}
    # 채택 판정(60일 · bear)
    b = lambda m, k="bear": out["mode"][m]["e60"][k]
    base3 = b("top3"); nowb = b("now"); ok = {}
    for m in MODE:
        if m in ("now", "top3"):
            continue
        x, xa, xb = b(m), b(m, "bear_a"), b(m, "bear_b")
        if not x.get("n") or not base3.get("n"):
            ok[m] = False; continue
        ok[m] = bool(xa.get("ex", -1) > 0 and xb.get("ex", -1) > 0 and x["ex"] >= nowb.get("ex", 0) and x["bad10"] - base3["bad10"] >= 1.5)
    out["adopt_ok"] = ok
    good = [m for m, v in ok.items() if v]
    out["adopt"] = max(good, key=lambda m: b(m).get("ir") or -9) if good else "top3"
    return out


def main():
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "why": "🧺 종목 칸을 묶음 평균 기준으로 — 몇 개를 묶어야 하나(사용자 12/23 「해봐」)",
         "how": "추세·새 추세 업종 6곳 · 정배열 + 1년 고점 10% 안 · 날짜마다 묶음 하나(같은 비중) · 다음 날 종가 삼 · 비용 0.3% · 5거래일마다 · 값 = 지수 대비 · bear = 지수 200일선 아래 · a ~2015 / b 2016~",
         "names": MODE, "adopt_rule": "bear · 60일: 평균이 앞·뒤 둘 다 + · 「20일 많이 오른 순 3개」보다 평균이 낮지 않음 · 3개 묶음보다 bad10 이 1.5%p↑ 얕음 → 통과한 것 중 평균/흔들림 최대",
         "note": "목록이 오늘 기준(없어진 회사 빠짐) — 평균이 실제보다 좋게 나옴 · 묶음끼리 비교만 · 매수 추천 아님"}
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
        print(tag, "채택", o.get("adopt"), o.get("adopt_ok"))
        for m, v in (o.get("mode") or {}).items():
            print(tag, m, v.get("size_med"), "20", v["e20"]["bear"], "| 60", v["e60"]["bear"], "| 120", v["e120"]["bear"])
        print(tag, "종목 하나씩", (o.get("single") or {}).get("e60", {}).get("bear"))


if __name__ == "__main__":
    main()
