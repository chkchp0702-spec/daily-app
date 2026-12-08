"""🎚 12/8 밤 — k1202_value 에서 기준을 넘은 재료 하나(금융여건 NFCI · 6개월 뒤) 「손잡이 ±20% 흔들기」 검사
미리 정한 기준(안 바꿈): 앞(~2014)·뒤(2015~) AUC 모두 0.55↑ + 5분위 높은 칸 − 낮은 칸 앞·뒤 모두 10%p↑ — 손잡이를 ±20% 흔들어도 유지.
손잡이: ① 깊은 날 문턱 −20% → −16%·−24% ② 기간 126일 → 100·150일 ③ 5거래일 표본 시작점 0~4 ④ NFCI 늦춤 5 → 4·6거래일(앞 셋과 함께 본 대표 조합만)
방향은 k1202_value 와 똑같이 앞 구간에서 정하고 뒤에서 그대로 채점(single 함수 그대로 씀).
덤: 지금과 비슷한 장(−30% 아래만) 숫자 · 오늘 NFCI 값.
결과: market/lab/k1208_nfrob.json
"""
import json, os, sys, datetime as dt
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1130_graded as G, k1130_deep as D, k1202_value as V

OUT = "market/lab/k1208_nfrob.json"


def add_fwd(F, c, hs):
    c = c.reindex(F.index)
    for h in hs:
        F["_f_h%d" % h] = c.shift(-h) / c - 1
    return F


def run_single(ALL, hks, dd, off=0):
    D.EVAL_DD = dd; V.HKS = hks
    if off:
        ALL = {k: F.iloc[off:] for k, F in ALL.items()}
    return V.single(ALL, ["v_nf"])


def brief(o):
    if "front" not in o: return o
    return {"dir": o["dir"], "auc": [o["front"].get("auc"), o["back"].get("auc")], "spread": [o["front"].get("spread"), o["back"].get("spread")],
            "n": [o["front"].get("n"), o["back"].get("n")], "years": o["years"], "groups": o["groups"], "pass": o["pass"],
            "rows_back": o["back"].get("rows")}


def main():
    os.makedirs("market/lab", exist_ok=True)
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "skip": {}}
    PX, M, VOL, MV = {}, {}, {}, {}
    for k, (tks, nm, L) in G.IDX.items():
        try: PX[k], src = G.fetch(tks); VOL[k] = D.fetch_vol([src])
        except Exception as e: R["skip"][k] = str(e)[:120]
    for k, tks in G.MAC.items():
        try: M[k], _ = G.fetch(tks)
        except Exception as e: R["skip"]["거시 " + k] = str(e)[:80]
    for k in ("nfci",):
        MV[k] = V.fred(V.FRED[k])
    R["nfci_src"] = "FRED NFCI %s~%s" % (MV["nfci"].index[0].date(), MV["nfci"].index[-1].date())
    R["nfci_today"] = [str(MV["nfci"].index[-1].date()), round(float(MV["nfci"].iloc[-1]), 3)]
    HS = [100, 126, 150]
    base = {k: add_fwd(V.vfeat(D.extra(G.features(c, PX, M, k), c, VOL.get(k)), MV), c, HS) for k, c in PX.items()}
    hks = ["h%d" % h for h in HS]
    T = {}
    for dd in (-0.16, -0.20, -0.24):
        s = run_single(base, hks, dd)
        for hk in hks:
            T["dd%d_%s_off0" % (int(-dd * 100), hk)] = brief(s[hk]["v_nf"])
    for off in (1, 2, 3, 4):
        s = run_single(base, ["h126"], -0.20, off)
        T["dd20_h126_off%d" % off] = brief(s["h126"]["v_nf"])
    # NFCI 늦춤 4·6
    for ex in (4, 6):
        A2 = {}
        for k, F in base.items():
            F2 = F.copy(); F2["v_nf"] = V.lagw(MV["nfci"], F2.index, ex); A2[k] = F2
        s = run_single(A2, ["h126"], -0.20)
        T["dd20_h126_lag%d" % ex] = brief(s["h126"]["v_nf"])
    # 지금과 비슷한 장: −30% 아래(참고 · 기준 판정 아님)
    s = run_single(base, ["h126", "h100"], -0.30)
    R["alike_dd30"] = {hk: brief(s[hk]["v_nf"]) for hk in ("h126", "h100")}
    R["table"] = T
    ks = [k for k in T if "auc" in T[k]]
    npass = sum(1 for k in ks if T[k]["pass"])
    R["robust"] = {"n": len(ks), "pass": npass, "fail": [k for k in ks if not T[k]["pass"]],
                   "auc_front_min": min(T[k]["auc"][0] for k in ks), "auc_back_min": min(T[k]["auc"][1] for k in ks),
                   "spread_front_min": min(T[k]["spread"][0] for k in ks), "spread_back_min": min(T[k]["spread"][1] for k in ks),
                   "dir_same": len(set(T[k]["dir"] for k in ks)) == 1}
    R["verdict"] = "✅" if (npass == len(ks) and R["robust"]["dir_same"]) else ("🟡" if npass >= len(ks) / 2 else "❌")
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1, default=str)
    print("robust", R["robust"], "verdict", R["verdict"])


if __name__ == "__main__":
    main()
