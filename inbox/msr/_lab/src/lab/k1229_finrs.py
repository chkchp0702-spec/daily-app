"""🎚 12/29 후보 17 「금융주(은행) 상대 강도」 — 깊은 장(−20%↓)에서 그 나라 금융주가 시장보다 먼저 돌아설 때 3개월 뒤
결과를 보기 전에 정한 것(안 바꿈):
 자료 = yfinance 개별 금융주 같은 무게 바구니(나라마다 5~10종목 · 그날 값 있는 종목만 · 2종목↑) ÷ 그 나라 대표 지수 · 비밀 값 없음
 줄 = 한국(코스피·코스닥 ← ÷코스피) · 일본(닛케이) · 중국 본토(상해·심천·과창판·창업판 ← ÷상해종합) · 홍콩(항셍·H주·항셍테크 ← ÷항셍) · 미국(반도체·S&P500·나스닥100 ← ÷S&P500)
 늦춤 = 1거래일
 점수(방향 고정 · 클수록 이익): F1 = log(비율) 60거래일 변화(최근 금융주가 이김) · F2 = log(비율) − 지난 120거래일 최저(바닥에서 먼저 돌아선 폭)
 채점 = 깊은 날(−20%↓ · 시장마다 5일마다) 3개월 이익 · F1·F2 중 앞 AUC 1등 하나 →
   통과 = 앞·뒤 AUC 0.55↑ + 5분위 칸 차 10%p↑ + 손잡이(문턱 −16·−24% · 늦춤 3일 · F1 48·72일 / F2 96·144일) 모두 유지
          + 가짜(비율 줄을 500거래일 넘게 빙 돌림 100벌) 통과율 10% 미만
 몫 = 12/23 과 같은 3가지(Tq_100 · Tq_50 · grad) 중 앞 샤프 1등 → 뒤 ①~④ + 손잡이 + 가짜 30벌
 참고: 6개월 · −30%↓(지금과 비슷한 장) · 표본 시작점 0~4 · 5년 구간 · 줄 묶음별.
 ⚠ 바구니는 「지금 살아 있는 큰 금융주」라 살아남은 쪽 치우침이 있음(망한 은행 없음) · 지수는 배당 빠진 값.
결과: market/lab/k1229_finrs.json · 👻 simple3_shadow.json 오늘 줄
"""
import json, os, sys, time, datetime as dt
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1130_graded as G, k1130_deep as D, k1215_nonlin as K, k1217_simple3 as S3, k1218_nfshare as N, k1222_pcr as P

OUT = "market/lab/k1229_finrs.json"; SPLIT = pd.Timestamp(G.SPLIT)
LINES = {  # 줄: (금융주 티커들, 나눌 지수 키)
    "KR": (["055550.KS", "086790.KS", "105560.KS", "000810.KS", "024110.KS", "032830.KS", "006800.KS", "016360.KS", "005940.KS"], "kospi"),
    "JP": (["8306.T", "8316.T", "8411.T", "8604.T", "8766.T", "8591.T", "8601.T", "8750.T"], "nikkei"),
    "CN": (["600036.SS", "600000.SS", "000001.SZ", "601318.SS", "601398.SS", "601166.SS", "600030.SS", "601988.SS"], "shanghai"),
    "HK": (["0005.HK", "0011.HK", "0939.HK", "1398.HK", "2318.HK", "0388.HK", "2388.HK", "3988.HK"], "hsi"),
    "US": (["JPM", "BAC", "WFC", "C", "USB", "PNC", "AXP", "GS", "MS", "MET"], "sp500"),
}
CC = {"kospi": "KR", "kosdaq": "KR", "nikkei": "JP", "shanghai": "CN", "shenzhen": "CN", "star50": "CN", "chinext": "CN",
      "hsi": "HK", "hscei": "HK", "hstech": "HK", "sox": "US", "sp500": "US", "nasdaq": "US"}
GRP = {"한국": ["kospi", "kosdaq"], "일본": ["nikkei"], "중국 본토": ["shanghai", "shenzhen", "star50", "chinext"], "홍콩": ["hsi", "hscei", "hstech"], "미국": ["sox", "sp500", "nasdaq"]}
FETCH = G.fetch


def basket(tks, R, ln):
    rets, got = [], []
    for tk in tks:
        try:
            s, _ = FETCH([tk]); r = s.pct_change(); r[(r.abs() > 0.5)] = 0.0; rets.append(r.rename(tk)); got.append(tk)
        except Exception as ex: R["skip"]["%s %s" % (ln, tk)] = str(ex)[:60]
    if len(rets) < 2: return None, got
    df = pd.concat(rets, axis=1).sort_index(); n = df.notna().sum(axis=1); m = df.mean(axis=1).where(n >= 2)
    m = m[m.index >= m.first_valid_index()].fillna(0.0)
    return np.exp(np.log1p(m).cumsum()), got


def get_ratio(PX, R):
    LR, info = {}, {}
    for ln, (tks, den) in LINES.items():
        if den not in PX: R["skip"]["line " + ln] = "지수 없음"; continue
        b, got = basket(tks, R, ln)
        if b is None: R["skip"]["line " + ln] = "금융주 2개 미만"; continue
        c = PX[den]; idx = c.index.intersection(b.index); idx = idx[idx >= b.index[0]]
        lr = np.log(b.reindex(idx) / c.reindex(idx)).dropna()
        if len(lr) < 600: R["skip"]["line " + ln] = "%d일" % len(lr); continue
        LR[ln] = lr; info[ln] = {"stocks": got, "from": str(lr.index[0].date()), "to": str(lr.index[-1].date()), "n": len(lr)}
    return LR, info


def mk(lr, kind, w=60, lw=120):
    if kind == "F1": return lr - lr.shift(w)
    return lr - lr.rolling(lw, min_periods=lw).min()


def align(PX, LR, kind, lag=1, **kw):
    out = {}
    for k, c in PX.items():
        ln = CC[k]
        if ln not in LR: out[k] = None; continue
        out[k] = G.lag_to(mk(LR[ln], kind, **kw).dropna(), c.index, lag)
    return out


def roll(LR, off):
    return {ln: pd.Series(np.roll(s.values, off % len(s)), index=s.index) for ln, s in LR.items()}


def by5y(ALL, SC, hk="h63", th=-0.20):
    x, y, d = [], [], []
    for k, F in ALL.items():
        if SC.get(k) is None: continue
        s = F[F["dd"] <= th].iloc[::5]; v = SC[k].reindex(s.index); m = s["_f_" + hk].notna() & v.notna()
        x += list(v[m]); y += list((s["_f_" + hk][m] > 0).astype(int)); d += list(s.index[m])
    x, y, yr = np.array(x, float), np.array(y), pd.DatetimeIndex(d).year.values; out = {}
    for a in range(1990, 2030, 5):
        m = (yr >= a) & (yr < a + 5)
        if m.sum() >= 60 and 0 < y[m].mean() < 1: out["%d" % a] = {"n": int(m.sum()), "auc": round(G.auc(x[m], y[m]), 3)}
    return out


def main():
    t0 = time.time(); os.makedirs("market/lab", exist_ok=True)
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "skip": {},
         "caution": "바구니 = 지금 살아 있는 큰 금융주(살아남은 쪽 치우침) · 중국 본토 4곳·홍콩 3곳·미국 3곳이 각각 한 줄을 같이 씀"}
    PX, M, VOL = {}, {}, {}
    for k, (tks, nm, L) in G.IDX.items():
        try: PX[k], s_ = FETCH(tks); VOL[k] = D.fetch_vol([s_])
        except Exception as ex: R["skip"][k] = str(ex)[:120]
    for k, tks in G.MAC.items():
        try: M[k], _ = FETCH(tks)
        except Exception as ex: R["skip"]["거시 " + k] = str(ex)[:80]
    LR, info = get_ratio(PX, R); R["data"] = info; R["t_fetch"] = round(time.time() - t0)
    if len(LR) < 2:
        R["verdict"] = {"mark_score": "자료 없음", "mark_share": "자료 없음"}
        json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1); print("금융주 못 받음", R["skip"]); return
    ALL = {k: D.extra(G.features(c, PX, M, k), c, VOL.get(k)) for k, c in PX.items()}
    SCO = {}
    for kd in ("F1", "F2"):
        SC = align(PX, LR, kd); SCO[kd] = SC
        R[kd] = {"h63": P.ext(ALL, SC), "h126": P.ext(ALL, SC, "h126"), "alike30_h63": P.ext(ALL, SC, th=-0.30), "alike30_h126": P.ext(ALL, SC, "h126", th=-0.30),
                 "offsets_h63": [P.ext(ALL, SC, o=o)["pass"] for o in range(5)], "by5y_h63": by5y(ALL, SC),
                 "groups_h63": {g: P.ext({k: ALL[k] for k in ks if k in ALL}, SC, mn=60) for g, ks in GRP.items()}}
    pick = max(("F1", "F2"), key=lambda q: R[q]["h63"]["front"].get("auc") or 0); R["pick"] = pick
    rob = {"dd16": P.ext(ALL, SCO[pick], th=-0.16), "dd24": P.ext(ALL, SCO[pick], th=-0.24), "lag3": P.ext(ALL, align(PX, LR, pick, 3))}
    if pick == "F1": rob["w48"] = P.ext(ALL, align(PX, LR, "F1", w=48)); rob["w72"] = P.ext(ALL, align(PX, LR, "F1", w=72))
    else: rob["lw96"] = P.ext(ALL, align(PX, LR, "F2", lw=96)); rob["lw144"] = P.ext(ALL, align(PX, LR, "F2", lw=144))
    R["robust"] = rob
    rng = np.random.default_rng(1229); nmin = min(len(s) for s in LR.values()); fp, fa, ba = 0, [], []
    for i in range(100):
        off = int(rng.integers(500, nmin - 500)); t = P.ext(ALL, align(PX, roll(LR, off), pick))
        fp += int(t["pass"]); fa.append(t["front"].get("auc")); ba.append(t["back"].get("auc"))
    ra = R[pick]["h63"]; fa = [x for x in fa if x is not None]; ba = [x for x in ba if x is not None]
    R["fake"] = {"n": 100, "pass_rate": round(fp / 100, 2),
                 "front_beats_pct": round(float(np.mean(np.array(fa) < (ra["front"].get("auc") or 0)) * 100)) if fa else None,
                 "back_beats_pct": round(float(np.mean(np.array(ba) < (ra["back"].get("auc") or 0)) * 100)) if ba else None}
    sc_pass = bool(ra["pass"] and all(v["pass"] for v in rob.values()) and R["fake"]["pass_rate"] < 0.10)
    R["t_score"] = round(time.time() - t0)

    def fill(d): return {k: (v if v is not None else pd.Series(np.nan, index=PX[k].index)) for k, v in d.items()}
    BASE = N.base_of(PX, ALL); NF = SCO[pick]; NFf = fill(NF); PD = P.past_deep(ALL, NF, -0.20)

    def run(meth, NF_=NFf, PD_=PD, th=-0.20, **kw):
        SH = {k: N.share(k, ALL[k], c, NF_[k], PD_, meth, **kw) for k, c in PX.items()}
        return {s: N.evaluate(PX, ALL, SH, BASE, s, th) for s in ("front", "back")}
    METH = ["Tq_100", "Tq_50", "grad"]; res = {m: run(m) for m in METH + ["always"]}
    R["methods"] = {m: {s: {**N.slim(v[0]), "ok": v[1]} for s, v in r.items()} for m, r in res.items()}
    best = max(METH, key=lambda m: res[m]["front"][0].get("sharpe", [-9])[0]); R["share_pick"] = best
    kn = {}
    for d_ in (-0.16, -0.24): kn["dd%d" % int(-d_ * 100)] = run(best, PD_=P.past_deep(ALL, NF, d_), dd=d_)
    if best.startswith("Tq"): kn["q48"] = run(best, q=0.48); kn["q72"] = run(best, q=0.72)
    n2 = align(PX, LR, pick, 3); kn["lag3"] = run(best, NF_=fill(n2), PD_=P.past_deep(ALL, n2, -0.20))
    R["share_knobs"] = {a: {s: {**N.slim(v[0]), "ok": v[1]} for s, v in r.items()} for a, r in kn.items()}
    a30 = run(best, th=-0.30); R["share_alike30"] = {s: {x: a30[s][0].get(x) for x in ("sharpe_wins", "six_wins", "six_gain", "dip_diff")} for s in a30}
    nr, okc = 0, {"front": 0, "back": 0}
    while nr < 30 and time.time() - t0 < 960:
        off = int(rng.integers(500, nmin - 500)); n2 = align(PX, roll(LR, off), pick)
        r = run(best, NF_=fill(n2), PD_=P.past_deep(ALL, n2, -0.20)); nr += 1
        for s in okc: okc[s] += int(r[s][1])
    R["share_fake"] = {"n": nr, "front_pass": okc["front"], "back_pass": okc["back"]}
    f_ok, b_ok = res[best]["front"][1], res[best]["back"][1]; srob = {a: bool(r["front"][1] and r["back"][1]) for a, r in kn.items()}
    sh_pass = bool(f_ok and b_ok and all(srob.values()) and okc["back"] / max(nr, 1) < 0.10)
    R["verdict"] = {"score_pick": pick, "score_main": ra["pass"], "score_robust": {a: v["pass"] for a, v in rob.items()}, "score_fake_rate": R["fake"]["pass_rate"],
                    "score_pass": sc_pass, "share_pick": best, "share_front": f_ok, "share_back": b_ok, "share_robust": srob,
                    "share_fake_back_rate": round(okc["back"] / max(nr, 1), 2), "share_pass": sh_pass,
                    "mark_score": "✅" if sc_pass else ("🟡" if ((ra["back"].get("auc") or 0) >= 0.55 or (ra["front"].get("auc") or 0) >= 0.55) else "❌"),
                    "mark_share": "✅" if sh_pass else ("🟡" if (b_ok or f_ok) else "❌")}
    td = {}
    for k, c in PX.items():
        F = ALL[k]; x = NFf[k].iloc[-1]; a = PD.get(c.index[-1].year)
        td[k] = {"last": str(c.index[-1].date()), "line": CC[k], "dd": round(float(F["dd"].iloc[-1] * 100), 1), "score": None if pd.isna(x) else round(float(x), 3),
                 "pct": None if (a is None or pd.isna(x)) else round(float(np.searchsorted(a, x) / len(a) * 100)),
                 "now": float(N.share(k, F, c, NFf[k], PD, "now").iloc[-1]), "m": float(N.share(k, F, c, NFf[k], PD, best).iloc[-1])}
    R["today"] = td
    try:
        K.HS = {"h63": 63, "h126": 126}; Pl = K.pool(ALL); pp = K.walk_gen(Pl, "h63", S3.mk_simple(S3.W3, cal=True)); S3.shadow(PX, ALL, Pl, pp, R)
    except Exception as ex: R["skip"]["shadow"] = str(ex)[:150]
    R["t_total"] = round(time.time() - t0)
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1, default=str)
    print("data", R["data"]); print("skip", R["skip"], "t", R["t_total"]); print("verdict", json.dumps(R["verdict"], ensure_ascii=False))
    for q in ("F1", "F2"): print(q, {s: R[q]["h63"][s] for s in ("front", "back")})


if __name__ == "__main__":
    main()
