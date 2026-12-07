"""🌙 12/7 킥 밤 연구 #44 🧭 듀얼 모멘텀 기본 칸
Antonacci 2013 「Risk Premia Harvesting Through Dual Momentum」 — 상대 모멘텀(가장 센 주식 시장) + 절대 모멘텀(현금보다 못하면 채권).
질문: 킥 기본 칸(81%, 지금 국면 C + 변동성 맞춤 SPY·QQQ·GLD)을 듀얼 모멘텀으로 바꾸거나 반반 섞으면 S&P 를 안전하게 이기나?
틀은 k1204_parktrend.py 닮은꼴과 같음(킥 돌파 칸 19%·E24·252일·자리 5·빈 자리 = 기본 칸) · 결과: market/lab/k1207_dualmom.json
"""
import json, os, sys, time, datetime as dt
import numpy as np, pandas as pd

OUT = "market/lab/k1207_dualmom.json"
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


def sim(C, rb, order, cut_rank, brk, days, sleeve=SLEEVE, slots=SLOTS, umask=None, rp=None):
    """킥 틀. order: 날짜×종목 점수(클수록 먼저) · cut_rank: 날짜×종목 True 면 후보에서 뺌 · brk: 돌파 신호.
    → (하루 수익, 연 회전, 거래 목록[수익%])"""
    Cv = C.values; n, m = Cv.shape
    Rv = np.nan_to_num(C.pct_change().values, nan=0.0)
    w = sleeve / slots; used_sum = 0.0; used_n = 0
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
        if umask is not None and umask[i]:
            used_sum += used / slots; used_n += 1
        r = (1 - sleeve) * rb[i] + w * r_sl + (sleeve - w * used) * (rb[i] if rp is None else rp[i])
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
            if j not in pos and len(pos) < slots and not np.isnan(Cv[i, j]):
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
        free = slots - staying
        if free > 0:
            cand = [j for j in np.where(Bv[i])[0] if j not in pos and (i - last_out.get(j, -999)) >= REENTRY
                    and not np.isnan(Ov[i, j]) and not (Xv is not None and Xv[i, j])]
            cand.sort(key=lambda j: -Ov[i, j])
            pend_in = cand[:min(free, MAX_NEW)]
    sim.used = used_sum / used_n if used_n else None
    return out, turn_sum, trades



RISKY = {"SPY·EFA": ['SPY', 'EFA'], "SPY·QQQ·EFA": ['SPY', 'QQQ', 'EFA'], "SPY·QQQ": ['SPY', 'QQQ']}


def dual_ret(C, sc, cols, L, dfn, volsc):
    """듀얼 모멘텀 기본 칸 하루 수익: 달 끝 종가에 cols 중 L일 수익 1등 → 그게 BIL L일 수익보다 크면 그것, 아니면 dfn(IEF/BIL).
    volsc=True 면 주식 쪽에만 지금 기본 칸 변동성 배율(sc) 곱하고 나머지 BIL. 다음 날 종가부터 · 비용 0.1%.
    → (하루 수익, 주식에 있는 날 True 배열)"""
    allc = list(dict.fromkeys(cols + [dfn, 'BIL']))
    R = C[allc].pct_change().fillna(0.0)
    mom = C[cols].pct_change(L); mb = C['BIL'].pct_change(L)
    topv = mom.max(axis=1); top = mom.fillna(-9e9).idxmax(axis=1)
    W = pd.DataFrame(0.0, index=C.index, columns=allc)
    eq = (topv > mb) & topv.notna()
    for c in cols:
        W.loc[eq & (top == c), c] = 1.0
    W.loc[~eq, dfn] = 1.0
    idx = C.index
    key = pd.Series(idx.to_period('M'), index=idx)
    last = key != key.shift(-1)
    W = W[last.values].reindex(idx).ffill()
    W = W.fillna(0.0)
    W.loc[W.sum(1) == 0, 'BIL'] = 1.0
    if volsc:
        s = pd.Series(sc, index=idx)
        for c in cols:
            W[c] = W[c] * s
        W['BIL'] = W['BIL'] + (1 - W.sum(1))
    Wh = W.shift(1).fillna(W.iloc[0])
    turn = Wh.diff().abs().sum(1).fillna(0.0).values
    r = (Wh.values * R[allc].values).sum(1) - turn * COST
    eqd = (Wh[cols].sum(1) > 0).values
    return r, eqd


def main():
    t0 = time.time()
    os.makedirs("market/lab", exist_ok=True)
    allt = CORE + [t for t in ETF + ['IEF', 'EFA'] if t not in CORE]
    O1, C1 = load(allt)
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
    C1 = C1.reindex(idx).ffill(limit=5); O1 = O1.reindex(idx)
    C1['BIL'] = C1['BIL'].ffill().bfill()
    spy = C1['SPY']
    rb, tb = base_ret(C1[CORE])
    # 지금 기본 칸 변동성 배율 · 국면 C (비교용)
    Rc = C1[CORE].pct_change().fillna(0.0)
    v = (0.5 * Rc['SPY'] + 0.5 * Rc['QQQ']).rolling(20).std() * np.sqrt(252)
    sc = hold_band(np.clip(0.18 / v.bfill().values, 0.5, 1.0))
    m200 = spy.rolling(200).mean(); m50 = spy.rolling(50).mean()
    regC = ((spy > m200) & (m50 > m200) & (m200 > m200.shift(20))).values
    like = (spy / spy.shift(756) - 1 >= 0.30).values
    like_doc = "S&P 3년 +30%↑"
    if extra is not None:
        t = extra.reindex(idx).ffill().values
        like = like & (t >= 4.0); like_doc += " · 미 10년 금리 4%↑"
    like = np.nan_to_num(like, nan=0).astype(bool)
    isM = (idx >= IS0) & (idx <= IS1); osM = idx >= OS0; allM = idx >= IS0
    have = set(C1.columns)
    cols = [t for t in ETF if t in have]
    C = C1[cols]
    win = 252
    brk = (C >= C.rolling(win, min_periods=int(win * 0.8)).max()) & (C.shift(1) < C.shift(1).rolling(win, min_periods=int(win * 0.8)).max())
    order = C.pct_change(63).sub(spy.pct_change(63), axis=0)
    spy_r = spy.pct_change().fillna(0).values
    yr = idx.year

    def ev(r):
        return {"is": stats(r[isM]), "oos": stats(r[osM]), "like": stats(r[like & osM]) if (like & osM).sum() > 60 else None,
                "y2022": round(float((np.prod(1 + r[yr == 2022]) - 1) * 100), 2),
                "y2020": round(float((np.prod(1 + r[yr == 2020]) - 1) * 100), 2)}

    def one(rbase, sleeve=SLEEVE):
        r, _, trades = sim(C, rbase, order, None, brk, allM, sleeve, SLOTS, osM, None)
        e = ev(r)
        e["slot_used_oos_pct"] = round(sim.used * 100, 1) if sim.used is not None else None
        e["trades"] = len(trades); e["avg_trade"] = round(float(np.mean(trades)), 2) if trades else None
        return e

    res = {}; base_alone = {}
    cur = "지금(기본 칸 국면 C)"
    res[cur] = one(rb)
    base_alone["지금 기본 칸"] = ev(rb)
    print("cur", res[cur]["oos"], round(time.time() - t0))
    agree = {}
    for sname, rc in RISKY.items():
        for L in (126, 189, 252):
            for dfn in ('IEF', 'BIL'):
                for vs in (0, 1):
                    rd, eqd = dual_ret(C1, sc, rc, L, dfn, bool(vs))
                    kb = f"{sname}|{L}|{dfn}|{'변동' if vs else '그대로'}"
                    if vs == 0:
                        be = ev(rd); be["eq_days_oos_pct"] = round(float(eqd[osM].mean() * 100), 1)
                        base_alone[kb] = be
                        agree[kb] = round(float((eqd[allM] == regC[allM]).mean() * 100), 1)
                    for mix in (1.0, 0.5):
                        k = f"{kb}|{int(mix * 100)}"
                        res[k] = one(mix * rd + (1 - mix) * rb)
                        print(k, res[k]["oos"], round(time.time() - t0))
    so = ev(spy_r)
    cands = [k for k in res if "|" in k]
    pick = max(cands, key=lambda k: res[k]["is"]["sharpe"])
    sname, L, dfn, vs, mix = pick.split("|"); L = int(L); mix = int(mix) / 100; vsb = vs == '변동'
    shakes = {}
    for lab, (LL, sl) in (("기간×0.8", (int(round(L * 0.8)), SLEEVE)), ("기간×1.2", (int(round(L * 1.2)), SLEEVE)),
                          ("칸×0.8", (L, SLEEVE * 0.8)), ("칸×1.2", (L, SLEEVE * 1.2))):
        rd, _ = dual_ret(C1, sc, RISKY[sname], LL, dfn, vsb)
        e = one(mix * rd + (1 - mix) * rb, sl)
        shakes[lab] = {"oos": e["oos"], "like": e["like"]}
    rd, _ = dual_ret(C1, sc, RISKY[sname], L, dfn, vsb)
    for m2 in ([0.8] if mix == 1.0 else [mix * 0.8, mix * 1.2]):
        e = one(m2 * rd + (1 - m2) * rb)
        shakes[f"섞는 몫 {int(m2 * 100)}%"] = {"oos": e["oos"], "like": e["like"]}
    co = res[cur]["oos"]; po = res[pick]["oos"]; s = so["oos"]

    def ok3(o):
        return bool(o and o["cagr"] - s["cagr"] >= 0.5 and o["mdd"] > s["mdd"] and o["sharpe"] > co["sharpe"])
    shake_ok = all(ok3(v["oos"]) for v in shakes.values())
    verdict = "pass" if (ok3(po) and shake_ok) else ("maybe" if (po["mdd"] > s["mdd"] and (po["sharpe"] >= co["sharpe"] or po["cagr"] >= s["cagr"])) else "reject")
    a = pd.Series([res[k]["is"]["sharpe"] for k in cands]); b = pd.Series([res[k]["oos"]["sharpe"] for k in cands])
    best_oos = max(cands, key=lambda k: res[k]["oos"]["sharpe"])
    lk = idx[like & osM]
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M KST"), "to": str(idx[-1].date()),
         "topic": "#44 듀얼 모멘텀 기본 칸", "is": [IS0, IS1], "oos": [OS0, str(idx[-1].date())],
         "frame": "닮은꼴 틀(k1204_parktrend 와 같음) — 기본 칸 81% + 킥 돌파 칸 19%·E24·252일·자리 5·−5%·+15% 절반·15일·빈 자리 = 기본 칸 · 기본 칸만 바꿈 · 달 끝 판단·다음 날 종가 체결 · 비용 0.1%",
         "grid": "주식 후보 SPY·EFA / SPY·QQQ·EFA / SPY·QQQ × 기간 126·189·252일 × 지킴 IEF·BIL × 변동성 배율 그대로·곱함 × 듀얼 전부(100)·지금 기본 칸과 반반(50) = 72",
         "missing": [t for t in allt if t not in have],
         "like_doc": like_doc, "like_from": str(lk[0].date()) if len(lk) else None, "like_to": str(lk[-1].date()) if len(lk) else None,
         "spy": so, "cur": cur, "pick": pick, "best_oos": best_oos, "res": res, "base_alone": base_alone,
         "agree_with_regC_pct": agree, "shakes": shakes, "shake_ok": shake_ok,
         "n_beat_sharpe": sum(1 for k in cands if res[k]["oos"]["sharpe"] > co["sharpe"]),
         "n_beat_spy_cagr": sum(1 for k in cands if res[k]["oos"]["cagr"] > s["cagr"]),
         "n_all3": sum(1 for k in cands if ok3(res[k]["oos"])), "verdict": verdict,
         "rank_corr_is_oos": round(float(a.rank().corr(b.rank())), 2), "secs": round(time.time() - t0)}
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1)
    print("S&P", s, "| 지금", co, "| 고른", pick, po, "|", verdict, "shake_ok", shake_ok, "secs", R["secs"])


if __name__ == "__main__":
    main()
