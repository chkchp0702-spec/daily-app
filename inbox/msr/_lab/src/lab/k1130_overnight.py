"""🌙 11/30 킥 밤 연구 #41 🌃 밤사이 강한 돌파 먼저
Lou·Polk·Skouras 2019 「A tug of war: Overnight versus intraday expected returns」 — 모멘텀 수익은 밤사이(전날 종가→오늘 시가)에 난다.
질문: 킥 돌파 칸에서 「52주 신고가 돌파 후보」의 순서를 지금(63일 S&P 대비 수익) 대신 「밤사이 수익 합」으로 바꾸면 S&P 를 안전하게 이기나?

틀(서버 옛 실험 코드를 불러올 수 없어 이 파일 안에 다시 짠 닮은꼴 — 지난 밤 숫자와 조금 다를 수 있음):
  · 기본 칸 81%: 국면 C(S&P 200일선 위 · 50일선>200일선 · 200일선 오르는 중)면 SPY 47.5·QQQ 47.5·금 5, 아니면 SPY 31.5·QQQ 31.5·금 11·현금 26
                + 변동성 맞춤(S&P½+나스닥½ 20일 변동성, 목표 18%, 아래 한도 0.5, 5%p 띠)
  · 킥 돌파 칸 19%: 자리 5 · 하루 새로 2개까지 · 손절 −5% · +15% 에서 절반 익절 · 15일 지나 +3% 미만이면 정리 · 다시 사기 10일 쉼
                 · 빈 자리는 기본 칸을 따라감(park)
  · 판단은 그날 종가까지, 체결은 다음 거래일 종가 · 비용 = 거래 금액 × 0.1%
  · 2008-07~2016 에서 샤프로 고르고 2017~ 에서 시험 · 고른 값 ±20% 흔들기 · 지금과 비슷한 구간(S&P 3년 +30%↑ · 미 10년 금리 4%↑) 따로
무리: E = 섹터·테마 ETF 24개 / S = 미국 대형주(지금 큰 회사 — 살아남은 회사만이라 수익이 좋게 나옴, 순서 비교용)
결과: market/lab/k1130_overnight.json
"""
import json, os, sys, time, datetime as dt
import numpy as np, pandas as pd

OUT = "market/lab/k1130_overnight.json"
SECT = ['XLB', 'XLE', 'XLF', 'XLI', 'XLK', 'XLP', 'XLU', 'XLV', 'XLY']
THEME = ['SOXX', 'IGV', 'IBB', 'ITA', 'XHB', 'KRE', 'XME', 'XOP', 'IYT', 'QQQ', 'XLRE', 'XLC', 'SKYY', 'CIBR', 'TAN', 'PAVE']
ETF = SECT + [t for t in THEME if t != 'QQQ'] + ['QQQ']
STK = ("AAPL MSFT NVDA AMZN GOOGL META AVGO TSLA BRK-B JPM LLY V UNH XOM MA COST HD PG JNJ WMT NFLX BAC CRM ORCL CVX KO MRK AMD PEP ADBE "
       "TMO LIN ACN MCD CSCO ABT WFC GE IBM QCOM TXN DHR CAT INTU VZ AMGN DIS PFE NOW AMAT GS ISRG CMCSA NEE RTX SPGI UNP AXP LOW HON T "
       "BKNG PGR COP ETN TJX BLK SYK VRTX C MS LMT BSX ADP MU MDT PLD CB ADI REGN MMC SBUX GILD DE LRCX SCHW FI BMY INTC NKE UPS SO MO "
       "CI ZTS KLAC DUK SHW ICE").split()
CORE = ['SPY', 'QQQ', 'GLD', 'BIL']
COST = 0.001
IS0, IS1, OS0 = '2008-07-01', '2016-12-31', '2017-01-01'
SLEEVE, SLOTS, STOP, TAKE, TIME_D, TIME_MIN, MAX_NEW, REENTRY = 0.19, 5, -0.05, 0.15, 15, 0.03, 2, 10


def load(tks):
    import yfinance as yf
    O, C = {}, {}
    for i in range(0, len(tks), 25):
        part = tks[i:i + 25]
        for attempt in range(3):
            try:
                d = yf.download(part, start="2006-06-01", auto_adjust=True, progress=False, group_by="ticker", threads=True)
                break
            except Exception as e:                      # noqa
                print("retry", part[:2], e); time.sleep(5); d = None
        if d is None or len(d) == 0:
            continue
        for t in part:
            try:
                x = d[t] if isinstance(d.columns, pd.MultiIndex) else d
                c = x["Close"].dropna(); o = x["Open"].reindex(c.index)
                if len(c) > 300:
                    C[t] = c; O[t] = o
            except Exception as e:                      # noqa
                print("skip", t, e)
        time.sleep(1)
    C = pd.DataFrame(C).sort_index(); O = pd.DataFrame(O).sort_index()
    C.index = pd.to_datetime(C.index).tz_localize(None); O.index = C.index
    return O, C


def stats(r):
    r = np.asarray(r, float)
    if len(r) < 60:
        return None
    nav = np.cumprod(1 + r); yrs = len(r) / 252
    peak = np.maximum.accumulate(nav)
    sd = r.std()
    return {"cagr": round(float((nav[-1] ** (1 / yrs) - 1) * 100), 2), "mdd": round(float((nav / peak - 1).min() * 100), 1),
            "sharpe": round(float(r.mean() / sd * np.sqrt(252)), 3) if sd > 0 else None, "yrs": round(yrs, 1)}


def hold_band(v, band=0.05):
    out = np.empty(len(v)); cur = v[0]
    for i, x in enumerate(v):
        if abs(x - cur) > band:
            cur = x
        out[i] = cur
    return out


def base_ret(C):
    """기본 칸 하루 수익(비용 뺀 것)과 하루 회전."""
    spy = C['SPY']; R = C[CORE].pct_change().fillna(0.0)
    m200 = spy.rolling(200).mean(); m50 = spy.rolling(50).mean()
    reg = ((spy > m200) & (m50 > m200) & (m200 > m200.shift(20))).values
    v = (0.5 * R['SPY'] + 0.5 * R['QQQ']).rolling(20).std() * np.sqrt(252)
    sc = hold_band(np.clip(0.18 / v.bfill().values, 0.5, 1.0))
    on = np.array([0.475, 0.475, 0.05]); off = np.array([0.315, 0.315, 0.11])
    W = np.where(reg[:, None], on[None, :], off[None, :]) * sc[:, None]          # 그날 종가 판단
    Wc = 1 - W.sum(1)
    Wh = np.vstack([W[:1], W[:-1]]); Wch = np.r_[Wc[0], Wc[:-1]]                 # 다음 날부터
    turn = np.r_[0.0, np.abs(np.diff(Wh, axis=0)).sum(1)]
    r = (Wh * R[['SPY', 'QQQ', 'GLD']].values).sum(1) + Wch * R['BIL'].values - turn * COST
    return r, turn


def scores(O, C, spy, L):
    lo = np.log(O / C.shift(1)); li = np.log(C / O)
    on = lo.rolling(L, min_periods=int(L * 0.8)).sum()
    intr = li.rolling(L, min_periods=int(L * 0.8)).sum()
    return on, on - intr


def sim(C, rb, order, cut_rank, brk, days, sleeve=SLEEVE):
    """킥 틀. order: 날짜×종목 점수(클수록 먼저) · cut_rank: 날짜×종목 True 면 후보에서 뺌 · brk: 돌파 신호.
    → (하루 수익, 연 회전, 거래 목록[수익%])"""
    Cv = C.values; n, m = Cv.shape
    Rv = np.nan_to_num(C.pct_change().values, nan=0.0)
    w = sleeve / SLOTS
    pos = {}            # j -> dict(entry_i, entry_px, frac, pending_exit(None/'all'/'half'))
    pend_in = []        # 내일 종가에 살 것
    last_out = {}       # j -> 판 날
    out = np.zeros(n); turn_sum = 0.0; trades = []
    Ov = order.values; Bv = brk.values; Xv = cut_rank.values if cut_rank is not None else None
    for i in range(n):
        # 1) 오늘 수익: 어제까지 들고 있던 자리
        used = 0.0; r_sl = 0.0
        for j, p in pos.items():
            used += p['frac']; r_sl += p['frac'] * Rv[i, j]
        r = (1 - sleeve) * rb[i] + w * r_sl + (sleeve - w * used) * rb[i]
        # 2) 오늘 종가 체결: 어제 정한 팔기·사기
        tr = 0.0
        for j in list(pos):
            p = pos[j]
            if p['pend'] == 'all':
                g_ = (Cv[i, j] / p['px'] - 1) * 100
                if not np.isnan(g_):
                    trades.append(g_)
                tr += w * p['frac']; last_out[j] = i; del pos[j]
            elif p['pend'] == 'half':
                tr += w * p['frac'] * 0.5; p['frac'] *= 0.5; p['pend'] = None; p['took'] = True
        for j in pend_in:
            if j not in pos and len(pos) < SLOTS and not np.isnan(Cv[i, j]):
                pos[j] = {'i': i, 'px': Cv[i, j], 'frac': 1.0, 'pend': None, 'took': False}; tr += w
        pend_in = []
        turn_sum += tr * 2 if days[i] else 0.0          # 자리 ↔ 기본 칸 두 다리
        out[i] = r - tr * 2 * COST
        # 3) 오늘 종가로 판단 → 내일 체결
        for j, p in pos.items():
            g = Cv[i, j] / p['px'] - 1
            if np.isnan(g):
                continue
            if g <= STOP:
                p['pend'] = 'all'
            elif (i - p['i']) >= TIME_D and g < TIME_MIN:
                p['pend'] = 'all'
            elif g >= TAKE and not p['took']:
                p['pend'] = 'half'
        staying = sum(1 for p in pos.values() if p['pend'] != 'all')
        free = SLOTS - staying
        if free > 0:
            cand = [j for j in np.where(Bv[i])[0] if j not in pos and (i - last_out.get(j, -999)) >= REENTRY
                    and not np.isnan(Ov[i, j]) and not (Xv is not None and Xv[i, j])]
            cand.sort(key=lambda j: -Ov[i, j])
            pend_in = cand[:min(free, MAX_NEW)]
    return out, turn_sum, trades


def run_universe(name, O, C, rb, tb, spy, bil10, sim_mask, quick=False):
    idx = C.index
    brk = (C >= C.rolling(252, min_periods=200).max()) & (C.shift(1) < C.shift(1).rolling(252, min_periods=200).max())
    rel = C.pct_change(63).sub(spy.pct_change(63), axis=0)
    isM = ((idx >= IS0) & (idx <= IS1)); osM = (idx >= OS0); allM = idx >= IS0
    yrs_os = osM.sum() / 252
    spy_r = spy.pct_change().fillna(0).values

    def evalr(r, turn_tot=None, trades=None, simres=None):
        o = {"is": stats(r[isM]), "oos": stats(r[osM]), "like": stats(r[sim_mask & osM]) if (sim_mask & osM).sum() > 60 else None}
        return o

    def one(kind, L, cut, sleeve=SLEEVE):
        on, tug = scores(O, C, spy, L)
        rk_on = on.rank(axis=1, pct=True)
        if kind == 'rel':
            order = rel
        elif kind == 'on':
            order = on
        elif kind == 'tug':
            order = tug
        else:                                             # mix: 두 순위 평균
            order = rel.rank(axis=1, pct=True) + rk_on
        X = (rk_on < cut) if cut > 0 else None
        r, _, trades = sim(C, rb, order, X, brk, allM, sleeve)
        return r, trades, order, X

    def turn_of(order, X, mask, sleeve=SLEEVE):
        _, t, _ = sim(C, rb, order, X, brk, mask, sleeve)
        return t

    res = {}
    grid = [('rel', 252, 0.0)] + [(k, L, c) for k in ('on', 'tug', 'mix') for L in (63, 126, 252) for c in (0.0, 0.33, 0.5)]
    keep = {}
    for kind, L, cut in grid:
        key = f"{kind}_{L}_{int(cut * 100)}"
        r, trades, order, X = one(kind, L, cut)
        e = evalr(r)
        e["trades"] = len(trades); e["avg_trade"] = round(float(np.mean(trades)), 2) if trades else None
        e["win"] = round(float((np.array(trades) > 0).mean() * 100)) if trades else None
        res[key] = e; keep[key] = (r, order, X, kind, L, cut)
    cur = 'rel_252_0'
    # 고르기: 앞 구간 샤프 1등(지금 것 빼고)
    cands = [k for k in res if k != cur and res[k]["is"] and res[k]["is"]["sharpe"] is not None]
    pick = max(cands, key=lambda k: res[k]["is"]["sharpe"])
    # 시험 구간 회전(연 %): 지금·고른 것
    for k in (cur, pick):
        _, order, X, *_ = keep[k]
        res[k]["oos"]["turn"] = round(turn_of(order, X, osM) / yrs_os * 100)
        res[k]["oos"]["turn"] += round(float(tb[osM].sum()) * (1 - SLEEVE) / yrs_os * 100)
    spy_s = {"is": stats(spy_r[isM]), "oos": stats(spy_r[osM]), "like": stats(spy_r[sim_mask & osM]) if (sim_mask & osM).sum() > 60 else None}
    # 흔들기 ±20%
    _, _, _, kind, L, cut = keep[pick]
    shakes = {}
    var = [("L×0.8", kind, int(round(L * 0.8)), cut), ("L×1.2", kind, int(round(L * 1.2)), cut)]
    if cut > 0:
        var += [("빼기×0.8", kind, L, round(cut * 0.8, 3)), ("빼기×1.2", kind, L, round(cut * 1.2, 3))]
    for lab, k2, L2, c2 in var:
        r, trades, _, _ = one(k2, L2, c2)
        shakes[lab] = {"oos": stats(r[osM]), "trades": len(trades)}
    for lab, sl in (("칸×0.8", SLEEVE * 0.8), ("칸×1.2", SLEEVE * 1.2)):
        r, trades, _, _ = one(kind, L, cut, sl)
        shakes[lab] = {"oos": stats(r[osM])}
    # 판정
    co = res[cur]["oos"]; po = res[pick]["oos"]; so = spy_s["oos"]
    def ok3(o):
        return bool(o and o["cagr"] - so["cagr"] >= 0.5 and o["mdd"] > so["mdd"] and o["sharpe"] > co["sharpe"])
    n_beat = sum(1 for k in res if k != cur and res[k]["oos"]["sharpe"] > co["sharpe"])
    n_all3 = sum(1 for k in res if k != cur and ok3(res[k]["oos"]))
    shake_ok = all(ok3(v["oos"]) for v in shakes.values())
    verdict = "pass" if (ok3(po) and shake_ok) else ("maybe" if (po["mdd"] > so["mdd"] and (po["sharpe"] >= co["sharpe"] or po["cagr"] >= so["cagr"])) else "reject")
    # 앞/뒤 순위상관
    ks = [k for k in res if k != cur]
    a = pd.Series([res[k]["is"]["sharpe"] for k in ks]); b = pd.Series([res[k]["oos"]["sharpe"] for k in ks])
    rho = round(float(a.rank().corr(b.rank())), 2)
    # 진단: 밤사이 점수 ↔ 다음 21일 수익 (매달 한 번, 무리 안 순위상관)
    diag = {}
    fwd = C.shift(-21) / C - 1
    for L in (63, 126, 252):
        on, tug = scores(O, C, spy, L)
        for nm, S in (("on", on), ("tug", tug)):
            for seg, mk in (("is", isM), ("oos", osM)):
                ics = []
                ii = np.where(mk)[0][::21]
                for i in ii:
                    x = S.iloc[i]; y = fwd.iloc[i]
                    ok = x.notna() & y.notna()
                    if ok.sum() >= 8:
                        ics.append(x[ok].rank().corr(y[ok].rank()))
                if len(ics) > 12:
                    ics = np.array(ics)
                    diag[f"{nm}_{L}_{seg}"] = {"ic": round(float(ics.mean()), 3), "t": round(float(ics.mean() / ics.std() * np.sqrt(len(ics))), 2), "n": len(ics)}
    # 돌파 후보가 빈 자리보다 많았던 날 비율(순서가 일을 하는 날)
    nb = brk.values[allM].sum(1)
    return {"n_tickers": int(C.shape[1]), "spy": spy_s, "cur": cur, "pick": pick, "res": res, "shakes": shakes,
            "n_beat_sharpe": n_beat, "n_all3": n_all3, "n_combo": len(res) - 1, "shake_ok": shake_ok, "verdict": verdict,
            "rank_corr_is_oos": rho, "diag": diag,
            "brk_days_pct": round(float((nb > 0).mean() * 100), 1), "brk_gt2_days_pct": round(float((nb > 2).mean() * 100), 1),
            "brk_gt5_days_pct": round(float((nb > 5).mean() * 100), 1)}


def main():
    t0 = time.time()
    os.makedirs("market/lab", exist_ok=True)
    O1, C1 = load(CORE + [t for t in ETF if t not in CORE])
    O2, C2 = load(STK)
    extra = None
    try:
        import yfinance as yf
        tn = yf.download("^TNX", start="2006-06-01", auto_adjust=False, progress=False)["Close"]
        if isinstance(tn, pd.DataFrame):
            tn = tn.iloc[:, 0]
        tn.index = pd.to_datetime(tn.index).tz_localize(None); extra = tn
    except Exception as e:                                # noqa
        print("TNX 실패", e)
    idx = C1['SPY'].dropna().index
    idx = idx[idx >= '2007-06-01']
    C1 = C1.reindex(idx); O1 = O1.reindex(idx)
    C1['BIL'] = C1['BIL'].ffill().bfill()
    C2 = C2.reindex(idx); O2 = O2.reindex(idx)
    spy = C1['SPY']
    rb, tb = base_ret(C1[CORE])
    # 지금과 비슷한 구간: S&P 3년 수익 +30%↑ · 미 10년 금리 4%↑
    like = (spy / spy.shift(756) - 1 >= 0.30).values
    like_doc = "S&P 3년 +30%↑"
    if extra is not None:
        t = extra.reindex(idx).ffill().values
        like = like & (t >= 4.0); like_doc += " · 미 10년 금리 4%↑"
    like = np.nan_to_num(like, nan=0).astype(bool)
    osM = idx >= OS0
    lk = idx[like & osM]
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M KST"), "to": str(idx[-1].date()),
         "topic": "#41 밤사이 강한 돌파 먼저", "is": [IS0, IS1], "oos": [OS0, str(idx[-1].date())],
         "frame": "다시 짠 닮은꼴 틀 — 기본 칸 81%(국면 C·변동성 맞춤 18%/0.5) + 킥 돌파 칸 19%·자리 5·−5%·+15% 절반·15일(+3% 미만)·빈 자리 park · 다음 날 종가 체결 · 비용 0.1%",
         "grid": "순서 rel(지금 63일 S&P 대비)·on(밤사이 합)·tug(밤사이−장중)·mix(rel+on 순위) × 기간 63·126·252일 × 밤사이 순위 아래 0·33·50% 빼기 = 27 + 지금 1",
         "like_doc": like_doc, "like_days": int((like & osM).sum()), "like_from": str(lk[0].date()) if len(lk) else None, "like_to": str(lk[-1].date()) if len(lk) else None,
         "base_only": {"is": stats(rb[(idx >= IS0) & (idx <= IS1)]), "oos": stats(rb[osM])},
         "missing": [t for t in ETF if t not in C1.columns] + [t for t in STK if t not in C2.columns], "u": {}}
    etf_cols = [t for t in ETF if t in C1.columns]
    R["u"]["E"] = run_universe("E", O1[etf_cols], C1[etf_cols], rb, tb, spy, None, like)
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1)
    if C2.shape[1] >= 40:
        R["u"]["S"] = run_universe("S", O2, C2, rb, tb, spy, None, like)
        R["u"]["S"]["note"] = "지금 큰 회사만(살아남은 회사) — 수익이 좋게 나옴. 지금 순서 대비 차이만 볼 것."
    R["secs"] = round(time.time() - t0)
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1)
    for u, D in R["u"].items():
        print(u, "S&P", D["spy"]["oos"], "| 지금", D["res"][D["cur"]]["oos"], "| 고른", D["pick"], D["res"][D["pick"]]["oos"], "|", D["verdict"],
              "beat", D["n_beat_sharpe"], "all3", D["n_all3"], "rho", D["rank_corr_is_oos"])
    print("secs", R["secs"])


if __name__ == "__main__":
    main()
