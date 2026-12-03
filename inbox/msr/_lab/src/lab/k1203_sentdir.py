"""🧭 12/3 방향 맞히기 1차 — 심리·증시 주변 지표로 「선 아래에서 다시 오르는 때」를 먼저 잡을 수 있나
사용자 12/3 15:23 「코스피 급등을 보면서 손해 보는 느낌 · 심리지표·증시 주변 지표를 확대해 시장 방향성 맞히기에 주력 · 내가 우아~ 할 때까지」

질문: 다시 사는 선(앱 규칙 선) 아래 + 1년 고점 −15% 아래(= 지금 코스피 자리)에서, 아래 칸이 켜진 날은 그 뒤 20·60거래일이 꺼진 날보다 나았나?
칸 (그날 종가까지 아는 값만 · 문턱은 결과 보기 전에 정함 · 안 바꿈)
 g1 공포 정점 통과   : VIX 60일 최고 ≥ 30 이고 지금 VIX ≤ 그 최고의 70%
 g2 공포 구조 정상화 : VIX/VIX3M < 0.95 인데 20일 안에 ≥ 1.0 이었던 적 있음 (2007~)
 g3 회사채 진정      : 하이일드÷국채(HYG/IEF) 20일선 위 + 5일 상승 (2007~)
 g4 달러 꺾임        : 달러 지수 20일선 아래 + 5일 하락 (한국은 원/달러, 일본은 엔/달러 반대 방향 = 엔 약세 아님 주의 → 달러 지수로 통일)
 g5 반도체 먼저      : 미국 반도체(SOX) 20일선 위 + 20일 수익이 그 시장보다 높음
 g6 성장 심리        : 구리÷금 20일 상승
 g7 시장들이 같이 돎 : 13곳 중 20일선 위 시장 수가 10일 전보다 4곳 넘게 늘었고 지금 7곳 이상
 g8 바닥 급반등      : 60일 저점에서 10거래일 안에 +10% 넘게 오름 (오늘 코스피 꼴)
 g9 흔들림 정점 통과 : 20일 실현 변동성이 1년 상위 10% 찍은 뒤 그 최고의 75% 아래로
점수 = 켜진 칸 ÷ 셀 수 있는 칸

채점: 주 표본 「결정 자리」 = 선 아래 + 1년 고점 −15% 아래 · 닮은 꼴(고점 전 2년 +60%↑)은 따로 보여 줌
통과 기준(칸마다 · 결정 자리): 독립 사건(20거래일 묶음) 20개↑ · 20일 뒤 이익 비율과 60일 뒤 이익 비율이 켜짐−꺼짐 ≥ +8%p 를 앞(~2014)·뒤(2015~) 둘 다
                              · 60일 안 「60일 저점 −3%」 다시 깬 비율이 켜짐 쪽이 낮음
점수 규칙: 점수 50%↑ 날 → 주식 절반 먼저(60일 저점 −3% 깨면 다시 현금) · 선 넘으면 전부 vs 지금 규칙(선 위만)
           → 결정 자리에서 시작한 사건의 100만원 60일 평균이 앞·뒤 둘 다 낫고 도중 손실 평균이 2만원 넘게 나쁘지 않으면 통과
덤: 서버에 쌓인 한국 심리 자료(신용·예탁금·반대매매 등) 파일 목록을 같이 적음 → 2차에 씀
결과: market/lab/k1203_sentdir.json · 과거 결과일 뿐 앞날 보장 아님 · 매수·매도 추천 아님
"""
import json, os, glob, signal, datetime as dt
import numpy as np, pandas as pd

OUT = "market/lab/k1203_sentdir.json"
SPLIT = pd.Timestamp("2015-01-01"); FEE = 0.001; CASH = 0.02 / 252; H1, H2 = 20, 60
IDX = {
  "kospi": (["^KS11"], "코스피", 50), "kosdaq": (["^KQ11"], "코스닥", 50), "nikkei": (["^N225"], "닛케이225", 50),
  "shanghai": (["000001.SS"], "상해종합", 200), "shenzhen": (["399001.SZ"], "심천성분", 50),
  "star50": (["000688.SS", "588000.SS"], "과창판50", 50), "chinext": (["399006.SZ", "159915.SZ"], "창업판", 50),
  "hsi": (["^HSI"], "항셍", 50), "hscei": (["^HSCE"], "항셍 H주", 50), "hstech": (["^HSTECH", "3033.HK"], "항셍테크", 50),
  "sox": (["^SOX"], "미국 반도체", 50), "sp500": (["^GSPC"], "S&P500", 200), "nasdaq": (["^NDX"], "나스닥100", 200),
}
MAC = {"vix": ["^VIX"], "vix3m": ["^VIX3M", "^VXV"], "hyg": ["HYG"], "ief": ["IEF"], "dxy": ["DX-Y.NYB", "UUP"],
       "sox": ["^SOX"], "cu": ["HG=F"], "au": ["GC=F"]}
SIG = {"g1": "공포 정점 통과(VIX)", "g2": "공포 구조 정상화(VIX/VIX3M)", "g3": "회사채 진정(HYG/IEF)", "g4": "달러 꺾임",
       "g5": "미국 반도체 먼저", "g6": "성장 심리(구리÷금)", "g7": "시장들이 같이 돎(13곳)", "g8": "바닥 급반등(+10%)", "g9": "흔들림 정점 통과"}


def dl(tks):
    import yfinance as yf
    for tk in tks:
        for kw in ({"start": "1990-01-01"}, {"period": "max"}):
            try:
                d = yf.download(tk, auto_adjust=False, progress=False, **kw)
                if d is None or not len(d): continue
                c = d["Close"]
                if isinstance(c, pd.DataFrame): c = c.iloc[:, 0]
                c = c.dropna(); c = c[c > 0]
                c.index = pd.to_datetime(c.index).tz_localize(None) if getattr(c.index, "tz", None) is not None else pd.to_datetime(c.index)
                c = c[~c.index.duplicated(keep="last")].sort_index()
                if len(c) > 300: return c, tk
            except Exception:
                pass
    return None, None


def files_probe():
    out = []
    for pat in ("market/*.json", "market/*.csv", "data/*", "data/*/*", "market/*/*.json"):
        for f in sorted(glob.glob(pat))[:400]:
            try:
                if os.path.isfile(f) and "lab/" not in f: out.append([f, os.path.getsize(f)])
            except Exception:
                pass
    key = ("kofia", "credit", "deposit", "margin", "신용", "예탁", "반대", "investor", "flow", "foreign", "krx", "vkospi", "sent", "fear", "aaii", "putcall")
    return [x for x in out if any(k in x[0].lower() for k in key)][:80], len(out)


def main():
    signal.signal(signal.SIGALRM, lambda *a: (_ for _ in ()).throw(TimeoutError("15분 넘음")))
    signal.alarm(900)
    os.makedirs("market/lab", exist_ok=True)
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "sig": SIG, "skip": {}}
    try: R["files"], R["files_n"] = files_probe()
    except Exception as e: R["files"] = str(e)[:80]
    M = {}
    for k, t in MAC.items():
        c, tk = dl(t)
        if c is None: R["skip"]["거시 " + k] = "없음"
        else: M[k] = c
    PX = {}
    for k, (t, nm, L) in IDX.items():
        c, tk = dl(t)
        if c is None: R["skip"][k] = "없음"
        else: PX[k] = c
    # g7: 13곳 중 20일선 위 시장 수 (날짜를 합쳐서)
    above = pd.DataFrame({k: (c > c.rolling(20).mean()).astype(float).where(c.rolling(20).mean().notna()) for k, c in PX.items()}).sort_index().ffill(limit=3)
    nab = above.sum(axis=1).where(above.notna().sum(axis=1) >= 6)
    g7s = ((nab >= 7) & (nab - nab.shift(10) >= 4)).astype(float).where(nab.notna() & nab.shift(10).notna())
    G = pd.DataFrame(index=above.index)
    if "vix" in M:
        v = M["vix"]; G["g1"] = ((v.rolling(60).max() >= 30) & (v <= 0.7 * v.rolling(60).max())).astype(float)
        if "vix3m" in M:
            ts = (v / M["vix3m"]).dropna(); G["g2"] = ((ts < 0.95) & (ts.rolling(20).max() >= 1.0)).astype(float).reindex(ts.index)
    if "hyg" in M and "ief" in M:
        r = (M["hyg"] / M["ief"]).dropna(); G["g3"] = ((r > r.rolling(20).mean()) & (r > r.shift(5))).astype(float).where(r.rolling(20).mean().notna())
    if "dxy" in M:
        x = M["dxy"]; G["g4"] = ((x < x.rolling(20).mean()) & (x < x.shift(5))).astype(float).where(x.rolling(20).mean().notna())
    if "cu" in M and "au" in M:
        r = (M["cu"] / M["au"]).dropna(); G["g6"] = (r > r.shift(20)).astype(float).where(r.shift(20).notna())
    G["g7"] = g7s
    G = G.sort_index()
    pool, trades, today = [], [], {}
    for k, c in PX.items():
        L = IDX[k][2]; ma = c.rolling(L).mean(); hi = c.rolling(252, min_periods=120).max(); lo60 = c.rolling(60).min()
        F = pd.DataFrame(index=c.index)
        for g in ("g1", "g2", "g3", "g4", "g6", "g7"):
            F[g] = G[g].reindex(c.index, method="ffill", limit=3) if g in G else np.nan
        if "sox" in M and k != "sox":
            s = M["sox"].reindex(c.index, method="ffill", limit=3)
            F["g5"] = ((s > s.rolling(20).mean()) & (s / s.shift(20) > c / c.shift(20))).astype(float).where(s.rolling(20).mean().notna())
        else: F["g5"] = np.nan
        F["g8"] = ((c / c.rolling(10).min() - 1 >= 0.10) & (c.rolling(10).min() <= lo60 * 1.01)).astype(float).where(lo60.notna())
        rv = c.pct_change().rolling(20).std() * np.sqrt(252); rvmax = rv.rolling(60).max()
        top = rv.rolling(252, min_periods=120).quantile(0.9)
        F["g9"] = ((rvmax >= top) & (rv <= 0.75 * rvmax)).astype(float).where(top.notna())
        have = F[list(SIG)].notna().sum(axis=1); F["score"] = F[list(SIG)].sum(axis=1) / have.replace(0, np.nan); F["have"] = have
        F["dd"] = c / hi - 1; F["below"] = c < ma
        hip = c.rolling(252, min_periods=120).apply(lambda a: len(a) - 1 - int(np.argmax(a)), raw=True).fillna(0).astype(int).values
        pos = np.arange(len(c)); run = np.full(len(c), np.nan); cv = c.values
        for i in range(len(c)):
            j = pos[i] - hip[i]
            if j - 504 >= 0: run[i] = cv[j] / cv[j - 504] - 1
        F["zone"] = F["below"] & (F["dd"] <= -0.15); F["alike"] = F["zone"] & (pd.Series(run, index=c.index) >= 0.60)
        F["f20"] = c.shift(-H1) / c - 1; F["f60"] = c.shift(-H2) / c - 1
        fmin = c[::-1].rolling(H2, min_periods=H2).min()[::-1].shift(-1)
        F["brk"] = (fmin < lo60 * 0.97).astype(float).where(fmin.notna()); F["_k"] = k
        last = F.iloc[-1]
        today[k] = {"d": str(c.index[-1].date()), "c": round(float(c.iloc[-1]), 2), "line": round(float(ma.iloc[-1]), 2), "zone": bool(last["zone"]),
                    "on": [g for g in SIG if last[g] == 1], "score": None if pd.isna(last["score"]) else round(float(last["score"]), 2), "have": int(last["have"])}
        pool.append(F[F["zone"]])
        # 점수 규칙 vs 지금 규칙 — 결정 자리에서 점수 50%↑ 첫날(20거래일 묶음)
        on = (F["zone"] & (F["score"] >= 0.5)).values; lastp = -99
        for i in np.where(on)[0]:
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
            trades.append({"k": k, "d": str(c.index[i].date()), "alike": bool(F["alike"].iloc[i]), **res})
    P = pd.concat(pool).sort_index()

    def eps(sub):
        n = 0
        for m in sub._k.unique():
            idx = sub[sub._k == m].index; last = None
            for t in idx:
                if last is None or (t - last).days > 28: n += 1
                last = t
        return n

    def cmp(X, on):
        out = {}
        for h, msk in (("앞", X.index < SPLIT), ("뒤", X.index >= SPLIT), ("전체", np.ones(len(X), bool))):
            a = X[msk & on.values]; b = X[msk & ~on.values]
            if len(a.f60.dropna()) < 5 or len(b.f60.dropna()) < 5: out[h] = {"on_n": int(len(a))}; continue
            u = lambda s: round(float((s.dropna() > 0).mean() * 100), 1)
            out[h] = {"on_n": int(len(a)), "on_up20": u(a.f20), "off_up20": u(b.f20), "on_up60": u(a.f60), "off_up60": u(b.f60),
                      "on_med60": round(float(a.f60.median() * 100), 1), "off_med60": round(float(b.f60.median() * 100), 1),
                      "on_brk": round(float(a.brk.dropna().mean() * 100), 1), "off_brk": round(float(b.brk.dropna().mean() * 100), 1)}
            out[h]["gap20"] = round(out[h]["on_up20"] - out[h]["off_up20"], 1); out[h]["gap60"] = round(out[h]["on_up60"] - out[h]["off_up60"], 1)
        return out

    def ok(cr, ne):
        return bool(ne >= 20 and all(cr.get(h, {}).get("gap20", -99) >= 8 and cr.get(h, {}).get("gap60", -99) >= 8 for h in ("앞", "뒤"))
                    and cr.get("전체", {}).get("on_brk", 999) < cr.get("전체", {}).get("off_brk", -1))

    R["result"] = {}
    for smp, X0 in (("zone", P), ("alike", P[P["alike"]])):
        res = {"days": int(len(X0))}
        for g in list(SIG) + ["score50"]:
            if g == "score50": X = X0[X0["have"] >= 4]; on = X["score"] >= 0.5
            else: X = X0[X0[g].notna()]; on = X[g] > 0
            if not len(X): res[g] = {"pass": False, "why": "자료 없음"}; continue
            ne = eps(X[on]); cr = cmp(X, on); res[g] = {"n_ep": ne, "pass": ok(cr, ne) if smp == "zone" else None, **cr}
        T = [t for t in trades if smp == "zone" or t["alike"]]; tt = {}
        for h, f in (("앞", lambda d: d < "2015"), ("뒤", lambda d: d >= "2015")):
            Z = [t for t in T if f(t["d"])]
            if len(Z) < 3: tt[h] = {"n": len(Z)}; continue
            tt[h] = {"n": len(Z), "rule": round(float(np.mean([z["rule"][0] for z in Z])), 2), "half": round(float(np.mean([z["half"][0] for z in Z])), 2),
                     "rule_worst": round(float(np.mean([z["rule"][1] for z in Z])), 2), "half_worst": round(float(np.mean([z["half"][1] for z in Z])), 2),
                     "half_wins": round(float(np.mean([z["half"][0] > z["rule"][0] for z in Z]) * 100))}
        tt["pass"] = bool(all(tt.get(h, {}).get("half", -1) > tt.get(h, {}).get("rule", 1e9) and tt[h]["half_worst"] >= tt[h]["rule_worst"] - 2 for h in ("앞", "뒤")))
        tt["cases"] = T[-30:]; res["half"] = tt
        R["result"][smp] = res
    Z = R["result"]["zone"]
    R["verdict"] = {"pass": [g for g in list(SIG) + ["score50"] if Z.get(g, {}).get("pass")], "half_pass": Z["half"]["pass"]}
    R["today"] = today
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1, default=str)
    print(json.dumps(R["verdict"], ensure_ascii=False), R["skip"])
    for g in list(SIG) + ["score50"]:
        x = Z.get(g, {}); print(g, x.get("n_ep"), x.get("pass"), {h: (x.get(h, {}).get("gap20"), x.get(h, {}).get("gap60")) for h in ("앞", "뒤")})
    print("half", {h: Z["half"].get(h) for h in ("앞", "뒤")}); print("kospi today", today.get("kospi"))


if __name__ == "__main__":
    main()
