"""📈 12/14 16시 — k1214_bigdoom: Q12/14-1 ③ 확인 — ACC 틀(🎯 코어 BTC 10% 끄개 + EDV)에서 「큰 것 5개」 칸 W50/W75/W100 을
  ① 망한 종목 2개(리먼·워싱턴뮤추얼, k1202_survive 방식 최악 가정) 대입 ② 매년 1개 망함 대입(2008~16) ③ 한 종목씩 빼기(AAPL·MSFT·NVDA·GOOGL·AMZN·META) ④ NVDA+AAPL 같이 빼기
  ⑤ BTC 칸 2024~ 원인(BTC 없는 판·미국 현물 ETF 뒤 2024-01-11~)
  미리 정한 기준(W75/W100 을 ✅ 로 올릴 조건): 망한 2개 대입 판에서 앞 ≥ 같은 대입 W50 · 한 종목 빼기 6판 중 5판 이상 2017~ +1 이상(W100) · NVDA+AAPL 빼기 2021~ ≥0
  레버리지 없음 · 매수 추천 아님
→ market/lab/k1214_bigdoom.json
"""
from __future__ import annotations
import datetime as dt, json, sys, os, signal, importlib.util, time
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1])); sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd


def _bye(*_):
    print('시간 초과 25분 — 스스로 끝냄', flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1500)
except Exception:
    pass

spec = importlib.util.spec_from_file_location('pt', HERE / 'k1204_pittop.py')
P = importlib.util.module_from_spec(spec); spec.loader.exec_module(P)
F = P.F; T = P.T


DOOM = {'LEH': ('2008-05-30', '2008-09-15'), 'WM': ('2008-05-30', '2008-09-26')}


def add_doom(R, M, names, yearly=False):
    R = R.copy(); M = M.copy(); evs = []
    if yearly:
        for y in range(2008, 2017):
            p0, d0 = (f'{y}-05-30', f'{y}-08-15') if y == 2008 else (f'{y}-03-25', f'{y}-05-15')
            evs.append((f'Y{y}', p0, d0))
    else:
        evs = [(n,) + DOOM[n] for n in names]
    for nm, p0, d0 in evs:
        col = 'X_' + nm
        r = pd.Series(np.nan, index=R.index)
        p0t = R.index[R.index >= pd.Timestamp(p0)][0]; d0t = R.index[R.index >= pd.Timestamp(d0)][0]
        r.loc[p0t:d0t] = 0.0; r.loc[d0t] = -1.0
        m = pd.Series(np.nan, index=M.index); m.loc[p0t:R.index[R.index.get_loc(d0t) - 1]] = 1e18
        R[col] = r; M[col] = m
    return R, M


def baskets(out):
    C, A, V, sh, src = F.load_all()
    names_all = [t for t in F.ALL if t in A.columns and A[t].notna().sum() > 250]
    R = A[names_all].pct_change(fill_method=None)
    capn = [t for t in names_all if t in sh]
    n55c = [t for t in F.N55 if t in capn]
    g = sh.get('GOOGL')
    lastg = float(C['GOOGL'].dropna().iloc[-1]) if 'GOOGL' in C else None
    out['googl'] = {'shares_bn_raw': round(g / 1e9, 2) if g else None, 'mcap_bn_raw': round(g * lastg / 1e9, 1) if g else None,
                    'fix_rule': '주식 수 > 180억이면 ÷2'}
    B = {}
    s2 = dict(sh)
    if g and g > 18e9:
        s2['GOOGL'] = g / 2.0
    CAP = C[capn] * pd.Series({t: s2[t] for t in capn})
    Rn = R[n55c]; Mn = CAP[n55c]
    RS2, MS2 = add_doom(Rn, Mn, ['LEH', 'WM'])
    RY, MY = add_doom(Rn, Mn, [], yearly=True)
    specs = [('N55_FIX', Rn, Mn, ()), ('S2', RS2, MS2, ()), ('Y1', RY, MY, ()), ('NO_NVDA_AAPL', Rn, Mn, ('NVDA', 'AAPL')),
             ('S2_NO_NVDA_AAPL', RS2, MS2, ('NVDA', 'AAPL'))]
    for x in ('AAPL', 'MSFT', 'NVDA', 'GOOGL', 'AMZN', 'META'):
        specs.append(('NO_' + x, Rn, Mn, (x,)))
    for nm, Rx, Mx, ex in specs:
        lg = {}
        b = T.basket(Rx, Mx, 5, 'ew', 'Q', 0.001, start='2008-06-02', excl=ex, log=lg)
        B[nm] = b.pct_change().fillna(0.0)
        out.setdefault('turn', {})[nm] = b.attrs.get('turn_per_year')
        if nm in ('S2', 'Y1'):
            out.setdefault('doom_picked', {})[nm] = {k: v for k, v in lg.items() if any(str(z).startswith('X_') for z in (v or []))}
    out['googl']['fix_applied_half'] = bool(g and g > 18e9)
    return B, C, A

OUT = Path("market/lab/k1214_bigdoom.json")


def upbit_krw():
    import requests
    rows = {}; to = None
    for _ in range(25):
        q = {'market': 'KRW-BTC', 'count': 200}
        if to:
            q['to'] = to
        r = requests.get('https://api.upbit.com/v1/candles/days', params=q, timeout=20)
        js = r.json()
        if not isinstance(js, list) or not js:
            break
        for x in js:
            rows[x['candle_date_time_utc'][:10]] = float(x['trade_price'])
        to = js[-1]['candle_date_time_utc'].replace('T', ' ')
        time.sleep(0.15)
        if len(js) < 200:
            break
    s = pd.Series(rows); s.index = pd.to_datetime(s.index)
    return s.sort_index()


def main():
    res = {}; navs = {}
    out = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "res": res,
           "note": "k1214_bigdoom · S2 = 망한 2개(리먼·WM, 뽑힐 수 있는 날 시총 맨 위 · 망한 날 −100%) · Y1 = 2008~16 매년 1개 망함 · NO_x = x 빼고 상위 5 · W<n> = 코어(BTC 뺀) 안 바구니 몫 · NOBTC = BTC 칸 0 · _KRW = BTC 칸을 업비트 원화÷원/달러로 잼(2017-09 전 BTC-USD) · _EDV/_ZROZ = 흐름 채권 쪽(ZROZ 2009-11 전은 EDV) · BASE = N55_FIX_h50(Q12/1-1 적용 판) · B<b>_H<문턱> = 코어 b% BTC(김프 5일 평균 이틀 전 > 문턱이면 0) · _NOG 끄개 없음 · "
                   "_c25 비용 0.25% · _s0 흐름 하루 늦음 · P_ 💼 판 · h1 = 2015-07~2020 · h2 = 2021~ · 레버리지 없음 · 매수 추천 아님"}
    B0, Cx, Ax = baskets(out)
    from src.conc_bt import SECT, START, IS_END, OOS_START, regimes
    from k1011_size import load, seg
    from src.kick_ideas_bt import ydl, cash_daily, trend_run, TREND_U
    from k1028_qflow import drifts, make, G_CONC, RD_CONC, G_PORT, RD_PORT
    from k1106_exectime3 import run, KEYS
    from k1112_strongcore import yearly
    C = load()
    px = ydl(["^IRX", "IEF", "SPY", "QQQ", "GLD", "BTC-USD", "KRW=X", "EDV", "ZROZ"] + TREND_U, start="2006-01-01")
    edv = px.pop("EDV")["close"].reindex(C.index).ffill()
    zroz = px.pop("ZROZ")["close"].reindex(C.index).ffill()
    irx = px.pop("^IRX")["close"]
    C["IEF"] = px.pop("IEF")["close"].reindex(C.index).ffill()
    btc_raw = px.pop("BTC-USD")["close"]
    krw = px.pop("KRW=X")["close"]
    for k in ["SPY", "QQQ", "GLD"]:
        px.pop(k, None)
    C["TLT"] = px["TLT"]["close"].reindex(C.index).ffill()
    allidx = pd.DatetimeIndex(sorted(set().union(*[set(px[s].index) for s in TREND_U if s in px])))
    cdl = cash_daily(irx, allidx)
    common = max(px[s].index[0] for s in TREND_U if s in px)
    reg = regimes(C["SPY"], C[[t for t in SECT if t in C.columns]])["A"].reindex(C.index).fillna(False).astype(bool)
    idx = C.index[C.index >= pd.Timestamp(START)]
    spy = C["SPY"].reindex(idx); END = str(idx[-1].date())
    s, _, _ = trend_run({k: px[k] for k in TREND_U if k in px}, cdl, 100, 50, "risk", start=str(common.date()))
    C["TRD"] = (1 + s.reindex(C.index).fillna(0.0)).cumprod()
    DM, DQ = drifts(C)
    rQ = C["QQQ"].pct_change().fillna(0.0)
    rT = C["TLT"].pct_change().fillna(0.0)
    rE = edv.pct_change().fillna(0.0)
    rZ = zroz.pct_change()
    BND = {"TLT": rT, "EDV": rE, "ZROZ": rZ.where(zroz.notna() & zroz.shift(1).notna(), rE).fillna(0.0)}
    out['bond_start'] = {'EDV': str(edv.first_valid_index().date()), 'ZROZ': str(zroz.first_valid_index().date())}
    B = {k: v.reindex(C.index).fillna(0.0) for k, v in B0.items()}
    bk = B["N55_FIX"]

    # BTC: 주식 거래일 종가로 맞춤(주말 몫은 다음 거래일에 들어감)
    btc_raw.index = pd.to_datetime(btc_raw.index).tz_localize(None) if getattr(btc_raw.index, 'tz', None) else pd.to_datetime(btc_raw.index)
    btc = btc_raw.reindex(C.index, method='ffill')
    rB = btc.pct_change()
    has_btc = btc.notna() & btc.shift(1).notna()
    rB = rB.where(has_btc, 0.0).fillna(0.0)
    out['btc_start'] = str(btc_raw.first_valid_index().date())
    # 김프
    kp = None
    try:
        up = upbit_krw()
        krw.index = pd.to_datetime(krw.index).tz_localize(None) if getattr(krw.index, 'tz', None) else pd.to_datetime(krw.index)
        dd = pd.concat({'up': up, 'usd': btc_raw, 'fx': krw.reindex(btc_raw.index, method='ffill')}, axis=1).dropna()
        kpd = dd['up'] / (dd['usd'] * dd['fx']) - 1
        kp5 = kpd.rolling(5).mean()
        kp = kp5.reindex(C.index, method='ffill').shift(2)
        out['kimchi'] = {'upbit_days': int(len(up)), 'from': str(up.index[0].date()), 'mean_pct': round(float(kpd.mean()) * 100, 2),
                         'max_pct': round(float(kpd.max()) * 100, 1), 'last_pct': round(float(kpd.iloc[-1]) * 100, 2),
                         'yr_mean': {str(y): round(float(v) * 100, 1) for y, v in kpd.groupby(kpd.index.year).mean().items()}}
    except Exception as e:
        out['kimchi_err'] = str(e)[:300]
        print('김프 자료 실패', e, flush=True)

    rBK = rB.copy()
    try:
        upu = (up / krw.reindex(up.index, method='ffill')).dropna()
        upc = upu.reindex(C.index, method='ffill')
        ok = upc.notna() & upc.shift(1).notna()
        rU = upc.pct_change()
        rBK = rB.where(~ok, rU).fillna(0.0)
        out['krw_from'] = str(upu.index[0].date())
        out['krw_vs_usd_yr'] = {str(y): {'usd': round(float((1 + rB[rB.index.year == y]).prod() - 1) * 100, 1),
                                         'krw_in_usd': round(float((1 + rBK[rBK.index.year == y]).prod() - 1) * 100, 1)}
                                for y in range(2017, int(END[:4]) + 1)}
    except Exception as e:
        out['krw_err'] = str(e)[:300]; print('원화 BTC 실패', e, flush=True)
    RBS = {'USD': rB, 'KRW': rBK}

    Z = pd.DataFrame(0.0, index=C.index, columns=KEYS)
    FL = {}

    def flow(f=1.0, sh=1, K=5):
        key = (f, sh, K)
        if key not in FL:
            ms_, fs_ = make(C, DM, DQ, f=f, K=K)
            FL[key] = (ms_.shift(-sh).fillna(0.0), fs_.shift(-sh).fillna(0.0))
        return FL[key]

    TG = {"conc": (22.0, 0.70, G_CONC, RD_CONC), "port": (15.0, 0.30, G_PORT, RD_PORT)}

    def btc_w(b, H):
        w = pd.Series(b, index=C.index) * has_btc.astype(float)
        if H is not None and kp is not None:
            w = w.where(~(kp > H), 0.0)
        return w

    def go(nm, w=0.5, b=0.10, H=0.08, base="conc", sh=1, cost=0.001, bond="EDV", K=5, src="KRW", bkey="N55_FIX"):
        try:
            t0, fl0, G, Rd = TG[base]
            sc = (t0 / (rQ.rolling(20).std() * F.A_)).clip(upper=1.0, lower=fl0).fillna(1.0)
            sig, fs = flow(1.0, sh, K)
            wb = btc_w(b, H) if b > 0 else pd.Series(0.0, index=C.index)
            bkk = B[bkey]
            core = (1 - wb) * ((1 - w) * rQ + w * bkk) + wb * RBS[src]
            D = pd.DataFrame(0.0, index=C.index, columns=KEYS)
            D["SPY"] = core; D["QQQ"] = core
            D["GLD"] = C["GLD"].pct_change().fillna(0.0)
            D["BND"] = BND[bond]
            D["TRD"] = C["TRD"].pct_change().fillna(0.0)
            nav, td = run(C, Z, D, reg, idx, sc, sig, fs, G, Rd, "c1", cost)
            per = {"is": (START, IS_END), "oos": (OOS_START, END), "h1": ("2015-07-01", "2020-12-31"), "h2": ("2021-01-01", END), "h3": ("2024-01-01", END)}
            r = {k: seg(nav, spy, a, b_) for k, (a, b_) in per.items()}
            yr = yearly(nav)
            r.update({"yr": yr, "worst_oos": min(v for y, v in yr.items() if int(y) >= 2017),
                      "btc_avg_w_oos": round(float(wb.loc[OOS_START:].mean()) * 100, 1)})
            res[nm] = r; navs[nm] = nav
            print(nm, "앞", r["is"]["cagr"], "| 뒤", r["oos"]["cagr"], r["oos"]["mdd"], r["oos"].get("sharpe"),
                  "| h1", r["h1"]["cagr"], "h2", r["h2"]["cagr"], r["h2"]["mdd"], "최악", r["worst_oos"], flush=True)
        except Exception as e:
            res[nm] = {"err": str(e)[:200]}; print(nm, "ERR", str(e)[:200], flush=True)
        OUT.parent.mkdir(parents=True, exist_ok=True)
        OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")

    go("BASE", b=0.0, bond="TLT", src="USD")
    for bk_ in ('N55_FIX', 'S2', 'Y1', 'NO_NVDA_AAPL', 'S2_NO_NVDA_AAPL'):
        for w in (0.5, 0.75, 1.0):
            go(f"{bk_}|W{int(w*100)}", w=w, bkey=bk_)
    for x in ('AAPL', 'MSFT', 'NVDA', 'GOOGL', 'AMZN', 'META'):
        for w in (0.5, 1.0):
            go(f"NO_{x}|W{int(w*100)}", w=w, bkey='NO_' + x)
    go("NOBTC|W50", w=0.5, b=0.0)
    go("NOBTC|W100", w=1.0, b=0.0)
    go("NOGATE|W50", w=0.5, H=None)
    try:
        def d(a, b_, k):
            return round(res[a][k]['cagr'] - res[b_][k]['cagr'], 2)
        dd_ = {}
        for nm in res:
            if '|' not in nm or 'oos' not in res[nm]:
                continue
            bk_, wt = nm.split('|')
            for vs in (bk_ + '|W50', 'N55_FIX|' + wt, 'N55_FIX|W50'):
                if vs != nm and 'oos' in res.get(vs, {}):
                    dd_[nm + ' vs ' + vs] = {k: d(nm, vs, k) for k in ('is', 'oos', 'h1', 'h2', 'h3')}
        out['diff'] = dd_
        out['yr'] = {nm: res[nm]['yr'] for nm in res if 'yr' in res[nm]}
        # BTC 칸 몫: ACC(W50) − NOBTC(W50), 현물 ETF 뒤
        if 'N55_FIX|W50' in navs and 'NOBTC|W50' in navs:
            a = navs['N55_FIX|W50'].pct_change().fillna(0); b_ = navs['NOBTC|W50'].pct_change().fillna(0)
            o = {}
            for nmp, (s0, e0) in {'2021~2023': ('2021-01-01', '2023-12-31'), '2024-01-11~': ('2024-01-11', END), '2025~': ('2025-01-01', END)}.items():
                aa = (1 + a.loc[s0:e0]).prod(); bb = (1 + b_.loc[s0:e0]).prod(); n = max(len(a.loc[s0:e0]) / 252, 0.1)
                o[nmp] = {'with_btc_ann': round((aa ** (1 / n) - 1) * 100, 2), 'no_btc_ann': round((bb ** (1 / n) - 1) * 100, 2)}
            br = rBK.loc['2015-01-01':]
            core_r = navs['NOBTC|W50'].pct_change().reindex(br.index).fillna(0)
            o['btc_core_corr_yr'] = {str(y): round(float(br[br.index.year == y].corr(core_r[core_r.index.year == y])), 2) for y in range(2017, int(END[:4]) + 1)}
            o['btc_yr_krw'] = {str(y): round(float((1 + br[br.index.year == y]).prod() - 1) * 100, 1) for y in range(2017, int(END[:4]) + 1)}
            out['btc_part'] = o
    except Exception as e:
        out['diff_err'] = str(e)[:200]
    try:
        spy3 = Ax['SPY'].pct_change(756, fill_method=None)
        tnx = Cx['^TNX'].ffill()
        like = ((spy3 > 0.40) & (tnx > tnx.rolling(252).mean())).astype(float).shift(1).reindex(idx).fillna(0.0) > 0.5
        sim = {'today_like': bool(like.iloc[-1])}
        sp = spy.pct_change().fillna(0)
        for nm in ('BASE', 'N55_FIX|W50', 'N55_FIX|W100', 'S2|W100', 'NO_NVDA_AAPL|W100', 'NO_NVDA_AAPL|W50'):
            if nm not in navs:
                continue
            rp = navs[nm].reindex(idx).pct_change().fillna(0)
            mm = like.loc[OOS_START:]; dd = mm[mm].index
            sim[nm] = {'days': int(len(dd)), 'like_ann': round(float(rp.reindex(dd).mean()) * 252 * 100, 1),
                       'other_ann': round(float(rp.loc[mm.index][~mm].mean()) * 252 * 100, 1)}
        mm = like.loc[OOS_START:]; dd = mm[mm].index
        sim['SPY'] = {'days': int(len(dd)), 'like_ann': round(float(sp.reindex(dd).mean()) * 252 * 100, 1)}
        out['similar(뒤 · 3년 +40%·금리 오름세 날)'] = sim
        s2 = {}
        for nm in ('BASE', 'N55_FIX|W50', 'N55_FIX|W100', 'S2|W100', 'NO_NVDA_AAPL|W100', 'NO_NVDA_AAPL|W50'):
            if nm in navs:
                s2[nm] = seg(navs[nm], spy, '2022-10-01', END)
        s2['SPY'] = seg(spy, spy, '2022-10-01', END)
        out['since_2022_10'] = s2
    except Exception as e:
        out['similar_err'] = str(e)[:200]
    out['spy'] = {k_: seg(spy, spy, a, b) for k_, (a, b) in {"is": (START, IS_END), "oos": (OOS_START, END),
                                                            "h1": ("2015-07-01", "2020-12-31"), "h2": ("2021-01-01", END)}.items()}
    out['spy_yr'] = yearly(spy); out['from'] = START; out['to'] = END
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")


if __name__ == "__main__":
    main()
