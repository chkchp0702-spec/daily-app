"""🎚 12/31 후보 20 「미국 신용 매수(마진 부채) 줄어듦이 멈출 때」 — 깊은 장(−20%↓)에서 3개월 뒤
결과를 보기 전에 정한 것(안 바꿈):
 자료 = FINRA 공개 margin-statistics.xlsx 의 「고객 증권 신용계좌 빚(Debit Balances)」 월말 값 · 13곳 공통 한 줄(미국)
        · 그달 값 → 2달 뒤 달 첫날 + 1거래일부터 씀(월말 뒤 약 3주 뒤 발표 = 「발표 늦음 1달」) · 비밀 값 없음
 점수(방향 고정 · 클수록 이익): F1 = −(log 빚 12달 변화) (빚이 많이 빠졌을수록) · F2 = 12달 변화 − 지난 12달 중 가장 낮았던 12달 변화(바닥에서 돌아선 폭)
 채점 = 깊은 날(−20%↓ · 시장마다 5일마다) 3개월 이익 · F1·F2 중 앞 AUC 1등 하나 →
   통과 = 앞·뒤 AUC 0.55↑ + 5분위 칸 차 10%p↑ + 손잡이(문턱 −16·−24% · 늦춤 +1달 · F1 10·14달 변화 / F2 10·14달 돌아보기) 모두 유지
          + 가짜(빚 줄을 24달 넘게 빙 돌림 100벌) 통과율 10% 미만
 몫 = 12/23 과 같은 3가지(Tq_100 · Tq_50 · grad) 중 앞 샤프 1등 → 뒤 ①~④ + 손잡이 + 가짜 30벌
 참고: 6개월 · −30%↓(지금과 비슷한 장) · 표본 시작점 0~4 · 5년 구간 · 시장 묶음별.
 ⚠ 한 줄을 13곳이 같이 씀 → 실제 표본은 「서로 다른 해」 수 · 2010 전후로 자료 출처(NYSE→FINRA)가 바뀐 이음새가 있을 수 있음.
결과: market/lab/k1231_margin.json · 👻 simple3_shadow.json 오늘 줄
"""
import json, os, sys, time, io, re, zipfile, datetime as dt
import xml.etree.ElementTree as ET
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1130_graded as G, k1130_deep as D, k1215_nonlin as K, k1217_simple3 as S3, k1218_nfshare as N, k1222_pcr as P

OUT = "market/lab/k1231_margin.json"; SPLIT = pd.Timestamp(G.SPLIT)
CC = {k: "G" for k in ("kospi", "kosdaq", "nikkei", "shanghai", "shenzhen", "star50", "chinext", "hsi", "hscei", "hstech", "sox", "sp500", "nasdaq")}
GRP = {"한국": ["kospi", "kosdaq"], "일본": ["nikkei"], "중국 본토": ["shanghai", "shenzhen", "star50", "chinext"], "홍콩": ["hsi", "hscei", "hstech"], "미국": ["sox", "sp500", "nasdaq"]}
FETCH = G.fetch
NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
URLS = ["https://www.finra.org/sites/default/files/2021-03/margin-statistics.xlsx"]
PAGE = "https://www.finra.org/rules-guidance/key-topics/margin-accounts/margin-statistics"


def _col(ref):
    s = re.match(r"[A-Z]+", ref).group(0); n = 0
    for ch in s: n = n * 26 + ord(ch) - 64
    return n - 1


def xlsx_grids(raw):
    z = zipfile.ZipFile(io.BytesIO(raw)); names = z.namelist(); ss = []
    if "xl/sharedStrings.xml" in names:
        for si in ET.fromstring(z.read("xl/sharedStrings.xml")).iter(NS + "si"):
            ss.append("".join(t.text or "" for t in si.iter(NS + "t")))
    out = []
    for sh in sorted(n for n in names if n.startswith("xl/worksheets/sheet") and n.endswith(".xml")):
        rows = []
        for row in ET.fromstring(z.read(sh)).iter(NS + "row"):
            r = {}
            for c in row.iter(NS + "c"):
                v = c.find(NS + "v"); t = c.get("t")
                if t == "inlineStr": val = "".join(x.text or "" for x in c.iter(NS + "t"))
                elif v is None: continue
                elif t == "s": val = ss[int(v.text)]
                else: val = v.text
                r[_col(c.get("r"))] = val
            if r: rows.append(r)
        out.append((sh, rows))
    return out


def _date(v):
    if v is None: return None
    s = str(v).strip()
    try:
        f = float(s)
        if 15000 < f < 80000: return (pd.Timestamp("1899-12-30") + pd.Timedelta(days=f)).to_period("M").to_timestamp()
        return None
    except ValueError: pass
    d = pd.to_datetime(s, errors="coerce")
    if pd.isna(d):
        m = re.match(r"([A-Za-z]{3})[a-z]*[-\s']+(\d{2,4})", s)
        if m: d = pd.to_datetime("01 %s %s" % (m.group(1), m.group(2)), errors="coerce")
    return None if pd.isna(d) else pd.Timestamp(d).to_period("M").to_timestamp()


def parse_margin(raw):
    best = None
    for sh, rows in xlsx_grids(raw):
        hdr_i, dcol = None, None
        for i, r in enumerate(rows[:15]):
            for j, v in r.items():
                if v is not None and "debit" in str(v).lower(): hdr_i, dcol = i, j; break
            if hdr_i is not None: break
        if hdr_i is None: continue
        idx, val = [], []
        for r in rows[hdr_i + 1:]:
            d = None
            for j in sorted(r):
                if j == dcol: continue
                d = _date(r[j])
                if d is not None: break
            try: x = float(str(r.get(dcol)).replace(",", ""))
            except (TypeError, ValueError): x = None
            if d is not None and x is not None and x > 0: idx.append(d); val.append(x)
        s = pd.Series(val, index=pd.DatetimeIndex(idx)).sort_index()
        s = s[~s.index.duplicated(keep="last")]
        if best is None or len(s) > len(best[0]): best = (s, sh, str(rows[hdr_i].get(dcol))[:80])
    return best


def margin_raw(R):
    import urllib.request
    urls = list(URLS); tried = {}
    try:
        rq = urllib.request.Request(PAGE, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(rq, timeout=25) as r: h = r.read(3000000).decode("utf-8", "ignore")
        for m in re.findall(r'href="([^"]+\.xlsx)"', h):
            u = m if m.startswith("http") else "https://www.finra.org" + m
            if u not in urls and "margin" in u.lower(): urls.insert(0, u)
    except Exception as ex: tried[PAGE] = str(ex)[:80]
    for u in urls:
        try:
            rq = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(rq, timeout=30) as r: raw = r.read(10000000)
            b = parse_margin(raw)
            if b is None: tried[u] = "debit 열 못 찾음"; continue
            tried[u] = "%d달" % len(b[0])
            if len(b[0]) >= 60: R["margin_src"] = {"url": u, "sheet": b[1], "col": b[2], "tried": tried}; return b[0]
        except Exception as ex: tried[u] = str(ex)[:80]
    R["margin_src"] = {"tried": tried}; return None


def mk(e, kind, w=12, lb=12):
    l = np.log(e)
    if kind == "F1": return -(l - l.shift(w))
    y = l - l.shift(12)
    return y - y.rolling(lb, min_periods=lb).min()


def avail(s, months=2):
    x = s.copy(); x.index = x.index + pd.DateOffset(months=months); return x


def align(PX, LR, kind, months=2, **kw):
    out = {}
    for k, c in PX.items():
        ln = CC[k]
        if ln not in LR: out[k] = None; continue
        out[k] = G.lag_to(avail(mk(LR[ln], kind, **kw).dropna(), months), c.index, 0).shift(1)  # 달 줄은 n=0 으로 맞춘 뒤 내 달력에서 1거래일 늦춤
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
         "caution": "미국 마진 부채 한 줄을 13곳이 같이 씀 · 발표 늦음 반영(2달 뒤 달 첫날)"}
    MG = margin_raw(R)
    PX, M, VOL = {}, {}, {}
    for k, (tks, nm, L) in G.IDX.items():
        try: PX[k], s_ = FETCH(tks); VOL[k] = D.fetch_vol([s_])
        except Exception as ex: R["skip"][k] = str(ex)[:120]
    for k, tks in G.MAC.items():
        try: M[k], _ = FETCH(tks)
        except Exception as ex: R["skip"]["거시 " + k] = str(ex)[:80]
    LR, info = {}, {}
    if MG is not None:
        LR["G"] = MG; info["G"] = {"from": str(MG.index[0].date()), "to": str(MG.index[-1].date()), "n": len(MG), "last_bn": round(float(MG.iloc[-1]) / 1000, 1), "yoy_last": round(float(np.log(MG.iloc[-1] / MG.iloc[-13])) * 100, 1) if len(MG) > 13 else None}
    R["data"] = info; R["t_fetch"] = round(time.time() - t0)
    if len(LR) < 1:
        R["verdict"] = {"mark_score": "자료 없음", "mark_share": "자료 없음"}
        json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1); print("마진 부채 못 받음", R.get("margin_src")); return
    ALL = {k: D.extra(G.features(c, PX, M, k), c, VOL.get(k)) for k, c in PX.items()}
    SCO = {}
    for kd in ("F1", "F2"):
        SC = align(PX, LR, kd); SCO[kd] = SC
        R[kd] = {"h63": P.ext(ALL, SC), "h126": P.ext(ALL, SC, "h126"), "alike30_h63": P.ext(ALL, SC, th=-0.30), "alike30_h126": P.ext(ALL, SC, "h126", th=-0.30),
                 "offsets_h63": [P.ext(ALL, SC, o=o)["pass"] for o in range(5)], "by5y_h63": by5y(ALL, SC),
                 "groups_h63": {g: P.ext({k: ALL[k] for k in ks if k in ALL}, SC, mn=60) for g, ks in GRP.items()}}
    pick = max(("F1", "F2"), key=lambda q: R[q]["h63"]["front"].get("auc") or 0); R["pick"] = pick
    rob = {"dd16": P.ext(ALL, SCO[pick], th=-0.16), "dd24": P.ext(ALL, SCO[pick], th=-0.24), "lag3m": P.ext(ALL, align(PX, LR, pick, 3))}
    if pick == "F1": rob["w10"] = P.ext(ALL, align(PX, LR, "F1", w=10)); rob["w14"] = P.ext(ALL, align(PX, LR, "F1", w=14))
    else: rob["lb10"] = P.ext(ALL, align(PX, LR, "F2", lb=10)); rob["lb14"] = P.ext(ALL, align(PX, LR, "F2", lb=14))
    R["robust"] = rob
    rng = np.random.default_rng(1231); nmin = min(len(s) for s in LR.values()); fp, fa, ba = 0, [], []
    for i in range(100):
        off = int(rng.integers(24, nmin - 24)); t = P.ext(ALL, align(PX, roll(LR, off), pick))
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
    n2 = align(PX, LR, pick, 3); kn["lag3m"] = run(best, NF_=fill(n2), PD_=P.past_deep(ALL, n2, -0.20))
    R["share_knobs"] = {a: {s: {**N.slim(v[0]), "ok": v[1]} for s, v in r.items()} for a, r in kn.items()}
    a30 = run(best, th=-0.30); R["share_alike30"] = {s: {x: a30[s][0].get(x) for x in ("sharpe_wins", "six_wins", "six_gain", "dip_diff")} for s in a30}
    nr, okc = 0, {"front": 0, "back": 0}
    while nr < 30 and time.time() - t0 < 960:
        off = int(rng.integers(24, nmin - 24)); n2 = align(PX, roll(LR, off), pick)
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
