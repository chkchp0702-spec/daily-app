"""📈 12/10 16시 — 「센 칸 셋 겹치기」(k1210_triple): Q12/1-1 + Q12/10-1(김프 끄개 BTC 20%) 위에 Q11/24-1(흐름 채권 쪽 긴 만기 EDV/ZROZ)을 얹으면 더해지나 + BTC 칸 최근 약세 해별 분해
  미리 정한 판: B20_H8_EDV(채권 쪽 EDV · k1207_stack 주 판과 같음) · 기준 BASE(Q12/1-1 · TLT)
  미리 정한 기준: 뒤 반 2021~ +3 이상 · 뒤 2017~ +3 이상 · 앞 2008-07~16 ≥ BASE · 2017~ 낙폭이 SPY 보다 얕음 · b 16/24·ZROZ 판 2021~ +2 이상
  (아래는 12/9 btcstack 설명) 「센 칸 둘 겹치기」: ✅ Q12/1-1(큰 것 5개 절반 칸)이 붙은 실제 🎯 틀 위에 🟡 Q11/20-2(김프 끄개 BTC 칸)를 얹으면 더해지나 (k1209_btcstack)
  기준: N55_FIX_h50 = k1207_stack 과 같은 틀(k1106_exectime3.run c1 · QQQ 코어 + 월말 흐름 1.0 · TLT · 비용 0.1%) · 코어 = QQQ 50% + 바구니 50%
  BTC 칸(미리 정한 판 = Q11/20-2 숫자 그대로): 코어의 b(20%) 를 BTC 로 · 바구니·QQQ 는 같은 비율로 줄임
   김프 끄개: 이틀 전 김프(업비트 KRW-BTC ÷ (BTC-USD × 원/달러) − 1) 5일 평균 > 8% 면 그날 BTC 칸 0(그 몫은 QQQ·바구니로)
   업비트 자료(2017-09~) 전에는 끄개 없음 · BTC-USD(2014-09~) 전에는 BTC 칸 0
  BTC 시대 나눔: 앞 2015-07~2020 · 뒤 2021~ (표준 앞 2008-07~16 / 뒤 2017~ 도 같이)
  흔들기: b 16/24% · 문턱 6.4/9.6% · 비용 0.25% · 흐름 하루 늦음 · 💼 판 · 끄개 없음
  레버리지 없음 · 매수 추천 아님
→ market/lab/k1209_btcstack.json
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
        out.setdefault('picks', {})[f'N55_{tag}'] = {k: v for k, v in lg.items() if k[5:7] == '12'}
    out['googl']['fix_applied_half'] = bool(g and g > 18e9)
    return B, C, A

OUT = Path("market/lab/k1210_triple.json")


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
           "note": "k1210_triple · _EDV/_ZROZ = 흐름 채권 쪽(ZROZ 2009-11 전은 EDV) · BASE = N55_FIX_h50(Q12/1-1 적용 판) · B<b>_H<문턱> = 코어 b% BTC(김프 5일 평균 이틀 전 > 문턱이면 0) · _NOG 끄개 없음 · "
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

    def go(nm, w=0.5, b=0.0, H=0.08, base="conc", sh=1, cost=0.001, bond="TLT", K=5):
        try:
            t0, fl0, G, Rd = TG[base]
            sc = (t0 / (rQ.rolling(20).std() * F.A_)).clip(upper=1.0, lower=fl0).fillna(1.0)
            sig, fs = flow(1.0, sh, K)
            wb = btc_w(b, H) if b > 0 else pd.Series(0.0, index=C.index)
            core = (1 - wb) * ((1 - w) * rQ + w * bk) + wb * rB
            D = pd.DataFrame(0.0, index=C.index, columns=KEYS)
            D["SPY"] = core; D["QQQ"] = core
            D["GLD"] = C["GLD"].pct_change().fillna(0.0)
            D["BND"] = BND[bond]
            D["TRD"] = C["TRD"].pct_change().fillna(0.0)
            nav, td = run(C, Z, D, reg, idx, sc, sig, fs, G, Rd, "c1", cost)
            per = {"is": (START, IS_END), "oos": (OOS_START, END), "h1": ("2015-07-01", "2020-12-31"), "h2": ("2021-01-01", END)}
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

    go("NEW", w=0.0)
    go("BASE")                                  # Q12/1-1 적용 판(TLT)
    go("B20_H8", b=0.20)                        # Q12/10-1
    go("BASE_EDV", bond="EDV")                  # Q12/1-1 + Q11/24-1(EDV)
    go("B20_H8_EDV", b=0.20, bond="EDV")        # ★ 미리 정한 판(셋 겹치기)
    go("BASE_ZROZ", bond="ZROZ"); go("B20_H8_ZROZ", b=0.20, bond="ZROZ")
    go("B16_H8_EDV", b=0.16, bond="EDV"); go("B24_H8_EDV", b=0.24, bond="EDV")
    go("B10_H8_EDV", b=0.10, bond="EDV")
    go("B20_H8_EDV_K4", b=0.20, bond="EDV", K=4); go("B20_H8_EDV_K6", b=0.20, bond="EDV", K=6)
    go("BASE_c25", cost=0.0025); go("B20_H8_EDV_c25", b=0.20, bond="EDV", cost=0.0025)
    go("BASE_s0", sh=0); go("B20_H8_EDV_s0", b=0.20, bond="EDV", sh=0); go("B20_H8_s0", b=0.20, sh=0)
    go("P_BASE", base="port"); go("P_B20_H8_EDV", b=0.20, bond="EDV", base="port")
    go("Q100_EDV_B20", w=0.0, b=0.20, bond="EDV")  # 바구니 없는 판 참고
    # BTC 칸 해별 분해(② 최근 약세: BTC 자체인가 끄개인가)
    try:
        wb = btc_w(0.20, 0.08)
        yb = {}
        for y in range(2015, int(END[:4]) + 1):
            m = (rB.index.year == y)
            if m.sum() == 0:
                continue
            yb[str(y)] = {'btc_ret': round(float((1 + rB[m]).prod() - 1) * 100, 1),
                          'qqq_ret': round(float((1 + rQ[m]).prod() - 1) * 100, 1),
                          'basket_ret': round(float((1 + bk[m]).prod() - 1) * 100, 1),
                          'gate_off_pct': round(float((wb[m] == 0).mean()) * 100, 1) if has_btc[m].any() else None,
                          'corr_btc_core': round(float(rB[m].corr(0.5 * rQ[m] + 0.5 * bk[m])), 2)}
        out['btc_year_split'] = yb
    except Exception as e:
        out['split_err'] = str(e)[:200]
    try:
        out['yr_diff_vs_BASE'] = {nm: {y: round(v - res['BASE']['yr'].get(y, 0), 1) for y, v in res[nm]['yr'].items()}
                                  for nm in ('B20_H8', 'BASE_EDV', 'B20_H8_EDV', 'B20_H8_ZROZ') if 'yr' in res.get(nm, {})}
        def d(a, k):
            return round(res[a][k]['cagr'] - res['BASE'][k]['cagr'], 2)
        out['add'] = {k: {'basket(BASE−NEW)': round(res['BASE'][k]['cagr'] - res['NEW'][k]['cagr'], 2),
                          'btc_on_BASE': d('B20_H8', k), 'edv_on_BASE': d('BASE_EDV', k),
                          'sum': round(d('B20_H8', k) + d('BASE_EDV', k), 2), 'both': d('B20_H8_EDV', k)} for k in ('is', 'oos', 'h1', 'h2')}
    except Exception as e:
        out['add_err'] = str(e)[:200]
    try:
        spy3 = Ax['SPY'].pct_change(756, fill_method=None)
        tnx = Cx['^TNX'].ffill()
        like = ((spy3 > 0.40) & (tnx > tnx.rolling(252).mean())).astype(float).shift(1).reindex(idx).fillna(0.0) > 0.5
        sim = {'today_like': bool(like.iloc[-1])}
        sp = spy.pct_change().fillna(0)
        for nm in ('NEW', 'BASE', 'B20_H8', 'BASE_EDV', 'B20_H8_EDV'):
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
        for nm in ('NEW', 'BASE', 'B20_H8', 'BASE_EDV', 'B20_H8_EDV'):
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
