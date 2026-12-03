"""👻 13곳 바닥 확률 그림자 기록 (11/30~ · 규칙·앱 숫자에는 쓰지 않음)
k1130_deep 의 「크게 빠진 날만으로 배운 확률」(3개월·6개월)을 날마다 한 줄씩 market/lab/shadow13.json 에 적고,
3개월(63거래일)·6개월(126거래일) 지난 줄은 실제로 올랐는지 채점한다. 통과 기준을 못 넘은 모델이라 앞으로의 실전 성적으로만 판단하려는 것.
돌릴 때마다: 오늘 줄 추가(같은 날이면 덮어씀) → 지난 줄 채점 → 요약(확률 높은 쪽·낮은 쪽 실제 이익 비율).
"""
import json, os, sys, datetime as dt
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1130_graded as G, k1130_deep as D

OUT = "market/lab/shadow13.json"; HK = {"h63": 63, "h126": 126}


def main():
    os.makedirs("market/lab", exist_ok=True)
    try: S = json.load(open(OUT))
    except Exception: S = {"start": None, "rows": {}}
    PX, M, VOL, skip = {}, {}, {}, {}
    for k, (tks, nm, L) in G.IDX.items():
        try: PX[k], src = G.fetch(tks); VOL[k] = D.fetch_vol([src])
        except Exception as e: skip[k] = str(e)[:100]
    for k, tks in G.MAC.items():
        try: M[k], _ = G.fetch(tks)
        except Exception as e: skip["거시 " + k] = str(e)[:80]
    ALL = {k: D.extra(G.features(c, PX, M, k), c, VOL.get(k)) for k, c in PX.items()}
    for hk in HK: D.walk(ALL, hk)
    today = {}
    for k, F in ALL.items():
        c = PX[k]; i = len(F) - 1; L = G.IDX[k][2]; ma = c.rolling(L).mean()
        row = {"d": str(c.index[i].date()), "c": round(float(c.iloc[i]), 2), "dd": round(float(F["dd"].iloc[i] * 100), 1), "now": int(c.iloc[i] > ma.iloc[i]) * 100}
        for hk in HK:
            p = F["_p_" + hk].iloc[i]; row[hk] = None if np.isnan(p) else round(float(p * 100))
        today[k] = row
    key = dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d")
    S["rows"][key] = today; S["start"] = S["start"] or key
    # 채점: 적어 둔 날의 종가(c)·그 시장 날짜(d) 뒤 63·126거래일 종가
    tally = {hk: {"hi": [0, 0], "lo": [0, 0]} for hk in HK}
    for day, R in S["rows"].items():
        for k, r in R.items():
            if k not in PX: continue
            c = PX[k]; pos = c.index.searchsorted(pd.Timestamp(r["d"]))
            for hk, h in HK.items():
                if r.get(hk) is None or pos + h >= len(c): continue
                up = bool(c.iloc[pos + h] > r["c"]); r[hk + "_up"] = up
                side = "hi" if r[hk] >= 55 else "lo" if r[hk] <= 45 else None
                if side: tally[hk][side][0] += int(up); tally[hk][side][1] += 1
    S["at"] = dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"); S["skip"] = skip
    S["tally"] = {hk: {s: {"up": v[0], "n": v[1]} for s, v in t.items()} for hk, t in tally.items()}
    S["note"] = "통과 기준을 못 넘은 모델의 그림자 기록 — 규칙·앱 숫자에 쓰지 않음 · hi = 55%↑라 말한 것 · lo = 45%↓라 말한 것 중 실제로 오른 수"
    json.dump(S, open(OUT, "w"), ensure_ascii=False, indent=1)
    print("rows", len(S["rows"]), "today", json.dumps(today, ensure_ascii=False)); print("tally", S["tally"], "skip", skip)
    try:  # 🇨🇳 12/3 국가대 지문 그림자(k1203_ntshadow) — 실패해도 이 기록엔 영향 없음
        import k1203_ntshadow; k1203_ntshadow.run()
    except Exception as e:
        print("ntshadow 실패", str(e)[:120])
    try:  # 👻 12/3 g1·g8 그림자(k1203_gshadow)
        import k1203_gshadow; k1203_gshadow.run()
    except Exception as e:
        print("gshadow 실패", str(e)[:120])


if __name__ == "__main__":
    main()
