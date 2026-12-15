"""📈 12/15 12시 — k1215_portgreen: 💼(P_ACC = 💼 틀 + Q12/11-1 ② 코어) 의 변동성 맞춤을 「국면 🟢(S&P 200일선 위)일 때만 느슨하게」 — 🟢 목표 18/22/30/끔 · 🔴 는 지금 💼 그대로(목표 15·아래 한도 0.3)
  비교: 대칭 다이얼(🟢·🔴 모두 목표 16.5~25) — 같은 낙폭·변동성에서 비대칭이 대칭보다 나은지
  미리 정한 고르기: 앞 2008-07~16 연수익 1등 🟢 목표(낙폭 −20 넘으면 제외) → 뒤 2017~ 시험 · 흔들기 ±20%·K4·0.25%·하루 늦음·BTC 없음
  레버리지 없음(배율 ≤ 1) · 매수 추천 아님
→ market/lab/k1215_portgreen.json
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
    for tag in ('RAW', 'HALF', 'FIX'):
        s2 = dict(sh)
        if g:
            if tag == 'HALF' or (tag == 'FIX' and g > 18e9):
                s2['GOOGL'] = g / 2.0
        CAP = C[capn] * pd.Series({t: s2[t] for t in capn})
        lg = {}
        b = T.basket(R[n55c], CAP[n55c], 5, 'ew', 'Q', 0.001, start='2008-06-02', log=lg)
        B[f'N55_{tag}'] = b.pct_change().fillna(0.0)
        out.setdefault('turn', {})[f'N55_{tag}'] = b.attrs.get('turn_per_year')
        if tag == 'FIX':
            out.setdefault('picks', {})['N55_FIX_Q'] = {k: v for k, v in lg.items()}
            for nm, kw in (('N55_FIX_M', dict(freq='M', wt='ew', excl=())), ('N55_FIX_CW', dict(freq='Q', wt='cw', excl=())),
                           ('N55_FIX_NONV', dict(freq='Q', wt='ew', excl=('NVDA',)))):
                lg2 = {}
                b2 = T.basket(R[n55c], CAP[n55c], 5, kw['wt'], kw['freq'], 0.001, start='2008-06-02', excl=kw['excl'], log=lg2)
                B[nm] = b2.pct_change().fillna(0.0)
                out['turn'][nm] = b2.attrs.get('turn_per_year')
                if nm == 'N55_FIX_M':
                    ks = sorted(lg2); ch = sum(1 for a, c in zip(ks, ks[1:]) if set(lg2[a]) != set(lg2[c]))
                    out['m_changes'] = {'months': len(ks), 'changed': ch}
    out['googl']['fix_applied_half'] = bool(g and g > 18e9)
    return B, C, A

OUT = Path("market/lab/k1215_portgreen.json")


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
           "note": "k1215_portgreen · _KRW = BTC 칸을 업비트 원화÷원/달러로 잼(2017-09 전 BTC-USD) · _EDV/_ZROZ = 흐름 채권 쪽(ZROZ 2009-11 전은 EDV) · BASE = N55_FIX_h50(Q12/1-1 적용 판) · B<b>_H<문턱> = 코어 b% BTC(김프 5일 평균 이틀 전 > 문턱이면 0) · _NOG 끄개 없음 · "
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

    def go(nm, w=0.5, b=0.10, H=0.08, base="port", sh=1, cost=0.001, bond="EDV", K=5, src="KRW", bkey="N55_FIX", gt=None, gfl=None, sym=None):
        try:
            t0, fl0, G, Rd = TG[base]
            if sym is not None:
                t0 = sym
            vol = rQ.rolling(20).std() * F.A_
            sc = (t0 / vol).clip(upper=1.0, lower=fl0).fillna(1.0)
            if gt is not None:
                scg = pd.Series(1.0, index=C.index) if gt == 'off' else (gt / vol).clip(upper=1.0, lower=(gfl if gfl is not None else fl0)).fillna(1.0)
                sc = sc.where(~reg, scg)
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
                      "sc_avg_oos": round(float(sc.reindex(idx).loc[OOS_START:].mean()) * 100, 1),
                      "sc_avg_green_oos": round(float(sc.reindex(idx).loc[OOS_START:][reg.reindex(idx).loc[OOS_START:]].mean()) * 100, 1)})
            res[nm] = r; navs[nm] = nav
            print(nm, "앞", r["is"]["cagr"], r["is"]["mdd"], "| 뒤", r["oos"]["cagr"], r["oos"]["mdd"], r["oos"].get("sharpe"),
                  "| h2", r["h2"]["cagr"], r["h2"]["mdd"], "최악", r["worst_oos"], "배율", r["sc_avg_oos"], flush=True)
        except Exception as e:
            res[nm] = {"err": str(e)[:200]}; print(nm, "ERR", str(e)[:200], flush=True)
        OUT.parent.mkdir(parents=True, exist_ok=True)
        OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")

    go("ACC", base="conc")
    go("P_ACC")
    for g in (18, 22, 30, 'off'):
        go(f"PG{g}", gt=g)
    for g in (22, 30):
        go(f"PG{g}F70", gt=g, gfl=0.7)
    for t in (16.5, 18, 20, 22, 25):
        go(f"PS{t}", sym=t)
    # 미리 정한 고르기: 앞 1등(앞 낙폭 −20 보다 얕은 것만)
    cands = [n for n in res if n.startswith('PG') and 'is' in res[n] and res[n]['is']['mdd'] > -20]
    pick = max(cands, key=lambda n: res[n]['is']['cagr']) if cands else 'PGoff'
    out['pick'] = pick
    gsel = pick[2:].replace('F70', '')
    gfl = 0.7 if pick.endswith('F70') else None
    gnum = None if gsel == 'off' else float(gsel)
    if gnum is not None:
        go(pick + "_m20", gt=gnum * 0.8, gfl=gfl); go(pick + "_p20", gt=gnum * 1.2, gfl=gfl)
    else:
        go(pick + "_g40", gt=40.0)
    gg = 'off' if gnum is None else gnum
    go(pick + "_K4", gt=gg, gfl=gfl, K=4); go("P_ACC_K4", K=4)
    go(pick + "_c25", gt=gg, gfl=gfl, cost=0.0025); go("P_ACC_c25", cost=0.0025)
    go(pick + "_s0", gt=gg, gfl=gfl, sh=0); go("P_ACC_s0", sh=0)
    go(pick + "_noBTC", gt=gg, gfl=gfl, b=0.0); go("P_ACC_noBTC", b=0.0)
    go(pick + "_TLT", gt=gg, gfl=gfl, bond="TLT"); go("P_ACC_TLT", bond="TLT")
    go(pick + "_w0", gt=gg, gfl=gfl, w=0.0, b=0.0, bond="TLT", src="USD"); go("P_w0", w=0.0, b=0.0, bond="TLT", src="USD")
    try:
        def d(a, bs, k):
            return round(res[a][k]['cagr'] - res[bs][k]['cagr'], 2)
        dd_ = {}
        for nm in res:
            if not nm.startswith('PG') and not nm.startswith('PS'):
                continue
            bs = 'P_ACC'
            for suf in ('_K4', '_c25', '_s0', '_noBTC', '_TLT'):
                if nm.endswith(suf):
                    bs = 'P_ACC' + suf
            if nm.endswith('_w0'):
                bs = 'P_w0'
            if 'oos' in res.get(nm, {}) and 'oos' in res.get(bs, {}):
                dd_[nm] = {'vs': bs, **{k: d(nm, bs, k) for k in ('is', 'oos', 'h1', 'h2', 'h3')},
                           'oos_mdd': res[nm]['oos']['mdd'], 'base_oos_mdd': res[bs]['oos']['mdd'], 'is_mdd': res[nm]['is']['mdd'],
                           'oos_vol': res[nm]['oos']['vol'], 'oos_sharpe': res[nm]['oos']['sharpe'], 'worst': res[nm].get('worst_oos')}
        out['diff'] = dd_
        out['yr_diff_vs_P_ACC'] = {nm: {y: round(v - res['P_ACC']['yr'].get(y, 0), 1) for y, v in res[nm]['yr'].items()}
                                    for nm in [out.get('pick'), 'PGoff', 'PG22', 'PS22', 'ACC'] if nm and 'yr' in res.get(nm, {})}
    except Exception as e:
        out['diff_err'] = str(e)[:200]
    try:
        spy3 = Ax['SPY'].pct_change(756, fill_method=None)
        tnx = Cx['^TNX'].ffill()
        like = ((spy3 > 0.40) & (tnx > tnx.rolling(252).mean())).astype(float).shift(1).reindex(idx).fillna(0.0) > 0.5
        sim = {'today_like': bool(like.iloc[-1])}
        sp = spy.pct_change().fillna(0)
        for nm in ('P_ACC', 'ACC', out.get('pick'), 'PGoff', 'PS22'):
            if not nm or nm not in navs:
                continue
            rp = navs[nm].reindex(idx).pct_change().fillna(0)
            mm = like.loc[OOS_START:]; dd = mm[mm].index
            sim[nm] = {'days': int(len(dd)), 'like_ann': round(float(rp.reindex(dd).mean()) * 252 * 100, 1),
                       'other_ann': round(float(rp.loc[mm.index][~mm].mean()) * 252 * 100, 1)}
        mm = like.loc[OOS_START:]; dd = mm[mm].index
        sim['SPY'] = {'days': int(len(dd)), 'like_ann': round(float(sp.reindex(dd).mean()) * 252 * 100, 1)}
        out['similar(뒤 · 3년 +40%·금리 오름세 날)'] = sim
        s2 = {}
        for nm in ('P_ACC', 'ACC', out.get('pick'), 'PGoff', 'PS22'):
            if nm and nm in navs:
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
