"""📈 12/18 12시 — k1218_dipshift: 🎯 ACC(Q12/11-1 ② 틀) 코어 안에서 「짧은 되돌림」을 먹을 수 있나 (레버리지 없음 · 매수 추천 아님)
  A 눌림 때 센 칸: QQQ L일 수익이 자기 60일 변동성의 −z 배 아래면, 그동안 주식 몫 전부를 X(SOXX / 큰 것 5개)로 — 어제 종가로 판단·오늘 종가 체결·내일 수익부터(shift 2)
  B 큰 것 10개 가운데 지난 L일 가장 못 오른(R) / 가장 잘 오른(W) k개로 「큰 것 5개」 칸을 바꿈 — 대조군 10개 같은 비중
  C 나스닥100 몫을, SOXX 가 QQQ 보다 L일 동안 덜 올랐으면 다음 달 SOXX 로(달 1회)
  미리 정한 고르기: 갈래마다 앞 2008-07~2016 연수익 1등 → 뒤 2017~ 시험. 통과 = 뒤 +3 · 앞 ≥0 · 흔들기 뒤 +2 · 낙폭 SPY 보다 얕음
→ market/lab/k1218_dipshift.json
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

OUT = Path("market/lab/k1218_dipshift.json")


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
           "note": "k1218_dipshift · _KRW = BTC 칸을 업비트 원화÷원/달러로 잼(2017-09 전 BTC-USD) · _EDV/_ZROZ = 흐름 채권 쪽(ZROZ 2009-11 전은 EDV) · BASE = N55_FIX_h50(Q12/1-1 적용 판) · B<b>_H<문턱> = 코어 b% BTC(김프 5일 평균 이틀 전 > 문턱이면 0) · _NOG 끄개 없음 · "
                   "_c25 비용 0.25% · _s0 흐름 하루 늦음 · P_ 💼 판 · h1 = 2015-07~2020 · h2 = 2021~ · 레버리지 없음 · 매수 추천 아님"}
    B0, Cx, Ax, RN, CAPN = baskets(out)
    from src.conc_bt import SECT, START, IS_END, OOS_START, regimes
    from k1011_size import load, seg
    from src.kick_ideas_bt import ydl, cash_daily, trend_run, TREND_U
    from k1028_qflow import drifts, make, G_CONC, RD_CONC, G_PORT, RD_PORT
    from k1106_exectime3 import run, KEYS
    from k1112_strongcore import yearly
    C = load()
    px = ydl(["^IRX", "IEF", "SPY", "QQQ", "GLD", "BTC-USD", "KRW=X", "EDV", "ZROZ", "SOXX"] + TREND_U, start="2006-01-01")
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
    qc = C["QQQ"]; lr = np.log(qc).diff(); sd60 = lr.rolling(60).std()
    ma200 = qc.rolling(200).mean()

    def dip(L, z, up, lag=2):
        zz = np.log(qc / qc.shift(L)) / (sd60 * np.sqrt(L))
        m = zz < -z
        if up:
            m = m & (qc > ma200)
        return m.shift(lag).fillna(False).astype(float)

    def pool(k, L, sign, freq, cost=0.001, M=10, excl=()):
        R_ = RN.loc['2008-06-02':]; ix = R_.index
        cols = [c for c in R_.columns if c not in excl]
        Rv = R_[cols].values; Rz = np.nan_to_num(Rv)
        Cv = CAPN[cols].shift(1).reindex(ix).values
        cum = (1 + RN[cols].fillna(0.0)).cumprod()
        Mv = (cum / cum.shift(L) - 1).shift(1).reindex(ix).values
        key = pd.Series(ix.to_period('W-FRI' if freq == 'W' else 'M').astype(str), index=ix)
        fl = (key != key.shift(-1)).values.copy(); fl[-1] = False; fl[0] = True
        w_ = np.zeros(len(cols)); v = 1.0; nv = np.ones(len(ix)); turn = 0.0
        for i in range(len(ix)):
            if i:
                pr = float(w_ @ Rz[i]); v *= 1 + pr
                if w_.sum() > 0: w_ = w_ * (1 + Rz[i]) / (1 + pr)
            if fl[i]:
                c_ = np.where(np.isnan(Rv[i]) | np.isnan(Cv[i]), -1.0, Cv[i])
                top = [j for j in np.argsort(-c_)[:M] if c_[j] > 0]
                top = sorted(top, key=lambda j: sign * np.nan_to_num(Mv[i][j]), reverse=True)[:k]
                t_ = np.zeros(len(cols)); t_[top] = 1.0 / max(1, len(top))
                dd_ = float(np.abs(t_ - w_).sum()); turn += dd_ if i else 0
                v *= 1 - cost * dd_; w_ = t_
            nv[i] = v
        out.setdefault('turn', {})[f'P{M}_{k}_{L}_{sign}_{freq}_{cost}_{len(excl)}'] = round(turn / len(ix) * 252 * 100)
        return pd.Series(nv, index=ix).pct_change().fillna(0.0).reindex(C.index).fillna(0.0)

    BASE = dict(base="conc")
    go("ACC", **BASE)
    XS = {"SOXX": (rS, 1.0), "BIG5": (bk, 0.5)}
    ev = {}
    stk0 = 0.5 * rQ + 0.5 * bk
    def bp(x):
        x = x.dropna()
        return {'n': int(len(x)), 'bp': round(float(x.mean()) * 1e4, 1), 't': round(float(x.mean() / x.std() * np.sqrt(len(x))), 2) if len(x) > 5 else None}
    for L in (3, 5, 10):
        for z in (1.0, 1.5):
            for up in (0, 1):
                for lg in (1, 2):
                    m = dip(L, z, up, lg) > 0.5
                    e = {}
                    for xn, (rx, _) in XS.items():
                        dfx = (rx - stk0).reindex(idx); mm_ = m.reindex(idx)
                        e[xn] = {'is': bp(dfx[mm_].loc[:IS_END]), 'oos': bp(dfx[mm_].loc[OOS_START:])}
                    qm = rQ.reindex(idx); mm_ = m.reindex(idx)
                    e['QQQ_day'] = {'is': bp(qm[mm_].loc[:IS_END]), 'oos': bp(qm[mm_].loc[OOS_START:])}
                    ev[f'L{L}_z{z}_up{up}_lag{lg}'] = e
    out['event'] = ev
    fam = {'A': {}, 'B': {}, 'C': {}}
    for X in XS:
        for L in (3, 5, 10):
            for z in (1.0, 1.5):
                for up in (0, 1):
                    n_ = f'A_{X}_L{L}_z{z}_u{up}'; fam['A'][n_] = (X, L, z, up)
                    go(n_, alt=(dip(L, z, up), *XS[X]), **BASE)
    B['EW10'] = pool(10, 21, -1, 'M'); go('CTRL_EW10', bkey='EW10', **BASE)
    for sign, tg in ((-1, 'R'), (1, 'W')):
        for k in (3, 5):
            for L, fq in ((5, 'W'), (10, 'W'), (21, 'M'), (63, 'M')):
                n_ = f'B_{tg}{k}_L{L}{fq}'; fam['B'][n_] = (k, L, sign, fq)
                B[n_] = pool(k, L, sign, fq); go(n_, bkey=n_, **BASE)

    def lagd(L, lag=2):
        rel = (soxx / soxx.shift(L)) / (qc / qc.shift(L)) - 1
        g = (rel < 0).astype(float)
        mk = pd.Series(C.index.to_period('M').astype(str), index=C.index)
        st = mk != mk.shift(-1)          # 달 마지막 날 체결(그 전날 종가로 판단)
        return g.shift(1).where(st).ffill().shift(1).fillna(0.0)
    for L in (21, 63, 126):
        n_ = f'C_L{L}'; fam['C'][n_] = L
        go(n_, qalt=lagd(L), **BASE)
    go('C_always', qalt=pd.Series(1.0, index=C.index), **BASE)
    go('ACC_K4', K=4, **BASE); go('ACC_c25', cost=0.0025, **BASE); go('ACC_s0', sh=0, **BASE)
    go('ACC_NONV', bkey='N55_FIX_NONV', **BASE); go('P_ACC')
    picks = {f: max((n for n in fam[f] if 'is' in res.get(n, {})), key=lambda n: res[n]['is']['cagr']) for f in fam}
    out['picks'] = {'ref': out.get('picks'), **picks}
    p = picks['A']; X, L, z, up = fam['A'][p]
    for sfx, zz in (('_m20', z * .8), ('_p20', z * 1.2)):
        go(p + sfx, alt=(dip(L, zz, up), *XS[X]), **BASE)
    go(p + '_Lm', alt=(dip(max(2, round(L * .8)), z, up), *XS[X]), **BASE); go(p + '_Lp', alt=(dip(round(L * 1.2 + .4), z, up), *XS[X]), **BASE)
    go(p + '_ideal1', alt=(dip(L, z, up, 1), *XS[X]), **BASE); go(p + '_lag3', alt=(dip(L, z, up, 3), *XS[X]), **BASE)
    al = (dip(L, z, up), *XS[X])
    go(p + '_K4', alt=al, K=4, **BASE); go(p + '_c25', alt=al, cost=0.0025, **BASE); go(p + '_s0', alt=al, sh=0, **BASE); go('P_' + p, alt=al)
    if X == 'SOXX':
        go(p + '_NONV', alt=al, bkey='N55_FIX_NONV', **BASE)
    p = picks['B']; k, L, sign, fq = fam['B'][p]
    for sfx, kw in (('_Lm', dict(L=round(L * .8))), ('_Lp', dict(L=round(L * 1.2))), ('_M8', dict(M=8)), ('_M12', dict(M=12)), ('_NONV', dict(excl=('NVDA',)))):
        a_ = dict(k=k, L=L, sign=sign, freq=fq); a_.update(kw)
        B[p + sfx] = pool(**a_); go(p + sfx, bkey=p + sfx, **BASE)
    B[p + '_c25'] = pool(k, L, sign, fq, cost=0.0025); go(p + '_c25', bkey=p + '_c25', cost=0.0025, **BASE)
    go(p + '_K4', bkey=p, K=4, **BASE); go(p + '_s0', bkey=p, sh=0, **BASE); go('P_' + p, bkey=p)
    p = picks['C']; L = fam['C'][p]
    for sfx, L2 in (('_Lm', round(L * .8)), ('_Lp', round(L * 1.2))):
        go(p + sfx, qalt=lagd(L2), **BASE)
    go(p + '_K4', qalt=lagd(L), K=4, **BASE); go(p + '_c25', qalt=lagd(L), cost=0.0025, **BASE); go(p + '_s0', qalt=lagd(L), sh=0, **BASE); go('P_' + p, qalt=lagd(L))
    try:
        dd_ = {}
        for nm in res:
            if nm.startswith('ACC') or nm == 'P_ACC' or 'oos' not in res[nm]:
                continue
            bs = 'P_ACC' if nm.startswith('P_') else 'ACC'
            for suf in ('_K4', '_c25', '_s0', '_NONV'):
                if nm.endswith(suf): bs = 'ACC' + suf
            dd_[nm] = {'vs': bs, **{k_: round(res[nm][k_]['cagr'] - res[bs][k_]['cagr'], 2) for k_ in ('is', 'oos', 'h1', 'h2', 'h3')},
                       'oos_mdd': res[nm]['oos']['mdd'], 'base_oos_mdd': res[bs]['oos']['mdd'], 'is_mdd': res[nm]['is']['mdd'],
                       'oos_sharpe': res[nm]['oos']['sharpe'], 'worst': res[nm]['worst_oos']}
        out['diff'] = dd_
        out['yr_diff_vs_ACC'] = {nm: {y: round(v - res['ACC']['yr'].get(y, 0), 1) for y, v in res[nm]['yr'].items()} for nm in [*picks.values(), 'CTRL_EW10', 'C_always']}
        out['rank_corr_is_oos'] = {f: round(float(pd.Series({n: res[n]['is']['cagr'] for n in fam[f]}).corr(pd.Series({n: res[n]['oos']['cagr'] for n in fam[f]}), method='pearson')), 2) for f in fam}
    except Exception as e:
        out['diff_err'] = str(e)[:200]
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
