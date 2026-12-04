"""🧭 12/3 방향 맞히기 2차 — 「급등 후 급락」 장끼리만 (사용자 12/3 15:34 「모든 장에 똑같은 조건이 아니라 지금 장과 같은 분위기 · 지금 코스피는 급등 후 급락 · 백테스트를 같은 것들과 해야지」 · 「세 개 다 하고」)

닮은 장 정의 (결과 보기 전에 정함 · 안 바꿈)
 · 1년 고점이 최근 250거래일 안 + 그 고점이 「2년 전보다 +60%↑ 또는 1년 전보다 +40%↑」(급등) + 지금 1년 고점 −25% 아래(급락)
 · 지금 코스피: 고점 9,114(6/22) · 저점 4,698 · 12/3 5,488(−40%) → 해당
 · 이 장들이 과거 어느 사건이었는지 시장·고점 날짜로 다 적음(눈으로 확인용)

A. 심리·주변 9칸(1차 g1~g9) + 한국 수급 4칸을 이 장들에서만 다시 채점
 k1 외국인 돌아옴 : 외국인 20일 순매수 1년 하위 20% 를 10일 안에 찍은 뒤 5일 순매수 > 0
 k2 연기금 받침   : 연기금 20일 순매수 1년 상위 20%
 k3 개인 투매     : 개인 20일 순매수 1년 하위 20%(개인이 크게 팖)
 k4 VKOSPI 정점 통과 : VKOSPI 60일 최고가 1년 상위 10% 뒤 그 최고의 75% 아래 (지수 번호를 이름으로 찾음 · 못 찾으면 칸 없음)
 · pykrx 가 없으면 이 스크립트가 서버에 직접 설치해 봄(pip --user) · 실패하면 한국 칸 없이 진행
 통과(칸마다 · 닮은 장): 독립 사건(28일 묶음) 12↑ · 20일·60일 이익 비율 켜짐−꺼짐 ≥ +10%p(전체) · 앞(~2014)·뒤(2015~) 둘 다 같은 방향(+) · 60일 저점 재이탈이 켜짐 쪽 낮음
 몫 규칙: 닮은 장 + 선 아래에서 「통과 칸 1개↑ 또는 점수 50%↑」면 절반 먼저(60일 저점 −3% 깨면 현금) vs 지금 규칙 → 100만원 60일 평균 앞·뒤 둘 다 낫고 도중 손실 평균 2만원 넘게 안 나쁘면 통과

B. 이번 주 방향(5일) — 코스피·코스닥 · 닮은 장 날만
 d1 밤사이 EWY 앞섬 : EWY 그날 수익 − (지수 수익 − 원/달러 수익) > +1%   d2 S&P500 5일 +2%↑   d3 VIX 5일 −15%↓
 d4 원화 5일 +1%↑ 강세   d5 미국 반도체 5일 +4%↑
 결과: 다음 날 시가 → 5거래일 뒤 종가가 올랐나 (밤사이 값이 시가에 반영된 뒤부터 셈 · 실제로 살 수 있는 값)
 통과: 켜진 날 30↑ · 오른 비율 켜짐−꺼짐 ≥ +8%p 앞·뒤 둘 다
결과: market/lab/k1203_alike2.json · 과거 결과일 뿐 앞날 보장 아님 · 매수·매도 추천 아님
"""
import json, os, sys, signal, subprocess, datetime as dt
import numpy as np, pandas as pd

OUT = "market/lab/k1203_alike2.json"
SPLIT = pd.Timestamp("2015-01-01"); FEE = 0.001; CASH = 0.02 / 252; H1, H2 = 20, 60
IDX = {
  "kospi": (["^KS11"], "코스피", 50), "kosdaq": (["^KQ11"], "코스닥", 50), "nikkei": (["^N225"], "닛케이225", 50),
  "shanghai": (["000001.SS"], "상해종합", 200), "shenzhen": (["399001.SZ"], "심천성분", 50),
  "star50": (["000688.SS", "588000.SS"], "과창판50", 50), "chinext": (["399006.SZ", "159915.SZ"], "창업판", 50),
  "hsi": (["^HSI"], "항셍", 50), "hscei": (["^HSCE"], "항셍 H주", 50), "hstech": (["^HSTECH", "3033.HK"], "항셍테크", 50),
  "sox": (["^SOX"], "미국 반도체", 50), "sp500": (["^GSPC"], "S&P500", 200), "nasdaq": (["^NDX"], "나스닥100", 200),
  "twii": (["^TWII"], "대만 가권(참고)", 50), "ixic": (["^IXIC"], "나스닥 종합(참고)", 200),
}
MAC = {"vix": ["^VIX"], "vix3m": ["^VIX3M", "^VXV"], "hyg": ["HYG"], "ief": ["IEF"], "dxy": ["DX-Y.NYB", "UUP"],
       "cu": ["HG=F"], "au": ["GC=F"], "ewy": ["EWY"], "krw": ["KRW=X"]}
SIG = {"g1": "공포 정점 통과(VIX)", "g2": "공포 구조 정상화", "g3": "회사채 진정", "g4": "달러 꺾임", "g5": "미국 반도체 먼저",
       "g6": "구리÷금 상승", "g7": "13곳이 같이 돎", "g8": "바닥 급반등(+10%)", "g9": "흔들림 정점 통과",
       "k1": "외국인 돌아옴", "k2": "연기금 받침", "k3": "개인 투매", "k4": "VKOSPI 정점 통과"}
DSIG = {"d1": "밤사이 EWY 앞섬", "d2": "S&P500 5일 +2%", "d3": "VIX 5일 −15%", "d4": "원화 5일 강세", "d5": "미 반도체 5일 +4%"}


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


def krx():
    """외국인·연기금·개인 일별 순매수(억원) · VKOSPI — pykrx (없으면 설치 시도)"""
    info = {}
    # 12/4 오라클 「한국 수급 자료 받기」(ops/krxflow_install.sh)가 서버 저장소에 올린 CSV 를 먼저 씀 (실험 칸은 비밀 값을 못 보니 pykrx 로그인 불가)
    if os.path.exists("market/kr_flow_hist.csv"):
        try:
            d = pd.read_csv("market/kr_flow_hist.csv", parse_dates=["date"]); out = {}
            for mk in ("kospi", "kosdaq"):
                x = d[d.mk == mk].set_index("date").sort_index()
                if len(x): out[mk] = {"frg": x["frg"], "pen": x["pen"], "ind": x["ind"]}; info[mk] = {"first": str(x.index[0].date()), "last": str(x.index[-1].date()), "src": "csv"}
            vk = None
            if os.path.exists("market/vkospi_hist.csv"):
                v = pd.read_csv("market/vkospi_hist.csv", parse_dates=["date"]).set_index("date")["close"].sort_index(); vk = v[v > 0]
                info["vkospi"] = ["csv", str(vk.index[0].date()), len(vk)]
            if out: return out, vk, info
        except Exception as e:
            info["csv_err"] = str(e)[:100]
    try:
        import pykrx  # noqa
    except Exception:
        # 12/3 17:36 서버 venv 는 쓰기 금지(Permission denied) · --user 도 막힘 → 쓸 수 있는 폴더(--target)에 받아 sys.path 맨 뒤에 붙임
        tgt = "/tmp/msrlab_pylib"   # market/lab 아래 두면 앱 저장소로 복사됨 → /tmp
        try:
            os.makedirs(tgt, exist_ok=True)
            r = subprocess.run([sys.executable, "-m", "pip", "install", "-q", "--target", tgt, "pykrx"], capture_output=True, text=True, timeout=300)
            info["pip"] = (r.returncode, (r.stderr or "")[-300:])
            if tgt not in sys.path: sys.path.append(tgt)
            import importlib; importlib.invalidate_caches()
        except Exception as e:
            info["pip"] = str(e)[:150]
    try:
        from pykrx import stock
    except Exception as e:
        info["err"] = "pykrx 못 씀 " + str(e)[:80]; return {}, None, info
    import time
    t0 = time.time(); out = {}
    for mk, nm in (("kospi", "KOSPI"), ("kosdaq", "KOSDAQ")):
        parts = []
        for y in range(1999, dt.date.today().year + 1):
            if time.time() - t0 > 300: info["cut"] = "5분 넘어 %d년에서 멈춤" % y; break
            try:
                d = stock.get_market_trading_value_by_date("%d0101" % y, "%d1231" % y, nm, detail=True)
                if d is not None and len(d): parts.append(d)
            except Exception as e:
                info.setdefault("errs", []).append("%s %d %s" % (nm, y, str(e)[:60]))
        if not parts: continue
        d = pd.concat(parts); d.index = pd.to_datetime(d.index); d = d[~d.index.duplicated(keep="last")].sort_index()
        col = lambda *ks: next((c for c in d.columns if any(k in str(c) for k in ks)), None)
        out[mk] = {n: (d[c] / 1e8 if c is not None else None) for n, c in (("frg", col("외국인")), ("pen", col("연기금")), ("ind", col("개인")))}
        info[mk] = {"first": str(d.index[0].date()), "last": str(d.index[-1].date()), "cols": [str(c) for c in d.columns][:14]}
    vk = None
    try:
        for mkt in ("KOSPI", "테마"):
            try:
                for t in stock.get_index_ticker_list(market=mkt):
                    nmx = stock.get_index_ticker_name(t)
                    if "변동성" in nmx:
                        parts = []
                        for y in range(2003, dt.date.today().year + 1):
                            try:
                                x = stock.get_index_ohlcv("%d0101" % y, "%d1231" % y, t)
                                if x is not None and len(x): parts.append(x)
                            except Exception:
                                pass
                        if parts:
                            x = pd.concat(parts); x.index = pd.to_datetime(x.index)
                            vk = x[x.columns[3]].astype(float); vk = vk[vk > 0]; info["vkospi"] = [t, nmx, str(vk.index[0].date()), len(vk)]
                        break
            except Exception:
                pass
            if vk is not None: break
    except Exception as e:
        info["vk_err"] = str(e)[:80]
    return out, vk, info


def pr(s, n=250):
    return s.rolling(n, min_periods=120).apply(lambda a: (a[:-1] < a[-1]).mean(), raw=True)


def main():
    signal.signal(signal.SIGALRM, lambda *a: (_ for _ in ()).throw(TimeoutError("15분 넘음")))
    signal.alarm(880)
    os.makedirs("market/lab", exist_ok=True)
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "sig": SIG, "dsig": DSIG, "skip": {}}
    KF, VK, R["krx"] = krx()
    M = {}
    for k, t in MAC.items():
        c, _ = dl(t)
        if c is None: R["skip"]["거시 " + k] = "없음"
        else: M[k] = c
    PX, OP = {}, {}
    for k, (t, nm, L) in IDX.items():
        d, tk = dl(t, ohlc=True)
        if d is None: R["skip"][k] = "없음"; continue
        PX[k] = d["Close"]; OP[k] = d["Open"].where(d["Open"] > 0)
    core = [k for k in PX if k not in ("twii", "ixic")]
    above = pd.DataFrame({k: (PX[k] > PX[k].rolling(20).mean()).astype(float).where(PX[k].rolling(20).mean().notna()) for k in core}).sort_index().ffill(limit=3)
    nab = above.sum(axis=1).where(above.notna().sum(axis=1) >= 6)
    g7 = ((nab >= 7) & (nab - nab.shift(10) >= 4)).astype(float).where(nab.notna() & nab.shift(10).notna())

    def on_idx(s, idx):  # 다른 달력의 값 → 이 시장 날짜(최근 3일 안 값)
        s = s.dropna(); return s.reindex(s.index.union(idx)).sort_index().ffill(limit=3).reindex(idx)

    pool, trades, dpool, today, cases = [], [], [], {}, []
    for k, c in PX.items():
        L = IDX[k][2]; idx = c.index; ma = c.rolling(L).mean(); hi = c.rolling(252, min_periods=120).max(); lo60 = c.rolling(60).min()
        F = pd.DataFrame(index=idx)
        if "vix" in M:
            v = M["vix"]; F["g1"] = on_idx(((v.rolling(60).max() >= 30) & (v <= 0.7 * v.rolling(60).max())).astype(float), idx)
            if "vix3m" in M:
                ts = (v / M["vix3m"]).dropna(); F["g2"] = on_idx(((ts < 0.95) & (ts.rolling(20).max() >= 1.0)).astype(float), idx)
        if "hyg" in M and "ief" in M:
            r = (M["hyg"] / M["ief"]).dropna(); F["g3"] = on_idx(((r > r.rolling(20).mean()) & (r > r.shift(5))).astype(float).where(r.rolling(20).mean().notna()), idx)
        if "dxy" in M:
            x = M["dxy"]; F["g4"] = on_idx(((x < x.rolling(20).mean()) & (x < x.shift(5))).astype(float).where(x.rolling(20).mean().notna()), idx)
        if "sox" in PX and k != "sox":
            s = on_idx(PX["sox"], idx); F["g5"] = ((s > s.rolling(20).mean()) & (s / s.shift(20) > c / c.shift(20))).astype(float).where(s.rolling(20).mean().notna())
        if "cu" in M and "au" in M:
            r = (M["cu"] / M["au"]).dropna(); F["g6"] = on_idx((r > r.shift(20)).astype(float).where(r.shift(20).notna()), idx)
        F["g7"] = on_idx(g7, idx)
        F["g8"] = ((c / c.rolling(10).min() - 1 >= 0.10) & (c.rolling(10).min() <= lo60 * 1.01)).astype(float).where(lo60.notna())
        rv = c.pct_change().rolling(20).std() * np.sqrt(252); rvmax = rv.rolling(60).max(); top = rv.rolling(252, min_periods=120).quantile(0.9)
        F["g9"] = ((rvmax >= top) & (rv <= 0.75 * rvmax)).astype(float).where(top.notna())
        if k in KF:
            fl = KF[k]
            if fl.get("frg") is not None:
                f20 = fl["frg"].rolling(20).sum(); low = (pr(f20) <= 0.2).astype(float).rolling(10).max(); f5 = fl["frg"].rolling(5).sum()
                F["k1"] = on_idx(((low > 0) & (f5 > 0)).astype(float).where(pr(f20).notna()), idx)
            if fl.get("pen") is not None:
                p20 = fl["pen"].rolling(20).sum(); q = pr(p20); F["k2"] = on_idx((q >= 0.8).astype(float).where(q.notna()), idx)
            if fl.get("ind") is not None:
                i20 = fl["ind"].rolling(20).sum(); q = pr(i20); F["k3"] = on_idx((q <= 0.2).astype(float).where(q.notna()), idx)
            if VK is not None:
                vm = VK.rolling(60).max(); tq = VK.rolling(252, min_periods=120).quantile(0.9)
                F["k4"] = on_idx(((vm >= tq) & (VK <= 0.75 * vm)).astype(float).where(tq.notna()), idx)
        for g in SIG:
            if g not in F: F[g] = np.nan
        have = F[list(SIG)].notna().sum(axis=1); F["score"] = F[list(SIG)].sum(axis=1) / have.replace(0, np.nan); F["have"] = have
        # 급등 후 급락
        cv = c.values; n = len(c); hip = c.rolling(252, min_periods=120).apply(lambda a: len(a) - 1 - int(np.argmax(a)), raw=True).fillna(-1).astype(int).values
        run2 = np.full(n, np.nan); run1 = np.full(n, np.nan); pk = [None] * n
        for i in range(n):
            if hip[i] < 0: continue
            j = i - hip[i]; pk[i] = j
            if j - 504 >= 0: run2[i] = cv[j] / cv[j - 504] - 1
            if j - 252 >= 0: run1[i] = cv[j] / cv[j - 252] - 1
        F["dd"] = c / hi - 1
        boom = (pd.Series(run2, index=idx) >= 0.60) | (pd.Series(run1, index=idx) >= 0.40)
        F["alike"] = boom & (F["dd"] <= -0.25); F["below"] = c < ma
        F["f20"] = c.shift(-H1) / c - 1; F["f60"] = c.shift(-H2) / c - 1
        fmin = c[::-1].rolling(H2, min_periods=H2).min()[::-1].shift(-1)
        F["brk"] = (fmin < lo60 * 0.97).astype(float).where(fmin.notna()); F["_k"] = k
        # 사건 목록(고점 날짜별)
        seen = set()
        for i in np.where(F["alike"].values)[0]:
            p = pk[i]
            if p is None or (k, p) in seen: continue
            seen.add((k, p)); cases.append({"k": k, "peak": str(idx[p].date()), "first": str(idx[i].date())})
        last = F.iloc[-1]
        today[k] = {"d": str(idx[-1].date()), "c": round(float(c.iloc[-1]), 2), "dd": round(float(last["dd"] * 100), 1), "alike": bool(last["alike"]),
                    "below": bool(last["below"]), "on": [g for g in SIG if last[g] == 1], "score": None if pd.isna(last["score"]) else round(float(last["score"]), 2), "have": int(last["have"])}
        if k in ("twii", "ixic") or True:
            pool.append(F[F["alike"]])
        # B. 5일 방향 (코스피·코스닥)
        if k in ("kospi", "kosdaq"):
            o = OP[k]; D = pd.DataFrame(index=idx); r1 = c.pct_change()
            if "ewy" in M and "krw" in M:
                ew = on_idx(M["ewy"], idx).pct_change(); kr = on_idx(M["krw"], idx).pct_change()
                D["d1"] = ((ew - (r1 - kr)) > 0.01).astype(float).where(ew.notna() & kr.notna())
            if "sp500" in PX:
                s = on_idx(PX["sp500"], idx); D["d2"] = (s / s.shift(5) - 1 >= 0.02).astype(float).where(s.shift(5).notna())
            if "vix" in M:
                v = on_idx(M["vix"], idx); D["d3"] = (v / v.shift(5) - 1 <= -0.15).astype(float).where(v.shift(5).notna())
            if "krw" in M:
                kr5 = on_idx(M["krw"], idx); D["d4"] = (kr5 / kr5.shift(5) - 1 <= -0.01).astype(float).where(kr5.shift(5).notna())
            if "sox" in PX:
                s = on_idx(PX["sox"], idx); D["d5"] = (s / s.shift(5) - 1 >= 0.04).astype(float).where(s.shift(5).notna())
            for g in DSIG:
                if g not in D: D[g] = np.nan
            D["y5"] = c.shift(-5) / o.shift(-1) - 1
            D["alike"] = F["alike"]; D["_k"] = k
            dpool.append(D[D["alike"] & D["y5"].notna()])
            today[k]["d_on"] = [g for g in DSIG if D[g].iloc[-1] == 1]
        # 몫 규칙 사건은 아래에서 통과 칸을 안 뒤 계산하려고 F 를 보관
        trades.append((k, c, ma, lo60, F))
    P = pd.concat(pool).sort_index()
    R["cases"] = cases; R["cases_n"] = len(cases)

    def eps(sub):
        n = 0
        for m in sub._k.unique():
            last = None
            for t in sub[sub._k == m].index:
                if last is None or (t - last).days > 28: n += 1
                last = t
        return n

    def cmp(X, on):
        out = {}
        for h, msk in (("앞", X.index < SPLIT), ("뒤", X.index >= SPLIT), ("전체", np.ones(len(X), bool))):
            a = X[msk & on.values]; b = X[msk & ~on.values]
            if len(a.f60.dropna()) < 5 or len(b.f60.dropna()) < 5: out[h] = {"on_n": int(len(a))}; continue
            u = lambda s: round(float((s.dropna() > 0).mean() * 100), 1)
            out[h] = {"on_n": int(len(a)), "on_ep": eps(a), "on_up20": u(a.f20), "off_up20": u(b.f20), "on_up60": u(a.f60), "off_up60": u(b.f60),
                      "on_med60": round(float(a.f60.median() * 100), 1), "off_med60": round(float(b.f60.median() * 100), 1),
                      "on_brk": round(float(a.brk.dropna().mean() * 100), 1), "off_brk": round(float(b.brk.dropna().mean() * 100), 1)}
            out[h]["gap20"] = round(out[h]["on_up20"] - out[h]["off_up20"], 1); out[h]["gap60"] = round(out[h]["on_up60"] - out[h]["off_up60"], 1)
        return out

    def ok(cr, ne):
        a, b, t = cr.get("앞", {}), cr.get("뒤", {}), cr.get("전체", {})
        return bool(ne >= 12 and t.get("gap20", -99) >= 10 and t.get("gap60", -99) >= 10 and a.get("gap60", -99) > 0 and b.get("gap60", -99) > 0
                    and a.get("gap20", -99) > 0 and b.get("gap20", -99) > 0 and t.get("on_brk", 999) < t.get("off_brk", -1))

    A = {"days": int(len(P)), "markets": sorted(P._k.unique().tolist())}
    for g in list(SIG) + ["score50"]:
        if g == "score50": X = P[P["have"] >= 5]; on = X["score"] >= 0.5
        else: X = P[P[g].notna()]; on = X[g] > 0
        if not len(X) or not on.any(): A[g] = {"pass": False, "why": "자료 없음"}; continue
        ne = eps(X[on]); cr = cmp(X, on); A[g] = {"n_ep": ne, "pass": ok(cr, ne), **cr}
        Xb = X[X["below"]]; onb = on[X["below"].values]
        A[g]["below"] = cmp(Xb, onb).get("전체")
    passed = [g for g in SIG if A.get(g, {}).get("pass")]
    # 몫 규칙
    T = []
    for k, c, ma, lo60, F in trades:
        trig = F["alike"] & F["below"] & ((F["score"] >= 0.5) | (F[passed].max(axis=1) > 0 if passed else False))
        lastp = -99
        for i in np.where(trig.values)[0]:
            if i - lastp <= 20: lastp = i; continue
            lastp = i
            if i + 1 + H2 >= len(c): continue
            stop = lo60.iloc[i] * 0.97; res = {}
            for mode in ("rule", "half"):
                w = 0.0; nav = 1.0; worst = 0.0; stopped = False
                for t in range(i + 1, i + 1 + H2):
                    up = c.iloc[t - 1] > ma.iloc[t - 1]
                    if mode == "half" and not up and not stopped and c.iloc[t - 1] < stop: stopped = True
                    tgt = 1.0 if up else (0.5 if mode == "half" and not stopped else 0.0)
                    if tgt != w: nav *= 1 - FEE * abs(tgt - w); w = tgt
                    nav *= 1 + w * (c.iloc[t] / c.iloc[t - 1] - 1) + (1 - w) * CASH; worst = min(worst, nav - 1)
                res[mode] = (round(nav * 100, 2), round(worst * 100, 2))
            T.append({"k": k, "d": str(c.index[i].date()), **res})
    tt = {}
    for h, f in (("앞", lambda d: d < "2015"), ("뒤", lambda d: d >= "2015")):
        Z = [t for t in T if f(t["d"])]
        if len(Z) < 3: tt[h] = {"n": len(Z)}; continue
        tt[h] = {"n": len(Z), "rule": round(float(np.mean([z["rule"][0] for z in Z])), 2), "half": round(float(np.mean([z["half"][0] for z in Z])), 2),
                 "rule_worst": round(float(np.mean([z["rule"][1] for z in Z])), 2), "half_worst": round(float(np.mean([z["half"][1] for z in Z])), 2),
                 "half_wins": round(float(np.mean([z["half"][0] > z["rule"][0] for z in Z]) * 100))}
    tt["pass"] = bool(all(tt.get(h, {}).get("half", -1) > tt.get(h, {}).get("rule", 1e9) and tt[h]["half_worst"] >= tt[h]["rule_worst"] - 2 for h in ("앞", "뒤")))
    tt["trigger"] = "점수 50%↑" + (" 또는 " + "·".join(passed) if passed else ""); tt["cases"] = T
    A["half"] = tt
    # B
    B = {}
    DP = pd.concat(dpool).sort_index() if dpool else pd.DataFrame()
    if len(DP):
        base = {h: round(float((DP[m].y5 > 0).mean() * 100), 1) for h, m in (("앞", DP.index < SPLIT), ("뒤", DP.index >= SPLIT))}
        B["days"] = int(len(DP)); B["base"] = base
        for g in DSIG:
            X = DP[DP[g].notna()]; on = X[g] > 0; r = {}
            for h, m in (("앞", X.index < SPLIT), ("뒤", X.index >= SPLIT)):
                a = X[m & on.values]; b = X[m & ~on.values]
                if len(a) < 5 or len(b) < 5: r[h] = {"on_n": int(len(a))}; continue
                r[h] = {"on_n": int(len(a)), "on_up": round(float((a.y5 > 0).mean() * 100), 1), "off_up": round(float((b.y5 > 0).mean() * 100), 1),
                        "on_med": round(float(a.y5.median() * 100), 2), "off_med": round(float(b.y5.median() * 100), 2)}
                r[h]["gap"] = round(r[h]["on_up"] - r[h]["off_up"], 1)
            n_on = int(on.sum())
            r["pass"] = bool(n_on >= 30 and all(r.get(h, {}).get("gap", -99) >= 8 for h in ("앞", "뒤"))); r["n_on"] = n_on
            B[g] = r
    R["A"] = A; R["B"] = B; R["today"] = today
    R["verdict"] = {"A_pass": passed + (["score50"] if A.get("score50", {}).get("pass") else []), "half_pass": tt["pass"],
                    "B_pass": [g for g in DSIG if B.get(g, {}).get("pass")]}
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1, default=str)
    print(json.dumps(R["verdict"], ensure_ascii=False), R["skip"], json.dumps(R["krx"], ensure_ascii=False)[:400])
    print("닮은 장", A["days"], "일 · 사건", len(cases))
    for g in list(SIG) + ["score50"]:
        x = A.get(g, {}); print(g, x.get("n_ep"), x.get("pass"), {h: (x.get(h, {}).get("gap20"), x.get(h, {}).get("gap60")) for h in ("앞", "뒤", "전체")})
    print("half", {h: tt.get(h) for h in ("앞", "뒤")})
    for g in DSIG: print(g, B.get(g))
    print("kospi", today.get("kospi"))


if __name__ == "__main__":
    main()
