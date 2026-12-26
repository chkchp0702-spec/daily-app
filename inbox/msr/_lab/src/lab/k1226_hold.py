"""🛡 12/26 2회차 — 강한 종목 묶음(🧺)에 「파는 규칙」을 붙이면 확률·나쁜 경우가 나아지나 (사용자 「다음 회차도 진행해」)
지금까지 확률을 올린 건 「묶음으로 6개월」뿐(12/24 k1224_chain · 한국 72~82%). 그런데 나쁜 때는 그대로 맞음. 파는 규칙 5가지를 같은 묶음에 붙여 견줌.
묶음 = 그날 정배열(값>50일선>200일선) + 1년 고점 10% 안 종목 전부 같은 비중(5종목↑인 날만) · 5거래일마다 · 다음 날 종가에 사서 126거래일 · 비용 0.3% · 판 뒤는 현금(0%).
  none   끝까지 들기(견줄 기준)
  stop15 산 값 −15% 종가면 다음 날 종가에 그 종목만 팜
  stop25 산 값 −25%
  trail20 산 뒤 최고 종가에서 −20%
  ma50   종가가 50일선 아래로 내려가면 그 종목만 팜
  idx200 지수가 200일선 아래 종가면 다음 날 전부 팜
본 것(묶음 평균 6개월 수익): 오른 비율 · 평균 · 나쁜 10% · 가장 나빴던 때 — 장 상태 4가지별로도.
미리 정한 채택선(결과 보기 전 고정) — none 과 견줘 앞(~2015)·뒤(2016~) 둘 다: 나쁜 10% 가 3%p↑ 나아지고 · 오른 비율이 2%p 넘게 내려가지 않고 · 평균이 1.5%p 넘게 깎이지 않음. 날짜 120↑(앞·뒤 40↑).
  튼튼 = 같은 규칙이 6개 시장 중 3곳↑(중국 본토·중국 기술은 하나로 셈). 그때만 앱 🧺 줄에 「이렇게 팔면」으로 말함.
한계: 오늘 목록 종목(없어진 회사 빠짐 → 손절이 실제보다 덜 중요해 보일 수 있음) · 종가로만 팜(갭 하락은 더 나쁨) · 5일 간격 날짜는 겹침 · 매수·매도 추천 아님. 결과: market/lab/k1226_hold.json
"""
import json, os, sys, signal, datetime as dt
import numpy as np, pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1224_u as U


def _bye(*_):
    print("시간 초과", flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1350)
except Exception:
    pass

SPLIT = U.SPLIT; FEE = U.FEE; H = 126; STEP = 5; OUT = "market/lab/k1226_hold.json"
RULES = {"none": "끝까지 들기", "stop15": "산 값 −15% 면 팜", "stop25": "산 값 −25% 면 팜", "trail20": "최고가에서 −20% 면 팜", "ma50": "50일선 아래로 내려가면 팜", "idx200": "지수가 200일선 아래면 전부 팜"}
SN = ("m2", "m1", "m4", "m5")


def st(xs):
    xs = np.array([x for x in xs if x == x], float)
    if len(xs) == 0:
        return {"n": 0}
    return {"n": int(len(xs)), "up": round(100 * float((xs > 0).mean())), "avg": round(100 * float(xs.mean()), 1), "bad10": round(100 * float(np.percentile(xs, 10)), 1), "worst": round(100 * float(xs.min()), 1)}


def first_exit(trig):
    """trig[행, 종목] 이 처음 참인 행 다음 행(없으면 마지막 행)"""
    n = trig.shape[0]; any_ = trig.any(axis=0); i = np.where(any_, trig.argmax(axis=0) + 1, n - 1)
    return np.minimum(i, n - 1)


def run(key):
    D = U.load(key)
    if D is None:
        return {"err": "지수 자료 없음"}
    C, cal, reg = D["C"], D["cal"], D["reg"]; T = len(cal); dates = [str(x.date()) for x in cal]
    ma50 = C.rolling(50, min_periods=40).mean(); ma200 = C.rolling(200, min_periods=150).mean(); hi = C.rolling(252, min_periods=120).max()
    k2 = ((C > ma50) & (ma50 > ma200) & (C / hi - 1 >= -0.10) & (C.notna().cumsum() >= 260)).values
    cv = C.values; m50 = ma50.values; rv = reg.values
    i50 = reg.rolling(50, min_periods=40).mean().values; i200 = reg.rolling(200, min_periods=150).mean().values

    def state(t):
        if i200[t] != i200[t] or i50[t] != i50[t]:
            return None
        a2, a5 = rv[t] > i200[t], rv[t] > i50[t]
        return "m2" if a2 and a5 else ("m1" if a2 else ("m4" if a5 else "m5"))
    rows = {r: [] for r in RULES}; sold = {r: [] for r in RULES}
    for t in range(260, T - 2 - H, STEP):
        pk = np.flatnonzero(k2[t])
        if len(pk) < 5:
            continue
        P = cv[t + 1:t + 2 + H][:, pk]; ok = np.isfinite(P[0]) & np.isfinite(P[-1]) & (P[0] > 0)
        if ok.sum() < 5:
            continue
        P = P[:, ok]; M = m50[t + 1:t + 2 + H][:, pk][:, ok]; P = pd.DataFrame(P).ffill().values; R = P / P[0]; n = R.shape[0]; last = n - 1
        idxb = (rv[t + 1:t + 2 + H] < i200[t + 1:t + 2 + H]); idxb[0] = False
        ex = {"none": np.full(R.shape[1], last),
              "stop15": first_exit(R <= 0.85), "stop25": first_exit(R <= 0.75),
              "trail20": first_exit(R / np.maximum.accumulate(R, axis=0) <= 0.80),
              "ma50": first_exit(np.vstack([np.zeros((1, R.shape[1]), bool), (P[1:] < M[1:])])),
              "idx200": np.full(R.shape[1], min((int(idxb.argmax()) + 1) if idxb.any() else last, last))}
        s = state(t)
        for r, e in ex.items():
            ret = R[e, np.arange(R.shape[1])] - 1 - FEE
            rows[r].append((t, float(ret.mean()), s)); sold[r].append(float((e < last).mean()))
    out = {"name": D["name"], "n_stock": int(C.shape[1]), "first": dates[260] if T > 260 else None, "last": dates[-1], "rule": {}, "pass": []}
    base = None
    for r in RULES:
        x = rows[r]; A = [q for q in x if dates[q[0]] < SPLIT]; B = [q for q in x if dates[q[0]] >= SPLIT]
        tab = {"all": st([q[1] for q in x]), "a": st([q[1] for q in A]), "b": st([q[1] for q in B]), "by": {s: st([q[1] for q in x if q[2] == s]) for s in SN}, "sold": round(100 * float(np.mean(sold[r]))) if sold[r] else None}
        ok = False
        if r == "none":
            base = tab
        elif tab["all"].get("n", 0) >= 120 and tab["a"].get("n", 0) >= 40 and tab["b"].get("n", 0) >= 40:
            ok = all(tab[h]["bad10"] - base[h]["bad10"] >= 3 and tab[h]["up"] - base[h]["up"] >= -2 and tab[h]["avg"] - base[h]["avg"] >= -1.5 for h in ("a", "b"))
            if ok:
                out["pass"].append(r)
        out["rule"][r] = dict(tab, ok=ok)
    return out


def main():
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "why": "🛡 강한 종목 묶음에 파는 규칙 5가지(사용자 12/26 「다음 회차도 진행해」)",
         "how": "정배열 + 1년 고점 10% 안 종목 전부 같은 비중 · 5거래일마다 · 다음 날 종가부터 126거래일 · 비용 0.3% · 판 뒤 현금 · up = 묶음 평균이 오른 날 비율 · bad10 = 나쁜 10% · sold = 중간에 판 종목 비율 · by = 장 상태별",
         "rules": RULES, "pass_rule": "none 과 견줘 앞·뒤 둘 다: 나쁜 10% 3%p↑ 개선 · 오른 비율 −2%p 안 · 평균 −1.5%p 안 · 튼튼 = 3개 시장↑", "note": "오늘 목록 종목 · 종가로만 팜 · 매도 추천 아님"}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    for key in ("kr", "us", "cn", "hk", "cnt", "jp"):
        try:
            R[key] = run(key)
        except Exception as e:
            import traceback; traceback.print_exc(); R[key] = {"err": repr(e)[:300]}
        json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1); print(key, "끝", flush=True)
    cnt = {}
    for key in ("kr", "us", "cn", "hk", "jp"):
        for r in (R[key].get("pass") or []):
            cnt[r] = cnt.get(r, 0) + 1
    R["robust"] = sorted(r for r, n in cnt.items() if n >= 3); R["count"] = cnt
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1)
    print("튼튼", R["robust"], cnt)
    for key in ("kr", "us", "cn", "hk", "cnt", "jp"):
        o = R[key]
        if "rule" not in o:
            print(key, o.get("err")); continue
        print(key, "합격", o["pass"])
        for r, x in o["rule"].items():
            print("  ", r.ljust(8), "n", x["all"].get("n"), "up", x["all"].get("up"), x["a"].get("up"), x["b"].get("up"), "avg", x["all"].get("avg"), x["a"].get("avg"), x["b"].get("avg"), "bad10", x["all"].get("bad10"), x["a"].get("bad10"), x["b"].get("bad10"), "worst", x["all"].get("worst"), "sold", x["sold"])


if __name__ == "__main__":
    main()
