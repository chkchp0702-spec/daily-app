"""📈 12/7 16시 — (1) Q12/1-1 숫자가 회차마다 다른 원인(알파벳 시총) 실행 안에서 확인 · (2) 「큰 것 5개 절반 칸」(Q12/1-1) + 「흐름 채권 쪽 긴 만기」(Q11/24-1) 묶음이 더해지나 (k1207_stack)
  원인 가설: yfinance 의 GOOGL 시총이 회차마다 두 배(A+C 이중) 또는 바른 값으로 옴 → k1201_topcap2/3·k1204_pittop 은 늘 ÷2 → 바른 값이 온 날엔 알파벳이 반토막.
  바로잡기: 지금 주식 수(시총÷종가)가 180억 주를 넘으면(두 배로 센 값) ÷2, 아니면 그대로(알파벳 실제 총 주식 수 ≈ 120억).
  판: N55_RAW(그대로) · N55_HALF(늘 ÷2 = pittop) · N55_FIX(위 규칙) × 칸 25/33/50/60%
  묶음: 흐름 채권 쪽(BND 키) = TLT(지금) / EDV(2007-12~) / ZROZ(2009-11~ · 그 전 EDV)
  틀: k1204_pittop 와 같음(k1106_exectime3.run c1 · 🎯 NEW · 비용 0.1%) · 레버리지 없음
→ market/lab/k1207_stack.json
"""
from __future__ import annotations
import datetime as dt, json, sys, importlib.util
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1])); sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd

spec = importlib.util.spec_from_file_location('pt', HERE / 'k1204_pittop.py')
P = importlib.util.module_from_spec(spec); spec.loader.exec_module(P)
F = P.F; T = P.T
OUT = Path("market/lab/k1207_stack.json")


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


def main():
    res = {}; navs = {}
    out = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "res": res,
           "note": "k1207_stack · N55_<RAW|HALF|FIX>_h<칸%> = Q12/1-1 바구니(나스닥 55 · 종가×지금 주식 수 · 같은 비중 · 분기) 알파벳 처리별 · "
                   "_EDV/_ZROZ = 월말 흐름 채권 쪽을 TLT 대신 EDV/ZROZ(ZROZ 2009-11 전은 EDV) · _c25 비용 0.25% · _s0 하루 늦음 · _K4/_K6 흐름 창 · P_ 💼 판 · 레버리지 없음 · 매수 추천 아님"}
    B0, Cx, Ax = baskets(out)
    from src.conc_bt import SECT, START, IS_END, OOS_START, regimes
    from k1011_size import load, seg
    from src.kick_ideas_bt import ydl, cash_daily, trend_run, TREND_U
    from k1028_qflow import drifts, make, G_CONC, RD_CONC, G_PORT, RD_PORT
    from k1106_exectime3 import run, KEYS
    from k1112_strongcore import yearly
    C = load()
    px = ydl(["^IRX", "IEF", "SPY", "QQQ", "GLD", "EDV", "ZROZ"] + TREND_U, start="2006-01-01")
    irx = px.pop("^IRX")["close"]
    C["IEF"] = px.pop("IEF")["close"].reindex(C.index).ffill()
    edv = px.pop("EDV")["close"].reindex(C.index).ffill()
    zroz = px.pop("ZROZ")["close"].reindex(C.index).ffill()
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
    BND = {"TLT": C["TLT"].pct_change().fillna(0.0)}
    rE = edv.pct_change().fillna(0.0)
    BND["EDV"] = rE
    rZ = zroz.pct_change()
    BND["ZROZ"] = rZ.where(zroz.notna() & zroz.shift(1).notna(), rE).fillna(0.0)
    out['bond_start'] = {'EDV': str(edv.first_valid_index().date()) if edv.first_valid_index() is not None else None,
                         'ZROZ': str(zroz.first_valid_index().date()) if zroz.first_valid_index() is not None else None}
    B = {k: v.reindex(C.index).fillna(0.0) for k, v in B0.items()}
    Z = pd.DataFrame(0.0, index=C.index, columns=KEYS)
    FL = {}

    def flow(f=1.0, sh=1, K=5):
        key = (f, sh, K)
        if key not in FL:
            ms_, fs_ = make(C, DM, DQ, f=f, K=K)
            FL[key] = (ms_.shift(-sh).fillna(0.0), fs_.shift(-sh).fillna(0.0))
        return FL[key]

    TG = {"conc": (22.0, 0.70, G_CONC, RD_CONC), "port": (15.0, 0.30, G_PORT, RD_PORT)}

    def go(nm, w=0.0, bk=None, bond="TLT", base="conc", sh=1, K=5, cost=0.001, t_mul=1.0):
        try:
            t0, fl0, G, Rd = TG[base]
            sc = (t0 * t_mul / (rQ.rolling(20).std() * F.A_)).clip(upper=1.0, lower=fl0).fillna(1.0)
            sig, fs = flow(1.0, sh, K)
            core = (1 - w) * rQ + (w * B[bk] if w > 0 else 0.0)
            D = pd.DataFrame(0.0, index=C.index, columns=KEYS)
            D["SPY"] = core; D["QQQ"] = core
            D["GLD"] = C["GLD"].pct_change().fillna(0.0)
            D["BND"] = BND[bond]
            D["TRD"] = C["TRD"].pct_change().fillna(0.0)
            nav, td = run(C, Z, D, reg, idx, sc, sig, fs, G, Rd, "c1", cost)
            r = {k: seg(nav, spy, a, b, td) for k, (a, b) in {"is": (START, IS_END), "oos": (OOS_START, END)}.items()}
            yr = yearly(nav)
            r.update({"yr": yr, "worst_oos": min(v for y, v in yr.items() if int(y) >= 2017)})
            res[nm] = r; navs[nm] = nav
            print(nm, "앞", r["is"]["cagr"], "| 뒤", r["oos"]["cagr"], r["oos"]["mdd"], r["oos"].get("sharpe"), "최악", r["worst_oos"], flush=True)
        except Exception as e:
            res[nm] = {"err": str(e)[:200]}; print(nm, "ERR", str(e)[:200], flush=True)
        OUT.parent.mkdir(parents=True, exist_ok=True)
        OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")

    # (1) 알파벳 처리 원인
    go("NEW")
    for t in ('RAW', 'HALF', 'FIX'):
        go(f"N55_{t}_h50", 0.5, f"N55_{t}")
    # 칸 크기(바른 처리)
    for h in (25, 33, 40, 60):
        go(f"N55_FIX_h{h}", h / 100, "N55_FIX")
    # (2) 묶음
    for bd in ("EDV", "ZROZ"):
        go(f"NEW_{bd}", 0.0, None, bond=bd)
        go(f"N55_FIX_h50_{bd}", 0.5, "N55_FIX", bond=bd)
    for h in (40, 60):
        go(f"N55_FIX_h{h}_EDV", h / 100, "N55_FIX", bond="EDV")
    go("N55_FIX_h50_EDV_c25", 0.5, "N55_FIX", bond="EDV", cost=0.0025); go("NEW_c25", cost=0.0025)
    go("N55_FIX_h50_EDV_s0", 0.5, "N55_FIX", bond="EDV", sh=0); go("NEW_s0", sh=0)
    go("N55_FIX_h50_EDV_K4", 0.5, "N55_FIX", bond="EDV", K=4); go("N55_FIX_h50_EDV_K6", 0.5, "N55_FIX", bond="EDV", K=6)
    go("N55_FIX_h50_EDV_t08", 0.5, "N55_FIX", bond="EDV", t_mul=0.8); go("N55_FIX_h50_EDV_t12", 0.5, "N55_FIX", bond="EDV", t_mul=1.2)
    go("P_NEW", base="port"); go("P_N55_FIX_h50", 0.5, "N55_FIX", base="port"); go("P_N55_FIX_h50_EDV", 0.5, "N55_FIX", bond="EDV", base="port")
    # 더해지나: (묶음 − NEW) vs (칸 − NEW) + (EDV − NEW)
    try:
        def d(a, k='oos'):
            return res[a][k]['cagr'] - res['NEW'][k]['cagr']
        out['additivity'] = {k: {'basket': round(d('N55_FIX_h50', k), 2), 'edv': round(d('NEW_EDV', k), 2),
                                 'sum': round(d('N55_FIX_h50', k) + d('NEW_EDV', k), 2), 'both': round(d('N55_FIX_h50_EDV', k), 2)} for k in ('is', 'oos')}
    except Exception as e:
        out['additivity_err'] = str(e)[:200]
    out['yr_diff_vs_NEW'] = {nm: {y: round(v - res['NEW']['yr'].get(y, 0), 1) for y, v in res[nm]['yr'].items()}
                             for nm in ('N55_FIX_h50', 'NEW_EDV', 'N55_FIX_h50_EDV', 'N55_FIX_h50_ZROZ') if 'yr' in res.get(nm, {})}
    try:
        spy3 = Ax['SPY'].pct_change(756, fill_method=None)
        tnx = Cx['^TNX'].ffill()
        like = ((spy3 > 0.40) & (tnx > tnx.rolling(252).mean())).astype(float).shift(1).reindex(idx).fillna(0.0) > 0.5
        sim = {'today_like': bool(like.iloc[-1])}
        for nm in ('NEW', 'N55_FIX_h50', 'NEW_EDV', 'N55_FIX_h50_EDV'):
            if nm not in navs:
                continue
            rp = navs[nm].reindex(idx).pct_change().fillna(0)
            sim[nm] = {}
            for tag, a, b in (('앞', START, IS_END), ('뒤', OOS_START, None)):
                mm = like.loc[a:b] if b else like.loc[a:]
                dd = mm[mm].index
                sim[nm][tag] = {'days': int(len(dd)), 'like_ann': round(float(rp.reindex(dd).mean()) * 252 * 100, 1),
                                'other_ann': round(float(rp.loc[mm.index][~mm].mean()) * 252 * 100, 1)}
        out['similar(3년 +40%·금리 오름세 날)'] = sim
    except Exception as e:
        out['similar_err'] = str(e)[:200]
    out['spy'] = {k_: seg(spy, spy, a, b) for k_, (a, b) in {"is": (START, IS_END), "oos": (OOS_START, END)}.items()}
    out['spy_yr'] = yearly(spy); out['from'] = START; out['to'] = END
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")


if __name__ == "__main__":
    main()
