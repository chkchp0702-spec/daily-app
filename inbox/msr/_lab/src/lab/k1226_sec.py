"""🏭 12/26 사용자 「시장, 업종, 종목 성공 확률 높이기 · 시작해」 — ② 업종
종목 하나는 6개 시장 모두 70% 미달(12/23~24) · 종목 묶음은 장 상태가 좋을 때 72~83%. 아직 안 본 것 = 「업종 통째」.
시장 5곳(한국 26업종 · 미국 39묶음 · 일본·중국 본토·홍콩 각 11업종)에서 업종 지수(그 업종 종목 하루 등락의 평균)를 만들고,
  5거래일마다 「센 업종」을 골라 다음 날 종가부터 63·126거래일 뒤 ① 오른 비율(절대) ② 지수를 이긴 비율(상대)을 봄. 비용 0.3% 뺌.
고르는 법 24가지 = 센 정도 재는 기간 4(석 달 · 여섯 달 · 1년 · 셋 평균 순위) × 거르기 3(없음 · 업종 지수>200일선 · 업종 종목 60%↑ 가 50일선 위) × 개수 2(1등 · 상위 3)
견줄 것(base) = 모든 업종 평균. 장 상태(지수 200일선·50일선 위/아래 4가지)별로도 나눔.
미리 정한 합격선(결과 보기 전 고정) — 126일 기준:
  절대: 날짜 120개↑(앞 ~2015·뒤 2016~ 각각 40개↑) · 오른 비율 70%↑(앞·뒤 65%↑) · 모든 업종 평균보다 8%p↑ · 지수 이긴 비율 앞·뒤 55%↑ · 앞·뒤 평균 +
  상대: 날짜 120개↑(앞·뒤 40개↑) · 「모든 업종 평균」을 이긴 비율 60%↑(앞·뒤 55%↑) · 그 차이 평균 앞·뒤 + · 우연 검사 p 0.01↓
        (지수 대신 모든 업종 평균과 견줌 — 오늘 살아남은 종목 묶음은 아무 업종이나 지수를 이기는 것처럼 나와서. 가짜 자료 시험에서 드러나 결과 보기 전 12/26 고침)
  둘 다: 우연 검사 p 0.05↓ — 같은 날 업종을 아무렇게나 골랐을 때(200번)보다 좋아야 함(결과 보기 전 12/26 추가).
  24가지 × 5개 시장을 보므로 「같은 방법이 두 시장 이상」 또는 「한 시장에서 이웃 방법 3개 이상」 넘을 때만 튼튼.
한계: 업종 지수를 오늘 목록 종목으로 만듦(없어진 회사 빠짐 → 실제보다 좋게 나옴) · 일본·중국은 업종당 종목 3~15개로 얇음 · 5일 간격 날짜는 서로 겹침 · 매수 추천 아님.
결과: market/lab/k1226_sec.json
"""
import json, os, sys, signal, datetime as dt
import numpy as np, pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1224_u as U
import k1222_trend as K


def _bye(*_):
    print("시간 초과 — 스스로 끝냄", flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1350)
except Exception:
    pass

SEC3 = {"JP": {"유틸리티": ["9513.T", "9501.T", "9504.T", "9503.T", "9532.T", "9531.T"], "소재": ["5401.T", "5713.T", "5411.T", "4063.T", "4612.T", "4004.T"], "산업재": ["6503.T", "6504.T", "6506.T", "7011.T", "6954.T", "6301.T", "6501.T", "8058.T", "8001.T", "9020.T", "9022.T", "9101.T", "6367.T", "1802.T", "1812.T"], "경기소비재": ["7936.T", "3402.T", "8050.T", "9983.T", "3382.T", "4689.T", "4661.T", "7832.T", "7550.T", "7203.T", "7267.T", "5108.T"], "통신·미디어": ["9984.T", "9432.T", "9434.T", "9602.T", "4324.T", "9401.T", "6098.T", "7974.T", "9766.T"], "IT·기술": ["6758.T", "6861.T", "6981.T", "6702.T", "6701.T", "4307.T", "6857.T", "8035.T", "6146.T"], "금융": ["8306.T", "8316.T", "8411.T", "8591.T", "8604.T", "8601.T", "8766.T", "8725.T", "8750.T"], "부동산": ["8802.T", "8801.T", "8830.T"], "헬스케어": ["7741.T", "4543.T", "7733.T", "4519.T", "4502.T", "4578.T"], "필수소비재": ["2914.T", "2802.T", "4452.T"], "에너지": ["1605.T", "5020.T", "5019.T"]}, "CN": {"경기소비재": ["002594.SZ", "000338.SZ", "600660.SS", "301526.SZ", "600415.SS", "601233.SS", "000333.SZ", "000651.SZ", "600690.SS"], "산업재": ["600031.SS", "002050.SZ", "601100.SS", "300750.SZ", "600406.SS", "300274.SZ", "601816.SS", "002352.SZ", "600018.SS", "601668.SS", "600176.SS", "601390.SS", "600150.SS", "600760.SS", "600893.SS"], "IT·기술": ["688111.SS", "002230.SZ", "300442.SZ", "601138.SS", "300308.SZ", "688041.SS", "688825.SS", "688981.SS", "688256.SS"], "헬스케어": ["688235.SS", "300759.SZ", "002653.SZ", "603259.SS", "300760.SZ", "688271.SS", "600276.SS", "688506.SS", "000538.SZ"], "통신·미디어": ["002027.SZ", "300413.SZ", "300058.SZ", "002602.SZ", "300418.SZ", "002558.SZ", "600941.SS", "601728.SS", "601698.SS"], "소재": ["601899.SS", "600489.SS", "600988.SS", "600309.SS", "600989.SS", "000792.SZ", "603993.SS", "002379.SZ", "601600.SS"], "유틸리티": ["003816.SZ", "601985.SS", "600011.SS", "600900.SS", "600025.SS", "600930.SS"], "금융": ["600030.SS", "300059.SZ", "601211.SS", "601939.SS", "601398.SS", "601988.SS", "601628.SS", "601319.SS", "601601.SS"], "부동산": ["001979.SZ", "600048.SS", "600895.SS"], "필수소비재": ["000858.SZ", "002714.SZ", "600887.SS"], "에너지": ["601857.SS", "600938.SS", "601088.SS"]}, "HK": {"IT·기술": ["2513.HK", "9660.HK", "0100.HK", "2590.HK", "2723.HK", "1810.HK", "3308.HK", "2475.HK", "9856.HK", "1688.HK", "0981.HK", "6809.HK", "3986.HK", "2249.HK", "3661.HK", "1347.HK"], "산업재": ["0669.HK", "6031.HK", "3808.HK", "9880.HK", "2050.HK", "0470.HK", "0019.HK", "0267.HK", "0001.HK", "1593.HK", "0327.HK", "1890.HK", "0914.HK", "0390.HK", "1186.HK", "0743.HK", "1489.HK", "2515.HK", "1919.HK", "0066.HK", "1766.HK", "0177.HK", "2618.HK", "0293.HK", "3750.HK", "6656.HK", "1729.HK", "2692.HK", "6960.HK", "2357.HK", "6935.HK", "0317.HK", "2866.HK", "2507.HK"], "헬스케어": ["2359.HK", "2268.HK", "1099.HK", "6127.HK", "1302.HK", "2506.HK", "6160.HK", "2269.HK", "1801.HK", "1548.HK", "3759.HK", "1276.HK", "3692.HK", "6618.HK", "6887.HK", "0241.HK", "0512.HK"], "경기소비재": ["1211.HK", "2338.HK", "3606.HK", "2525.HK", "0425.HK", "2333.HK", "2020.HK", "9961.HK", "9992.HK", "3774.HK", "8279.HK", "2255.HK", "1929.HK", "1913.HK", "1440.HK", "2585.HK", "2199.HK", "2232.HK", "9988.HK", "6288.HK", "0300.HK", "2580.HK", "3709.HK"], "금융": ["1398.HK", "0939.HK", "1288.HK", "1658.HK", "3988.HK", "2318.HK", "1299.HK", "2628.HK", "2378.HK", "1339.HK", "0388.HK", "6030.HK", "2611.HK", "0863.HK", "6886.HK", "0373.HK"], "유틸리티": ["0002.HK", "1038.HK", "1816.HK", "0836.HK", "0916.HK", "1735.HK", "0968.HK", "2655.HK"], "소재": ["1772.HK", "9696.HK", "9607.HK", "2689.HK", "2314.HK", "1866.HK", "2899.HK", "2259.HK", "1787.HK", "1818.HK", "2099.HK", "0340.HK", "3993.HK", "1378.HK", "2600.HK", "2245.HK", "1208.HK", "0358.HK"], "통신·미디어": ["0941.HK", "0728.HK", "0762.HK", "1310.HK", "0008.HK", "0700.HK", "9999.HK", "9888.HK", "1024.HK", "0772.HK", "2076.HK", "0136.HK", "1566.HK", "1860.HK", "1762.HK", "2383.HK", "0391.HK"], "부동산": ["0016.HK", "1109.HK", "1113.HK", "0017.HK", "0004.HK", "0041.HK"], "에너지": ["0857.HK", "0883.HK", "1088.HK", "1164.HK", "1138.HK"], "필수소비재": ["9633.HK", "2714.HK", "3288.HK", "6993.HK", "0288.HK", "1876.HK"]}}
SPLIT = U.SPLIT; FEE = U.FEE; HS = (63, 126); STEP = 5; OUT = "market/lab/k1226_sec.json"
MK = {"kr": ("🇰🇷 한국", {k: v for k, v in K.KR.items() if k != "기타"}, "^KS11"), "us": ("🇺🇸 미국", K.US, "^GSPC"),
      "jp": ("🇯🇵 일본", SEC3["JP"], "^N225"), "cn": ("🇨🇳 중국 본토", SEC3["CN"], "000001.SS"), "hk": ("🇭🇰 홍콩", SEC3["HK"], "^HSI")}
LB = {"r63": "석 달", "r126": "여섯 달", "r252": "1년", "blend": "석 달·여섯 달·1년 순위 평균"}
FL = {"none": "거르기 없음", "a200": "업종 지수 > 200일선", "br": "업종 종목 60%↑ 가 50일선 위"}
SN = {"m2": "지수 > 200일선·50일선", "m1": "지수 > 200일선 · < 50일선", "m4": "지수 < 200일선 · > 50일선", "m5": "지수 < 200일선·50일선"}


def st(xs):
    xs = np.array([x for x in xs if x == x], float)
    if len(xs) == 0:
        return {"n": 0}
    return {"n": int(len(xs)), "up": round(100 * float((xs > 0).mean())), "avg": round(100 * float(xs.mean()), 1), "med": round(100 * float(np.median(xs)), 1),
            "bad10": round(100 * float(np.percentile(xs, 10)), 1)}


def build(key):
    name, GR, reg = MK[key]
    tks = sorted({t for v in GR.values() for t in v})
    px = U.dl2(tks + [reg], "2004-01-01")["Close"]
    if reg not in px:
        return None
    cal = pd.to_datetime(px[reg].index); cal = cal.tz_localize(None) if getattr(cal, "tz", None) is not None else cal
    C = K.frame({t: px[t] for t in tks if t in px}, cal); I = K.frame({reg: px[reg]}, cal)[reg]
    ret = C.pct_change(fill_method=None).clip(-0.5, 0.5); ma50 = C.rolling(50, min_periods=40).mean()
    S, BR = {}, {}
    for g, v in GR.items():
        v = [t for t in v if t in C.columns]
        if len(v) < 2:
            continue
        r = ret[v]; cnt = r.notna().sum(axis=1); need = 2 if len(v) <= 4 else 3
        m = r.mean(axis=1).where(cnt >= need)
        first = m.first_valid_index()
        if first is None:
            continue
        idx = (1 + m.fillna(0)).cumprod(); idx[m.index < first] = np.nan
        S[g] = idx
        ab = (C[v] > ma50[v]).sum(axis=1) / ma50[v].notna().sum(axis=1).replace(0, np.nan)
        BR[g] = ab.where(ma50[v].notna().sum(axis=1) >= need)
    return {"name": name, "cal": cal, "S": pd.DataFrame(S), "BR": pd.DataFrame(BR), "reg": I, "n_stock": int(C.shape[1])}


def run(key):
    D = build(key)
    if D is None:
        return {"err": "지수 자료 없음"}
    S, BR, reg, cal = D["S"], D["BR"], D["reg"], D["cal"]; T = len(cal); dates = [str(x.date()) for x in cal]; G = list(S.columns); sv = S.values; rv = reg.values
    mom = {"r63": (S / S.shift(63) - 1), "r126": (S / S.shift(126) - 1), "r252": (S / S.shift(252) - 1)}
    rk = sum(mom[k].rank(axis=1, pct=True) for k in mom); rk = rk.where(mom["r252"].notna()); mom["blend"] = rk
    s200 = S.rolling(200, min_periods=150).mean(); fl = {"none": np.ones(S.shape, bool), "a200": (S > s200).values, "br": (BR.reindex(columns=G) >= 0.6).values}
    i50 = reg.rolling(50, min_periods=40).mean().values; i200 = reg.rolling(200, min_periods=150).mean().values

    def state(t):
        if i200[t] != i200[t] or i50[t] != i50[t] or rv[t] != rv[t]:
            return None
        a2, a5 = rv[t] > i200[t], rv[t] > i50[t]
        return "m2" if a2 and a5 else ("m1" if a2 else ("m4" if a5 else "m5"))
    smp = [t for t in range(260, T - 1, STEP)]
    fwS = {h: np.full((T, len(G)), np.nan) for h in HS}; fwI = {h: np.full(T, np.nan) for h in HS}
    for h in HS:
        for t in smp:
            if t + 1 + h < T:
                fwS[h][t] = sv[t + 1 + h] / sv[t + 1] - 1 - FEE
                if rv[t + 1] > 0:
                    fwI[h][t] = rv[t + 1 + h] / rv[t + 1] - 1
    out = {"name": D["name"], "n_sec": len(G), "n_stock": D["n_stock"], "first": dates[260] if T > 260 else None, "last": dates[-1], "var": {}, "pass_abs": [], "pass_rel": []}
    # base = 모든 업종 평균
    base = {}
    for h in HS:
        rows = [(t, np.nanmean(fwS[h][t])) for t in smp if np.isfinite(fwS[h][t]).sum() >= 6 and fwI[h][t] == fwI[h][t]]
        base[h] = {"all": st([x for _, x in rows]), "a": st([x for t, x in rows if dates[t] < SPLIT]), "b": st([x for t, x in rows if dates[t] >= SPLIT]),
                   "rel": st([x - fwI[h][t] for t, x in rows]), "idx": st([fwI[h][t] for t, _ in rows]),
                   "by": {s: {"abs": st([x for t, x in rows if state(t) == s]), "idx": st([fwI[h][t] for t, _ in rows if state(t) == s])} for s in SN}}
    out["base"] = base
    allm = {h: np.array([np.nanmean(fwS[h][t]) if np.isfinite(fwS[h][t]).sum() >= 6 else np.nan for t in range(T)]) for h in HS}
    # 우연 검사: 같은 날 업종을 아무렇게나 k개 골랐을 때(200번)의 오른 비율·지수 이긴 비율 분포
    rng = np.random.default_rng(11); PL = {}
    for k in (1, 3):
        ua, ur = [], []
        val = [(t, np.flatnonzero(np.isfinite(fwS[126][t]))) for t in smp if fwI[126][t] == fwI[126][t]]
        val = [(t, v) for t, v in val if len(v) >= 6]
        for _ in range(200):
            xs = np.array([fwS[126][t][rng.choice(v, k, replace=False)].mean() for t, v in val]); ii = np.array([fwI[126][t] for t, _ in val])
            am = np.array([allm[126][t] for t, _ in val])
            ua.append(100 * float((xs > 0).mean())); ur.append(100 * float((xs - am > 0).mean()))
        PL[k] = (np.array(ua), np.array(ur))
    out["placebo"] = {str(k): {"abs_med": round(float(np.median(PL[k][0]))), "abs_95": round(float(np.percentile(PL[k][0], 95))), "rel_med": round(float(np.median(PL[k][1]))), "rel_95": round(float(np.percentile(PL[k][1], 95)))} for k in PL}
    for lb in LB:
        mv = mom[lb].values
        for f in FL:
            fv = fl[f]
            for k in (1, 3):
                vid = "%s|%s|%d" % (lb, f, k); res = {h: [] for h in HS}; bot = {h: [] for h in HS}
                for t in smp:
                    ok = np.isfinite(mv[t]) & np.isfinite(sv[t])
                    if ok.sum() < 6:
                        continue
                    cand = np.flatnonzero(ok & fv[t])
                    if len(cand) < k:
                        continue
                    top = cand[np.argsort(-mv[t][cand])[:k]]
                    allv = np.flatnonzero(ok); low = allv[np.argsort(mv[t][allv])[:k]]
                    for h in HS:
                        x = fwS[h][t][top]
                        if np.isfinite(x).all() and fwI[h][t] == fwI[h][t]:
                            res[h].append((t, float(x.mean()), float(x.mean() - fwI[h][t]), float(x.mean() - allm[h][t])))
                            y = fwS[h][t][low]
                            if np.isfinite(y).all():
                                bot[h].append(float(y.mean()))
                tab = {}
                for h in HS:
                    r = res[h]; A = [x for x in r if dates[x[0]] < SPLIT]; B = [x for x in r if dates[x[0]] >= SPLIT]
                    tab[h] = {"abs": {"all": st([x[1] for x in r]), "a": st([x[1] for x in A]), "b": st([x[1] for x in B])},
                              "rel": {"all": st([x[2] for x in r]), "a": st([x[2] for x in A]), "b": st([x[2] for x in B])},
                              "xs": {"all": st([x[3] for x in r]), "a": st([x[3] for x in A]), "b": st([x[3] for x in B])},
                              "bot": st(bot[h]),
                              "by": {s: {"abs": st([x[1] for x in r if state(x[0]) == s]), "rel": st([x[2] for x in r if state(x[0]) == s]), "xs": st([x[3] for x in r if state(x[0]) == s])} for s in SN}}
                x = tab[126]; ab, rl, xs_ = x["abs"], x["rel"], x["xs"]; oka = okr = False
                if ab["all"].get("n", 0) >= 120 and ab["a"].get("n", 0) >= 40 and ab["b"].get("n", 0) >= 40:
                    oka = bool(ab["all"]["up"] >= 70 and ab["a"]["up"] >= 65 and ab["b"]["up"] >= 65 and ab["all"]["up"] - base[126]["all"]["up"] >= 8
                               and rl["a"]["up"] >= 55 and rl["b"]["up"] >= 55 and ab["a"]["avg"] > 0 and ab["b"]["avg"] > 0)
                    okr = bool(xs_["all"]["up"] >= 60 and xs_["a"]["up"] >= 55 and xs_["b"]["up"] >= 55 and xs_["a"]["avg"] > 0 and xs_["b"]["avg"] > 0)
                pa = round(float((PL[k][0] >= (ab["all"].get("up") or 0)).mean()), 3); pr = round(float((PL[k][1] >= (xs_["all"].get("up") or 0)).mean()), 3)
                oka = oka and pa <= 0.05; okr = okr and pr <= 0.01
                if oka:
                    out["pass_abs"].append(vid)
                if okr:
                    out["pass_rel"].append(vid)
                out["var"][vid] = {"tab": tab, "ok_abs": oka, "ok_rel": okr, "p_abs": pa, "p_rel": pr}
    # 지금
    t = T - 1; mv = mom["blend"].values[t]; ok = np.isfinite(mv)
    order = [int(i) for i in np.argsort(-np.where(ok, mv, -9))[:int(ok.sum())]]
    out["now"] = {"asof": dates[t], "state": state(t),
                  "top": [{"g": G[i], "r63": round(100 * float(mom["r63"].values[t][i]), 1), "r126": round(100 * float(mom["r126"].values[t][i]), 1), "a200": bool(fl["a200"][t][i]), "br": bool(fl["br"][t][i])} for i in order[:5]],
                  "bot": [G[i] for i in order[-3:]]}
    return out


def main():
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "why": "🏭 업종 통째 — 센 업종을 사면 6개월 뒤 오를 확률·지수를 이길 확률(사용자 12/26 「시장, 업종, 종목 성공 확률 높이기」)",
         "how": "업종 지수 = 그 업종 종목 하루 등락 평균 · 5거래일마다 · 다음 날 종가부터 63·126거래일 뒤 · 비용 0.3% · abs = 오른 비율 · rel = 지수 이긴 비율 · xs = 모든 업종 평균을 이긴 비율 · bot = 가장 약한 업종 · by = 장 상태별",
         "lb": LB, "fl": FL, "sn": SN, "pass_abs": "날짜 120↑(앞·뒤 40↑) · 오른 비율 70%↑(앞·뒤 65%↑) · 모든 업종 평균보다 8%p↑ · 지수 이긴 비율 앞·뒤 55%↑ · 평균 +",
         "pass_rel": "날짜 120↑(앞·뒤 40↑) · 모든 업종 평균을 이긴 비율 60%↑(앞·뒤 55%↑) · 차이 평균 앞·뒤 + · 우연 검사 p 0.01↓", "note": "120칸을 보므로 우연히 넘는 칸이 섞임 · 오늘 목록 종목이라 실제보다 좋게 나옴 · 매수 추천 아님"}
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
        b = o["base"][126]
        print(key, "업종", o["n_sec"], "base abs", b["all"].get("up"), "rel", b["rel"].get("up"), "| 절대 합격", o["pass_abs"], "| 상대 합격", o["pass_rel"], "| 지금", o["now"]["state"], [x["g"] for x in o["now"]["top"][:3]])
        best = sorted(o["var"].items(), key=lambda kv: -(kv[1]["tab"][126]["abs"]["all"].get("up") or 0))[:4]
        for vid, v in best:
            x = v["tab"][126]; print("  ", vid, x["abs"]["all"].get("n"), "abs", x["abs"]["all"].get("up"), x["abs"]["a"].get("up"), x["abs"]["b"].get("up"), "rel", x["rel"]["all"].get("up"), "xs", x["xs"]["all"].get("up"), x["xs"]["a"].get("up"), x["xs"]["b"].get("up"), "p", v["p_abs"], v["p_rel"], "avg", x["abs"]["all"].get("avg"))


if __name__ == "__main__":
    main()
