"""🚀 12/24 사용자 「어떻게든 70% 이상의 확률」→ 검색 → 「ㅇㅇ 중국 홍콩까지 포함해서 진행해」 — ② 시장 폭 급반전(즈바이크 브레드스 스러스트 방식) 뒤 지수
미국에선 「오르는 종목 비율의 10일 평균이 40% 아래에서 10거래일 안에 61.5% 위로」가 2차 대전 뒤 20번쯤 · 6·12개월 뒤 지수가 내린 적이 없다고 알려짐 → 우리 6개 시장 종목 목록으로 만든 폭에서도 그런지.
폭 = 그날 오른 종목 ÷ (오른 + 내린) · 그 10일 지수평균(EMA). 종목 수가 91~291개라 NYSE 전체와 눈금이 다를 수 있어 문턱 세 가지를 같이 봄:
  Z = 40% 아래 → 10거래일 안 61.5% 위(원래) · Z2 = 40% → 60% · Z3 = 42% → 60%(15거래일 안)
  B50 = 50일선 위 종목 비율이 20% 아래 → 30거래일 안 60% 위(바닥에서 폭이 넓게 회복)
신호 뒤 60거래일 안의 같은 신호는 하나로 셈. 신호 다음 날 종가부터 지수 20·60·126·252거래일 뒤(절대 등락).
견줄 것(base): 같은 지수를 아무 날이나 샀을 때 그 기간 오른 비율.
미리 정한 합격선(결과 보기 전 고정): 신호 8번↑ · 126·252거래일 뒤 오른 비율 둘 다 70%↑ · 둘 다 base 보다 10%p↑ · 앞(~2015)·뒤(2016~) 각각 신호 3번↑ · 각각 126일 뒤 오른 비율 60%↑ · 평균 +.
  (가짜 무작위 시세로 미리 돌려 보니 느슨한 기준에선 24칸 중 1칸이 우연히 넘어 → 실제 자료를 보기 전에 앞·뒤 조건을 조임)
  신호가 8번이 안 되면 「드문 신호 — 표본 부족」으로만 적음(합격 아님).
한계: 폭을 오늘 목록의 종목으로만 계산(없어진 회사 빠짐 · 옛날엔 종목 수가 적음 → 그날 값 있는 종목이 40개↑ 일 때만). 결과: market/lab/k1224_thrust.json
"""
import json, os, sys, signal, datetime as dt
import numpy as np, pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1224_u as U


def _bye(*_):
    print("시간 초과 — 스스로 끝냄", flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1350)
except Exception:
    pass

SPLIT = U.SPLIT; HS = (20, 60, 126, 252); OUT = "market/lab/k1224_thrust.json"
RULES = {"Z": ("ema", 0.40, 0.615, 10), "Z2": ("ema", 0.40, 0.60, 10), "Z3": ("ema", 0.42, 0.60, 15), "B50": ("b50", 0.20, 0.60, 30)}
NAMES = {"Z": "오른 종목 비율 10일 평균 40%↓ → 10일 안 61.5%↑(원래 즈바이크)", "Z2": "40%↓ → 10일 안 60%↑", "Z3": "42%↓ → 15일 안 60%↑", "B50": "50일선 위 종목 20%↓ → 30일 안 60%↑"}


def st(xs):
    xs = np.array([x for x in xs if x == x], float)
    if len(xs) == 0:
        return {"n": 0}
    return {"n": int(len(xs)), "up": round(100 * float((xs > 0).mean())), "avg": round(100 * float(xs.mean()), 1), "med": round(100 * float(np.median(xs)), 1), "worst": round(100 * float(xs.min()), 1)}


def run(key):
    D = U.load(key)
    if D is None:
        return {"err": "지수 자료 없음"}
    C, cal, reg = D["C"], D["cal"], D["reg"]
    ch = C.diff(); adv = (ch > 0).sum(axis=1); dec = (ch < 0).sum(axis=1); live = C.notna().sum(axis=1)
    br = (adv / (adv + dec)).where(live >= 40)
    ema = br.ewm(span=10, adjust=False, min_periods=10).mean()
    ma50 = C.rolling(50, min_periods=40).mean(); b50 = ((C > ma50).sum(axis=1) / ma50.notna().sum(axis=1)).where(ma50.notna().sum(axis=1) >= 40)
    ser = {"ema": ema.values, "b50": b50.values}; rv = reg.values; T = len(cal); dates = [str(x.date()) for x in cal]
    fw = {h: np.array([(rv[t + 1 + h] / rv[t + 1] - 1) if t + 1 + h < T and rv[t + 1] > 0 else np.nan for t in range(T)]) for h in HS}
    ok0 = int(np.argmax(~np.isnan(ser["ema"]))) if (~np.isnan(ser["ema"])).any() else T
    base = {h: st(fw[h][ok0:]) for h in HS}
    out = {"name": D["name"], "n_stock": int(C.shape[1]), "first": dates[ok0] if ok0 < T else None, "last": dates[-1], "base": base, "rule": {}, "pass": [],
           "now": {"ema10": (None if np.isnan(ser["ema"][-1]) else round(100 * float(ser["ema"][-1]), 1)), "b50": (None if np.isnan(ser["b50"][-1]) else round(100 * float(ser["b50"][-1]), 1)),
                   "ema10_min20": (None if np.all(np.isnan(ser["ema"][-20:])) else round(100 * float(np.nanmin(ser["ema"][-20:])), 1))}}
    for k, (sk, lo, hi, win) in RULES.items():
        s = ser[sk]; sig = []; last = -999
        for t in range(win, T):
            if np.isnan(s[t]) or np.isnan(s[t - 1]):
                continue
            if s[t] > hi and s[t - 1] <= hi and np.nanmin(s[t - win:t]) < lo and t - last > 60:
                sig.append(t); last = t
        rows = [{"d": dates[t], **{str(h): (None if np.isnan(fw[h][t]) else round(100 * float(fw[h][t]), 1)) for h in HS}} for t in sig]
        tab = {}
        for h in HS:
            xs = [fw[h][t] for t in sig]
            tab[h] = {"all": st(xs), "a": st([fw[h][t] for t in sig if dates[t] < SPLIT]), "b": st([fw[h][t] for t in sig if dates[t] >= SPLIT])}
        ok = False; why = "표본 부족" if len(sig) < 8 else ""
        if len(sig) >= 8:
            a6, a12 = tab[126]["all"], tab[252]["all"]
            ok = bool(a6.get("n", 0) >= 8 and a12.get("n", 0) >= 6 and a6["up"] >= 70 and a12["up"] >= 70 and a6["up"] - base[126]["up"] >= 10 and a12["up"] - base[252]["up"] >= 10
                      and tab[126]["a"].get("n", 0) >= 3 and tab[126]["b"].get("n", 0) >= 3 and tab[126]["a"]["avg"] > 0 and tab[126]["b"]["avg"] > 0
                      and tab[126]["a"]["up"] >= 60 and tab[126]["b"]["up"] >= 60)
            why = "합격" if ok else "기준 미달"
        out["rule"][k] = {"n_sig": len(sig), "sig": rows[-25:], "tab": tab, "ok": ok, "why": why}
        if ok:
            out["pass"].append(k)
    return out


def main():
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "why": "🚀 시장 폭 급반전 뒤 지수 — 우리 6개 시장에서도 높은 확률인가(사용자 12/24 · 중국·홍콩 포함)",
         "how": "폭 = 오른 종목 ÷ (오른+내린) 의 10일 EMA · 신호 다음 날 종가부터 지수 20·60·126·252거래일 뒤 · up = 오른 비율 · base = 아무 날이나 샀을 때 · a ~2015 / b 2016~",
         "names": NAMES, "pass_rule": "신호 8번↑ · 126·252일 뒤 오른 비율 둘 다 70%↑ · base 보다 10%p↑ · 앞·뒤 각각 3번↑·60%↑·평균 +", "note": "폭을 오늘 목록의 종목으로만 계산 · 드문 신호라 표본이 작음 · 매수 추천 아님"}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    for key in ("kr", "us", "cn", "hk", "cnt", "jp"):
        try:
            R[key] = run(key)
        except Exception as e:
            import traceback; traceback.print_exc()
            R[key] = {"err": repr(e)[:300]}
        json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1); print(key, "끝", flush=True)
    for key in ("kr", "us", "cn", "hk", "cnt", "jp"):
        o = R.get(key) or {}
        print(key, "합격", o.get("pass"), "base", {h: v.get("up") for h, v in (o.get("base") or {}).items()}, o.get("now"))
        for k, v in (o.get("rule") or {}).items():
            print("  ", k, v["n_sig"], v["why"], {h: (x["all"].get("up"), x["all"].get("avg"), x["all"].get("worst")) for h, x in v["tab"].items()})


if __name__ == "__main__":
    main()
