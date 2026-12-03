"""🌱 12/3 「돈이 먼저 들어온다」 — 이평선 회복 전에 오는 '살 사람' 증거 5칸 검증 (사용자 12/3 「1번 ㄱㄱ」 = 검증 먼저, 통과한 칸만 앱에)
질문: 다시 사는 선(앱 규칙 선 · 50일 또는 200일) 아래에서, 아래 칸이 켜진 날은 꺼진 날보다 그 뒤가 나았나?

칸 (전부 그날 종가까지 알 수 있는 값 · 문턱은 결과 보기 전에 정함 · 안 바꿈)
 s1 거래의 결   : 최근 20일 「오른 날 거래량 합 ÷ 내린 날 거래량 합」 ≥ 1.2 이고, 앞선 40일 안에 그 값이 0.8 이하였던 적 있음
 s2 마른 재시험 : 최근 60일 안(마지막 5일 빼고)에 투매일(거래량 ≥ 50일 평균 2배 + 하루 −2% 이하) 있음 + 종가가 60일 저점의 −2%~+5% 안
                  + 5일 평균 거래량 ≤ 최근 60일 중 가장 컸던 5일 평균의 70%
 s3 큰손 지문   : 중국 본토(상해·심천·과창판·창업판) = 국가대가 사는 CSI300 ETF(510300.SS) 5일 평균 거래량 ≥ 120일 가운데값 3배(최근 10일 안)
                  한국(코스피·코스닥) = 연기금 20일 순매수 > 0 이고 1년 중 상위 20% (pykrx · 못 받으면 칸 없음)
 s4 악재 흡수   : 한국 = 외국인 20일 순매도가 1년 중 하위 30% 인데 지수 20일 수익 ≥ 0 (pykrx · 못 받으면 칸 없음)
 s5 대장주 먼저 : 지수는 60일 저점 3% 안(또는 10일 안 60일 신저가) + 대장주는 60일 저점보다 8% 넘게 위 + 대장주 20일 수익이 지수보다 5%p 넘게 높음
 · 폭(오른 종목 비율·신저가 종목 수)은 종목별 자료가 없어 이번엔 뺌 → 「자료 없음」으로 기록
 · 점수 = 켜진 칸 ÷ 그 시장에서 셀 수 있는 칸

채점할 날 (사용자 원칙: 지금과 비슷한 자리만)
 · 주 표본 「닮은 꼴」: 선 아래 + 1년 고점 −20% 아래 + 그 고점 전 2년 동안 +60% 넘게 올랐던 장(거품 뒤 급락 · 지금 코스피·코스닥·과창판 꼴)
 · 참고 표본 「깊은 날 전체」: 선 아래 + 1년 고점 −15% 아래
 · 독립 사건 = 켜진 날을 20거래일 넘게 떨어져 있으면 다른 사건으로 묶음
 · 결과: 3·6개월 뒤 이익 본 비율 · 6개월 안에 「60일 저점 −3%」를 다시 깬 비율

미리 정한 통과 기준 (칸마다 · 주 표본)
 ① 켜진 사건 15개 이상 ② 6개월 이익 비율이 켜진 날 − 꺼진 날 ≥ +10%p 를 앞(~2014)·뒤(2015~) 둘 다 ③ 저점 다시 깬 비율이 켜진 날이 더 낮음
 점수(n칸) : 「가능 칸의 60% 이상 켜짐」 vs 「0~1칸」에 같은 기준
 ⅓ 먼저 담기 : 점수 60%↑ 첫날 다음 날 ⅓ 매수 · 60일 저점 −3% 깨면 그 ⅓ 정리 · 선 넘으면 전부(지금 규칙) vs 지금 규칙만
               → 100만원 6개월 평균이 앞·뒤 모두 낫고, 도중 가장 깊은 손실 평균이 2만원 넘게 나쁘지 않을 때 통과
 통과 못 한 칸은 앱에 확률을 싣지 않음(11/30 결정 · 그림자로만)
결과: market/lab/k1203_moneyfirst.json · 과거 결과일 뿐 앞날 보장 아님 · 매수·매도 추천 아님
"""
import json, os, datetime as dt
import numpy as np, pandas as pd

OUT = "market/lab/k1203_moneyfirst.json"
SPLIT = pd.Timestamp("2015-01-01")
CASH = 0.02 / 252; FEE = 0.001; H3, H6 = 63, 126
# 키: (지수 후보, 이름, 앱 규칙 선, 대장주 후보, 나라)
IDX = {
  "kospi": (["^KS11"], "코스피", 50, ["005930.KS", "000660.KS"], "kr"),
  "kosdaq": (["^KQ11"], "코스닥", 50, ["247540.KQ", "196170.KQ", "091990.KQ"], "kr"),
  "nikkei": (["^N225"], "닛케이225", 50, ["8035.T", "6857.T"], "jp"),
  "shanghai": (["000001.SS"], "상해종합", 200, ["600519.SS", "601318.SS"], "cn"),
  "shenzhen": (["399001.SZ"], "심천성분", 50, ["300750.SZ", "000858.SZ"], "cn"),
  "star50": (["000688.SS", "588000.SS"], "과창판50", 50, ["688981.SS", "688256.SS"], "cn"),
  "chinext": (["399006.SZ", "159915.SZ"], "창업판", 50, ["300750.SZ", "300059.SZ"], "cn"),
  "hsi": (["^HSI"], "항셍", 50, ["0700.HK", "9988.HK"], "hk"),
  "hscei": (["^HSCE"], "항셍 H주", 50, ["0700.HK", "9988.HK"], "hk"),
  "hstech": (["^HSTECH", "HSTECH.HK", "3033.HK"], "항셍테크", 50, ["0700.HK", "9988.HK"], "hk"),
  "sox": (["^SOX"], "미국 반도체", 50, ["NVDA", "AVGO"], "us"),
  "sp500": (["^GSPC"], "S&P500", 200, ["^SOX", "AAPL"], "us"),
  "nasdaq": (["^NDX"], "나스닥100", 200, ["^SOX", "NVDA"], "us"),
}
SIG = {"s1": "거래의 결(오를 때 거래 많음)", "s2": "마른 재시험(투매 뒤 조용한 저점)", "s3": "큰손 지문(국가대·연기금)",
       "s4": "악재 흡수(외국인 팔아도 버팀)", "s5": "대장주 먼저"}


def dl(tks, need_vol=False):
    import yfinance as yf
    for tk in tks:
        for kw in ({"start": "1990-01-01"}, {"period": "max"}):
            try:
                d = yf.download(tk, auto_adjust=False, progress=False, **kw)
                if d is None or not len(d): continue
                c = d["Close"]; v = d["Volume"] if "Volume" in d else None
                if isinstance(c, pd.DataFrame): c = c.iloc[:, 0]
                if isinstance(v, pd.DataFrame): v = v.iloc[:, 0]
                c = c.dropna(); c = c[c > 0]
                c.index = pd.to_datetime(c.index).tz_localize(None) if getattr(c.index, "tz", None) is not None else pd.to_datetime(c.index)
                c = c[~c.index.duplicated(keep="last")].sort_index()
                if v is not None:
                    v.index = pd.to_datetime(v.index).tz_localize(None) if getattr(v.index, "tz", None) is not None else pd.to_datetime(v.index)
                    v = v[~v.index.duplicated(keep="last")].reindex(c.index)
                    if (v.fillna(0) > 0).sum() < 400: v = None
                if len(c) < 400 or (need_vol and v is None): continue
                return c, v, tk
            except Exception:
                pass
    return None, None, None


def krx_flows():
    """연기금·외국인 코스피/코스닥 일별 순매수(억원) — pykrx 로 1년씩 · 실패하면 {}"""
    out = {}
    import time
    t0 = time.time()
    try:
        from pykrx import stock
    except Exception as e:
        return {"_err": "pykrx 없음 " + str(e)[:60]}
    for mk, nm in (("kospi", "KOSPI"), ("kosdaq", "KOSDAQ")):
        parts = []
        for y in range(2000, dt.date.today().year + 1):
            if time.time() - t0 > 240: out["_err"] = "KRX 4분 넘어 멈춤(%d년까지)" % y; break
            try:
                d = stock.get_market_trading_value_by_date("%d0101" % y, "%d1231" % y, nm, detail=True)
                if d is not None and len(d): parts.append(d)
            except Exception:
                pass
        if not parts: continue
        d = pd.concat(parts); d.index = pd.to_datetime(d.index); d = d[~d.index.duplicated(keep="last")].sort_index()
        col = lambda *ks: next((c for c in d.columns if any(k in str(c) for k in ks)), None)
        pen, frg = col("연기금"), col("외국인")
        out[mk] = {"pen": d[pen] / 1e8 if pen else None, "frg": d[frg] / 1e8 if frg else None, "first": str(d.index[0].date())}
    return out


def pct_rank(s, n=250):
    return s.rolling(n, min_periods=120).apply(lambda a: (a[:-1] < a[-1]).mean(), raw=True)


def signals(c, v, lead, etf, fl, cty):
    idx = c.index; S = pd.DataFrame(index=idx); r = c.pct_change()
    if v is not None:
        v = v.replace(0, np.nan)
        up = v.where(r > 0, 0).rolling(20).sum(); dn = v.where(r < 0, 0).rolling(20).sum()
        ud = up / dn.replace(0, np.nan)
        S["s1"] = ((ud >= 1.2) & (ud.shift(1).rolling(40).min() <= 0.8)).astype(float).where(ud.notna())
        v50 = v.rolling(50).mean(); cap = ((v >= 2 * v50) & (r <= -0.02)).astype(float)
        capr = cap.shift(5).rolling(55).max()
        lo60 = c.rolling(60).min(); v5 = v.rolling(5).mean()
        S["s2"] = ((capr > 0) & (c <= lo60 * 1.05) & (c >= lo60 * 0.98) & (v5 <= 0.7 * v5.rolling(60).max())).astype(float).where(v50.notna())
    if cty == "cn" and etf is not None:
        e5 = etf.replace(0, np.nan).rolling(5).mean(); med = etf.replace(0, np.nan).rolling(120, min_periods=60).median()
        hit = (e5 >= 3 * med).astype(float).reindex(idx).ffill()
        S["s3"] = hit.rolling(10).max().where(med.reindex(idx).ffill().notna())
    if cty == "kr" and fl:
        if fl.get("pen") is not None:
            p20 = fl["pen"].rolling(20).sum(); pr = pct_rank(p20)
            x = ((p20 > 0) & (pr >= 0.8)).astype(float).where(pr.notna())
            S["s3"] = x.reindex(idx).ffill(limit=3)
        if fl.get("frg") is not None:
            f20 = fl["frg"].rolling(20).sum(); fr = pct_rank(f20)
            ok = (fr <= 0.3).reindex(idx).ffill(limit=3)
            S["s4"] = (ok & (c / c.shift(20) - 1 >= 0)).astype(float).where(fr.reindex(idx).ffill(limit=3).notna())
    if lead is not None:
        L = lead.reindex(idx).ffill(limit=3); lo = c.rolling(60).min()
        near = (c <= lo * 1.03) | (c.rolling(10).min() <= lo.shift(10))
        S["s5"] = (near & (L >= L.rolling(60).min() * 1.08) & ((L / L.shift(20)) - (c / c.shift(20)) > 0.05)).astype(float).where(L.rolling(60).min().notna())
    for k in SIG:
        if k not in S: S[k] = np.nan
    have = S[list(SIG)].notna().sum(axis=1)
    S["score"] = (S[list(SIG)].sum(axis=1) / have.replace(0, np.nan))
    S["have"] = have
    return S


def frame(c, L):
    F = pd.DataFrame(index=c.index); ma = c.rolling(L).mean()
    hi = c.rolling(252, min_periods=120).max(); F["dd"] = c / hi - 1; F["below"] = c < ma
    # 고점 전 2년 상승: 1년 고점 날 기준, 그 504일 전 가격 대비
    hip = c.rolling(252, min_periods=120).apply(lambda a: len(a) - 1 - int(np.argmax(a)), raw=True)
    pos = np.arange(len(c)); hi_i = pos - hip.fillna(0).astype(int).values
    run = np.full(len(c), np.nan)
    for i in range(len(c)):
        j = hi_i[i]
        if j - 504 >= 0 and not np.isnan(hip.iloc[i]): run[i] = c.iloc[j] / c.iloc[j - 504] - 1
    F["run"] = run
    F["f3"] = c.shift(-H3) / c - 1; F["f6"] = c.shift(-H6) / c - 1
    lo60 = c.rolling(60).min(); fmin = c[::-1].rolling(H6, min_periods=H6).min()[::-1].shift(-1)
    F["rebreak"] = (fmin < lo60 * 0.97).astype(float).where(fmin.notna())
    F["deep"] = F["below"] & (F["dd"] <= -0.15)
    F["alike"] = F["below"] & (F["dd"] <= -0.20) & (F["run"] >= 0.60)
    return F, ma


def episodes(mask):
    d = mask[mask].index; out = []; last = None
    pos = {t: i for i, t in enumerate(mask.index)}
    for t in d:
        if last is None or pos[t] - pos[last] > 20: out.append(t)
        last = t
    return out


def cmp(F, on):
    """on: bool Series (그날 켜짐) · F 의 표본 안에서 켜진 날 vs 꺼진 날"""
    R = {}
    for half, m in (("앞", F.index < SPLIT), ("뒤", F.index >= SPLIT), ("전체", np.ones(len(F), bool))):
        a = F[m & on.values & F["f6"].notna().values]; b = F[m & ~on.values & F["f6"].notna().values]
        if len(a) < 5 or len(b) < 5: R[half] = {"on_n": int(len(a)), "off_n": int(len(b))}; continue
        R[half] = {"on_n": int(len(a)), "off_n": int(len(b)), "on_up6": round(float((a.f6 > 0).mean() * 100), 1), "off_up6": round(float((b.f6 > 0).mean() * 100), 1),
                   "on_up3": round(float((a.f3.dropna() > 0).mean() * 100), 1), "off_up3": round(float((b.f3.dropna() > 0).mean() * 100), 1),
                   "on_med6": round(float(a.f6.median() * 100), 1), "off_med6": round(float(b.f6.median() * 100), 1),
                   "on_rebreak": round(float(a.rebreak.dropna().mean() * 100), 1), "off_rebreak": round(float(b.rebreak.dropna().mean() * 100), 1)}
        R[half]["gap6"] = round(R[half]["on_up6"] - R[half]["off_up6"], 1)
    return R


def third_first(c, ma, F, S, day):
    """day 다음 날 ⅓ 매수(저점 −3% 깨면 정리) · 선 넘으면 전부 vs 지금 규칙만 — 100만원 6개월"""
    i0 = c.index.get_loc(day)
    if i0 + 1 + H6 >= len(c): return None
    stop = c.iloc[max(0, i0 - 59):i0 + 1].min() * 0.97
    res = {}
    for mode in ("rule", "third"):
        w = 0.0; nav = 1.0; peak = 1.0; worst = 0.0; stopped = False
        for i in range(i0 + 1, i0 + 1 + H6):
            above = c.iloc[i - 1] > ma.iloc[i - 1]
            if mode == "third" and not above and not stopped and c.iloc[i - 1] < stop: stopped = True
            tgt = 1.0 if above else (1 / 3 if mode == "third" and not stopped else 0.0)
            if tgt != w: nav *= 1 - FEE * abs(tgt - w); w = tgt
            ret = c.iloc[i] / c.iloc[i - 1] - 1
            nav *= 1 + w * ret + (1 - w) * CASH
            worst = min(worst, nav - 1)
        res[mode] = (nav * 100, worst * 100)
    return res


def main():
    import signal
    signal.signal(signal.SIGALRM, lambda *a: (_ for _ in ()).throw(TimeoutError("15분 넘음")))
    signal.alarm(900)
    os.makedirs("market/lab", exist_ok=True)
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "sig": SIG, "markets": {}, "skip": {}, "notes": []}
    fl = krx_flows(); R["krx"] = {k: (v.get("first") if isinstance(v, dict) else v) for k, v in fl.items()}
    etf, _, _ = dl(["510300.SS"]); _, etf_v, _ = dl(["510300.SS"], need_vol=True)
    if etf_v is None: R["notes"].append("510300.SS 거래량 없음 → 중국 큰손 칸 없음")
    pool = {"alike": [], "deep": []}; trade = {"alike": [], "deep": []}
    for key, (tks, nm, L, ltks, cty) in IDX.items():
        try:
            c, v, tk = dl(tks)
            if c is None: R["skip"][key] = "시세 없음"; continue
            lead = None
            for lt in ltks:
                lc, _, _ = dl([lt])
                if lc is not None: lead = lc; break
            S = signals(c, v, lead, etf_v, fl.get(key) if isinstance(fl.get(key), dict) else None, cty)
            F, ma = frame(c, L)
            D = F.join(S); D["_k"] = key
            M = {"name": nm, "tk": tk, "line": L, "first": str(c.index[0].date()), "vol": v is not None,
                 "have": {k: bool(S[k].notna().any()) for k in SIG}, "alike_days": int(F["alike"].sum()), "deep_days": int(F["deep"].sum())}
            last = S.iloc[-1]
            M["today"] = {k: (None if pd.isna(last[k]) else int(last[k])) for k in SIG}
            M["today"]["score"] = None if pd.isna(last["score"]) else round(float(last["score"]), 2)
            for smp in ("alike", "deep"):
                X = D[D[smp]]
                pool[smp].append(X)
                ep = episodes((X["score"] >= 0.6).reindex(D.index, fill_value=False))
                for t in ep:
                    r = third_first(c, ma, F, S, t)
                    if r: trade[smp].append({"k": key, "d": str(t.date()), "rule": r["rule"], "third": r["third"]})
            R["markets"][key] = M
        except Exception as e:
            R["skip"][key] = str(e)[:140]
    R["result"] = {}
    for smp in ("alike", "deep"):
        P = pd.concat(pool[smp]).sort_index() if pool[smp] else pd.DataFrame()
        out = {"days": int(len(P))}
        if not len(P): R["result"][smp] = out; continue
        for k in SIG:
            X = P[P[k].notna()]
            if not len(X): out[k] = {"n_ep": 0, "pass": False, "why": "자료 없음"}; continue
            on = X[k] > 0; ep = sum(len(episodes(on[X._k == m].reindex(X[X._k == m].index))) for m in X._k.unique())
            cr = cmp(X, on); ok = ep >= 15 and all(cr.get(h, {}).get("gap6", -99) >= 10 for h in ("앞", "뒤")) \
                and cr.get("전체", {}).get("on_rebreak", 999) < cr.get("전체", {}).get("off_rebreak", -1)
            out[k] = {"n_ep": int(ep), "pass": bool(ok), **cr}
        X = P[P["score"].notna() & (P["have"] >= 2)]
        hi = X["score"] >= 0.6; lo = X["score"] * X["have"] <= 1
        Y = X[hi | lo]; on = (Y["score"] >= 0.6)
        ep = sum(len(episodes(on[Y._k == m])) for m in Y._k.unique())
        cr = cmp(Y, on); out["score"] = {"n_ep": int(ep), **cr,
            "pass": bool(ep >= 15 and all(cr.get(h, {}).get("gap6", -99) >= 10 for h in ("앞", "뒤")) and cr.get("전체", {}).get("on_rebreak", 999) < cr.get("전체", {}).get("off_rebreak", -1))}
        T = trade[smp]; tt = {}
        for half, f in (("앞", lambda d: d < "2015"), ("뒤", lambda d: d >= "2015")):
            Z = [t for t in T if f(t["d"])]
            if len(Z) < 3: tt[half] = {"n": len(Z)}; continue
            tt[half] = {"n": len(Z), "rule_avg": round(np.mean([z["rule"][0] for z in Z]), 1), "third_avg": round(np.mean([z["third"][0] for z in Z]), 1),
                        "rule_worst": round(np.mean([z["rule"][1] for z in Z]), 1), "third_worst": round(np.mean([z["third"][1] for z in Z]), 1),
                        "third_wins": round(float(np.mean([z["third"][0] > z["rule"][0] for z in Z]) * 100))}
        okt = all(tt.get(h, {}).get("third_avg", -1) > tt.get(h, {}).get("rule_avg", 1e9) and
                  tt[h]["third_worst"] >= tt[h]["rule_worst"] - 2 for h in ("앞", "뒤"))
        out["third"] = {**tt, "pass": bool(okt), "cases": T[-40:]}
        R["result"][smp] = out
    A = R["result"].get("alike", {})
    R["verdict"] = {"pass_sig": [k for k in SIG if A.get(k, {}).get("pass")], "score_pass": bool(A.get("score", {}).get("pass")),
                    "third_pass": bool(A.get("third", {}).get("pass")), "base": "주 표본(닮은 꼴) 기준"}
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1, default=str)
    print(json.dumps(R["verdict"], ensure_ascii=False)); print("skip", R["skip"], R["krx"], R["notes"])
    for smp in ("alike", "deep"):
        o = R["result"].get(smp, {})
        print(smp, o.get("days"), {k: (o.get(k, {}).get("n_ep"), o.get(k, {}).get("앞", {}).get("gap6"), o.get(k, {}).get("뒤", {}).get("gap6")) for k in list(SIG) + ["score"]},
              {h: o.get("third", {}).get(h) for h in ("앞", "뒤")})


if __name__ == "__main__":
    main()
