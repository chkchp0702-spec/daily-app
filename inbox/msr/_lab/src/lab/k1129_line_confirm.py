"""🧪 11/29 사용자 「그 작은 차이로 0% 100% 되는 게 말이 되니???」 → 「비교해 보고 결정」
선(50일선·200일선) 하나로 주식 몫을 바꿀 때, 「종가 하루」로 바로 뒤집는 지금 방식 vs 확인을 두는 방식 3가지를 비교.
지금과 비슷한 장만: 1년 고점보다 −20% 넘게 빠진 날(하락장)에서 선 근처를 오가는 구간 — 규칙이 실제로 일하는 자리.
판단은 그날 종가 · 반영은 다음 날 · 바꿀 때 비용 0.1%(0.25% 도) · 현금 연 2%.
결과: market/lab/k1129_line_confirm.json
"""
import json, math, os, datetime as dt
import numpy as np, pandas as pd, yfinance as yf

IDX = {  # 앱 키: (야후 티커, 이름, 쓰는 선)
  "kospi": ("^KS11", "코스피", 50), "kosdaq": ("^KQ11", "코스닥", 50), "nikkei": ("^N225", "닛케이225", 50),
  "shanghai": ("000001.SS", "상해종합", 200), "shenzhen": ("399001.SZ", "심천성분", 50), "hsi": ("^HSI", "항셍", 50),
  "hscei": ("^HSCE", "항셍 H주", 50), "star50": ("000688.SS", "과창판50", 50), "chinext": ("399006.SZ", "창업판", 50),
  "hstech": ("HSTECH.HK", "항셍테크", 50), "sox": ("^SOX", "미국 반도체", 50), "sp500": ("^GSPC", "S&P500", 200), "nasdaq": ("^IXIC", "나스닥", 200),
}
CASH = 0.02 / 252

def rule_now(c, m):            # 지금: 종가 하루로 0↔100
    return np.where(c > m, 1.0, 0.0)

def rule_3d(c, m, n=3):        # 3일 연속 확인해야 바꿈
    up = c > m; w = np.zeros(len(c)); s = 0.0; ru = rd = 0
    for i in range(len(c)):
        ru = ru + 1 if up[i] else 0; rd = rd + 1 if not up[i] else 0
        if s == 0 and ru >= n: s = 1.0
        elif s == 1 and rd >= n: s = 0.0
        w[i] = s
    return w

def rule_band(c, m, b=0.02):   # 선에서 ±2% 넘어야 바꿈
    w = np.zeros(len(c)); s = 0.0
    for i in range(len(c)):
        if c[i] > m[i] * (1 + b): s = 1.0
        elif c[i] < m[i] * (1 - b): s = 0.0
        w[i] = s
    return w

def rule_half(c, m, n=3):      # 반씩: 넘은 날 50% · 3일 지키면 끝까지
    up = c > m; w = np.zeros(len(c)); s = 0.0; ru = rd = 0
    for i in range(len(c)):
        ru = ru + 1 if up[i] else 0; rd = rd + 1 if not up[i] else 0
        if up[i]: s = 1.0 if ru >= n else max(s, 0.5)
        else: s = 0.0 if rd >= n else min(s, 0.5)
        w[i] = s
    return w

RULES = {"now": ("지금(종가 하루)", rule_now), "d3": ("3일 확인", rule_3d), "band2": ("±2% 띠", rule_band), "half": ("반씩 바꾸기", rule_half)}

def run(px, L):
    c = px.values.astype(float); m = px.rolling(L).mean().values
    hi = px.rolling(252, min_periods=120).max().values
    r = np.r_[0, c[1:] / c[:-1] - 1]
    ok = ~np.isnan(m) & ~np.isnan(hi)
    reg = ok & (c / hi - 1 <= -0.20)            # 지금과 비슷한 장: 1년 고점 −20% 넘게
    near = reg & (np.abs(c / np.where(ok, m, np.nan) - 1) <= 0.03)   # 그중 선 ±3% 안(규칙이 갈리는 자리)
    out = {}
    for k, (nm, f) in RULES.items():
        w = f(np.where(ok, c, 0), np.where(ok, m, 1e18)); w = np.where(ok, w, 0)
        held = np.r_[0, w[:-1]]                  # 다음 날 반영
        turn = np.abs(np.diff(np.r_[0, w]))
        res = {}
        for fee in (0.001, 0.0025):
            dr = held * r + (1 - held) * CASH - np.r_[0, turn[:-1]] * fee
            mask = np.r_[False, reg[:-1]]        # 하락장이던 다음 날들만 채점
            g = dr[mask]
            if len(g) < 60: continue
            eq = np.cumprod(1 + g); yrs = len(g) / 252
            cagr = eq[-1] ** (1 / yrs) - 1; mdd = float((eq / np.maximum.accumulate(eq) - 1).min())
            res["fee%g" % fee] = {"cagr": round(cagr * 100, 2), "mdd": round(mdd * 100, 1), "days": int(len(g))}
        sw = np.flatnonzero(turn > 0)
        sw_reg = [i for i in sw if reg[i]]
        flip5 = sum(1 for a, b in zip(sw_reg, sw_reg[1:]) if b - a <= 5 and np.sign(w[a] - w[a - 1]) != np.sign(w[b] - w[b - 1]))
        res["switch_per_yr"] = round(len(sw_reg) / max(1, reg.sum() / 252), 1)
        res["flip5"] = int(flip5)                # 바꾼 뒤 5일 안에 되돌린 횟수(헛바꿈)
        res["near_days"] = int(near.sum())
        out[k] = res
    return out, int(reg.sum())

def main():
    os.makedirs("market/lab", exist_ok=True)
    R = {"at": dt.datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC"), "why": "선 하나로 0↔100% 뒤집는 지금 방식 vs 확인 3가지 · 하락장(1년 고점 −20%↓)만 채점",
         "rules": {k: v[0] for k, v in RULES.items()}, "markets": {}, "skip": {}}
    for key, (tk, nm, L) in IDX.items():
        try:
            d = yf.download(tk, period="max", auto_adjust=False, progress=False)
            s = (d["Close"] if "Close" in d else d.iloc[:, 0])
            if isinstance(s, pd.DataFrame): s = s.iloc[:, 0]
            s = s.dropna(); s = s[s > 0]
            if len(s) < 600: R["skip"][key] = "자료 %d일" % len(s); continue
            res, nreg = run(s, L)
            R["markets"][key] = {"name": nm, "line": L, "first": str(s.index[0].date()), "last": str(s.index[-1].date()), "bear_days": nreg, "res": res}
        except Exception as e:
            R["skip"][key] = str(e)[:120]
    # 모두 합친 요약: 시장마다 순위(연수익·0.1% 비용) 평균 · 헛바꿈 합
    agg = {k: {"rank_sum": 0, "n": 0, "cagr_sum": 0.0, "mdd_sum": 0.0, "flip5": 0, "switch_sum": 0.0, "wins_vs_now": 0} for k in RULES}
    for key, M in R["markets"].items():
        rs = {k: M["res"][k].get("fee0.001") for k in RULES}
        if any(v is None for v in rs.values()): continue
        order = sorted(RULES, key=lambda k: -rs[k]["cagr"])
        for i, k in enumerate(order):
            a = agg[k]; a["rank_sum"] += i + 1; a["n"] += 1; a["cagr_sum"] += rs[k]["cagr"]; a["mdd_sum"] += rs[k]["mdd"]
            a["flip5"] += M["res"][k]["flip5"]; a["switch_sum"] += M["res"][k]["switch_per_yr"]
            if k != "now" and rs[k]["cagr"] > rs["now"]["cagr"]: a["wins_vs_now"] += 1
    for k, a in agg.items():
        n = max(1, a["n"]); a.update({"avg_rank": round(a["rank_sum"] / n, 2), "avg_cagr": round(a["cagr_sum"] / n, 2), "avg_mdd": round(a["mdd_sum"] / n, 1), "avg_switch_yr": round(a["switch_sum"] / n, 1)})
    R["summary"] = agg
    json.dump(R, open("market/lab/k1129_line_confirm.json", "w"), ensure_ascii=False, indent=1)
    print(json.dumps(agg, ensure_ascii=False))

if __name__ == "__main__":
    main()
