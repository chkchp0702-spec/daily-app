"""📑 12/26 3회차 — 가격 밖 자료 ②: 회사가 공시한 매출·이익 성장(미국) (사용자 「다른 종류의 자료까지 네가 다 찾아서 업그레이드」)
자료: 미국 증권거래위원회(SEC) 공시 숫자(data.sec.gov companyfacts · 무료) — 분기 매출·순이익과 「공시한 날짜」가 같이 있어 그날 실제로 알 수 있던 숫자만 씀(나중에 고친 값 안 씀).
  분기 값 = 석 달짜리 공시값 · 4분기는 연간 − 앞 세 분기. 성장 = 1년 전 같은 분기 대비. 공시 다음 거래일부터 100거래일 동안 유효(다음 공시가 오면 바뀜).
미국 종목(k1222_trend 목록 180개 · 외국 회사는 분기 공시가 없어 빠짐). 5거래일마다 · 다음 날 종가부터 63·126거래일 · 비용 0.3% · 묶음 = 조건에 맞는 종목 전부 같은 비중(5종목↑).
  fa      공시 숫자가 있는 종목 전부(견줄 기준 ①)
  g15     매출 1년 전보다 15%↑
  g15acc  매출 15%↑ 이고 직전 분기 성장률보다 높음(가속)
  g25e    매출 25%↑ + 순이익 25%↑(또는 적자 → 흑자)
  shr     매출이 1년 전보다 줄어듦
  k2      정배열 + 1년 고점 10% 안(🧺 · 견줄 기준 ②) · k2g15 · k2acc · k2shr = 🧺 안에서 위 조건
미리 정한 합격선(결과 보기 전 고정 · k1226_sue 와 같음) — 126일: 날짜 120↑(앞 ~2015·뒤 2016~ 각 40↑) · 오른 비율 70%↑(앞·뒤) · 견줄 기준보다 5%p↑(앞·뒤) · 평균도 기준 이상(앞·뒤)
  · 매출 줄어든 쪽보다 8%p↑ · 우연 검사 p 0.05↓(종목마다 성장 숫자를 자기 공시들 사이에서 뒤섞어 200번).
한계: 오늘 목록 종목(없어진 회사 빠짐 — 성장주일수록 살아남은 것만 보여 좋게 나옴) · 매출 항목 이름이 회사마다 달라 일부 분기 빠짐 · 미국만 · 매수 추천 아님. 결과: market/lab/k1226_fund.json
"""
import json, os, sys, signal, time, datetime as dt
import numpy as np, pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1224_u as U


def _bye(*_):
    print("시간 초과", flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(900)
except Exception:
    pass

SPLIT = U.SPLIT; FEE = U.FEE; HS = (63, 126); STEP = 5; WIN = 100; OUT = "market/lab/k1226_fund.json"
UA = {"User-Agent": os.environ.get("SEC_UA") or "CH-Investing-Research/1.0 (personal research script)", "Accept-Encoding": "gzip, deflate"}
REV = ("RevenueFromContractWithCustomerExcludingAssessedTax", "Revenues", "SalesRevenueNet", "RevenueFromContractWithCustomerIncludingAssessedTax", "SalesRevenueGoodsNet", "RevenuesNetOfInterestExpense")
NI = ("NetIncomeLoss", "ProfitLoss", "NetIncomeLossAvailableToCommonStockholdersBasic")
RN = {"fa": "공시 숫자 있는 종목 전부", "g15": "매출 +15%↑", "g15acc": "매출 +15%↑ · 가속", "g25e": "매출 +25%↑ + 이익 +25%↑", "shr": "매출 감소", "k2": "정배열·고점 근처(🧺)", "k2g15": "🧺 + 매출 +15%↑", "k2acc": "🧺 + 매출 가속", "k2shr": "🧺 + 매출 감소"}
CAND = {"g15": ("fa", "shr"), "g15acc": ("fa", "shr"), "g25e": ("fa", "shr"), "k2g15": ("k2", "k2shr"), "k2acc": ("k2", "k2shr")}


def st(xs):
    xs = np.array([x for x in xs if x == x], float)
    if len(xs) == 0:
        return {"n": 0}
    return {"n": int(len(xs)), "up": round(100 * float((xs > 0).mean())), "avg": round(100 * float(xs.mean()), 1), "bad10": round(100 * float(np.percentile(xs, 10)), 1)}


def _mb():
    try:
        import resource
        return round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024)
    except Exception:
        return -1


def quarters(g, tags):
    """{분기 끝 날짜: (값, 처음 공시일)} — 석 달짜리 + (연간 − 세 분기)"""
    per = {}
    for tag in tags:
        for unit, rows in ((g.get(tag) or {}).get("units") or {}).items():
            if unit != "USD":
                continue
            for x in rows:
                if not x.get("start") or x.get("val") is None:
                    continue
                k = (x["start"], x["end"])
                if k not in per or x["filed"] < per[k][1]:
                    per[k] = (float(x["val"]), x["filed"])
    D = dt.date.fromisoformat; q, an = {}, {}
    for (s, e), (v, f) in per.items():
        n = (D(e) - D(s)).days
        if 80 <= n <= 100:
            if e not in q or f < q[e][1]:
                q[e] = (v, f)
        elif 350 <= n <= 380:
            if e not in an or f < an[e][1]:
                an[e] = (v, f)
    for e, (v, f) in an.items():
        if e in q:
            continue
        inside = [(k, x) for k, x in q.items() if 60 <= (D(e) - D(k)).days <= 300]
        if len(inside) == 3:
            q[e] = (v - sum(x[0] for _, x in inside), max([f] + [x[1] for _, x in inside]))
    return q


def yoy(q):
    """[(공시일, 분기 끝, 1년 전 대비 성장)]"""
    D = dt.date.fromisoformat; ends = sorted(q); out = []
    for e in ends:
        prev = [k for k in ends if 345 <= (D(e) - D(k)).days <= 385]
        if not prev:
            continue
        v, f = q[e]; pv, pf = q[prev[-1]]
        if pv > 0:
            g = v / pv - 1
        elif v > 0:
            g = 1.0          # 적자·0 → 흑자
        else:
            continue
        out.append((max(f, pf), e, float(g)))
    return out


def load_events(tks):
    """{종목: [(공시일, 매출 성장, 직전 분기 매출 성장, 순이익 성장)]}"""
    import requests
    r = requests.get("https://www.sec.gov/files/company_tickers.json", headers=UA, timeout=40); r.raise_for_status()
    cik = {v["ticker"].upper(): int(v["cik_str"]) for v in r.json().values()}
    out = {}; t0 = time.time(); bad = 0; SS = requests.Session()
    for t in tks:
        if time.time() - t0 > 420:
            break
        c = cik.get(t.upper()) or cik.get(t.upper().replace("-", "."))
        if not c:
            bad += 1; continue
        if len(out) % 30 == 0:
            print("공시", len(out), "초", round(time.time() - t0), flush=True)
        try:
            # 12/27 고침: 회사 전체 공시 숫자(companyfacts · 회사당 수십 MB)를 통째로 읽던 것이 서버에서 결과 없이 사라져(메모리로 짐작), 항목 하나씩(companyconcept · 수십 KB)만 받음
            g = {}
            for tag in REV[:4] + NI[:1]:
                r = SS.get("https://data.sec.gov/api/xbrl/companyconcept/CIK%010d/us-gaap/%s.json" % (c, tag), headers=UA, timeout=(8, 20))
                if r.ok:
                    g[tag] = {"units": {k: v for k, v in (r.json().get("units") or {}).items() if k == "USD"}}
                time.sleep(0.11)
            if not g:
                bad += 1; continue
            rv = yoy(quarters(g, REV)); ni = {e: x for _, e, x in yoy(quarters(g, NI))}
            ev = []
            for i, (f, e, x) in enumerate(rv):
                ev.append((pd.Timestamp(f), x, (rv[i - 1][2] if i > 0 else np.nan), ni.get(e, np.nan)))
            if len(ev) >= 4:
                out[t] = ev
        except Exception as ex:
            bad += 1
            if bad < 4:
                print("공시 실패", t, repr(ex)[:120], flush=True)
    print("공시 숫자 받음", len(out), "/", len(tks), "실패", bad, "초", round(time.time() - t0), "MB", _mb(), flush=True)
    return out


def fill(E, cols, cal, T, rng=None):
    A = [np.full((T, len(cols)), np.nan) for _ in range(3)]; cv = cal.values
    for j, t in enumerate(cols):
        ev = sorted(E.get(t, []), key=lambda x: x[0])
        if not ev:
            continue
        vals = [x[1:] for x in ev]
        if rng is not None:
            vals = [vals[i] for i in rng.permutation(len(vals))]
        for (d, *_), v in zip(ev, vals):
            pos = int(np.searchsorted(cv, np.datetime64(d), side="right"))
            if pos < T:
                for a, x in zip(A, v):
                    a[pos:pos + WIN, j] = x
    return A


def run():
    # 12/27: 3분 넘는 요청이 서버에서 결과 없이 사라져, 공시 숫자는 받기 조각(k1227_g_f*.py)이 미리 받아 둔 파일(market/lab/k1227_ev_fund*.json)에서 읽음
    import glob
    if not glob.glob("market/lab/k1227_ev_fund*.json"):
        return {"err": "받아 둔 공시 파일 없음 — 계산 건너뜀(받기 조각을 먼저 돌릴 것)"}
    import k1227_lib as L
    E = L.load_fund()
    D = U.load("us")
    if D is None:
        return {"err": "지수 자료 없음"}
    C, cal = D["C"], D["cal"]; T = len(cal); dates = [str(x.date()) for x in cal]; cols = list(C.columns)
    out = {"name": D["name"], "n_stock": len(cols), "n_fund": len(E), "n_events": int(sum(len(v) for v in E.values()))}
    if len(E) < 40:
        out["err"] = "공시 숫자 있는 종목 %d개 — 40개 미만" % len(E); return out
    ma50 = C.rolling(50, min_periods=40).mean(); ma200 = C.rolling(200, min_periods=150).mean(); hi = C.rolling(252, min_periods=120).max()
    k2 = ((C > ma50) & (ma50 > ma200) & (C / hi - 1 >= -0.10) & (C.notna().cumsum() >= 260)).values; cv = C.values
    rv, pv, ni = fill(E, cols, cal, T)
    cover = np.isfinite(rv).sum(axis=1); t0 = next((t for t in range(260, T) if cover[t] >= 40), None)
    if t0 is None:
        out["err"] = "40종목↑ 쌓인 날이 없음"; return out
    smp = [t for t in range(t0, T - 2 - HS[0], STEP)]
    fw = {h: np.full((T, len(cols)), np.nan, dtype=np.float32) for h in HS}
    for h in HS:
        for t in smp:
            if t + 1 + h < T:
                fw[h][t] = cv[t + 1 + h] / cv[t + 1] - 1 - FEE

    def conds(rv, pv, ni):
        fa = np.isfinite(rv); g15 = fa & (rv >= 0.15); acc = g15 & (rv >= pv); g25 = fa & (rv >= 0.25) & (ni >= 0.25); shr = fa & (rv < 0)
        return {"fa": fa, "g15": g15, "g15acc": acc, "g25e": g25, "shr": shr, "k2": k2 & fa, "k2g15": k2 & g15, "k2acc": k2 & acc, "k2shr": k2 & shr}

    def bask(c, h):
        rows = []
        for t in smp:
            x = fw[h][t][c[t]]; x = x[np.isfinite(x)]
            if len(x) >= 5:
                rows.append((t, float(x.mean()), len(x)))
        return rows
    CC = conds(rv, pv, ni); out.update({"first": dates[t0], "last": dates[-1], "rule": {}, "pass": []}); TAB = {}
    for r in RN:
        tab = {}
        for h in HS:
            rows = bask(CC[r], h); A = [q for q in rows if dates[q[0]] < SPLIT]; B = [q for q in rows if dates[q[0]] >= SPLIT]
            tab[h] = {"all": st([q[1] for q in rows]), "a": st([q[1] for q in A]), "b": st([q[1] for q in B]), "k": round(float(np.mean([q[2] for q in rows])), 1) if rows else 0}
        TAB[r] = tab
    rng = np.random.default_rng(23); PL = {r: [] for r in CAND}; t1 = time.time()
    for _ in range(120):
        if time.time() - t1 > 60:
            break
        c2 = conds(*fill(E, cols, cal, T, rng))
        for r in CAND:
            rows = bask(c2[r], 126)
            if len(rows) >= 60:
                PL[r].append(100 * float(np.mean([q[1] > 0 for q in rows])))
    for r in RN:
        tab = TAB[r]; ok = False; why = ""; p = None
        if r in CAND:
            ref, bad = CAND[r]; x = tab[126]; y = TAB[ref][126]; z = TAB[bad][126]
            p = round(float(np.mean(np.array(PL[r]) >= x["all"].get("up", 0))), 3) if len(PL[r]) >= 50 and x["all"].get("n") else None
            if x["all"].get("n", 0) < 120 or x["b"].get("n", 0) < 40:
                why = "표본 부족"
            elif x["a"].get("n", 0) < 40:
                why = "앞 구간(~2015) 표본 부족 — 합격 판정 못 함"
            else:
                ok = bool(all(x[s]["up"] >= 70 and x[s]["up"] - y[s]["up"] >= 5 and x[s]["avg"] >= y[s]["avg"] for s in ("a", "b")) and z["all"].get("n", 0) >= 60 and x["all"]["up"] - z["all"]["up"] >= 8 and p is not None and p <= 0.05)
                why = "합격" if ok else "기준 미달"
            if ok:
                out["pass"].append(r)
        out["rule"][r] = {"tab": tab, "ok": ok, "why": why, "p": p, "n_perm": len(PL.get(r, []))}
    t = T - 1; nm = lambda c: [cols[j] for j in np.flatnonzero(c[t])][:15]
    out["now"] = {"asof": dates[t], "k2g15": nm(CC["k2g15"]), "k2acc": nm(CC["k2acc"]), "g25e": nm(CC["g25e"]), "n_fa": int(CC["fa"][t].sum())}
    return out


def main():
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "why": "📑 공시 매출·이익 성장 묶음(미국 · SEC) — 성장하는 회사를 묶어 6개월(사용자 12/26 「다른 종류의 자료까지」)",
         "how": "SEC 공시 분기 매출·순이익 · 공시일 다음 거래일부터 100거래일 유효 · 5거래일마다 · 다음 날 종가부터 63·126거래일 · 비용 0.3% · up = 묶음 평균이 오른 날 비율 · k = 묶음 평균 종목 수 · a ~2015 / b 2016~",
         "rn": RN, "pass_rule": "날짜 120↑(앞·뒤 40↑) · 오른 비율 70%↑ · 견줄 기준보다 5%p↑ · 평균 기준 이상(앞·뒤 모두) · 매출 감소 쪽보다 8%p↑ · 뒤섞기 우연 검사 p 0.05↓", "note": "오늘 목록 종목 · 미국만 · 매수 추천 아님"}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    try:
        R["us"] = run()
    except Exception as e:
        import traceback; traceback.print_exc(); R["us"] = {"err": repr(e)[:300]}
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1)
    o = R["us"]
    if "rule" not in o:
        print(o); return
    print("us", o["first"], "공시 종목", o["n_fund"], "사건", o["n_events"], "합격", o["pass"], "지금", o["now"])
    for r, v in o["rule"].items():
        x = v["tab"][126]; print("  ", r.ljust(7), "n", x["all"].get("n"), "k", x["k"], "up", x["all"].get("up"), x["a"].get("up"), x["b"].get("up"), "avg", x["all"].get("avg"), x["a"].get("avg"), x["b"].get("avg"), "bad10", x["all"].get("bad10"), "| 63:", v["tab"][63]["all"].get("up"), v["why"], v["p"])


if __name__ == "__main__":
    main()
