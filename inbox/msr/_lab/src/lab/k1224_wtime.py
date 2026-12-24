"""📈 12/24 12시 — k1224_wtime: 🎯 ACC 코어 안 「큰 것 5개」 칸 크기(w)를 상대 추세로 오르내리기 (레버리지 없음 · 매수 추천 아님)
  지금 w=0.5 고정. 큰 것 5개가 나스닥100 보다 최근 L일 더 셌으면(이틀 전 값·달 말에만 바꿈) w=hi, 아니면 w=lo.
  + 「쏠림 추세」판: 후보 55개 시총 중 상위 5 몫이 1년 전보다 커졌으면 hi.
  대조군: 같은 평균 w 고정(크기 다이얼 몫과 타이밍 몫 가르기). 앞(2008-07~16)에서 1등 고르고 뒤(2017~)에서 시험.
  (아래 원래 설명은 k1218_semihalf 틀 설명)
  k1218_semihalf: 🎯 ACC(Q12/11-1 ② 틀) 코어의 나스닥100 절반을 반도체 ETF(SOXX)로 늘 두면 (레버리지 없음 · 매수 추천 아님)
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

OUT = Path("market/lab/k1224_wtime.json")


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
           "note": "k1224_wtime · RM<L>_<lo>_<hi> = 큰 것 5개÷나스닥100 L일 상대 추세(이틀 전·달 말 갱신)로 w=hi/lo · CS_<lo>_<hi> = 상위 5 시총 몫 1년 추세 · W<w> = w 고정 대조군 · AVGW = 1등 판 평균 w 고정 · _KRW = BTC 칸을 업비트 원화÷원/달러로 잼(2017-09 전 BTC-USD) · _EDV/_ZROZ = 흐름 채권 쪽(ZROZ 2009-11 전은 EDV) · BASE = N55_FIX_h50(Q12/1-1 적용 판) · B<b>_H<문턱> = 코어 b% BTC(김프 5일 평균 이틀 전 > 문턱이면 0) · _NOG 끄개 없음 · "
                   "_c25 비용 0.25% · _s0 흐름 하루 늦음 · P_ 💼 판 · h1 = 2015-07~2020 · h2 = 2021~ · 레버리지 없음 · 매수 추천 아님"}
    B0, Cx, Ax, RN, CAPN = baskets(out)
    from src.conc_bt import SECT, START, IS_END, OOS_START, regimes
    from k1011_size import load, seg
    from src.kick_ideas_bt import ydl, cash_daily, trend_run, TREND_U
    from k1028_qflow import drifts, make, G_CONC, RD_CONC, G_PORT, RD_PORT
    from k1106_exectime3 import run, KEYS
    from k1112_strongcore import yearly
    PLC = []
    PLC = [t for t in PLC if t not in TREND_U]
    C = load()
    px = ydl(["^IRX", "IEF", "SPY", "QQQ", "GLD", "BTC-USD", "KRW=X", "EDV", "ZROZ", "SOXX"] + PLC + TREND_U, start="2006-01-01")
    edv = px.pop("EDV")["close"].reindex(C.index).ffill()
    zroz = px.pop("ZROZ")["close"].reindex(C.index).ffill()
    irx = px.pop("^IRX")["close"]
    soxx = px.pop("SOXX")["close"].reindex(C.index).ffill()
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

    def go(nm, w=0.5, b=0.10, H=0.08, base="port", sh=1, cost=0.001, bond="EDV", K=5, src="KRW", bkey="N55_FIX", alt=None, qalt=None, gt=None, gfl=None, sym=None):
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
            q_ = rQ
            if qalt is not None:      # C: 나스닥100 몫 안에서 SOXX 로
                q_ = (1 - qalt) * rQ + qalt * rS - cost * 2 * qalt.diff().abs().fillna(0.0)
            stk = (1 - w) * q_ + w * bkk
            if alt is not None:       # A: 눌림 날 주식 몫 전부 X 로 (갈아타는 비용 = 팔고 사고)
                d_, rX, ov = alt
                stk = (1 - d_) * stk + d_ * rX - cost * 2 * ov * d_.diff().abs().fillna(0.0)
            core = (1 - wb) * stk + wb * RBS[src]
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

    rS = soxx.pct_change().fillna(0.0)
    one = pd.Series(1.0, index=C.index)
    CB = dict(base="conc")
    bk = B["N55_FIX"]
    mE = pd.Series(C.index.to_period('M'), index=C.index)
    mend = (mE != mE.shift(-1))          # 달 마지막 거래일

    def monthly(sig):   # 이틀 전 값 · 달 말에만 갱신 · 그 다음 날부터 적용(go 안 run 이 c1 = 판단 종가 → 다음 종가)
        s_ = sig.shift(2)
        held = s_.where(mend).ffill().shift(1)
        return held.fillna(False).astype(bool)

    rel = (1 + bk).cumprod() / (1 + rQ).cumprod()
    SIG = {}
    for L in (63, 126, 252):
        SIG[f'RM{L}'] = monthly(rel / rel.shift(L) - 1 > 0)
    try:
        capc = [t for t in CAPN.columns]
        cap = CAPN.reindex(C.index).ffill()
        top5 = cap.apply(lambda r: r.nlargest(5).sum(), axis=1)
        share = top5 / cap.sum(axis=1)
        SIG['CS252'] = monthly(share > share.shift(252))
        out['share_last'] = round(float(share.dropna().iloc[-1]) * 100, 1)
        out['share_yr'] = {str(y): round(float(v) * 100, 1) for y, v in share.groupby(share.index.year).last().items()}
    except Exception as e:
        out['cs_err'] = str(e)[:200]

    def wser(sig, lo, hi):
        return pd.Series(np.where(sig.values, hi, lo), index=C.index)

    def gow(nm, w, cost=0.001, **kw):
        # w 바뀔 때 갈아타는 비용(나스닥100 ↔ 바구니 두 다리)을 코어 수익에서 뺌 — bkey 바구니 수익에 얹어 전달
        if isinstance(w, pd.Series):
            tc = cost * 2 * w.diff().abs().fillna(0.0)
            key = '_tc_' + nm
            B[key] = B[kw.pop('bkey', 'N55_FIX')] - tc / w.where(w > 0, np.nan).fillna(1.0)
            # w=0 인 날엔 바구니 몫이 0 이라 비용이 안 들어가므로, 그 날 비용은 나스닥100 쪽으로
            go(nm, w=w, cost=cost, bkey=key, **kw)
        else:
            go(nm, w=w, cost=cost, **kw)

    go("ACC", **CB); go("ACC_K4", K=4, **CB); go("ACC_c25", cost=0.0025, **CB); go("ACC_s0", sh=0, **CB)
    go("ACC_NONV", bkey='N55_FIX_NONV', **CB); go("P_ACC")
    for wf in (0.25, 0.75, 1.0):
        go(f"W{int(wf*100)}", w=wf, **CB)
    GRID = [(0.25, 0.75), (0.5, 1.0), (0.25, 1.0)]
    avgw = {}
    for sk, sg in SIG.items():
        for lo, hi in GRID:
            nm = f"{sk}_{int(lo*100)}_{int(hi*100)}"
            ws = wser(sg, lo, hi)
            avgw[nm] = {'is': round(float(ws.loc['2008-07-01':'2016-12-31'].mean()), 3), 'oos': round(float(ws.loc['2017-01-01':].mean()), 3),
                        'hi_share_oos': round(float(sg.loc['2017-01-01':].mean()) * 100, 1), 'now': bool(sg.iloc[-1])}
            gow(nm, ws, **CB)
    out['avg_w'] = avgw
    A0 = res['ACC']
    cand = [n for n in avgw if n in res and 'is' in res[n]]
    rank = sorted(cand, key=lambda n: -res[n]['is']['cagr'])
    out['rank_is'] = [{'n': n, 'is': res[n]['is']['cagr'], 'd_is': round(res[n]['is']['cagr'] - A0['is']['cagr'], 2),
                       'd_oos': round(res[n]['oos']['cagr'] - A0['oos']['cagr'], 2), 'oos_mdd': res[n]['oos']['mdd'],
                       'is_mdd': res[n]['is']['mdd'], 'avg_w_oos': avgw[n]['oos']} for n in rank]
    pick = rank[0] if rank else None
    out['pick'] = pick
    if pick:
        sk, lo, hi = pick.split('_'); lo = int(lo) / 100; hi = int(hi) / 100
        L0 = int(sk[2:]) if sk.startswith('RM') else None
        sg = SIG[sk]; ws = wser(sg, lo, hi)
        gow(pick + "_K4", ws, K=4, **CB); gow(pick + "_c25", ws, cost=0.0025, **CB); gow(pick + "_s0", ws, sh=0, **CB)
        gow(pick + "_NONV", ws, bkey='N55_FIX_NONV', **CB); gow("P_" + pick, ws)
        # 대조군: 같은 평균 w 고정 (뒤 구간 평균)
        aw = avgw[pick]['oos']
        go("AVGW", w=aw, **CB)
        # 흔들기 ±20%: L
        if L0:
            for L2 in (int(round(L0 * 0.8)), int(round(L0 * 1.2))):
                s2 = monthly(rel / rel.shift(L2) - 1 > 0)
                gow(f"{pick}_L{L2}", wser(s2, lo, hi), **CB)
        # 흔들기: 문턱 ±1%p (상대 추세가 +1% 넘어야 / −1% 아래만 lo)
        if L0:
            for th in (0.01, -0.01):
                s3 = monthly(rel / rel.shift(L0) - 1 > th)
                gow(f"{pick}_th{int(th*100):+d}", wser(s3, lo, hi), **CB)
        # 매일 갱신판(달 말 대신)
        if L0:
            s4 = ((rel / rel.shift(L0) - 1) > 0).shift(2).fillna(False).astype(bool)
            gow(f"{pick}_D", wser(s4, lo, hi), **CB)
    picks = {'pick': pick, 'avg': 'AVGW'}
    out['picks'] = picks
    try:
        dd_ = {}
        for nm in res:
            if nm.startswith('ACC') or nm == 'P_ACC' or 'oos' not in res[nm]:
                continue
            bs = 'P_ACC' if nm.startswith('P_') else 'ACC'
            for suf in ('_K4', '_c25', '_s0', '_NONV'):
                if nm.endswith(suf): bs = 'ACC' + suf
            dd_[nm] = {'vs': bs, **{k_: round(res[nm][k_]['cagr'] - res[bs][k_]['cagr'], 2) for k_ in ('is', 'oos', 'h1', 'h2', 'h3')},
                       'oos_mdd': res[nm]['oos']['mdd'], 'is_mdd': res[nm]['is']['mdd'], 'oos_sharpe': res[nm]['oos']['sharpe'], 'is_sharpe': res[nm]['is']['sharpe'], 'worst': res[nm]['worst_oos']}
        out['diff'] = dd_
        if pick:
            out['yr_diff_vs_ACC'] = {nm: {y: round(v - A0['yr'].get(y, 0), 1) for y, v in res[nm]['yr'].items()} for nm in (pick, 'AVGW') if nm in res}
            out['pick_minus_avgw'] = {k_: round(res[pick][k_]['cagr'] - res['AVGW'][k_]['cagr'], 2) for k_ in ('is', 'oos', 'h2', 'h3')}
    except Exception as e:
        out['diff_err'] = str(e)[:200]
    try:
        spy3 = Ax['SPY'].pct_change(756, fill_method=None)
        tnx = Cx['^TNX'].ffill()
        like = ((spy3 > 0.40) & (tnx > tnx.rolling(252).mean())).astype(float).shift(1).reindex(idx).fillna(0.0) > 0.5
        sim = {'today_like': bool(like.iloc[-1])}
        sp = spy.pct_change().fillna(0)
        for nm in ('P_ACC', 'ACC', 'AVGW', pick):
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
        for nm in ('P_ACC', 'ACC', 'AVGW', pick):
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
