"""📈 12/1 (사용자 「네 추천대로」) — Q12/1-1 확인 ② : 실제 🎯 NEW 틀 위에 「시총 상위 5 같은 비중·분기」 절반 칸
  틀: k1106_exectime3.run 예약 종가판 c1 · 🎯 NEW = 코어 QQQ + 월말 흐름 몫 1.0 · 목표 22·아래 0.70 · 채권 칸 TLT (k1124_longbond 와 같은 길)
  바꾸는 것: 주식 칸(SPY·QQQ 두 칸 모두 = 코어) 하루 수익을 (1−f)·QQQ + f·바구니 로 · f = 0.5(처방) · 1.0(참고) · 0.4·0.6(흔들기)
  바구니: k1201_topcap 과 같은 규칙(후보 55 · 하루 전 종가 × 지금 주식 수 · 알파벳 시총 ÷2 바로잡음 · 같은 비중 · 분기 말)
  흔들기: 흐름 창 K4·K6 · 비용 0.25% · 하루 늦은 체결(s0) · N4·N6 · NVDA 없이 · AAPL 없이 · 💼 판
→ market/lab/k1201_topcap3.json
"""
from __future__ import annotations
import datetime as dt, json, math, sys, os, signal, importlib.util
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1]))
sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd
from src.conc_bt import SECT, START, IS_END, OOS_START, regimes
from k1011_size import load, seg
from src.kick_ideas_bt import ydl, cash_daily, trend_run, TREND_U
from k1028_qflow import drifts, make, G_CONC, RD_CONC, G_PORT, RD_PORT
from k1106_exectime3 import run, KEYS
from k1112_strongcore import yearly

OUT = Path("market/lab/k1201_topcap3.json")
A = math.sqrt(252) * 100

spec = importlib.util.spec_from_file_location('tc', HERE / 'k1201_topcap.py')
T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)


def _bye(*_):
    print('시간 초과 25분 — 스스로 끝냄', flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1500)
except Exception:
    pass


def baskets():
    Cb, Ab, sh, _ = T.load()
    if 'GOOGL' in sh:
        sh['GOOGL'] /= 2.0
    names = [t for t in T.UNIV if t in sh and t in Ab.columns and Ab[t].notna().sum() > 250]
    R = Ab[names].pct_change(fill_method=None)
    CAP = Cb[names] * pd.Series({t: sh[t] for t in names})
    out = {}
    for tag, N, ex in (("T5", 5, ()), ("T4", 4, ()), ("T6", 6, ()), ("T5_noNVDA", 5, ("NVDA",)), ("T5_noAAPL", 5, ("AAPL",))):
        b = T.basket(R, CAP, N, 'ew', 'Q', 0.001, start='2008-06-02', excl=ex)
        out[tag] = b.pct_change().fillna(0.0)
    return out


def main():
    BK = baskets()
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
    B = {k: v.reindex(C.index).fillna(0.0) for k, v in BK.items()}
    Z = pd.DataFrame(0.0, index=C.index, columns=KEYS)
    FL = {}

    def flow(f=1.0, sh=1, K=5):
        key = (f, sh, K)
        if key not in FL:
            ms_, fs_ = make(C, DM, DQ, f=f, K=K)
            FL[key] = (ms_.shift(-sh).fillna(0.0), fs_.shift(-sh).fillna(0.0))
        return FL[key]

    TG = {"conc": (22.0, 0.70, G_CONC, RD_CONC), "port": (15.0, 0.30, G_PORT, RD_PORT)}
    res = {}

    def go(nm, w=0.0, bk="T5", base="conc", f=1.0, sh=1, K=5, cost=0.001):
        t0, fl0, G, Rd = TG[base]
        sc = (t0 / (rQ.rolling(20).std() * A)).clip(upper=1.0, lower=fl0).fillna(1.0)
        sig, fs = flow(f, sh, K)
        core = (1 - w) * rQ + w * B[bk]
        D = pd.DataFrame(0.0, index=C.index, columns=KEYS)
        D["SPY"] = core; D["QQQ"] = core
        D["GLD"] = C["GLD"].pct_change().fillna(0.0)
        D["BND"] = rT
        D["TRD"] = C["TRD"].pct_change().fillna(0.0)
        nav, td = run(C, Z, D, reg, idx, sc, sig, fs, G, Rd, "c1", cost)
        r = {k: seg(nav, spy, a, b, td) for k, (a, b) in {"is": (START, IS_END), "oos": (OOS_START, END)}.items()}
        yr = yearly(nav)
        r.update({"yr": yr, "worst_oos": min(v for y, v in yr.items() if y >= 2017)})
        res[nm] = r
        print(nm, "앞", r["is"]["cagr"], "| 뒤", r["oos"]["cagr"], r["oos"]["mdd"], r["oos"].get("sharpe"), "최악", r["worst_oos"], flush=True)

    go("NEW")                       # 지금 🎯 (기준 재현: 11/24 앞 17.25·뒤 21.38 근처)
    go("H50", 0.5)                  # 처방
    go("H100", 1.0)                 # 참고: 전부 교체
    go("H40", 0.4); go("H60", 0.6)
    for K in (4, 6):
        go(f"NEW_K{K}", K=K); go(f"H50_K{K}", 0.5, K=K)
    go("NEW_c25", cost=0.0025); go("H50_c25", 0.5, cost=0.0025)
    go("NEW_s0", sh=0); go("H50_s0", 0.5, sh=0)
    go("H50_N4", 0.5, "T4"); go("H50_N6", 0.5, "T6")
    go("H50_noNVDA", 0.5, "T5_noNVDA"); go("H50_noAAPL", 0.5, "T5_noAAPL")
    go("NOFLOW", f=0.0); go("H50_NOFLOW", 0.5, f=0.0)
    go("P_NEW", base="port"); go("P_H50", 0.5, base="port")
    out = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "from": START, "to": END,
           "spy": {k_: seg(spy, spy, a, b) for k_, (a, b) in {"is": (START, IS_END), "oos": (OOS_START, END)}.items()},
           "spy_yr": yearly(spy), "res": res,
           "note": "k1106_exectime3.run c1 · 비용 0.1% · 🎯 NEW = QQQ 코어+흐름 1.0 · Hf = 코어 (1−f)QQQ + f·시총 상위5 같은 비중 분기 바구니 · "
                   "P_ = 💼 판 · s0 = 하루 늦음 · 바구니는 지금 상장 55종목·지금 주식 수 근사(생존 편향) · 알파벳 ÷2 · 레버리지 없음 · 매수 추천 아님"}
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")


if __name__ == "__main__":
    main()
