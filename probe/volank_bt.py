"""🧭 아침 확률 닻을 「그때 장의 흔들림」으로 나눠 보기 (12/18 16시) — 새 방향 지표가 아니라 눈금(보정) 시험.
생각: 같은 −0.6% 도 잔잔한 장에선 큰 신호, 거친 장에선 잡음. 지금 닻은 % 그대로 칸을 고른다.
미리 정한 후보 2개: A) VIX(움직임이 있기 전날 종가) B) S&P 60일 지수가중 흔들림(전날까지). 배율 r = 그때까지 중앙값 ÷ 지금, 0.5~2 로 자름.
쓰는 값 = 원래 등락 × r. 칸·곡선·사전 20·ETF 기울기는 prob.py 와 같음. 2012~ 걸어가기. 앞·뒤·최근3년 브라이어 모두 좋아질 때만 ✅.
미국은 실전처럼 「지수 시가 갭으로 만든 표」에 선물 등락을 넣는 꼴이라 입력을 SPY 시가 갭(선물 대용)으로도 잼 + ES 60분봉 2년(09시 값)으로 확인.
미국 추가 후보 C) 표 자체를 SPY 시가 갭으로 만들기."""
import json
import numpy as np, pandas as pd, yfinance as yf
E9 = [-0.02, -0.01, -0.005, -0.002, 0.002, 0.005, 0.01, 0.02]; PRI = 20
SY = ["^KS11", "^N225", "^HSI", "000001.SS", "^GSPC", "SPY", "EWY", "EWJ", "EWH", "^VIX"]
df = yf.download(SY, start="1999-01-01", interval="1d", group_by="ticker", auto_adjust=False, progress=False, threads=True)
def col(s, c="Close"):
    x = df[s][c].dropna(); x.index = pd.to_datetime(x.index).tz_localize(None).normalize(); x = x[~x.index.duplicated(keep="last")]; return x[x > 0]
C = {s: col(s) for s in SY}
for s in SY: print(s, len(C[s]), C[s].index[0].date(), C[s].index[-1].date())
spr = C["^GSPC"].pct_change().dropna(); usd = spr.index
def scale(s):
    s = s.reindex(usd).ffill(); med = s.expanding(250).median(); return (med / s).clip(0.5, 2).shift(1)
RA = scale(C["^VIX"]); RB = scale(np.sqrt((spr ** 2).ewm(halflife=20).mean()))
def lg(p): p = np.clip(p, 1e-4, 1 - 1e-4); return np.log(p / (1 - p))
def sg(z): return 1 / (1 + np.exp(-z))
def fit(x, y, l2=1.0, it=25):
    X = np.c_[np.ones(len(x)), x]; w = np.zeros(2)
    for _ in range(it):
        p = sg(X @ w); g = X.T @ (p - y) + l2 * np.r_[0, w[1]]
        w -= np.linalg.solve((X.T * (p * (1 - p))) @ X + l2 * np.diag([0, 1]), g)
    return w
def walk(xt, xe, y, ev, kind):
    """xt=표 만드는 값, xe=실전 때 넣는 값"""
    p = np.full(len(y), np.nan); w = None; bt, be = np.digitize(xt, E9), np.digitize(xe, E9); ok = ~np.isnan(xt)
    for c, i in enumerate(ev):
        if kind == "칸":
            o = ok[:i]; m = o & (bt[:i] == be[i]); p[i] = (y[:i][m].sum() + PRI * y[:i][o].mean()) / (m.sum() + PRI)
        else:
            if c % 21 == 0: o = ok[:i]; w = fit(np.tanh(xt[:i][o] * 100 / 1.5), y[:i][o])
            p[i] = sg(w[0] + w[1] * np.tanh(xe[i] * 100 / 1.5))
    return p
def rep(P, y, idx, ev, rr):
    n = len(ev); seg = {"전체": ev, "앞": ev[:n // 2], "뒤": ev[n // 2:], "최근3년": ev[idx[ev] >= idx[-1] - pd.Timedelta(days=1096)],
                        "거친장(r<0.8)": ev[rr[ev] < 0.8], "잔잔(r>1.2)": ev[rr[ev] > 1.2]}
    for k, s in seg.items():
        r = {"n": len(s)}
        for nm, p in P.items():
            hi = (p[s] >= .6) | (p[s] <= .4); c = np.where(p[s] > .5, p[s], 1 - p[s]); h = ((p[s] > .5) == (y[s] > .5))
            r[nm] = f"{np.mean((p[s]-y[s])**2):.5f} 적중{h.mean()*100:.1f} 센날{hi.mean()*100:.0f}% 말{c[hi].mean()*100:.1f}/실{h[hi].mean()*100:.1f}"
        print("  ", k, json.dumps(r, ensure_ascii=False))
    b = list(P)[0]; s3 = [seg[k] for k in ("앞", "뒤", "최근3년")]
    for nm in list(P)[1:]:
        d = [float(np.mean((P[nm][s] - y[s]) ** 2) - np.mean((P[b][s] - y[s]) ** 2)) for s in s3]
        e = (P[nm][ev] - y[ev]) ** 2 - (P[b][ev] - y[ev]) ** 2
        print("   판정", nm, [round(v, 5) for v in d], "t=%.2f" % (e.mean() / e.std() * np.sqrt(len(e))), "✅" if max(d) < 0 else "❌")
for mk, ix, etf in (("KR", "^KS11", "EWY"), ("JP", "^N225", "EWJ"), ("HK", "^HSI", "EWH"), ("CN", "000001.SS", None)):
    a = C[ix]; ar = a.pct_change(); E = C[etf].pct_change() if etf else None; rows = []
    for i in range(2, len(a)):
        D, P = a.index[i], a.index[i - 1]; j = usd.searchsorted(D) - 1
        if j < 0 or usd[j] < P or D.year < 2000: continue
        t = usd[j]; rows.append((D, spr[t], (E.get(t, np.nan) - ar[P]) if etf else 0., RA[t], RB[t], int(a[D] > a[P])))
    R = pd.DataFrame(rows, columns=["D", "us", "ex", "ra", "rb", "y"]).set_index("D"); R = R[R.ra.notna() & R.rb.notna()]
    y = R.y.values.astype(float); us = R.us.values; adj = np.clip(.16 * np.nan_to_num(R.ex.values) * 100, -.3, .3)
    ev = np.where(R.index >= "2012-01-01")[0]; kind = "곡선" if mk in ("KR", "JP") else "칸"
    P = {"지금": us, "A_VIX": us * R.ra.values, "B_실현": us * R.rb.values}
    P = {k: sg(lg(walk(x, x, y, ev, kind)) + adj) for k, x in P.items()}
    print("##", mk, kind); rep(P, y, R.index, ev, R.ra.values)
# 미국
g = C["^GSPC"]; go = col("^GSPC", "Open"); sp = C["SPY"]; so = col("SPY", "Open")
U = pd.DataFrame({"gg": go / g.shift(1) - 1, "sg": so.reindex(g.index) / sp.reindex(g.index).shift(1) - 1, "y": (g > g.shift(1)).astype(float), "ra": RA, "rb": RB}).iloc[1:]
U.loc[U.gg.abs() < 1e-6, "gg"] = np.nan; U = U[U.sg.notna() & U.ra.notna() & U.rb.notna()]
y = U.y.values; ev = np.where(U.index >= "2012-01-01")[0]; gg, s_, ra, rb = U.gg.values, U.sg.values, U.ra.values, U.rb.values
P = {"지금": (gg, s_), "A_VIX": (gg * ra, s_ * ra), "B_실현": (gg * rb, s_ * rb), "C_SPY표": (s_, s_), "C+A": (s_ * ra, s_ * ra)}
P = {k: walk(a, b, y, ev, "칸") for k, (a, b) in P.items()}
print("## US (넣는 값 = SPY 시가 갭)"); rep(P, y, U.index, ev, ra)
try:
    es = yf.download("ES=F", period="730d", interval="60m", progress=False, auto_adjust=False)["Close"].dropna()
    es = es.iloc[:, 0] if hasattr(es, "columns") else es; es.index = pd.to_datetime(es.index).tz_convert("America/New_York")
    f = {}
    for D, P0 in zip(U.index[1:], U.index[:-1]):
        c = es[es.index < pd.Timestamp(f"{P0.date()} 16:00", tz="America/New_York")]; o = es[es.index < pd.Timestamp(f"{D.date()} 09:00", tz="America/New_York")]
        if len(c) and len(o) and (D - c.index[-1].tz_localize(None)).days <= 5 and o.index[-1] > c.index[-1]: f[D] = float(o.iloc[-1] / c.iloc[-1] - 1)
    fs = pd.Series(f).reindex(U.index).values; e2 = np.where(~np.isnan(fs))[0]; e2 = e2[e2 > 2500]; fx = np.nan_to_num(fs)
    print("## US ES 60분봉(개장 30분 전 값)", len(e2))
    P = {"지금": walk(gg, fx, y, e2, "칸"), "A_VIX": walk(gg * ra, fx * ra, y, e2, "칸"), "B_실현": walk(gg * rb, fx * rb, y, e2, "칸"), "C_SPY표": walk(s_, fx, y, e2, "칸"), "C+A": walk(s_ * ra, fx * ra, y, e2, "칸")}
    rep(P, y, U.index, e2, ra)
except Exception as ex: print("ES 실패", repr(ex))
