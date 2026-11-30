"""🕳 11/30 2차 — 「지금과 비슷한 장만」으로 다시 (사용자 원칙: 백테스트는 30년 전체 말고 지금과 비슷한 상황만)
1차(k1130_graded)는 모든 날로 배워서 실패(확률 모델 표본 밖 AUC 0.46~0.52 · 몫 눈금이 실제 이익 비율과 안 맞음).
2차는 **크게 빠져 있는 날만**(1년 고점 −15% 아래)으로 배우고, −20% 아래인 날에서만 채점한다.
 · 재료: 1차 26개 + 바닥 전용 7개(10일 급반등, 저점 높이기, 최근 10일 오른 날 비율, 고점 뒤 지난 날, 1년 중 가장 깊었던 낙폭, 1년 범위 안 위치, 거래량 급증)
 · 기간 3가지: 3개월·6개월·12개월 뒤 이익
 · 해마다 다시 배움(그 해 이전 · 답을 아는 날까지만) → 전부 표본 밖
 · 몫: 깊은 날엔 확률로(40% → 0 · 70% → 100 · 10% 단위 · 20%p 띠), 그 밖엔 지금 규칙 그대로 = 「dp」
미리 정한 통과 기준(기간마다 따로): 깊은 날 AUC 가 앞(~2014)·뒤(2015~) 모두 0.55 이상 + 확률 높은 칸의 실제 이익 비율이 낮은 칸보다 앞·뒤 모두 10%p 이상 높음
 + 뒤 구간 깊은 날 100만원 6개월에서 dp 가 지금 규칙보다 평균이 높은 시장이 과반이고 도중 손실 평균이 2만원 넘게 나쁘지 않음.
결과: market/lab/k1130_deep.json
"""
import json, os, sys, datetime as dt
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1130_graded as G

XF = {"thr10": "최근 10일 급반등", "hl": "저점 높이기(20일 저점÷60일 저점)", "upd": "최근 10일 오른 날 비율", "ddur": "고점 뒤 지난 날", "dmax": "1년 중 가장 깊었던 낙폭",
      "pos": "1년 범위 안 위치", "vsg": "거래량 급증(20일÷250일)"}
FE = G.FEATS + list(XF)
HS = {"h63": 63, "h126": 126, "h252": 252}
TRAIN_DD, EVAL_DD, SPLIT = -0.15, -0.20, G.SPLIT


def fetch_vol(tks):
    import yfinance as yf
    for tk in tks:
        try:
            d = yf.download(tk, start="1985-01-01", auto_adjust=False, progress=False)
            if d is None or not len(d) or "Volume" not in d: continue
            v = d["Volume"]
            if isinstance(v, pd.DataFrame): v = v.iloc[:, 0]
            v = v.dropna(); v.index = pd.to_datetime(v.index)
            if (v > 0).sum() > 400: return v[~v.index.duplicated(keep="last")].sort_index()
        except Exception:
            pass
    return None


def extra(F, c, vol):
    F["thr10"] = c / c.shift(10) - 1
    F["hl"] = c.rolling(20).min() / c.rolling(60).min() - 1
    F["upd"] = (c.diff() > 0).astype(float).rolling(10).mean() - 0.5
    hip = c.rolling(252, min_periods=120).apply(lambda a: len(a) - 1 - int(np.argmax(a)), raw=True)
    F["ddur"] = hip / 252.0
    F["dmax"] = F["dd"].rolling(252, min_periods=60).min()
    hi = c.rolling(252, min_periods=120).max(); lo = c.rolling(252, min_periods=120).min()
    F["pos"] = ((c - lo) / (hi - lo).replace(0, np.nan)) - 0.5
    if vol is not None:
        v = vol.reindex(c.index).replace(0, np.nan)
        F["vsg"] = v.rolling(20).mean() / v.rolling(250, min_periods=120).mean() - 1
    else:
        F["vsg"] = np.nan
    for k, h in HS.items(): F["_f_" + k] = c.shift(-h) / c - 1
    return F


def walk(ALL, hk):
    h = HS[hk]; lab = "_f_" + hk; col = "_p_" + hk
    rows = []
    for k, F in ALL.items():
        d = F[F["_ok"] & (F["dd"] <= TRAIN_DD)].copy(); d["_k"] = k; rows.append(d)
    P = pd.concat(rows).sort_index(); last = None
    for k in ALL: ALL[k][col] = np.nan
    for y in sorted(set(P.index.year)):
        cut = pd.Timestamp(y, 1, 1) - pd.Timedelta(days=int(h * 1.5))
        tr = P[(P.index <= cut) & P[lab].notna()]
        if len(tr) < 2500 or tr.index.year.nunique() < 6: continue
        tr = tr.iloc[::3]
        Xr = tr[FE]; lo = Xr.quantile(0.01); hi = Xr.quantile(0.99)
        Xc = Xr.clip(lo, hi, axis=1); mu = Xc.mean(); sd = Xc.std().replace(0, 1).fillna(1)
        Z = ((Xc - mu) / sd).fillna(0.0).values; yv = (tr[lab] > 0).astype(float).values
        w = G.fit_logit(Z, yv, lam=10.0)
        last = {"w": w, "lo": lo, "hi": hi, "mu": mu, "sd": sd, "year": y, "n": int(len(tr)), "base": float(yv.mean())}
        for k, F in ALL.items():
            m = (F.index.year == y) & F["_ok"] & (F["dd"] <= TRAIN_DD)
            if not m.any(): continue
            Zt = ((F.loc[m, FE].clip(lo, hi, axis=1) - mu) / sd).fillna(0.0).values
            F.loc[m, col] = 1 / (1 + np.exp(-np.clip(np.c_[np.ones(len(Zt)), Zt] @ w, -30, 30)))
    return last


def cal(p, y):
    if len(p) < 150: return {"n": int(len(p))}
    q = np.quantile(p, [0, .2, .4, .6, .8, 1.0]); rows = []
    for a, b in zip(q[:-1], q[1:]):
        m = (p >= a) & (p <= b)
        rows.append({"said": round(float(p[m].mean() * 100)), "real": round(float(y[m].mean() * 100)), "n": int(m.sum())})
    return {"n": int(len(p)), "base": round(float(y.mean() * 100)), "auc": round(G.auc(p, y), 3), "rows": rows, "spread": rows[-1]["real"] - rows[0]["real"]}


def six(c, w_share, ix):
    r = c.pct_change().fillna(0).values; w = (w_share.shift(1) / 100.0).values
    tn = np.abs(np.diff(np.r_[w[0], w])); tn[np.isnan(tn)] = 0
    d = np.where(np.isnan(w), G.CASH, w * r + (1 - w) * G.CASH - tn * G.FEE); lg = np.cumsum(np.log1p(d))
    fin, dip = [], []
    for i in ix:
        p = np.exp(lg[i + 1:i + 127] - lg[i]) - 1; fin.append(p[-1]); dip.append(min(0.0, p.min()))
    fin = np.array(fin) * 100; dip = np.array(dip) * 100
    return {"up": round(float((fin > 0).mean() * 100)), "avg": round(float(fin.mean()), 1), "dip": round(float(dip.mean()), 1), "p10": round(float(np.percentile(fin, 10)), 1)}


def main():
    os.makedirs("market/lab", exist_ok=True)
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "split": SPLIT, "train_dd": TRAIN_DD, "eval_dd": EVAL_DD,
         "how": "1년 고점 −15% 아래인 날만으로 해마다 다시 배우고 −20% 아래인 날에서 채점 · 3·6·12개월 · dp = 깊은 날엔 확률 몫, 그 밖엔 지금 규칙",
         "feat_names": {**G.FN, **XF}, "h": {}, "markets": {}, "skip": {}}
    PX, M, VOL = {}, {}, {}
    for k, (tks, nm, L) in G.IDX.items():
        try:
            PX[k], src = G.fetch(tks); VOL[k] = fetch_vol([src])
        except Exception as e: R["skip"][k] = str(e)[:120]
    for k, tks in G.MAC.items():
        try: M[k], _ = G.fetch(tks)
        except Exception as e: R["skip"]["거시 " + k] = str(e)[:80]
    ALL = {k: extra(G.features(c, PX, M, k), c, VOL.get(k)) for k, c in PX.items()}
    lasts = {}
    for hk in HS:
        lasts[hk] = walk(ALL, hk)
        if lasts[hk] is None: R["h"][hk] = {"skip": "배울 자료 부족"}; continue
        pp, yy, dts = [], [], []
        for k, F in ALL.items():
            d = F[F["_p_" + hk].notna() & F["_f_" + hk].notna() & (F["dd"] <= EVAL_DD)].iloc[::5]
            pp += list(d["_p_" + hk]); yy += list((d["_f_" + hk] > 0).astype(int)); dts += list(d.index)
        pp, yy = np.array(pp), np.array(yy); back = pd.DatetimeIndex(dts) >= SPLIT
        R["h"][hk] = {"front": cal(pp[~back], yy[~back]), "back": cal(pp[back], yy[back]), "last_fit": lasts[hk]["year"], "train_n": lasts[hk]["n"],
                      "weights": {f: round(float(w), 3) for f, w in sorted(zip(FE, lasts[hk]["w"][1:]), key=lambda x: -abs(x[1]))[:12]}}
    # ── 몫(dp) vs 지금 규칙 · 깊은 날 100만원 6개월
    wins = {hk: [0, 0, []] for hk in HS}
    for k, F in ALL.items():
        c = PX[k]; nm, L = G.IDX[k][1], G.IDX[k][2]; ma = c.rolling(L).mean()
        now = (c > ma).astype(float).where(ma.notna()) * 100
        out = {"name": nm, "line": L, "last": str(c.index[-1].date()), "h": {}}
        dd = F["dd"].values
        for hk in HS:
            if lasts[hk] is None: continue
            p = F["_p_" + hk]; has = p.notna().values
            t = (np.round(((p.ewm(span=5).mean() - 0.40) / 0.30).clip(0, 1) * 10) * 10).where(p.notna())
            dp = pd.Series(G.band_hold(t.values), index=c.index).where(p.notna(), now)       # 깊은 날만 확률 몫 · 그 밖엔 지금 규칙
            o = {}
            for seg, m in (("front", c.index < SPLIT), ("back", c.index >= SPLIT)):
                ix = [i for i in range(0, len(c) - 127, 5) if m[i] and has[i] and dd[i] <= EVAL_DD]
                if len(ix) < 8: o[seg] = {"n": len(ix)}; continue
                a, b, hd = six(c, dp, ix), six(c, now, ix), six(c, pd.Series(100.0, index=c.index), ix)
                o[seg] = {"n": len(ix), "years": len(set(c.index[ix].year)), "dp": a, "now": b, "hold": hd}
                if seg == "back":
                    wins[hk][1] += 1; wins[hk][0] += int(a["avg"] > b["avg"]); wins[hk][2].append(a["dip"] - b["dip"])
            i = len(F) - 1
            pn = None if np.isnan(p.iloc[i]) else round(float(p.iloc[i] * 100))
            ls = lasts[hk]; z = ((F[FE].iloc[[i]].clip(ls["lo"], ls["hi"], axis=1) - ls["mu"]) / ls["sd"]).fillna(0.0).values[0]
            con = sorted(zip(FE, z * ls["w"][1:]), key=lambda x: -x[1])
            o["today"] = {"p": pn, "share_dp": None if np.isnan(dp.iloc[i]) else int(dp.iloc[i]), "share_now": None if np.isnan(now.iloc[i]) else int(now.iloc[i]), "deep": bool(dd[i] <= TRAIN_DD), "dd": round(float(dd[i] * 100), 1),
                          "plus": [R["feat_names"][a] for a, b in con[:3] if b > 0.03], "minus": [R["feat_names"][a] for a, b in con[::-1][:3] if b < -0.03]}
            out["h"][hk] = o
        R["markets"][k] = out
    V = {}
    for hk in HS:
        H_ = R["h"].get(hk) or {}; f, b = H_.get("front") or {}, H_.get("back") or {}
        ok_auc = (f.get("auc") or 0) >= 0.55 and (b.get("auc") or 0) >= 0.55
        ok_sp = (f.get("spread") or -99) >= 10 and (b.get("spread") or -99) >= 10
        w, n, dips = wins[hk]; dd_ = float(np.mean(dips)) if dips else None
        ok_st = n > 0 and w * 2 > n and dd_ is not None and dd_ >= -2
        V[hk] = {"auc": [f.get("auc"), b.get("auc")], "spread": [f.get("spread"), b.get("spread")], "strategy_wins": [w, n], "dip_diff": None if dd_ is None else round(dd_, 1),
                 "ok_auc": bool(ok_auc), "ok_spread": bool(ok_sp), "ok_strategy": bool(ok_st), "pass": bool(ok_auc and ok_sp and ok_st)}
    R["verdict"] = V
    json.dump(R, open("market/lab/k1130_deep.json", "w"), ensure_ascii=False, indent=1)
    print("skip", R["skip"]); print("verdict", json.dumps(V, ensure_ascii=False))
    for hk in HS:
        H_ = R["h"].get(hk) or {}
        print(hk, "front", (H_.get("front") or {}).get("rows"), "back", (H_.get("back") or {}).get("rows"))
    print("today", json.dumps({k: {hk: (v["h"][hk]["today"]["p"], v["h"][hk]["today"]["share_dp"], v["h"][hk]["today"]["share_now"]) for hk in v["h"]} for k, v in R["markets"].items()}, ensure_ascii=False))


if __name__ == "__main__":
    main()
