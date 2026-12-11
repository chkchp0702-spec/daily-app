"""🗳 12/11 냉정 분석 10차 A1 — 규칙 다수결(0·20·40·60·80·100) vs 지금 규칙(선 하나 0↔100)
사용자 12/11 「A 1 진행」 · 검증 먼저, 통과한 것만 앱에.
방법(결과 보기 전 고정 · 고르기 없음): 투표 5개의 찬성 비율 = 주식 몫
  v1 종가 > 50일선 · v2 100일선 ±2% 띠 · v3 낙폭 사다리(1년 고점 −20% 아래면 0, 200일선 위로 오면 1)
  v4 종가 > 200일선 · v5 20일 흔들림 < 1년 가운데값
채점: 지금과 비슷한 장(1년 고점 −20%↓)이던 다음 날만 · 판단 종가 → 다음 날 반영 · 바꿀 때 0.1% × 바꾼 몫 · 현금 연 2%
통과 기준(🎚 연구 기록의 몫 방법 기준 그대로 · 앞 ~2014 / 뒤 2015~ 둘 다):
  ① 샤프가 지금 규칙보다 나은 시장 과반 ② 시장 평균 연수익이 낮지 않음 ③ 시장 평균 최대 낙폭이 3%p 넘게 나쁘지 않음
  ④ 투표 하나씩 뺀 5가지 중 3가지 이상이 ①~③ 유지(흔들기)
결과: market/lab/k1211_vote.json
"""
import json, os, datetime as dt
import numpy as np, pandas as pd, yfinance as yf

IDX = {"kospi": ("^KS11", "코스피", 50), "kosdaq": ("^KQ11", "코스닥", 50), "nikkei": ("^N225", "닛케이225", 50),
  "shanghai": ("000001.SS", "상해종합", 200), "shenzhen": ("399001.SZ", "심천성분", 50), "hsi": ("^HSI", "항셍", 50),
  "hscei": ("^HSCE", "항셍 H주", 50), "star50": ("000688.SS", "과창판50", 50), "chinext": ("399006.SZ", "창업판", 50),
  "hstech": ("HSTECH.HK", "항셍테크", 50), "sox": ("^SOX", "미국 반도체", 50), "sp500": ("^GSPC", "S&P500", 200), "nasdaq": ("^IXIC", "나스닥", 200)}
CASH = 0.02 / 252; FEE = 0.001; SPLIT = "2015-01-01"

def votes(px):
    c = px.values.astype(float); n = len(c)
    m50 = px.rolling(50).mean().values; m100 = px.rolling(100).mean().values; m200 = px.rolling(200).mean().values
    hi = px.rolling(252, min_periods=120).max().values
    r = np.r_[0, c[1:] / c[:-1] - 1]
    vol = pd.Series(r).rolling(20).std().values; vmed = pd.Series(vol).rolling(252, min_periods=120).median().values
    v1 = (c > m50).astype(float); v4 = (c > m200).astype(float); v5 = (vol < vmed).astype(float)
    v2 = np.zeros(n); s = 0.0
    for i in range(n):
        if c[i] > m100[i] * 1.02: s = 1.0
        elif c[i] < m100[i] * 0.98: s = 0.0
        v2[i] = s
    v3 = np.zeros(n); s = 1.0
    for i in range(n):
        if hi[i] == hi[i] and c[i] / hi[i] - 1 <= -0.20: s = 0.0
        elif m200[i] == m200[i] and c[i] > m200[i]: s = 1.0
        v3[i] = s
    ok = ~np.isnan(m200) & ~np.isnan(hi) & ~np.isnan(vmed)
    return c, r, ok, hi, {"v1": v1, "v2": v2, "v3": v3, "v4": v4, "v5": v5}, {50: m50, 200: m200}

def score(w, r, mask):
    held = np.r_[0, w[:-1]]; turn = np.abs(np.diff(np.r_[0, w]))
    dr = held * r + (1 - held) * CASH - np.r_[0, turn[:-1]] * FEE
    g = dr[mask]
    if len(g) < 120: return None
    eq = np.cumprod(1 + g); yrs = len(g) / 252
    ex = g - CASH
    return {"cagr": round((eq[-1] ** (1 / yrs) - 1) * 100, 2), "mdd": round(float((eq / np.maximum.accumulate(eq) - 1).min()) * 100, 1),
            "sharpe": round(float(ex.mean() / (ex.std() + 1e-12) * np.sqrt(252)), 3), "days": int(len(g)),
            "turn_yr": round(float(turn[mask].sum() / yrs), 1)}

def judge(rows):   # rows: [(vote, now)] 시장별
    rows = [(a, b) for a, b in rows if a and b]
    if not rows: return {"n": 0, "pass": False}
    win = sum(1 for a, b in rows if a["sharpe"] > b["sharpe"]); n = len(rows)
    ca = np.mean([a["cagr"] for a, _ in rows]); cb = np.mean([b["cagr"] for _, b in rows])
    ma = np.mean([a["mdd"] for a, _ in rows]); mb = np.mean([b["mdd"] for _, b in rows])
    c1 = win * 2 > n; c2 = ca >= cb; c3 = ma >= mb - 3
    return {"n": n, "sharpe_win": win, "cagr_vote": round(float(ca), 2), "cagr_now": round(float(cb), 2), "mdd_vote": round(float(ma), 1), "mdd_now": round(float(mb), 1),
            "turn_vote": round(float(np.mean([a["turn_yr"] for a, _ in rows])), 1), "turn_now": round(float(np.mean([b["turn_yr"] for _, b in rows])), 1),
            "c1": bool(c1), "c2": bool(c2), "c3": bool(c3), "pass": bool(c1 and c2 and c3)}

def main():
    os.makedirs("market/lab", exist_ok=True)
    R = {"at": dt.datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC"), "markets": {}, "skip": {}}
    sets = {"all5": ["v1", "v2", "v3", "v4", "v5"]}
    for d in ["v1", "v2", "v3", "v4", "v5"]: sets["no_" + d] = [x for x in ["v1", "v2", "v3", "v4", "v5"] if x != d]
    acc = {k: {"front": [], "back": [], "front_all": [], "back_all": []} for k in sets}
    for key, (tk, nm, L) in IDX.items():
        try:
            d = yf.download(tk, period="max", auto_adjust=False, progress=False)
            s = d["Close"] if "Close" in d else d.iloc[:, 0]
            if isinstance(s, pd.DataFrame): s = s.iloc[:, 0]
            s = s.dropna(); s = s[s > 0]
            if len(s) < 800: R["skip"][key] = "자료 %d일" % len(s); continue
            c, r, ok, hi, V, M = votes(s)
            reg = ok & (c / hi - 1 <= -0.20)
            idx = s.index; front = np.asarray(idx < SPLIT); back = ~front
            now = np.where(ok & (c > M[L]), 1.0, 0.0)
            mk = {"name": nm, "line": L, "first": str(idx[0].date()), "last": str(idx[-1].date()), "res": {}}
            for sk, vs in sets.items():
                w = np.where(ok, np.mean([V[v] for v in vs], axis=0), 0.0)
                for per, pm in (("front", front), ("back", back)):
                    m_reg = np.r_[False, (reg & pm)[:-1]]; m_all = np.r_[False, (ok & pm)[:-1]]
                    a = score(w, r, m_reg); b = score(now, r, m_reg); a2 = score(w, r, m_all); b2 = score(now, r, m_all)
                    acc[sk][per].append((a, b)); acc[sk][per + "_all"].append((a2, b2))
                    if sk == "all5": mk["res"][per] = {"vote": a, "now": b, "vote_all": a2, "now_all": b2}
            if True:
                w = np.where(ok, np.mean([V[v] for v in sets["all5"]], axis=0), 0.0)
                mk["today"] = {"share": round(float(w[-1]) * 100), "votes": {v: int(V[v][-1]) for v in V}, "now_rule": int(now[-1] * 100)}
            R["markets"][key] = mk
        except Exception as e:
            R["skip"][key] = str(e)[:120]
    R["judge"] = {sk: {per: judge(acc[sk][per]) for per in ("front", "back", "front_all", "back_all")} for sk in sets}
    J = R["judge"]; main_ok = J["all5"]["front"]["pass"] and J["all5"]["back"]["pass"]
    rob = sum(1 for d in ["v1", "v2", "v3", "v4", "v5"] if J["no_" + d]["front"]["pass"] and J["no_" + d]["back"]["pass"])
    R["verdict"] = {"main": bool(main_ok), "robust_n": rob, "pass": bool(main_ok and rob >= 3)}
    json.dump(R, open("market/lab/k1211_vote.json", "w"), ensure_ascii=False, indent=1)
    print(json.dumps({"verdict": R["verdict"], "all5": J["all5"]}, ensure_ascii=False))

if __name__ == "__main__":
    main()
