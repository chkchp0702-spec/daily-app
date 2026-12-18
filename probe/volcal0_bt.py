"""12/18 14시 🌊 보정 「0%」 고치기: 화면에 홍콩 내일 −2% 급락 확률이 0.0% 로 나옴
  (비슷한 확률 300일에 급락이 한 번도 없어서 — raw 는 0.9%, 실제로는 0 일 수 없음)
  미리 정한 후보 2가지 (결과 보기 전): 지금 k300 = 맞은 날/300
    pr10 = (맞은 날 + 10×raw) / 310   — 아주 약하게 raw 를 섞음(0% 만 없앰)
    mix  = (맞은 날 + 300×raw) / 600  — raw 와 반반
  붙이는 조건: 15칸(5시장×3목표) 어디서도 앞·뒤·최근3년 실력이 0.1%p 넘게 나빠지지 않고, 15칸 평균 실력 앞·뒤·최근3년과
    로그손실(장담하고 틀리면 크게 벌 받는 점수) 앞·뒤·최근3년이 모두 나아질 것. 둘 다 되면 mix 는 평균 실력 이득이 더 클 때만.
  기본 특성 = volcal_bt 와 같음(cv·opt·gap 은 뺌), 걸어가기 · 그날 이전 예측만으로 보정"""
import os, sys
sys.path.insert(0, os.getcwd())
import numpy as np, pandas as pd
import yfinance as yf
import prob, prob_vol

syms = sorted({c["ix"] for c in prob.MK.values()} | {"^GSPC", "^VIX"})
H = {}
for s in syms:
    x = yf.download(s, start="1995-01-01", interval="1d", auto_adjust=False, progress=False)
    if isinstance(x.columns, pd.MultiIndex):
        x.columns = x.columns.get_level_values(0)
    x.index = pd.to_datetime(x.index).tz_localize(None)
    x = x[["Open", "High", "Low", "Close"]].dropna(subset=["Close"])
    H[s] = x[~x.index.duplicated(keep="last")]
    print("자료", s, len(H[s]), str(H[s].index[0].date()), str(H[s].index[-1].date()), flush=True)
spx = H["^GSPC"]["Close"]; vix = H["^VIX"]["Close"]


def causal_cal(P, y, k=300, win=None, lag=1):
    """각 날 i: i-lag 이전 걸어가기 예측·정답 중 |p − p_i| 가까운 k일의 실제 비율 (최소 3k 일 쌓인 뒤)"""
    pp = P.values; yy = y.values; out = np.full(len(pp), np.nan)
    for i in range(len(pp)):
        j = i - lag + 1
        lo = 0 if win is None else max(0, j - win)
        if j - lo < k * 3:
            continue
        a = pp[lo:j]; b = yy[lo:j]
        o = np.argpartition(np.abs(a - pp[i]), k)[:k]
        out[i] = b[o].mean()
    return pd.Series(out, index=P.index)


def sk(p, y, b):
    return round((1 - np.mean((p - y) ** 2) / np.mean((b - y) ** 2)) * 100, 1)


def ll(p, y):
    p = np.clip(p, 1e-4, 1 - 1e-4)      # 0% 는 0.01% 로 봄(무한대 막기)
    return float(-np.mean(y * np.log(p) + (1 - y) * np.log(1 - p)))


PER = ("앞", "뒤", "최근3년"); G = {"pr10": [], "mix": []}; zero = [0, 0]; low = {}
for mk, cfg in prob.MK.items():
    px = H[cfg["ix"]]; c = px["Close"]; asia = mk != "US"
    if asia:
        d = prob_vol.frame(c, spx, vix, True); base0 = ["lrv5", "lrv20", "ar1", "r5", "lvix", "dvix", "usa", "usr"]
    else:
        d = prob_vol.frame(c, None, vix, False); base0 = ["lrv5", "lrv20", "ar1", "r5", "lvix", "dvix"]
    hl = np.log((px["High"] / px["Low"]).where(px["High"] > px["Low"]))
    d["hl5"] = np.log(hl.rolling(5, min_periods=3).mean() * 100 + 0.05)
    for tg in prob_vol.TG:
        f = base0 + (["hl5"] if tg in prob_vol.HL_TG.get(mk, ()) else [])
        P, B = prob_vol.walk(d, f, tg)
        m = P.notna() & d[tg].reindex(P.index).notna()
        P, B = P[m], B[m]; y = d[tg].reindex(P.index)
        K = causal_cal(P, y, 300, None, 5 if tg == "dn5" else 1)
        ok = K.notna(); idx = P.index[ok]; yv = y[ok].values; bv = B[ok].values; rw = P[ok].values; kv = K[ok].values
        mid = idx[len(idx) // 2]
        M = {"앞": idx < mid, "뒤": idx >= mid, "최근3년": idx >= idx[-1] - pd.Timedelta(days=1096)}
        C = {"k300": kv, "raw": rw, "pr10": (kv * 300 + 10 * rw) / 310, "mix": (kv + rw) / 2}
        z = kv == 0; zero[0] += int(z.sum()); zero[1] += int(yv[z].sum())
        S = {n: {k: (sk(p[q], yv[q], bv[q]), ll(p[q], yv[q]), (1 - np.mean((p[q] - yv[q]) ** 2) / np.mean((bv[q] - yv[q]) ** 2)) * 100) for k, q in M.items()} for n, p in C.items()}
        print(f"{mk} {tg} n {len(idx)} from {idx[0].date()} 0%로 말한 날 {int(z.sum())}(실제 {int(yv[z].sum())}번) | " +
              " | ".join(f"{n} 실력 " + "/".join(str(S[n][k][0]) for k in PER) + " 로그손실 " + "/".join(f"{S[n][k][1]:.4f}" for k in PER) for n in C), flush=True)
        for n in G:
            G[n].append([S[n][k][2] - S["k300"][k][2] for k in PER] + [S["k300"][k][1] - S[n][k][1] for k in PER])
print("0% 로 말한 날 모두", zero[0], "· 실제 일어난 날", zero[1])
for n, g in G.items():
    g = np.array(g); av = g.mean(0)
    worst = g[:, :3].min()
    print(f"== {n}: 15칸 평균 실력 차(앞/뒤/최근3년 %p) {av[:3].round(3)} · 로그손실 줄어든 양 {av[3:].round(5)} · 가장 나빠진 칸 {worst:.2f}%p · 세 칸 모두 안 나빠진 칸 {int((g[:, :3] >= 0).all(1).sum())}/15 · 통과 {bool(worst >= -0.1 and (av > 0).all())}")
print("끝")
