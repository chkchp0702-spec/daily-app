"""📈 12/22 사용자 「추세 추종 매매의 관점에서 각 시장의 가장 강한 업종과 가장 강한 종목들의 선정이 아주 중요 · 시황·두뇌와 합심해서」
   나침반(archive/sector/<날짜>/compass.json)의 「추세 칸」(opdb/compass.py trend_block)에서 5개 나라(한·미·일·중·홍)의
   추세 주도 업종·추세 주도 종목만 뽑아 작은 파일로 적음 → 앱 🔻 새 돈이면 ②③ 맨 위 + 🧠 두뇌·📰 아침 시황리포트가 같은 파일을 읽음(같은 말).
   상태(서버 실험 k1222_trend 와 같은 정의 · 업종 등락 = 그 업종 시총 큰 30종목의 가운데값 · 견줄 것 = 그 나라 대표 지수):
     T 추세 = 1·3·6개월 모두 지수보다 셈 · N 새 추세 = 1·3개월 셈(6개월은 아직) · B 반등 = 한 달만 셈 · P 눌림 = 석 달 오름·3·6개월 지수보다 세지만 한 달 쉼 · W 약함
   추세 주도 업종 = T·N 중 「1·3·6개월 지수 대비 순위 평균」이 앞선 순 3곳 (없으면 없다고 적음 — 억지로 고르지 않음)
   추세 주도 종목 = 그 업종 큰 종목 중 값 > 50일선 > 200일선(정배열) · 1년 고점 10% 안 · 석 달 지수보다 셈 · 한 달 + → 석 달 센 순, 업종당 2개까지
   나침반에 추세 칸이 아직 없으면(프로그램을 고친 뒤 첫 계산 전) 업종 히트맵(시총 가중 1·3·6개월)으로 상태만 적고 src="heat" 로 표시(종목 없음).
   사실 계산만 — 돈·AI 안 씀 · 주식 몫과 무관 · 매수 추천 아님.
   쓰는 것: archive/x/trend.json   (pbtoday.yml 이 돌림)
"""
import datetime as dt
import glob
import json
import os
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "archive/x/trend.json")
KST = dt.timezone(dt.timedelta(hours=9))
MK = ["KR", "US", "JP", "CN", "HK"]


def from_heat(m):
    """추세 칸이 없을 때 — 업종 히트맵(시총 가중)과 지수 1년 일봉으로 상태만"""
    oh = ((m.get("index") or [{}])[0].get("ohlc")) or []
    day = m.get("date") or ""
    cl = [r[4] for r in oh if r[0] <= day]
    if len(cl) <= 127:
        return None
    bx = [(cl[-1] / cl[-1 - n] - 1) * 100 for n in (21, 63, 126)]
    out = []
    for s in m.get("sectors") or []:
        h = s.get("heat") or {}
        if any(h.get(k) is None for k in ("1M", "3M", "6M")) or (s.get("n") or 0) < 5:
            continue
        mm = [h["1M"], h["3M"], h["6M"]]
        e = [round(mm[i] - bx[i], 1) for i in range(3)]
        if e[0] > 0 and e[1] > 0 and mm[0] > 0 and mm[1] > 0:
            st = "T" if e[2] > 0 else "N"
        elif e[0] > 0 and mm[0] > 0:
            st = "B"
        elif e[1] > 0 and e[2] > 0 and mm[1] > 0:
            st = "P"
        else:
            st = "W"
        out.append({"k": s.get("k"), "name": s["name"], "icon": s.get("icon"), "n": s.get("n"), "st": st, "m": mm, "e": e, "lead": []})
    if len(out) < 6:
        return None
    for i in range(3):
        for rk, o in enumerate(sorted(out, key=lambda o: -o["e"][i])):
            o["bl"] = o.get("bl", 0) + rk
    for o in out:
        o["bl"] = round(o["bl"] / 3, 1)
    return {"day": day, "ix": (m.get("index") or [{}])[0].get("name"), "bx": [round(v, 1) for v in bx],
            "cnt": {k: sum(1 for o in out if o["st"] == k) for k in "TNBPW"}, "secs": out, "heat": 1}


def slim(o, nlead=3):
    r = {k: o.get(k) for k in ("name", "icon", "st", "m", "e", "a50", "al", "nh", "bl", "nl", "solo") if o.get(k) is not None}
    r["lead"] = (o.get("lead") or [])[:nlead]
    return r


def pick(t):
    S = t["secs"]
    tn = sorted([o for o in S if o["st"] in "TN"], key=lambda o: o["bl"])
    b = sorted([o for o in S if o["st"] == "B"], key=lambda o: -o["e"][0])
    p = sorted([o for o in S if o["st"] == "P"], key=lambda o: o["bl"])
    stk, seen = [], set()
    for o in tn[:6]:                                             # 추세 업종의 주도 종목 — 업종당 2개까지
        for x in (o.get("lead") or [])[:2]:
            if x["s"] not in seen:
                seen.add(x["s"]); stk.append(dict(x, sec=o["name"], st=o["st"]))
    stk.sort(key=lambda x: -x["r3"])
    lone = []                                                    # 업종은 추세가 아니지만 혼자 추세인 큰 종목
    for o in S:
        if o["st"] in "TN":
            continue
        for x in (o.get("lead") or [])[:1]:
            if x["s"] not in seen and x["r3"] <= 150:           # 석 달 +150% 넘는 건 자료 오류·새 상장 의심 — 혼자 추세 줄에서 뺌
                seen.add(x["s"]); lone.append(dict(x, sec=o["name"], st=o["st"]))
    lone.sort(key=lambda x: -x["r3"])
    return {"day": t["day"], "ix": t.get("ix"), "bx": t["bx"], "cnt": t["cnt"], "src": "heat" if t.get("heat") else "trend",
            "lead": [slim(o) for o in tn[:3]], "more": [o["name"] for o in tn[3:8]],
            "bounce": [slim(o, 0) for o in b[:3]], "pull": [slim(o, 0) for o in p[:3]],
            "stk": stk[:6], "lone": lone[:3],
            "all": [{"n": o["name"], "st": o["st"], "m": o["m"], "e": o["e"]} for o in sorted(S, key=lambda o: o["bl"])]}


def main():
    fs = sorted(glob.glob(os.path.join(ROOT, "archive/sector/*/compass.json")), reverse=True)[:4]
    docs = []
    for p in fs:
        try:
            with open(p, encoding="utf-8") as f:
                d = json.load(f)
            docs.append((str(d.get("updated") or ""), p, d["markets"]))
        except Exception as e:
            print("trend_pick 건너뜀", p, e)
    docs.sort(reverse=True)                                      # 🩹 폴더 날짜가 아니라 「계산한 시각」이 최신인 것부터 (12/22: 새로 계산한 파일이 12-21 폴더에, 옛 파일이 12-22 폴더에 있었음)
    res = {}
    for _, p, M in docs:
        for k in MK:
            if k in res or k not in M:
                continue
            try:
                t = M[k].get("trend") or from_heat(M[k])
                if t and t.get("secs"):
                    res[k] = pick(t)
            except Exception as e:
                print("trend_pick", k, "실패", e)
        if len(res) == len(MK):
            break
    if not res:
        print("trend_pick: 자료 없음 — 안 바꿈"); return 0
    out = {"v": 1, "at": dt.datetime.now(KST).strftime("%Y-%m-%d %H:%M"), "mk": res,
           "how": "업종 = 시총 큰 30종목 가운데값을 그 나라 대표 지수와 견줌 · T 추세(1·3·6개월 모두 셈) · N 새 추세(1·3개월) · B 반등(한 달만) · P 눌림(석 달 오름 · 한 달 쉼) · 종목 = 정배열 + 1년 고점 10% 안 + 석 달 지수보다 셈"}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    for k, v in res.items():
        print(k, v["day"], v["src"], v["cnt"], "주도:", [o["name"] for o in v["lead"]], "종목:", [x["n"] for x in v["stk"][:3]])
    return 0


if __name__ == "__main__":
    sys.exit(main())
