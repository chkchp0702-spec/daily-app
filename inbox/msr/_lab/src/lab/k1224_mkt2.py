"""🧭 12/24 사용자 「나는 포기하지 않아 · 시장과 업종과 종목의 상승 확률을 높이는 방법을 더 더 더 생각하고 알아보고 연구하자」 — ① 시장: 「언제」 신호 묶음
오전 결과: 70%↑ 는 「어느 종목」이 아니라 「언제」(한국 폭 급반전 뒤 6개월 89% · 9번)에서만 나옴 → 「언제」 신호를 더 넓게.
글에서 찾은 것: 코폭 곡선(S&P500 첫해 17번 중 16번 오름) · 200일선 위 종목 비율이 바닥에서 회복 · 팔로스루 데이 · 여러 신호가 겹칠 때.
6개 시장(한·미·중 본토·홍콩·중국 기술·일본) 지수에 신호 10가지 — 신호 다음 날 종가부터 126·252거래일 뒤 오른 비율, 아무 날(base)과 견줌. 60거래일 안 같은 신호는 하나로.
  Z    폭 급반전: 오른 종목 비율 10일 평균 40%↓ → 10일 안 61.5%↑ (오전 것 · 견줄 기준)
  W200 큰 씻김 뒤 회복: 200일선 위 종목 비율이 60일 안에 20%↓ 였다가 40%↑ 로
  W50  50일선 위 종목 비율이 30일 안에 15%↓ 였다가 50%↑ 로
  R50  지수가 60일 안에 1년 고점 −15%↓ 였고, 50일선 위 종가 3일 연속(40일 만에 처음)
  M20  지수가 60일 안에 1년 고점 −15%↓ 였고, 20거래일 +10%↑
  NH   지수가 120일 안에 1년 고점 −15%↓ 였고, 석 달 신고가 종목 비율 20%↑(60일 만에 처음)
  FT   팔로스루: 60일 신저가 뒤 반등 4~12일째에 지수 +1.7%↑
  GX   지수 50일선이 200일선 위로(골든크로스)
  COP  코폭 곡선(월): 0 아래에서 위로 꺾임
  C2   합의: Z·W200·W50·R50·M20·NH·FT 중 서로 다른 2가지가 30거래일 안에 겹친 날
미리 정한 합격선(오전 k1224_thrust 와 같음 · 결과 보기 전 고정): 신호 8번↑ · 126·252일 뒤 오른 비율 둘 다 70%↑ · 둘 다 아무 날보다 10%p↑ · 앞(~2015)·뒤(2016~) 각각 3번↑·126일 60%↑·평균 +.
  10가지 × 6개 시장 = 60칸을 보므로 우연히 넘는 칸이 2~3개는 나올 수 있음 → 같은 신호가 「두 시장 이상」에서 넘거나 한 시장에서 이웃 신호와 같이 넘을 때만 「튼튼」.
한계: 폭을 오늘 목록 종목으로만 계산(없어진 회사 빠짐) · 드문 신호라 표본이 작음. 결과: market/lab/k1224_mkt2.json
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

SPLIT = U.SPLIT; HS = (60, 126, 252); OUT = "market/lab/k1224_mkt2.json"
NAMES = {"Z": "폭 급반전(40%↓→10일 안 61.5%↑)", "W200": "200일선 위 종목 20%↓ → 40%↑ 회복", "W50": "50일선 위 종목 15%↓ → 50%↑ 회복", "R50": "−15%↓ 뒤 50일선 위 3일",
         "M20": "−15%↓ 뒤 20일 +10%↑", "NH": "−15%↓ 뒤 석 달 신고가 종목 20%↑", "FT": "팔로스루(신저가 뒤 4~12일째 +1.7%↑)", "GX": "골든크로스(50일선>200일선)", "COP": "코폭 곡선 0 아래서 위로(월)",
         "C2": "서로 다른 신호 2가지가 30일 안에 겹침"}
CORE = ("Z", "W200", "W50", "R50", "M20", "NH", "FT")


def st(xs):
    xs = np.array([x for x in xs if x == x], float)
    if len(xs) == 0:
        return {"n": 0}
    return {"n": int(len(xs)), "up": round(100 * float((xs > 0).mean())), "avg": round(100 * float(xs.mean()), 1), "med": round(100 * float(np.median(xs)), 1), "worst": round(100 * float(xs.min()), 1)}


def dedupe(idx, gap=60):
    out = []; last = -999
    for t in idx:
        if t - last > gap:
            out.append(int(t)); last = t
    return out


def first_true(b, quiet):
    """b 가 참이 된 날 중 직전 quiet 일 동안 참이 없던 날"""
    b = np.asarray(b, bool); out = []; last = -999
    for t in np.flatnonzero(b):
        if t - last > quiet:
            out.append(int(t))
        last = t
    return out


def signals(D):
    C, reg = D["C"], D["reg"]; T = len(reg); rv = reg.values
    ch = C.diff(); adv = (ch > 0).sum(axis=1); dec = (ch < 0).sum(axis=1); live = C.notna().sum(axis=1)
    ema = (adv / (adv + dec)).where(live >= 40).ewm(span=10, adjust=False, min_periods=10).mean().values
    ma50 = C.rolling(50, min_periods=40).mean(); ma200 = C.rolling(200, min_periods=150).mean()
    b50 = ((C > ma50).sum(axis=1) / ma50.notna().sum(axis=1)).where(ma50.notna().sum(axis=1) >= 40).values
    b200 = ((C > ma200).sum(axis=1) / ma200.notna().sum(axis=1)).where(ma200.notna().sum(axis=1) >= 40).values
    hi63 = C.rolling(63, min_periods=50).max(); nh = ((C >= hi63).sum(axis=1) / hi63.notna().sum(axis=1)).where(hi63.notna().sum(axis=1) >= 40).values
    i50 = reg.rolling(50, min_periods=40).mean().values; i200 = reg.rolling(200, min_periods=150).mean().values
    dd = (reg / reg.rolling(252, min_periods=120).max() - 1)
    deep60 = (dd.rolling(60, min_periods=1).min() <= -0.15).values; deep120 = (dd.rolling(120, min_periods=1).min() <= -0.15).values
    S = {}
    # Z
    z = []
    for t in range(10, T):
        if ema[t] == ema[t] and ema[t - 1] == ema[t - 1] and ema[t] > 0.615 and ema[t - 1] <= 0.615 and np.nanmin(ema[t - 10:t]) < 0.40:
            z.append(t)
    S["Z"] = z

    def cross(s, lo, hi, win):
        o = []
        for t in range(win, T):
            if s[t] == s[t] and s[t - 1] == s[t - 1] and s[t] > hi and s[t - 1] <= hi and np.nanmin(s[t - win:t]) < lo:
                o.append(t)
        return o
    S["W200"] = cross(b200, 0.20, 0.40, 60); S["W50"] = cross(b50, 0.15, 0.50, 30)
    above3 = (rv > i50) & (np.roll(rv, 1) > np.roll(i50, 1)) & (np.roll(rv, 2) > np.roll(i50, 2)); above3[:3] = False
    S["R50"] = [t for t in first_true(above3, 40) if deep60[t]]
    r20 = reg / reg.shift(20) - 1
    S["M20"] = [t for t in first_true((r20 >= 0.10).values, 40) if deep60[t]]
    S["NH"] = [t for t in first_true(np.nan_to_num(nh) >= 0.20, 60) if deep120[t]]
    # 팔로스루
    ft = []; lo60 = reg.rolling(60, min_periods=40).min().values; t = 60
    while t < T:
        if rv[t] == rv[t] and rv[t] <= lo60[t]:                 # 60일 신저가
            low = t; d1 = None
            for u in range(t + 1, min(t + 40, T)):
                if rv[u] <= rv[low]:
                    low = u; d1 = None; continue
                if d1 is None and rv[u] > rv[u - 1]:
                    d1 = u
                if d1 is not None and 3 <= u - d1 <= 11 and rv[u] / rv[u - 1] - 1 >= 0.017:
                    ft.append(u); break
            t = low + 1
        else:
            t += 1
    S["FT"] = sorted(set(ft))
    gx = (i50 > i200) & (np.roll(i50, 1) <= np.roll(i200, 1)); gx[:201] = False
    S["GX"] = list(np.flatnonzero(gx))
    # 코폭(월)
    try:
        m = reg.resample("ME").last().dropna()
    except Exception:
        m = reg.resample("M").last().dropna()
    roc = (m / m.shift(14) - 1) + (m / m.shift(11) - 1); w = np.arange(1, 11)
    cop = roc.rolling(10).apply(lambda x: float(np.dot(x, w) / w.sum()), raw=True)
    cs = []
    cal = D["cal"]
    for i in range(2, len(cop)):
        a, b, c = cop.iloc[i - 2], cop.iloc[i - 1], cop.iloc[i]
        if a == a and b == b and c == c and c < 0 and c > b and b <= a:
            pos = int(np.searchsorted(cal.values, np.datetime64(cop.index[i]), side="right")) - 1
            if 0 <= pos < T - 1:
                cs.append(pos)
    S["COP"] = cs
    S = {k: dedupe(sorted(v)) for k, v in S.items()}
    # 합의
    ev = sorted((t, k) for k in CORE for t in S[k]); c2 = []
    for i, (t, k) in enumerate(ev):
        if any(k2 != k and 0 <= t - t2 <= 30 for t2, k2 in ev[:i]):
            c2.append(t)
    S["C2"] = dedupe(sorted(set(c2)))
    return S


def run(key):
    D = U.load(key)
    if D is None:
        return {"err": "지수 자료 없음"}
    reg, cal = D["reg"], D["cal"]; rv = reg.values; T = len(cal); dates = [str(x.date()) for x in cal]
    S = signals(D)
    fw = {h: np.array([(rv[t + 1 + h] / rv[t + 1] - 1) if t + 1 + h < T and rv[t + 1] > 0 else np.nan for t in range(T)]) for h in HS}
    base = {h: st(fw[h][260:]) for h in HS}
    out = {"name": D["name"], "n_stock": int(D["C"].shape[1]), "first": dates[260] if T > 260 else None, "last": dates[-1], "base": base, "rule": {}, "pass": []}
    for k, sig in S.items():
        sig = [t for t in sig if t >= 260]
        tab = {h: {"all": st([fw[h][t] for t in sig]), "a": st([fw[h][t] for t in sig if dates[t] < SPLIT]), "b": st([fw[h][t] for t in sig if dates[t] >= SPLIT])} for h in HS}
        a6, a12 = tab[126]["all"], tab[252]["all"]; ok = False; why = "표본 부족" if a6.get("n", 0) < 8 else "기준 미달"
        if a6.get("n", 0) >= 8 and a12.get("n", 0) >= 6:
            ok = bool(a6["up"] >= 70 and a12["up"] >= 70 and a6["up"] - base[126]["up"] >= 10 and a12["up"] - base[252]["up"] >= 10
                      and tab[126]["a"].get("n", 0) >= 3 and tab[126]["b"].get("n", 0) >= 3 and tab[126]["a"]["avg"] > 0 and tab[126]["b"]["avg"] > 0
                      and tab[126]["a"]["up"] >= 60 and tab[126]["b"]["up"] >= 60)
            if ok:
                why = "합격"; out["pass"].append(k)
        out["rule"][k] = {"n_sig": len(sig), "tab": tab, "ok": ok, "why": why,
                          "sig": [{"d": dates[t], "126": (None if np.isnan(fw[126][t]) else round(100 * float(fw[126][t]), 1)), "252": (None if np.isnan(fw[252][t]) else round(100 * float(fw[252][t]), 1)),
                                   "now": round(100 * float(rv[-1] / rv[t + 1] - 1), 1) if t + 1 < T else None} for t in sig][-14:],
                          "recent": [dates[t] for t in sig if T - 1 - t <= 126]}
    return out


def main():
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "why": "🧭 시장 「언제」 신호 10가지 × 6개 시장(사용자 12/24 「더 더 더 연구하자」)",
         "how": "신호 다음 날 종가부터 지수 60·126·252거래일 뒤 · up = 오른 비율 · base = 아무 날 · a ~2015 / b 2016~ · recent = 최근 126거래일 안 신호 · now = 신호 뒤 지금까지",
         "names": NAMES, "pass_rule": "신호 8번↑ · 126·252일 뒤 오른 비율 둘 다 70%↑ · base 보다 10%p↑ · 앞·뒤 각각 3번↑·60%↑·평균 +", "note": "60칸을 보므로 우연히 넘는 칸이 섞임 · 폭은 오늘 목록 종목으로만 · 매수 추천 아님"}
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
        print(key, "합격", o.get("pass"), "base", {h: v.get("up") for h, v in (o.get("base") or {}).items()})
        for k, v in (o.get("rule") or {}).items():
            print("  ", k, v["n_sig"], v["why"], {h: (x["all"].get("up"), x["all"].get("avg")) for h, x in v["tab"].items()}, v["recent"])


if __name__ == "__main__":
    main()
