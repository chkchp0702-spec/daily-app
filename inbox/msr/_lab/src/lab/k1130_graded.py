"""🎚 11/30 사용자 「시장 13곳의 바닥 및 매수 여부… 확률을 좀 더 올려봐 · 가능한 모든 방법 · 0, 50, 100 은 성의 없다」
세밀한 주식 몫(10% 단위)과 시장마다 다른 이익 확률 — 지금 규칙(선 하나 · 0/100)과 맞대어 검증.

무엇을 하나
 ① 재료(전부 그날까지 알 수 있는 것만 · 미국·거시 자료는 하루 늦춰 씀)
    추세: 20·50·100·200일선까지 거리, 50일선 기울기, 50/200 벌어짐 / 흐름: 1·3·6·12개월 수익 / 바닥: 1년 고점 대비 낙폭,
    1년 저점에서 반등 폭, RSI14, 20일 신고가, 저점 뒤 지난 날, 변동성(20일÷250일) / 다른 시장: 13곳 중 50일선 위 비율, S&P500 200일선 거리 /
    거시: VIX, VIX 기간 구조, 하이일드÷국채, 달러, 원/달러, 미 10년 금리 변화, 구리÷금
 ② 확률 모델: 「6개월 뒤 이익」 로지스틱(릿지) — 13곳을 한데 모아 해마다 다시 배움(그 해 이전 자료만 · 6개월 띄움) → 전 기간이 표본 밖 예측
 ③ 몫 만드는 법 6가지를 같은 조건으로 비교
    now  = 지금 규칙(선 하나 위면 100 · 아래면 0)
    lad  = 추세 사다리(선 6개 중 몇 개)        tm   = 사다리 + 흐름 4개
    p    = 확률 모델(40% → 0 · 75% → 100)      mix  = tm 과 p 의 평균      mixv = mix × 변동성 맞춤(목표 20%)
    (now 말고는 10% 단위 · 목표가 20%p 넘게 벌어질 때만 바꿈 · 다음 날 적용 · 바꿀 때 0.1% · 현금 연 2%)
 ④ 채점: 앞(~2014)에서 고르고 뒤(2015~)에서 시험 · 연수익·최대 낙폭·샤프·한 해 바꾼 횟수 ·
    「지금과 비슷한 자리」(1년 고점 −20% 아래)에서 100만원 6개월 · 몫 구간별 실제 이익 본 비율(눈금 맞는지)
미리 정한 채택 기준: 앞 구간 샤프 평균 순위 1등인 방법이, 뒤 구간에서 지금 규칙보다 ① 샤프가 나은 시장이 과반 ② 평균 연수익이 낮지 않고
 ③ 평균 최대 낙폭이 3%p 넘게 나쁘지 않을 때만 「통과」. 아니면 지금 규칙 유지(확률만 참고로 표시).
결과: market/lab/k1130_graded.json
"""
import json, os, datetime as dt
import numpy as np, pandas as pd

IDX = {  # 앱 키: (야후 티커 후보들, 이름, 지금 규칙의 선)
  "kospi": (["^KS11"], "코스피", 50), "kosdaq": (["^KQ11"], "코스닥", 50), "nikkei": (["^N225"], "닛케이225", 50),
  "shanghai": (["000001.SS"], "상해종합", 200), "shenzhen": (["399001.SZ"], "심천성분", 50), "hsi": (["^HSI"], "항셍", 50),
  "hscei": (["^HSCE"], "항셍 H주", 50), "star50": (["000688.SS", "588000.SS"], "과창판50", 50), "chinext": (["399006.SZ", "159915.SZ"], "창업판", 50),
  "hstech": (["^HSTECH", "HSTECH.HK", "3033.HK"], "항셍테크", 50), "sox": (["^SOX"], "미국 반도체", 50), "sp500": (["^GSPC"], "S&P500", 200), "nasdaq": (["^NDX"], "나스닥100", 200),
}
MAC = {"vix": ["^VIX"], "vix3m": ["^VIX3M"], "hyg": ["HYG"], "ief": ["IEF"], "dxy": ["DX-Y.NYB"], "krw": ["KRW=X"], "tnx": ["^TNX"], "cu": ["HG=F"], "au": ["GC=F"]}
CASH = 0.02 / 252; FEE = 0.001; H = 126; SPLIT = "2015-01-01"
FN = {"d20": "20일선까지 거리", "d50": "50일선까지 거리", "d100": "100일선까지 거리", "d200": "200일선까지 거리", "sl50": "50일선 기울기", "gc": "50일선·200일선 벌어짐",
      "m1": "최근 1개월 흐름", "m3": "최근 3개월 흐름", "m6": "최근 6개월 흐름", "m12": "최근 12개월 흐름", "dd": "1년 고점 대비 낙폭", "up": "1년 저점에서 반등 폭",
      "rsi": "RSI(과매도·과열)", "new20": "20일 신고가", "dsl": "저점 뒤 지난 날", "vr": "변동성(최근÷1년)", "ddb": "선 아래에서의 낙폭 깊이",
      "g_br": "다른 시장들 50일선 위 비율", "g_sp": "S&P500 200일선 거리", "g_vix": "VIX(공포)", "g_ts": "VIX 기간 구조", "g_hy": "하이일드÷국채(신용)",
      "g_dx": "달러 3개월", "g_kr": "원/달러 3개월", "g_tn": "미 10년 금리 3개월 변화", "g_cg": "구리÷금 3개월"}
FEATS = list(FN)
RECIPES = ["now", "lad", "tm", "p", "mix", "mixv"]
RN = {"now": "지금 규칙(선 하나)", "lad": "추세 사다리", "tm": "사다리+흐름", "p": "확률 모델", "mix": "사다리·흐름 + 확률", "mixv": "사다리·흐름 + 확률 + 변동성 맞춤"}


def fetch(tks):
    import yfinance as yf
    last = "no data"
    for tk in tks:
        for kw in ({"start": "1985-01-01"}, {"period": "max"}, {"period": "10y"}, {"period": "5y"}):
            try:
                d = yf.download(tk, auto_adjust=False, progress=False, **kw)
                if d is None or not len(d): continue
                s = d["Close"] if "Close" in d else d.iloc[:, 0]
                if isinstance(s, pd.DataFrame): s = s.iloc[:, 0]
                s = s.dropna(); s = s[s > 0]
                s.index = pd.to_datetime(s.index).tz_localize(None) if getattr(s.index, "tz", None) is not None else pd.to_datetime(s.index)
                s = s[~s.index.duplicated(keep="last")].sort_index()
                if len(s) >= 400: return s, tk
                last = "%s %d일" % (tk, len(s))
            except Exception as e:
                last = "%s %s" % (tk, str(e)[:60])
    raise RuntimeError(last)


def rsi(c, n=14):
    d = c.diff(); u = d.clip(lower=0).ewm(alpha=1 / n, adjust=False).mean(); v = (-d.clip(upper=0)).ewm(alpha=1 / n, adjust=False).mean()
    return 100 - 100 / (1 + u / v.replace(0, np.nan))


def lag_to(s, idx, n=1):
    """다른 달력의 자료를 하루 늦춰(그 자료의 전 거래일 값) 내 날짜에 맞춤"""
    if s is None: return pd.Series(np.nan, index=idx)
    x = s.shift(n)
    return x.reindex(x.index.union(idx)).ffill().reindex(idx)


def features(c, PX, M, key):
    idx = c.index; F = pd.DataFrame(index=idx)
    ma = {n: c.rolling(n).mean() for n in (20, 50, 100, 200)}
    for n in (20, 50, 100, 200): F["d%d" % n] = c / ma[n] - 1
    F["sl50"] = ma[50] / ma[50].shift(20) - 1; F["gc"] = ma[50] / ma[200] - 1
    for k, n in (("m1", 21), ("m3", 63), ("m6", 126), ("m12", 252)): F[k] = c / c.shift(n) - 1
    hi = c.rolling(252, min_periods=120).max(); lo = c.rolling(252, min_periods=120).min()
    F["dd"] = c / hi - 1; F["up"] = c / lo - 1; F["rsi"] = rsi(c) / 100 - 0.5
    F["new20"] = (c >= c.rolling(20).max()).astype(float)
    pos = pd.Series(np.arange(len(c)), index=idx)
    lowpos = c.rolling(252, min_periods=120).apply(lambda a: len(a) - 1 - int(np.argmin(a)), raw=True)
    F["dsl"] = lowpos / 252.0
    r = c.pct_change(); v20 = r.rolling(20).std(); v250 = r.rolling(250, min_periods=120).std()
    F["vr"] = v20 / v250 - 1
    F["ddb"] = F["dd"].where(F["d50"] < 0, 0.0)
    # 다른 시장들 (하루 늦춤)
    ab = []
    for k2, s2 in PX.items():
        if k2 == key: continue
        ab.append(lag_to((s2 > s2.rolling(50).mean()).astype(float).where(s2.rolling(50).mean().notna()), idx))
    F["g_br"] = pd.concat(ab, axis=1).mean(axis=1) - 0.5 if ab else np.nan
    sp = PX.get("sp500")
    F["g_sp"] = lag_to(sp / sp.rolling(200).mean() - 1, idx) if sp is not None else np.nan
    g = lambda k: M.get(k)
    F["g_vix"] = lag_to(np.log(g("vix")), idx) - np.log(20) if g("vix") is not None else np.nan
    if g("vix") is not None and g("vix3m") is not None:
        a, b = g("vix").align(g("vix3m"), join="inner"); F["g_ts"] = lag_to(a / b - 1, idx)
    else: F["g_ts"] = np.nan
    if g("hyg") is not None and g("ief") is not None:
        a, b = g("hyg").align(g("ief"), join="inner"); q = a / b; F["g_hy"] = lag_to(q / q.rolling(50).mean() - 1, idx)
    else: F["g_hy"] = np.nan
    F["g_dx"] = lag_to(g("dxy") / g("dxy").shift(63) - 1, idx) if g("dxy") is not None else np.nan
    F["g_kr"] = lag_to(g("krw") / g("krw").shift(63) - 1, idx) if g("krw") is not None else np.nan
    F["g_tn"] = lag_to((g("tnx") - g("tnx").shift(63)) / 10.0, idx) if g("tnx") is not None else np.nan
    if g("cu") is not None and g("au") is not None:
        a, b = g("cu").align(g("au"), join="inner"); q = a / b; F["g_cg"] = lag_to(q / q.shift(63) - 1, idx)
    else: F["g_cg"] = np.nan
    F = F[FEATS]
    core = ["d200", "m12", "dd", "vr"]
    F["_ok"] = F[core].notna().all(axis=1)
    F["_fwd"] = c.shift(-H) / c - 1
    F["_lad"] = (((c > ma[20]).astype(float) + (c > ma[50]) + (c > ma[100]) + (c > ma[200]) + (ma[50] > ma[200]) + (ma[50] > ma[50].shift(20))) / 6.0).where(ma[200].notna())
    mm = sum((F[k] > 0).astype(float) for k in ("m1", "m3", "m6", "m12"))
    F["_tm"] = ((F["_lad"] * 6 + mm) / 10.0).where(F["m12"].notna())
    F["_vol"] = v20 * np.sqrt(252)
    return F


def fit_logit(X, y, lam=5.0, it=40):
    n, k = X.shape; Xb = np.c_[np.ones(n), X]; w = np.zeros(k + 1)
    R = np.eye(k + 1) * lam; R[0, 0] = 0
    for _ in range(it):
        z = np.clip(Xb @ w, -30, 30); p = 1 / (1 + np.exp(-z)); W = np.clip(p * (1 - p), 1e-6, None)
        g = Xb.T @ (p - y) + R @ w; Hs = (Xb * W[:, None]).T @ Xb + R
        st = np.linalg.solve(Hs, g); w = w - st
        if np.abs(st).max() < 1e-7: break
    return w


def walk(ALL):
    """ALL: {key: F} → 각 F 에 _p(표본 밖 확률) · 마지막 모델(오늘 설명용)"""
    rows = []
    for k, F in ALL.items():
        d = F[F["_ok"]].copy(); d["_k"] = k; rows.append(d)
    P = pd.concat(rows).sort_index()
    years = sorted(set(P.index.year)); last = None
    for k in ALL: ALL[k]["_p"] = np.nan
    for y in years:
        cut = pd.Timestamp(y, 1, 1) - pd.Timedelta(days=190)            # 6개월 띄움(답을 아는 날까지만)
        tr = P[(P.index <= cut) & P["_fwd"].notna()]
        if len(tr) < 4000 or tr.index.year.nunique() < 6: continue
        tr = tr.iloc[::5]
        Xr = tr[FEATS]; lo = Xr.quantile(0.01); hi_ = Xr.quantile(0.99)
        Xc = Xr.clip(lo, hi_, axis=1); mu = Xc.mean(); sd = Xc.std().replace(0, 1).fillna(1)
        Z = ((Xc - mu) / sd).fillna(0.0).values; yv = (tr["_fwd"] > 0).astype(float).values
        w = fit_logit(Z, yv)
        last = {"w": w, "lo": lo, "hi": hi_, "mu": mu, "sd": sd, "year": y, "n": int(len(tr)), "base": float(yv.mean())}
        for k, F in ALL.items():
            m = (F.index.year == y) & F["_ok"]
            if not m.any(): continue
            Zt = ((F.loc[m, FEATS].clip(lo, hi_, axis=1) - mu) / sd).fillna(0.0).values
            F.loc[m, "_p"] = 1 / (1 + np.exp(-np.clip(np.c_[np.ones(len(Zt)), Zt] @ w, -30, 30)))
    return last


def band_hold(t, band=20):
    """목표 몫 t(0~100, 10 단위) → 20%p 넘게 벌어질 때만 따라감"""
    out = np.empty(len(t)); h = np.nan
    for i, v in enumerate(t):
        if np.isnan(v): out[i] = h; continue
        if np.isnan(h) or abs(v - h) >= band or v in (0.0, 100.0) and v != h and abs(v - h) >= 10: h = v
        out[i] = h
    return out


def shares(F, c, L):
    r10 = lambda x: (np.round(x * 10) * 10)
    p_s = (F["_p"].ewm(span=5).mean() - 0.40) / 0.35
    S = pd.DataFrame(index=F.index)
    ma = c.rolling(L).mean()
    S["now"] = (c > ma).astype(float).where(ma.notna()) * 100
    tg = {"lad": F["_lad"], "tm": F["_tm"], "p": p_s.clip(0, 1), "mix": (F["_tm"] + p_s.clip(0, 1)) / 2}
    tg["mixv"] = tg["mix"] * (0.20 / F["_vol"]).clip(upper=1.0)
    for k, v in tg.items():
        t = r10(v.clip(0, 1)).where(v.notna())
        S[k] = band_hold(t.values); S["_t_" + k] = t
    return S


def perf(c, s, m):
    """몫 s(0~100 · 그날 종가 판단 → 다음 날) 구간 m 성과"""
    r = c.pct_change().fillna(0).values; w = (s.shift(1) / 100.0).values
    ok = m & ~np.isnan(w)
    if ok.sum() < 250: return None
    tn = np.abs(np.diff(np.r_[w[0], w])); tn[np.isnan(tn)] = 0
    d = w * r + (1 - w) * CASH - tn * FEE; d = d[ok]
    eq = np.cumprod(1 + d); yrs = len(d) / 252
    sw = float((tn[ok] > 0.001).sum() / yrs)
    return {"cagr": round((eq[-1] ** (1 / yrs) - 1) * 100, 2), "mdd": round(float((eq / np.maximum.accumulate(eq) - 1).min() * 100), 1),
            "sharpe": round(float(d.mean() / d.std() * np.sqrt(252)) if d.std() > 0 else 0, 2), "sw": round(sw, 1), "avg_share": round(float(np.nanmean(w[ok]) * 100))}


def regime6(c, S, F, m, th=-0.20):
    """1년 고점 −20% 아래였던 날(5거래일마다)에 100만원 · 6개월: 몫대로 따라간 결과"""
    r = c.pct_change().fillna(0).values; dd = F["dd"].values; out = {}
    ix = [i for i in range(0, len(c) - H, 5) if m[i] and not np.isnan(dd[i]) and dd[i] <= th]
    if len(ix) < 8: return {"n": len(ix)}
    for k in RECIPES + ["hold"]:
        w = np.ones(len(c)) if k == "hold" else (S[k].shift(1) / 100.0).values
        tn = np.abs(np.diff(np.r_[w[0], w])); tn[np.isnan(tn)] = 0
        d = np.where(np.isnan(w), CASH, w * r + (1 - w) * CASH - tn * FEE); lg = np.cumsum(np.log1p(d))
        fin, dip = [], []
        for i in ix:
            p = np.exp(lg[i + 1:i + H + 1] - lg[i]) - 1; fin.append(p[-1]); dip.append(min(0.0, p.min()))
        fin = np.array(fin) * 100; dip = np.array(dip) * 100
        out[k] = {"up": round(float((fin > 0).mean() * 100)), "avg": round(float(fin.mean()), 1), "dip": round(float(dip.mean()), 1), "p10": round(float(np.percentile(fin, 10)), 1)}
    out["n"] = len(ix); out["years"] = len(set(c.index[ix].year))
    return out


def auc(p, y):
    o = np.argsort(p); r = np.empty(len(p)); r[o] = np.arange(1, len(p) + 1)
    n1 = y.sum(); n0 = len(y) - n1
    return float((r[y == 1].sum() - n1 * (n1 + 1) / 2) / (n1 * n0)) if n1 and n0 else None


def main():
    os.makedirs("market/lab", exist_ok=True)
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "h": H, "split": SPLIT, "recipes": RN, "feat_names": FN,
         "how": "13곳을 한데 모아 해마다 다시 배운 표본 밖 확률(6개월 뒤 이익) · 몫은 10% 단위·20%p 띠 · 다음 날 적용 · 0.1% · 현금 연 2%", "markets": {}, "skip": {}, "src": {}}
    PX, M = {}, {}
    for k, (tks, nm, L) in IDX.items():
        try: PX[k], R["src"][k] = fetch(tks)
        except Exception as e: R["skip"][k] = str(e)[:120]
    for k, tks in MAC.items():
        try: M[k], _ = fetch(tks)
        except Exception as e: R["skip"]["거시 " + k] = str(e)[:80]
    ALL = {k: features(c, PX, M, k) for k, c in PX.items()}
    last = walk(ALL)
    if last is None: R["skip"]["model"] = "배울 자료 부족"; json.dump(R, open("market/lab/k1130_graded.json", "w"), ensure_ascii=False); print(R["skip"]); return
    # ── 확률 모델 채점(표본 밖 전부 · 5거래일마다)
    pp, yy, dd_, kk, dts = [], [], [], [], []
    for k, F in ALL.items():
        d = F[F["_p"].notna() & F["_fwd"].notna()].iloc[::5]
        pp += list(d["_p"]); yy += list((d["_fwd"] > 0).astype(int)); dd_ += list(d["dd"]); kk += [k] * len(d); dts += list(d.index)
    pp, yy, dd_ = np.array(pp), np.array(yy), np.array(dd_); dts = pd.DatetimeIndex(dts)
    def cal(mask):
        if mask.sum() < 200: return None
        p, y = pp[mask], yy[mask]; edges = [0, .4, .5, .55, .6, .65, .7, .75, 1.01]; rows = []
        for a, b in zip(edges[:-1], edges[1:]):
            m = (p >= a) & (p < b)
            if m.sum() >= 30: rows.append({"p": "%d~%d" % (a * 100, min(100, b * 100)), "n": int(m.sum()), "said": round(float(p[m].mean() * 100)), "real": round(float(y[m].mean() * 100))})
        base = float(y.mean())
        return {"n": int(mask.sum()), "base": round(base * 100), "auc": round(auc(p, y), 3), "brier": round(float(((p - y) ** 2).mean()), 4), "brier_base": round(base * (1 - base), 4), "rows": rows}
    back = dts >= SPLIT
    R["model"] = {"last_fit": last["year"], "train_n": last["n"], "all": cal(np.ones(len(pp), bool)), "front": cal(~back), "back": cal(back),
                  "deep_all": cal(dd_ <= -0.20), "deep_back": cal(back & (dd_ <= -0.20)),
                  "weights": {f: round(float(w), 3) for f, w in sorted(zip(FEATS, last["w"][1:]), key=lambda x: -abs(x[1]))}}
    # ── 몫 방법 비교
    agg = {seg: {k: {"sharpe": [], "cagr": [], "mdd": [], "sw": []} for k in RECIPES + ["hold"]} for seg in ("front", "back")}
    for k, F in ALL.items():
        c = PX[k]; nm, L = IDX[k][1], IDX[k][2]; S = shares(F, c, L)
        has = F["_p"].notna().values
        segs = {"front": has & (c.index < SPLIT), "back": has & (c.index >= SPLIT)}
        out = {"name": nm, "line": L, "first": str(c.index[0].date()), "last": str(c.index[-1].date()), "perf": {}, "deep": {}}
        hold = pd.Series(100.0, index=c.index)
        for seg, m in segs.items():
            out["perf"][seg] = {}
            for rk in RECIPES + ["hold"]:
                pf = perf(c, hold if rk == "hold" else S[rk], m)
                if pf:
                    out["perf"][seg][rk] = pf
                    for q in ("sharpe", "cagr", "mdd", "sw"): agg[seg][rk][q].append((k, pf[q]))
            out["deep"][seg] = regime6(c, S, F, m)
        # 몫 구간별 실제 이익 본 비율(뒤 구간 · mix)
        out["bucket"] = {}
        for rk in ("mix", "p", "tm"):
            b = []
            dfb = pd.DataFrame({"s": S[rk], "f": F["_fwd"]})[segs["back"]].dropna().iloc[::5]
            for a, z in ((0, 20), (30, 40), (50, 60), (70, 80), (90, 100)):
                mm = (dfb["s"] >= a) & (dfb["s"] <= z)
                if mm.sum() >= 10: b.append({"s": "%d~%d" % (a, z), "n": int(mm.sum()), "up": round(float((dfb["f"][mm] > 0).mean() * 100)), "avg": round(float(dfb["f"][mm].mean() * 100), 1)})
            out["bucket"][rk] = b
        # 오늘
        i = len(F) - 1; f = F.iloc[i]
        z = ((F[FEATS].iloc[[i]].clip(last["lo"], last["hi"], axis=1) - last["mu"]) / last["sd"]).fillna(0.0).values[0]
        con = sorted(zip(FEATS, z * last["w"][1:]), key=lambda x: -x[1])
        pnow = float(1 / (1 + np.exp(-(last["w"][0] + (z * last["w"][1:]).sum()))))
        out["today"] = {"date": str(F.index[i].date()), "close": round(float(c.iloc[i]), 2), "p": round(pnow * 100), "p_smooth": None if np.isnan(F["_p"].ewm(span=5).mean().iloc[i]) else round(float(F["_p"].ewm(span=5).mean().iloc[i] * 100)),
                        "share": {rk: (None if np.isnan(S[rk].iloc[i]) else int(S[rk].iloc[i])) for rk in RECIPES},
                        "target": {rk: (None if np.isnan(S["_t_" + rk].iloc[i]) else int(S["_t_" + rk].iloc[i])) for rk in RECIPES if rk != "now"},
                        "lad": None if np.isnan(f["_lad"]) else round(float(f["_lad"] * 6)), "tm": None if np.isnan(f["_tm"]) else round(float(f["_tm"] * 10)),
                        "dd": round(float(f["dd"] * 100), 1), "vol": None if np.isnan(f["_vol"]) else round(float(f["_vol"] * 100)),
                        "plus": [{"k": a, "n": FN[a], "v": round(float(b), 2)} for a, b in con[:3] if b > 0.02],
                        "minus": [{"k": a, "n": FN[a], "v": round(float(b), 2)} for a, b in con[::-1][:3] if b < -0.02]}
        R["markets"][k] = out
    # ── 앞에서 고르고 뒤에서 판정
    def ranks(seg):
        rk = {k: [] for k in RECIPES}
        mk = set(x[0] for x in agg[seg]["now"]["sharpe"])
        for m in mk:
            v = {k: dict(agg[seg][k]["sharpe"]).get(m) for k in RECIPES}
            if any(x is None for x in v.values()): continue
            o = sorted(RECIPES, key=lambda k: -v[k])
            for i, k in enumerate(o): rk[k].append(i + 1)
        return {k: (round(float(np.mean(v)), 2) if v else None) for k, v in rk.items()}
    summ = {}
    for seg in ("front", "back"):
        summ[seg] = {k: {q: (round(float(np.mean([x[1] for x in agg[seg][k][q]])), 2) if agg[seg][k][q] else None) for q in ("sharpe", "cagr", "mdd", "sw")} for k in RECIPES + ["hold"]}
        summ[seg]["rank"] = ranks(seg); summ[seg]["n_markets"] = len(agg[seg]["now"]["sharpe"])
    cand = [k for k in RECIPES if k != "now" and summ["front"]["rank"].get(k) is not None]
    pick = min(cand, key=lambda k: summ["front"]["rank"][k]) if cand else None
    verdict = {"pick_front": pick}
    if pick:
        nb = dict(agg["back"]["now"]["sharpe"]); pb = dict(agg["back"][pick]["sharpe"]); mk = [m for m in nb if m in pb]
        wins = sum(1 for m in mk if pb[m] > nb[m])
        a, b = summ["back"][pick], summ["back"]["now"]
        verdict.update({"back_sharpe_wins": wins, "back_n": len(mk), "back_cagr": [a["cagr"], b["cagr"]], "back_mdd": [a["mdd"], b["mdd"]], "back_sw": [a["sw"], b["sw"]],
                        "pass": bool(wins * 2 > len(mk) and a["cagr"] >= b["cagr"] and a["mdd"] >= b["mdd"] - 3)})
        verdict["each_back"] = {k: {"wins": sum(1 for m in mk if dict(agg["back"][k]["sharpe"]).get(m, -9) > nb[m]), "cagr": summ["back"][k]["cagr"], "mdd": summ["back"][k]["mdd"], "sharpe": summ["back"][k]["sharpe"], "sw": summ["back"][k]["sw"]} for k in RECIPES + ["hold"]}
    R["summary"] = summ; R["verdict"] = verdict
    json.dump(R, open("market/lab/k1130_graded.json", "w"), ensure_ascii=False, indent=1)
    print("skip", R["skip"]); print("model", json.dumps({k: (v and {q: v[q] for q in ("n", "base", "auc", "brier", "brier_base")}) for k, v in R["model"].items() if k in ("all", "front", "back", "deep_all", "deep_back")}))
    print("verdict", json.dumps(verdict, ensure_ascii=False))
    print("today", json.dumps({k: (v["today"]["p"], v["today"]["share"]) for k, v in R["markets"].items()}, ensure_ascii=False))


if __name__ == "__main__":
    main()
