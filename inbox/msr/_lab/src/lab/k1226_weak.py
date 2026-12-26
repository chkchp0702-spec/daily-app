"""🚫 12/26 업종 2차 — 「가장 약한 업종 피하기」가 정말 근거가 있나 (사용자 「시장, 업종, 종목 성공 확률 높이기」)
1차(k1226_sec): 센 업종 고르기는 홍콩만 통과. 그런데 가장 약한 업종 3곳은 한국 60%(아무 업종 72%) · 미국 73%(82%) · 중국 59%(68%)로 눈에 띄게 나빴음.
  ※ 이 숫자를 이미 본 뒤에 세운 검증이라 「처음 보는 자료」는 아님 — 그래서 합격선을 더 빡빡하게, 재는 기간 4가지 모두와 앞·뒤 구간에서 같은 방향인지를 봄.
5개 시장 · 5거래일마다 · 약한 정도 재는 기간 4(석 달 · 여섯 달 · 1년 · 셋 평균 순위) × 거르기 2(없음 · 업종 지수 < 200일선인 곳만) · 가장 약한 3곳 · 다음 날 종가부터 126거래일.
  본 것: ① 약한 3곳이 「모든 업종 평균」을 이긴 날 비율(xs) ② 약한 3곳을 뺀 나머지 평균이 오른 비율 vs 전부 평균이 오른 비율 ③ 약한 3곳의 오른 비율.
미리 정한 합격선(결과 보기 전 고정): 날짜 120↑(앞 ~2015·뒤 2016~ 각 40↑) · 약한 3곳이 평균 업종을 이긴 날 42%↓(앞·뒤 각 45%↓) · 평균 차이 앞·뒤 − · 우연 검사 p 0.02↓.
  우연 검사(가짜 자료 시험에서 「아무 업종 뽑기」 방식은 너무 느슨해 무작위 시세도 통과 → 결과 보기 전 12/26 바꿈): 순위표를 1년↑ 떨어진 다른 날 것으로 바꿔 끼워 300번
    — 업종이 몇 달씩 같은 순위에 머무는 성질은 그대로 두고 미래와의 연결만 끊음. 1차의 「센 업종 3곳」(홍콩 통과)도 같은 검사로 다시 봄(top).
  튼튼: 한 시장에서 재는 기간 4가지 중 3가지↑ 통과(거르기 없음 기준). 그때만 앱에 「피할 업종」으로 말함.
한계: 오늘 목록 종목(없어진 회사 빠짐 — 약한 업종일수록 망한 회사가 빠져 실제보다 「덜 나쁘게」 나올 수 있음) · 5일 간격 날짜는 겹침 · 매수·매도 추천 아님. 결과: market/lab/k1226_weak.json
"""
import json, os, sys, datetime as dt
import numpy as np, pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1226_sec as S

SPLIT = S.SPLIT; H = 126; STEP = 5; K = 3; OUT = "market/lab/k1226_weak.json"; st = S.st


def run(key):
    D = S.build(key)
    if D is None:
        return {"err": "지수 자료 없음"}
    X, reg, cal = D["S"], D["reg"], D["cal"]; T = len(cal); dates = [str(x.date()) for x in cal]; G = list(X.columns); sv = X.values; rv = reg.values
    mom = {"r63": (X / X.shift(63) - 1), "r126": (X / X.shift(126) - 1), "r252": (X / X.shift(252) - 1)}
    rk = sum(mom[k].rank(axis=1, pct=True) for k in mom); mom["blend"] = rk.where(mom["r252"].notna())
    below = (X < X.rolling(200, min_periods=150).mean()).values
    smp = [t for t in range(260, T - 1 - H, STEP)]
    fw = np.full((T, len(G)), np.nan)
    for t in smp:
        fw[t] = sv[t + 1 + H] / sv[t + 1] - 1
    ok6 = {t: np.flatnonzero(np.isfinite(fw[t])) for t in smp}; smp = [t for t in smp if len(ok6[t]) >= 6]
    allm = {t: float(np.nanmean(fw[t])) for t in smp}
    out = {"name": D["name"], "n_sec": len(G), "first": dates[260], "last": dates[-1], "n_dates": len(smp), "all": st([allm[t] for t in smp]), "var": {}, "pass": [], "top": {}, "pass_top": []}
    rng = np.random.default_rng(13); span = T - 260

    def pick(mrow, t, side, f):
        ok = np.isfinite(mrow) & np.isfinite(fw[t])
        if ok.sum() < 6:
            return None
        cand = np.flatnonzero(ok & (below[t] if f == "b200" else True))
        if len(cand) < K:
            return None
        o = np.argsort(mrow[cand]); return cand[o[:K]] if side == "bot" else cand[o[-K:]]

    def shift_p(mv, side, real):
        """우연 검사: 순위표를 1년↑ 다른 날 것으로 바꿔 끼움(업종이 몇 달씩 같은 자리에 머무는 성질은 그대로 · 미래와의 연결만 끊음) 300번"""
        hit = tot = 0
        for _ in range(300):
            sh = int(rng.integers(252, span - 252)); ups = []
            for t in smp:
                u = 260 + (t - 260 + sh) % span; p_ = pick(mv[u], t, side, "none")
                if p_ is not None:
                    ups.append(fw[t][p_].mean() - allm[t] > 0)
            if len(ups) >= 120:
                v = 100 * float(np.mean(ups)); tot += 1; hit += int(v <= real if side == "bot" else v >= real)
        return round(hit / tot, 3) if tot >= 100 else None
    for lb in ("r63", "r126", "r252", "blend"):
        mv = mom[lb].values
        for side in ("bot", "top"):
            for f in (("none", "b200") if side == "bot" else ("none",)):
                rows = []
                for t in smp:
                    p_ = pick(mv[t], t, side, f)
                    if p_ is None:
                        continue
                    rest = np.setdiff1d(np.flatnonzero(np.isfinite(mv[t]) & np.isfinite(fw[t])), p_)
                    rows.append((t, float(fw[t][p_].mean()), float(fw[t][p_].mean() - allm[t]), float(fw[t][rest].mean()), allm[t]))
                A = [r for r in rows if dates[r[0]] < SPLIT]; B = [r for r in rows if dates[r[0]] >= SPLIT]
                xs = {"all": st([r[2] for r in rows]), "a": st([r[2] for r in A]), "b": st([r[2] for r in B])}
                tab = {"weak": {"all": st([r[1] for r in rows]), "a": st([r[1] for r in A]), "b": st([r[1] for r in B])}, "xs": xs,
                       "rest": {"all": st([r[3] for r in rows]), "a": st([r[3] for r in A]), "b": st([r[3] for r in B])},
                       "allsec": {"all": st([r[4] for r in rows]), "a": st([r[4] for r in A]), "b": st([r[4] for r in B])}}
                p = shift_p(mv, side, xs["all"]["up"]) if (f == "none" and xs["all"].get("n", 0) >= 120) else None; ok_ = False
                if xs["all"].get("n", 0) >= 120 and xs["a"].get("n", 0) >= 40 and xs["b"].get("n", 0) >= 40:
                    if side == "bot":
                        ok_ = bool(xs["all"]["up"] <= 42 and xs["a"]["up"] <= 45 and xs["b"]["up"] <= 45 and xs["a"]["avg"] < 0 and xs["b"]["avg"] < 0 and (f != "none" or (p is not None and p <= 0.02)))
                    else:
                        ok_ = bool(xs["all"]["up"] >= 60 and xs["a"]["up"] >= 55 and xs["b"]["up"] >= 55 and xs["a"]["avg"] > 0 and xs["b"]["avg"] > 0 and p is not None and p <= 0.02)
                vid = lb + "|" + f
                if side == "bot":
                    if ok_:
                        out["pass"].append(vid)
                    out["var"][vid] = {"tab": tab, "ok": ok_, "p": p}
                else:
                    if ok_:
                        out["pass_top"].append(lb)
                    out["top"][lb] = {"xs": xs, "abs": tab["weak"], "ok": ok_, "p": p}
    out["robust"] = sum(1 for v in out["pass"] if v.endswith("|none")) >= 3; out["robust_top"] = len(out["pass_top"]) >= 3
    t = T - 1; now = {}
    for lb in ("r126", "r252", "blend"):
        mv = mom[lb].values[t]; ok = np.isfinite(mv); order = np.flatnonzero(ok)[np.argsort(mv[ok])]
        now[lb] = [{"g": G[i], "r126": round(100 * float(mom["r126"].values[t][i]), 1), "b200": bool(below[t][i])} for i in order[:3]]
    out["now"] = {"asof": dates[t], "weak": now}
    return out


def main():
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "why": "🚫 가장 약한 업종 피하기 — 약한 3곳이 평균 업종보다 못한 날이 얼마나 되나(사용자 12/26 「확률 높이기」 · 1차에서 눈에 띈 것을 더 빡빡하게 재확인)",
         "how": "5거래일마다 · 다음 날 종가부터 126거래일 · weak = 약한 3곳 · xs = 약한 3곳이 모든 업종 평균을 이긴 날 비율(낮을수록 「피하기」에 근거) · rest = 약한 3곳 뺀 나머지 · a ~2015 / b 2016~",
         "pass_rule": "약한 곳: 날짜 120↑(앞·뒤 40↑) · xs 42%↓(앞·뒤 45%↓) · 평균 차이 앞·뒤 − · 순위표 밀기 우연 검사 p 0.02↓ · 센 곳(top): xs 60%↑(앞·뒤 55%↑) · 차이 + · p 0.02↓ · 튼튼 = 재는 기간 4가지 중 3가지↑",
         "note": "1차 숫자를 본 뒤 세운 검증 · 오늘 목록 종목 · 매도 추천 아님"}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    for key in ("kr", "us", "jp", "cn", "hk"):
        try:
            R[key] = run(key)
        except Exception as e:
            import traceback; traceback.print_exc()
            R[key] = {"err": repr(e)[:300]}
        json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1); print(key, "끝", flush=True)
    for key in ("kr", "us", "jp", "cn", "hk"):
        o = R.get(key) or {}
        if "var" not in o:
            print(key, o.get("err")); continue
        print(key, "약한 곳 합격", o["pass"], "튼튼", o["robust"], "| 센 곳 합격", o["pass_top"], "튼튼", o["robust_top"], {k: (v["xs"]["all"].get("up"), v["p"]) for k, v in o["top"].items()}, "all up", o["all"].get("up"), "지금", [x["g"] for x in o["now"]["weak"]["blend"]])
        for vid, v in o["var"].items():
            x = v["tab"]; print("  ", vid.ljust(11), "n", x["xs"]["all"].get("n"), "weak up", x["weak"]["all"].get("up"), "| xs", x["xs"]["all"].get("up"), x["xs"]["a"].get("up"), x["xs"]["b"].get("up"), "avg", x["xs"]["all"].get("avg"), "| rest", x["rest"]["all"].get("up"), "vs all", x["allsec"]["all"].get("up"), "p", v["p"])


if __name__ == "__main__":
    main()
