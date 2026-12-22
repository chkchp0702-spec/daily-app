#!/usr/bin/env python3
"""📌 12/22 「늘 있는 질문」 — 「삼성전자, 하이닉스 등 한국 반도체 종목은 어떻게 해야 해요?」 (사용자 「질문을 고정값으로 두고 네 시황에 맞게 그때그때 답을 달아」)
쓰기 (daily-app 루트):
  python3 tools/semi_fact.py          → 답에 넣을 지금 숫자(종가·장중·20/50/200일선·1년 고점·외국인/기관·반도체 업종·앱 판정)를 찍음
  python3 tools/semi_fact.py --check  → 고정 질문이 qa.json 에 그대로 있는지·오늘 고쳤는지 확인(tools/one_number.py 가 매 회차 같이 부름)
재료: archive/x/els_px(2006~)·last.json(최근 30일)·live_kr·flow_kr·trend · archive/mb/market/say.json
선은 전일까지의 종가로 계산(장중 값은 넣지 않음)."""
import datetime, json, os, sys

Q = "삼성전자, 하이닉스 등 한국 반도체 종목은 어떻게 해야 해요?"
ST = [("삼성전자", "005930"), ("SK하이닉스", "000660")]

def L(p):
    try:
        return json.load(open(p, encoding="utf-8"))
    except Exception:
        return {}

def today():
    return (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=9)).strftime("%Y-%m-%d")

def closes(n, c):
    j = L("archive/x/els_px/%s_KS.json" % c); d = {}
    if j.get("d0"):
        t = datetime.date.fromisoformat(j["d0"])
        for g, v in zip(j["dd"], j["c"]):
            t += datetime.timedelta(days=g); d[t.isoformat()] = float(v)
    for t, v in (L("archive/x/els_px/last.json").get("assets") or {}).get(n) or []:
        d[t] = float(v)
    return d

def stock(n, c, K, F):
    q = {}
    for r in (K.get("value") or []) + [b for s in K.get("sectors") or [] for b in s.get("big") or []]:
        if str(r.get("s", "")).startswith(c): q = r; break
    d = closes(n, c); td = K.get("date") or today()
    if not d: return None
    done = (K.get("index") or [{}])[0].get("status") == "CLOSE"
    ks = [k for k in sorted(d) if k < td]
    if done and q.get("p"): d[td] = q["p"]; ks.append(td)          # 마감 뒤엔 오늘 종가까지 넣어 계산
    v = [d[k] for k in ks]; now = q.get("p") or v[-1]
    o = {"n": n, "now": now, "chg": q.get("r"), "asof": ks[-1], "close": v[-1]}
    for m in (20, 50, 200): o["m%d" % m] = sum(v[-m:]) / m if len(v) >= m else None
    y = v[-250:]; o["hi"] = max(y); o["hi_d"] = ks[-250:][y.index(max(y))]
    o["f"] = next((x for x in F.get("stocks") or [] if x.get("c") == c), {})
    return o

def facts():
    K, F, T, S = L("archive/x/live_kr.json"), L("archive/x/flow_kr.json"), L("archive/x/trend.json"), L("archive/mb/market/say.json")
    print("📌 고정 질문: " + Q)
    print("시세 %s %s (%s) · 수급 %s · 선 = 전일까지 종가" % (K.get("date"), K.get("t"), (K.get("index") or [{}])[0].get("status"), F.get("at")))
    for n, c in ST:
        o = stock(n, c, K, F)
        if not o: print("· %s 자료 없음" % n); continue
        w = lambda k: "—" if not o[k] else "%s원(%s %.1f%%)" % ("{:,.0f}".format(o[k]), "위" if o["now"] >= o[k] else "아래", abs(o["now"] / o[k] - 1) * 100)
        f = o["f"]
        print("· %s 지금 %s원(%s%%) · 20일선 %s · 50일선 %s · 200일선 %s · 1년 고점(종가) %s %s원 대비 %.1f%% · 선 기준일 %s" % (n, "{:,.0f}".format(o["now"]), o["chg"], w("m20"), w("m50"), w("m200"), o["hi_d"], "{:,.0f}".format(o["hi"]), (o["now"] / o["hi"] - 1) * 100, o["asof"]))
        if f: print("    수급(억원 · 마지막 마감일까지): 외국인 5일 %s·20일 %s·연속 %s일 / 기관 5일 %s·20일 %s·연속 %s일 / 외국인 보유 %s%%" % (f.get("f5"), f.get("f20"), f.get("fs"), f.get("i5"), f.get("i20"), f.get("is"), f.get("fr")))
    kr = ((T.get("mk") or {}).get("KR") or {}); s = next((a for a in kr.get("all") or [] if a.get("n") == "반도체"), None)
    if s: print("· 반도체 업종: 상태 %s · 1·3·6개월 %s%% · 오늘 %s%% (trend.json %s · 지금 추세 주도 = %s)" % (s.get("st"), s.get("m"), s.get("d"), T.get("at"), "·".join(x.get("name", "") for x in kr.get("lead") or [])))
    for m in S.get("markets") or []:
        if m.get("key") in ("kospi", "kosdaq"): print("· 판정 %s: %s · 다음 %s · 종가 %s (asof %s)" % (m["name"], m["share_txt"], m["cond"], m["close"], m["asof"]))

def check():
    """[(어디, 무엇, 지금, 고칠 것)] — one_number.py 와 같은 꼴"""
    out = []; norm = lambda s: str(s or "").replace(" ", "")
    for p in ("inbox/msr/market/qa.json", "archive/mb/market/qa.json"):
        d = L(p)
        if not d.get("items"): continue
        x = next((i for i in d["items"] if i.get("pin")), None)
        if not x: out.append((p, "고정", "📌 고정 질문이 빠짐", "3번째에 다시 넣기 — inbox/NOTES.md 「📌 12/22」")); continue
        if norm(x.get("q")) != norm(Q): out.append((p, "고정", str(x.get("q"))[:40], "질문 글은 「%s」 그대로" % Q))
        if str(x.get("at", ""))[:10] != today(): out.append((p, "묵음", "📌 반도체 답 at %s" % x.get("at"), "오늘 숫자로 새로 쓰기(tools/semi_fact.py)"))
    return out

if __name__ == "__main__":
    if "--check" in sys.argv:
        r = check(); print("📌 고정 질문 ✔" if not r else "\n".join(" · ".join(x) for x in r)); sys.exit(1 if r else 0)
    facts()
