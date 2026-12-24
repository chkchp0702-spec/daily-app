"""🪂 12/24 사용자 「어떻게든 70% 이상의 확률」→ 검색 → 「ㅇㅇ 중국 홍콩까지 포함해서 진행해」 — ① 강한 종목의 짧은 눌림 사기(코너스 RSI(2) 방식)
구루·백테스트 글에서 70%↑ 이긴 비율이 실제로 나오는 것은 「오르는 종목이 2~3일 급하게 빠졌을 때 사서 첫 반등에 팔기」 → 우리 시장(한국·미국·중국 본토·홍콩·중국 기술·일본)에서도 그런지.
강한 종목: S0 = 값 > 200일선(코너스 원래 조건) · S1 = 정배열(값>50일선>200일선) + 1년 고점 15% 안 + 석 달 지수보다 셈(앱의 「추세 주도 종목」에 가까움)
눌림 신호(그날 종가): R5 = RSI(2) < 5 · R10 = RSI(2) < 10 · D3 = 사흘 연속 내림
사기: open = 다음 날 시가(앱이 실제로 할 수 있는 것 · 기준) · close = 신호 난 날 종가(책의 방식 · 참고)
팔기: X5 = 종가가 5일 평균 위로 올라온 첫날 종가(길어도 10거래일) · H5 = 5거래일 뒤 종가
비용 0.3%(왕복) · 한 종목은 한 번에 한 거래 · 이김 = 산 값보다 오름(절대) · 참고로 같은 기간 지수 대비 · bear = 지수 200일선 아래 · 앞(~2015)·뒤(2016~)
견줄 것(base): 같은 강한 종목을 아무 날이나(5거래일마다) 다음 날 시가에 사서 5일 뒤 — 눌림이 보탠 것만 보려고.
미리 정한 합격선(결과 보기 전 고정): 「다음 날 시가」 사기에서 이긴 비율 70%↑ 가 앞·뒤 둘 다 · 100건↑ · 6개 해↑ · 평균(비용 뺀 뒤)이 앞·뒤 둘 다 + · 평균이 base 보다 큼.
  합격해도 「평균 이익 ÷ 평균 손실」·나쁜 5% 구간·가장 나빴던 거래를 같이 적는다(이긴 비율이 높고 한 번 지면 크게 지는 꼴인지).
주의(가짜 무작위 시세로 미리 돌려 본 것): 「5일 평균 위 첫 종가에 팔기」는 아무 뜻 없는 시세에서도 이긴 비율 60% · 평균 −0.1% 가 나옴 = 파는 법이 이긴 비율을 만들어 냄 → 그래서 평균·base 조건을 같이 둠.
한계: 목록이 오늘 기준(없어진 회사 빠짐) → 실제보다 좋게 나옴 · 시가에 다 살 수 있다고 가정. 결과: market/lab/k1224_dip.json
"""
import json, os, sys, signal, datetime as dt
import numpy as np, pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1224_u as U


def _bye(*_):
    print("시간 초과 — 스스로 끝냄", flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1350)
except Exception:
    pass

FEE = U.FEE; SPLIT = U.SPLIT; MAXH = 10
OUT = "market/lab/k1224_dip.json"
NAMES = {"S0": "값 > 200일선", "S1": "정배열 + 1년 고점 15% 안 + 석 달 지수보다 셈", "R5": "RSI(2) < 5", "R10": "RSI(2) < 10", "D3": "사흘 연속 내림",
         "open": "다음 날 시가에 삼", "close": "신호 난 날 종가에 삼(참고)", "X5": "5일 평균 위로 올라온 첫 종가에 팖(길어도 10일)", "H5": "5거래일 뒤 종가에 팖"}


def rsi2(C):
    d = C.diff(); up = d.clip(lower=0); dn = (-d).clip(lower=0)
    au = up.ewm(alpha=0.5, adjust=False, min_periods=2).mean(); ad = dn.ewm(alpha=0.5, adjust=False, min_periods=2).mean()
    return 100 - 100 / (1 + au / ad.replace(0, np.nan))


def stat(r, x, days, yrs):
    r = np.asarray(r, float)
    if len(r) == 0:
        return {"n": 0}
    w = r[r > 0]; l = r[r <= 0]
    aw = float(w.mean()) if len(w) else 0.0; al = float(l.mean()) if len(l) else 0.0
    return {"n": int(len(r)), "win": round(100 * float((r > 0).mean())), "avg": round(100 * float(r.mean()), 2), "med": round(100 * float(np.median(r)), 2),
            "aw": round(100 * aw, 2), "al": round(100 * al, 2), "pay": (round(aw / -al, 2) if al < 0 else None), "bad5": round(100 * float(np.percentile(r, 5)), 1),
            "worst": round(100 * float(r.min()), 1), "xavg": round(100 * float(np.nanmean(x)), 2), "xwin": round(100 * float((np.asarray(x) > 0).mean())),
            "days": round(float(np.mean(days)), 1), "ny": int(len(set(yrs)))}


def cut(T):
    """T = [(d, bear, r, x, days)]"""
    def f(c):
        s = [t for t in T if c(t)]
        return stat([t[2] for t in s], [t[3] for t in s], [t[4] for t in s], [t[0][:4] for t in s])
    return {"all": f(lambda t: True), "a": f(lambda t: t[0] < SPLIT), "b": f(lambda t: t[0] >= SPLIT), "bear": f(lambda t: t[1]), "bull": f(lambda t: not t[1]),
            "y5": f(lambda t: t[0] >= "2022-01-01")}


def run(key):
    D = U.load(key)
    if D is None:
        return {"err": "지수 자료 없음"}
    C, O, IS, cal = D["C"], D["O"], D["IS"], D["cal"]
    ma5 = C.rolling(5, min_periods=5).mean(); ma50 = C.rolling(50, min_periods=40).mean(); ma200 = C.rolling(200, min_periods=150).mean()
    hi = C.rolling(252, min_periods=120).max(); r63 = C / C.shift(63) - 1; i63 = IS / IS.shift(63) - 1
    R = rsi2(C); dn3 = (C < C.shift(1)) & (C.shift(1) < C.shift(2)) & (C.shift(2) < C.shift(3))
    age = C.notna().cumsum() >= 260
    S = {"S0": (C > ma200) & age, "S1": (C > ma50) & (ma50 > ma200) & (C / hi - 1 >= -0.15) & (r63 > i63) & age}
    TR = {"R5": R < 5, "R10": R < 10, "D3": dn3}
    reg = D["reg"]; bear = (reg < reg.rolling(200, min_periods=150).mean()).values
    Cv, Ov, Iv, M5 = C.values, O.values, IS.values, ma5.values; T = len(cal); dates = [str(x.date()) for x in cal]
    out = {"name": D["name"], "n_stock": int(C.shape[1]), "first": dates[260] if T > 260 else None, "last": dates[-1], "res": {}, "base": {}, "pass": []}

    def sim(sig, entry, exit_):
        tr = []
        for j in range(Cv.shape[1]):
            idx = np.flatnonzero(sig[:, j]); busy = -1
            for t in idx:
                if t <= busy or t + 1 >= T:
                    continue
                if entry == "open":
                    e = t + 1; p0 = Ov[e, j]; first = e
                else:
                    e = t; p0 = Cv[t, j]; first = t + 1
                if not (p0 > 0):
                    continue
                x = None
                if exit_ == "X5":
                    last = min(e + MAXH - 1, T - 1)
                    for d in range(first, last + 1):
                        if Cv[d, j] > M5[d, j]:
                            x = d; break
                    if x is None:
                        x = last if last >= first else None
                else:
                    x = e + 5 if e + 5 < T else None
                if x is None or not (Cv[x, j] > 0):
                    continue
                if x >= T - 1 and exit_ == "X5" and not (Cv[x, j] > M5[x, j]) and x - e + 1 < MAXH:
                    continue                                   # 아직 안 끝난 거래
                r = Cv[x, j] / p0 - 1 - FEE
                if abs(r) > 3:
                    continue
                i0 = Iv[t, j]; i1 = Iv[x, j]
                xr = r - (i1 / i0 - 1) if (i0 > 0 and i1 > 0) else np.nan
                tr.append((dates[t], bool(bear[t]), float(r), float(xr), x - e + 1)); busy = x
        return tr

    for s, SM in S.items():
        # base: 같은 강한 종목을 5거래일마다 다음 날 시가 → 5일 뒤
        g = np.zeros(Cv.shape, bool); g[260::5, :] = True
        b = cut(sim(SM.values & g, "open", "H5")); out["base"][s] = b
        for trg, TM in TR.items():
            sig = (SM & TM).fillna(False).values
            for entry in ("open", "close"):
                for ex in ("X5", "H5"):
                    c = cut(sim(sig, entry, ex)); k = "%s|%s|%s|%s" % (s, trg, entry, ex); out["res"][k] = c
                    A, B, AL = c["a"], c["b"], c["all"]
                    if entry == "open" and AL.get("n", 0) >= 100 and AL.get("ny", 0) >= 6 and A.get("n", 0) >= 20 and B.get("n", 0) >= 20 and A["win"] >= 70 and B["win"] >= 70 \
                            and A["avg"] > 0 and B["avg"] > 0 and AL["avg"] > b["all"].get("avg", 0):
                        out["pass"].append(k)
            # 지금 신호(마지막 날)
        out.setdefault("now", {})[s] = {trg: [C.columns[j] for j in np.flatnonzero((SM & TM).fillna(False).values[-1])][:30] for trg, TM in TR.items()}
    out["now_day"] = dates[-1]
    return out


def main():
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "why": "🪂 강한 종목의 짧은 눌림 사기 — 70%↑ 이긴 비율이 우리 시장에서도 나오나(사용자 12/24 · 중국·홍콩 포함)",
         "how": "키 = 강한 종목|눌림 신호|사기|팔기 · 비용 0.3% · win = 산 값보다 오른 비율 · avg = 평균 · aw/al = 평균 이익/평균 손실 · pay = aw÷|al| · bad5 = 나쁜 5% · xavg/xwin = 같은 기간 지수 대비 · days = 든 날 수 · a ~2015 / b 2016~ / y5 2022~ · bear = 지수 200일선 아래",
         "names": NAMES, "pass_rule": "다음 날 시가 사기 · 이긴 비율 70%↑ 앞·뒤 둘 다 · 100건↑ · 6개 해↑ · 평균 앞·뒤 둘 다 + · 평균 > base(같은 강한 종목 아무 날 5일)",
         "note": "목록이 오늘 기준(없어진 회사 빠짐) — 실제보다 좋게 나옴 · 매수 추천 아님"}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    for key in ("kr", "us", "cn", "hk", "cnt", "jp"):
        try:
            R[key] = run(key)
        except Exception as e:
            import traceback; traceback.print_exc()
            R[key] = {"err": repr(e)[:300]}
        json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1); print(key, "끝", flush=True)
    for key in ("kr", "us", "cn", "hk", "cnt", "jp"):
        o = R.get(key) or {}
        print(key, "합격", o.get("pass"), "base", {s: (v["all"].get("win"), v["all"].get("avg")) for s, v in (o.get("base") or {}).items()})
        for k, v in (o.get("res") or {}).items():
            if "|open|" in k:
                a = v["all"]; print("  ", k, a.get("n"), a.get("win"), v["a"].get("win"), v["b"].get("win"), a.get("avg"), a.get("pay"), a.get("bad5"), a.get("worst"))


if __name__ == "__main__":
    main()
