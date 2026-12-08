"""📈 12/8 12시 — ⚡ 킥 포트의 「킥 돌파 칸 19%」를 「큰 것 5개」 바구니로 채우면? (k1208_kickbig)
  사실: ⚡ 닮은꼴 틀(기본 칸 81% 국면 C + 킥 ETF 돌파 칸 19%)은 뒤(2017~) 연 14.0% · S&P 14.3% 보다 낮음 —
        돌파 거래당 평균 −0.15%(k1207_dualmom · k1204_parktrend) · 🎯 NEW 위에선 「큰 것 5개」 절반 칸이 뒤 +1.9~+3.6(k1201_topcap2 · k1204_pittop).
  질문: 킥 칸(돈 새는 칸)을 그대로 「큰 것 5개」로 바꾸면 ⚡ 가 획기적으로 오르나, 낙폭은 얼마나 커지나.
  판: CUR(지금) · ALL<s>(킥 칸 s% 를 늘 바구니) · REG<s>(국면 C 일 때만 바구니, 아니면 기본 칸) · PARK(돌파 자리는 그대로, 빈 자리만 바구니)
      s = 19(지금 크기)·25·30 · 바구니 = N55_CAP_T5_Q(Q12/1-1) 와 PIT_T5_Q(그때 실제 시총 목록 · 생존 편향 적음) 둘 다
  미리 정한 고르기: 앞 구간(2008-07~2016) 샤프 1등(N55 판들 중) → 뒤에서 시험 · 흔들기 칸 ±20% · 비용 0.25% · 하루 늦은 국면 · NVDA/AAPL 빼기(PIT)
  기본 칸 = k1207_dualmom base_ret 그대로(국면 C · 변동성 18% 맞춤 · 다음 날 종가) · 레버리지 없음(합계 ≤ 1)
→ market/lab/k1208_kickbig.json
"""
from __future__ import annotations
import datetime as dt, json, os, sys, time, importlib.util
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1])); sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd

TEST = os.environ.get('LABTEST') == '1'
OUT = Path("market/lab/k1208_kickbig.json")


def _mod(name, fn):
    spec = importlib.util.spec_from_file_location(name, HERE / fn)
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m


DM = _mod('dm', 'k1207_dualmom.py')
P = _mod('pt', 'k1204_pittop.py')
COST = 0.001


def load_etf(tks):
    if TEST:
        rng = np.random.default_rng(5)
        idx = pd.bdate_range('2006-06-01', '2026-11-27')
        R = pd.DataFrame(rng.normal(0.0004, 0.012, (len(idx), len(tks))), index=idx, columns=tks)
        C = (1 + R).cumprod() * 50; O = C * (1 + rng.normal(0, 0.003, C.shape))
        C['BIL'] = (1 + 0.00008) ** np.arange(len(idx)) * 90
        return O, C
    return DM.load(tks)


def mix_run(parts, W, cost=COST):
    """parts: [하루 수익 배열] · W: 날짜×칸 목표 비중(판단 날 종가 기준) → 다음 날부터 듦 · 달마다 또는 목표 바뀌면 다시 맞춤"""
    n, k = W.shape
    R = np.column_stack(parts)
    w = W[0].copy(); out = np.zeros(n); tgt_prev = W[0].copy(); mon = None
    for i in range(n):
        if i > 0:
            pr = float(w @ R[i]); out[i] = pr
            g = w * (1 + R[i]); s = g.sum()
            w = g / s if s > 0 else g
        t = W[i - 1] if i > 0 else W[0]          # 어제 판단 → 오늘 종가 체결(다음 날부터 수익) 근사: 오늘 수익 뒤 맞춤
        m = idx_month[i]
        if np.abs(t - tgt_prev).sum() > 1e-9 or m != mon:
            d = float(np.abs(t - w).sum()); out[i] -= d * cost; w = t.copy(); tgt_prev = t.copy(); mon = m
    return out


idx_month = None


def main():
    global idx_month
    t0 = time.time()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    out = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M KST"), "topic": "⚡ 킥 칸을 큰 것 5개로",
           "note": "k1208_kickbig · 틀 = k1207_dualmom 닮은꼴(기본 칸 81% 국면 C·변동성 18% + 킥 ETF 돌파 칸 19%·E24·252일·자리 5) · "
                   "ALL<s> 킥 칸 s% 늘 바구니 · REG<s> 국면 C 일 때만 바구니(아니면 기본 칸) · PARK 빈 자리만 바구니 · _P = PIT_T5_Q 바구니 · "
                   "_c25 비용 0.25% · _lag 국면 하루 늦게 · 레버리지 없음 · 매수 추천 아님"}
    B0, LOG, meta, Cx, Ax = P.build()
    print("바구니 준비", round(time.time() - t0), flush=True)
    allt = DM.CORE + [t for t in DM.ETF + ['IEF'] if t not in DM.CORE]
    O1, C1 = load_etf(allt)
    tn = None
    if not TEST:
        try:
            import yfinance as yf
            tn = yf.download("^TNX", start="2006-06-01", auto_adjust=False, progress=False)["Close"]
            if isinstance(tn, pd.DataFrame):
                tn = tn.iloc[:, 0]
            tn.index = pd.to_datetime(tn.index).tz_localize(None)
        except Exception as e:  # noqa
            print("TNX 실패", e)
    idx = C1['SPY'].dropna().index
    idx = idx[idx >= '2007-06-01']
    C1 = C1.reindex(idx).ffill(limit=5); O1 = O1.reindex(idx)
    C1['BIL'] = C1['BIL'].ffill().bfill()
    idx_month = np.asarray(idx.year * 100 + idx.month)
    spy = C1['SPY']
    rb, _ = DM.base_ret(C1[DM.CORE])
    m200 = spy.rolling(200).mean(); m50 = spy.rolling(50).mean()
    regC = ((spy > m200) & (m50 > m200) & (m200 > m200.shift(20))).fillna(False).values
    like = (spy / spy.shift(756) - 1 >= 0.30).fillna(False).values
    like_doc = "S&P 3년 +30%↑"
    if tn is not None:
        like = like & (tn.reindex(idx).ffill().values >= 4.0); like_doc += " · 미 10년 금리 4%↑"
    isM = (idx >= DM.IS0) & (idx <= DM.IS1); osM = idx >= DM.OS0; allM = idx >= DM.IS0
    cols = [t for t in DM.ETF if t in C1.columns]
    C = C1[cols]; win = 252
    brk = (C >= C.rolling(win, min_periods=int(win * 0.8)).max()) & (C.shift(1) < C.shift(1).rolling(win, min_periods=int(win * 0.8)).max())
    order = C.pct_change(63).sub(spy.pct_change(63), axis=0)
    spy_r = spy.pct_change().fillna(0).values
    yr = idx.year
    BK = {k: v.reindex(idx).fillna(0.0).values for k, v in B0.items()}
    out["basket_alone"] = {}

    def ev(r):
        e = {"is": DM.stats(r[isM]), "oos": DM.stats(r[osM]), "like": DM.stats(r[like & osM]) if (like & osM).sum() > 60 else None,
             "yr": {int(y): round(float((np.prod(1 + r[(yr == y) & allM]) - 1) * 100), 1) for y in sorted(set(yr[allM]))}}
        e["worst_oos"] = min(v for y, v in e["yr"].items() if y >= 2017)
        return e

    for k in ('N55_CAP_T5_Q', 'PIT_T5_Q'):
        out["basket_alone"][k] = ev(BK[k])
    res = {}

    def put(nm, r):
        res[nm] = ev(r)
        o = res[nm]["oos"]; i_ = res[nm]["is"]
        print(nm, "앞", i_["cagr"], i_["sharpe"], "| 뒤", o["cagr"], o["mdd"], o["sharpe"], "최악", res[nm]["worst_oos"], round(time.time() - t0), flush=True)
        out["res"] = res
        OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")

    r_cur, _, tr = DM.sim(C, rb, order, None, brk, allM, DM.SLEEVE, DM.SLOTS, osM, None)
    put("CUR", r_cur)
    out["cur_avg_trade"] = round(float(np.mean(tr)), 2) if tr else None
    put("BASE_ONLY", rb)

    def run_all(bk, s, cost=COST):
        W = np.column_stack([np.full(len(idx), 1 - s), np.full(len(idx), s)])
        return mix_run([rb, BK[bk]], W, cost)

    def run_reg(bk, s, cost=COST, lag=0):
        on = regC if lag == 0 else np.r_[[False] * lag, regC[:-lag]]
        wb = np.where(on, s, 0.0)
        W = np.column_stack([1 - wb, wb])
        return mix_run([rb, BK[bk]], W, cost)

    for bk, tag in (('N55_CAP_T5_Q', ''), ('PIT_T5_Q', '_P')):
        for s in (0.19, 0.25, 0.30, 0.40, 0.50):
            put(f"ALL{int(s * 100)}{tag}", run_all(bk, s))
            put(f"REG{int(s * 100)}{tag}", run_reg(bk, s))
        r_pk, _, _ = DM.sim(C, rb, order, None, brk, allM, DM.SLEEVE, DM.SLOTS, osM, BK[bk])
        put(f"PARK{tag}", r_pk)
    cands = [k for k in res if (k.startswith("ALL") or k.startswith("REG") or k.startswith("PARK")) and not k.endswith("_P")]
    pick = max(cands, key=lambda k: res[k]["is"]["sharpe"])
    out["pick_rule"] = "N55 판들 중 앞 구간 샤프 1등"; out["pick"] = pick
    # 흔들기
    kind = "ALL" if pick.startswith("ALL") else ("REG" if pick.startswith("REG") else "PARK")
    shk = {}
    if kind != "PARK":
        s = int(pick[len(kind):]) / 100
        f = run_all if kind == "ALL" else run_reg
        for lab, ss in (("칸×0.8", s * 0.8), ("칸×1.2", s * 1.2)):
            put(f"{pick}_{lab}", f('N55_CAP_T5_Q', ss)); shk[lab] = f"{pick}_{lab}"
        put(f"{pick}_c25", f('N55_CAP_T5_Q', s, 0.0025)); shk["비용 0.25%"] = f"{pick}_c25"
        if kind == "REG":
            put(f"{pick}_lag", run_reg('N55_CAP_T5_Q', s, COST, 1)); shk["국면 하루 늦게"] = f"{pick}_lag"
        for x in ('NVDA', 'AAPL'):
            kx = f'PIT_T5_Q_no{x}'
            if kx in BK:
                put(f"{pick}_P_no{x}", f(kx, s)); shk[f"PIT·{x} 빼기"] = f"{pick}_P_no{x}"
    out["shakes"] = shk
    out["spy"] = ev(spy_r)
    so = out["spy"]["oos"]; co = res["CUR"]["oos"]
    out["vs"] = {k: {"oos_minus_cur": round(res[k]["oos"]["cagr"] - co["cagr"], 2), "oos_minus_spy": round(res[k]["oos"]["cagr"] - so["cagr"], 2),
                     "is_minus_cur": round(res[k]["is"]["cagr"] - res["CUR"]["is"]["cagr"], 2), "mdd_ok": res[k]["oos"]["mdd"] > so["mdd"]}
                 for k in res}
    out["yr_diff_vs_CUR"] = {k: {y: round(v - res["CUR"]["yr"].get(y, 0), 1) for y, v in res[k]["yr"].items() if y >= 2017}
                             for k in res if k != "CUR"}
    lk = idx[like & osM]
    out.update({"like_doc": like_doc, "like_from": str(lk[0].date()) if len(lk) else None, "like_to": str(lk[-1].date()) if len(lk) else None,
                "is": [DM.IS0, DM.IS1], "oos": [DM.OS0, str(idx[-1].date())], "reg_on_oos_pct": round(float(regC[osM].mean() * 100), 1),
                "meta": meta, "secs": round(time.time() - t0)})
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")
    print("끝", pick, res[pick]["oos"], "secs", out["secs"])


if __name__ == "__main__":
    main()
