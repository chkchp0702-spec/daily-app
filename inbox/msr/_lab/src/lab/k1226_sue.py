"""📣 12/26 3회차 — 가격 밖 자료 ①: 실적 서프라이즈(예상보다 잘 나온 실적) (사용자 「다른 종류의 자료까지 네가 다 찾아서 업그레이드」)
가격만으로는 종목·업종·조건 겹치기·손절 모두 확률을 못 올림(12/23~26). 12/23 k1223_egap 은 「발표 뒤 갭」(가격)만 봤고 「예상 대비 얼마나 잘 나왔나」(숫자)는 안 봄.
자료: 야후 실적 발표일 + 서프라이즈%(실제 EPS ÷ 예상 EPS − 1). 발표 「다음 거래일」부터 알았다고 침(장 마감 뒤 발표 대비).
시장: 자료가 받아지는 곳 전부 시도(미국 · 한국 · 일본 · 홍콩 · 중국 본토) — 종목 40개↑ 에 서프라이즈가 있는 날부터 채점. 5거래일마다 · 다음 날 종가부터 63·126거래일 · 비용 0.3%.
묶음(그날 조건에 맞는 종목 전부 같은 비중 · 5종목↑):
  ev      최근 63거래일 안에 실적을 낸 종목 전부(견줄 기준 ①)
  pos5    그 실적이 예상보다 5%↑ 좋았음
  pos2    최근 두 번 연속 예상보다 좋았음
  neg     예상보다 나빴음
  k2      정배열 + 1년 고점 10% 안(🧺 묶음 · 견줄 기준 ②)
  k2pos5 · k2pos0 · k2neg   🧺 묶음 안에서 서프라이즈 +5%↑ / + / −
미리 정한 합격선(결과 보기 전 고정) — 126일: 날짜 120↑(앞 ~2015·뒤 2016~ 각 40↑) · 오른 비율 70%↑(앞·뒤) · 견줄 기준보다 5%p↑(앞·뒤) · 평균도 기준 이상(앞·뒤)
  · 나쁜 쪽(neg / k2neg)보다 8%p↑ · 우연 검사 p 0.05↓(종목마다 서프라이즈 값을 자기 발표들 사이에서 뒤섞어 200번 — 발표 시점은 그대로, 「잘 나왔나」 정보만 끊음).
  앞 구간 자료가 모자라면 「표본 부족」으로 두고 합격시키지 않음.
한계: 야후 서프라이즈는 지금 기준으로 정리된 값(당시 예상과 조금 다를 수 있음) · 오늘 목록 종목 · 5일 간격 날짜는 겹침 · 매수 추천 아님. 결과: market/lab/k1226_sue.json
"""
import json, os, sys, signal, time, datetime as dt
import numpy as np, pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1224_u as U


def _bye(*_):
    print("시간 초과", flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(700)
except Exception:
    pass

SPLIT = U.SPLIT; FEE = U.FEE; HS = (63, 126); STEP = 5; WIN = 63; OUT = "market/lab/k1226_sue.json"
RN = {"ev": "최근 실적 낸 종목 전부", "pos5": "예상보다 5%↑ 좋음", "pos2": "두 번 연속 예상보다 좋음", "neg": "예상보다 나쁨", "k2": "정배열·고점 근처(🧺)", "k2pos5": "🧺 + 예상보다 5%↑", "k2pos0": "🧺 + 예상보다 좋음", "k2neg": "🧺 + 예상보다 나쁨"}
CAND = {"pos5": ("ev", "neg"), "pos2": ("ev", "neg"), "k2pos5": ("k2", "k2neg"), "k2pos0": ("k2", "k2neg")}
BUD = {"us": 300, "kr": 330, "jp": 130, "hk": 130, "cn": 130}


T0 = time.time(); MARKETS = ("us",); LIMIT = 700      # 12/26 20:55 — 5개 시장을 한 번에 돌린 첫 요청(19:38)이 70분 넘게 결과 없이 멈춤 → 시장별로 쪼개고(k1226_sue_kr · k1226_sue_as 가 이 파일을 불러 씀) 종목마다 8초 제한


def _earn_chunk(arg):
    tks, budget = arg
    """12/27 고침: 실(thread)을 쓰던 방식이 서버에서 결과 없이 사라져(메모리로 짐작) 12/23 k1223_egap 처럼 한 줄로 차례차례 받음 · 종목마다 12초 알람으로 멈춤 방지"""
    import gc
    import yfinance as yf
    out = {}; t0 = time.time(); bad = 0

    class _TO(Exception):
        pass

    def _h(*_):
        raise _TO()
    old = signal.signal(signal.SIGALRM, _h)
    try:
        for i, t in enumerate(tks):
            if time.time() - t0 > budget:
                print("발표일 시간 예산 끝 — %d번째에서 멈춤" % i, flush=True); break
            try:
                signal.alarm(12)
                e = yf.Ticker(t).get_earnings_dates(limit=100)
                signal.alarm(0)
                if e is not None and len(e):
                    idx = pd.to_datetime(e.index); idx = idx.tz_localize(None) if getattr(idx, "tz", None) is not None else idx
                    sc = [c for c in e.columns if "urprise" in c]
                    sp = e[sc[0]].values if sc else [np.nan] * len(e)
                    out[t] = [(pd.Timestamp(d).normalize(), (float(x) if x == x else np.nan)) for d, x in zip(idx, sp)]
                else:
                    bad += 1
                del e
            except Exception:
                signal.alarm(0); bad += 1
    finally:
        signal.alarm(0); signal.signal(signal.SIGALRM, old)
    return out


def earn_dates(tks, budget=300):
    """{종목: [(날짜, 서프라이즈%)]} — 12/27 13:10 고침: 야후 발표일 받기가 종목당 1MB쯤씩 메모리를 쌓아(미국 180종목 482MB 는 통과 · 한국 261종목은 결과 없이 사라짐)
    40종목씩 「따로 띄운 일꾼」에서 받고 일꾼을 끝내 메모리를 돌려받음"""
    import multiprocessing as mp
    tks = list(tks); out = {}; t0 = time.time(); chunks = [tks[i:i + 40] for i in range(0, len(tks), 40)]
    ctx = mp.get_context("fork")
    for i, ch in enumerate(chunks):
        left = budget - (time.time() - t0)
        if left < 10:
            print("발표일 시간 예산 끝 — %d번째 묶음에서 멈춤" % i, flush=True); break
        with ctx.Pool(1) as pool:
            try:
                out.update(pool.apply_async(_earn_chunk, ((ch, min(left, 90)),)).get(timeout=min(left, 90) + 20))
            except Exception as ex:
                print("발표일 묶음 실패", i, repr(ex)[:100], flush=True)
        print("발표일 묶음", i + 1, "/", len(chunks), "받음", len(out), "초", round(time.time() - t0), "MB", _mb(), flush=True)
    return out


def _mb():
    try:
        import resource
        return round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024)
    except Exception:
        return -1


def st(xs):
    xs = np.array([x for x in xs if x == x], float)
    if len(xs) == 0:
        return {"n": 0}
    return {"n": int(len(xs)), "up": round(100 * float((xs > 0).mean())), "avg": round(100 * float(xs.mean()), 1), "bad10": round(100 * float(np.percentile(xs, 10)), 1)}


def fill(E, cols, cal, T, rng=None):
    """(최근 서프라이즈, 그 전 서프라이즈) [T, 종목] — 발표 다음 거래일부터 WIN 거래일 동안"""
    last = np.full((T, len(cols)), np.nan, dtype=np.float32); prev = np.full((T, len(cols)), np.nan, dtype=np.float32); cv = cal.values
    for j, t in enumerate(cols):
        ev = sorted((d, s) for d, s in E.get(t, []) if s == s)
        if not ev:
            continue
        ss = [s for _, s in ev]
        if rng is not None:
            ss = list(rng.permutation(ss))
        p0 = None
        for (d, _), s in zip(ev, ss):
            pos = int(np.searchsorted(cv, np.datetime64(d), side="right"))
            if pos < T:
                last[pos:pos + WIN, j] = s
                if p0 is not None:
                    prev[pos:pos + WIN, j] = p0
            p0 = s
    return last, prev


def run(key):
    D = U.load(key)
    if D is None:
        return {"err": "지수 자료 없음"}
    C, cal, reg = D["C"], D["cal"], D["reg"]; T = len(cal); dates = [str(x.date()) for x in cal]; cols = list(C.columns)
    E = earn_dates(cols, budget=BUD.get(key, 150))
    try:
        signal.signal(signal.SIGALRM, _bye); signal.alarm(max(60, int(LIMIT - (time.time() - T0))))
    except Exception:
        pass
    print(key, "계산 시작 MB", _mb(), flush=True)
    nS = sum(1 for t in cols if any(s == s for _, s in E.get(t, [])))
    out = {"name": D["name"], "n_stock": len(cols), "n_earn": len(E), "n_with_surprise": nS}
    if nS < 40:
        out["err"] = "서프라이즈 자료 있는 종목 %d개 — 40개 미만이라 채점 못 함" % nS; return out
    ma50 = C.rolling(50, min_periods=40).mean(); ma200 = C.rolling(200, min_periods=150).mean(); hi = C.rolling(252, min_periods=120).max()
    k2 = ((C > ma50) & (ma50 > ma200) & (C / hi - 1 >= -0.10) & (C.notna().cumsum() >= 260)).values; cv = C.values
    last, prev = fill(E, cols, cal, T)
    cover = np.isfinite(last).sum(axis=1); t0 = next((t for t in range(260, T) if cover[t] >= 20 and np.isfinite(pd.DataFrame(last[:t + 1]).ffill().values[-1]).sum() >= 40), None)
    if t0 is None:
        out["err"] = "서프라이즈가 40종목↑ 쌓인 날이 없음"; return out
    smp = [t for t in range(t0, T - 2 - HS[0], STEP)]
    fw = {h: np.full((T, len(cols)), np.nan, dtype=np.float32) for h in HS}
    for h in HS:
        for t in smp:
            if t + 1 + h < T:
                fw[h][t] = cv[t + 1 + h] / cv[t + 1] - 1 - FEE

    def conds(last, prev):
        ev = np.isfinite(last)
        return {"ev": ev, "pos5": ev & (last >= 5), "pos2": ev & (last > 0) & (prev > 0), "neg": ev & (last < 0), "k2": k2, "k2pos5": k2 & ev & (last >= 5), "k2pos0": k2 & ev & (last > 0), "k2neg": k2 & ev & (last < 0)}

    def bask(c, h):
        rows = []
        for t in smp:
            x = fw[h][t][c[t]]; x = x[np.isfinite(x)]
            if len(x) >= 5:
                rows.append((t, float(x.mean()), len(x)))
        return rows
    CC = conds(last, prev); out.update({"first": dates[t0], "last": dates[-1], "rule": {}, "pass": []}); TAB = {}
    for r in RN:
        tab = {}
        for h in HS:
            rows = bask(CC[r], h); A = [q for q in rows if dates[q[0]] < SPLIT]; B = [q for q in rows if dates[q[0]] >= SPLIT]
            tab[h] = {"all": st([q[1] for q in rows]), "a": st([q[1] for q in A]), "b": st([q[1] for q in B]), "k": round(float(np.mean([q[2] for q in rows])), 1) if rows else 0}
        TAB[r] = tab
    rng = np.random.default_rng(21); PL = {r: [] for r in CAND}; t1 = time.time()
    for _ in range(120):
        if time.time() - t1 > 45:
            break
        l2, p2 = fill(E, cols, cal, T, rng); c2 = conds(l2, p2)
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
        out["rule"][r] = {"tab": tab, "ok": ok, "why": why, "p": p}
    print(key, "계산 끝 MB", _mb(), flush=True)
    t = T - 1; nm = lambda c: [cols[j] for j in np.flatnonzero(c[t])][:12]
    out["now"] = {"asof": dates[t], "k2pos0": nm(CC["k2pos0"]), "k2pos5": nm(CC["k2pos5"]), "n_ev": int(CC["ev"][t].sum()), "n_k2": int(CC["k2"][t].sum())}
    return out


def main():
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "why": "📣 실적 서프라이즈 묶음 — 예상보다 잘 나온 종목을 묶어 6개월(사용자 12/26 「다른 종류의 자료까지」)",
         "how": "야후 실적 발표일·서프라이즈% · 발표 다음 거래일부터 63거래일 동안 유효 · 5거래일마다 · 다음 날 종가부터 63·126거래일 · 비용 0.3% · up = 묶음 평균이 오른 날 비율 · k = 묶음 평균 종목 수 · a ~2015 / b 2016~",
         "rn": RN, "pass_rule": "날짜 120↑(앞·뒤 40↑) · 오른 비율 70%↑ · 견줄 기준보다 5%p↑ · 평균 기준 이상(앞·뒤 모두) · 나쁜 쪽보다 8%p↑ · 뒤섞기 우연 검사 p 0.05↓", "note": "야후 서프라이즈는 지금 정리된 값 · 오늘 목록 종목 · 매수 추천 아님"}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    for key in MARKETS:
        try:
            R[key] = run(key)
        except Exception as e:
            import traceback; traceback.print_exc(); R[key] = {"err": repr(e)[:300]}
        json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1); print(key, "끝", flush=True)
    for key in MARKETS:
        o = R[key]
        if "rule" not in o:
            print(key, o.get("err"), o.get("n_with_surprise")); continue
        print(key, o["first"], "서프라이즈 종목", o["n_with_surprise"], "합격", o["pass"], "지금", o["now"])
        for r, v in o["rule"].items():
            x = v["tab"][126]; print("  ", r.ljust(7), "n", x["all"].get("n"), "k", x["k"], "up", x["all"].get("up"), x["a"].get("up"), x["b"].get("up"), "avg", x["all"].get("avg"), x["a"].get("avg"), x["b"].get("avg"), "bad10", x["all"].get("bad10"), "| 63:", v["tab"][63]["all"].get("up"), v["why"], v["p"])


if __name__ == "__main__":
    main()
