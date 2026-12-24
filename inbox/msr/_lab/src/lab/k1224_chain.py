"""⛓ 12/24 사용자 「시장과 업종과 종목의 상승 확률을 높이는 방법을 더 더 더 연구하자」 — ② 시장 → 업종 → 종목을 차례로 좁혔을 때 「오를 확률」
어제·오늘 오전은 「지수를 이길 확률」(어떤 조건도 50% 안팎)을 봤음. 이번엔 고객이 실제로 묻는 「이 종목이 오를까」= 산 값보다 오른 비율(절대)을
시장 상태 → 업종 상태 → 종목 상태로 조건을 하나씩 얹으며 봄. 시장이 받쳐 줄 때는 대부분 종목이 같이 오르므로, 무엇이 확률을 실제로 올리는지(시장인지 · 업종인지 · 종목인지)를 가름.
한 건 = (날짜, 종목) · 5거래일마다 · 다음 날 종가 삼 · 비용 0.3% · 60·126거래일 뒤.
시장 M: m0 아무 때 · m1 지수 > 200일선 · m2 지수 > 200일선·50일선 · m3 폭 급반전(Z)이 최근 126거래일 안에 있었음 · m4 지수 < 200일선 이지만 > 50일선(회복 중) · m5 지수 < 200일선·50일선(내리는 중)
업종 S(한국·미국만): s0 아무 업종 · s1 추세·새 추세 업종 · s2 업종 종목 70%↑ 가 50일선 위 · s3 업종 종목 75%↑ 가 200일선 위
종목 K: k0 아무 종목 · k1 정배열 · k2 정배열 + 1년 고점 10% 안 · k3 k2 + 석 달 지수보다 셈 · k4 k3 + 12-1 모멘텀 상위 30%
견줄 것(base) = m0·s0·k0(아무 때 아무 종목).
미리 정한 합격선(결과 보기 전 고정): 오른 비율 70%↑ 가 앞(~2015)·뒤(2016~) 둘 다 · base 보다 앞·뒤 둘 다 10%p↑ · 서로 다른 날짜 120일↑(앞·뒤 각 30일↑) · 6개 해↑ · 평균 +.
  (가짜 무작위 시세로 미리 돌려 보니 날짜 60일 기준에선 우연히 넘는 칸이 나와 → 실제 자료를 보기 전에 120일로 조임)
  같은 날의 종목들은 함께 움직이므로 건수가 아니라 「날짜 수」로 표본을 셈. 날짜마다 묶음(그날 조건에 맞는 종목 평균)이 오른 비율(dwin)도 같이 적음.
한계: 목록이 오늘 기준(없어진 회사 빠짐) → 오른 비율이 실제보다 높게 나옴(base 도 같이 부풀어 차이로 봐야 함). 결과: market/lab/k1224_chain.json
"""
import json, os, sys, signal, datetime as dt
import numpy as np, pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1224_u as U
K = U.K


def _bye(*_):
    print("시간 초과 — 스스로 끝냄", flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1350)
except Exception:
    pass

FEE = U.FEE; SPLIT = U.SPLIT; STEP = 5; HS = (60, 126); OUT = "market/lab/k1224_chain.json"
MN = {"m0": "아무 때", "m1": "지수 > 200일선", "m2": "지수 > 200일선·50일선", "m3": "폭 급반전이 최근 6개월 안", "m4": "지수 < 200일선 · > 50일선(회복 중)", "m5": "지수 < 200일선·50일선(내리는 중)"}
SN = {"s0": "아무 업종", "s1": "추세·새 추세 업종", "s2": "업종 종목 70%↑ 50일선 위", "s3": "업종 종목 75%↑ 200일선 위"}
KN = {"k0": "아무 종목", "k1": "정배열", "k2": "정배열 + 고점 10% 안", "k3": "k2 + 석 달 지수보다 셈", "k4": "k3 + 12-1 모멘텀 상위 30%"}
GR = {"kr": K.KR, "us": K.US}


def stat(x, d):
    ok = ~np.isnan(x); x = x[ok]; d = d[ok]
    if len(x) == 0:
        return {"n": 0}
    s = pd.Series(x).groupby(d).mean()
    return {"n": int(len(x)), "up": round(100 * float((x > 0).mean())), "avg": round(100 * float(x.mean()), 1), "med": round(100 * float(np.median(x)), 1), "bad10": round(100 * float(np.percentile(x, 10)), 1),
            "nd": int(len(s)), "ny": int(len(set(q[:4] for q in s.index))), "dwin": round(100 * float((s > 0).mean()))}


def run(key):
    D = U.load(key)
    if D is None:
        return {"err": "지수 자료 없음"}
    C, IS, cal, reg = D["C"], D["IS"], D["cal"], D["reg"]; T = len(cal)
    ma50 = C.rolling(50, min_periods=40).mean(); ma200 = C.rolling(200, min_periods=150).mean(); hi = C.rolling(252, min_periods=120).max()
    r21 = C / C.shift(21) - 1; r63 = C / C.shift(63) - 1; r126 = C / C.shift(126) - 1; r250 = C / C.shift(250) - 1; i63 = IS / IS.shift(63) - 1
    age = C.notna().cumsum(); valid = ((age >= 260) & ma200.notna() & r126.notna()).values
    al = (C > ma50) & (ma50 > ma200); nh = C / hi - 1 >= -0.10; m121 = ((1 + r250) / (1 + r21) - 1).rank(axis=1, pct=True) >= 0.7
    KM = {"k0": np.ones(C.shape, bool), "k1": al.values, "k2": (al & nh).values, "k3": (al & nh & (r63 > i63)).values, "k4": (al & nh & (r63 > i63) & m121).values}
    # 시장
    i50 = reg.rolling(50, min_periods=40).mean(); i200 = reg.rolling(200, min_periods=150).mean()
    ch = C.diff(); adv = (ch > 0).sum(axis=1); dec = (ch < 0).sum(axis=1); live = C.notna().sum(axis=1)
    ema = (adv / (adv + dec)).where(live >= 40).ewm(span=10, adjust=False, min_periods=10).mean().values
    z = np.zeros(T, bool)
    for t in range(10, T):
        if ema[t] == ema[t] and ema[t - 1] == ema[t - 1] and ema[t] > 0.615 and ema[t - 1] <= 0.615 and np.nanmin(ema[t - 10:t]) < 0.40:
            z[t] = True
    zr = pd.Series(z).rolling(126, min_periods=1).max().values > 0
    a200 = (reg > i200).values; a50 = (reg > i50).values; okm = i200.notna().values
    MM = {"m0": okm, "m1": okm & a200, "m2": okm & a200 & a50, "m3": okm & zr, "m4": okm & ~a200 & a50, "m5": okm & ~a200 & ~a50}
    # 업종
    SM = {"s0": np.ones(C.shape, bool)}
    if key in GR:
        x1 = reg / reg.shift(21) - 1; x3 = reg / reg.shift(63) - 1
        s1 = pd.DataFrame(False, index=C.index, columns=C.columns); s2 = s1.copy(); s3 = s1.copy()
        for g, v in GR[key].items():
            v = [t for t in v if t in C.columns]
            if len(v) < 3:
                continue
            okv = (age[v] >= 260) & r126[v].notna(); cnt = okv.sum(axis=1)
            m1 = r21[v].where(okv).median(axis=1); m3 = r63[v].where(okv).median(axis=1)
            tn = (cnt >= 3) & (m1 > x1) & (m3 > x3) & (m1 > 0) & (m3 > 0)
            b50 = ((C[v] > ma50[v]) & okv).sum(axis=1) / cnt.replace(0, np.nan); b200 = ((C[v] > ma200[v]) & okv).sum(axis=1) / cnt.replace(0, np.nan)
            for df, cond in ((s1, tn), (s2, (cnt >= 3) & (b50 >= 0.70)), (s3, (cnt >= 3) & (b200 >= 0.75))):
                df[v] = df[v] | np.repeat(cond.values[:, None], len(v), axis=1)
        SM.update({"s1": s1.values, "s2": s2.values, "s3": s3.values})
    rows = np.arange(280, T - max(HS) - 3, STEP)
    dates = np.array([str(x.date()) for x in cal]); DD = np.repeat(dates[rows][:, None], C.shape[1], axis=1); A = DD < SPLIT
    F = {}
    for h in HS:
        raw = (C.shift(-1 - h) / C.shift(-1) - 1 - FEE); F[h] = raw.where(raw.abs() <= 6).values[rows]
    V = valid[rows]
    out = {"name": D["name"], "n_stock": int(C.shape[1]), "first": dates[280], "last": dates[-1], "grid": {}, "pass": [], "top": {}}
    base = {}
    for h in HS:
        base[h] = {"all": stat(F[h][V], DD[V]), "a": stat(F[h][V & A], DD[V & A]), "b": stat(F[h][V & ~A], DD[V & ~A])}
    out["base"] = base
    cand = {h: [] for h in HS}
    for m, mm in MM.items():
        Mx = np.repeat(mm[rows][:, None], C.shape[1], axis=1)
        for s, sm in SM.items():
            for k, km in KM.items():
                msk = V & Mx & sm[rows] & km[rows]; cell = {}
                for h in HS:
                    r = {"all": stat(F[h][msk], DD[msk]), "a": stat(F[h][msk & A], DD[msk & A]), "b": stat(F[h][msk & ~A], DD[msk & ~A])}; cell[h] = r
                    al_, a_, b_ = r["all"], r["a"], r["b"]
                    if al_.get("nd", 0) >= 120 and a_.get("nd", 0) >= 30 and b_.get("nd", 0) >= 30:
                        la = a_["up"] - base[h]["a"]["up"]; lb = b_["up"] - base[h]["b"]["up"]
                        item = {"c": "%s|%s|%s" % (m, s, k), "h": h, "up": al_["up"], "a": a_["up"], "b": b_["up"], "lift_a": la, "lift_b": lb, "avg": al_["avg"], "bad10": al_["bad10"], "n": al_["n"], "nd": al_["nd"], "ny": al_["ny"], "dwin": al_["dwin"]}
                        cand[h].append(item)
                        if a_["up"] >= 70 and b_["up"] >= 70 and la >= 10 and lb >= 10 and al_["ny"] >= 6 and al_["avg"] > 0:
                            out["pass"].append(item)
                out["grid"]["%s|%s|%s" % (m, s, k)] = cell
    for h in HS:
        out["top"][h] = sorted(cand[h], key=lambda z_: (-min(z_["a"], z_["b"]), -z_["nd"]))[:12]
    # 지금
    last = T - 1
    out["now"] = {"day": dates[last], "m": {m: bool(mm[last]) for m, mm in MM.items()}, "k": {k: int((km[last] & valid[last]).sum()) for k, km in KM.items()}, "s": {s: int((sm[last] & valid[last]).sum()) for s, sm in SM.items()}}
    return out


def main():
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "why": "⛓ 시장 → 업종 → 종목을 차례로 좁혔을 때 「오를 확률」(사용자 12/24 「더 더 더 연구하자」)",
         "how": "키 = 시장|업종|종목 · 5거래일마다 · 다음 날 종가 삼 · 비용 0.3% · up = 산 값보다 오른 비율 · nd = 서로 다른 날짜 수 · dwin = 날짜마다 묶음이 오른 비율 · a ~2015 / b 2016~",
         "names": {"m": MN, "s": SN, "k": KN}, "pass_rule": "오른 비율 70%↑ 앞·뒤 둘 다 · base(아무 때 아무 종목)보다 앞·뒤 둘 다 10%p↑ · 날짜 120일↑ · 6개 해↑ · 평균 +",
         "note": "목록이 오늘 기준(없어진 회사 빠짐) — 오른 비율이 실제보다 높게 나옴 · 매수 추천 아님"}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    for key in ("kr", "us", "cn", "hk", "cnt", "jp"):
        try:
            R[key] = run(key)
        except Exception as e:
            import traceback; traceback.print_exc()
            R[key] = {"err": repr(e)[:300]}
        json.dump(R, open(OUT, "w"), ensure_ascii=False, separators=(",", ":")); print(key, "끝", flush=True)
    for key in ("kr", "us", "cn", "hk", "cnt", "jp"):
        o = R.get(key) or {}
        print(key, "합격", len(o.get("pass") or []), "base", {h: (v["all"].get("up"), v["a"].get("up"), v["b"].get("up")) for h, v in (o.get("base") or {}).items()}, o.get("now"))
        for h in HS:
            for z_ in (o.get("top") or {}).get(h, [])[:4]:
                print("  ", h, z_)


if __name__ == "__main__":
    main()
