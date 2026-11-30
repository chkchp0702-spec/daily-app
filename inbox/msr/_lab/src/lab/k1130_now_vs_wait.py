"""🥊 11/30 사용자 「주식 비중은 다른데 이 확률이 맞다고 보니???」 → 「1,2번 진행」
지금 사기 vs 규칙대로 기다리기 — 시장마다, 지금과 비슷한 자리(1년 고점보다 크게 빠져 있고 · 다시 사는 선 아래)였던 날들만.
  · 지금 사기   : 그날 종가에 사서 6개월(126거래일) 그대로 들고 감
  · 기다리기    : 현금(연 2%)으로 있다가 종가가 선(50일선·200일선) 위로 올라온 다음 날 사고, 다시 내려가면 다음 날 팜(앱 규칙 그대로 · 바꿀 때 0.1%)
같은 날·같은 6개월 창으로 둘을 맞대어: 이익 본 비율 · 평균 · 도중에 견뎌야 했던 가장 큰 손실 · 나쁜 경우(아래 10%) · 기다린 쪽이 이긴 비율.
5거래일마다 한 번씩만 셈(floor_bt 와 같은 간격). 같은 하락장의 여러 주가 따로 세어지므로 「서로 다른 해 수」를 같이 적음.
결과: market/lab/k1130_now_vs_wait.json   (%는 100만원 넣었을 때 만원과 같음)
"""
import json, os, datetime as dt
import numpy as np, pandas as pd

IDX = {  # 앱 키: (야후 티커, 이름, 쓰는 선)
  "kospi": ("^KS11", "코스피", 50), "kosdaq": ("^KQ11", "코스닥", 50), "nikkei": ("^N225", "닛케이225", 50),
  "shanghai": ("000001.SS", "상해종합", 200), "shenzhen": ("399001.SZ", "심천성분", 50), "hsi": ("^HSI", "항셍", 50),
  "hscei": ("^HSCE", "항셍 H주", 50), "star50": ("000688.SS", "과창판50", 50), "chinext": ("399006.SZ", "창업판", 50),
  "hstech": ("HSTECH.HK", "항셍테크", 50), "sox": ("^SOX", "미국 반도체", 50), "sp500": ("^GSPC", "S&P500", 200), "nasdaq": ("^NDX", "나스닥100", 200),
}
CASH = 0.02 / 252; FEE = 0.001; H = 126; STEP = 5
CONDS = {"d10": -0.10, "d20": -0.20, "d30": -0.30}   # 1년 고점보다 이만큼 넘게 빠진 날


def paths(c, m):
    """→ (지금 사기 하루 수익, 기다리기 하루 수익)"""
    r = np.r_[0.0, c[1:] / c[:-1] - 1]
    w = np.where(c > m, 1.0, 0.0)                       # 그날 종가 판단
    held = np.r_[0.0, w[:-1]]                           # 다음 날부터
    turn = np.abs(np.diff(np.r_[0.0, held]))
    return r, held * r + (1 - held) * CASH - turn * FEE, w


def stat(fin, dip):
    fin = np.asarray(fin) * 100; dip = np.asarray(dip) * 100
    return {"up": round(float((fin > 0).mean() * 100)), "avg": round(float(fin.mean()), 1), "med": round(float(np.median(fin)), 1),
            "dip": round(float(dip.mean()), 1), "dip_bad": round(float(np.percentile(dip, 10)), 1),
            "p10": round(float(np.percentile(fin, 10)), 1), "p90": round(float(np.percentile(fin, 90)), 1)}


def run(px, L):
    c = px.values.astype(float); m = px.rolling(L).mean().values
    hi = px.rolling(252, min_periods=120).max().values
    ok = ~np.isnan(m) & ~np.isnan(hi)
    rn, rw, w = paths(c, np.where(ok, m, 1e18))
    ln = np.cumsum(np.log1p(rn)); lw = np.cumsum(np.log1p(rw))
    yrs = px.index.year.values
    out = {}; rows = {}
    for ck, th in CONDS.items():
        A = {"nf": [], "nd": [], "wf": [], "wd": [], "never": 0, "waitd": [], "y": set()}
        for i in range(0, len(c) - H, STEP):
            if not ok[i] or c[i] / hi[i] - 1 > th or c[i] > m[i]: continue      # 크게 빠져 있고 · 선 아래(= 규칙은 「기다려」)
            pn = np.exp(ln[i + 1:i + H + 1] - ln[i]) - 1; pw = np.exp(lw[i + 1:i + H + 1] - lw[i]) - 1
            A["nf"].append(pn[-1]); A["nd"].append(min(0.0, pn.min())); A["wf"].append(pw[-1]); A["wd"].append(min(0.0, pw.min()))
            up = np.flatnonzero(w[i + 1:i + H] > 0)
            if len(up): A["waitd"].append(int(up[0]) + 2)
            else: A["never"] += 1
            A["y"].add(int(yrs[i]))
        n = len(A["nf"]); rows[ck] = A
        if n < 8: out[ck] = {"n": n}; continue
        nf, wf = np.array(A["nf"]), np.array(A["wf"])
        out[ck] = {"n": n, "years": len(A["y"]), "yr_list": sorted(A["y"]), "now": stat(nf, A["nd"]), "wait": stat(wf, A["wd"]),
                   "wait_wins": round(float((wf > nf).mean() * 100)), "never": round(A["never"] / n * 100),
                   "wait_days": int(np.median(A["waitd"])) if A["waitd"] else None}
    return out, rows


def fetch(tk):
    import yfinance as yf
    d = yf.download(tk, start="1985-01-01", auto_adjust=False, progress=False)
    s = d["Close"] if "Close" in d else d.iloc[:, 0]
    if isinstance(s, pd.DataFrame): s = s.iloc[:, 0]
    s = s.dropna(); return s[s > 0]


def main():
    os.makedirs("market/lab", exist_ok=True)
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"),
         "how": "1년 고점보다 크게 빠져 있고 다시 사는 선 아래였던 날(5거래일마다) · 지금 사서 6개월 vs 선 넘을 때까지 현금으로 기다렸다 규칙대로 · 같은 6개월 창 · 현금 연 2% · 바꿀 때 0.1%",
         "h": H, "conds": {k: int(v * 100) for k, v in CONDS.items()}, "markets": {}, "skip": {}}
    pool = {k: {"nf": [], "nd": [], "wf": [], "wd": [], "never": 0, "y": set()} for k in CONDS}
    for key, (tk, nm, L) in IDX.items():
        try:
            s = fetch(tk)
            if len(s) < 600: R["skip"][key] = "자료 %d일" % len(s); continue
            res, rows = run(s, L)
            R["markets"][key] = {"name": nm, "line": L, "first": str(s.index[0].date()), "last": str(s.index[-1].date()), "c": res}
            for ck, A in rows.items():
                P = pool[ck]
                for f in ("nf", "nd", "wf", "wd"): P[f] += A[f]
                P["never"] += A["never"]; P["y"] |= A["y"]
        except Exception as e:
            R["skip"][key] = str(e)[:120]
    R["pooled"] = {}
    for ck, P in pool.items():
        n = len(P["nf"])
        if n < 8: R["pooled"][ck] = {"n": n}; continue
        nf, wf = np.array(P["nf"]), np.array(P["wf"])
        R["pooled"][ck] = {"n": n, "years": len(P["y"]), "now": stat(nf, P["nd"]), "wait": stat(wf, P["wd"]),
                           "wait_wins": round(float((wf > nf).mean() * 100)), "never": round(P["never"] / n * 100)}
    json.dump(R, open("market/lab/k1130_now_vs_wait.json", "w"), ensure_ascii=False, indent=1)
    print(json.dumps({k: {c: (v.get("n"), v.get("now", {}).get("up"), v.get("wait", {}).get("up"), v.get("wait_wins")) for c, v in M["c"].items()} for k, M in R["markets"].items()}, ensure_ascii=False))
    print("skip", R["skip"])


if __name__ == "__main__":
    main()
