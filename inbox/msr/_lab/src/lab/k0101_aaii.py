"""🎚 1/1 후보 23 「개인 투자자 심리(AAII 주간 설문) 극단 비관」 — 깊은 장(−20%↓)에서 3개월 뒤
결과를 보기 전에 정한 것(안 바꿈):
 자료 A = AAII 주간 설문(1987~ · 강세·약세 비율) · aaii.com 공개 sentiment.xls 를 직접 받음(비밀 값 없음) · 13곳 공통 한 줄(미국)
        · 설문 날짜 + 7일 뒤부터 씀(목요일 발표 · 넉넉히 늦춤) → 내 달력에서 1거래일 더 늦춤
 점수(방향 고정 · 클수록 이익 = 더 비관일수록 이익): A1 = (약세−강세) 4주 평균의 지난 52주 대비 z(극단 비관) · A2 = (약세−강세) 4주 평균 그대로
 ※ AAII 를 못 받거나 읽을 부품이 없으면 같은 틀로 후보 26 「은행 대출 기준 강화 비율(연준 SLOOS · FRED DRTSCILM · 분기)」로 바꿔 돌림:
        S1 = 강화 비율 수준(빡빡할수록 이익) · S2 = 지난 4분기 최고에서 내려온 폭(풀리기 시작할수록 이익) · 분기 날짜 + 2달 뒤 달 첫날부터(발표 늦음)
 채점 = 깊은 날(−20%↓ · 시장마다 5일마다) 3개월 이익 · 점수 2개 중 앞 AUC 1등 하나 →
   통과 = 앞·뒤 AUC 0.55↑ + 5분위 칸 차 10%p↑ + 손잡이(문턱 −16·−24% · 늦춤 더 · 창 ×0.8·×1.2) 모두 유지 + 가짜(줄 빙 돌림 100벌) 통과율 10% 미만
 몫 = 12/23 과 같은 3가지(Tq_100 · Tq_50 · grad) 중 앞 샤프 1등 → 뒤 ①~④ + 손잡이 + 가짜 30벌
 참고: 6개월 · −30%↓(지금과 비슷한 장) · 표본 시작점 0~4 · 5년 구간 · 시장 묶음별.
 ⚠ 한 줄을 13곳이 같이 씀 → 실제 표본은 「서로 다른 해」 수.
결과: market/lab/k0101_aaii.json · 👻 simple3_shadow.json 오늘 줄
"""
import json, os, sys, time, io, re, zipfile, datetime as dt
import xml.etree.ElementTree as ET
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1130_graded as G, k1130_deep as D, k1215_nonlin as K, k1217_simple3 as S3, k1218_nfshare as N, k1222_pcr as P

OUT = "market/lab/k0101_aaii.json"; SPLIT = pd.Timestamp(G.SPLIT)
CC = {k: "G" for k in ("kospi", "kosdaq", "nikkei", "shanghai", "shenzhen", "star50", "chinext", "hsi", "hscei", "hstech", "sox", "sp500", "nasdaq")}
GRP = {"한국": ["kospi", "kosdaq"], "일본": ["nikkei"], "중국 본토": ["shanghai", "shenzhen", "star50", "chinext"], "홍콩": ["hsi", "hscei", "hstech"], "미국": ["sox", "sp500", "nasdaq"]}
FETCH = G.fetch
AAII_URLS = ["https://www.aaii.com/files/surveys/sentiment.xls", "https://www.aaii.com/files/surveys/sentiment.xlsx"]
SRC = {"kind": None}
KINDS = {"aaii": ("A1", "A2"), "sloos": ("S1", "S2")}


def _get(url, n=20000000, to=40):
    import urllib.request
    rq = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36",
                                             "Accept": "*/*", "Referer": "https://www.aaii.com/sentimentsurvey"})
    with urllib.request.urlopen(rq, timeout=to) as r: return r.read(n)


def parse_aaii(raw):
    df = None; errs = []
    for eng in ("xlrd", None, "openpyxl", "calamine"):
        try:
            df = pd.read_excel(io.BytesIO(raw), header=None, engine=eng) if eng else pd.read_excel(io.BytesIO(raw), header=None); break
        except Exception as ex: errs.append("%s:%s" % (eng, str(ex)[:60]))
    if df is None: raise RuntimeError("엑셀 못 읽음 " + " | ".join(errs))
    hi = None
    for i in range(min(15, len(df))):
        row = [str(x).lower() for x in df.iloc[i].values]
        if any("bullish" in x for x in row) and any("bearish" in x for x in row): hi = i; break
    if hi is None: raise RuntimeError("bullish/bearish 머리줄 없음")
    row = [str(x).lower() for x in df.iloc[hi].values]
    cb = [j for j, x in enumerate(row) if "bullish" in x][0]; ce = [j for j, x in enumerate(row) if "bearish" in x][0]
    d = pd.to_datetime(df.iloc[hi + 1:, 0], errors="coerce")
    num = pd.to_numeric(df.iloc[hi + 1:, 0], errors="coerce")
    d = d.where(~(num.between(20000, 80000)), pd.Timestamp("1899-12-30") + pd.to_timedelta(num, unit="D"))
    bu = pd.to_numeric(df.iloc[hi + 1:, cb], errors="coerce"); be = pd.to_numeric(df.iloc[hi + 1:, ce], errors="coerce")
    s = pd.Series((be - bu).values, index=pd.DatetimeIndex(d.values))
    s = s[s.index.notna()].dropna().sort_index(); s = s[~s.index.duplicated(keep="last")]
    if s.abs().median() > 1.5: s = s / 100.0
    s = s[(s.index > "1987-01-01") & (s.abs() <= 1.5)]
    return s


def get_aaii(R):
    tried = {}
    for u in AAII_URLS:
        try:
            raw = _get(u); s = parse_aaii(raw); tried[u] = "%d주" % len(s)
            if len(s) >= 500: R["src"] = {"kind": "aaii", "url": u, "tried": tried}; return s
        except Exception as ex: tried[u] = str(ex)[:120]
    R["src_aaii_tried"] = tried; return None


def get_sloos(R):
    try:
        t = _get("https://fred.stlouisfed.org/graph/fredgraph.csv?id=DRTSCILM", to=60).decode(); df = pd.read_csv(io.StringIO(t))
        s = pd.to_numeric(df[df.columns[-1]], errors="coerce"); s.index = pd.to_datetime(df[df.columns[0]]); s = s.dropna().sort_index()
        if len(s) >= 60: R["src"] = {"kind": "sloos", "url": "FRED DRTSCILM"}; return s
        R["src_sloos_tried"] = "%d줄" % len(s)
    except Exception as ex: R["src_sloos_tried"] = str(ex)[:120]
    return None


def mk(e, kind, w=None):
    if kind == "A1":
        w = w or 52; a = e.rolling(4).mean(); return (a - a.rolling(w, min_periods=int(w * 0.8)).mean()) / a.rolling(w, min_periods=int(w * 0.8)).std()
    if kind == "A2":
        w = w or 4; return e.rolling(w).mean()
    if kind == "S1":
        w = w or 1; return e.rolling(w).mean()
    w = w or 4; return -(e - e.rolling(w, min_periods=w).max())  # S2: 최고에서 내려온 폭


def avail(s, lag):
    x = s.copy()
    if SRC["kind"] == "aaii": x.index = x.index + pd.Timedelta(days=7 * lag)
    else: x.index = (x.index + pd.DateOffset(months=2 * lag)).to_period("M").to_timestamp()
    return x


def align(PX, LR, kind, lag=1, **kw):
    out = {}
    for k, c in PX.items():
        ln = CC[k]
        if ln not in LR: out[k] = None; continue
        out[k] = G.lag_to(avail(mk(LR[ln], kind, **kw).dropna(), lag), c.index, 0).shift(1)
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
         "caution": "미국 한 줄을 13곳이 같이 씀 · 발표 늦음 반영"}
    MG = get_aaii(R); SRC["kind"] = "aaii"
    if MG is None: MG = get_sloos(R); SRC["kind"] = "sloos" if MG is not None else None
    R["kind"] = SRC["kind"]; KA, KB = KINDS.get(SRC["kind"] or "aaii")
    PX, M, VOL = {}, {}, {}
    for k, (tks, nm, L) in G.IDX.items():
        try: PX[k], s_ = FETCH(tks); VOL[k] = D.fetch_vol([s_])
        except Exception as ex: R["skip"][k] = str(ex)[:120]
    for k, tks in G.MAC.items():
        try: M[k], _ = FETCH(tks)
        except Exception as ex: R["skip"]["거시 " + k] = str(ex)[:80]
    LR, info = {}, {}
    if MG is not None:
        LR["G"] = MG; info["G"] = {"from": str(MG.index[0].date()), "to": str(MG.index[-1].date()), "n": len(MG), "last": round(float(MG.iloc[-1]), 4), "last_date": str(MG.index[-1].date()), "tail": {str(i.date()): round(float(v), 4) for i, v in MG.tail(8).items()}}
    R["data"] = info; R["t_fetch"] = round(time.time() - t0)
    if len(LR) < 1:
        R["verdict"] = {"mark_score": "자료 없음", "mark_share": "자료 없음"}
        json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1); print("자료 못 받음", R.get("src_aaii_tried"), R.get("src_sloos_tried")); return
    ALL = {k: D.extra(G.features(c, PX, M, k), c, VOL.get(k)) for k, c in PX.items()}
    SCO = {}
    for kd in (KA, KB):
        SC = align(PX, LR, kd); SCO[kd] = SC
        R[kd] = {"h63": P.ext(ALL, SC), "h126": P.ext(ALL, SC, "h126"), "alike30_h63": P.ext(ALL, SC, th=-0.30), "alike30_h126": P.ext(ALL, SC, "h126", th=-0.30),
                 "offsets_h63": [P.ext(ALL, SC, o=o)["pass"] for o in range(5)], "by5y_h63": by5y(ALL, SC),
                 "groups_h63": {g: P.ext({k: ALL[k] for k in ks if k in ALL}, SC, mn=60) for g, ks in GRP.items()}}
    pick = max((KA, KB), key=lambda q: R[q]["h63"]["front"].get("auc") or 0); R["pick"] = pick
    rob = {"dd16": P.ext(ALL, SCO[pick], th=-0.16), "dd24": P.ext(ALL, SCO[pick], th=-0.24), "lag_more": P.ext(ALL, align(PX, LR, pick, 2))}
    W0 = {"A1": 52, "A2": 4, "S1": 1, "S2": 4}[pick]; ws = sorted(set([max(1, int(round(W0 * 0.8))), int(round(W0 * 1.2)) if W0 > 1 else 2]))
    for w_ in ws: rob["w%d" % w_] = P.ext(ALL, align(PX, LR, pick, w=w_))
    R["robust"] = rob
    rng = np.random.default_rng(101); RL = 104 if SRC["kind"] == "aaii" else 8; nmin = min(len(s) for s in LR.values()); fp, fa, ba = 0, [], []
    for i in range(100):
        off = int(rng.integers(RL, nmin - RL)); t = P.ext(ALL, align(PX, roll(LR, off), pick))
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
    n2 = align(PX, LR, pick, 2); kn["lag_more"] = run(best, NF_=fill(n2), PD_=P.past_deep(ALL, n2, -0.20))
    R["share_knobs"] = {a: {s: {**N.slim(v[0]), "ok": v[1]} for s, v in r.items()} for a, r in kn.items()}
    a30 = run(best, th=-0.30); R["share_alike30"] = {s: {x: a30[s][0].get(x) for x in ("sharpe_wins", "six_wins", "six_gain", "dip_diff")} for s in a30}
    nr, okc = 0, {"front": 0, "back": 0}
    while nr < 30 and time.time() - t0 < 960:
        off = int(rng.integers(RL, nmin - RL)); n2 = align(PX, roll(LR, off), pick)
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
    for q in (KA, KB): print(q, {s: R[q]["h63"][s] for s in ("front", "back")})


if __name__ == "__main__":
    main()
