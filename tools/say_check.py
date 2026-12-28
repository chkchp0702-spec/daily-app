"""🗣 말 맞춤 검사기 (11/24 냉정 분석 7차 ④ — 사용자 「통일성 있게 다 같은 말을 하게」)

원본 say.json(market-strategy-report src/say.py)과 다른 글(아침판 morning.json · 고객 질문 답 qa.json · 오늘 한 장 pbbrief.json)이 같은 말을 하는지 기계로 맞춰 봄.
  ① 원본이 계기판보다 늦지 않았나                      ② 「○○일선 6,020」 같은 선 숫자가 원본과 다른가(0.15% 넘게)
  ③ 미국 주식 몫을 옛말(현금 26 유지·50.4% 그대로·주식 0%)로 쓰고 있나   ④ 거리를 반대 방향으로 썼나(「200일선 −1.5%」)
  ⑤ 문장이 중간에 끊겼나(「…쫓지 말고, 美 200일선」)       ⑥ 주식 몫 옆에 「🟢 정상」 딱지가 붙었나
사용: python3 tools/say_check.py <market-strategy-report 경로> [결과.json]      (live.yml 이 10분마다 · health.py 가 결과를 건강검진에 올림)
규칙·화면을 바꾸지 않음 — 찾아서 적기만 함. 고치는 건 「자가 업그레이드」가 problems 를 보고.
"""
import datetime as dt
import json
import os
import re
import sys

KST = dt.timezone(dt.timedelta(hours=9))
APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MSR = sys.argv[1] if len(sys.argv) > 1 else os.path.join(APP, "archive", "m")
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(APP, "archive", "x", "say_check.json")

MK = [("kospi", r"코스피"), ("kosdaq", r"코스닥"), ("nasdaq", r"나스닥"), ("sp500", r"S&P\s?500|S&P|美|미국|해외")]
LINE = {"20": "m20", "50": "m50", "200": "m200"}
TOL = 0.15   # % — 반올림 차이는 봐줌
FAR = 4.0    # % — 이보다 멀면 다른 날·다른 지수 얘기로 보고 안 셈


def jread(p, d=None):
    try:
        return json.load(open(p, encoding="utf-8"))
    except Exception:
        return d


def texts():
    """(어디, 글) 목록 — 사람이 읽는 문장만"""
    out = []
    mo = jread(os.path.join(MSR, "market", "morning.json"), {}) or {}
    for c in mo.get("cards") or []:
        out.append(("아침판 카드 「" + str(c.get("k")) + "」", " ".join(str(c.get(x) or "") for x in ("t", "s"))))
    for t in mo.get("triggers") or []:
        out.append(("아침판 오늘 장 준비", " → ".join(str(t.get(x) or "") for x in ("signal", "claim", "dist"))))
    for a in ((mo.get("actions") or {}).get("hold") or []) + ((mo.get("actions") or {}).get("down") or []) + ((mo.get("actions") or {}).get("up") or []):
        out.append(("아침판 할 일 「" + str(a.get("name")) + "」", " ".join(str(a.get(x) or "") for x in ("why", "cond", "chg"))))
    day = sorted(x for x in os.listdir(os.path.join(APP, "archive", "market")) if re.match(r"\d{4}-\d\d-\d\d_", x))[-1:]   # 🔒 12/18 시황 탭이 실제로 읽는 글
    dj = jread(os.path.join(APP, "archive", "market", day[0], "data.json"), {}) if day else {}
    for k_, v_ in (("한 줄", dj.get("one_liner")), ("킥", (dj.get("kick") or {}).get("so")), ("판단", " / ".join((dj.get("decision") or {}).get("badges") or [])), ("요약", (dj.get("summary") or {}).get("decision_line"))):
        if v_:
            out.append(("시황 탭 " + k_, re.sub(r"<[^>]+>", "", str(v_))))
    qa = jread(os.path.join(MSR, "market", "qa.json"), {}) or {}
    for it in qa.get("items") or []:
        out.append(("고객 질문 답 「" + str(it.get("q"))[:24] + "」", str(it.get("a") or "") + " " + " ".join(str(p.get("t") or "") for p in (it.get("pts") or []))))
    pb = jread(os.path.join(APP, "archive", "x", "pbbrief.json"), {}) or {}
    if pb.get("one"):
        out.append(("오늘 한 장 한 줄", str(pb["one"])))
    for x in ((pb.get("advice") or {}).get("plan") or []):
        out.append(("오늘 한 장 조언", str(x)))
    return out, {"morning": mo.get("at"), "qa": qa.get("at"), "pbbrief": pb.get("at") or pb.get("asof")}


def sentences(t):
    return [s for s in re.split(r"(?<=[.!?。])\s+|\s[·｜/]\s|\s—\s", t) if s.strip()]


def main():
    S = jread(os.path.join(MSR, "market", "say.json"))
    B = jread(os.path.join(MSR, "market", "bear.json"), {}) or {}
    probs = []

    def add(k, where, text, want):
        probs.append({"k": k, "where": where, "text": text.strip()[:140], "want": want})

    if not S or not S.get("markets"):
        add("원본 없음", "market/say.json", "", "src/say.py 가 돌았는지 확인")
        S = {"markets": [], "facts": {}}
    elif B.get("at") and S.get("bear_at") and S["bear_at"] < B["at"]:
        add("원본이 늦음", "market/say.json", f"say {S.get('bear_at')} < bear {B.get('at')}", "bear_gate 뒤에 src.say 가 도는지 확인")
    # 🩹 11/24 바닥 점검표 칸 값 검사(floor_check sane) — 말이 안 되는 칸
    FCJ = jread(os.path.join(MSR, "market", "floor_check.json"), {}) or {}
    for k_, m_ in (FCJ.get("markets") or {}).items():
        for b_ in (m_.get("bad") or []):
            add("점검표 칸 값", "바닥 점검표 " + str(m_.get("name")), b_, "그 칸 자료(받는 곳·열 이름)를 확인")
    led_now = ((jread(os.path.join(MSR, "ledger", "ledger.json"), {}) or {}).get("skeleton") or {}).get("now")
    us_st = next((m.get("stage") for m in S.get("markets") or [] if m.get("key") == "us"), None)
    if led_now and us_st and led_now != us_st:
        add("장부와 다름", "ledger.json", f"장부 {led_now} ↔ 오늘 화면 {us_st}", "tools/ledger_guard.py 가 장부를 맞추는지 확인")
    F = S.get("facts") or {}
    # 🩹 12/11 냉정 분석 10차 F1 — 「선 숫자 다름」이 12/1부터 8거래일 내리 뜬 진짜 원인:
    #   선(이동평균)은 종가마다 바뀌는데(코스피 50일선 하루 30p씩), 글은 종가 「전」에 쓰이고 원본은 종가 「뒤」(16:02)에 새 선으로 바뀜
    #   → 틀린 글이 아니라 「종가 뒤 아직 안 고쳐 쓴 글」. 지난 선(바로 앞 기준일)과 맞으면 problems 가 아니라 stale 로 따로 적고,
    #   고객 질문 답이 새 선을 본 지 2시간이 넘도록 그대로일 때만 문제로 올림(아침판은 아침 글이라 그날은 안 올림 · 화면은 pb1207.js 가 새 선으로 보여 줌)
    old0 = jread(OUT, {}) or {}
    FH = old0.get("facts_hist") or {}
    now_s = dt.datetime.now(KST).strftime("%Y-%m-%d %H:%M")
    for k_, f_ in F.items():
        h_ = FH.get(k_) or []
        if not h_ or h_[-1].get("asof") != f_.get("asof"):
            h_.append({"asof": f_.get("asof"), "m20": f_.get("m20"), "m50": f_.get("m50"), "m200": f_.get("m200"), "seen": now_s})
        FH[k_] = h_[-3:]
    stale = []

    def prev_match(k, ln, val):
        h_ = FH.get(k) or []
        if len(h_) < 2:
            return None
        ref = h_[-2].get(LINE[ln])
        if ref and abs(val / ref - 1) * 100 <= TOL:
            try:
                mins = (dt.datetime.strptime(now_s, "%Y-%m-%d %H:%M") - dt.datetime.strptime(h_[-1]["seen"], "%Y-%m-%d %H:%M")).total_seconds() / 60
            except Exception:
                mins = 0
            return {"asof": h_[-2].get("asof"), "mins": int(mins)}
        return None
    us = next((m for m in S.get("markets") or [] if m.get("key") == "us"), {})
    T, ats = texts()
    for where, t in T:
        for s in sentences(t):
            # ② 선 숫자
            for m in re.finditer(r"(20|50|200)일선\s*\(?\s*([\d,]+(?:\.\d+)?)", s):
                val = float(m.group(2).replace(",", ""))
                if val < 100:   # 「200일선 3일」 같은 날짜 수
                    continue
                before = s[:m.start()]
                key = None
                pos = -1
                for k, pat in MK:
                    for mm in re.finditer(pat, before):
                        if mm.start() > pos:
                            pos, key = mm.start(), k
                cands = [key] if key else [k for k, _ in MK]
                best = None
                for k in cands:
                    ref = (F.get(k) or {}).get(LINE[m.group(1)])
                    if ref:
                        d = abs(val / ref - 1) * 100
                        if best is None or d < best[0]:
                            best = (d, k, ref)
                if best and TOL < best[0] < FAR:
                    pm = prev_match(best[1], m.group(1), val)
                    if pm and not (where.startswith("고객 질문 답") and pm["mins"] > 120):
                        stale.append({"where": where, "text": s.strip()[:100], "line": f"{best[1]} {m.group(1)}일선", "wrote": val, "now": round(best[2], 2), "asof": pm["asof"], "mins": pm["mins"]})
                    else:
                        add("선 숫자 다름", where, s, f"{best[1]} {m.group(1)}일선 {best[2]:,.0f} (원본)" + (" · 새 선이 나온 지 %d분째 그대로" % pm["mins"] if pm else ""))
            # ③ 미국 주식 몫 옛말
            if us.get("stage") in ("down_half", "down_all"):
                if re.search(r"현금 26[^0-9%]{0,6}(유지|그대로)|50\.4\s?%?[^.]{0,12}(유지|그대로)", s) and not re.search(r"→|에서|줄였|바뀌", s):
                    add("미국 옛말", where, s, "미국(포트) " + str(us.get("share_txt")) + " · " + str(us.get("cond")))
                if re.search(r"(S&P\s?500|나스닥|미국)[^/]{0,14}주식 0%", s) and us.get("share") not in (0, None):
                    add("미국 옛말", where, s, "미국(포트) " + str(us.get("share_txt")))
                # 🔒 12/18 오늘은 0% 인데 시황·고객 답은 「미국 주식 절반·현금 57.5」 — 그날 검사가 「문제 없음」이라 했던 것
                if us.get("stage") == "down_all" and re.search(r"(미국|美|해외)[^.·]{0,10}(주식[^.·]{0,6})?절반(?!도)|현금[^.]{0,6}57\.5|판정 대기", s) and not re.search(r"→|에서|줄였|나머지 절반도", s):
                    add("미국 옛말", where, s, "미국(포트) 주식 0% · " + str(us.get("cond")))
            # ④ 거리 방향
            if re.search(r"(일선|평균선)\s*[−\-]\d+(?:\.\d+)?%", s):
                add("거리 방향", where, s, "「+n% 남음」 한 방향 (RULES.md 말 사전)")
            # ⑥ 색 딱지
            if re.search(r"🟢\s*정상[^.]{0,30}(현금|절반|0%)|(현금|절반|주식 0%)[^.]{0,30}🟢\s*정상", s):
                add("색 딱지", where, s, "낙폭은 숫자로만 · 주식 몫 옆에 🟢 정상 금지")
        # ⑤ 끊긴 문장
        tail = t.strip().split(" ｜ ")[-1].strip()
        # 🔧 11/30 「들어온 곳 바이오, 금광, 주택건설 / 빠진 곳 비트코인, 반도체, 모멘텀」처럼 이름만 늘어놓은 줄(쉼표 2개↑ · 끝 두 마디가 14자 이하 · 이음말로 안 끝남)은 다 끝난 말 — 날마다 가짜 경보였음
        segs = [x.strip() for x in tail.split(",")]
        is_list = len(segs) >= 3 and all(0 < len(x) <= 14 for x in segs[-2:]) and not re.search(r"(말고|하고|이고|하며|면서|지만|및|와|과|의|을|를|은|는|에|로)$", segs[-1])
        # 🔧 12/1 아침판 「행동」 카드 「늘림 없음 · 줄임/피함 비트코인 IBIT 그대로 나스닥100 코어, 전력·인프라」 — 딱지(늘림·줄임·그대로) 뒤 이름 나열로 끝나는 다 끝난 줄
        if not is_list and re.search(r"(늘림|줄임|피함|그대로|들어온 곳|빠진 곳)\s+[^,]{1,14}(,\s*[^,]{1,14})+$", tail) and not re.search(r"(말고|하고|이고|하며|면서|지만|및|와|과|의|을|를|은|는|에|로)$", tail):
            is_list = True
        if not is_list and re.search(r"(말고|하고|이고|,|·|—|및|와|과|의|을|를|은|는|에|로|美|日|中)$|[美日中]\s?\d+일선$|(?<!\d),\s*\S{1,8}$", tail) and len(tail) > 12 and not re.search(r"[.!?요음임함다)」%]$|(그대로|대로|따로|새로|홀로|서로|스스로|그래도|대체로|주로|별로|실제로|제대로)$", tail):   # 🩹 12/14 「어제 배분 그대로」 — 「…로」로 끝나는 다 끝난 말(부사)은 끊긴 문장 아님
            add("끊긴 문장", where, tail, "마디 끝에서 자르기(pbbrief.py clip)")   # 🩹 12/22 「코스피 50일선 5,338」 — 숫자 속 천 단위 쉼표(5,338)를 「, 338」 끊김으로 보던 가짜 경보 → 숫자 사이 쉼표는 뺌
    # 🩹 12/4 사용자 「이게 말이 되니?」→「쫌 알아서 잘하자」 — 두뇌 첫 줄이 「7일째 올라 5,600 · 2.5%」(실제 종가 5,518 · 4.1% · 장중 −1.9%)
    #    같은 종류를 앱 전체에서 기계로 찾음: ⑦ 두뇌 첫 줄 숫자·방향 ⑧ 고점 대비 낙폭 ⑨ 연속 오름 일수 엇갈림 ⑩ 고객 답 근거 묵음
    LK = jread(os.path.join(APP, "archive", "x", "live_kr.json"), {}) or {}
    today = dt.datetime.now(KST).strftime("%Y-%m-%d")
    lix = {x.get("name"): x for x in (LK.get("index") or [])} if LK.get("date") == today else {}
    refs, dists = [], []
    shares = {float(m["share"]) for m in S.get("markets") or [] if isinstance(m.get("share"), (int, float))}
    for m in S.get("markets") or []:
        for v in [m.get("close"), m.get("line")] + [t.get("line") for t in m.get("steps") or []]:
            if v:
                refs.append(float(v))
        if m.get("dist") is not None:
            dists.append(abs(m["dist"]))
        px = (lix.get({"kospi": "코스피", "kosdaq": "코스닥"}.get(m.get("key"), "")) or {}).get("last")
        if px and m.get("line"):
            refs.append(float(px)); dists.append(abs((m["line"] / px - 1) * 100))
    for x in lix.values():
        if x.get("chg") is not None:
            dists.append(abs(x["chg"]))
    BN = jread(os.path.join(MSR, "brain", "state.json"), {}) or {}
    ez = BN.get("easy") or {}
    if str(ez.get("at", ""))[:10] == today and (ez.get("say") or ez.get("sub")):
        tx = str(ez.get("say") or "") + " / " + str(ez.get("sub") or "")
        # 🩹 12/15 두뇌가 14:35 에 「코스피 −3.3% · 장중 4,900 깨고 4,960대로 올라와요 / 5,500까지 10.8%」(그때는 맞음)를 썼는데
        #    16:46 검사가 마감값(5,010 · 9.0%)과만 비교해 숫자·거리·방향 3개를 틀림으로 셈(앱은 이미 지난 문장이라 버리고 자동 문장).
        #    → 문장을 쓴 시각까지의 장중 코스피(live_kr snaps 10분 등락)도 기준에 넣고, 방향은 쓴 시각 등락으로 봄
        kx = lix.get("코스피") or {}
        ez_hm = str(ez.get("at", ""))[11:16]
        kc_at = None
        if kx.get("last") and kx.get("chg") is not None and ez_hm:
            prev = float(kx["last"]) / (1 + float(kx["chg"]) / 100)
            k_line = next((float(m["line"]) for m in S.get("markets") or [] if m.get("key") == "kospi" and m.get("line")), None)
            # 🔧 12/18 14:44 에 쓴 「50일선 5,389까지 4.8%」는 그때 선(12/17 종가)으로 맞았는데, 15:57 새 선(5,360 · 4.1%)하고만 비교해 틀림으로 셈
            #   → 선이 새로 바뀌기 전에 쓴 문장이면 그때의 선(바로 앞 기준일)으로 잰 거리도 맞는 것으로 봄
            h_ = FH.get("kospi") or []
            old_lines = [float(h_[-2]["m50"])] if len(h_) >= 2 and h_[-2].get("m50") and str(h_[-1].get("seen", "")) > str(ez.get("at", "")) else []
            for sn in LK.get("snaps") or []:
                try:
                    hm, c = str(sn[0]), float(sn[3])
                except Exception:
                    continue
                if hm > ez_hm:
                    break
                lv = prev * (1 + c / 100)
                refs.append(lv)
                if k_line:
                    dists.append(abs((k_line / lv - 1) * 100))
                for ln_ in old_lines:
                    dists.append(abs((ln_ / lv - 1) * 100))
                kc_at = c
        for v in re.findall(r"\d{1,2},\d{3}(?:\.\d+)?", tx):
            fv = float(v.replace(",", ""))
            if not any(abs(fv / r - 1) <= 0.01 for r in refs if r):
                add("두뇌 첫 줄 숫자", "오늘 맨 위 문장(brain easy " + str(ez.get("at")) + ")", tx, f"{v} 는 지금값·종가·선 어느 것과도 1% 넘게 다름 — live_kr·say.json 값으로")
        for v in re.findall(r"(\d+(?:\.\d+)?)\s*%", str(ez.get("sub") or "")):
            fv = float(v)
            # 🩹 12/14 「오늘은 선 아래라 75% 그대로」 — 주식 몫(say.json markets.share · 25/75 등)은 거리가 아님(가짜 경보)
            if fv not in (0, 25, 50, 75, 100) and fv not in shares and not any(abs(fv - d) <= 0.5 for d in dists):
                add("두뇌 첫 줄 거리", "오늘 맨 위 문장(brain easy " + str(ez.get("at")) + ")", tx, f"{v}% 는 실제 거리와 다름 — " + ", ".join(f"{d:.1f}%" for d in dists[:4]))
        kc = (lix.get("코스피") or {}).get("chg")
        if kc_at is not None:
            kc = kc_at
        sy = str(ez.get("say") or "")
        # 「코스피 −3.3% · … 올라와요」처럼 떨어진 % 를 먼저 말했으면 「올라와요」는 장중 되돌림 — 방향 틀림 아님
        sg = re.search(r"코스피\s*([−\-+])\s?(\d+(?:\.\d+)?)\s*%", sy)
        if sg and kc is not None:
            if abs(kc) >= 0.5 and (sg.group(1) == "+") != (kc > 0):
                add("두뇌 첫 줄 방향", "오늘 맨 위 문장", tx, f"그때 코스피 {kc:+.2f}% 인데 문장은 {sg.group(1)}{sg.group(2)}%")
        else:
            if kc is not None and kc <= -0.5 and re.search(r"올라|올랐|상승|반등|급등", sy) and not re.search(r"내려|내렸|하락|급락", sy):
                add("두뇌 첫 줄 방향", "오늘 맨 위 문장", tx, f"지금 코스피 {kc:+.2f}% 인데 「오름」 — 앱은 이 문장을 버리고 자동 문장을 씀")
            if kc is not None and kc >= 0.5 and re.search(r"내려|내렸|하락|급락", sy) and not re.search(r"올라|올랐|상승|반등", sy):
                add("두뇌 첫 줄 방향", "오늘 맨 위 문장", tx, f"지금 코스피 {kc:+.2f}% 인데 「내림」")
        T.append(("오늘 맨 위 문장", tx))
    kdd = next((m.get("dd") for m in B.get("markets") or [] if m.get("key") == "kospi"), None)
    streak = {}
    for where, t in T:
        for s in sentences(t):
            if kdd is not None:
                for m in re.finditer(r"코스피[^.]{0,20}고점(?:보다|대비)[^.]{0,12}?[−\-](\d+(?:\.\d+)?)%", s):
                    if abs(float(m.group(1)) - abs(kdd)) > 1.5 and "11/" not in s[:m.start()]:
                        add("낙폭 다름", where, s, f"코스피 1년 고점 대비 {kdd}% (bear.json)")
            for m in re.finditer(r"코스피[^.]{0,40}?(?:(\d{1,2})/(\d{1,2})[^.]{0,30}?)?(\d+)(?:거래)?일(?:째)?\s?(?:연속\s?)?(?:올|상승|오름)", s):
                streak.setdefault(m.group(3), []).append(where)
    if len(streak) > 1:
        add("연속 일수 엇갈림", " · ".join(sorted({w for v in streak.values() for w in v}))[:120], " / ".join(f"{k}일째: {len(v)}곳" for k, v in streak.items()), "같은 날 기준이면 같은 숫자로(live_kr 종가 등락으로 셈)")
    qa_ = jread(os.path.join(MSR, "market", "qa.json"), {}) or {}
    ref_d = S.get("asof") or ""
    if ref_d:
        # 🔧 12/21: 기준일 바로 앞 「거래일(평일)」보다 옛 근거만 묵음 — 월요일에 금요일 종가 근거를 묵음으로 잡던 주말 가짜 경보 · 달·해 넘김도 날짜로 비교
        ref = dt.date(int(ref_d[:4]), int(ref_d[5:7]), int(ref_d[8:10]))
        # 🔧 12/28 자가 업그레이드: 주말뿐 아니라 한국 거래소 휴장일도 건너뜀 — 성탄 휴장(12/25 금) 뒤 월요일에 12/24(바로 앞 거래일) 근거를 묵음으로 잡던 가짜 경보
        #    holidays 패키지가 있으면 XKRX 휴장표, 없으면 양력 고정 휴장일만(음력·대체휴일은 빠짐 → 경보가 덜 나는 쪽)
        try:
            import holidays as _hol
            _kh = _hol.financial_holidays("XKRX", years=[ref.year - 1, ref.year])
            _closed = lambda d: d in _kh
        except Exception:
            _closed = lambda d: (d.month, d.day) in {(1, 1), (3, 1), (5, 1), (5, 5), (6, 6), (8, 15), (10, 3), (10, 9), (12, 25), (12, 31)}
        prev = ref - dt.timedelta(days=1)
        while prev.weekday() >= 5 or _closed(prev):
            prev -= dt.timedelta(days=1)

        def _d(a, b):
            y = ref.year - (1 if a > ref.month else 0)
            try:
                return dt.date(y, a, b)
            except ValueError:
                return None
        for it in qa_.get("items") or []:
            src = str(it.get("src") or "")
            ds = [x for x in (_d(int(a), int(b)) for a, b in re.findall(r"(?<![\d/])(1[0-2]|[1-9])/(\d{1,2})(?![\d/])", src)) if x]
            if str(it.get("at") or "")[:10] >= ref_d:   # 그 뒤에 다시 쓴 답(근거 줄만 옛것)은 봐줌
                continue
            if ds and max(ds) < prev:
                add("근거 묵음", "고객 질문 답 「" + str(it.get("q"))[:24] + "」", src, f"근거 날짜가 판정 기준일({ref_d})보다 이틀 넘게 앞 — 지난 종가로 다시 쓰기")
    out = {"at": dt.datetime.now(KST).strftime("%Y-%m-%d %H:%M"), "ok": not probs, "n": len(probs), "problems": probs[:40], "checked": len(T), "src": ats,
           "say": {"at": S.get("at"), "word": S.get("word"), "markets": [{k: m.get(k) for k in ("key", "share_txt", "line", "dist")} for m in S.get("markets") or []]},
           "stale": stale[:20], "facts_hist": FH,
           "note": "원본 say.json 과 아침판·고객 질문 답·오늘 한 장 글을 맞춰 본 결과 · 찾기만 함 · stale = 종가 뒤 새 선이 나오기 전에 쓴 글(틀린 게 아니라 묵은 것 · 고객 답은 2시간 넘으면 problems 로)"}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    old = old0
    if {k: v for k, v in old.items() if k != "at"} != {k: v for k, v in out.items() if k != "at"}:   # 내용이 같으면 안 씀(커밋이 안 생기게)
        json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("🗣 말 맞춤:", "문제 없음" if not probs else f"{len(probs)}건", "· 글", len(T), "개")
    for p in probs[:12]:
        print("  ·", p["k"], "|", p["where"], "|", p["text"][:70], "→", p["want"])
    return 0


if __name__ == "__main__":
    sys.exit(main())
