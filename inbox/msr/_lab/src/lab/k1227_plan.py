"""🎯 12/27 사용자 「시장 업종 종목 수익 확률 70% 이상 달성하기 위한 모든 검증 및 플랜 수행해」 — 70% 플랜 격자
지금까지(12/23~27): 「무엇을 고르나」(종목·업종·조건·실적·성장·손절)는 확률을 못 올림. 올린 것은 「언제」와 「넓은 묶음으로 오래」뿐.
→ 남은 지렛대 세 가지를 시장·업종·종목 세 층에서 한 번에 다 재 봄: ① 얼마나 오래 드나 ② 나눠서 사나 ③ 목표 수익에서 파나(+ 지수가 평균선 위일 때만 사나).
층(무엇을):  idx 지수 · sec3 센 업종 3곳(석 달·여섯 달·1년 순위 평균) · wide 목록 종목 전부 같은 비중 · k2 정배열+1년 고점 10% 안 종목 전부(🧺) · k2top5 그중 여섯 달 가장 센 5개
            · one 🧺 종목 하나씩(종목 하나의 확률)
기간:  126 · 252 · 504 · 756 거래일(6개월 · 1년 · 2년 · 3년)
방법:  hold 한 번에 사서 끝까지 · split6 한 달 간격 6번에 나눠 삼(같은 종목) · tgt10 / tgt20 묶음이 +10% / +20% 에 닿으면 팔고 아니면 끝까지
장 상태:  any 아무 때나 · m2 지수가 200일선·50일선 위일 때만 삼
5거래일마다 · 다음 날 종가에 삼 · 비용 0.3% · 판 뒤는 현금.
미리 정한 합격선(결과 보기 전 고정): 날짜 120↑(앞 ~2015·뒤 2016~ 각 40↑) · 이익으로 끝난 비율 70%↑(앞·뒤 각 65%↑) · 앞·뒤 평균 + · 겹치지 않는 구간 수(기간 대비 자료 길이) 6↑
  목표가 방법(tgt)은 추가로 평균 수익이 「끝까지 들기」의 절반↑ 일 때만 합격 — 아니면 「겉보기」(작은 이익을 자주 먹고 큰 손실을 가끔 맞는 꼴)로 따로 표시.
  종목 하나(one)는 날짜가 아니라 종목·날짜 건수로 셈(같은 기준).
한계: 오늘 목록 종목(없어진 회사 빠짐 → 특히 긴 기간·종목 층은 실제보다 좋게 나옴) · 기간이 길수록 서로 겹치는 구간이 많아 「독립된 경우」는 몇 번 안 됨(eff 로 표시) · 매수 추천 아님.
결과: market/lab/k1227_plan_<시장>.json — 이 파일은 MARKET 을 바꿔 부르는 조각(k1227_p_*.py)이 돌림(3분 넘는 요청이 서버에서 사라져서 시장 하나씩).
"""
import json, os, sys, signal, time, datetime as dt
import numpy as np, pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1224_u as U
import k1222_trend as K

T0 = time.time(); MARKET = "us"; LIMIT = 170


def _bye(*_):
    print("시간 초과 — 스스로 끝냄", flush=True); os._exit(3)


SPLIT = U.SPLIT; FEE = U.FEE; HS = (126, 252, 504, 756); STEP = 5
UN = {"idx": "지수", "sec3": "센 업종 3곳", "wide": "목록 종목 전부", "k2": "정배열·고점 근처 전부(🧺)", "k2top5": "🧺 중 가장 센 5개", "one": "🧺 종목 하나"}
RN = {"hold": "한 번에 사서 끝까지", "split6": "6번에 나눠 사기", "tgt10": "+10% 목표에 팔기", "tgt20": "+20% 목표에 팔기"}


def secmap(key):
    if key == "kr":
        return {k: v for k, v in K.KR.items() if k != "기타"}
    if key == "us":
        return K.US
    try:
        import k1226_sec as S6
        return S6.SEC3.get({"jp": "JP", "cn": "CN", "hk": "HK"}.get(key, ""), {})
    except Exception:
        return {}


def st(xs):
    xs = np.asarray(xs, float); xs = xs[np.isfinite(xs)]
    if len(xs) == 0:
        return {"n": 0}
    return {"n": int(len(xs)), "up": round(100 * float((xs > 0).mean())), "avg": round(100 * float(xs.mean()), 1), "med": round(100 * float(np.median(xs)), 1),
            "bad10": round(100 * float(np.percentile(xs, 10)), 1), "worst": round(100 * float(xs.min()), 1)}


def rules_1d(b, H):
    """묶음 한 줄(b[0]=1) → 방법별 수익"""
    out = {}; hold = b[H] - 1 - FEE; out["hold"] = hold
    seg = b[1:H + 1]
    for nm, x in (("tgt10", 1.10), ("tgt20", 1.20)):
        hit = seg >= x
        out[nm] = (seg[int(hit.argmax())] - 1 - FEE) if hit.any() else hold
    e = b[[0, 21, 42, 63, 84, 105]]
    out["split6"] = float(np.mean(b[H] / e)) - 1 - FEE
    return out


def run(key):
    signal.signal(signal.SIGALRM, _bye); signal.alarm(max(30, int(LIMIT - (time.time() - T0))))
    D = U.load(key)
    if D is None:
        return {"err": "지수 자료 없음"}
    C, cal, reg = D["C"].ffill(), D["cal"], D["reg"]; T = len(cal); dates = [str(x.date()) for x in cal]; cols = list(C.columns); cv = C.values.astype(np.float64); rv = reg.values
    print(key, "자료", C.shape, "초", round(time.time() - T0), flush=True)
    ma50 = C.rolling(50, min_periods=40).mean(); ma200 = C.rolling(200, min_periods=150).mean(); hi = C.rolling(252, min_periods=120).max()
    k2 = ((C > ma50) & (ma50 > ma200) & (C / hi - 1 >= -0.10) & (C.notna().cumsum() >= 260)).values
    r126 = (C / C.shift(126) - 1).values; live = (C.notna().cumsum() >= 260).values
    i50 = reg.rolling(50, min_periods=40).mean().values; i200 = reg.rolling(200, min_periods=150).mean().values
    m2 = (rv > i200) & (rv > i50)
    # 업종 지수
    ret = C.pct_change(fill_method=None).clip(-0.5, 0.5); SX = {}
    for g, v in secmap(key).items():
        v = [t for t in v if t in C.columns]
        if len(v) < 2:
            continue
        m = ret[v].mean(axis=1).where(ret[v].notna().sum(axis=1) >= 2); f = m.first_valid_index()
        if f is None:
            continue
        s = (1 + m.fillna(0)).cumprod(); s[m.index < f] = np.nan; SX[g] = s
    SX = pd.DataFrame(SX); sv = SX.values if len(SX.columns) else np.zeros((T, 0))
    if sv.shape[1] >= 6:
        mom = sum((SX / SX.shift(n) - 1).rank(axis=1, pct=True) for n in (63, 126, 252)).where((SX / SX.shift(252) - 1).notna()).values
    else:
        mom = None
    HM = max(HS); res = {}      # res[(unit, H, rule)] = [(t, r)]

    def put(u, t, path):
        for H in HS:
            if len(path) > H and np.isfinite(path[H]):
                for rn, r in rules_1d(path, H).items():
                    res.setdefault((u, H, rn), []).append((t, float(r)))
    one = {}                    # one[(H, rule)] = [(t, r)...]
    for t in range(260, T - 2 - HS[0], STEP):
        e = t + 1; end = min(T, e + HM + 1)
        if rv[e] > 0:
            put("idx", t, rv[e:end] / rv[e])
        okc = live[t] & np.isfinite(cv[e]) & (cv[e] > 0)
        if okc.sum() >= 20:
            P = cv[e:end][:, okc] / cv[e][okc]; put("wide", t, np.nanmean(P, axis=1))
        pk = np.flatnonzero(k2[t] & np.isfinite(cv[e]) & (cv[e] > 0))
        if len(pk) >= 5:
            P = cv[e:end][:, pk] / cv[e][pk]; put("k2", t, np.nanmean(P, axis=1))
            top = np.argsort(-np.where(np.isfinite(r126[t][pk]), r126[t][pk], -9))[:5]; put("k2top5", t, np.nanmean(P[:, top], axis=1))
            for H in HS[:3]:
                if P.shape[0] > H:
                    hold = P[H] - 1 - FEE; one.setdefault((H, "hold"), []).append((t, hold))
                    seg = P[1:H + 1]
                    for nm, x in (("tgt10", 1.10), ("tgt20", 1.20)):
                        hit = seg >= x; a = hit.argmax(axis=0); r = np.where(hit.any(axis=0), seg[a, np.arange(seg.shape[1])] - 1 - FEE, hold)
                        one.setdefault((H, nm), []).append((t, r))
        if mom is not None:
            ok = np.isfinite(mom[t]) & np.isfinite(sv[e])
            if ok.sum() >= 6:
                cand = np.flatnonzero(ok); top = cand[np.argsort(-mom[t][cand])[:3]]
                put("sec3", t, np.nanmean(sv[e:end][:, top] / sv[e][top], axis=1))
    print(key, "계산 끝 초", round(time.time() - T0), flush=True)
    span = T - 260
    out = {"name": D["name"], "n_stock": len(cols), "n_sec": int(sv.shape[1]), "first": dates[260], "last": dates[-1], "grid": {}, "pass": [], "fake": [],
           "now": {"asof": dates[-1], "m2": bool(m2[-1]), "n_k2": int(k2[-1].sum())}}

    def cell(rows, H, hold_avg=None, is_tgt=False, per_event=False):
        # rows: [(t, r or array)]
        def cut(f):
            xs = [np.atleast_1d(r) for t, r in rows if f(t)]
            return np.concatenate(xs) if xs else np.array([])
        nd = lambda f: len({t for t, _ in rows if f(t)})
        o = {}
        for sn, sf in (("any", lambda t: True), ("m2", lambda t: bool(m2[t]))):
            A = lambda t: sf(t) and dates[t] < SPLIT; B = lambda t: sf(t) and dates[t] >= SPLIT
            x = {"all": st(cut(sf)), "a": st(cut(A)), "b": st(cut(B)), "nd": nd(sf), "nda": nd(A), "ndb": nd(B), "eff": round(span / H, 1)}
            ok = False; fk = False
            if x["nd"] >= 120 and x["nda"] >= 40 and x["ndb"] >= 40 and x["eff"] >= 6:
                base = bool(x["all"]["up"] >= 70 and x["a"]["up"] >= 65 and x["b"]["up"] >= 65 and x["a"]["avg"] > 0 and x["b"]["avg"] > 0)
                if base and is_tgt:
                    ha = (hold_avg or {}).get(sn)
                    if ha is not None and x["all"]["avg"] < 0.5 * ha:
                        fk = True
                    else:
                        ok = True
                elif base:
                    ok = True
            x["ok"] = ok; x["fake"] = fk; o[sn] = x
        return o
    for u in ("idx", "sec3", "wide", "k2", "k2top5"):
        for H in HS:
            hc = None
            for rn in ("hold", "split6", "tgt10", "tgt20"):
                rows = res.get((u, H, rn)) or []
                if not rows:
                    continue
                c = cell(rows, H, hold_avg=({s: hc[s]["all"].get("avg") for s in hc} if hc else None), is_tgt=rn.startswith("tgt"))
                if rn == "hold":
                    hc = c
                out["grid"]["%s|%d|%s" % (u, H, rn)] = c
                for s in c:
                    if c[s]["ok"]:
                        out["pass"].append("%s|%d|%s|%s" % (u, H, rn, s))
                    if c[s]["fake"]:
                        out["fake"].append("%s|%d|%s|%s" % (u, H, rn, s))
    for H in HS[:3]:
        hc = None
        for rn in ("hold", "tgt10", "tgt20"):
            rows = one.get((H, rn)) or []
            if not rows:
                continue
            c = cell(rows, H, hold_avg=({s: hc[s]["all"].get("avg") for s in hc} if hc else None), is_tgt=rn.startswith("tgt"))
            if rn == "hold":
                hc = c
            out["grid"]["one|%d|%s" % (H, rn)] = c
            for s in c:
                if c[s]["ok"]:
                    out["pass"].append("one|%d|%s|%s" % (H, rn, s))
                if c[s]["fake"]:
                    out["fake"].append("one|%d|%s|%s" % (H, rn, s))
    return out


def main():
    key = MARKET; OUT = "market/lab/k1227_plan_%s.json" % key
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "why": "🎯 70% 플랜 격자 — 무엇을(6층) × 얼마나 오래(4) × 어떻게(4) × 장 상태(2) (사용자 12/27 「70% 이상 달성하기 위한 모든 검증 및 플랜」)",
         "how": "칸 이름 = 층|거래일|방법 · any 아무 때나 / m2 지수가 200일선·50일선 위 · up = 이익으로 끝난 비율 · nd = 날짜 수 · eff = 겹치지 않는 구간 수 · a ~2015 / b 2016~",
         "un": UN, "rn": RN, "pass_rule": "날짜 120↑(앞·뒤 40↑) · 70%↑(앞·뒤 65%↑) · 앞·뒤 평균 + · eff 6↑ · 목표가 방법은 평균이 끝까지 들기의 절반↑(아니면 겉보기 fake)", "note": "오늘 목록 종목 · 긴 기간은 독립 구간이 적음 · 매수 추천 아님"}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    try:
        R[key] = run(key)
    except Exception as e:
        import traceback; traceback.print_exc(); R[key] = {"err": repr(e)[:300]}
    json.dump(R, open(OUT, "w"), ensure_ascii=False, separators=(",", ":"))
    o = R[key]
    if "grid" not in o:
        print(key, o); return
    print(key, o["first"], "합격", len(o["pass"]), "겉보기", len(o["fake"]), "지금", o["now"])
    for u in UN:
        for H in HS:
            line = []
            for rn in RN:
                c = o["grid"].get("%s|%d|%s" % (u, H, rn))
                if c:
                    line.append("%s %s/%s%s %s/%s%s" % (rn, c["any"]["all"].get("up"), c["any"]["all"].get("avg"), "✅" if c["any"]["ok"] else ("~" if c["any"]["fake"] else ""), c["m2"]["all"].get("up"), c["m2"]["all"].get("avg"), "✅" if c["m2"]["ok"] else ("~" if c["m2"]["fake"] else "")))
            if line:
                print("  ", u.ljust(6), H, " | ".join(line))


if __name__ == "__main__":
    main()
