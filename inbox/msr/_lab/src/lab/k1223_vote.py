"""🗳 12/23 사용자 「아까 이것들의 나머지를 먼저 진행해보자」 — ④ 서로 다른 신호 다수결 + ⑤ 시장이 받쳐 줄 때만 (③ 값 말고 다른 정보는 k1223_egap)
한 건 = (날짜, 종목). 신호 7개 중 몇 개가 겹쳤나(k)별로 20·60거래일 뒤 지수 이긴 비율.
신호: s1 추세·새 추세 업종 소속 · s2 정배열(값>50일선>200일선) · s3 1년 고점 5% 안 · s4 석 달·여섯 달 모두 지수보다 셈
      s5 거래 늘며 오름(20일 평균 거래량 ≥ 120일 평균 ×1.3 · 20일 +) · s6 12-1 모멘텀 상위 30% · s7 큰 거래 갭 뒤 버팀(최근 40일 안에 시가 +4%↑ 갭 · 거래량 50일 평균 2배↑ · 지금 값 ≥ 그날 시가)
다음 날 종가 삼 · 비용 0.3% · 5거래일마다 · bear = 지수 200일선 아래 · bull = 위 · up50 = 지수 50일선 위 · 앞(~2015)·뒤(2016~).
미리 정한 합격선(결과 보기 전 고정): 지수 이긴 비율 70%↑ 가 앞·뒤 둘 다 · 100건↑ · 6개 해↑ · 평균 + (bear 가 지금과 비슷한 장 · bull·up50 은 「시장이 받쳐 줄 때」 답).
한계: 목록이 오늘 기준(없어진 회사 빠짐) → 실제보다 좋게 나옴. 결과: market/lab/k1223_vote.json
"""
import json, os, sys, signal, time, datetime as dt
import numpy as np, pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1222_trend as K


def _bye(*_):
    print("시간 초과 — 스스로 끝냄", flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1300)
except Exception:
    pass

FEE = K.FEE; STEP = 5; HS = (20, 60); SPLIT = K.SPLIT
OUT = "market/lab/k1223_vote.json"
SIG = {"s1": "추세·새 추세 업종", "s2": "정배열", "s3": "1년 고점 5% 안", "s4": "석 달·여섯 달 지수보다 셈", "s5": "거래 늘며 오름", "s6": "12-1 모멘텀 상위 30%", "s7": "큰 거래 갭 뒤 버팀"}


def dl2(tks, start):
    """종목별 시가·종가·거래량"""
    import yfinance as yf
    out = {"Open": {}, "Close": {}, "Volume": {}}
    tks = list(dict.fromkeys(tks))
    for i in range(0, len(tks), 40):
        part = tks[i:i + 40]
        for tr in range(3):
            try:
                d = yf.download(part, start=start, auto_adjust=True, progress=False, threads=True)
                for f in out:
                    x = d[f]
                    if isinstance(x, pd.Series):
                        x = x.to_frame(part[0])
                    for t in part:
                        if t in x.columns and x[t].notna().sum() > 150:
                            out[f][t] = x[t].dropna()
                break
            except Exception as e:
                print("retry", i, tr, repr(e)[:120], flush=True); time.sleep(4)
        print("받음", min(i + 40, len(tks)), "/", len(tks), "→", len(out["Close"]), flush=True)
    return out


def load(GR, idx_of, reg_idx, start):
    tks = sorted({t for v in GR.values() for t in v})
    idxs = sorted(set(idx_of(t) for t in tks) | {reg_idx})
    px = dl2(tks + idxs, start)
    if reg_idx not in px["Close"]:
        return None
    cal = pd.to_datetime(px["Close"][reg_idx].index)
    cal = cal.tz_localize(None) if getattr(cal, "tz", None) is not None else cal
    have = [t for t in tks if t in px["Close"]]
    C = K.frame({t: px["Close"][t] for t in have}, cal)
    O = K.frame({t: px["Open"][t] for t in have if t in px["Open"]}, cal).reindex(columns=C.columns)
    V = K.frame({t: px["Volume"][t] for t in have if t in px["Volume"]}, cal).reindex(columns=C.columns)
    I = K.frame({t: px["Close"][t] for t in idxs if t in px["Close"]}, cal)
    IS = pd.DataFrame({t: I[idx_of(t)] if idx_of(t) in I.columns else np.nan for t in C.columns}, index=cal)  # 종목마다 견줄 지수
    return {"cal": cal, "C": C, "O": O, "V": V, "I": I, "IS": IS, "reg": I[reg_idx], "gr": {g: [t for t in v if t in C.columns] for g, v in GR.items()}}


def fwd(C, IS, h):
    """다음 날 종가 삼 → h일 뒤 · 지수 대비"""
    raw = C.shift(-1 - h) / C.shift(-1) - 1 - FEE
    raw = raw.where(raw.abs() <= 4)
    return raw - (IS.shift(-1 - h) / IS.shift(-1) - 1)


def gap_events(D, g=0.04, vm=2.0):
    C, O, V = D["C"], D["O"], D["V"]
    return (O / C.shift(1) - 1 >= g) & (V >= vm * V.rolling(50, min_periods=30).mean().shift(1)) & (C >= O)


def signals(D):
    C, V, IS = D["C"], D["V"], D["IS"]
    r21 = C / C.shift(21) - 1; r20 = C / C.shift(20) - 1; r63 = C / C.shift(63) - 1; r126 = C / C.shift(126) - 1; r250 = C / C.shift(250) - 1
    i21 = IS / IS.shift(21) - 1; i63 = IS / IS.shift(63) - 1; i126 = IS / IS.shift(126) - 1
    ma50 = C.rolling(50, min_periods=40).mean(); ma200 = C.rolling(200, min_periods=150).mean(); hi = C.rolling(252, min_periods=120).max()
    age = C.notna().cumsum()
    reg = D["reg"]; x1 = reg / reg.shift(21) - 1; x3 = reg / reg.shift(63) - 1; x6 = reg / reg.shift(126) - 1
    s1 = pd.DataFrame(False, index=C.index, columns=C.columns)
    for g, v in D["gr"].items():
        if len(v) < 3:
            continue
        ok = (age[v] >= 260) & r126[v].notna()
        m1 = r21[v].where(ok).median(axis=1); m3 = r63[v].where(ok).median(axis=1)
        tn = (ok.sum(axis=1) >= 3) & (m1 > x1) & (m3 > x3) & (m1 > 0) & (m3 > 0)
        s1[v] = s1[v] | np.repeat(tn.values[:, None], len(v), axis=1)
    m121 = (1 + r250) / (1 + r21) - 1
    ev = gap_events(D)
    lastopen = D["O"].where(ev).ffill(limit=40)   # 최근 40일 안 갭 날의 시가
    S = {"s1": s1, "s2": (C > ma50) & (ma50 > ma200), "s3": C / hi - 1 >= -0.05, "s4": (r63 > i63) & (r126 > i126),
         "s5": (V.rolling(20, min_periods=15).mean() >= 1.3 * V.rolling(120, min_periods=80).mean()) & (r20 > 0),
         "s6": m121.rank(axis=1, pct=True) >= 0.7, "s7": C >= lastopen}
    valid = (age >= 260) & r126.notna() & ma200.notna()
    return S, valid


def stat(x, y):
    x = np.asarray(x, float); ok = ~np.isnan(x); x = x[ok]; y = np.asarray(y)[ok]
    if len(x) == 0:
        return {"n": 0}
    return {"n": int(len(x)), "win": round(100 * float((x > 0).mean())), "ex": round(100 * float(x.mean()), 2), "med": round(100 * float(np.median(x)), 2), "ny": int(len(set(y)))}


def cut3(x, d):
    x = np.asarray(x, float)
    y = np.array([int(s[:4]) for s in d], dtype=int); A = np.array([s < SPLIT for s in d], dtype=bool)
    return {"all": stat(x, y), "a": stat(x[A], y[A]), "b": stat(x[~A], y[~A])}


def ok70(r):
    return bool(r["all"].get("n", 0) >= 100 and r["all"].get("ny", 0) >= 6 and r["a"].get("n", 0) >= 20 and r["b"].get("n", 0) >= 20
                and r["a"]["win"] >= 70 and r["b"]["win"] >= 70 and r["all"]["ex"] > 0)


def run(GR, idx_of, reg_idx, start):
    D = load(GR, idx_of, reg_idx, start)
    if D is None:
        return {"err": "지수 자료 없음"}
    C, IS, cal = D["C"], D["IS"], D["cal"]
    S, valid = signals(D)
    reg = D["reg"]; bear = (reg < reg.rolling(200, min_periods=150).mean()).values; up50 = (reg > reg.rolling(50, min_periods=40).mean()).values
    rows = np.arange(280, len(cal) - max(HS) - 3, STEP)
    cnt = sum(S[k].astype(int) for k in SIG)
    out = {"n_stock": int(C.shape[1]), "first": str(cal[280].date()), "last": str(cal[-1].date()), "by_k": {}, "ge_k": {}, "single": {}, "pass": []}
    F = {h: fwd(C, IS, h).values for h in HS}
    V = valid.values[rows]; K_ = cnt.values[rows]; dates = np.array([str(x.date()) for x in cal[rows]])
    DD = np.repeat(dates[:, None], C.shape[1], axis=1)
    REG = {"bear": np.repeat(bear[rows][:, None], C.shape[1], axis=1), "all": np.ones_like(V, bool)}
    REG["bull"] = ~REG["bear"]; REG["up50"] = np.repeat(up50[rows][:, None], C.shape[1], axis=1)
    REG["bull_up50"] = REG["bull"] & REG["up50"]

    def cell(mask, h):
        x = F[h][rows][mask]; return cut3(x, DD[mask])

    for rg, RM in REG.items():
        out["by_k"][rg] = {}; out["ge_k"][rg] = {}; out["single"][rg] = {}
        for h in HS:
            out["by_k"][rg][h] = {int(k): cell(V & RM & (K_ == k), h) for k in range(0, 8)}
            out["ge_k"][rg][h] = {int(k): cell(V & RM & (K_ >= k), h) for k in range(1, 8)}
            out["single"][rg][h] = {s: cell(V & RM & S[s].values[rows], h) for s in SIG}
            for nm, tab in (("ge", out["ge_k"][rg][h]), ("eq", out["by_k"][rg][h])):
                for k, r in tab.items():
                    if ok70(r):
                        out["pass"].append({"reg": rg, "h": h, "how": nm, "k": k, "r": r})
            # 짝 조합(신호 두 개씩 + 나머지와 무관) 중 가장 높은 것
        best = []
        ks = list(SIG)
        for h in HS:
            for i in range(len(ks)):
                for j in range(i + 1, len(ks)):
                    for l in range(j + 1, len(ks)):
                        m = V & RM & S[ks[i]].values[rows] & S[ks[j]].values[rows] & S[ks[l]].values[rows]
                        r = cell(m, h)
                        if r["all"].get("n", 0) >= 100 and r["a"].get("n", 0) >= 20 and r["b"].get("n", 0) >= 20:
                            best.append({"h": h, "sig": [ks[i], ks[j], ks[l]], "r": r, "minwin": min(r["a"]["win"], r["b"]["win"])})
                            if ok70(r):
                                out["pass"].append({"reg": rg, "h": h, "how": "trio", "k": [ks[i], ks[j], ks[l]], "r": r})
        best.sort(key=lambda z: (-z["minwin"], -z["r"]["all"]["n"]))
        out.setdefault("trio_top", {})[rg] = best[:6]
    return out


def main():
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "why": "🗳 신호 다수결 + 시장이 받쳐 줄 때만(사용자 12/23 「나머지를 먼저 진행」)",
         "how": "한 건 = (날짜, 종목) · 다음 날 종가 삼 · 비용 0.3% · 5거래일마다 · win = 지수 이긴 비율 · bear/bull = 지수 200일선 아래/위 · up50 = 지수 50일선 위 · a ~2015 / b 2016~",
         "names": SIG, "pass_rule": "지수 이긴 비율 70%↑ 가 앞·뒤 둘 다 · 100건↑ · 6개 해↑ · 평균 +", "note": "목록이 오늘 기준(없어진 회사 빠짐) — 실제보다 좋게 나옴 · 매수 추천 아님"}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    for tag, fn in (("kr", lambda: run(K.KR, lambda t: "^KQ11" if t.endswith(".KQ") else "^KS11", "^KS11", "2004-01-01")),
                    ("us", lambda: run(K.US, lambda t: "^GSPC", "^GSPC", "2004-01-01"))):
        try:
            R[tag] = fn()
        except Exception as e:
            import traceback; traceback.print_exc()
            R[tag] = {"err": repr(e)[:300]}
        json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1, default=str); print(tag, "끝", flush=True)
    for tag in ("kr", "us"):
        o = R.get(tag) or {}
        print(tag, "합격", len(o.get("pass") or []))
        for rg in ("bear", "bull"):
            for h in HS:
                print(tag, rg, h, {k: (v["all"].get("n"), v["all"].get("win"), v["a"].get("win"), v["b"].get("win")) for k, v in ((o.get("ge_k") or {}).get(rg, {}).get(h) or {}).items()})


if __name__ == "__main__":
    main()
