"""🧪 12/20 사용자 「미국 반도체가 갑자기 하루 아침에 100이 되는 게 과연 맞는지」
12/18 SOX 종가 10,194 vs 50일선 10,167 = 0.27% 위 → 규칙(종가 하루)상 주식 0 → 100%.
그날은 ① 선이 하루 49p 내려와 닿은 것(값은 +0.14%) ② 전날 +8.6% 급등 뒤 ③ 장중 −3.3% 밀렸다 회복 ④ 사상 최대 옵션 만기일.
묻는 것: 하락장에서 「선을 아슬하게(1% 안) 처음 넘은 날」은 「넉넉히 넘은 날」보다 못했나? 살 때만 확인을 두면(팔 때는 그대로 바로) 나아지나?
11/29 k1129_line_confirm 은 사고팔 때 모두 확인(±2% 띠·3일)이라 팔 때도 늦어졌음 — 이번엔 「살 때만」.
지금과 비슷한 장만: 최근 120일 안에 1년 고점 −20% 아래였던 장 · 그중 「깊은 급락 뒤」(최근 252일 안 −35% 아래) 따로.
판단은 그날 종가 · 반영은 다음 날 · 바꿀 때 비용 0.1% · 현금 연 2% · 앞(~2009)·뒤(2010~) 나눠 봄.
결과: market/lab/k1220_thincross.json · 규칙은 안 바꿈(사용자 결정 전)
"""
import json, os, datetime as dt
import numpy as np, pandas as pd

IDX = {
  "kospi": ("^KS11", "코스피", 50), "kosdaq": ("^KQ11", "코스닥", 50), "nikkei": ("^N225", "닛케이225", 50),
  "shenzhen": ("399001.SZ", "심천성분", 50), "hsi": ("^HSI", "항셍", 50), "hscei": ("^HSCE", "항셍 H주", 50),
  "star50": ("000688.SS", "과창판50", 50), "chinext": ("399006.SZ", "창업판", 50), "hstech": ("HSTECH.HK", "항셍테크", 50),
  "sox": ("^SOX", "미국 반도체", 50), "nasdaq": ("^IXIC", "나스닥", 50), "sp500": ("^GSPC", "S&P500", 50),
}
CASH = 0.02 / 252
FEE = 0.001
SPLIT = "2010-01-01"


def feats(c, lo, L):
    m = pd.Series(c).rolling(L).mean().values
    hi = pd.Series(c).rolling(252, min_periods=120).max().values
    dd = c / hi - 1
    ddmin120 = pd.Series(dd).rolling(120, min_periods=1).min().values
    ddmin252 = pd.Series(dd).rolling(252, min_periods=1).min().values
    return m, dd, ddmin120, ddmin252


def events(c, lo, m, ddmin120, ddmin252):
    """아래에서 10일 넘게 있다가 처음 종가로 선을 넘은 날"""
    n = len(c); ev = []
    for t in range(260, n - 61):
        if np.isnan(m[t]) or not (c[t] > m[t]):
            continue
        if not np.all(c[t - 10:t] <= m[t - 10:t]):
            continue
        if not (ddmin120[t] <= -0.20):
            continue
        mar = c[t] / m[t] - 1
        d1 = c[t] / c[t - 1] - 1
        e = {"t": t, "mar": mar, "deep": bool(ddmin252[t] <= -0.35),
             "byline": bool(m[t] < m[t - 1] and d1 < 0.01),              # 선이 내려와 닿음(값은 거의 제자리)
             "surge": bool(c[t - 1] / c[t - 3] - 1 >= 0.06),              # 직전 이틀 +6% 넘는 급등 뒤
             "dip": bool(lo is not None and lo[t] / c[t - 1] - 1 <= -0.025 and d1 >= 0)}  # 장중 −2.5% 밀렸다 회복
        e["fail5"] = bool(np.any(c[t + 1:t + 6] <= m[t + 1:t + 6]))
        e["fail10"] = bool(np.any(c[t + 1:t + 11] <= m[t + 1:t + 11]))
        e["r20"] = c[t + 20] / c[t] - 1
        e["r60"] = c[t + 60] / c[t] - 1
        e["worst60"] = float(np.min(c[t + 1:t + 61]) / c[t] - 1)
        e["newlow60"] = bool(np.min(c[t + 1:t + 61]) < np.min(c[t - 120:t]))
        # 규칙대로 한 번의 거래: 다음 날 종가에 사서, 종가가 선 아래로 내려간 다음 날 종가에 팜
        j = t + 1
        while j < n - 2 and c[j] > m[j]:
            j += 1
        e["trade"] = c[min(j + 1, n - 1)] / c[t + 1] - 1 - 2 * FEE
        e["hold"] = j - t
        ev.append(e)
    return ev


def summ(ev):
    if not ev:
        return {"n": 0}
    f = lambda k: np.array([e[k] for e in ev], float)
    return {"n": len(ev), "fail5": round(100 * f("fail5").mean()), "fail10": round(100 * f("fail10").mean()),
            "r20_med": round(100 * float(np.median(f("r20"))), 1), "r20_up": round(100 * (f("r20") > 0).mean()),
            "r60_med": round(100 * float(np.median(f("r60"))), 1), "r60_up": round(100 * (f("r60") > 0).mean()),
            "worst60_med": round(100 * float(np.median(f("worst60"))), 1), "newlow60": round(100 * f("newlow60").mean()),
            "trade_med": round(100 * float(np.median(f("trade"))), 1), "trade_avg": round(100 * float(f("trade").mean()), 1),
            "trade_win": round(100 * (f("trade") > 0).mean()), "hold_med": int(np.median(f("hold")))}


def sim(c, m, ok, mode):
    """살 때만 확인 · 팔 때는 종가 하루 그대로.  mode: now / in1 / in2 (선 +1%·+2% 위) / in2d·in3d (2·3일 연속 위)"""
    n = len(c); w = np.zeros(n); s = 0.0; ru = 0
    for i in range(n):
        if not ok[i]:
            s = 0.0; ru = 0; w[i] = 0; continue
        up = c[i] > m[i]; ru = ru + 1 if up else 0
        if s == 1.0 and not up:
            s = 0.0
        elif s == 0.0 and up:
            if mode == "now": s = 1.0
            elif mode == "in1" and c[i] > m[i] * 1.01: s = 1.0
            elif mode == "in2" and c[i] > m[i] * 1.02: s = 1.0
            elif mode == "in2d" and ru >= 2: s = 1.0
            elif mode == "in3d" and ru >= 3: s = 1.0
        w[i] = s
    return w


MODES = {"now": "지금(종가 하루)", "in1": "살 때만 선 +1% 위", "in2": "살 때만 선 +2% 위", "in2d": "살 때만 2일 연속", "in3d": "살 때만 3일 연속"}


def score(c, w, reg, lo_i, hi_i):
    r = np.r_[0, c[1:] / c[:-1] - 1]
    held = np.r_[0, w[:-1]]; turn = np.abs(np.diff(np.r_[0, w]))
    dr = held * r + (1 - held) * CASH - np.r_[0, turn[:-1]] * FEE
    mask = np.r_[False, reg[:-1]]; mask[:lo_i] = False; mask[hi_i:] = False
    g = dr[mask]
    if len(g) < 120:
        return None
    eq = np.cumprod(1 + g); yrs = len(g) / 252
    sw = int(turn[mask].sum())
    return {"cagr": round((eq[-1] ** (1 / yrs) - 1) * 100, 2), "mdd": round(float((eq / np.maximum.accumulate(eq) - 1).min()) * 100, 1),
            "days": int(len(g)), "sw_yr": round(sw / yrs, 1)}


def load(tk):
    import yfinance as yf
    d = yf.download(tk, period="max", auto_adjust=False, progress=False)
    if isinstance(d.columns, pd.MultiIndex):
        d.columns = [x[0] for x in d.columns]
    d = d[["Close", "Low"]].dropna(subset=["Close"]); d = d[d["Close"] > 0]
    return d


def run_one(d, L):
    c = d["Close"].values.astype(float)
    lo = d["Low"].values.astype(float) if "Low" in d and d["Low"].notna().mean() > 0.9 else None
    m, dd, d120, d252 = feats(c, lo, L)
    ev = events(c, lo, m, d120, d252)
    idx = d.index
    for e in ev:
        e["d"] = str(idx[e["t"]].date())
    ok = ~np.isnan(m)
    reg = ok & (d120 <= -0.20)
    si = int(np.searchsorted(idx.values, np.datetime64(SPLIT)))
    sims = {}
    for k in MODES:
        w = sim(c, np.where(ok, m, 1e18), ok, k)
        sims[k] = {"all": score(c, w, reg, 0, len(c)), "pre": score(c, w, reg, 0, si), "post": score(c, w, reg, si, len(c))}
    return ev, sims, si


def groups(ev):
    g = {"all": ev, "thin(<1%)": [e for e in ev if e["mar"] < 0.01], "mid(1~3%)": [e for e in ev if 0.01 <= e["mar"] < 0.03],
         "wide(3%↑)": [e for e in ev if e["mar"] >= 0.03],
         "선이 내려와 닿음": [e for e in ev if e["byline"]], "값이 올라 넘음": [e for e in ev if not e["byline"]],
         "급등 뒤 걸침": [e for e in ev if e["surge"]], "장중 밀렸다 회복": [e for e in ev if e["dip"]],
         "thin+선이 내려옴": [e for e in ev if e["mar"] < 0.01 and e["byline"]],
         "깊은 급락 뒤·thin": [e for e in ev if e["deep"] and e["mar"] < 0.01], "깊은 급락 뒤·1%↑": [e for e in ev if e["deep"] and e["mar"] >= 0.01]}
    return {k: summ(v) for k, v in g.items()}


def main():
    os.makedirs("market/lab", exist_ok=True)
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"),
         "why": "하락장에서 선을 아슬하게(1% 안) 처음 넘은 날 vs 넉넉히 넘은 날 · 살 때만 확인 두기",
         "modes": MODES, "markets": {}, "skip": {}}
    pool = []; pool_pre = []; pool_post = []
    for key, (tk, nm, L) in IDX.items():
        try:
            d = load(tk)
            if len(d) < 800:
                R["skip"][key] = "자료 %d일" % len(d); continue
            ev, sims, si = run_one(d, L)
            for e in ev:
                e["k"] = key
            pool += ev; pool_pre += [e for e in ev if e["t"] < si]; pool_post += [e for e in ev if e["t"] >= si]
            M = {"name": nm, "line": L, "first": str(d.index[0].date()), "last": str(d.index[-1].date()),
                 "events": groups(ev), "sim": sims}
            if key == "sox":
                M["list_thin"] = [{"d": e["d"], "mar": round(100 * e["mar"], 2), "byline": e["byline"], "fail5": e["fail5"],
                                   "r20": round(100 * e["r20"], 1), "r60": round(100 * e["r60"], 1), "trade": round(100 * e["trade"], 1)}
                                  for e in ev if e["mar"] < 0.01]
            R["markets"][key] = M
        except Exception as e:
            R["skip"][key] = str(e)[:160]
    R["pool"] = {"all": groups(pool), "pre2010": groups(pool_pre), "post2010": groups(pool_post)}
    # 살 때만 확인: 시장마다 지금 규칙보다 나았나
    agg = {}
    for k in MODES:
        for seg in ("all", "pre", "post"):
            xs = [(M["sim"][k][seg], M["sim"]["now"][seg]) for M in R["markets"].values() if M["sim"][k][seg] and M["sim"]["now"][seg]]
            if not xs:
                continue
            agg.setdefault(k, {})[seg] = {"n": len(xs), "cagr_avg": round(float(np.mean([a["cagr"] for a, _ in xs])), 2),
                                          "mdd_avg": round(float(np.mean([a["mdd"] for a, _ in xs])), 1),
                                          "sw_yr_avg": round(float(np.mean([a["sw_yr"] for a, _ in xs])), 1),
                                          "beat_now_cagr": int(sum(a["cagr"] > b["cagr"] for a, b in xs)),
                                          "beat_now_mdd": int(sum(a["mdd"] > b["mdd"] for a, b in xs))}
    R["sim_summary"] = agg
    R["note"] = "사건 = 최근 120일 안 −20% 아래였던 장에서 10일 넘게 선 아래 있다가 처음 종가로 넘은 날 · fail5/10 = 5·10일 안에 다시 선 아래 종가 · trade = 규칙대로 사서 선 아래로 내려가 판 한 번의 손익(비용 0.2%) · newlow60 = 60일 안에 앞 120일 저점을 깸 · 과거 빈도일 뿐 앞날 보장 아님 · 규칙은 안 바꿈"
    json.dump(R, open("market/lab/k1220_thincross.json", "w"), ensure_ascii=False, indent=1)
    print(json.dumps({"pool": R["pool"]["all"], "sox": R["markets"].get("sox", {}).get("events"), "sim": agg, "skip": R["skip"]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
