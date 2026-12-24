"""📈 12/24 16시 — k1224_etfcap: 🎯 ACC 틀 위 「ETF·생존 편향 없는 손잡이」 상한표 — 주식 칸 최대화(국면·변동성 끔) · 🔴 칸 바꾸기 · 이더리움(ETH) 칸 (레버리지 없음 · 매수 추천 아님)
  (옛 머리말) k1218_semihalf: 🎯 ACC(Q12/11-1 ② 틀) 코어의 나스닥100 절반을 반도체 ETF(SOXX)로 늘 두면 (레버리지 없음 · 매수 추천 아님)
  k1218_dipshift 의 대조군 C_always 가 뒤 +5.17 이라 — 진짜인지(사후 고르기·엔비디아 한 종목 몫) 흔들어 봄
  ① 크기 33~100% ② SMH 로 바꿔 ③ 엔비디아 뺀 반도체 같은 비중 ④ 다른 업종·테마 ETF 를 똑같이 넣은 대조군(사후 고르기 잣대: 앞 1등을 골랐다면 뒤에 얼마)
  ⑤ 흐름 창·비용·하루 늦음·💼 판 ⑥ 해별·비슷한 구간
→ market/lab/k1218_semihalf.json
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
    return B, C, A, R[n55c], CAP[n55c]

OUT = Path("market/lab/k1224_etfcap.json")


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
           "note": "k1224_etfcap · REG_ON = 국면 늘 🟢 · VOL_OFF = 🟢 날 변동성 맞춤 끔 · MAXEQ = 둘 다(주식 칸 최대) · RD_* = 🔴 칸 바꾸기 · E<n> = ETH n% 칸 더(김프 끄개 같이 · ETH-USD 2017-11~) · BE = BTC 칸 절반을 ETH 로 · k1218_semihalf 틀 · _KRW = BTC 칸을 업비트 원화÷원/달러로 잼(2017-09 전 BTC-USD) · _EDV/_ZROZ = 흐름 채권 쪽(ZROZ 2009-11 전은 EDV) · BASE = N55_FIX_h50(Q12/1-1 적용 판) · B<b>_H<문턱> = 코어 b% BTC(김프 5일 평균 이틀 전 > 문턱이면 0) · _NOG 끄개 없음 · "
                   "_c25 비용 0.25% · _s0 흐름 하루 늦음 · P_ 💼 판 · h1 = 2015-07~2020 · h2 = 2021~ · 레버리지 없음 · 매수 추천 아님"}
    B0, Cx, Ax, RN, CAPN = baskets(out)
    from src.conc_bt import SECT, START, IS_END, OOS_START, regimes
    from k1011_size import load, seg
    from src.kick_ideas_bt import ydl, cash_daily, trend_run, TREND_U
    from k1028_qflow import drifts, make, G_CONC, RD_CONC, G_PORT, RD_PORT
    from k1106_exectime3 import run, KEYS
    from k1112_strongcore import yearly
    PLC0 = ["SMH", "XLK", "IGV", "IBB", "XLV", "XLY", "XLF", "XLE", "XLI", "XLP", "XLU", "XLB", "ITA", "XHB", "IYT", "KRE", "XME", "XOP", "MTUM", "VGT", "FDN", "SPY", "IWM"]
    C = load()
    px = ydl(["^IRX", "IEF", "SPY", "QQQ", "GLD", "BTC-USD", "ETH-USD", "KRW=X", "EDV", "ZROZ", "SOXX"] + TREND_U, start="2006-01-01")
    edv = px.pop("EDV")["close"].reindex(C.index).ffill()
    zroz = px.pop("ZROZ")["close"].reindex(C.index).ffill()
    irx = px.pop("^IRX")["close"]
    soxx = px.pop("SOXX")["close"].reindex(C.index).ffill()
    C["IEF"] = px.pop("IEF")["close"].reindex(C.index).ffill()
    btc_raw = px.pop("BTC-USD")["close"]
    eth_raw = px.pop("ETH-USD")["close"]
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
    eth_raw.index = pd.to_datetime(eth_raw.index).tz_localize(None) if getattr(eth_raw.index, 'tz', None) else pd.to_datetime(eth_raw.index)
    eth = eth_raw.reindex(C.index, method='ffill')
    has_eth = eth.notna() & eth.shift(1).notna()
    rEth = eth.pct_change().where(has_eth, 0.0).fillna(0.0)
    out['eth_start'] = str(eth_raw.first_valid_index().date())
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

    def go(nm, w=0.5, b=0.10, H=0.08, base="port", sh=1, cost=0.001, bond="EDV", K=5, src="KRW", bkey="N55_FIX", alt=None, qalt=None, gt=None, gfl=None, sym=None, e=0.0, regx=None, rd=None):
        try:
            t0, fl0, G, Rd = TG[base]
            if rd is not None:
                Rd = rd
            rg = reg if regx is None else regx
            if sym is not None:
                t0 = sym
            vol = rQ.rolling(20).std() * F.A_
            sc = (t0 / vol).clip(upper=1.0, lower=fl0).fillna(1.0)
            if gt is not None:
                scg = pd.Series(1.0, index=C.index) if gt == 'off' else (gt / vol).clip(upper=1.0, lower=(gfl if gfl is not None else fl0)).fillna(1.0)
                sc = sc.where(~rg, scg)
            sig, fs = flow(1.0, sh, K)
            wb = btc_w(b, H) if b > 0 else pd.Series(0.0, index=C.index)
            bkk = B[bkey]
            q_ = rQ
            if qalt is not None:      # C: 나스닥100 몫 안에서 SOXX 로
                q_ = (1 - qalt) * rQ + qalt * rS - cost * 2 * qalt.diff().abs().fillna(0.0)
            stk = (1 - w) * q_ + w * bkk
            if alt is not None:       # A: 눌림 날 주식 몫 전부 X 로 (갈아타는 비용 = 팔고 사고)
                d_, rX, ov = alt
                stk = (1 - d_) * stk + d_ * rX - cost * 2 * ov * d_.diff().abs().fillna(0.0)
            we = (pd.Series(e, index=C.index) * has_eth.astype(float)) if e > 0 else pd.Series(0.0, index=C.index)
            if e > 0 and H is not None and kp is not None:
                we = we.where(~(kp > H), 0.0)
            core = (1 - wb - we) * stk + wb * RBS[src] + we * rEth
            D = pd.DataFrame(0.0, index=C.index, columns=KEYS)
            D["SPY"] = core; D["QQQ"] = core
            D["GLD"] = C["GLD"].pct_change().fillna(0.0)
            D["BND"] = BND[bond]
            D["TRD"] = C["TRD"].pct_change().fillna(0.0)
            nav, td = run(C, Z, D, rg, idx, sc, sig, fs, G, Rd, "c1", cost)
            per = {"is": (START, IS_END), "oos": (OOS_START, END), "h1": ("2015-07-01", "2020-12-31"), "h2": ("2021-01-01", END), "h3": ("2024-01-01", END), "e1": ("2018-01-01", END)}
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

    CB = dict(base="conc")
    on = pd.Series(True, index=C.index)
    go("ACC", **CB); go("ACC_K4", K=4, **CB); go("ACC_c25", cost=0.0025, **CB); go("ACC_s0", sh=0, **CB); go("P_ACC")
    go("ACC_noBTC", b=0.0, **CB)
    # ① 주식 칸 최대화 상한
    go("REG_ON", regx=on, **CB); go("VOL_OFF", gt='off', **CB); go("MAXEQ", regx=on, gt='off', **CB)
    go("VOL_G30", gt=30.0, **CB); go("P_MAXEQ", regx=on, gt='off')
    # ② 🔴 칸 바꾸기
    go("RD_FULL", rd=dict(G_CONC), **CB)
    go("RD_GLD", rd={'SPY': 0.25, 'QQQ': 0.25, 'GLD': 0.25}, **CB)
    go("RD_GLD50", rd={'SPY': 0.25, 'QQQ': 0.25, 'GLD': 0.5}, **CB)
    # ③ ETH 칸
    for e_ in (0.03, 0.05, 0.08, 0.10, 0.12, 0.15):
        go(f"E{int(round(e_*100))}", e=e_, **CB)
    go("E10_NOG", e=0.10, H=None, **CB)
    go("E10_c25", e=0.10, cost=0.0025, **CB); go("E10_K4", e=0.10, K=4, **CB); go("E10_s0", e=0.10, sh=0, **CB)
    go("E10_noBTC", e=0.10, b=0.0, **CB); go("P_E10", e=0.10)
    go("BE", b=0.05, e=0.05, **CB); go("B20", b=0.20, **CB)
    A0 = res['ACC']
    try:
        dd_ = {}
        for nm in res:
            if nm.startswith('ACC') or nm == 'P_ACC' or 'oos' not in res[nm]:
                continue
            bs = 'P_ACC' if nm.startswith('P_') else 'ACC'
            for suf in ('_K4', '_c25', '_s0', '_noBTC'):
                if nm.endswith(suf): bs = 'ACC' + suf
            dd_[nm] = {'vs': bs, **{k_: round(res[nm][k_]['cagr'] - res[bs][k_]['cagr'], 2) for k_ in ('is', 'oos', 'h1', 'h2', 'h3', 'e1')},
                       'oos_mdd': res[nm]['oos']['mdd'], 'h2_mdd': res[nm]['h2']['mdd'], 'oos_sharpe': res[nm]['oos'].get('sharpe'), 'h2_sharpe': res[nm]['h2'].get('sharpe'), 'worst': res[nm]['worst_oos']}
        out['diff'] = dd_
        out['yr_diff_vs_ACC'] = {nm: {y: round(v - A0['yr'].get(y, 0), 1) for y, v in res[nm]['yr'].items()} for nm in ('MAXEQ', 'RD_FULL', 'E5', 'E10', 'BE') if nm in res and 'yr' in res[nm]}
        z_ = {}
        for nm, r_ in (('ETH', rEth), ('BTC', rB), ('QQQ', rQ)):
            n_ = (1 + r_.reindex(idx)).cumprod()
            z_[nm] = {'e1': seg(n_, spy, '2018-01-01', END), 'h2': seg(n_, spy, '2021-01-01', END), 'yr': yearly(n_)}
        out['alone'] = z_
        m_ = idx[idx >= pd.Timestamp('2018-01-01')]
        out['corr'] = {'eth_btc': round(float(rEth.reindex(m_).corr(rB.reindex(m_))), 2), 'eth_qqq': round(float(rEth.reindex(m_).corr(rQ.reindex(m_))), 2)}
    except Exception as e_:
        out['diff_err'] = str(e_)[:200]
    picks = {'a': 'MAXEQ', 'b': 'E10'}
    try:
        spy3 = Ax['SPY'].pct_change(756, fill_method=None)
        tnx = Cx['^TNX'].ffill()
        like = ((spy3 > 0.40) & (tnx > tnx.rolling(252).mean())).astype(float).shift(1).reindex(idx).fillna(0.0) > 0.5
        sim = {'today_like': bool(like.iloc[-1])}
        sp = spy.pct_change().fillna(0)
        for nm in ('P_ACC', 'ACC', *picks.values()):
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
        for nm in ('P_ACC', 'ACC', *picks.values()):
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
