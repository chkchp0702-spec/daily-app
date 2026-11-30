"""11/30 16시 🔍 일주일 말투(tone5) 걸어가기 확인 — 11/30 14시 숙제
  배경: 실전 저녁판 일주일 143건 적중 29%·브라이어 0.273(동전보다 못함). 합친 p5 ≈ 평소 비율(평균 52~59%, 날마다 흔들림 0.5~0.9%p).
        미국은 평소 비율만으로 58% 문턱을 넘어 「오를 쪽」으로 표시됨.
  물음: 일주일 말투를 절대 58%/42%(지금, 규칙 A) 대신 「평소 대비 ±3%p」(규칙 B)로 바꾸는 게 긴 이력에서 맞나.
  결과 보기 전에 정한 것:
   · 확률 대용 2가지 — P0 = 그날까지의 평소 비율(걸어가기, 5일 전까지 결과만) ← 실전 p5 와 거의 같음
                        P1 = 가격 특성(r5·r20·mom·ma200·rvp·rsi) 로지스틱을 해마다 다시 맞춰 다음 해를 맞힘(날마다 달라지는 몫의 대용)
   · 규칙 A: p5 ≥ 0.58 오를 쪽 · ≤ 0.42 내릴 쪽 / 규칙 B: p5 − 평소 ≥ +0.03 오를 쪽 · ≤ −0.03 내릴 쪽
   · 재는 것: 앞·뒤·최근3년 별 — 표시된 날 비율, 그 날들의 실제 일주일 오름 비율, 같은 기간 모든 날 비율과의 차이(올림)
   · 통과: 표시된 날 100일↑ 이고 올림이 앞·뒤·최근3년 모두 +2%p↑ (내릴 쪽은 −2%p↓)
   · 덤: 겹치지 않는 30거래일 창마다 실제 일주일 오름 비율 — 30% 이하인 창이 얼마나 흔한가(지금 6주 29%가 얼마나 드문 일인지)"""
import json, os, sys
sys.path.insert(0, os.getcwd())
import numpy as np, pandas as pd
import yfinance as yf
import prob

FE = ["r5", "r20", "mom", "ma200", "rvp", "rsi"]
out = {}
for mk, cfg in prob.MK.items():
    x = yf.download(cfg["ix"], start="1990-01-01", interval="1d", auto_adjust=False, progress=False)
    if isinstance(x.columns, pd.MultiIndex):
        x.columns = x.columns.get_level_values(0)
    x.index = pd.to_datetime(x.index).tz_localize(None)
    x = x[["Open", "High", "Low", "Close"]].dropna(subset=["Close"])
    x = x[~x.index.duplicated(keep="last")]
    d = prob.feats(x)
    print("자료", mk, cfg["ix"], len(d), str(d.index[0].date()), str(d.index[-1].date()), flush=True)
    y = d["y5"]
    # P0: 그날 알 수 있는 평소 비율 (5일 전까지의 y5)
    pb = y.shift(5).expanding(min_periods=750).mean()
    # P1: 해마다 다시 맞춤
    p1 = pd.Series(np.nan, index=d.index)
    F = d[FE].copy(); F["rsi"] = F["rsi"] / 100 - 0.5; F["r5"] *= 10; F["r20"] *= 5
    yrs = sorted(set(d.index.year))
    for yr in yrs:
        te = d.index.year == yr
        cut = d.index[te][0]
        tr = (d.index < cut - pd.Timedelta(days=10)) & y.notna() & F.notna().all(axis=1)
        if tr.sum() < 750:
            continue
        mu, sd = F[tr].mean(), F[tr].std().replace(0, 1)
        w = prob.logistic_fit(((F[tr] - mu) / sd).values, y[tr].values, l2=10.0)
        ok = te & F.notna().all(axis=1)
        z = np.hstack([np.ones((ok.sum(), 1)), ((F[ok] - mu) / sd).values]) @ w
        p1[ok] = 1 / (1 + np.exp(-z))
    T = pd.DataFrame({"y": y, "pb": pb, "P0": pb, "P1": p1}).dropna(subset=["y", "pb"])
    mid = T.index[len(T) // 2]
    l3 = T.index[-1] - pd.Timedelta(days=365 * 3)
    parts = {"앞": T.index < mid, "뒤": T.index >= mid, "최근3년": T.index >= l3}
    res = {"from": str(T.index[0].date()), "to": str(T.index[-1].date()), "n": int(len(T)), "pb_last": round(float(T["pb"].iloc[-1]) * 100, 1),
           "pb_min": round(float(T["pb"].min()) * 100, 1), "pb_max": round(float(T["pb"].max()) * 100, 1)}
    for P in ("P0", "P1"):
        t = T.dropna(subset=[P])
        if P == "P1":
            res["P1_sd"] = round(float((t[P] - t["pb"]).std()) * 100, 2)
            res["P1_auc"] = {k: (round(prob.auc(t["y"][m[T.index.isin(t.index)]].values, t[P][m[T.index.isin(t.index)]].values) or 0, 3)) for k, m in parts.items()}
        for R in ("A", "B"):
            if R == "A":
                up, dn = t[P] >= 0.58, t[P] <= 0.42
            else:
                up, dn = (t[P] - t["pb"]) >= 0.03, (t[P] - t["pb"]) <= -0.03
            for lab, sel in (("오를", up), ("내릴", dn)):
                row = {}
                for k, m in parts.items():
                    mm = pd.Series(m, index=T.index).reindex(t.index).values
                    a = t[mm]; s = a[sel[mm].values]
                    row[k] = {"n": int(len(s)), "share": round(len(s) / max(1, len(a)) * 100, 1),
                              "real": round(float(s["y"].mean()) * 100, 1) if len(s) else None,
                              "all": round(float(a["y"].mean()) * 100, 1),
                              "lift": round(float(s["y"].mean() - a["y"].mean()) * 100, 1) if len(s) else None}
                sg = 1 if lab == "오를" else -1
                row["pass"] = bool(all(row[k]["n"] >= 100 and row[k]["lift"] is not None and sg * row[k]["lift"] >= 2 for k in parts))
                res[f"{P}_{R}_{lab}"] = row
                print(mk, P, R, lab, json.dumps(row, ensure_ascii=False), flush=True)
    # 덤: 겹치지 않는 30거래일 창의 실제 일주일 오름 비율
    yy = T["y"].values; W = [yy[i:i + 30].mean() for i in range(0, len(yy) - 29, 30)]
    W = np.array(W)
    res["win30"] = {"n": int(len(W)), "le30": round(float((W <= 0.30).mean()) * 100, 1), "le35": round(float((W <= 0.35).mean()) * 100, 1),
                    "p10": round(float(np.quantile(W, 0.1)) * 100, 1), "med": round(float(np.median(W)) * 100, 1),
                    "l3_le30": round(float((W[-25:] <= 0.30).mean()) * 100, 1)}
    print(mk, "요약", json.dumps({k: v for k, v in res.items() if not k.startswith("P0_") and not k.startswith("P1_A") and not k.startswith("P1_B")}, ensure_ascii=False), flush=True)
    out[mk] = res
