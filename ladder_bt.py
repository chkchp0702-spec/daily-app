"""
🪜 12/7 사다리 검증 (사용자 「다 진행하고 검증하고 진행해」) — 결과 보기 전에 기준부터 적어 둠 (이 머리글은 결과 뒤에 고치지 않음)

질문: 13곳을 「최근 힘」으로 줄 세워, 규칙상 들고 있을 수 있는 시장 중 위에서부터 담으면
      순위 없이 똑같이 나눠 담는 것보다 나은가? — 특히 지금과 닮은 장(여러 시장이 크게 빠져 있는 때)에서.

자료: 야후 일봉 종가(가능한 가장 긴 기간) · 현지 통화(환율 빼고) · 13곳 = 코스피·코스닥·S&P500·나스닥100·닛케이·상해·심천·과창판50·창업판·항셍·항셍H·항셍테크·미 반도체
달마다(월말 종가) 한 번:
  힘 점수 = (3개월 + 6개월 + 12개월 수익률) ÷ 3     · 12개월 자료가 없는 시장은 그달 빠짐 · 그달 6곳 미만이면 그달 빠짐
  「들고 있을 수 있음」(앱 규칙 대신) = 종가가 50일 평균 위
  L 사다리   = 들고 있을 수 있는 시장 중 힘 점수 위 3곳 똑같이(3곳 안 되면 빈 칸은 현금 0%)
  B 규칙만   = 들고 있을 수 있는 시장 전부 똑같이(같은 칸 수 맞추려고 L 과 같은 주식 몫으로 줄이지 않음 — 그냥 규칙대로 다)
  B3 규칙만·3칸 = 들고 있을 수 있는 시장 중 「무작위 3곳」의 기대값 = B 와 같은 수익, 주식 몫은 L 과 같게(min(3,n)/3) — 공정 비교용
  E 전부     = 13곳 전부 똑같이 들고 감
  비용 = 바꾼 몫 × 0.1%(한쪽)
다음 달 수익률(월말→다음 월말)로 채점.
닮은 장 = 그달 말 13곳 「1년 고점 대비 낙폭」 가운데값 ≤ −15%   (보조: ≤ −25%)

통과(미리 정함 · 모두 만족):
  ① 닮은 장에서 L − B3 월평균 ≥ +0.5%p
  ② 닮은 장에서 L 이 B3 를 이긴 달 ≥ 55%
  ③ 닮은 장 달 수 ≥ 24
  ④ 닮은 장을 앞·뒤 절반(날짜로)으로 나눠도 L − B3 가 둘 다 + (우연 막기)
  ⑤ 전체 기간 L − B3 ≥ 0 (평소엔 해가 없을 것)
통과 못 하면: 앱에는 순위를 「사실(최근 힘 순서)」로만 보이고 「위부터 담기」 규칙은 안 붙임.
돈·AI 안 씀 → archive/x/ladder_bt.json
"""
import datetime as dt
import json
import math
import os

OUT = "archive/x/ladder_bt.json"
SYM = {"kospi": "^KS11", "kosdaq": "^KQ11", "sp500": "^GSPC", "nasdaq": "^NDX", "nikkei": "^N225", "shanghai": "000001.SS",
       "shenzhen": "399001.SZ", "star50": "000688.SS", "chinext": "399006.SZ", "hsi": "^HSI", "hscei": "^HSCE", "hstech": "^HSTECH", "sox": "^SOX"}


def load():
    import yfinance as yf
    import pandas as pd
    S = {}
    for k, s in SYM.items():
        try:
            df = yf.download(s, period="max", interval="1d", auto_adjust=False, progress=False, threads=False)
            c = df["Close"]
            if hasattr(c, "columns"):
                c = c.iloc[:, 0]
            c = c.dropna()
            c = c[c > 0]
            if len(c) > 300:
                S[k] = c
            print("받음", k, len(c), str(c.index[0])[:10] if len(c) else "")
        except Exception as e:
            print("실패", k, e)
    P = pd.DataFrame(S).sort_index()
    P = P.ffill(limit=5)
    return P


def run(P, score_kind="avg", top=3, line=50):
    import numpy as np
    import pandas as pd
    ma = P.rolling(line, min_periods=line).mean()
    hi = P.rolling(252, min_periods=200).max()
    me = P.resample("ME").last().index
    me = [d for d in me if d <= P.index[-1]]
    # 월말 = 그달 마지막 거래일
    idx = []
    for d in me:
        s = P.index[P.index <= d]
        if len(s):
            idx.append(s[-1])
    idx = sorted(set(idx))
    rows = []
    prevW = {"L": {}, "B3": {}, "B": {}, "E": {}}
    for i in range(len(idx) - 1):
        d, d1 = idx[i], idx[i + 1]
        pos = P.index.get_loc(d)
        if pos < 260:
            continue
        p0 = P.loc[d]; p1 = P.loc[d1]
        ok = [k for k in P.columns if not math.isnan(p0[k]) and not math.isnan(p1[k])]
        sc = {}
        for k in ok:
            try:
                a = P[k].iloc[pos - 63]; b = P[k].iloc[pos - 126]; c12 = P[k].iloc[pos - 252]
            except Exception:
                continue
            if any(math.isnan(x) or x <= 0 for x in (a, b, c12)):
                continue
            r3, r6, r12 = p0[k] / a - 1, p0[k] / b - 1, p0[k] / c12 - 1
            sc[k] = (r3 + r6 + r12) / 3 if score_kind == "avg" else r6 if score_kind == "r6" else r12
        if len(sc) < 6:
            continue
        dd = [p0[k] / hi.loc[d, k] - 1 for k in sc if not math.isnan(hi.loc[d, k])]
        mdd = float(np.median(dd)) * 100 if dd else 0
        hold = [k for k in sc if not math.isnan(ma.loc[d, k]) and p0[k] > ma.loc[d, k]]
        rr = {k: p1[k] / p0[k] - 1 for k in sc}
        rank = sorted(hold, key=lambda k: -sc[k])
        L = rank[:top]
        W = {"L": {k: 1 / top for k in L},
             "B": {k: 1 / len(hold) for k in hold} if hold else {},
             "E": {k: 1 / len(sc) for k in sc}}
        # B3: 규칙 시장 똑같이 · 주식 몫만 L 과 같게
        f = min(top, len(hold)) / top
        W["B3"] = {k: f / len(hold) for k in hold} if hold else {}
        out = {"d": str(d)[:10], "mdd": round(mdd, 1), "n": len(sc), "nh": len(hold), "L": L}
        for s, w in W.items():
            pw = prevW[s]
            turn = sum(abs(w.get(k, 0) - pw.get(k, 0)) for k in set(w) | set(pw))
            out[s] = sum(w[k] * rr[k] for k in w) - turn * 0.001
            prevW[s] = w
        # 바닥 3곳(줄일 땐 아래부터가 맞는지 참고)
        bot = rank[-top:] if len(rank) > top else []
        out["Bot"] = sum(rr[k] for k in bot) / len(bot) if bot else None
        rows.append(out)
    return rows


def judge(rows, cut):
    import numpy as np
    sim = [r for r in rows if r["mdd"] <= cut]
    def st(R):
        if not R:
            return None
        ex = [r["L"] - r["B3"] for r in R]
        return {"n": len(R), "ex": round(float(np.mean(ex)) * 100, 2), "win": round(sum(1 for x in ex if x > 0) / len(ex) * 100),
                "L": round(float(np.mean([r["L"] for r in R])) * 100, 2), "B3": round(float(np.mean([r["B3"] for r in R])) * 100, 2),
                "B": round(float(np.mean([r["B"] for r in R])) * 100, 2), "E": round(float(np.mean([r["E"] for r in R])) * 100, 2),
                "topbot": round(float(np.mean([r["L"] - r["Bot"] for r in R if r["Bot"] is not None])) * 100, 2) if any(r["Bot"] is not None for r in R) else None,
                "from": R[0]["d"], "to": R[-1]["d"]}
    h = len(sim) // 2
    a, b = st(sim[:h]), st(sim[h:])
    s, al = st(sim), st(rows)
    ok = bool(s and al and a and b and s["ex"] >= 0.5 and s["win"] >= 55 and s["n"] >= 24 and a["ex"] > 0 and b["ex"] > 0 and al["ex"] >= 0)
    return {"cut": cut, "sim": s, "half1": a, "half2": b, "all": al, "pass": ok}


def main():
    P = load()
    res = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).isoformat(timespec="seconds"), "rule": __doc__.split("통과(미리 정함")[0].strip()[-900:],
           "have": {k: str(P[k].first_valid_index())[:10] for k in P.columns}}
    main_rows = run(P)
    res["main"] = judge(main_rows, -15)
    res["deep"] = judge(main_rows, -25)
    # 튼튼함: 점수 바꿔 보기 · 칸 수 바꿔 보기 · 선 200일
    res["robust"] = {
        "r6": judge(run(P, "r6"), -15), "r12": judge(run(P, "r12"), -15),
        "top2": judge(run(P, top=2), -15), "top4": judge(run(P, top=4), -15), "line200": judge(run(P, line=200), -15)}
    res["pass"] = res["main"]["pass"]
    res["last"] = main_rows[-6:]
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(res, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(json.dumps({k: res[k] for k in ("main", "deep", "pass")}, ensure_ascii=False, indent=1))
    for k, v in res["robust"].items():
        print(k, v["pass"], v["sim"])


if __name__ == "__main__":
    main()
