"""👻 1/2 — acc_shadow: 통과한 묶음(✅ Q12/1-1 큰 것 5개 절반 칸 + ✅ Q12/11-1 ② BTC 10% 김프 끄개·흐름 채권 EDV)을
   「지금 규칙」과 같은 틀(k1224_etfcap)로 나란히 매일 적는 그림자 장부 (실제 돈 없음 · 포트 규칙 안 바꿈 · 매수 추천 아님)
   CUR = 지금 🎯 규칙(코어 나스닥100 100% · 흐름 채권 TLT · BTC 없음) · ACC = 통과 묶음 · P_ = 💼 판
   결정일 2026-12-11(둘 다 ✅ 된 날) 뒤가 진짜 앞날 · 그림자 시작 2027-01-02
→ market/lab/acc_shadow.json (매번 전체 다시 계산 · rows 는 결정일부터)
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

OUT = Path("market/lab/acc_shadow.json")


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


    def run_cfg(nm, **kw):
        go(nm, **kw)
        return navs.get(nm)
    out['note'] = "acc_shadow · CUR = 지금 🎯(w 0 · BTC 0 · 흐름 채권 TLT) · ACC = Q12/1-1(큰 것 5개 절반) + Q12/11-1 ②(BTC 10% · 김프 5일 평균 이틀 전 > 8% 면 0 · 흐름 채권 EDV) · P_ = 💼 판 · k1224_etfcap 틀 그대로 · 비용 0.1% · 레버리지 없음 · 매수 추천 아님"
    run_cfg("CUR", w=0.0, b=0.0, bond="TLT", base="conc")
    run_cfg("ACC", base="conc")
    run_cfg("P_CUR", w=0.0, b=0.0, bond="TLT")
    run_cfg("P_ACC")
    DEC = pd.Timestamp("2026-12-11"); LED = pd.Timestamp("2026-10-02"); SH = pd.Timestamp("2027-01-02")
    def since(nav, t0):
        n = nav.reindex(idx).dropna(); n = n[n.index >= t0]
        if len(n) < 2: return None
        base = nav.reindex(idx).dropna(); base = base[base.index < t0]
        b0 = float(base.iloc[-1]) if len(base) else float(n.iloc[0])
        return round((float(n.iloc[-1]) / b0 - 1) * 100, 2)
    sp = spy
    out['since'] = {}
    for lab_, t0 in (("ledger_1002", LED), ("decision_1211", DEC), ("shadow_0102", SH)):
        d_ = {nm: since(navs[nm], t0) for nm in ("CUR", "ACC", "P_CUR", "P_ACC") if nm in navs}
        d_["SPY"] = since(sp, t0)
        out['since'][lab_] = d_
    rows = {}
    for d in idx[idx >= DEC - pd.Timedelta(days=7)]:
        rr = {}
        for nm in ("CUR", "ACC", "P_CUR", "P_ACC"):
            if nm in navs:
                n = navs[nm].reindex(idx)
                p = n.shift(1).loc[d]
                rr[nm] = round((float(n.loc[d]) / float(p) - 1) * 100, 3) if p and p == p else None
        rr["SPY"] = round(float(sp.pct_change().loc[d]) * 100, 3)
        rows[str(d.date())] = rr
    out['rows_daily_pct'] = rows
    try:
        last = idx[-1]
        vol = rQ.rolling(20).std() * F.A_
        sc = (22.0 / vol).clip(upper=1.0, lower=0.70).fillna(1.0)
        sig, fs = flow(1.0, 1, 5)
        pk = out.get('picks', {}).get('N55_FIX_Q', {})
        kl = sorted(pk)[-1] if pk else None
        out['today'] = {"asof": str(last.date()), "regime_green": bool(reg.reindex(idx).loc[last]),
                        "vol_scale_conc": round(float(sc.reindex(idx).loc[last]), 3),
                        "flow_sig": float(sig.reindex(idx).loc[last]) if hasattr(sig, 'reindex') else None,
                        "kimchi_5d_lag2_pct": round(float(kp.reindex(idx).loc[last]) * 100, 2) if kp is not None and kp.reindex(idx).loc[last] == kp.reindex(idx).loc[last] else None,
                        "btc_on": bool(btc_w(0.10, 0.08).reindex(idx).loc[last] > 0),
                        "big5_quarter": kl, "big5": pk.get(kl) if kl else None}
    except Exception as e_:
        out['today_err'] = str(e_)[:300]
    out['to'] = END
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")


if __name__ == "__main__":
    main()
