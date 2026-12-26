"""🌊 12/26 2회차 — 「시장 흔들림이 작을 때 사면 오를 확률이 높나」 (사용자 「다음 회차도 진행해」)
1회차 점수판(k1226_score)에서 조건 하나씩 봤을 때 「석 달 흔들림 < 1년 가운데값」만 한국 66 vs 52 · 미국 80 vs 68 · 중국 61 vs 51 로 여러 시장에서 같은 방향이었음.
  ※ 석 달(63일) 숫자는 이미 본 것 → 새 증거는 「다른 길이(21일 · 126일)」와 「다른 기준(지난 3년 중 아래 절반)」에서도 같은가, 앞·뒤 구간 모두 그런가.
지수 5곳(코스피 · S&P500 · 상해종합 · 항셍 · 닛케이). 21거래일마다 한 날 · 다음 날 종가부터 126거래일 뒤.
  흔들림 = 하루 등락의 표준편차(21 · 63 · 126일). 조용함 정의 2가지: med = 지난 252일 가운데값보다 작음 · p3y = 지난 756일 값들 중 아래 절반.
  또 지수 200일선 위/아래와 겹쳐 봄(조용 + 위 · 조용 + 아래 · 시끄러움 + 위 · 시끄러움 + 아래).
미리 정한 합격선(결과 보기 전 고정): 조용한 날 40개↑(앞 ~2015·뒤 2016~ 각 12개↑) · 오른 비율 70%↑ · 시끄러운 날보다 8%p↑(앞·뒤 각 5%p↑) · 앞·뒤 평균 + · 우연 검사 p 0.05↓(조용함 줄을 1년↑ 밀어 300번).
  튼튼 = 같은 정의가 지수 5곳 중 3곳↑ 에서 통과. 63일·med 는 이미 본 것이라 그것만 통과하면 채택하지 않음.
한계: 21일 간격이어도 126일 구간은 겹침 · 조용한 때는 원래 오르는 장인 경우가 많아 「200일선 위」와 겹치는 효과일 수 있음(그래서 겹쳐 봄) · 매수 추천 아님. 결과: market/lab/k1226_calm.json
"""
import json, os, sys, signal, datetime as dt
import numpy as np, pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1224_u as U


def _bye(*_):
    print("시간 초과", flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(900)
except Exception:
    pass

SPLIT = U.SPLIT; H = 126; STEP = 21; OUT = "market/lab/k1226_calm.json"
IX = {"kr": ("코스피", "^KS11"), "us": ("S&P500", "^GSPC"), "cn": ("상해종합", "000001.SS"), "hk": ("항셍", "^HSI"), "jp": ("닛케이225", "^N225")}


def st(xs):
    xs = np.array([x for x in xs if x == x], float)
    if len(xs) == 0:
        return {"n": 0}
    return {"n": int(len(xs)), "up": round(100 * float((xs > 0).mean())), "avg": round(100 * float(xs.mean()), 1), "worst": round(100 * float(xs.min()), 1)}


def run(key, px):
    name, tk = IX[key]
    if tk not in px:
        return {"err": "지수 자료 없음"}
    s = px[tk].copy(); s.index = pd.to_datetime(s.index).tz_localize(None) if getattr(s.index, "tz", None) is not None else pd.to_datetime(s.index)
    s = s[~s.index.duplicated()].sort_index(); s = s[s > 0]; rv = s.values; T = len(s); dates = [str(x.date()) for x in s.index]
    r = s.pct_change(); i200 = s.rolling(200, min_periods=150).mean(); a200 = (s > i200).values; ok200 = i200.notna().values
    fw = np.array([(rv[t + 1 + H] / rv[t + 1] - 1) if t + 1 + H < T else np.nan for t in range(T)])
    smp = [t for t in range(800, T, STEP) if fw[t] == fw[t]]; A = [t for t in smp if dates[t] < SPLIT]; B = [t for t in smp if dates[t] >= SPLIT]
    out = {"name": name, "first": dates[800] if T > 800 else None, "last": dates[-1], "base": {"all": st(fw[smp]), "a": st(fw[A]), "b": st(fw[B])}, "var": {}, "pass": []}
    rng = np.random.default_rng(5)
    for w in (21, 63, 126):
        vol = r.rolling(w, min_periods=int(w * 0.7)).std()
        defs = {"med": (vol < vol.rolling(252, min_periods=150).median()), "p3y": (vol.rolling(756, min_periods=500).rank(pct=True) <= 0.5)}
        for dn, c in defs.items():
            valid = (vol.rolling(252 if dn == "med" else 756, min_periods=150 if dn == "med" else 500).count() > 0).values
            cv = c.values.astype(bool)
            def cut(S, on):
                return [t for t in S if valid[t] and cv[t] == on]
            tab = {nm: {"on": st(fw[cut(S, True)]), "off": st(fw[cut(S, False)])} for nm, S in (("all", smp), ("a", A), ("b", B))}
            x = tab; p = None; ok = False; why = "표본 부족"
            real = x["all"]["on"].get("up")
            if real is not None and x["all"]["on"]["n"] >= 20:
                hit = tot = 0
                for _ in range(300):
                    sh = int(rng.integers(252, T - 252)); cs = np.roll(cv, sh); v = fw[[t for t in smp if valid[t] and cs[t]]]
                    if len(v) >= 20:
                        tot += 1; hit += int(round(100 * float((v > 0).mean())) >= real)
                p = round(hit / tot, 3) if tot >= 100 else None
            if x["all"]["on"].get("n", 0) >= 40 and x["a"]["on"].get("n", 0) >= 12 and x["b"]["on"].get("n", 0) >= 12 and x["a"]["off"].get("n", 0) >= 5 and x["b"]["off"].get("n", 0) >= 5:
                ok = bool(x["all"]["on"]["up"] >= 70 and x["all"]["on"]["up"] - x["all"]["off"]["up"] >= 8 and x["a"]["on"]["up"] - x["a"]["off"]["up"] >= 5 and x["b"]["on"]["up"] - x["b"]["off"]["up"] >= 5
                          and x["a"]["on"]["avg"] > 0 and x["b"]["on"]["avg"] > 0 and p is not None and p <= 0.05)
                why = "합격" if ok else "기준 미달"
            # 200일선과 겹쳐 보기
            q = {}
            for nm, on, up in (("calm_up", True, True), ("calm_dn", True, False), ("loud_up", False, True), ("loud_dn", False, False)):
                q[nm] = st(fw[[t for t in smp if valid[t] and ok200[t] and cv[t] == on and a200[t] == up]])
            vid = "%d|%s" % (w, dn)
            if ok:
                out["pass"].append(vid)
            out["var"][vid] = {"tab": tab, "ok": ok, "why": why, "p": p, "x200": q, "now": bool(cv[-1]) if valid[-1] else None}
    out["now"] = {"asof": dates[-1], "a200": bool(a200[-1])}
    return out


def main():
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "why": "🌊 시장 흔들림이 작을 때 6개월 뒤 오른 비율(사용자 12/26 「다음 회차도 진행해」)",
         "how": "21거래일마다 · 다음 날 종가부터 126거래일 · on = 조용한 날 · off = 시끄러운 날 · 정의 = 흔들림 길이(21·63·126일)|기준(med 1년 가운데값 아래 · p3y 3년 중 아래 절반) · a ~2015 / b 2016~",
         "pass_rule": "조용한 날 40↑(앞·뒤 12↑) · 오른 비율 70%↑ · 시끄러운 날보다 8%p↑(앞·뒤 5%p↑) · 평균 + · 우연 검사 p 0.05↓ · 튼튼 = 같은 정의가 5곳 중 3곳↑", "note": "63|med 는 1회차에서 이미 본 숫자 · 매수 추천 아님"}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    px = U.dl2([v[1] for v in IX.values()], "1995-01-01")["Close"]
    for key in IX:
        try:
            R[key] = run(key, px)
        except Exception as e:
            import traceback; traceback.print_exc(); R[key] = {"err": repr(e)[:300]}
    cnt = {}
    for key in IX:
        for v in (R[key].get("pass") or []):
            cnt[v] = cnt.get(v, 0) + 1
    R["robust"] = sorted(v for v, n in cnt.items() if n >= 3 and v != "63|med"); R["count"] = cnt
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1)
    print("튼튼", R["robust"], cnt)
    for key in IX:
        o = R[key]
        if "var" not in o:
            print(key, o.get("err")); continue
        print(key, o["first"], "base", o["base"]["all"].get("up"), "합격", o["pass"])
        for vid, v in o["var"].items():
            x = v["tab"]; print("  ", vid.ljust(8), "on", x["all"]["on"].get("n"), x["all"]["on"].get("up"), "off", x["all"]["off"].get("up"), "| a", x["a"]["on"].get("up"), x["a"]["off"].get("up"), "| b", x["b"]["on"].get("up"), x["b"]["off"].get("up"), "p", v["p"],
                               "| 200:", {k: (q.get("n"), q.get("up")) for k, q in v["x200"].items()}, "지금", v["now"])


if __name__ == "__main__":
    main()
