"""🎚 12/9 2번째 — k1209_floorev 의 몫 방법(앞에서 고른 「10일 급반등」 · 깊은 장에서 사건 뒤 20일은 100%, 그 밖엔 지금 규칙)이
뒤 구간 몫 기준 ①~④ 를 넘었으므로, 미리 정한 「손잡이 ±20%」(창 16·24일 · 깊은 장 문턱 −16·−24%)와 앞 구간(~2014)에서도 같은 기준으로 본다.
같은 계산을 다른 사건 5개에도 참고로 낸다(고르기는 바꾸지 않음).
결과: market/lab/k1209_floorrob.json
"""
import json, os, sys, datetime as dt
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1130_graded as G, k1130_deep as D, k1209_floorev as K


def strat(rows, PX, key, win, th, seg):
    sw, cg, md, w6, dips = [0, 0], [[], []], [[], []], [0, 0], []
    for k, Rk in rows.items():
        c = PX[k]; L = Rk["line"]; ma = c.rolling(L).mean()
        now = (c > ma).astype(float).where(ma.notna()) * 100
        ctx = pd.Series(Rk["dd"]).rolling(63, min_periods=1).min().values <= th
        ev = pd.Series(K.recent(Rk["E"][key], win) & ctx, index=c.index)
        dp = now.where(~ev, 100.0)
        back = c.index >= K.SPLIT
        m = (back if seg == "back" else ~back) & (np.arange(len(c)) >= 250) & ma.notna().values
        a_, b_ = G.perf(c, dp, m), G.perf(c, now, m)
        if not a_ or not b_: continue
        sw[1] += 1; sw[0] += int(a_["sharpe"] > b_["sharpe"]); cg[0].append(a_["cagr"]); cg[1].append(b_["cagr"]); md[0].append(a_["mdd"]); md[1].append(b_["mdd"])
        ix = [i for i in range(250, len(c) - 127, 5) if m[i] and Rk["dd"][i] <= K.DD]
        if len(ix) >= 8:
            x6, y6 = D.six(c, dp, ix), D.six(c, now, ix)
            w6[1] += 1; w6[0] += int(x6["avg"] > y6["avg"]); dips.append(x6["dip"] - y6["dip"])
    if not sw[1]: return {"n": 0}
    o = {"sharpe_wins": sw, "cagr": [round(float(np.mean(x)), 2) for x in cg], "mdd": [round(float(np.mean(x)), 1) for x in md], "six_wins": w6,
         "dip_diff": round(float(np.mean(dips)), 1) if dips else None}
    o["ok"] = bool(sw[0] * 2 > sw[1] and o["cagr"][0] >= o["cagr"][1] and o["mdd"][0] >= o["mdd"][1] - 3 and w6[1] > 0 and w6[0] * 2 > w6[1]
                   and o["dip_diff"] is not None and o["dip_diff"] >= -2)
    return o


def main():
    os.makedirs("market/lab", exist_ok=True)
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "pick": "thr", "skip": {}, "res": {}}
    rows, PX = {}, {}
    for k, (tks, nm, L) in G.IDX.items():
        try:
            c, src = G.fetch(tks); vol = D.fetch_vol([src])
        except Exception as e: R["skip"][k] = str(e)[:120]; continue
        PX[k] = c; E, _ = K.events(c, vol)
        dd = (c / c.rolling(252, min_periods=120).max() - 1).values
        rows[k] = {"dd": dd, "E": E, "line": L}
    for e in K.EV:
        r = {}
        for seg in ("front", "back"):
            r[seg + "_base"] = strat(rows, PX, e, 20, -0.20, seg)
            if e == "thr":
                for w in (16, 24): r["%s_win%d" % (seg, w)] = strat(rows, PX, e, w, -0.20, seg)
                for th in (-0.16, -0.24): r["%s_dd%d" % (seg, int(-th * 100))] = strat(rows, PX, e, 20, th, seg)
        R["res"][e] = r
    t = R["res"]["thr"]
    R["verdict"] = {"back_all": all(t[x].get("ok") for x in t if x.startswith("back")), "front_all": all(t[x].get("ok") for x in t if x.startswith("front")),
                    "oks": {x: t[x].get("ok") for x in t}}
    json.dump(R, open("market/lab/k1209_floorrob.json", "w"), ensure_ascii=False, indent=1)
    print(json.dumps(R["verdict"], ensure_ascii=False))
    for e, r in R["res"].items(): print(e, {x: (v.get("sharpe_wins"), v.get("cagr"), v.get("mdd"), v.get("six_wins"), v.get("dip_diff")) for x, v in r.items()})


if __name__ == "__main__":
    main()
