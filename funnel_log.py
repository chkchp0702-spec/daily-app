"""🧺 새 돈이면 장바구니 그림자 채점 (🧊 12/16 냉정 분석 11차 ① · ② — 사용자 「다 진행」)
   매일 그날 판정(say.json)대로 「🔻 새 돈이면」 배분을 적어 두고, 다음 기록 날까지 지수 등락으로 채점한다. 돈·AI·인터넷 안 씀.
   · 장바구니(규칙)   = 주식을 담는 시장에 똑같이 나눔 × 그 시장 주식 몫, 나머지는 현금(이자 0으로 어림) — 앱 pb1207.js funnelHtml 과 같은 셈
   · 견줄 것 ①       = 13곳 똑같이 그냥 보유(나스닥100은 미국 한 묶음이라 빼고 12곳)
   · 견줄 것 ②       = 담는 시장에 똑같이 · 전부 주식(주식 몫 안 곱함)
   · 종목 단계 그림자 = 그날 「센 업종에서 외국인·기관이 함께 산 종목」(앱 ③ 🧲 과 같은 기준)을 값과 함께 적고, 20거래일 뒤 같은 날 코스피·코스닥 등락과 비교
   읽는 것: archive/mb/market/say.json(판정 원본 사본) · archive/x/pb_today.json(지수 종가) · archive/x/flow_kr.json · archive/mb/market/sectors.json
   쓰는 것: archive/x/funnel_log.json   (pbtoday.yml 이 pb_today.py 뒤에 돌림)
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "archive/x/funnel_log.json")
ALL = ["kospi", "kosdaq", "sp500", "nikkei", "shanghai", "shenzhen", "star50", "chinext", "hsi", "hscei", "hstech", "sox"]


def rd(p):
    try:
        with open(os.path.join(ROOT, p), encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


def alloc(shares):
    held = [k for k in ALL if (shares.get(k) or 0) > 0]
    if not held:
        return {}, 100.0
    a = {k: round(100.0 / len(held) * shares[k] / 100.0, 3) for k in held}
    return a, round(100.0 - sum(a.values()), 3)


def picks(flow, sec, shares):
    """앱 ③ 🧲 과 같은 기준: 한국 20일 센 업종 6곳(5일 +) 안 · 담는 시장 · 외국인·기관 5일 모두 순매수 · 20일 +"""
    try:
        from subsec import kr_sec_list, kr_sec_of   # 🔋 12/17 앱과 같은 업종 목록(2차전지 분리)
        top = [x["name"] for x in sorted([x for x in kr_sec_list(flow, sec["compass"]["KR"]["sectors"]) if (x.get("r5") or 0) > 0], key=lambda x: -x["r20"])[:6]]
        on = {"P": (shares.get("kospi") or 0) > 0, "Q": (shares.get("kosdaq") or 0) > 0}
        c = [s for s in flow["stocks"] if kr_sec_of(s["c"], s.get("sec")) in top and on.get(s.get("m")) and (s.get("f5") or 0) > 0 and (s.get("i5") or 0) > 0 and (s.get("r20") or 0) > 0 and s.get("px")]
        c.sort(key=lambda s: -(s["f5"] + s["i5"]))
        return [{"c": s["c"], "n": s["n"], "m": s["m"], "px": s["px"], "sec": kr_sec_of(s["c"], s["sec"])} for s in c[:3]]
    except Exception:
        return []


def picks_hi(flow, sec, shares):
    """🔝 12/20 앱 ③ 「센 업종에서 1년 고점 근처」와 같은 기준: 한국 20일 센 업종 6곳(5일 +) 안 · 담는 시장 · 20일 + · 지수 20일보다 셈 · 1년 고점 5% 안 · 20일 많이 오른 순 3개"""
    try:
        from subsec import kr_sec_list, kr_sec_of
        top = [x["name"] for x in sorted([x for x in kr_sec_list(flow, sec["compass"]["KR"]["sectors"]) if (x.get("r5") or 0) > 0], key=lambda x: -x["r20"])[:6]]
        on = {"P": (shares.get("kospi") or 0) > 0, "Q": (shares.get("kosdaq") or 0) > 0}
        ix = flow.get("ix20") or {}
        c = [s for s in flow["stocks"] if s.get("hd") is not None and s["hd"] >= -5 and kr_sec_of(s["c"], s.get("sec")) in top and on.get(s.get("m"))
             and (s.get("r20") or 0) > 0 and (ix.get(s["m"]) is None or s["r20"] > ix[s["m"]]) and s.get("px")]
        c.sort(key=lambda s: -s["r20"])
        return [{"c": s["c"], "n": s["n"], "m": s["m"], "px": s["px"], "sec": kr_sec_of(s["c"], s["sec"]), "hd": s["hd"]} for s in c[:3]]
    except Exception:
        return []


def us_r20(sec, whale):
    """미국 종목 20일 등락 한 장: 업종·테마 대표 종목(sectors.json members) + 큰손 점수 목록"""
    m = {}
    try:
        for x in (sec or {}).get("rows", []):
            for y in ((x.get("members") or {}).get("us") or []):
                if y.get("r20") is not None:
                    m[y["t"]] = y["r20"]
        for x in (whale or {}).get("rank", []):
            if x.get("r20") is not None:
                m.setdefault(x["s"], x["r20"])
    except Exception:
        pass
    return m


def picks_us(sec, whale, shares):
    """앱 ③ 🇺🇸 과 같은 기준(12/16): 미국을 담는 날만 · ② 에 보이는 센 섹터 2 + 테마 2 의 대표 종목 중 20일 + 이고 S&P500 보다 센 3개 + 큰손 점수 순 같은 조건 3개"""
    try:
        if not (shares.get("sp500") or 0) > 0:
            return []
        spy = (sec.get("spy") or {}).get("r20") or 0
        R, rk = sec.get("rows") or [], sec.get("sectors_rank") or []
        src = sorted([x for x in R if x.get("sym") in rk and x.get("above50") and x.get("r20") is not None], key=lambda x: -x["r20"])[:2]
        src += sorted([x for x in R if x.get("kind") == "테마" and x.get("above50") and x.get("r20") is not None and x.get("rs20") is not None], key=lambda x: -x["rs20"])[:2]
        seen, a = set(), []
        for x in src:
            for m in ((x.get("members") or {}).get("us") or []):
                if m.get("r20") is None or m["r20"] <= 0 or m["r20"] <= spy or m["t"] in seen:
                    continue
                seen.add(m["t"])
                a.append({"t": m["t"], "r20": m["r20"], "k": "sec"})
        a = sorted(a, key=lambda x: -x["r20"])[:3]
        ina = {x["t"] for x in a}
        b = [{"t": x["s"], "r20": x["r20"], "k": "whale"} for x in (whale or {}).get("rank", []) if x.get("r20") is not None and x["r20"] > 0 and x["r20"] > spy and x["s"] not in ina][:3]
        return a + b
    except Exception:
        return []


def main():
    say = rd("archive/mb/market/say.json")
    pb = rd("archive/x/pb_today.json")
    if not say or not say.get("shares") or not say.get("asof") or not pb or not pb.get("hist"):
        print("funnel_log: 판정·종가 자료 없음 — 건너뜀")
        return 0
    day = say["asof"]
    sh = say["shares"]
    px = {}
    for k in ALL:
        h = pb["hist"].get(k) or {}
        d, c = h.get("d") or [], h.get("c") or []
        if d and c:
            px[k] = {"d": d[-1], "c": c[-1]}
    log = rd("archive/x/funnel_log.json") or {"v": 1, "days": {}}
    a, cash = alloc(sh)
    flow, sec = rd("archive/x/flow_kr.json"), rd("archive/mb/market/sectors.json")
    ent = {"shares": {k: sh.get(k) for k in ALL}, "alloc": a, "cash": cash, "px": px}
    pk = picks(flow, sec, sh) if flow and sec else []
    if pk:
        ent["picks"] = pk
        ent["kr"] = {k: px[k]["c"] for k in ("kospi", "kosdaq") if k in px}
    ph = picks_hi(flow, sec, sh) if flow and sec else []
    if ph:
        ent["picks_hi"] = ph
    whale = rd("archive/x/whale_pick.json")
    pu = picks_us(sec, whale, sh) if sec else []
    if pu:
        ent["picks_us"] = pu
    old = log["days"].get(day)
    if old and old.get("picks_us"):
        ent["picks_us"] = old["picks_us"]
    if old and old.get("picks_hi"):
        ent["picks_hi"] = old["picks_hi"]
    if old and old.get("picks"):   # 그날 처음 고른 종목을 그대로 둠(장중에 바뀌지 않게)
        ent["picks"], ent["kr"] = old["picks"], old.get("kr", {})
    log["days"][day] = ent

    # 채점: 기록 날 사이 지수 등락(쉬는 시장은 0)
    ds = sorted(log["days"])
    v = {"rule": 100.0, "all": 100.0, "full": 100.0}
    curve = []
    for i in range(1, len(ds)):
        p0, p1 = log["days"][ds[i - 1]], log["days"][ds[i]]

        def r(k):
            try:
                return p1["px"][k]["c"] / p0["px"][k]["c"] - 1
            except Exception:
                return 0.0
        al = p0.get("alloc") or {}
        v["rule"] *= 1 + sum(w / 100.0 * r(k) for k, w in al.items())
        v["all"] *= 1 + sum(r(k) for k in ALL) / len(ALL)
        held = list(al)
        v["full"] *= 1 + (sum(r(k) for k in held) / len(held) if held else 0.0)
        curve.append({"d": ds[i], "rule": round(v["rule"], 3), "all": round(v["all"], 3), "full": round(v["full"], 3)})
    # 종목 단계 그림자: 20번째 뒤 기록 날의 값으로
    stock = {"n": 0, "win": 0, "ex": []}
    last_px = {s["c"]: s["px"] for s in (flow or {}).get("stocks", []) if s.get("px")}
    for i, d0 in enumerate(ds):
        e0 = log["days"][d0]
        if not e0.get("picks") or i + 20 >= len(ds):
            continue
        e1 = log["days"][ds[i + 20]]
        for s in e0["picks"]:
            p1 = (e1.get("pxs") or {}).get(s["c"])
            ik = "kosdaq" if s["m"] == "Q" else "kospi"
            try:
                x = (p1 / s["px"] - 1) * 100 - (e1["px"][ik]["c"] / e0["px"][ik]["c"] - 1) * 100
            except Exception:
                continue
            stock["n"] += 1
            stock["win"] += 1 if x > 0 else 0
            stock["ex"].append(round(x, 2))
    # 🔝 1년 고점 근처 그림자(12/20~): 같은 자(20번째 뒤 기록 날 값 · 그 종목 시장 지수 대비)
    hi = {"n": 0, "win": 0, "ex": []}
    for i, d0 in enumerate(ds):
        e0 = log["days"][d0]
        if not e0.get("picks_hi") or i + 20 >= len(ds):
            continue
        e1 = log["days"][ds[i + 20]]
        for s in e0["picks_hi"]:
            p1 = (e1.get("pxs") or {}).get(s["c"])
            ik = "kosdaq" if s["m"] == "Q" else "kospi"
            try:
                x = (p1 / s["px"] - 1) * 100 - (e1["px"][ik]["c"] / e0["px"][ik]["c"] - 1) * 100
            except Exception:
                continue
            hi["n"] += 1
            hi["win"] += 1 if x > 0 else 0
            hi["ex"].append(round(x, 2))
    log["hi"] = {"n": hi["n"], "win": hi["win"], "ex": round(sum(hi["ex"]) / len(hi["ex"]), 2) if hi["ex"] else None}
    # 🇺🇸 미국 종목 그림자: 20번째 뒤 기록 날의 「그 종목 20일 등락 − S&P500 20일 등락」(값 자료 없이 등락 자료만으로)
    r20m = us_r20(sec, whale)
    needu = {x["t"] for d0 in ds[-21:] for x in (log["days"][d0].get("picks_us") or [])}
    ent["us_r20"] = {t: r20m[t] for t in needu if t in r20m}
    if sec and (sec.get("spy") or {}).get("r20") is not None:
        ent["us_r20"]["_spy"] = sec["spy"]["r20"]
    us = {"n": 0, "win": 0, "ex": []}
    for i, d0 in enumerate(ds):
        e0 = log["days"][d0]
        if not e0.get("picks_us") or i + 20 >= len(ds):
            continue
        m1 = log["days"][ds[i + 20]].get("us_r20") or {}
        if m1.get("_spy") is None:
            continue
        for x in e0["picks_us"]:
            if m1.get(x["t"]) is None:
                continue
            d = m1[x["t"]] - m1["_spy"]
            us["n"] += 1
            us["win"] += 1 if d > 0 else 0
            us["ex"].append(round(d, 2))
    log["us"] = {"n": us["n"], "win": us["win"], "ex": round(sum(us["ex"]) / len(us["ex"]), 2) if us["ex"] else None}
    # 오늘 기록에 채점용 값(지난 20기록의 고른 종목들 오늘 값)을 붙여 둠
    need = {s["c"] for d0 in ds[-21:] for s in (log["days"][d0].get("picks") or []) + (log["days"][d0].get("picks_hi") or [])}
    ent["pxs"] = {c: last_px[c] for c in need if c in last_px}
    log["at"] = say.get("at") or day
    log["first"] = ds[0]
    log["n"] = len(ds)
    log["score"] = {"rule": round(v["rule"] - 100, 2), "all": round(v["all"] - 100, 2), "full": round(v["full"] - 100, 2)}
    log["curve"] = curve[-120:]
    log["stock"] = {"n": stock["n"], "win": stock["win"], "ex": round(sum(stock["ex"]) / len(stock["ex"]), 2) if stock["ex"] else None}
    log["note"] = "100 에서 시작 · 기록 날 사이 지수 종가 등락 · 현금 이자·세금·비용·환율 뺀 어림 · rule=규칙 장바구니 all=12곳 똑같이 그냥 보유 full=담는 시장 전부 주식 · stock=센 업종 수급 종목 20기록 뒤 지수 대비(그림자)"
    if len(ds) > 400:
        for d in ds[:-400]:
            log["days"].pop(d, None)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(log, f, ensure_ascii=False, separators=(",", ":"))
    print("funnel_log:", day, "기록", len(ds), "일 ·", log["score"], "· 종목", len(pk))
    return 0


if __name__ == "__main__":
    sys.exit(main())
