"""📅 12/4 이번 달 방향(20거래일) — 외국인 돌아옴 (사용자 12/4 10:41 「ㅇㅇ」)
⚠ 정직하게: k1 의 20일 숫자는 4차(k1203_alike2)에서 이미 봤음 → 같은 숫자로 다시 통과시키면 「본 뒤 고른 것」.
   그래서 이번 기준은 「이웃 문턱에서도 버티나 · 코스피·코스닥 따로도 버티나 · 다음 날 시가부터 셈」으로 더 엄하게 미리 정함.
닮은 장: 급등 후 급락(1년 고점 250일 안 + 고점이 2년 전 +60%↑ 또는 1년 전 +40%↑ + 지금 −25% 아래) · 코스피·코스닥만(수급 자료가 한국만)
칸 변형 9개: 외국인 20일 순매수가 1년 하위 {15·20·25}% 를 10일 안에 찍은 뒤 {3·5·7}일 순매수 > 0
결과: 다음 날 시가 → 20거래일 뒤 종가 오른 비율 · 20일 안 「60일 저점 −3%」 다시 깬 비율
통과(미리 정함 · 안 바꿈): ① 기본(20%·5일) 켜진 날 40↑·사건 10↑ ② 변형 9개 모두 앞(~2014)·뒤(2015~) 켜짐−꺼짐 ≥ +8%p
                          ③ 기본이 코스피·코스닥 따로 각각 ≥ +5%p ④ 기본 재이탈 켜짐 < 꺼짐
덤: 같은 장 평소(꺼진 날 포함 전체) 20일 오른 비율 — 앱에 「평소 x%」로 쓸 값
결과: market/lab/k1204_month.json · 과거 결과일 뿐 · 매수·매도 추천 아님
"""
import json, os, datetime as dt
import numpy as np, pandas as pd

OUT = "market/lab/k1204_month.json"; SPLIT = pd.Timestamp("2015-01-01"); H = 20
TK = {"kospi": "^KS11", "kosdaq": "^KQ11"}


def dl(tk):
    import yfinance as yf
    d = yf.download(tk, start="1995-01-01", auto_adjust=False, progress=False)
    if isinstance(d.columns, pd.MultiIndex): d.columns = d.columns.get_level_values(0)
    d.index = pd.to_datetime(d.index).tz_localize(None) if getattr(d.index, "tz", None) is not None else pd.to_datetime(d.index)
    d = d[~d.index.duplicated(keep="last")].sort_index(); d = d[d["Close"] > 0]
    return d


def alike(c):
    n = len(c); cv = c.values; hi = c.rolling(252, min_periods=120).max(); dd = (c / hi - 1).values
    hip = c.rolling(252, min_periods=120).apply(lambda a: len(a) - 1 - int(np.argmax(a)), raw=True).fillna(-1).astype(int).values
    out = np.zeros(n, bool)
    for i in range(n):
        if hip[i] < 0 or np.isnan(dd[i]): continue
        j = i - hip[i]; r2 = cv[j] / cv[j - 504] - 1 if j - 504 >= 0 else np.nan; r1 = cv[j] / cv[j - 252] - 1 if j - 252 >= 0 else np.nan
        out[i] = ((r2 >= 0.6) or (r1 >= 0.4)) and dd[i] <= -0.25
    return pd.Series(out, index=c.index)


def pr(s, n=250):
    return s.rolling(n, min_periods=120).apply(lambda a: (a[:-1] < a[-1]).mean(), raw=True)


def main():
    os.makedirs("market/lab", exist_ok=True)
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M")}
    fl = pd.read_csv("market/kr_flow_hist.csv", parse_dates=["date"])
    P = []
    for mk, tk in TK.items():
        d = dl(tk); c, o = d["Close"], d["Open"].where(d["Open"] > 0)
        f = fl[fl.mk == mk].set_index("date")["frg"].sort_index()
        F = pd.DataFrame(index=c.index); F["alike"] = alike(c)
        F["y"] = (c.shift(-H) / o.shift(-1) - 1).where(o.shift(-1).notna())
        lo60 = c.rolling(60).min(); fmin = c[::-1].rolling(H, min_periods=H).min()[::-1].shift(-1)
        F["brk"] = (fmin < lo60 * 0.97).astype(float).where(fmin.notna())
        f20 = f.rolling(20).sum(); q = pr(f20)
        for lo in (15, 20, 25):
            hit = (q <= lo / 100).astype(float).rolling(10).max()
            for nd in (3, 5, 7):
                s = ((hit > 0) & (f.rolling(nd).sum() > 0)).astype(float).where(q.notna())
                F["v%d_%d" % (lo, nd)] = s.reindex(c.index, method="ffill", limit=3)
        F["_k"] = mk
        last = F.iloc[-1]; R.setdefault("today", {})[mk] = {"d": str(c.index[-1].date()), "alike": bool(last["alike"]), "on": None if pd.isna(last["v20_5"]) else int(last["v20_5"])}
        P.append(F[F["alike"] & F["y"].notna()])
    P = pd.concat(P).sort_index()
    up = lambda s: round(float((s > 0).mean() * 100), 1) if len(s) else None
    R["base"] = {"전체": up(P.y), "앞": up(P[P.index < SPLIT].y), "뒤": up(P[P.index >= SPLIT].y), "days": int(len(P))}

    def cmp(X, col):
        X = X[X[col].notna()]; on = X[col] > 0; out = {}
        for h, m in (("앞", X.index < SPLIT), ("뒤", X.index >= SPLIT), ("전체", np.ones(len(X), bool))):
            a, b = X[m & on.values], X[m & ~on.values]
            out[h] = {"on_n": int(len(a)), "on_up": up(a.y), "off_up": up(b.y), "gap": None if not len(a) or not len(b) else round(up(a.y) - up(b.y), 1),
                      "on_med": None if not len(a) else round(float(a.y.median() * 100), 2), "on_brk": None if not len(a) else round(float(a.brk.mean() * 100), 1),
                      "off_brk": None if not len(b) else round(float(b.brk.mean() * 100), 1)}
        eps = 0
        for m in X._k.unique():
            last = None
            for t in X[(X._k == m) & on].index:
                if last is None or (t - last).days > 28: eps += 1
                last = t
        out["eps"] = eps
        return out

    V = {c: cmp(P, c) for c in P.columns if c.startswith("v")}
    base = V["v20_5"]; per = {mk: cmp(P[P._k == mk], "v20_5") for mk in TK}
    ok1 = base["전체"]["on_n"] >= 40 and base["eps"] >= 10
    ok2 = all(v[h]["gap"] is not None and v[h]["gap"] >= 8 for v in V.values() for h in ("앞", "뒤"))
    ok3 = all(per[mk]["전체"]["gap"] is not None and per[mk]["전체"]["gap"] >= 5 for mk in TK)
    ok4 = base["전체"]["on_brk"] is not None and base["전체"]["on_brk"] < base["전체"]["off_brk"]
    R["variants"] = V; R["per_market"] = per
    R["verdict"] = {"pass": bool(ok1 and ok2 and ok3 and ok4), "①표본": ok1, "②이웃 문턱": ok2, "③코스피·코스닥 따로": ok3, "④재이탈": ok4}
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1, default=str)
    print(R["verdict"], R["base"], R["today"])
    for k, v in V.items(): print(k, v["eps"], [(h, v[h]["on_n"], v[h]["on_up"], v[h]["off_up"], v[h]["gap"]) for h in ("앞", "뒤")])
    for mk, v in per.items(): print(mk, v["eps"], v["전체"])


if __name__ == "__main__":
    main()
