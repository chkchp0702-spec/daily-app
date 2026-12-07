"""📈 12/7 12시 — 「주도주는 지수보다 먼저 돌아온다」: Q12/1-1(큰 것 5개 절반 칸)을 🔴 국면에서 덜 줄이면? (k1207_leadback)
  지금 🎯 NEW 는 🔴(S&P 200일선 아래)면 SPY·QQQ 칸을 반으로 줄임(G 0.5/0.5 → RD 0.25/0.25).
  회복 해(2019·2023·2025)에 이 줄이기가 −3.6~−6.9 를 깎음(k1118_portattack). 빠른 복귀 규칙(지수 기준)은 실패(k1118_fastback).
  새 가설: 줄일 때 「큰 것 5개」 칸만은 (a) 늘 그대로 들거나 (b) 그 바구니가 자기 L일 평균 위일 때만(이틀 전 값) 그대로 든다.
  구현: run() 에 칸 둘을 따로 줌 — SPY 키 = QQQ 수익(코어 나머지) · QQQ 키 = 바구니 · GLD 키 = 바구니×추세 표지(🔴 때만 몫).
  틀: k1204_pittop 와 같음(k1106_exectime3.run c1 · 🎯 NEW · 비용 0.1%) · 레버리지 없음(합계 ≤ 1)
→ market/lab/k1207_leadback.json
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
F = P.F
OUT = Path("market/lab/k1207_leadback.json")


def main():
    B0, LOG, meta, Cx, Ax = P.build()
    res = {}; navs = {}
    out = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "res": res,
           "note": "k1207_leadback · 바구니 = N55_CAP_T5_Q(Q12/1-1) 또는 PIT_T5_Q · BASE = 지금처럼 🔴 때 칸 반 · SPLIT = 같은 것을 키 나눠 계산(같아야 함) · "
                   "EXALL = 🔴 때도 바구니 칸 그대로 · EXT<L> = 🔴 때 바구니가 L일 평균 위(이틀 전)면 그대로, 아니면 반 · _c25 비용 0.25% · _s0 하루 늦음 · P_ 💼 판 · 레버리지 없음 · 매수 추천 아님"}
    from src.conc_bt import SECT, START, IS_END, OOS_START, regimes
    from k1011_size import load, seg
    from src.kick_ideas_bt import ydl, cash_daily, trend_run, TREND_U
    from k1028_qflow import drifts, make, G_CONC, RD_CONC, G_PORT, RD_PORT
    from k1106_exectime3 import run, KEYS
    from k1112_strongcore import yearly
    C = load()
    px = ydl(["^IRX", "IEF", "SPY", "QQQ", "GLD"] + TREND_U, start="2006-01-01")
    irx = px.pop("^IRX")["close"]
    C["IEF"] = px.pop("IEF")["close"].reindex(C.index).ffill()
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
    B = {k: v.reindex(C.index).fillna(0.0) for k, v in B0.items() if k in ('N55_CAP_T5_Q', 'PIT_T5_Q')}
    Z = pd.DataFrame(0.0, index=C.index, columns=KEYS)
    FL = {}

    def flow(f=1.0, sh=1, K=5):
        key = (f, sh, K)
        if key not in FL:
            ms_, fs_ = make(C, DM, DQ, f=f, K=K)
            FL[key] = (ms_.shift(-sh).fillna(0.0), fs_.shift(-sh).fillna(0.0))
        return FL[key]

    def tflag(bk, L):
        nav = (1 + B[bk]).cumprod()
        return (nav > nav.rolling(L).mean()).shift(2).fillna(False).astype(float)   # 이틀 전 값(미래 자료 아님)

    def go(nm, bk=None, mode="base", L=100, base="conc", sh=1, cost=0.001, w=0.5):
        try:
            t0, fl0, G0, Rd0 = (22.0, 0.70, G_CONC, RD_CONC) if base == "conc" else (15.0, 0.30, G_PORT, RD_PORT)
            sc = (t0 / (rQ.rolling(20).std() * F.A_)).clip(upper=1.0, lower=fl0).fillna(1.0)
            sig, fs = flow(1.0, sh, 5)
            D = pd.DataFrame(0.0, index=C.index, columns=KEYS)
            D["BND"] = rT
            D["TRD"] = C["TRD"].pct_change().fillna(0.0)
            G = dict(G0); Rd = dict(Rd0)
            stock_g = G0["SPY"] + G0["QQQ"]; stock_r = Rd0["SPY"] + Rd0["QQQ"]
            if mode in ("base", "new"):
                core = (1 - w) * rQ + (w * B[bk] if bk else 0.0)
                D["SPY"] = core; D["QQQ"] = core
                D["GLD"] = C["GLD"].pct_change().fillna(0.0)
            else:
                D["SPY"] = rQ; D["QQQ"] = B[bk]
                G["SPY"] = stock_g * (1 - w); G["QQQ"] = stock_g * w
                Rd["SPY"] = stock_r * (1 - w); Rd["QQQ"] = stock_r * w
                if mode == "exall":
                    Rd["QQQ"] = stock_g * w
                    D["GLD"] = C["GLD"].pct_change().fillna(0.0)
                elif mode.startswith("ext"):
                    if base != "conc":
                        raise ValueError("ext 는 conc 만(GLD 키 사용)")
                    D["GLD"] = B[bk] * tflag(bk, L)
                    G["GLD"] = 0.0; Rd["GLD"] = stock_g * w - Rd["QQQ"]
                else:   # split(같은 결과 확인)
                    D["GLD"] = C["GLD"].pct_change().fillna(0.0)
            nav, td = run(C, Z, D, reg, idx, sc, sig, fs, G, Rd, "c1", cost)
            r = {k: seg(nav, spy, a, b, td) for k, (a, b) in {"is": (START, IS_END), "oos": (OOS_START, END)}.items()}
            yr = yearly(nav)
            r.update({"yr": yr, "worst_oos": min(v for y, v in yr.items() if int(y) >= 2017), "G": G, "Rd": Rd})
            res[nm] = r; navs[nm] = nav
            print(nm, "앞", r["is"]["cagr"], "| 뒤", r["oos"]["cagr"], r["oos"]["mdd"], r["oos"].get("sharpe"), "최악", r["worst_oos"], flush=True)
        except Exception as e:
            res[nm] = {"err": str(e)[:300]}; print(nm, "ERR", str(e)[:300], flush=True)
        OUT.parent.mkdir(parents=True, exist_ok=True)
        OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")

    k = 'N55_CAP_T5_Q'
    go("NEW", None, "new")
    go("BASE", k, "base"); go("SPLIT", k, "split")
    go("EXALL", k, "exall")
    for L in (50, 100, 200):
        go(f"EXT{L}", k, "ext", L=L)
    for L in (40, 60, 80, 120, 160, 240):
        go(f"EXT{L}", k, "ext", L=L)
    kp = 'PIT_T5_Q'
    go("PIT_BASE", kp, "base"); go("PIT_EXALL", kp, "exall"); go("PIT_EXT100", kp, "ext", L=100)
    go("EXALL_c25", k, "exall", cost=0.0025); go("BASE_c25", k, "base", cost=0.0025)
    go("EXALL_s0", k, "exall", sh=0); go("BASE_s0", k, "base", sh=0)
    go("EXALL_w40", k, "exall", w=0.4); go("EXALL_w60", k, "exall", w=0.6)
    go("P_BASE", k, "base", base="port"); go("P_EXALL", k, "exall", base="port")
    # 🔴 날 비율 · 해별 차이
    rr = reg.reindex(idx)
    out['red_share'] = {'앞': round(float((~rr.loc[START:IS_END]).mean()) * 100, 1), '뒤': round(float((~rr.loc[OOS_START:]).mean()) * 100, 1)}
    out['yr_diff_vs_BASE'] = {nm: {y: round(v - res['BASE']['yr'].get(y, 0), 1) for y, v in res[nm]['yr'].items()}
                              for nm in res if nm != 'BASE' and 'yr' in res[nm] and 'yr' in res.get('BASE', {})}
    try:
        spy3 = Ax['SPY'].pct_change(756, fill_method=None)
        tnx = Cx['^TNX'].ffill()
        like = ((spy3 > 0.40) & (tnx > tnx.rolling(252).mean())).astype(float).shift(1).reindex(idx).fillna(0.0) > 0.5
        sim = {'today_like': bool(like.iloc[-1])}
        for nm in ('NEW', 'BASE', 'EXALL', 'EXT100'):
            if nm not in navs:
                continue
            rp = navs[nm].reindex(idx).pct_change().fillna(0)
            sim[nm] = {}
            for tag, a, b in (('앞', START, IS_END), ('뒤', OOS_START, None)):
                mm = like.loc[a:b] if b else like.loc[a:]
                d = mm[mm].index
                sim[nm][tag] = {'days': int(len(d)), 'like_ann': round(float(rp.reindex(d).mean()) * 252 * 100, 1),
                                'other_ann': round(float(rp.loc[mm.index][~mm].mean()) * 252 * 100, 1)}
        out['similar(3년 +40%·금리 오름세 날)'] = sim
    except Exception as e:
        out['similar_err'] = str(e)[:200]
    out['spy'] = {k_: seg(spy, spy, a, b) for k_, (a, b) in {"is": (START, IS_END), "oos": (OOS_START, END)}.items()}
    out['spy_yr'] = yearly(spy); out['from'] = START; out['to'] = END
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")


if __name__ == "__main__":
    main()
