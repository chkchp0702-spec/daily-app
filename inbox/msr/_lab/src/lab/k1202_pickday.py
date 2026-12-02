"""🪃 12/2 「오늘 눈여겨볼 종목」 — 바닥 반등 후보 날마다 찾기 + 그림자 채점 (사용자 12/2 「세 개 다 진행」)
   바닥 반등 후보 = 많이 빠졌고(52주 고점 −35%↓ · 지수 낙폭의 1.5배↓) + 바닥에서 거래량이 터졌고(최근 10거래일 안 · 50일 평균 3배↑ · 종가가 하루 폭 위쪽 절반)
                   + 그날 저가를 아직 안 깼고 + 실적이 버팀(최근 분기 영업이익 흑자 · 매출 전년보다 안 줄어듦 — 자료 없으면 「알 수 없음」 = 통과 아님)
   · 검증(k1202_pickbt)을 통과하기 전에는 앱에 싣지 않음(11/30 사용자 「쌓일 때까지 기다릴게」) → 여기서는 그림자 장부에만 적고 5·20·60거래일 뒤 채점
   · 종목 목록 = daily-app 의 5개국 대표 종목(live_*.json) + 컵·갭 스캐너가 본 종목(eye_*.json) — 지금 상장된 종목만이라 「살아남은 종목 쏠림」 있음
→ market/lab/pick_today.json (오늘 후보) · market/lab/pick_shadow.json (그림자 장부·채점)
"""
from __future__ import annotations
import datetime as dt, json, math, os, re, signal, sys, time, urllib.request
from pathlib import Path
import numpy as np
import pandas as pd

TEST = os.environ.get("LABTEST") == "1"
KST = dt.timezone(dt.timedelta(hours=9))
RAW = "https://raw.githubusercontent.com/chkchp0702-spec/daily-app/main/"
OUT_T = Path("market/lab/pick_today.json")
OUT_S = Path("market/lab/pick_shadow.json")
PAT = re.compile(r"^(\d{6}\.(KS|KQ|SS|SZ)|\d{4}\.(T|HK)|[A-Z]{1,5}(-[A-Z])?)$")
# 시장 → 비교 지수 · 앱 13곳 열쇠 · 최소 50일 평균 거래대금(현지 통화)
IDX = {"KS": ("^KS11", "kospi", 2e9), "KQ": ("^KQ11", "kosdaq", 2e9), "US": ("^GSPC", "sp500", 5e6), "JP": ("^N225", "nikkei", 2e8),
       "HK": ("^HSI", "hsi", 2e7), "SS": ("000001.SS", "shanghai", 5e7), "SZ": ("399001.SZ", "shenzhen", 5e7)}
RULE = {"dd": -0.35, "rel": 1.5, "spike": 3.0, "pos": 0.5, "look": 10, "cost": 0.003}
RULE_TXT = ("52주 고점보다 35% 넘게 빠짐 · 같은 시장 지수 낙폭의 1.5배 넘게 빠짐 · 최근 10거래일 안에 50일 평균의 3배 넘는 거래량 · "
            "그날 종가가 하루 폭의 위쪽 절반(아래꼬리) · 그 뒤 그날 저가를 안 깸 · 최근 분기 영업이익 흑자 · 매출 전년보다 안 줄어듦(자료 없으면 통과 아님)")


def now_kst():
    return dt.datetime.now(KST)


def mkt_of(c: str) -> str:
    if c.endswith(".KS"): return "KS"
    if c.endswith(".KQ"): return "KQ"
    if c.endswith(".T"): return "JP"
    if c.endswith(".HK"): return "HK"
    if c.endswith(".SS"): return "SS"
    if c.endswith(".SZ"): return "SZ"
    return "US"


def app_key(code: str) -> str:
    """앱 13곳 열쇠 — 과창판(688)·창업판(300·301)은 그 지수로"""
    m = mkt_of(code)
    if m == "SS" and code.startswith("688"): return "star50"
    if m == "SZ" and code.startswith(("300", "301")): return "chinext"
    return IDX[m][1]


def _get(rel: str):
    try:
        with urllib.request.urlopen(RAW + rel + "?" + str(int(time.time())), timeout=30) as r:
            return json.loads(r.read().decode("utf-8"))
    except Exception as e:
        print("못 받음", rel, str(e)[:80]); return None


def _walk(x):
    if isinstance(x, dict):
        s, n = x.get("s") or x.get("code"), x.get("n") or x.get("name")
        if isinstance(s, str): yield s, n if isinstance(n, str) else None
        for v in x.values(): yield from _walk(v)
    elif isinstance(x, list):
        for v in x: yield from _walk(v)


def universe(cap: dict | None = None):
    """→ ({코드: 이름}, {코드: 출처}) · cap = 시장별 스캐너 종목 최대 수(백테스트를 빨리)"""
    if TEST:
        names = {f"{i:06d}.KS": f"한국{i}" for i in range(1, 25)}; names.update({f"T{i}": f"US{i}" for i in range(1, 25)})
        return names, {c: "big" for c in names}
    names, src = {}, {}
    for f in ("live_kr", "live_jp", "live_hk", "live_cn", "live_us", "earn_cal", "focus_live"):
        d = _get(f"archive/x/{f}.json")
        for c, n in _walk(d):
            if PAT.match(c): names.setdefault(c, n or c); src[c] = "big"
    per = {}
    for f in ("eye_cup", "eye_gap"):
        d = _get(f"archive/x/{f}.json") or {}
        nm = d.get("names") or {}
        for k in ("names", "keep", "drop"):
            v = d.get(k)
            it = v.keys() if isinstance(v, dict) else [x.get("code") if isinstance(x, dict) else x for x in (v or [])]
            for c in it:
                if not isinstance(c, str) or not PAT.match(c) or c in src: continue
                m = mkt_of(c); per[m] = per.get(m, 0) + 1
                if cap and per[m] > cap.get(m, 10 ** 9): continue
                names.setdefault(c, nm.get(c) or c); src[c] = "scan"
    return names, src


def download(codes, start=None, period=None, batch=150, deadline=None):
    """→ {"C","H","L","V"} DataFrame(종목 열) · 분할·배당 반영 가격"""
    if TEST:
        rng = np.random.default_rng(7); idx = pd.bdate_range("2004-01-02", "2026-11-30")
        if period: idx = idx[-320:]
        out = {}
        R = rng.normal(0.0003, 0.025, (len(idx), len(codes)))
        C = pd.DataFrame(100 * np.exp(np.cumsum(R, 0)), index=idx, columns=codes)
        out["C"] = C; out["H"] = C * (1 + rng.uniform(0, 0.03, C.shape)); out["L"] = C * (1 - rng.uniform(0, 0.03, C.shape))
        V = pd.DataFrame(rng.lognormal(13, 0.5, C.shape), index=idx, columns=codes)
        V = V.mask(rng.uniform(size=V.shape) < 0.004, V * 5)
        out["V"] = V; return out
    import yfinance as yf
    parts = {k: [] for k in "CHLV"}
    for i in range(0, len(codes), batch):
        if deadline and time.time() > deadline:
            print("시간 아끼려고 나머지 종목 건너뜀", i, "/", len(codes)); break
        b = codes[i:i + batch]
        try:
            df = yf.download(b, start=start, period=period, auto_adjust=True, progress=False, threads=True, group_by="column")
        except Exception as e:
            print("받기 실패", i, str(e)[:80]); continue
        if df is None or df.empty: continue
        if not isinstance(df.columns, pd.MultiIndex):
            df.columns = pd.MultiIndex.from_product([df.columns, b[:1]])
        for k, f in zip("CHLV", ("Close", "High", "Low", "Volume")):
            if f in df.columns.get_level_values(0):
                x = df[f].copy(); x.index = pd.to_datetime(x.index).tz_localize(None); parts[k].append(x)
        print("받음", min(i + batch, len(codes)), "/", len(codes), flush=True)
    out = {}
    for k in "CHLV":
        out[k] = pd.concat(parts[k], axis=1) if parts[k] else pd.DataFrame()
        out[k] = out[k].loc[:, ~out[k].columns.duplicated()]
    return out


def series(D, c):
    C = D["C"].get(c)
    if C is None: return None
    f = pd.DataFrame({"C": C, "H": D["H"].get(c), "L": D["L"].get(c), "V": D["V"].get(c)}).dropna(subset=["C"])
    f = f[f["C"] > 0]
    if len(f) < 120: return None
    f["H"] = f["H"].fillna(f["C"]); f["L"] = f["L"].fillna(f["C"]); f["V"] = f["V"].fillna(0)
    return f


def bottom_frame(f: pd.DataFrame, idx_c: pd.Series, min_val: float) -> pd.DataFrame:
    """종목 하나 → 날마다 바닥 반등 재료 열(dd·지수 dd·거래량 터진 날·꼬리 위치·거래대금)"""
    C, H, L, V = f["C"], f["H"], f["L"], f["V"]
    g = pd.DataFrame(index=f.index)
    g["dd"] = C / C.rolling(252, min_periods=150).max() - 1
    I = idx_c.reindex(f.index, method="ffill")
    g["idd"] = I / idx_c.rolling(252, min_periods=150).max().reindex(f.index, method="ffill") - 1
    av = V.rolling(50, min_periods=30).mean().shift(1)
    g["vx"] = V / av.replace(0, np.nan)
    rng = (H - L).replace(0, np.nan)
    g["pos"] = ((C - L) / rng).fillna(0.5)
    g["liq"] = (C * V).rolling(50, min_periods=30).mean() >= min_val
    thr = np.minimum(RULE["dd"], RULE["rel"] * g["idd"].fillna(0))
    g["deep"] = g["dd"] <= thr
    g["spk"] = g["deep"] & g["liq"] & (g["vx"] >= RULE["spike"]) & (g["pos"] >= RULE["pos"])
    return g


def earn_check(code: str):
    """최근 분기 영업이익 흑자 · 매출 전년 같은 분기보다 안 줄었나 → {"op","rev_yoy","ok"} (자료 없으면 ok=None)"""
    if TEST: return {"op": 1.0, "rev_yoy": 3.0, "ok": True}
    import yfinance as yf
    try:
        q = yf.Ticker(code).quarterly_income_stmt
        if q is None or q.empty: return {"op": None, "rev_yoy": None, "ok": None}
        q = q.loc[:, sorted(q.columns, reverse=True)]
        op = None
        for k in ("Operating Income", "Total Operating Income As Reported", "EBIT"):
            if k in q.index and pd.notna(q.loc[k].iloc[0]): op = float(q.loc[k].iloc[0]); break
        rv = None
        if "Total Revenue" in q.index:
            r = q.loc["Total Revenue"].dropna()
            if len(r) >= 5 and r.iloc[4] > 0: rv = (float(r.iloc[0]) / float(r.iloc[4]) - 1) * 100
            elif len(r) >= 2 and r.iloc[1] > 0: rv = None   # 전년 같은 분기 자료 없음
        ok = None if op is None or rv is None else bool(op > 0 and rv >= 0)
        return {"op": op, "rev_yoy": None if rv is None else round(rv, 1), "ok": ok}
    except Exception as e:
        return {"op": None, "rev_yoy": None, "ok": None, "err": str(e)[:60]}


def today_cands(D, IX, names):
    """오늘(각 시장 마지막 거래일) 기준 후보"""
    out = []
    for c in D["C"].columns:
        m = mkt_of(c); ic = IX.get(m)
        if ic is None: continue
        f = series(D, c)
        if f is None: continue
        g = bottom_frame(f, ic, IDX[m][2])
        n = len(g); best = None
        for k in range(max(0, n - RULE["look"]), n):
            if not bool(g["spk"].iloc[k]): continue
            lo = float(f["L"].iloc[k])
            if k + 1 < n and float(f["L"].iloc[k + 1:].min()) < lo: continue   # 그날 저가를 이미 깸
            best = k   # 가장 최근에 터진 날
        if best is None: continue
        k = best; cl = float(f["C"].iloc[-1])
        jump = float(f["C"].pct_change().iloc[-252:].abs().max())
        if jump > 0.6: print("자료 이상(하루 ±60%↑ — 분할·티커 바뀜 의심) 뺌", c, round(jump, 2)); continue
        out.append({"code": c, "name": names.get(c) or c, "mkt": m, "key": app_key(c), "asof": str(f.index[-1].date()),
                    "close": round(cl, 2), "dd": round(float(g["dd"].iloc[-1]) * 100, 1), "idd": round(float(g["idd"].iloc[-1]) * 100, 1),
                    "spike_day": str(f.index[k].date()), "spike_x": round(float(g["vx"].iloc[k]), 1), "pos": round(float(g["pos"].iloc[k]), 2),
                    "spike_low": round(float(f["L"].iloc[k]), 2), "spike_high": round(float(f["H"].iloc[k]), 2),
                    "above_low": round((cl / float(f["L"].iloc[k]) - 1) * 100, 1), "confirm": bool(cl > float(f["H"].iloc[k]))})
    out.sort(key=lambda x: (not x["confirm"], x["dd"]))
    return out


def idx_closes(start=None, period=None):
    tk = sorted({v[0] for v in IDX.values()})
    D = download(tk, start=start, period=period, batch=10)
    if TEST:
        return {m: D["C"].iloc[:, i % len(tk)] for i, m in enumerate(IDX)}
    return {m: D["C"][v[0]].dropna() for m, v in IDX.items() if v[0] in D["C"].columns}


def score_shadow(S, D, IX):
    """적어 둔 후보를 5·20·60거래일 뒤 채점 (적은 날 종가 → n거래일 뒤 종가 · 지수 대비)"""
    for r in S["rows"]:
        c = r["code"]; C = D["C"].get(c); ic = IX.get(r["mkt"])
        if C is None or ic is None: continue
        C = C.dropna(); pos = C.index.searchsorted(pd.Timestamp(r["asof"]), side="left")
        if pos >= len(C): continue
        p0 = float(C.iloc[pos]); I = ic.reindex(C.index, method="ffill"); i0 = float(I.iloc[pos])
        for h in (5, 20, 60):
            if pos + h < len(C):
                r[f"r{h}"] = round((float(C.iloc[pos + h]) / p0 - 1 - RULE["cost"]) * 100, 2)
                r[f"x{h}"] = round(r[f"r{h}"] - (float(I.iloc[pos + h]) / i0 - 1) * 100, 2)
        r["now"] = round((float(C.iloc[-1]) / p0 - 1) * 100, 2)
    tally = {}
    for h in (5, 20, 60):
        for grp in ("all", "earn_ok"):
            v = [r[f"x{h}"] for r in S["rows"] if r.get(f"x{h}") is not None and (grp == "all" or r.get("earn_ok"))]
            w = [r[f"r{h}"] for r in S["rows"] if r.get(f"r{h}") is not None and (grp == "all" or r.get("earn_ok"))]
            tally[f"{grp}_{h}"] = {"n": len(v), "win": round(100 * sum(x > 0 for x in w) / len(w)) if w else None,
                                   "avg": round(float(np.mean(w)), 2) if w else None, "xavg": round(float(np.mean(v)), 2) if v else None}
    S["tally"] = tally


def main():
    t0 = time.time()
    try:
        signal.signal(signal.SIGALRM, lambda *_: (print("시간 초과 — 스스로 끝냄", flush=True), os._exit(3))); signal.alarm(1500)
    except Exception:
        pass
    os.makedirs("market/lab", exist_ok=True)
    names, src = universe()
    codes = sorted(names)
    print("종목", len(codes), {m: sum(mkt_of(c) == m for c in codes) for m in IDX})
    IX = idx_closes(period="2y")
    try: S = json.load(open(OUT_S))
    except Exception: S = {"start": None, "rows": []}
    old = sorted({r["code"] for r in S["rows"]})
    D = download(sorted(set(codes) | set(old)), period="15mo", batch=250, deadline=t0 + 420)
    cands = today_cands(D, IX, names)
    print("후보", len(cands))
    for x in cands[:25]:
        x.update({"earn": earn_check(x["code"])}); x["earn_ok"] = x["earn"]["ok"]
    for x in cands[25:]:
        x.update({"earn": {"op": None, "rev_yoy": None, "ok": None, "skip": "25개 넘어 실적 확인 안 함"}}); x["earn_ok"] = None
    day = now_kst().strftime("%Y-%m-%d")
    T = {"at": now_kst().strftime("%Y-%m-%d %H:%M"), "day": day, "rule": RULE, "rule_txt": RULE_TXT, "n_univ": len(codes),
         "n": len(cands), "n_earn_ok": sum(1 for x in cands if x.get("earn_ok")), "cands": cands,
         "note": "그림자 후보 — 검증(k1202_pickbt) 통과 전에는 앱에 싣지 않음 · 매수 권유 아님 · 지금 상장된 종목만 봄(살아남은 종목 쏠림)"}
    json.dump(T, open(OUT_T, "w"), ensure_ascii=False, indent=1)
    # 그림자 장부: 같은 종목은 20일 안에 다시 적지 않음
    last = {}
    for r in S["rows"]: last[r["code"]] = max(last.get(r["code"], ""), r["day"])
    for x in cands:
        p = last.get(x["code"])
        if p and (pd.Timestamp(day) - pd.Timestamp(p)).days < 28: continue
        S["rows"].append({"day": day, "asof": x["asof"], "code": x["code"], "name": x["name"], "mkt": x["mkt"], "key": x["key"], "p0": x["close"],
                          "dd": x["dd"], "spike_x": x["spike_x"], "confirm": x["confirm"], "earn_ok": x.get("earn_ok")})
    S["start"] = S["start"] or day
    score_shadow(S, D, IX)
    S["at"] = T["at"]; S["rule_txt"] = RULE_TXT
    S["note"] = "바닥 반등 후보 그림자 장부 — 적은 날(그 시장 마지막 거래일) 종가에 샀다고 치고 5·20·60거래일 뒤 채점 · 비용 0.3% 뺌 · x = 같은 시장 지수보다 얼마나 더(덜)"
    json.dump(S, open(OUT_S, "w"), ensure_ascii=False, indent=1)
    print("장부", len(S["rows"]), "채점", json.dumps(S["tally"], ensure_ascii=False))
    print("걸린 시간", round(time.time() - t0), "초")


if __name__ == "__main__":
    main()
