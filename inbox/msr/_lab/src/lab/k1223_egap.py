"""📣 12/23 사용자 「아까 이것들의 나머지를 먼저 진행해보자」 — ③ 값 말고 다른 정보: 실적 발표 뒤 갭 상승 후 버티기
(A) 🇺🇸 진짜 실적 발표일(야후 get_earnings_dates) — 발표 반응일(발표일·다음 날 중 갭이 큰 날)에 시가 갭 +g%↑ · 종가 ≥ 시가 → 다음 날 종가 삼.
    놀람(Surprise %) + 인 것만 · 사흘 버틴 것만(반응일+3일 종가 ≥ 반응일 시가 → 그날 종가 삼)도 봄.
(B) 🇰🇷🇺🇸 발표일 없이 「큰 거래 갭」 대용(시가 갭 +g%↑ · 거래량 50일 평균 2배↑ · 종가 ≥ 시가) — 같은 방식. 한국은 발표일 자료가 없어 이것만.
20·60거래일 뒤 지수 대비 · 비용 0.3% · bear/bull = 지수 200일선 아래/위 · 앞(~2015)·뒤(2016~).
미리 정한 합격선(결과 보기 전 고정): 지수 이긴 비율 70%↑ 가 앞·뒤 둘 다 · 100건↑ · 6개 해↑ · 평균 +.
한계: 목록이 오늘 기준(없어진 회사 빠짐) · 야후 발표일은 종목마다 길이가 다름 · 발표 시각(장 전·장 뒤)을 몰라 반응일을 어림. 결과: market/lab/k1223_egap.json
"""
import json, os, sys, signal, time, datetime as dt
import numpy as np, pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1222_trend as K
import k1223_vote as V


def _bye(*_):
    print("시간 초과 — 스스로 끝냄", flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1300)
except Exception:
    pass

FEE = K.FEE; HS = (20, 60); OUT = "market/lab/k1223_egap.json"
GS = (0.03, 0.05, 0.08)


def earn_dates(tks, budget=420):
    """{종목: [(날짜, 놀람%)]} — 시간 예산 안에서"""
    import yfinance as yf
    out = {}; t0 = time.time(); bad = 0
    for t in tks:
        if time.time() - t0 > budget:
            break
        try:
            e = yf.Ticker(t).get_earnings_dates(limit=100)
            if e is None or len(e) == 0:
                bad += 1; continue
            idx = pd.to_datetime(e.index); idx = idx.tz_localize(None) if getattr(idx, "tz", None) is not None else idx
            sc = [c for c in e.columns if "urprise" in c]
            sp = e[sc[0]].values if sc else [np.nan] * len(e)
            out[t] = [(pd.Timestamp(d).normalize(), (float(s) if s == s else np.nan)) for d, s in zip(idx, sp)]
        except Exception as ex:
            bad += 1
            if bad < 4:
                print("발표일 실패", t, repr(ex)[:100], flush=True)
    print("발표일 받음", len(out), "/", len(tks), "실패", bad, "초", round(time.time() - t0), flush=True)
    return out


def collect(D, events, lag_hold=None):
    """events = [(종목, 반응일 위치 i)] → 다음 날 종가(또는 버티기 조건 뒤 i+3 종가)에 사서 h일 뒤 지수 대비"""
    C = D["C"].values; O = D["O"].values; IS = D["IS"].values; col = {t: j for j, t in enumerate(D["C"].columns)}; T = len(C)
    rows = []
    for t, i, extra in events:
        j = col[t]
        if lag_hold is None:
            e = i + 1
        else:
            e = i + lag_hold
            if e >= T or not (C[e, j] >= O[i, j]):
                continue
        r = {"d": str(D["cal"][i].date()), **extra}
        for h in HS:
            if e + h >= T:
                r["e%d" % h] = np.nan; continue
            p0, p1, i0, i1 = C[e, j], C[e + h, j], IS[e, j], IS[e + h, j]
            if not (p0 > 0 and p1 > 0 and i0 > 0 and i1 > 0):
                r["e%d" % h] = np.nan; continue
            raw = p1 / p0 - 1 - FEE
            r["e%d" % h] = np.nan if abs(raw) > 4 else raw - (i1 / i0 - 1)
        rows.append(r)
    return pd.DataFrame(rows)


def table(df, bear_of):
    if df is None or len(df) == 0:
        return {}
    d = df["d"].values; b = np.array([bear_of.get(x, False) for x in d]); out = {}
    for rg, m in (("all", np.ones(len(df), bool)), ("bear", b), ("bull", ~b)):
        out[rg] = {h: V.cut3(df["e%d" % h].values[m], d[m]) for h in HS}
    return out


def passes(tabs, name):
    ps = []
    for rg, t in tabs.items():
        for h, r in t.items():
            if V.ok70(r):
                ps.append({"what": name, "reg": rg, "h": h, "r": r})
    return ps


def run(tag, GR, idx_of, reg_idx, start, with_earn):
    D = V.load(GR, idx_of, reg_idx, start)
    if D is None:
        return {"err": "지수 자료 없음"}
    C, O, Vol, cal = D["C"], D["O"], D["V"], D["cal"]
    reg = D["reg"]; bear = reg < reg.rolling(200, min_periods=150).mean(); bear_of = {str(k.date()): bool(v) for k, v in bear.items()}
    gap = (O / C.shift(1) - 1); hold = (C >= O); vm = Vol / Vol.rolling(50, min_periods=30).mean().shift(1)
    age = C.notna().cumsum()
    out = {"n_stock": int(C.shape[1]), "first": str(cal[60].date()), "last": str(cal[-1].date()), "proxy": {}, "pass": []}
    G = gap.values; H = hold.values; VM = vm.values; A = age.values; cols = list(C.columns)
    for g in GS:
        M = (G >= g) & H & (VM >= 2.0) & (A >= 120)
        ii, jj = np.where(M)
        ev = [(cols[j], int(i), {"g": float(G[i, j])}) for i, j in zip(ii, jj)]
        key = "갭 +%d%%↑ · 거래량 2배↑ · 종가≥시가" % round(100 * g)
        t1 = table(collect(D, ev), bear_of); t3 = table(collect(D, ev, lag_hold=3), bear_of)
        out["proxy"][key] = {"n_ev": len(ev), "다음 날 사기": t1, "사흘 버틴 뒤 사기": t3}
        out["pass"] += passes(t1, key + " · 다음 날") + passes(t3, key + " · 사흘 버팀")
    if with_earn:
        E = earn_dates(cols)
        out["earn"] = {"n_tk": len(E), "n_dates": int(sum(len(v) for v in E.values()))}
        pos = {d: i for i, d in enumerate(cal)}; calv = cal.values; col = {t: j for j, t in enumerate(cols)}
        evs = []
        for t, lst in E.items():
            j = col[t]
            for d, sp in lst:
                i = int(np.searchsorted(calv, np.datetime64(d)))
                if i <= 1 or i + 1 >= len(cal):
                    continue
                c = [x for x in (i, i + 1) if x < len(cal) and G[x, j] == G[x, j]]
                if not c:
                    continue
                r = max(c, key=lambda x: abs(G[x, j]))
                evs.append((t, r, {"g": float(G[r, j]), "sp": sp, "up": bool(H[r, j])}))
        out["earn"]["n_react"] = len(evs)
        base = table(collect(D, evs), bear_of)
        out["earn"]["발표 전부(반응일 다음 날 사기)"] = base
        for g in GS:
            e1 = [e for e in evs if e[2]["g"] >= g and e[2]["up"]]
            e2 = [e for e in e1 if e[2]["sp"] == e[2]["sp"] and e[2]["sp"] > 0]
            for nm, ee in (("발표 갭 +%d%%↑ · 종가≥시가" % round(100 * g), e1), ("발표 갭 +%d%%↑ · 종가≥시가 · 놀람 +" % round(100 * g), e2)):
                t1 = table(collect(D, ee), bear_of); t3 = table(collect(D, ee, lag_hold=3), bear_of)
                out["earn"][nm] = {"n_ev": len(ee), "다음 날 사기": t1, "사흘 버틴 뒤 사기": t3}
                out["pass"] += passes(t1, nm + " · 다음 날") + passes(t3, nm + " · 사흘 버팀")
        e0 = [e for e in evs if e[2]["sp"] == e[2]["sp"] and e[2]["sp"] > 5]
        out["earn"]["놀람 +5%↑(갭 무관)"] = {"n_ev": len(e0), "다음 날 사기": table(collect(D, e0), bear_of)}
    return out


def main():
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "why": "📣 실적 발표 뒤 갭 상승 후 버티기(사용자 12/23 「나머지를 먼저 진행」)",
         "how": "반응일 다음 날 종가 삼(또는 사흘 뒤에도 반응일 시가 위면 그날 종가 삼) · 20·60거래일 뒤 지수 대비 · 비용 0.3% · bear/bull = 지수 200일선 아래/위 · a ~2015 / b 2016~",
         "pass_rule": "지수 이긴 비율 70%↑ 가 앞·뒤 둘 다 · 100건↑ · 6개 해↑ · 평균 +", "note": "목록이 오늘 기준 · 발표 시각을 몰라 반응일 어림 · 매수 추천 아님"}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    for tag, fn in (("kr", lambda: run("kr", K.KR, lambda t: "^KQ11" if t.endswith(".KQ") else "^KS11", "^KS11", "2004-01-01", False)),
                    ("us", lambda: run("us", K.US, lambda t: "^GSPC", "^GSPC", "2004-01-01", True))):
        try:
            R[tag] = fn()
        except Exception as e:
            import traceback; traceback.print_exc()
            R[tag] = {"err": repr(e)[:300]}
        json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1, default=str); print(tag, "끝", flush=True)
    for tag in ("kr", "us"):
        o = R.get(tag) or {}
        print(tag, "합격", len(o.get("pass") or []), o.get("earn", {}).get("n_tk"))
        for sec in ("proxy", "earn"):
            for k, v in (o.get(sec) or {}).items():
                if isinstance(v, dict) and "다음 날 사기" in v:
                    for how in ("다음 날 사기", "사흘 버틴 뒤 사기"):
                        t = v.get(how) or {}
                        print(tag, k, how, {rg: {h: (r["all"].get("n"), r["all"].get("win"), r["a"].get("win"), r["b"].get("win")) for h, r in x.items()} for rg, x in t.items()})


if __name__ == "__main__":
    main()
