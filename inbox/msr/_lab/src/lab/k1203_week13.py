"""🌤 12/3 이번 주 방향 — 13곳 모두 (사용자 16:53 「왜 얘네 둘만 추가 설명을 줘? 다른 시장 애들 건 못 줘?」)
k1203_alike2 B 는 코스피·코스닥 「급등 후 급락」만 봤음 → 13곳(+대만·나스닥 종합 참고) 모두를 「지금 꼴」별로 같은 방식 검증.

지금 꼴 (결과 보기 전에 정함 · 사용자 원칙 「모든 장이 아니라 지금 장과 같은 분위기끼리」)
 A 급등 후 급락 : 1년 고점이 250일 안 + 고점이 2년 전보다 +60%↑ 또는 1년 전보다 +40%↑ + 지금 고점 −25% 아래
 B 하락장      : 고점 −20% 아래 (A 아님)
 C 조정        : 고점 −7% ~ −20%
 D 고점 근처   : 고점 −7% 위
 → 각 시장 오늘 꼴을 정하고, 15개 지수의 과거 중 같은 꼴인 날끼리만 채점
칸 (그날 종가까지 아는 값)
 d2 S&P500 5일 +2%↑ · d3 VIX 5일 −15%↓ · d4 달러 지수 5일 −1%↓ · d5 미국 반도체 5일 +4%↑ · d6 그 시장 5일 +4%↑ · d7 그 시장 5일 −5%↓
결과: 다음 날 시가 → 5거래일 뒤 종가가 올랐나 (밤사이 반영 뒤부터 · 실제로 살 수 있는 값)
통과(꼴·칸마다): 켜진 날 30↑ · 오른 비율 켜짐−꺼짐 ≥ +8%p 를 앞(~2014)·뒤(2015~) 둘 다 · 아래로(≤ −8%p 둘 다)도 따로 표시(「이번 주 쉬어 감」)
결과: market/lab/k1203_week13.json · 과거 결과일 뿐 · 매수·매도 추천 아님
"""
import json, os, signal, datetime as dt
import numpy as np, pandas as pd

OUT = "market/lab/k1203_week13.json"; SPLIT = pd.Timestamp("2015-01-01")
IDX = {
  "kospi": ["^KS11"], "kosdaq": ["^KQ11"], "nikkei": ["^N225"], "shanghai": ["000001.SS"], "shenzhen": ["399001.SZ"],
  "star50": ["000688.SS", "588000.SS"], "chinext": ["399006.SZ", "159915.SZ"], "hsi": ["^HSI"], "hscei": ["^HSCE"],
  "hstech": ["^HSTECH", "3033.HK"], "sox": ["^SOX"], "sp500": ["^GSPC"], "nasdaq": ["^NDX"], "twii": ["^TWII"], "ixic": ["^IXIC"]}
MAC = {"vix": ["^VIX"], "dxy": ["DX-Y.NYB", "UUP"]}
DS = {"d2": "S&P500 5일 +2%↑", "d3": "VIX 5일 −15%↓", "d4": "달러 지수 5일 −1%↓", "d5": "미국 반도체 5일 +4%↑", "d6": "그 시장 5일 +4%↑", "d7": "그 시장 5일 −5%↓"}
RG = {"A": "급등 후 급락", "B": "하락장", "C": "조정", "D": "고점 근처"}


def dl(tks, ohlc=False):
    import yfinance as yf
    for tk in tks:
        for kw in ({"start": "1985-01-01"}, {"period": "max"}):
            try:
                d = yf.download(tk, auto_adjust=False, progress=False, **kw)
                if d is None or not len(d): continue
                if isinstance(d.columns, pd.MultiIndex): d.columns = d.columns.get_level_values(0)
                d.index = pd.to_datetime(d.index).tz_localize(None) if getattr(d.index, "tz", None) is not None else pd.to_datetime(d.index)
                d = d[~d.index.duplicated(keep="last")].sort_index()
                c = d["Close"].dropna(); c = c[c > 0]
                if len(c) < 300: continue
                return (d.loc[c.index] if ohlc else c), tk
            except Exception:
                pass
    return None, None



def on_idx(s, idx):
    s = s.dropna(); return s.reindex(s.index.union(idx)).sort_index().ffill(limit=3).reindex(idx)


def regime(c):
    n = len(c); cv = c.values; hi = c.rolling(252, min_periods=120).max(); dd = (c / hi - 1).values
    hip = c.rolling(252, min_periods=120).apply(lambda a: len(a) - 1 - int(np.argmax(a)), raw=True).fillna(-1).astype(int).values
    out = np.array([None] * n, dtype=object)
    for i in range(n):
        if hip[i] < 0 or np.isnan(dd[i]): continue
        j = i - hip[i]; r2 = cv[j] / cv[j - 504] - 1 if j - 504 >= 0 else np.nan; r1 = cv[j] / cv[j - 252] - 1 if j - 252 >= 0 else np.nan
        boom = (r2 >= 0.6) or (r1 >= 0.4)
        out[i] = "A" if boom and dd[i] <= -0.25 else "B" if dd[i] <= -0.20 else "C" if dd[i] <= -0.07 else "D"
    return pd.Series(out, index=c.index), pd.Series(dd, index=c.index)


def main():
    signal.signal(signal.SIGALRM, lambda *a: (_ for _ in ()).throw(TimeoutError("15분 넘음"))); signal.alarm(880)
    os.makedirs("market/lab", exist_ok=True)
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "ds": DS, "rg": RG, "skip": {}}
    M = {}
    for k, t in MAC.items():
        c, _ = dl(t)
        if c is not None: M[k] = c
        else: R["skip"][k] = "없음"
    D = {}
    for k, t in IDX.items():
        d, tk = dl(t, ohlc=True)
        if d is None: R["skip"][k] = "없음"
        else: D[k] = d
    sp = D["sp500"]["Close"] if "sp500" in D else None; sx = D["sox"]["Close"] if "sox" in D else None
    pool, today = [], {}
    for k, d in D.items():
        c = d["Close"]; o = d["Open"].where(d["Open"] > 0); idx = c.index; F = pd.DataFrame(index=idx)
        if sp is not None: s = on_idx(sp, idx); F["d2"] = (s / s.shift(5) - 1 >= 0.02).astype(float).where(s.shift(5).notna())
        if "vix" in M: v = on_idx(M["vix"], idx); F["d3"] = (v / v.shift(5) - 1 <= -0.15).astype(float).where(v.shift(5).notna())
        if "dxy" in M: x = on_idx(M["dxy"], idx); F["d4"] = (x / x.shift(5) - 1 <= -0.01).astype(float).where(x.shift(5).notna())
        if sx is not None: s = on_idx(sx, idx); F["d5"] = (s / s.shift(5) - 1 >= 0.04).astype(float).where(s.shift(5).notna())
        F["d6"] = (c / c.shift(5) - 1 >= 0.04).astype(float).where(c.shift(5).notna())
        F["d7"] = (c / c.shift(5) - 1 <= -0.05).astype(float).where(c.shift(5).notna())
        for g in DS:
            if g not in F: F[g] = np.nan
        F["rg"], F["dd"] = regime(c)
        y = c.shift(-5) / o.shift(-1) - 1; F["y5"] = y.where(o.shift(-1).notna()); F["_k"] = k
        last = F.iloc[-1]
        today[k] = {"d": str(idx[-1].date()), "rg": last["rg"], "dd": round(float(last["dd"] * 100), 1), "on": [g for g in DS if last[g] == 1]}
        pool.append(F[F["rg"].notna() & F["y5"].notna()])
    P = pd.concat(pool).sort_index(); T = {}
    for r in RG:
        X0 = P[P["rg"] == r]; base = {h: round(float((X0[m].y5 > 0).mean() * 100), 1) for h, m in (("앞", X0.index < SPLIT), ("뒤", X0.index >= SPLIT))}
        T[r] = {"days": int(len(X0)), "base": base}
        for g in DS:
            X = X0[X0[g].notna()]; on = X[g] > 0; z = {}
            for h, m in (("앞", X.index < SPLIT), ("뒤", X.index >= SPLIT)):
                a = X[m & on.values]; b = X[m & ~on.values]
                if len(a) < 5 or len(b) < 5: z[h] = {"on_n": int(len(a))}; continue
                z[h] = {"on_n": int(len(a)), "on_up": round(float((a.y5 > 0).mean() * 100), 1), "off_up": round(float((b.y5 > 0).mean() * 100), 1),
                        "on_med": round(float(a.y5.median() * 100), 2)}
                z[h]["gap"] = round(z[h]["on_up"] - z[h]["off_up"], 1)
            n_on = int(on.sum()); gaps = [z.get(h, {}).get("gap") for h in ("앞", "뒤")]
            z["n_on"] = n_on
            z["pass"] = "up" if n_on >= 30 and all(x is not None and x >= 8 for x in gaps) else "down" if n_on >= 30 and all(x is not None and x <= -8 for x in gaps) else None
            T[r][g] = z
    R["table"] = T; R["today"] = today
    for k, t in today.items():
        if t["rg"] in T: t["pass_on"] = [[g, T[t["rg"]][g]["pass"]] for g in t["on"] if T[t["rg"]][g]["pass"]]
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1, default=str)
    for r in RG: print(r, T[r]["days"], T[r]["base"], {g: (T[r][g]["pass"], T[r][g].get("앞", {}).get("gap"), T[r][g].get("뒤", {}).get("gap"), T[r][g]["n_on"]) for g in DS})
    for k, t in today.items(): print(k, t)


if __name__ == "__main__":
    main()
