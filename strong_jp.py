"""🇯🇵 12/18 사용자 「쉬는 장이라고 쎈 업종이랑 쎈 종목들은 넣자」 — 🔻 새 돈이면 ②③ 의 일본 칸 자료
   이미 만든 나침반(archive/sector/<날짜>/compass.json · 860KB)에서 일본의 센 업종·센 종목만 뽑아 작은 파일로 적음. 새 시세·돈·AI 안 씀.
   · 센 업종 = 5일 + 인 것 중 20일 등락 큰 순 3개(한국 ② 와 같은 기준) · 종목 10개 미만 업종은 뺌
   · 센 종목 = 시총 상위 약 20% 중 20일 + 이고 닛케이보다 센 순 5개 · 20일 +100% 넘으면 뺌(주식 분할 등 자료 오류 의심)
   전부 마지막 「마감」 값(장중 봉은 compass.py 가 이미 뺌). 사실만 — 검증된 사는 신호 아님.
   쓰는 것: archive/x/strong_jp.json   (pbtoday.yml 이 돌림)
"""
import datetime as dt
import glob
import json
import os
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "archive/x/strong_jp.json")


def index_r20(ix, day):
    """닛케이 20거래일 등락 — 종목과 같은 날(마감) 기준. 지수 줄엔 오늘 장중 값이 붙어 있을 수 있어 날짜로 맞춤"""
    ds, c = ix.get("dates") or [], ix.get("close") or []
    md = day[5:7] + "/" + day[8:10]
    if len(ds) != len(c) or md not in ds:
        return None
    i = len(ds) - 1 - ds[::-1].index(md)
    return round((c[i] / c[i - 20] - 1) * 100, 2) if i >= 20 and c[i - 20] else None


def build(m):
    day = (m.get("ind_r") or {}).get("d") or ""
    ix = index_r20((m.get("index") or [{}])[0], day) if day else None
    if not day or ix is None:
        return None
    secs = [s for s in m.get("sectors") or [] if s.get("r20") is not None and (s.get("r5") or 0) > 0 and s["r20"] > 0 and (s.get("n") or 0) >= 10]
    secs.sort(key=lambda s: -s["r20"])
    S = []
    for s in secs[:3]:
        t = sorted([x for x in s.get("top") or [] if x.get("r5") is not None], key=lambda x: -x["r5"])[:3]
        S.append({"n": s["name"], "r5": s["r5"], "r20": s["r20"], "st": [{"s": x["s"], "n": x["n"], "r5": x["r5"]} for x in t]})
    up = ((m.get("lead_p") or {}).get("1M") or {}).get("up") or []
    L = [{"s": x["s"], "n": x["n"], "r20": x["r"]} for x in up if x.get("r") is not None and 0 < x["r"] <= 100 and x["r"] > ix]
    return {"day": day, "ix20": ix, "sectors": S, "stocks": L[:5]}


def main():
    for p in sorted(glob.glob(os.path.join(ROOT, "archive/sector/*/compass.json")), reverse=True)[:4]:
        try:
            with open(p, encoding="utf-8") as f:
                r = build(json.load(f)["markets"]["JP"])
        except Exception as e:
            print("strong_jp 건너뜀", p, e)
            continue
        if r and (r["sectors"] or r["stocks"]):
            r["at"] = dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M")
            with open(OUT, "w", encoding="utf-8") as f:
                json.dump(r, f, ensure_ascii=False, separators=(",", ":"))
            print("strong_jp:", r["day"], [s["n"] for s in r["sectors"]], [s["n"] for s in r["stocks"]])
            return 0
    print("strong_jp: 자료 없음 — 지난 파일 그대로")
    return 0


if __name__ == "__main__":
    sys.exit(main())
