"""🔬 12/2 「오늘 눈여겨볼 종목」 검증 — ☕ 컵 돌파 · 🪃 바닥 반등 (사용자 12/2 「세 개 다 진행」)
   질문 ① ☕ 컵 돌파는 시장이 200일선 위일 때와 아래일 때 성적이 다른가? → 앱에서 「시장 판정이 어느 목록을 먼저 보일지 정한다」는 문(門)이 맞는지
   질문 ② 🪃 바닥 반등(k1202_pickday 와 같은 규칙)은 지수보다 나았나? 거래량 조건이 정말 보탬이 됐나(거래량 없이 똑같이 빠진 날과 비교)?
   · 지금과 닮은 장 = 지수가 200일선 아래 + 그 전 3년 지수가 40%↑ 오른 뒤(몇 년째 오른 장 뒤 꺾임) — 사용자 11/22 「지금과 비슷한 경우들로만」
   · 앞 2005~2016 / 뒤 2017~ 둘 다 좋아야 통과 · 산 날 = 신호 다음 날 종가(정직) · 비용 왕복 0.3%
   · 실적 조건은 옛 분기 자료가 없어 과거 검증엔 못 넣음(오늘 후보에만) · 종목은 지금 상장된 것만이라 「살아남은 종목 쏠림」 → 통과 기준을 높게(+3%p)
   · ☕ 컵 돌파는 실제 눈 검사 스캐너를 과거로 돌릴 수 없어 「컵 돌파 근사」(왼쪽 테두리·12~50% 그릇·되돌아옴·테두리 돌파·거래량 1.4배·사상최고가 −15% 안)로 봄
     + 10/6부터 실제 앱 컵 신호(perf_cup.json) 성적을 신호 날의 시장 상태로 나눠 같이 봄
→ market/lab/k1202_pickbt.json
"""
from __future__ import annotations
import datetime as dt, json, os, sys, time
from pathlib import Path
import numpy as np
import pandas as pd

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import k1202_pickday as P   # 같은 규칙·같은 종목 목록

OUT = Path("market/lab/k1202_pickbt.json")
H = (20, 60, 120)
SPLIT = "2017-01-01"
CAP = {m: 0 for m in ("KS", "KQ", "US", "JP", "HK", "SS", "SZ")}   # 🧯 12/2 대표 종목(약 600)만 — 짧게 끝내야 서버가 결과를 잃지 않음(오래 걸리면 올리다 실패)


def regime(ic: pd.Series) -> pd.DataFrame:
    r = pd.DataFrame(index=ic.index)
    ma = ic.rolling(200, min_periods=150).mean()
    r["up"] = ic > ma
    run = ic.rolling(252, min_periods=150).max() / ic.shift(756)
    r["similar"] = (~r["up"]) & (run >= 1.4)
    return r


def fwd(C: np.ndarray, I: np.ndarray, e: int):
    o = {}
    for h in H:
        if e + h < len(C):
            r = C[e + h] / C[e] - 1 - P.RULE["cost"]; o[f"r{h}"] = r; o[f"x{h}"] = r - (I[e + h] / I[e] - 1)
    if e + 1 < len(C):
        o["mdd60"] = float(np.min(C[e + 1:e + 61]) / C[e] - 1)
    return o


def cup_flags(f: pd.DataFrame, min_val: float) -> pd.Series:
    C, Hh, V = f["C"], f["H"], f["V"]
    lr = C.shift(40).rolling(220, min_periods=120).max()
    blow = C.shift(5).rolling(195, min_periods=100).min()
    depth = 1 - blow / lr
    pre = lr / C.shift(40).rolling(500, min_periods=200).min()
    rec = C.shift(1).rolling(25).max() >= 0.9 * lr
    brk = (C > Hh.shift(1).rolling(25).max()) & (C >= 0.98 * lr) & (C <= 1.08 * lr)
    vol = V >= 1.4 * V.rolling(50, min_periods=30).mean().shift(1)
    ath = C >= 0.85 * C.cummax()
    liq = (C * V).rolling(50, min_periods=30).mean() >= min_val
    return (depth.between(0.12, 0.50) & (pre >= 1.3) & rec & brk & vol & ath & liq).fillna(False)


def events(D, IX, deadline):
    A, B1, B2, B0 = [], [], [], []
    RG = {m: regime(ic) for m, ic in IX.items()}
    for j, c in enumerate(D["C"].columns):
        if time.time() > deadline: print("시간 — 신호 찾기 여기까지", j); break
        m = P.mkt_of(c); ic = IX.get(m)
        if ic is None: continue
        f = P.series(D, c)
        if f is None or len(f) < 400: continue
        g = P.bottom_frame(f, ic, P.IDX[m][2])
        Ca = f["C"].to_numpy(); La = f["L"].to_numpy(); Ha = f["H"].to_numpy()
        Ia = ic.reindex(f.index, method="ffill").to_numpy()
        rg = RG[m].reindex(f.index, method="ffill")
        up = rg["up"].fillna(False).to_numpy(); sim = rg["similar"].fillna(False).to_numpy()
        dates = f.index

        def rec(L, e, s):
            if e + 1 >= len(Ca) or np.isnan(Ia[e]): return
            o = {"m": m, "d": str(dates[e].date()), "reg": "up" if up[s] else ("similar" if sim[s] else "down")}
            o.update(fwd(Ca, Ia, e)); L.append(o)
        # ☕ 컵 돌파 근사 — 신호 다음 날 종가에 삼 · 같은 종목 60거래일 안 다시 안 셈
        cf = cup_flags(f, P.IDX[m][2]).to_numpy(); nxt = -1
        for t in np.flatnonzero(cf):
            if t < nxt: continue
            rec(A, t + 1, t); nxt = t + 60
        # 🪃 바닥 반등 — 거래량 터진 날 s · 바로(다음 날 종가) / 확인(그날 고가 넘는 종가가 나온 다음 날 · 10일 안 · 그 사이 저가 안 깸)
        spk = g["spk"].to_numpy(); nxt = -1
        for s in np.flatnonzero(spk):
            if s < nxt: continue
            rec(B1, s + 1, s); nxt = s + 60
            for k in range(1, 11):
                if s + k >= len(Ca) or La[s + k] < La[s]: break
                if Ca[s + k] > Ha[s]: rec(B2, s + k + 1, s); break
        # 비교: 똑같이 깊이 빠졌지만 거래량 조건 없이(20거래일마다 하루)
        deep = (g["deep"] & g["liq"]).to_numpy(); nxt = -1
        for t in np.flatnonzero(deep):
            if t < nxt: continue
            rec(B0, t + 1, t); nxt = t + 20
    return A, B1, B2, B0


def stats(L):
    if not L: return {"n": 0}
    df = pd.DataFrame(L); o = {"n": len(df), "months": int(pd.to_datetime(df["d"]).dt.to_period("M").nunique())}
    for h in H:
        if f"r{h}" not in df: continue
        r = df[f"r{h}"].dropna(); x = df[f"x{h}"].dropna()
        if len(r) == 0: continue
        o[f"h{h}"] = {"n": int(len(r)), "win": round(100 * float((r > 0).mean())), "avg": round(100 * float(r.mean()), 2), "med": round(100 * float(r.median()), 2),
                      "xavg": round(100 * float(x.mean()), 2), "xwin": round(100 * float((x > 0).mean()))}
    if "mdd60" in df: o["mdd60"] = round(100 * float(df["mdd60"].dropna().mean()), 1)
    return o


def table(L):
    """시장 · 장(up/down/similar) · 앞/뒤 → stats"""
    if not L: return {}
    df = pd.DataFrame(L); out = {}
    for mk, g1 in [("ALL", df)] + [(m, df[df["m"] == m]) for m in sorted(df["m"].unique())]:
        o = {}
        for rg, g2 in [("all", g1), ("up", g1[g1["reg"] == "up"]), ("down", g1[g1["reg"] != "up"]), ("similar", g1[g1["reg"] == "similar"])]:
            rec = g2.to_dict("records")
            o[rg] = {"all": stats(rec), "train": stats([r for r in rec if r["d"] < SPLIT]), "test": stats([r for r in rec if r["d"] >= SPLIT])}
        out[mk] = o
    return out


def gx(t, mk, rg, part="all", h=60, k="xavg"):
    try: return t[mk][rg][part][f"h{h}"][k]
    except Exception: return None


def verdict_bottom(TB, T0):
    """바닥 반등 통과: 지수 200일선 아래 장 · 사례 40↑·서로 다른 달 12↑ · 60일 지수 대비 앞·뒤 모두 +3%p↑ · 지수 이긴 비율 55%↑ · 거래량 없이 빠진 날보다 +2%p↑"""
    out = {}
    for mk in TB:
        a = TB[mk]["down"]
        n = a["all"].get("n", 0); mo = a["all"].get("months", 0)
        tr, te = gx(TB, mk, "down", "train"), gx(TB, mk, "down", "test")
        xw = gx(TB, mk, "down", "all", 60, "xwin"); base = gx(T0, mk, "down") if mk in T0 else None; al = gx(TB, mk, "down")
        why = []
        if n < 40 or mo < 12: why.append(f"사례 부족({n}번·{mo}달)")
        if tr is None or tr < 3: why.append(f"앞 구간 지수 대비 {tr}%p")
        if te is None or te < 3: why.append(f"뒤 구간 지수 대비 {te}%p")
        if xw is None or xw < 55: why.append(f"지수 이긴 비율 {xw}%")
        if base is not None and al is not None and al - base < 2: why.append(f"거래량 조건 보탬 {round(al - base, 2)}%p뿐")
        out[mk] = {"pass": not why, "why": why, "n": n, "xavg60": al, "train": tr, "test": te, "xwin60": xw, "base_xavg60": base}
    return out


def live_cup(IX):
    """10/6부터 실제 앱 컵 신호 → 신호 날 그 시장 지수가 200일선 위/아래였나로 나눔"""
    d = P._get("archive/x/perf_cup.json") if not P.TEST else None
    if not d: return {}
    MK = {"KR": "KS", "US": "US", "JP": "JP", "HK": "HK", "CN": "SS"}
    rows = []
    for s in d.get("signals", []):
        m = MK.get(s.get("mkt")); code = s.get("code", "")
        if code.endswith(".KQ"): m = "KQ"
        if code.endswith(".SZ"): m = "SZ"
        ic = IX.get(m)
        if ic is None: continue
        rg = regime(ic); i = rg.index.searchsorted(pd.Timestamp(s["d0"]), side="right") - 1
        if i < 0: continue
        rows.append({"reg": "up" if bool(rg["up"].iloc[i]) else "down", "r5": s.get("r5"), "r20": s.get("r20"), "now": s.get("now"), "bst": s.get("bst")})
    out = {}
    for rg in ("up", "down"):
        R = [r for r in rows if r["reg"] == rg]; o = {"n": len(R)}
        for k in ("r5", "r20", "now"):
            v = [r[k] for r in R if r[k] is not None]
            if v: o[k] = {"n": len(v), "win": round(100 * sum(x > 0 for x in v) / len(v)), "avg": round(float(np.mean(v)), 2)}
        o["brk"] = {b: sum(1 for r in R if r["bst"] == b) for b in ("성공", "실패", "진행")}
        out[rg] = o
    return out


def main():
    t0 = time.time()
    import signal as sg
    try:
        sg.signal(sg.SIGALRM, lambda *_: (print("시간 초과 25분 — 스스로 끝냄", flush=True), os._exit(3))); sg.alarm(1500)
    except Exception:
        pass
    os.makedirs("market/lab", exist_ok=True)
    names, src = P.universe(cap=CAP)
    codes = sorted(names)
    U = {m: sum(P.mkt_of(c) == m for c in codes) for m in P.IDX}
    print("종목", len(codes), U, flush=True)
    IX = P.idx_closes(start="2001-01-01")
    # 🧯 12/2 서버 메모리 아끼기 — 100종목씩 받고 → 신호만 남기고 → 버림 (한꺼번에 받으면 서버가 멈출 수 있음)
    A, B1, B2, B0 = [], [], [], []; got = {m: 0 for m in P.IDX}
    for i in range(0, len(codes), 100):
        if time.time() > t0 + 1250: print("시간 — 여기까지만 검증", i, "/", len(codes), flush=True); break
        D = P.download(codes[i:i + 100], start="2006-01-01", batch=100)
        for c in D["C"].columns: got[P.mkt_of(c)] += 1
        a, b1, b2, b0 = events(D, IX, t0 + 1320)
        A += a; B1 += b1; B2 += b2; B0 += b0; del D
        print("검증", min(i + 100, len(codes)), "/", len(codes), "신호", len(A), len(B1), len(B2), len(B0), round(time.time() - t0), "초", flush=True)
    print("신호", len(A), len(B1), len(B2), len(B0), round(time.time() - t0), "초", flush=True)
    TA, TB1, TB2, TB0 = table(A), table(B1), table(B2), table(B0)
    LC = live_cup(IX)
    VB = {"quick": verdict_bottom(TB1, TB0), "confirm": verdict_bottom(TB2, TB0)}
    ua, da = gx(TA, "ALL", "up"), gx(TA, "ALL", "down")
    ua20, da20 = gx(TA, "ALL", "up", h=20), gx(TA, "ALL", "down", h=20)
    gate = {"up_xavg60": ua, "down_xavg60": da, "up_xavg20": ua20, "down_xavg20": da20,
            "ok": ua is not None and da is not None and ua > da,
            "by_mkt": {mk: {"up": gx(TA, mk, "up"), "down": gx(TA, mk, "down")} for mk in TA if mk != "ALL"}}
    passed = sorted({mk for v in VB.values() for mk, x in v.items() if x["pass"]})
    J = {"at": P.now_kst().strftime("%Y-%m-%d %H:%M"), "period": "2004~", "split": SPLIT, "cost": P.RULE["cost"], "univ": U, "got": got,
         "rule_bottom": P.RULE_TXT + " (과거 검증엔 실적 조건 없음)",
         "rule_cup": "컵 돌파 근사: 40~260일 전 왼쪽 테두리 · 그릇 깊이 12~50% · 그 앞 30%↑ 오름 · 최근 25일 테두리 −10% 안까지 회복 · 25일 고점·테두리 돌파(테두리 +8% 안) · 거래량 50일 평균 1.4배 · 사상최고가 −15% 안",
         "cup": TA, "bottom_quick": TB1, "bottom_confirm": TB2, "bottom_base": TB0, "live_cup": LC,
         "verdict": {"bottom": VB, "bottom_pass": passed, "cup_gate": gate},
         "notes": ["지금 상장된 종목만 — 망해서 사라진 종목이 빠져 바닥 반등 성적이 실제보다 좋게 나올 수 있음 → 통과 기준을 +3%p 로 높임",
                   "실적 조건은 과거 분기 자료가 없어 과거 검증에 못 넣음 — 오늘 후보(pick_today)에만 씀",
                   "down = 지수 200일선 아래 · similar = 그 가운데 그 전 3년 지수 +40%↑ 뒤(지금과 닮은 꺾임)",
                   "산 날 = 신호 다음 날 종가 · 왕복 비용 0.3% · x = 같은 시장 지수보다 얼마나 더(덜)"],
         "secs": round(time.time() - t0)}
    json.dump(J, open(OUT, "w"), ensure_ascii=False, indent=1)
    print("컵 문:", json.dumps(gate, ensure_ascii=False))
    print("바닥 통과:", passed)
    for k, v in VB.items():
        for mk, x in v.items(): print(k, mk, x)
    print("실제 컵 신호:", json.dumps(LC, ensure_ascii=False))
    print("걸린 시간", round(time.time() - t0), "초")


if __name__ == "__main__":
    main()
