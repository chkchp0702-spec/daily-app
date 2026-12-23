"""🎚 12/23 후보 14 「회사채 공포(초과 채권 프리미엄 EBP)」 — 깊은 장(−20%↓)에서 EBP 가 높을 때·꺾일 때 3개월 뒤
(후보 13 내부자 합계 매수는 1995~ 공개 합계 시계열 파일이 없어 건너뜀 — SEC Form 4 원자료를 모아야 해 20분 안 불가)
결과를 보기 전에 정한 것(안 바꿈):
 자료 = 연준 공개 월별 csv(ebp_csv.csv · Gilchrist–Zakrajšek · gz_spread·ebp) · 비밀 값 없음 · 받지 못하면 skip 으로 끝(숫자 없음)
 발표 늦음 = 그달 값은 2달 뒤 달 첫날부터 씀 + 1거래일 더 늦춤 (월 자료라 앞날 안 보게 넉넉히)
 점수(방향 고정 · 클수록 이익 · 12/8 NFCI 「빡빡할수록 이익」과 같은 쪽):
   E1 = EBP 수준 · E2 = EBP 꺾임 = −(EBP − 3달 전 EBP) · (참고) E3 = GZ 스프레드 수준
 채점 = 깊은 날(−20%↓ · 시장마다 5일마다) 3개월 이익 · E1·E2 중 앞 AUC 1등 하나 →
   통과 = 앞·뒤 AUC 0.55↑ + 5분위 칸 차 10%p↑ + 손잡이(문턱 −16·−24% · 늦춤 +1달 · E2 는 2·4달 변화 / E1 은 12달 평균 대비 차) 모두 유지
          + 가짜(EBP 줄을 2년 넘게 빙 돌림 100벌) 통과율 10% 미만
 몫 = 깊은 장에서 점수가 그 해 이전 깊은 날의 60% 자리 위면 100 / 50 · grad 중 앞 샤프 1등 → 뒤 ①~④ + 손잡이 + 가짜 30벌
 참고: 6개월 · −30%↓(지금과 비슷한 장) · 표본 시작점 0~4 · 5년 구간 AUC.
결과: market/lab/k1223_ebp.json · 👻 simple3_shadow.json 오늘 줄
"""
import json, os, sys, io, time, datetime as dt
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1130_graded as G, k1130_deep as D, k1215_nonlin as K, k1217_simple3 as S3, k1218_nfshare as N, k1222_pcr as P

OUT = "market/lab/k1223_ebp.json"; SPLIT = pd.Timestamp(G.SPLIT)
URLS = ["https://www.federalreserve.gov/econres/notes/feds-notes/ebp_csv.csv",
        "https://www.federalreserve.gov/econresdata/notes/feds-notes/2016/files/ebp_csv.csv"]


def ebp_raw():
    last = ""
    for u in URLS:
        try:
            try:
                import requests
                t = requests.get(u, timeout=40, headers={"User-Agent": "Mozilla/5.0"}).text
                df = pd.read_csv(io.StringIO(t))
            except Exception:
                df = pd.read_csv(u)
            cols = {c.lower().strip(): c for c in df.columns}
            dc = [c for c in df.columns if "date" in c.lower()][0]
            idx = pd.to_datetime(df[dc]).dt.to_period("M").dt.to_timestamp()
            e = pd.Series(pd.to_numeric(df[cols["ebp"]], errors="coerce").values, index=idx).dropna()
            gz = pd.Series(pd.to_numeric(df[cols["gz_spread"]], errors="coerce").values, index=idx).dropna() if "gz_spread" in cols else None
            if len(e) > 200: return e.sort_index(), (gz.sort_index() if gz is not None else None), u
            last = "%s %d줄" % (u, len(e))
        except Exception as ex:
            last = "%s %s" % (u, str(ex)[:80])
    raise RuntimeError(last)


def mk(e, kind, w=3):
    if kind == "E1": return e
    if kind == "E1d": return e - e.rolling(12).mean()
    return -(e - e.shift(w))          # E2 꺾임


def avail(s, months=2):
    """그달 값 → months 달 뒤 달 첫날부터 쓸 수 있음"""
    x = s.copy(); x.index = x.index + pd.DateOffset(months=months); return x


def align(PX, s, months=2):
    a = avail(s, months); return {k: G.lag_to(a, c.index, 1) for k, c in PX.items()}


def by5y(ALL, SC, hk="h63", th=-0.20):
    x, y, d = [], [], []
    for k, F in ALL.items():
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
         "caution": "EBP 는 회사채 표본으로 다시 추정되는 값 — 과거 값이 그때 발표된 값과 다를 수 있음 · 미국 한 줄을 13곳이 같이 씀"}
    try:
        e, gz, src = ebp_raw(); R["data"] = {"src": src, "ebp": [str(e.index[0].date()), str(e.index[-1].date()), len(e), round(float(e.iloc[-1]), 3)]}
    except Exception as ex:
        R["skip"]["ebp"] = str(ex)[:200]; R["verdict"] = {"mark_score": "자료 없음", "mark_share": "자료 없음"}
        json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1); print("EBP 못 받음", R["skip"]); return
    PX, M, VOL = {}, {}, {}
    for k, (tks, nm, L) in G.IDX.items():
        try: PX[k], s_ = G.fetch(tks); VOL[k] = D.fetch_vol([s_])
        except Exception as ex: R["skip"][k] = str(ex)[:120]
    for k, tks in G.MAC.items():
        try: M[k], _ = G.fetch(tks)
        except Exception as ex: R["skip"]["거시 " + k] = str(ex)[:80]
    ALL = {k: D.extra(G.features(c, PX, M, k), c, VOL.get(k)) for k, c in PX.items()}; R["t_fetch"] = round(time.time() - t0)
    # ── 점수형
    SCO = {}
    for kd in ("E1", "E2"):
        SC = align(PX, mk(e, kd)); SCO[kd] = SC
        R[kd] = {"h63": P.ext(ALL, SC), "h126": P.ext(ALL, SC, "h126"), "alike30_h63": P.ext(ALL, SC, th=-0.30), "alike30_h126": P.ext(ALL, SC, "h126", th=-0.30),
                 "offsets_h63": [P.ext(ALL, SC, o=o)["pass"] for o in range(5)], "by5y_h63": by5y(ALL, SC)}
    if gz is not None:
        SG = align(PX, gz); R["E3_gz"] = {"h63": P.ext(ALL, SG), "h126": P.ext(ALL, SG, "h126"), "alike30_h63": P.ext(ALL, SG, th=-0.30)}
    pick = max(("E1", "E2"), key=lambda q: R[q]["h63"]["front"].get("auc") or 0); R["pick"] = pick
    rob = {"dd16": P.ext(ALL, SCO[pick], th=-0.16), "dd24": P.ext(ALL, SCO[pick], th=-0.24), "lag3m": P.ext(ALL, align(PX, mk(e, pick), 3))}
    if pick == "E2": rob["w2"] = P.ext(ALL, align(PX, mk(e, "E2", 2))); rob["w4"] = P.ext(ALL, align(PX, mk(e, "E2", 4)))
    else: rob["dev12"] = P.ext(ALL, align(PX, mk(e, "E1d")))
    R["robust"] = rob
    rng = np.random.default_rng(1223); n = len(e); fp, fa, ba = 0, [], []
    for i in range(100):
        off = int(rng.integers(24, n - 24)); fs = pd.Series(np.roll(e.values, off), index=e.index)
        t = P.ext(ALL, align(PX, mk(fs, pick))); fp += int(t["pass"]); fa.append(t["front"].get("auc")); ba.append(t["back"].get("auc"))
    ra = R[pick]["h63"]; fa = [x for x in fa if x is not None]; ba = [x for x in ba if x is not None]
    R["fake"] = {"n": 100, "pass_rate": round(fp / 100, 2),
                 "front_beats_pct": round(float(np.mean(np.array(fa) < (ra["front"].get("auc") or 0)) * 100)) if fa else None,
                 "back_beats_pct": round(float(np.mean(np.array(ba) < (ra["back"].get("auc") or 0)) * 100)) if ba else None}
    sc_pass = bool(ra["pass"] and all(v["pass"] for v in rob.values()) and R["fake"]["pass_rate"] < 0.10)
    R["t_score"] = round(time.time() - t0)
    # ── 몫
    BASE = N.base_of(PX, ALL); NF = SCO[pick]; PD = P.past_deep(ALL, NF, -0.20)

    def run(meth, NF_=NF, PD_=PD, th=-0.20, **kw):
        SH = {k: N.share(k, ALL[k], c, NF_[k], PD_, meth, **kw) for k, c in PX.items()}
        return {s: N.evaluate(PX, ALL, SH, BASE, s, th) for s in ("front", "back")}
    METH = ["Tq_100", "Tq_50", "grad"]; res = {m: run(m) for m in METH + ["always"]}
    R["methods"] = {m: {s: {**N.slim(v[0]), "ok": v[1]} for s, v in r.items()} for m, r in res.items()}
    best = max(METH, key=lambda m: res[m]["front"][0].get("sharpe", [-9])[0]); R["share_pick"] = best
    kn = {}
    for d_ in (-0.16, -0.24): kn["dd%d" % int(-d_ * 100)] = run(best, PD_=P.past_deep(ALL, NF, d_), dd=d_)
    if best.startswith("Tq"): kn["q48"] = run(best, q=0.48); kn["q72"] = run(best, q=0.72)
    n2 = align(PX, mk(e, pick), 3); kn["lag3m"] = run(best, NF_=n2, PD_=P.past_deep(ALL, n2, -0.20))
    R["share_knobs"] = {a: {s: {**N.slim(v[0]), "ok": v[1]} for s, v in r.items()} for a, r in kn.items()}
    a30 = run(best, th=-0.30); R["share_alike30"] = {s: {x: a30[s][0].get(x) for x in ("sharpe_wins", "six_wins", "six_gain", "dip_diff")} for s in a30}
    nr, okc = 0, {"front": 0, "back": 0}
    while nr < 30 and time.time() - t0 < 960:
        off = int(rng.integers(24, n - 24)); n2 = align(PX, mk(pd.Series(np.roll(e.values, off), index=e.index), pick))
        r = run(best, NF_=n2, PD_=P.past_deep(ALL, n2, -0.20)); nr += 1
        for s in okc: okc[s] += int(r[s][1])
    R["share_fake"] = {"n": nr, "front_pass": okc["front"], "back_pass": okc["back"]}
    f_ok, b_ok = res[best]["front"][1], res[best]["back"][1]; srob = {a: bool(r["front"][1] and r["back"][1]) for a, r in kn.items()}
    sh_pass = bool(f_ok and b_ok and all(srob.values()))
    R["verdict"] = {"score_pick": pick, "score_main": ra["pass"], "score_robust": {a: v["pass"] for a, v in rob.items()}, "score_fake_rate": R["fake"]["pass_rate"],
                    "score_pass": sc_pass, "share_pick": best, "share_front": f_ok, "share_back": b_ok, "share_robust": srob,
                    "share_fake_back_rate": round(okc["back"] / max(nr, 1), 2), "share_pass": sh_pass,
                    "mark_score": "✅" if sc_pass else ("🟡" if (ra["back"].get("auc") or 0) >= 0.55 else "❌"),
                    "mark_share": "✅" if sh_pass else ("🟡" if b_ok else "❌")}
    td = {}
    for k, c in PX.items():
        F = ALL[k]; x = NF[k].iloc[-1]; a = PD.get(c.index[-1].year)
        td[k] = {"last": str(c.index[-1].date()), "dd": round(float(F["dd"].iloc[-1] * 100), 1), "score": None if pd.isna(x) else round(float(x), 3),
                 "pct": None if (a is None or pd.isna(x)) else round(float(np.searchsorted(a, x) / len(a) * 100)),
                 "now": float(N.share(k, F, c, NF[k], PD, "now").iloc[-1]), "m": float(N.share(k, F, c, NF[k], PD, best).iloc[-1])}
    R["today"] = td
    try:
        K.HS = {"h63": 63, "h126": 126}; Pl = K.pool(ALL); pp = K.walk_gen(Pl, "h63", S3.mk_simple(S3.W3, cal=True)); S3.shadow(PX, ALL, Pl, pp, R)
    except Exception as ex: R["skip"]["shadow"] = str(ex)[:150]
    R["t_total"] = round(time.time() - t0)
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1, default=str)
    print("skip", R["skip"], "t", R["t_total"]); print("verdict", json.dumps(R["verdict"], ensure_ascii=False))
    for q in ("E1", "E2"): print(q, {s: R[q]["h63"][s] for s in ("front", "back")})


if __name__ == "__main__":
    main()
