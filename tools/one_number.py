#!/usr/bin/env python3
"""🔢 12/22 「오늘 자료 전부 한 숫자로」 검사기 (사용자 「오늘 시황 등등 모든것의 데이터를 다 통일해」→「ㅇㅇ」 매시간)
정본: archive/mb/market/say.json·bear.json(12/21 종가 등) + archive/x/live_ix.json(중국·홍콩·나스닥100) + 「절반 먼저」(앱 early.js __ease 와 같은 규칙)
검사: 지금 쓰이는 글(고객 답 qa · 두뇌 summary·regime·port_ideas·watch 맨 앞 · 오늘 시황 리포트 data.json·kakao.txt)에서
  ① 「<시장> 주식 n%」 몫 ② 「<시장> … 숫자」 종가 ③ 「<시장> … n일선 숫자」 선 — 정본과 0.3% 넘게 다르면 problems.
날짜가 앞에 붙은 지난 기록 · 목표·전망·저점·고점 · 둥근 숫자(…00) · 「나스닥 종합」은 건너뜀.
쓰기: python3 tools/one_number.py [--json]   (daily-app 루트에서) · 고치는 건 사람/두뇌가 · 이 도구는 찾기만."""
import json, re, sys, glob, os, datetime

def L(p):
    try:
        return json.load(open(p))
    except Exception:
        return None

def canon():
    say, bear = L("archive/mb/market/say.json"), L("archive/mb/market/bear.json")
    ix = (L("archive/x/live_ix.json") or {}).get("ix") or {}
    C = {}
    for m in bear["markets"] + bear["more"]:
        k = m["key"]; r = ix.get(k) or m
        sh = (say.get("shares") or {}).get(k)
        a = m.get("analog") or {}
        if sh == 100 and a.get("k") in ("a50", "a200") and k not in ("sp500", "nasdaq"):   # 절반 먼저
            lk = "m50" if a["k"] == "a50" else "m200"; lv, c = m.get(lk) or 0, m.get("close") or 0
            if lv and c > lv:
                run = 1
                try:
                    h = [x for x in m["meet"]["lines"] if x["k"] == lk][0]["hist"]
                    if abs(h[-1][0] / c - 1) < 0.005:
                        run = 0
                        for px, ln in reversed(h):
                            if px > ln: run += 1
                            else: break
                        run = max(run, 1)
                except Exception:
                    pass
                if run < 3 and (c / lv - 1) * 100 < 1.0:
                    sh = 50
        C[k] = {"c": r.get("close") or m["close"], "m20": r.get("m20") or m.get("m20"), "m50": r.get("m50") or m.get("m50"),
                "m200": r.get("m200") or m.get("m200"), "sh": sh, "asof": r.get("asof") or m.get("asof")}
    f = (say.get("facts") or {})
    for k in ("kospi", "kosdaq", "sp500", "nasdaq"):
        if k in f and f[k].get("m20") and k != "nasdaq":
            C[k]["m20"] = f[k]["m20"]
    return C, say

NM = [("미국 반도체", "sox"), ("미 반도체", "sox"), ("SOX", "sox"), ("항셍테크", "hstech"), ("항셍 H주", "hscei"), ("H주", "hscei"),
      ("나스닥100", "nasdaq"), ("나스닥", "nasdaq"), ("닛케이225", "nikkei"), ("닛케이", "nikkei"), ("상해종합", "shanghai"), ("상해", "shanghai"),
      ("심천성분", "shenzhen"), ("심천", "shenzhen"), ("과창판50", "star50"), ("과창판", "star50"), ("창업판", "chinext"), ("S&P500", "sp500"),
      ("S&P 500", "sp500"), ("S&P", "sp500"), ("코스피", "kospi"), ("코스닥", "kosdaq"), ("항셍", "hsi")]
K = dict(NM); NAMES = "|".join(re.escape(n) for n, _ in NM)
SKIPCTX = re.compile(r"목표|전망|저점|고점|최저|최고|하회|붕괴|지켜|시험선|예상|밴드|범위|~|→|전환선|장중|선물")
DATED = re.compile(r"(\d{1,2}/\d{1,2})(?!\d)")

def num(s): return float(s.replace(",", ""))

def check_text(s, C, where, out):
    for m in re.finditer(r"(" + NAMES + r")\s?(?:주식|몫)\s?(\d+)%", s):
        k = K[m.group(1)]; v = int(m.group(2)); pre = s[max(0, m.start() - 30):m.start()]
        if C[k]["sh"] is not None and v != C[k]["sh"] and not DATED.search(pre):
            out.append((where, "몫", m.group(0), "정본 %s%%" % C[k]["sh"]))
    for m in re.finditer(r"(" + NAMES + r")(?! 종합)[^0-9%·|(]{0,12}?(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d{3,}\.\d+)", s):
        k = K[m.group(1)]; raw = m.group(2); v = num(raw); c = C[k]
        if "." not in raw and v >= 1000 and v % 100 == 0: continue
        ctx = s[max(0, m.start() - 30):m.end() + 20]
        if SKIPCTX.search(ctx) or DATED.search(s[max(0, m.start() - 30):m.start()]) or re.match(r"[^·|]{0,14}\(\d{1,2}/\d{1,2}\)", s[m.end():]): continue
        if not (0.8 < v / c["c"] < 1.25): continue
        if min(abs(v / x - 1) for x in (c["c"], c["m20"], c["m50"], c["m200"]) if x) > 0.003:
            out.append((where, "값", m.group(1) + " " + raw, "종가 %s · 20일 %s · 50일 %s · 200일 %s" % tuple("{:,.2f}".format(x or 0) for x in (c["c"], c["m20"], c["m50"], c["m200"]))))
    for m in re.finditer(r"(" + NAMES + r")[^0-9|]{0,25}?(20|50|200)일선\s?(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d{3,4}(?:\.\d+)?)", s):
        k = K[m.group(1)]; n = m.group(2); v = num(m.group(3)); lv = C[k].get("m" + n)
        if lv and abs(v / lv - 1) > 0.003 and not DATED.search(s[max(0, m.start() - 30):m.start()]) and "채택" not in s[m.end():m.end() + 12]:
            out.append((where, "선", m.group(1) + " " + n + "일선 " + m.group(3), "정본 {:,.2f}".format(lv)))

def strings(o, path=""):
    if isinstance(o, str): yield path, o
    elif isinstance(o, dict):
        for k, v in o.items():
            if k.endswith("_raw") or k in ("hist", "log"): continue
            yield from strings(v, path + "." + k)
    elif isinstance(o, list):
        for i, v in enumerate(o): yield from strings(v, path + "[%d]" % i)

def main():
    C, say = canon(); out = []
    today = (datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None) + datetime.timedelta(hours=9)).strftime("%Y-%m-%d")
    for p in ["archive/mb/market/qa.json", "inbox/msr/market/qa.json"]:
        d = L(p)
        if d: [check_text(s, C, p + w, out) for w, s in strings(d.get("items"))]
    for p in ["archive/mb/brain/state.json", "inbox/msr/brain/state.json"]:
        st = L(p)
        if not st: continue
        for f in ("summary", "regime"): check_text(str(st.get(f, "")), C, p + "." + f, out)
        for w, s in strings(st.get("port_ideas"), ".port_ideas"): check_text(s, C, p + w, out)
        td = datetime.date.fromisoformat(today); ok_days = {"%d/%d" % (x.month, x.day) for x in (td, td - datetime.timedelta(days=1), td - datetime.timedelta(days=2), td - datetime.timedelta(days=3))}
        for i, w in enumerate(st.get("watch") or []):
            lv = str(w.get("level", "")).split(" | ")[0]; m0 = re.match(r"\s*(\d{1,2}/\d{1,2})", lv)
            if m0 and m0.group(1) not in ok_days:
                out.append((p + ".watch[%d]" % i, "묵음", str(w.get("t", ""))[:40], "맨 앞 갱신이 %s — 지금 숫자로 고치거나 watch 에서 빼기" % m0.group(1))); continue
            check_text(lv, C, p + ".watch[%d]" % i, out)
    for p in sorted(glob.glob("archive/market/%s_*/data.json" % today)):
        d = L(p)
        if d: [check_text(s, C, p + w, out) for w, s in strings(d)]
    for p in sorted(glob.glob("archive/market/%s_*/kakao.txt" % today)):
        check_text(open(p).read(), C, p, out)
    try:                                                   # 📌 12/22 고정 질문(한국 반도체)이 빠지거나 오늘 답이 아니면 같이 알림
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import semi_fact
        out += semi_fact.check()
    except Exception as e:
        print("고정 질문 검사 건너뜀", e)
    out = list(dict.fromkeys(out))
    if "--json" in sys.argv:
        print(json.dumps({"at": today, "n": len(out), "problems": out}, ensure_ascii=False, indent=1))
    else:
        print("🔢 한 숫자 검사 · 정본 say %s(asof %s) · 어긋남 %d" % (say.get("at"), say.get("asof"), len(out)))
        for w, t, a, b in out: print(" ·", t, "|", a, "→", b, "|", w[:90])

if __name__ == "__main__":
    main()
