"""📈 12/9 12시 (사용자 「네 추천대로」 = Q12/9-1 ①) — 흐름 넣은 ⚡ 틀에서 Q12/8-3·4 다시 재기 (k1209_eqdial2)
  배경: k1208_eqdial 은 월말 흐름이 빠진 닮은꼴 틀 · 실제 ⚡ 기본 칸은 💼 장부(흐름 포함)를 따라감 (k1209_kickflow).
  틀 둘:
    F1 = 닮은꼴(SPY½·QQQ½) + 흐름(TLT·f1.0·K5·문턱 0.5%p · 💼·🎯 과 같은 숫자)
    F2 = F1 의 주식 칸을 나스닥100 100% 로(💼 11/18~ 코어와 같은 쪽 · 참고)
  다시 잼: 12/8 과 같은 격자 — 킥 칸 → QQQ s(0/19/30/40/50%) × 변동성 목표(18/22/26/끔) × 국면 C 아닐 때 주식 몫(63/80/95%)
  고르기(12/8 과 같은 규칙 · 미리 정함): 앞 연수익 ≥ 그 틀의 지금 판(CUR) +1 인 판 중 앞 샤프 1등.
  명시 확인: Q12/8-3 판(S0_T22_O80) · Q12/8-4 ① S40_T18_O95 · ② S30_T26_O95 를 각 틀에서.
→ market/lab/k1209_eqdial2.json · 매수 추천 아님 · 레버리지 없음
"""
from __future__ import annotations
import datetime as dt, json, sys, time, importlib.util, itertools, signal, os
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1])); sys.path.insert(0, str(HERE))
import numpy as np
import pandas as pd

OUT = Path("market/lab/k1209_eqdial2.json")


def _bye(*_):
    print("시간 초과 25분 — 스스로 끝냄", flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1500)
except Exception:
    pass


def _mod(name, fn):
    spec = importlib.util.spec_from_file_location(name, HERE / fn)
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m


DM = _mod('dm', 'k1207_dualmom.py')
KF = _mod('kf', 'k1209_kickflow.py')
COST = 0.001
idx_month = None


def base2(C1, regC, sig, rbond, core="sq", e_on=0.95, g_on=0.05, e_off=0.63, g_off=0.11, tgt=0.18, floor=0.5, f=1.0, cost=COST):
    """⚡ 기본 칸 + 흐름 · core 'sq' = SPY½·QQQ½ · 'q' = QQQ 전부 · tgt ≥ 1 이면 변동성 맞춤 끔."""
    R = C1[['SPY', 'QQQ', 'GLD', 'BIL']].pct_change().fillna(0.0)
    v = (0.5 * R['SPY'] + 0.5 * R['QQQ']).rolling(20).std() * np.sqrt(252)
    sc = np.ones(len(C1)) if tgt >= 1 else DM.hold_band(np.clip(tgt / v.bfill().values, floor, 1.0))
    e = np.where(regC, e_on, e_off) * sc; g = np.where(regC, g_on, g_off) * sc
    tot = e + g; over = np.maximum(tot, 1.0); e = e / over; g = g / over
    e = np.r_[e[0], e[:-1]]; g = np.r_[g[0], g[:-1]]            # 그날 종가 판단 → 다음 날부터
    c = 1 - e - g; b = np.zeros(len(e))
    if f > 0 and sig is not None:
        up = sig > 0; dn = sig < 0
        b[up] = e[up] * f; e = np.where(up, e * (1 - f), e)
        add = (g + c) * f
        e = np.where(dn, e + add, e); g = np.where(dn, g * (1 - f), g); c = np.where(dn, c * (1 - f), c)
    ws, wq = (0.5, 0.5) if core == "sq" else (0.0, 1.0)
    H = np.column_stack([e * ws, e * wq, g, b, c])
    turn = np.r_[0.0, np.abs(np.diff(H[:, :4], axis=0)).sum(1)]
    rr = np.column_stack([R['SPY'].values, R['QQQ'].values, R['GLD'].values, rbond, R['BIL'].values])
    return (H * rr).sum(1) - turn * cost


def mix_run(parts, W, cost=COST):
    n, k = W.shape
    R = np.column_stack(parts)
    w = W[0].copy(); out = np.zeros(n); tgt_prev = W[0].copy(); mon = None
    for i in range(n):
        if i > 0:
            out[i] = float(w @ R[i])
            g = w * (1 + R[i]); s = g.sum(); w = g / s if s > 0 else g
        t = W[i - 1] if i > 0 else W[0]
        m = idx_month[i]
        if np.abs(t - tgt_prev).sum() > 1e-9 or m != mon:
            out[i] -= float(np.abs(t - w).sum()) * cost; w = t.copy(); tgt_prev = t.copy(); mon = m
    return out


def main():
    global idx_month
    t0 = time.time()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    out = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M KST"), "topic": "흐름 넣은 ⚡ 틀에서 주식 몫 다이얼 다시",
           "note": "F1 = 닮은꼴(SPY½·QQQ½)+흐름 · F2 = 주식 칸 QQQ 전부+흐름 · <F>_CUR = 그 틀의 지금 ⚡(킥 돌파 칸 19%) · <F>_S<s>_T<tgt>_O<e_off> = 킥 칸 s% 를 QQQ 로 늘 듦 · "
                   "NOFLOW_CUR = 12/8 틀(흐름 없음) · 다음 날 종가 · 비용 0.1% · 레버리지 없음 · 매수 추천 아님"}
    allt = DM.CORE + [t for t in DM.ETF if t not in DM.CORE] + ['TLT', 'IEF']
    O1, C1 = DM.load(allt)
    tn = None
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
    m200 = spy.rolling(200).mean(); m50 = spy.rolling(50).mean()
    regC = ((spy > m200) & (m50 > m200) & (m200 > m200.shift(20))).fillna(False).values
    regC_lag = np.r_[False, regC[:-1]]
    like = (spy / spy.shift(756) - 1 >= 0.30).fillna(False).values
    like_doc = "S&P 3년 +30%↑"
    if tn is not None:
        like = like & (tn.reindex(idx).ffill().values >= 4.0); like_doc += " · 미 10년 금리 4%↑"
    isM = (idx >= DM.IS0) & (idx <= DM.IS1); osM = idx >= DM.OS0; allM = idx >= DM.IS0
    yr = idx.year
    spy_r = spy.pct_change().fillna(0).values
    rq = C1['QQQ'].pct_change().fillna(0).values
    rT = C1['TLT'].pct_change().fillna(0).values
    DMs, _ = KF.drifts(C1)
    SIG = {}

    def sg(lag=2):
        if lag not in SIG:
            SIG[lag] = KF.make(idx, DMs, K=5, th=0.005, lag=lag)
        return SIG[lag]

    def ev(r):
        e = {"is": DM.stats(r[isM]), "oos": DM.stats(r[osM]), "like": DM.stats(r[like & osM]) if (like & osM).sum() > 60 else None,
             "yr": {int(y): round(float((np.prod(1 + r[(yr == y) & allM]) - 1) * 100), 1) for y in sorted(set(yr[allM]))}}
        e["worst_oos"] = min(v for y, v in e["yr"].items() if y >= 2017)
        return e

    res = {}

    def put(nm, r, quiet=False):
        res[nm] = ev(r)
        if not quiet:
            o = res[nm]["oos"]; i_ = res[nm]["is"]
            print(nm, "앞", i_["cagr"], i_["sharpe"], i_["mdd"], "| 뒤", o["cagr"], o["mdd"], o["sharpe"], round(time.time() - t0), flush=True)
        out["res"] = res

    cols = [t for t in DM.ETF if t in C1.columns]
    C = C1[cols]; win = 252
    brk = (C >= C.rolling(win, min_periods=int(win * 0.8)).max()) & (C.shift(1) < C.shift(1).rolling(win, min_periods=int(win * 0.8)).max())
    order = C.pct_change(63).sub(spy.pct_change(63), axis=0)

    def with_kick(rb):
        r, _, _ = DM.sim(C, rb, order, None, brk, allM, DM.SLEEVE, DM.SLOTS, osM, None)
        return r

    rb0, _ = DM.base_ret(C1[DM.CORE])
    put("NOFLOW_CUR", with_kick(rb0))

    def run(core, s, tg, eo, cost=COST, reg=regC, lag=2, eon=0.95, gon=0.05, goff=0.11):
        rb = base2(C1, reg, sg(lag), rT, core=core, e_on=eon, g_on=gon, e_off=eo, g_off=goff, tgt=tg, cost=cost)
        if s <= 0:
            return rb
        W = np.column_stack([np.full(len(idx), 1 - s), np.full(len(idx), s)])
        return mix_run([rb, rq], W, cost)

    S_ = [0.0, 0.19, 0.30, 0.40, 0.50]; T_ = [0.18, 0.22, 0.26, 1.0]; E_ = [0.63, 0.80, 0.95]
    picks = {}; shk = {}
    for F, core in (("F1", "sq"), ("F2", "q")):
        put(f"{F}_CUR", with_kick(base2(C1, regC, sg(), rT, core=core)))
        grid = {}
        for s, tg, eo in itertools.product(S_, T_, E_):
            nm = f"{F}_S{int(s*100)}_T{int(tg*100)}_O{int(eo*100)}"
            put(nm, run(core, s, tg, eo), quiet=True); grid[nm] = (s, tg, eo)
        print(F, "격자 끝", round(time.time() - t0), flush=True)
        cur = res[f"{F}_CUR"]["is"]["cagr"]
        ok = [k for k in grid if res[k]["is"]["cagr"] >= cur + 1.0]
        pk = max(ok, key=lambda k: res[k]["is"]["sharpe"]) if ok else None
        a = pd.Series({k: res[k]["is"]["cagr"] for k in grid}); b = pd.Series({k: res[k]["oos"]["cagr"] for k in grid})
        sa = pd.Series({k: res[k]["oos"]["sharpe"] for k in grid}); ea = pd.Series({k: res[k]["oos"]["cagr"] for k in grid})
        picks[F] = {"pick": pk, "rank_corr_cagr": round(float(a.rank().corr(b.rank())), 3),
                    "oos_sharpe_vs_cagr_corr": round(float(sa.corr(ea)), 3),
                    "best_oos_sharpe": max(grid, key=lambda k: res[k]["oos"]["sharpe"]),
                    "n_sharpe_above_cur": int(sum(1 for k in grid if res[k]["oos"]["sharpe"] > res[f"{F}_CUR"]["oos"]["sharpe"])),
                    "n_oos_plus3_mdd_ok": int(sum(1 for k in grid if res[k]["oos"]["cagr"] >= res[f"{F}_CUR"]["oos"]["cagr"] + 3 and res[k]["oos"]["mdd"] > -33.7))}
        if pk:
            s, tg, eo = grid[pk]
            for lab, ss, tt, ee in (("s×0.8", s * 0.8, tg, eo), ("s×1.2", min(s * 1.2, 0.9), tg, eo),
                                    ("tgt×0.8", s, tg * 0.8 if tg < 1 else 0.8, eo), ("tgt×1.2", s, min(tg * 1.2, 1.0), eo),
                                    ("off×0.8", s, tg, eo * 0.8), ("off×1.2", s, tg, min(eo * 1.2, 1.0))):
                nm = f"{F}_p_{lab}"; put(nm, run(core, ss, tt, ee)); shk[nm] = pk
            put(f"{F}_p_c25", run(core, s, tg, eo, cost=0.0025)); shk[f"{F}_p_c25"] = pk
            put(f"{F}_CUR_c25", with_kick(base2(C1, regC, sg(), rT, core=core, cost=0.0025)))
            put(f"{F}_p_reglag", run(core, s, tg, eo, reg=regC_lag)); shk[f"{F}_p_reglag"] = pk
            put(f"{F}_p_flowlag", run(core, s, tg, eo, lag=3)); shk[f"{F}_p_flowlag"] = pk
        for q in ("S0_T22_O80", "S40_T18_O95", "S30_T26_O95", "S40_T18_O63", "S0_T18_O63"):
            print("확인", F, q, res.get(f"{F}_{q}", {}).get("oos"), flush=True)
    out["picks"] = picks; out["shakes"] = shk
    out["spy"] = ev(spy_r); out["qqq"] = ev(rq)
    so = out["spy"]["oos"]
    out["vs"] = {}
    for k in res:
        F = k.split("_")[0]
        base = res.get(f"{F}_CUR") if F in ("F1", "F2") else res["NOFLOW_CUR"]
        out["vs"][k] = {"oos_minus_cur": round(res[k]["oos"]["cagr"] - base["oos"]["cagr"], 2), "is_minus_cur": round(res[k]["is"]["cagr"] - base["is"]["cagr"], 2),
                        "sharpe_oos_minus_cur": round(res[k]["oos"]["sharpe"] - base["oos"]["sharpe"], 3), "oos_minus_spy": round(res[k]["oos"]["cagr"] - so["cagr"], 2),
                        "mdd_ok": res[k]["oos"]["mdd"] > so["mdd"]}
    keys = []
    for F in ("F1", "F2"):
        keys += [f"{F}_{q}" for q in ("S0_T22_O80", "S40_T18_O95", "S30_T26_O95")]
        if picks[F]["pick"]:
            keys.append(picks[F]["pick"])
    out["yr_diff_vs_CUR"] = {k: {y: round(v - res[k.split('_')[0] + "_CUR"]["yr"].get(y, 0), 1) for y, v in res[k]["yr"].items()} for k in keys if k in res}
    lk = idx[like & osM]
    out.update({"like_doc": like_doc, "like_from": str(lk[0].date()) if len(lk) else None, "like_days": int((like & osM).sum()),
                "is": [DM.IS0, DM.IS1], "oos": [DM.OS0, str(idx[-1].date())], "secs": round(time.time() - t0)})
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1, default=str), encoding="utf-8")
    print("끝", picks, "secs", out["secs"])


if __name__ == "__main__":
    main()
