"""🎚 12/25 후보 16 「나라별 경제정책 불확실성(EPU)」 — 깊은 장(−20%↓)에서 자기 나라 정책 불확실성이 극단이거나 꺾일 때 3개월 뒤
결과를 보기 전에 정한 것(안 바꿈):
 자료 = FRED 공개 csv(USEPUINDXM · CHIEPUINDXM · KOREPUINDXM · JPNEPUINDXM 등 후보) → 안 되면 policyuncertainty.com All_Country_Data.xlsx · 비밀 값 없음 · 못 받으면 skip
 나라 = 코스피·코스닥 KOR · 닛케이 JPN · 중국·홍콩 7곳 CHN · 미국 3곳 USA (12/24 CLI 와 같은 짝)
 발표 늦음 = 그달 값은 2달 뒤 달 첫날부터 + 1거래일 더 늦춤 · 값은 3달 평균의 log
 점수(방향 고정 · 클수록 이익): C1 = log(3달 평균) − log(지난 36달 평균) (불확실성이 극단일수록) · C2 = 지난 12달 최고 − 지금 (꼭대기에서 꺾인 폭)
 채점·손잡이·가짜·몫 = 12/24 k1224_cli 와 똑같은 틀(C1 손잡이 = 24·48달 / C2 = 9·15달 · 문턱 −16·−24% · 늦춤 +1달)
결과: market/lab/k1225_epu.json · 👻 simple3_shadow.json 오늘 줄
"""
import json, os, sys, io, time, datetime as dt
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1130_graded as G, k1130_deep as D, k1215_nonlin as K, k1217_simple3 as S3, k1218_nfshare as N, k1222_pcr as P

OUT = "market/lab/k1225_epu.json"; SPLIT = pd.Timestamp(G.SPLIT)
CC = {"kospi": "KOR", "kosdaq": "KOR", "nikkei": "JPN", "shanghai": "CHN", "shenzhen": "CHN", "star50": "CHN", "chinext": "CHN",
      "hsi": "CHN", "hscei": "CHN", "hstech": "CHN", "sox": "USA", "sp500": "USA", "nasdaq": "USA"}
GRP = {"한국": ["kospi", "kosdaq"], "일본": ["nikkei"], "중국·홍콩": ["shanghai", "shenzhen", "star50", "chinext", "hsi", "hscei", "hstech"], "미국": ["sox", "sp500", "nasdaq"]}


def _get(url):
    try:
        import requests
        r = requests.get(url, timeout=40, headers={"User-Agent": "Mozilla/5.0"}); r.raise_for_status(); return r.text
    except ImportError:
        import urllib.request
        return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=40).read().decode()


def fred(code):
    t = _get("https://fred.stlouisfed.org/graph/fredgraph.csv?id=%s" % code); df = pd.read_csv(io.StringIO(t))
    s = pd.to_numeric(df[df.columns[-1]], errors="coerce"); s.index = pd.to_datetime(df[df.columns[0]]); s = s.dropna().sort_index()
    if len(s) < 120: raise RuntimeError("%s %d줄" % (code, len(s)))
    return s


FCODES = {"USA": ["USEPUINDXM"], "CHN": ["CHIEPUINDXM", "CHNEPUINDXM", "CHINAEPUINDXM"], "KOR": ["KOREPUINDXM", "KOREAEPUINDXM", "KREPUINDXM"],
          "JPN": ["JPNEPUINDXM", "JPEPUINDXM"]}
XCOL = {"USA": ["US", "USA", "United States"], "CHN": ["China", "Mainland China"], "KOR": ["Korea", "South Korea"], "JPN": ["Japan"]}


def pu_xlsx():
    import urllib.request
    raw = None
    try:
        import requests
        r = requests.get("https://www.policyuncertainty.com/media/All_Country_Data.xlsx", timeout=60, headers={"User-Agent": "Mozilla/5.0"}); r.raise_for_status(); raw = r.content
    except ImportError:
        raw = urllib.request.urlopen(urllib.request.Request("https://www.policyuncertainty.com/media/All_Country_Data.xlsx", headers={"User-Agent": "Mozilla/5.0"}), timeout=60).read()
    df = pd.read_excel(io.BytesIO(raw))
    df = df[pd.to_numeric(df["Year"], errors="coerce").notna()]
    idx = pd.to_datetime(dict(year=df["Year"].astype(int), month=df["Month"].astype(int), day=1))
    out = {}
    for cc, names in XCOL.items():
        for nm in names:
            col = [c for c in df.columns if str(c).strip() == nm]
            if col:
                s = pd.Series(pd.to_numeric(df[col[0]], errors="coerce").values, index=idx).dropna().sort_index()
                if len(s) > 120: out[cc] = (s, "policyuncertainty.com " + nm); break
    return out


def get_cli(R):
    CL, src = {}, {}
    for cc, codes in FCODES.items():
        for code in codes:
            try: CL[cc] = fred(code); src[cc] = "FRED " + code; break
            except Exception as ex: R["skip"]["FRED " + code] = str(ex)[:100]
    if len(CL) < 4:
        try:
            for cc, (s, nm) in pu_xlsx().items():
                if cc not in CL: CL[cc] = s; src[cc] = nm
        except Exception as ex: R["skip"]["pu_xlsx"] = str(ex)[:150]
    for cc in list(CL):
        s = CL[cc]; s = s[s > 0]; s.index = s.index.to_period("M").to_timestamp(); s = s[~s.index.duplicated(keep="last")]
        CL[cc] = np.log(s.rolling(3, min_periods=3).mean()).dropna()
    return CL, src


def mk(s, kind, w=36, lw=12):
    if kind == "C1": return s - s.rolling(w, min_periods=w).mean()
    return s.rolling(lw, min_periods=lw).max() - s   # C2


def align(PX, CL, kind, months=2, ccmap=None, **kw):
    out = {}
    for k, c in PX.items():
        cc = (ccmap or CC)[k]
        if cc not in CL: out[k] = None; continue
        x = mk(CL[cc], kind, **kw).copy(); x.index = x.index + pd.DateOffset(months=months); out[k] = G.lag_to(x.dropna(), c.index, 1)
    return out


def roll(CL, off):
    return {cc: pd.Series(np.roll(s.values, off % len(s)), index=s.index) for cc, s in CL.items()}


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
         "caution": "EPU 는 신문 기사 수로 만든 값(가끔 다시 계산됨) · 중국·홍콩 7곳이 중국 한 줄을 같이 씀"}
    CL, src = get_cli(R)
    R["data"] = {cc: {"src": src[cc], "from": str(s.index[0].date()), "to": str(s.index[-1].date()), "n": len(s), "last": round(float(s.iloc[-1]), 2),
                      "c1_now": round(float(mk(s, "C1").iloc[-1]), 3), "c2_now": round(float(mk(s, "C2").iloc[-1]), 3)} for cc, s in CL.items()}
    if len(CL) < 2:
        R["verdict"] = {"mark_score": "자료 없음", "mark_share": "자료 없음"}
        json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1); print("EPU 못 받음", R["skip"]); return
    PX, M, VOL = {}, {}, {}
    for k, (tks, nm, L) in G.IDX.items():
        try: PX[k], s_ = G.fetch(tks); VOL[k] = D.fetch_vol([s_])
        except Exception as ex: R["skip"][k] = str(ex)[:120]
    for k, tks in G.MAC.items():
        try: M[k], _ = G.fetch(tks)
        except Exception as ex: R["skip"]["거시 " + k] = str(ex)[:80]
    ALL = {k: D.extra(G.features(c, PX, M, k), c, VOL.get(k)) for k, c in PX.items()}; R["t_fetch"] = round(time.time() - t0)
    SCO = {}
    for kd in ("C1", "C2"):
        SC = align(PX, CL, kd); SCO[kd] = SC
        R[kd] = {"h63": P.ext(ALL, SC), "h126": P.ext(ALL, SC, "h126"), "alike30_h63": P.ext(ALL, SC, th=-0.30), "alike30_h126": P.ext(ALL, SC, "h126", th=-0.30),
                 "offsets_h63": [P.ext(ALL, SC, o=o)["pass"] for o in range(5)], "by5y_h63": by5y(ALL, SC),
                 "groups_h63": {g: P.ext({k: ALL[k] for k in ks if k in ALL}, SC, mn=60) for g, ks in GRP.items()}}
    pick = max(("C1", "C2"), key=lambda q: R[q]["h63"]["front"].get("auc") or 0); R["pick"] = pick
    if "USA" in CL:
        us = {k: "USA" for k in CC}; R["us_only_" + pick] = {"h63": P.ext(ALL, align(PX, CL, pick, ccmap=us)), "h126": P.ext(ALL, align(PX, CL, pick, ccmap=us), "h126")}
    rob = {"dd16": P.ext(ALL, SCO[pick], th=-0.16), "dd24": P.ext(ALL, SCO[pick], th=-0.24), "lag3m": P.ext(ALL, align(PX, CL, pick, 3))}
    if pick == "C1": rob["w24"] = P.ext(ALL, align(PX, CL, "C1", w=24)); rob["w48"] = P.ext(ALL, align(PX, CL, "C1", w=48))
    else: rob["lw9"] = P.ext(ALL, align(PX, CL, "C2", lw=9)); rob["lw15"] = P.ext(ALL, align(PX, CL, "C2", lw=15))
    R["robust"] = rob
    rng = np.random.default_rng(1225); nmin = min(len(s) for s in CL.values()); fp, fa, ba = 0, [], []
    for i in range(100):
        off = int(rng.integers(24, nmin - 24)); t = P.ext(ALL, align(PX, roll(CL, off), pick))
        fp += int(t["pass"]); fa.append(t["front"].get("auc")); ba.append(t["back"].get("auc"))
    ra = R[pick]["h63"]; fa = [x for x in fa if x is not None]; ba = [x for x in ba if x is not None]
    R["fake"] = {"n": 100, "pass_rate": round(fp / 100, 2),
                 "front_beats_pct": round(float(np.mean(np.array(fa) < (ra["front"].get("auc") or 0)) * 100)) if fa else None,
                 "back_beats_pct": round(float(np.mean(np.array(ba) < (ra["back"].get("auc") or 0)) * 100)) if ba else None}
    sc_pass = bool(ra["pass"] and all(v["pass"] for v in rob.values()) and R["fake"]["pass_rate"] < 0.10)
    R["t_score"] = round(time.time() - t0)
    BASE = N.base_of(PX, ALL); NF = SCO[pick]; NFf = {k: (v if v is not None else pd.Series(np.nan, index=PX[k].index)) for k, v in NF.items()}
    PD = P.past_deep(ALL, NF, -0.20)

    def fill(d): return {k: (v if v is not None else pd.Series(np.nan, index=PX[k].index)) for k, v in d.items()}

    def run(meth, NF_=NFf, PD_=PD, th=-0.20, **kw):
        SH = {k: N.share(k, ALL[k], c, NF_[k], PD_, meth, **kw) for k, c in PX.items()}
        return {s: N.evaluate(PX, ALL, SH, BASE, s, th) for s in ("front", "back")}
    METH = ["Tq_100", "Tq_50", "grad"]; res = {m: run(m) for m in METH + ["always"]}
    R["methods"] = {m: {s: {**N.slim(v[0]), "ok": v[1]} for s, v in r.items()} for m, r in res.items()}
    best = max(METH, key=lambda m: res[m]["front"][0].get("sharpe", [-9])[0]); R["share_pick"] = best
    kn = {}
    for d_ in (-0.16, -0.24): kn["dd%d" % int(-d_ * 100)] = run(best, PD_=P.past_deep(ALL, NF, d_), dd=d_)
    if best.startswith("Tq"): kn["q48"] = run(best, q=0.48); kn["q72"] = run(best, q=0.72)
    n2 = align(PX, CL, pick, 3); kn["lag3m"] = run(best, NF_=fill(n2), PD_=P.past_deep(ALL, n2, -0.20))
    R["share_knobs"] = {a: {s: {**N.slim(v[0]), "ok": v[1]} for s, v in r.items()} for a, r in kn.items()}
    a30 = run(best, th=-0.30); R["share_alike30"] = {s: {x: a30[s][0].get(x) for x in ("sharpe_wins", "six_wins", "six_gain", "dip_diff")} for s in a30}
    nr, okc = 0, {"front": 0, "back": 0}
    while nr < 30 and time.time() - t0 < 960:
        off = int(rng.integers(24, nmin - 24)); n2 = align(PX, roll(CL, off), pick)
        r = run(best, NF_=fill(n2), PD_=P.past_deep(ALL, n2, -0.20)); nr += 1
        for s in okc: okc[s] += int(r[s][1])
    R["share_fake"] = {"n": nr, "front_pass": okc["front"], "back_pass": okc["back"]}
    f_ok, b_ok = res[best]["front"][1], res[best]["back"][1]; srob = {a: bool(r["front"][1] and r["back"][1]) for a, r in kn.items()}
    sh_pass = bool(f_ok and b_ok and all(srob.values()) and okc["back"] / max(nr, 1) < 0.10)
    R["verdict"] = {"score_pick": pick, "score_main": ra["pass"], "score_robust": {a: v["pass"] for a, v in rob.items()}, "score_fake_rate": R["fake"]["pass_rate"],
                    "score_pass": sc_pass, "share_pick": best, "share_front": f_ok, "share_back": b_ok, "share_robust": srob,
                    "share_fake_back_rate": round(okc["back"] / max(nr, 1), 2), "share_pass": sh_pass,
                    "mark_score": "✅" if sc_pass else ("🟡" if (ra["back"].get("auc") or 0) >= 0.55 else "❌"),
                    "mark_share": "✅" if sh_pass else ("🟡" if b_ok else "❌")}
    td = {}
    for k, c in PX.items():
        F = ALL[k]; x = NFf[k].iloc[-1]; a = PD.get(c.index[-1].year)
        td[k] = {"last": str(c.index[-1].date()), "cc": CC[k], "dd": round(float(F["dd"].iloc[-1] * 100), 1), "score": None if pd.isna(x) else round(float(x), 3),
                 "pct": None if (a is None or pd.isna(x)) else round(float(np.searchsorted(a, x) / len(a) * 100)),
                 "now": float(N.share(k, F, c, NFf[k], PD, "now").iloc[-1]), "m": float(N.share(k, F, c, NFf[k], PD, best).iloc[-1])}
    R["today"] = td
    try:
        K.HS = {"h63": 63, "h126": 126}; Pl = K.pool(ALL); pp = K.walk_gen(Pl, "h63", S3.mk_simple(S3.W3, cal=True)); S3.shadow(PX, ALL, Pl, pp, R)
    except Exception as ex: R["skip"]["shadow"] = str(ex)[:150]
    R["t_total"] = round(time.time() - t0)
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1, default=str)
    print("data", R["data"]); print("skip", R["skip"], "t", R["t_total"]); print("verdict", json.dumps(R["verdict"], ensure_ascii=False))
    for q in ("C1", "C2"): print(q, {s: R[q]["h63"][s] for s in ("front", "back")})


if __name__ == "__main__":
    main()
