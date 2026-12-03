"""🌙 12/3 킥 밤 연구 #42 🌐 돌파 무리 넓히기
Asness·Moskowitz·Pedersen 2013 「Value and Momentum Everywhere」 — 모멘텀은 나라·자산군을 가리지 않음.
질문: 킥 돌파 칸의 무리(섹터·테마 ETF 24개)에 나라 ETF·채권·원자재 ETF 를 더하면 빈 자리가 줄고 S&P 를 안전하게 이기나?
틀은 k1130_overnight.py 닮은꼴과 같음 · 결과: market/lab/k1203_widen.json
"""
"""(옛 머리말) 🌙 11/30 킥 밤 연구 #41 🌃 밤사이 강한 돌파 먼저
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

OUT = "market/lab/k1203_widen.json"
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


def sim(C, rb, order, cut_rank, brk, days, sleeve=SLEEVE, slots=SLOTS, umask=None):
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



COUNTRY = ['EFA', 'EEM', 'VGK', 'EWJ', 'EWG', 'EWU', 'EWQ', 'EWY', 'EWT', 'EWA', 'EWC', 'EWH', 'EWZ', 'EWW', 'FXI', 'INDA', 'EWS', 'EWL']
BONDCOM = ['TLT', 'IEF', 'TIP', 'LQD', 'HYG', 'EMB', 'SLV', 'DBC', 'USO', 'UNG', 'DBA', 'GDX']


def main():
    t0 = time.time()
    os.makedirs("market/lab", exist_ok=True)
    allt = CORE + [t for t in ETF + COUNTRY + BONDCOM if t not in CORE]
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
    like = (spy / spy.shift(756) - 1 >= 0.30).values
    like_doc = "S&P 3년 +30%↑"
    if extra is not None:
        t = extra.reindex(idx).ffill().values
        like = like & (t >= 4.0); like_doc += " · 미 10년 금리 4%↑"
    like = np.nan_to_num(like, nan=0).astype(bool)
    isM = (idx >= IS0) & (idx <= IS1); osM = idx >= OS0; allM = idx >= IS0
    yrs_os = osM.sum() / 252
    have = set(C1.columns)
    U = {"E24": [t for t in ETF if t in have]}
    U["E+나라"] = U["E24"] + [t for t in COUNTRY if t in have]
    U["E+채권원자재"] = U["E24"] + [t for t in BONDCOM + ['GLD'] if t in have]
    U["E+모두"] = U["E+나라"] + [t for t in BONDCOM + ['GLD'] if t in have]
    spy_r = spy.pct_change().fillna(0).values

    def ev(r):
        return {"is": stats(r[isM]), "oos": stats(r[osM]), "like": stats(r[like & osM]) if (like & osM).sum() > 60 else None}

    cache = {}

    def one(u, win, slots, sleeve=SLEEVE, order_kind='rel'):
        cols = U[u]; C = C1[cols]
        brk = (C >= C.rolling(win, min_periods=int(win * 0.8)).max()) & (C.shift(1) < C.shift(1).rolling(win, min_periods=int(win * 0.8)).max())
        order = C.pct_change(63).sub(spy.pct_change(63), axis=0)
        r, _, trades = sim(C, rb, order, None, brk, allM, sleeve, slots, osM)
        used = sim.used
        _, tsum, _ = sim(C, rb, order, None, brk, osM, sleeve, slots)
        turn = round(tsum / yrs_os * 100 + float(tb[osM].sum()) * (1 - sleeve) / yrs_os * 100)
        nb = brk.values[osM].sum(1)
        e = ev(r); e["oos"]["turn"] = turn
        e["trades"] = len(trades); e["avg_trade"] = round(float(np.mean(trades)), 2) if trades else None
        e["win"] = round(float((np.array(trades) > 0).mean() * 100)) if trades else None
        e["slot_used_oos_pct"] = round(used * 100, 1) if used is not None else None
        e["brk_per_day_oos"] = round(float(nb.mean()), 2); e["n_tk"] = len(cols)
        return e, r

    res = {}; rets = {}
    for u in U:
        for win in (126, 252):
            for slots in (5, 8):
                k = f"{u}|{win}|{slots}"
                res[k], rets[k] = one(u, win, slots)
                print(k, res[k]["oos"], round(time.time() - t0))
    cur = "E24|252|5"
    so = {"is": stats(spy_r[isM]), "oos": stats(spy_r[osM]), "like": stats(spy_r[like & osM])}
    cands = [k for k in res if k != cur]
    pick = max(cands, key=lambda k: res[k]["is"]["sharpe"])
    u, win, slots = pick.split("|"); win = int(win); slots = int(slots)
    shakes = {}
    for lab, a in (("돌파기간×0.8", (u, int(round(win * 0.8)), slots)), ("돌파기간×1.2", (u, int(round(win * 1.2)), slots)),
                   ("자리×0.8", (u, win, max(2, int(round(slots * 0.8))))), ("자리×1.2", (u, win, int(round(slots * 1.2)))),
                   ("칸×0.8", (u, win, slots, SLEEVE * 0.8)), ("칸×1.2", (u, win, slots, SLEEVE * 1.2))):
        e, _ = one(*a)
        shakes[lab] = {"oos": e["oos"], "like": e["like"]}
    co = res[cur]["oos"]; po = res[pick]["oos"]; s = so["oos"]

    def ok3(o):
        return bool(o and o["cagr"] - s["cagr"] >= 0.5 and o["mdd"] > s["mdd"] and o["sharpe"] > co["sharpe"])
    shake_ok = all(ok3(v["oos"]) for v in shakes.values())
    verdict = "pass" if (ok3(po) and shake_ok) else ("maybe" if (po["mdd"] > s["mdd"] and (po["sharpe"] >= co["sharpe"] or po["cagr"] >= s["cagr"])) else "reject")
    ks = cands
    a = pd.Series([res[k]["is"]["sharpe"] for k in ks]); b = pd.Series([res[k]["oos"]["sharpe"] for k in ks])
    lk = idx[like & osM]
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M KST"), "to": str(idx[-1].date()),
         "topic": "#42 돌파 무리 넓히기", "is": [IS0, IS1], "oos": [OS0, str(idx[-1].date())],
         "frame": "닮은꼴 틀(k1130_overnight 와 같음) — 기본 칸 81%(국면 C·변동성 맞춤) + 킥 돌파 칸 19%·−5%·+15% 절반·15일·빈 자리 park · 순서 63일 S&P 대비 · 다음 날 종가 체결 · 비용 0.1%",
         "grid": "무리 E24 / +나라 ETF 18 / +채권·원자재 13 / 모두 × 돌파 기간 126·252일 × 자리 5·8 = 16 (지금 = E24|252|5)",
         "universes": {k: len(v) for k, v in U.items()}, "missing": [t for t in allt if t not in have],
         "like_doc": like_doc, "like_from": str(lk[0].date()) if len(lk) else None, "like_to": str(lk[-1].date()) if len(lk) else None,
         "base_only": ev(rb), "spy": so, "cur": cur, "pick": pick, "res": res, "shakes": shakes, "shake_ok": shake_ok,
         "n_beat_sharpe": sum(1 for k in cands if res[k]["oos"]["sharpe"] > co["sharpe"]),
         "n_all3": sum(1 for k in cands if ok3(res[k]["oos"])), "verdict": verdict,
         "rank_corr_is_oos": round(float(a.rank().corr(b.rank())), 2), "secs": round(time.time() - t0)}
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1)
    print("S&P", s, "| 지금", co, "| 고른", pick, po, "|", verdict, "shake_ok", shake_ok, "secs", R["secs"])


if __name__ == "__main__":
    main()
