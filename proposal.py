"""
📝 제안서 기본폼 — 매일 아침 시황이 나오면 그에 맞춘 투자제안서 9종을 미리 만들어 둔다 (10/28 사용자)
  「매일 아침 시황이 나오면 그거에 맞게 주식(국내만, 해외도) 포트 제안서, 개인연금, dc, irp, 국고채, 미국채, 브라질국채, els
   각 투자제안서를 미리 만들어 기본폼을 만들어 놓으면 더 사용량이 줄겠지」
  · AI(API) 안 씀 — 시황리포트·포트·상품 자료를 규칙으로 조립만 함 → 돈 0원
  · 앱 📝 제안서 탭이 이 파일을 읽어 고객 이름·제안자·소속·상품·금액만 넣으면 한 장(전송용)·풀버전 PDF·PPT 를 휴대폰에서 바로 만듦
  · 문장은 PPT 체(~임) · 중학생도 읽히게 · 사라는 뜻 아님(참고용) 고지 포함
  읽는 것: archive/market/*_AM/data.json(아침 시황) · archive/x/pbbrief.json(장중 매시간) · archive/x/products.json(채권·ELS)
           archive/x/brl_live.json · archive/x/live_kr.json · archive/x/live_us.json · archive/x/prob_sec.json
           market-strategy-report/market/port.json·conc.json (_src 에 있으면 그것, 없으면 GitHub 원본)
  쓰는 것: archive/x/proposal.json
  python proposal.py
"""
import datetime as dt
import glob
import json
import os
import re
import urllib.request

KST = dt.timezone(dt.timedelta(hours=9))
NOW = dt.datetime.now(KST)
X = os.path.join("archive", "x")
OUT = os.path.join(X, "proposal.json")
RAW = "https://168-110-49-71.sslip.io/market/"


def jl(p, d=None):
    try:
        return json.load(open(p, encoding="utf-8"))
    except Exception:
        return d


def remote(name):
    """포트 자료: collect 잡은 _src 에 받아 둔 것을, 아니면 GitHub 원본을"""
    for p in (os.path.join("_src", "market-strategy-report", "market", name),):
        if os.path.exists(p):
            return jl(p, {}) or {}
    try:
        with urllib.request.urlopen(RAW + name, timeout=20) as r:
            return json.loads(r.read().decode("utf-8"))
    except Exception as e:
        print("못 받음", name, e)
    # 서버를 못 읽으면 30분마다 받아 두는 사본(archive/mb ← 오라클 서버)
    return jl(os.path.join("archive", "mb", "market", name), {}) or {}


def strip(t):
    t = re.sub(r"<[^>]+>", "", re.sub(r"<br\s*/?>", " ｜ ", str(t or ""), flags=re.I)).replace("&nbsp;", " ").replace("\n", " ")
    return re.sub(r"\s+", " ", t).strip()


def r1(v, d=1):
    return None if v is None else round(float(v), d)


def sg(v, d=1):
    if v is None:
        return "–"
    s = f"{v:+.{d}f}%"
    return s.replace("-", "−")


def comma(v, d=0):
    if v is None:
        return "–"
    return f"{v:,.{d}f}"


def md(d):
    d = str(d or "")
    return f"{int(d[5:7])}/{int(d[8:10])}" if len(d) >= 10 else d


# ───────── 공통 재료 ─────────
def morning():
    # 📅 11/28 아침판(AM)만 보던 것 → 휴장판(HOL)·주간판(WK)도 (사용자 「모든 것의 정상화」 — 11/24 AM 뒤 판이 없어 제안서·채권 보고서가 「11/24 아침 시황」에 멈춰 있었음)
    #    같은 양식(data.json 키 동일 확인) · 폴더 이름(날짜_판) 순서상 가장 새 날짜 것
    ms = sorted(glob.glob(os.path.join("archive", "market", "20*_AM", "data.json")) + glob.glob(os.path.join("archive", "market", "20*_HOL", "data.json")) + glob.glob(os.path.join("archive", "market", "20*_WK", "data.json")),
                key=lambda f: os.path.basename(os.path.dirname(f))[:10])
    return (jl(ms[-1], {}) if ms else {}) or {}


D = morning()
PB = jl(os.path.join(X, "pbbrief.json"), {}) or {}
PR = jl(os.path.join(X, "products.json"), {}) or {}
BL = jl(os.path.join(X, "brl_live.json"), {}) or {}
LK = jl(os.path.join(X, "live_kr.json"), {}) or {}
LU = jl(os.path.join(X, "live_us.json"), {}) or {}
PS = jl(os.path.join(X, "prob_sec.json"), {}) or {}
PORT = remote("port.json")
CONC = remote("conc.json")
SAY = remote("say.json")          # 🗣 11/29 오늘 판정 원본(앱 오늘 화면·하락장 계기판이 읽는 것) — 제안서도 같은 말을 하게
SAY_US = SAY.get("us") or {}
SAY_USM = next((m for m in (SAY.get("markets") or []) if m.get("key") == "us"), {}) or {}
SAY_KR = next((m for m in (SAY.get("markets") or []) if m.get("key") == "kospi"), {}) or {}
SAY_KQ = next((m for m in (SAY.get("markets") or []) if m.get("key") == "kosdaq"), {}) or {}


def kr_shares():
    """🇰🇷 11/29 사용자 「1번으로」 — 국내 주식 칸은 앱 오늘 화면 규칙 그대로: 코스피·코스닥 주식 몫(0~100%)을 따로
       (say.json 이 없을 때만 예전처럼 코스피 200일선 위 100 · 아래 50)"""
    sh = SAY.get("shares") or {}
    ks = sh.get("kospi", SAY_KR.get("share"))
    qs = sh.get("kosdaq", SAY_KQ.get("share"))
    if ks is None:
        ks = 100 if KR_UP else 50
    if qs is None:
        qs = ks
    return float(ks), float(qs)


def kr_rule_lines():
    """코스피·코스닥 한 줄씩 — 오늘 화면과 같은 선·같은 조건"""
    out = []
    for m, nm in ((SAY_KR, "코스피"), (SAY_KQ, "코스닥")):
        if not m:
            continue
        cl, ln = m.get("close"), m.get("line")
        pos = f"{m.get('line_name', '기준선')}({m.get('line_txt', '').split(' ')[-1]})보다 {abs((cl / ln - 1) * 100):.1f}% {'아래' if cl < ln else '위'}" if cl and ln else ""
        nxt = [st.get("cond") for st in (m.get("steps") or []) if not st.get("now") and st.get("dir") == "up"]
        out.append(f"{nm}: {pos} → 오늘 판정 {m.get('share_txt', '')}" + (f" · 다시 담는 순서: " + " → ".join(nxt) if nxt else ""))
    return out
LEDGER = jl(os.path.join(X, "..", "market", "ledger.json"), {}) or {}

REG = CONC.get("regime") or {}
US_UP = bool(REG.get("up", True))           # 🟢 S&P500 200일선 위(3일 확인)
KR_UP = bool(REG.get("kospi_up", False))    # 코스피 200일선 위
SPX_GAP = REG.get("gap")
KR_GAP = REG.get("kospi_gap")

SCEN = LEDGER.get("scenarios") or []
SC = {s.get("code"): s.get("pct", 0) for s in SCEN}
RATE_UP = SC.get("A", 0)                    # 금리가 더 오르는 경우
RATE_DOWN = SC.get("C", 0) + SC.get("B", 0)  # 경기 둔화 + 금리 안정 → 금리 하락 쪽

FX = (BL.get("q") or {}).get("KRW=", {}).get("v") or (PR.get("ust") or {}).get("fx") or PORT.get("fx")
US10 = (BL.get("q") or {}).get("US10Y", {}).get("v") or (PR.get("ust") or {}).get("y10")
BR10 = (BL.get("q") or {}).get("BR10Y", {}).get("v")
USDBRL = (BL.get("q") or {}).get("BRL=", {}).get("v")

# 한국 상장 상품 (앱·리포트가 이미 쓰는 것만 — 이름이 확실한 것)
I = {
    "spx": {"code": "360750", "name": "TIGER 미국S&P500", "us": "SPY"},
    "ndx": {"code": "133690", "name": "TIGER 미국나스닥100", "us": "QQQ"},
    "k200": {"code": "102110", "name": "TIGER 200", "us": None},
    "kq": {"code": "232080", "name": "TIGER 코스닥150", "us": None},
    "gold": {"code": "0072R0", "name": "TIGER KRX금현물", "us": "GLD"},
    "cd": {"code": "499660", "name": "TIGER CD금리투자KIS(합성)", "us": "SGOV"},
    "corp": {"code": "438330", "name": "TIGER 우량회사채액티브", "us": None},
}
C = {"spx": "#2f6fdf", "ndx": "#7b5cff", "k200": "#e0533d", "kq": "#ff9f43", "gold": "#e6a817", "cd": "#3fb28f", "corp": "#1f9fb5",
     "s1": "#f08a3c", "s2": "#c9568f", "s3": "#4f8fbf", "short": "#3fb28f", "mid": "#2f6fdf", "long": "#7b5cff"}


def slot(key, pct, name, why, kind="위험", color=None, inst=None):
    i = I.get(key, {}) if inst is None else inst
    return {"k": key, "pct": round(pct, 1), "name": name, "code": i.get("code"), "inst": i.get("name"), "us": i.get("us"),
            "why": why, "kind": kind, "color": color or C.get(key, "#8899aa")}


def norm(al, total=100, step=0.5):
    """비중을 step 단위로 반올림하고 합이 total 이 되게 (가장 큰 칸이 차이를 받음)"""
    for a in al:
        a["pct"] = round(round(a["pct"] / step) * step, 1)
    diff = round(total - sum(a["pct"] for a in al), 1)
    if al and diff:
        big = max(al, key=lambda a: a["pct"])
        big["pct"] = round(big["pct"] + diff, 1)
    for a in al:
        if a["pct"] == int(a["pct"]):
            a["pct"] = int(a["pct"])
    return al


def live_idx():
    out = []
    for L in (LK, LU):
        for x in (L.get("index") or [])[:2]:
            out.append({"n": x.get("name"), "v": x.get("last"), "c": x.get("chg"), "d": L.get("date") if L is LK else x.get("date")})
    return out


def market_block():
    kp = []
    for x in live_idx():
        kp.append({"label": x["n"], "value": comma(x["v"], 2 if (x["v"] or 0) < 1000 else 0), "chg": r1(x["c"], 2), "asof": md(x.get("d"))})
    if FX:
        kp.append({"label": "달러·원", "value": comma(FX, 1), "chg": r1(((BL.get("q") or {}).get("KRW=", {}).get("chg") or 0) / FX * 100, 2) if FX else None, "asof": ""})
    if US10:
        kp.append({"label": "미국 10년 금리", "value": f"{US10:.2f}%", "chg": None, "asof": ""})
    adv = PB.get("advice") or {}
    scen = [{"code": s.get("code"), "label": s.get("label"), "pct": s.get("pct"), "color": s.get("color")} for s in SCEN if s.get("pct")]
    lead = strip((D.get("leaders") or {}).get("short"))
    one = strip(D.get("one_liner")) or strip(PB.get("one"))
    watch = [[strip(a), strip(b)] for a, b in (adv.get("watch") or [])][:3]
    if not watch:
        watch = [[strip(s.get("when")), strip(s.get("what"))] for s in (D.get("schedule") or [])[:3]]
    us_line = "🇺🇸 " + us_rule_line()
    kr_line = ("🇰🇷 한국: 코스피 " + SAY_KR.get("share_txt", "") + " · 코스닥 " + SAY_KQ.get("share_txt", "") + " (앱 오늘 판정)") if SAY_KR and SAY_KQ else (f"🇰🇷 한국: 코스피가 200일 평균선 {'위' if KR_UP else '아래'}" + (f"({sg(KR_GAP)})" if KR_GAP is not None else "") + f" → {'상승 추세' if KR_UP else '아직 회복 확인 전'}임")
    return {
        "date": D.get("date"), "edition": D.get("edition_label"), "asof": PB.get("asof") or "",
        "one": one, "talk": [strip(t) for t in (PB.get("talk") or [])][:3],
        "kpis": kp, "us_up": US_UP, "kr_up": KR_UP, "spx_gap": SPX_GAP, "kr_gap": KR_GAP,
        "trend": [us_line, kr_line],
        "lead": lead, "scen": scen, "watch": watch,
        "story": strip((D.get("story") or {}).get("title")),
        "decision": strip((D.get("summary") or {}).get("decision_line")),
    }


# ───────── 🧭 시황 테마 칸 (10/29 사용자 「지수 위주로만 단조롭지 않아? 시황을 반영한 ETF·종목은?」) ─────────
#   10/28 저녁부터 💼 기본 포트에 「섹터 칸」(주식의 20%)이 실제 돈으로 들어감 → 제안서도 그대로 따라감
#   돈은 ETF로(한 회사 소식에 덜 흔들림) · 개별 종목은 「대표 종목」으로 이름만 (킥 신호 종목 성적이 아직 검증 전이라)
THEME_TXT = {"전력·인프라": "AI 데이터센터가 전기를 많이 쓰면서 발전·송전·전력 장비 수요가 커지는 테마",
             "에너지": "유가가 높게 버티는 동안 정유·석유 회사 이익이 커지는 테마",
             "금융": "금리가 높게 유지되면 대출 이자로 버는 은행 이익이 커지는 테마",
             "반도체 (HBM)": "AI 서버용 고성능 메모리(HBM)와 반도체 장비 수요 테마",
             "광통신": "데이터센터 안 빛으로 데이터를 보내는 부품(광모듈·기판) 테마",
             "AI 소프트웨어": "AI가 퍼질수록 해킹 방어가 중요해지는 사이버보안 테마",
             "필수소비재": "경기가 흔들려도 꾸준히 팔리는 생필품·식품 회사 — 방어 역할"}
US_ETF = {"XLU": "미국 유틸리티 ETF (XLU)", "XLE": "미국 에너지 ETF (XLE)", "KBWB": "미국 은행 ETF (KBWB)", "SOXX": "미국 반도체 ETF (SOXX)",
          "CIBR": "미국 사이버보안 ETF (CIBR)", "XLP": "미국 필수소비재 ETF (XLP)"}
TCOL = ["#f08a3c", "#c9568f", "#1f9fb5", "#22a06b", "#4f8fbf", "#b08a2e", "#8a6bd1"]


def sig_txt(sig):
    sig = str(sig or "")
    if sig.startswith("강함"):
        return "강함", "최근 시장보다 강하고 상승 흐름 — 유지·늘릴 쪽"
    if sig.startswith("약함"):
        return "약함", "최근 약해 비중을 작게 · 눌림 때만 추가"
    return "보통", "시장과 비슷한 흐름"


def sleeve():
    vr = {r.get("name"): r for r in ((PORT.get("views") or {}).get("rows") or [])}
    since = (PORT.get("views") or {}).get("since")
    out = []
    for i, h in enumerate(PORT.get("hold") or []):
        nm = str(h.get("name") or "")
        if not nm.startswith("🧭") or not h.get("pct"):
            continue
        nm = nm.replace("🧭", "").strip()
        kr = h.get("kr") or []
        us = h.get("us") or []
        kre = [k for k in kr if k.get("etf")]
        krs = [k for k in kr if not k.get("etf") and k.get("name")]
        use = [u for u in us if not u.get("name") and u.get("t") in US_ETF]
        uss = [u for u in us if u.get("name")]
        lv, why = sig_txt(h.get("sig"))
        stocks = [str(u["name"]).split("(")[0].strip() for u in uss] + [str(k["name"]).replace("🌏", "").strip() for k in krs]
        out.append({"name": nm, "pct": h["pct"], "color": TCOL[len(out) % len(TCOL)], "txt": THEME_TXT.get(nm, ""),
                    "kr_etf": [{"code": k["code"], "name": k["name"]} for k in kre[:2]],
                    "us_etf": [{"t": u["t"], "name": US_ETF[u["t"]]} for u in use[:1]],
                    "stocks": list(dict.fromkeys(stocks))[:4], "sig": lv, "sig_txt": why,
                    "ret": (vr.get(nm) or {}).get("ret"), "since": since})
    return out


def themes_for(total, korean_only, us_first=False):
    """total = 이 폼에서 테마 칸에 줄 비중(%) · korean_only = 국내 상장 ETF 있는 테마만(연금·퇴직연금·국내 주식·원화 투자)
       us_first = 환전해서 투자 — 미국 상장 ETF가 있으면 그것을"""
    A = sleeve()
    if us_first:
        T = [t for t in A if t["us_etf"] or t["kr_etf"]]
        s = sum(t["pct"] for t in A) or 1
        out = []
        for t in T:
            x = dict(t)
            x["w"] = round(total * t["pct"] / s, 1)
            x["pick"] = {"code": t["us_etf"][0]["t"], "name": t["us_etf"][0]["name"], "where": "미국 상장 · 달러"} if t["us_etf"] else {"code": t["kr_etf"][0]["code"], "name": t["kr_etf"][0]["name"], "where": "국내 상장 · 원화"}
            out.append(x)
        return out
    T = [t for t in A if (t["kr_etf"] if korean_only else (t["kr_etf"] or t["us_etf"]))]
    s = sum(t["pct"] for t in A) or 1      # 전체 테마 기준 비율 — 담을 ETF 없는 테마 몫은 부풀리지 않고 코어로 돌림
    out = []
    for t in T:
        x = dict(t)
        x["w"] = round(total * t["pct"] / s, 1)
        e = (t["kr_etf"] or [None])[0] if (korean_only or t["kr_etf"]) else None
        x["pick"] = {"code": e["code"], "name": e["name"], "where": "국내 상장"} if e else {"code": t["us_etf"][0]["t"], "name": t["us_etf"][0]["name"], "where": "미국 상장 · 해외주식 계좌"}
        out.append(x)
    return out


def theme_slot(pct, th):
    return {"k": "theme", "pct": round(pct, 1), "name": "🧭 시황 테마 칸", "code": None, "inst": f"{len(th)}개 테마 ETF — " + " · ".join(t["name"] for t in th),
            "us": None, "why": "매일 아침 시황 리포트가 「돈이 몰리는 곳」으로 고른 테마 — 리포트 의견이 바뀌면 비중도 바뀜", "kind": "위험", "color": "#f08a3c"}


def theme_table(th):
    return {"title": "🧭 시황 테마 칸 — 무엇을 왜 담나", "cols": ["테마", "비중", "담을 ETF", "같은 테마 대표 종목(참고)", "최근 흐름"],
            "rows": [[t["name"], f"{t['w']:g}%", (t['pick']['name'] if t['pick']['code'] in t['pick']['name'] else f"{t['pick']['name']} ({t['pick']['code']})"), " · ".join(t["stocks"][:3]) or "–", t["sig"]] for t in th]}


# ───────── 1. 주식 — 국내만 ─────────
def kr_hot():
    for c in ((jl(os.path.join("_src", "market-strategy-report", "market", "focus.json"), {}) or remote("focus.json")).get("countries") or []):
        if c.get("k") == "KR":
            return [{"name": h.get("name"), "r1": h.get("r1"), "r5": h.get("r5"), "lead": [x.get("n") for x in (h.get("lead") or [])][:3]} for h in (c.get("hot") or [])][:3]
    return []


def f_kr_stock():
    # 🇰🇷 11/29 사용자 「1번으로」 — 오늘 화면 규칙 그대로: 코스피·코스닥 주식 몫을 따로 · 안 담는 몫은 대기 자금
    #   주식이 꽉 찬 날 기준: 코스피200 35 · 코스닥150 20 · 🧭 테마 30 · 대기 자금 15
    ks, qs = kr_shares()
    k_pct, q_pct = 35 * ks / 100, 20 * qs / 100
    mix = (k_pct + q_pct) / 55
    th = themes_for(30 * mix, True) if mix > 0 else []
    used = round(sum(t["w"] for t in th), 1)
    if used < 3:                                # 테마 칸이 3% 안 되면 0.3% 같은 자투리 칸만 생김 → 코어에 합침
        th, used = [], 0
    left = 30 * mix - used                      # 국내 상장 ETF 없는 테마 몫은 코어로(코어 비율대로)
    if k_pct + q_pct > 0:
        k_pct, q_pct = k_pct + left * k_pct / (k_pct + q_pct), q_pct + left * q_pct / (k_pct + q_pct)
    cash = 100 - k_pct - q_pct - used
    al = [slot("k200", k_pct, "코스피200 코어", f"한국 대표 200개 기업 — 오늘 판정 {SAY_KR.get('share_txt', '')}" + (f" · {SAY_KR.get('cond')}" if SAY_KR.get("cond") else "")),
          slot("kq", q_pct, "코스닥150 코어", f"코스닥 대표 150개(바이오·2차전지·기술 중소형) — 오늘 판정 {SAY_KQ.get('share_txt', '')}" + (f" · {SAY_KQ.get('cond')}" if SAY_KQ.get("cond") else ""))]
    if th:
        al.append(theme_slot(used, th))
    al.append(slot("cd", cash, "현금성 (대기 자금)", "하루만 맡겨도 CD금리만큼 이자가 붙는 ETF — 다시 담는 신호가 오면 주식으로 옮길 총알", "안전"))
    al = norm([a for a in al if a["pct"] > 0])
    g = lambda q: next((a["pct"] for a in al if a["k"] == q), 0)
    cash = g("cd")
    eq = round(100 - cash, 1)
    hot = kr_hot()
    lines = ["앱 오늘 판정과 같은 규칙으로 짬 — 코스피·코스닥을 따로 보고, 주식으로 안 담는 몫은 대기 자금으로 둠"] + kr_rule_lines() + [
        f"그래서 지금은 주식 {eq:g}% · 대기 자금 {cash:g}% 제안임 — 신호가 하나씩 켜질 때마다 대기 자금에서 옮겨 담음",
        (f"🧭 시황 테마는 리포트가 고른 테마 중 국내 상장 ETF가 있는 것만, 지금 주식 비중만큼만 담음: " + ", ".join(f"{t['name']} {t['w']:g}%" for t in th)) if th else ("지금은 주식 몫이 작아 시황 테마 칸(3% 미만)은 코어에 합침" if eq > 0 else "지금은 주식 몫이 없어 시황 테마 칸도 비워 둠"),
        "개별 종목은 한 회사 소식에 크게 흔들려 돈은 ETF로 담고, 대표 종목은 참고로만 적음",
    ]
    parts = [f"코스피200 {g('k200'):g}%" if g("k200") else "", f"코스닥150 {g('kq'):g}%" if g("kq") else "", f"🧭 시황 테마 {g('theme'):g}%" if g("theme") else ""]
    tab = theme_table(th) if th else None
    return {
        "key": "kr_stock", "icon": "📈", "title": "국내 주식 포트폴리오", "short": "국내 주식", "color": "#e0533d",
        "sub": "코스피200·코스닥150 코어 + 시황 테마 ETF + 대기 자금 — 앱 오늘 판정(코스피·코스닥 따로) 기준",
        "fit": "국내 계좌로만 투자하시는 고객 · 해외 직접 투자가 부담스러운 고객",
        "headline": " + ".join(x for x in parts if x) + (" + " if any(parts) else "") + f"대기 자금 {cash:g}% 제안임",
        "points": lines, "alloc": al, "themes": th, "kr_hot": hot,
        "table": tab,
        "chart": {"type": "donut"},
        "split": None,
        "risks": ["주식은 원금 손실이 날 수 있음 — 지수가 20~30% 빠지는 해도 있음",
                  "다시 담는 신호(50일선·200일선 회복)는 늦게 켜질 수 있음 — 바닥에서 반등 첫 구간은 놓칠 수 있음",
                  "코스닥은 코스피보다 오르내림이 훨씬 큼 · 테마 ETF는 한 업종에 몰려 지수보다 크게 출렁임",
                  "판정은 매일 종가로 바뀜 — 비중도 같이 바뀜"],
        "tags": ["국내 상장", "코스피·코스닥 따로 판정", f"주식 {eq:g} · 대기 {cash:g}"],
    }


# ───────── 2. 주식 — 국내 + 해외 ─────────
def base_now():
    """💼 기본 포트 지금 몫 — 🩹 11/29 사용자 「이것도 다른 얘기 하네」
       예전엔 port.json hold(어제 종가에 들고 있던 몫)를 써서 11/24 「미국 주식 몫 절반 현금」 규칙이 빠진 채 주식 100%로 나갔음
       → 앱 오늘 화면·verdict.js 와 같은 정본: say.json us.alloc → ledger.json allocation → (없을 때만) port.json hold"""
    now = dict(SAY_USM.get("alloc") or {})
    if not now:
        now = {a.get("name"): a.get("pct") for a in (LEDGER.get("allocation") or [])}
    if not now:
        now = {h["name"]: h["pct"] for h in (PORT.get("hold") or [])}
    spx = float(now.get("S&P500 코어", 0) or 0)
    ndx = float(now.get("나스닥100 코어", 0) or 0)
    gold = float(now.get("금", 0) or 0)
    cash = float(now.get("현금·단기채", 0) or 0)
    sl = now.get("🧭 섹터 칸")
    if sl is None:
        sl = sum(v for k, v in now.items() if str(k).startswith("🧭"))
    return spx, ndx, gold, cash, round(float(sl or 0), 1)


def us_rule_line():
    """미국 줄 한 문장 — 앱 오늘 화면(say.json)과 같은 숫자·같은 말"""
    m = SAY_USM
    if not m:
        return f"미국 S&P500이 200일 평균선 {'위' if US_UP else '아래'}" + (f"({sg(SPX_GAP)})" if SPX_GAP is not None else "") + f" → {'상승 추세 유지' if US_UP else '조심 구간'}임"
    close, line = m.get("close"), m.get("line")
    gap = (close / line - 1) * 100 if close and line else SPX_GAP
    pos = f"200일 평균선({line:,.0f})보다 {abs(gap):.1f}% {'아래' if gap < 0 else '위'}" if gap is not None and line else "200일 평균선 " + ("아래" if m.get("below") else "위")
    st = m.get("share")
    if st is None or st >= 100:
        act = "미국 주식 몫을 평소대로 다 들고 감"
    elif st <= 0:
        act = "규칙대로 미국 주식 몫을 모두 현금으로 옮긴 상태임"
    else:
        act = "규칙대로 미국 주식 몫의 절반을 현금으로 옮긴 상태임"
    nxt = " · ".join(x for x in (m.get("cond"), m.get("cond2")) if x)
    return f"미국 S&P500이 {pos} → {act}" + (f" ({nxt})" if nxt else "")


def views():
    rows = sorted(((PORT.get("views") or {}).get("rows") or []), key=lambda r: -(r.get("pct") or 0))
    return [{"name": r.get("name"), "pct": r.get("pct"), "t": ", ".join(r.get("t") or [])} for r in rows[:4]]


USX = {"spx": {"code": "SPY", "name": "SPDR S&P500 ETF (SPY)", "us": "SPY"}, "ndx": {"code": "QQQ", "name": "인베스코 나스닥100 ETF (QQQ)", "us": "QQQ"},
       "gold": {"code": "GLD", "name": "SPDR 금 ETF (GLD)", "us": "GLD"}, "cd": {"code": "SGOV", "name": "아이셰어즈 0~3개월 미국 국채 ETF (SGOV)", "us": "SGOV"}}


def gl_alloc(korean_only=False, usd=False):
    """💼 기본 포트 그대로: S&P·나스닥 코어 + 🧭 시황 테마 칸 + 금 + 현금 · 한국 칸은 코어에서 떼어 줌
       usd = 환전해서 미국 상장 ETF로 (한국 칸은 원화 TIGER 200 그대로)"""
    spx, ndx, gold, cash, sl = base_now()
    th = themes_for(sl, korean_only, us_first=usd) if sl else []
    used = sum(t["w"] for t in th)
    usx = spx + ndx
    fs = spx / usx if usx else 0.5          # 🩹 11/29 S&P 코어가 0 인데 반반 나눠 S&P 1.5% 같은 이상한 칸이 생겼음 → 코어 비율대로
    spx, ndx = spx + (sl - used) * fs, ndx + (sl - used) * (1 - fs)     # 국내 상장 ETF 없는 테마 몫은 코어로
    usx = spx + ndx
    # 🇰🇷 11/29 「1번으로」 — 주식이 꽉 찬 날 기준 한국 20%(코스피200 12 + 코스닥150 8)를 미국 코어에서 떼고,
    #   미국은 미국 규칙(절반 현금 등)대로 · 한국은 코스피·코스닥 각자 오늘 판정대로 → 안 담는 몫은 현금으로
    up = ((LEDGER.get("skeleton") or {}).get("up") or {})
    usfull = float(up.get("S&P500 코어", 0) or 0) + float(up.get("나스닥100 코어", 0) or 0) or 76.0
    cut = 20 * min(1.0, usx / usfull) if usx else 0
    ks, qs = kr_shares()
    k_pct, q_pct = 12 * ks / 100, 8 * qs / 100
    cash = max(0.0, cash + cut - k_pct - q_pct)
    kwhy = lambda m, nm: f"{nm} — 오늘 판정 {m.get('share_txt', '')}" + (f" · {m.get('cond')}" if m.get("cond") else "")
    al = [slot("spx", spx - cut * fs, "미국 S&P500", "미국 대표 500개 기업 — 포트의 뼈대"),
          slot("ndx", ndx - cut * (1 - fs), "미국 나스닥100", "애플·엔비디아·마이크로소프트 같은 기술 성장주"),
          slot("k200", k_pct, "한국 코스피200", kwhy(SAY_KR, "한국 대표 200개 기업")),
          slot("kq", q_pct, "한국 코스닥150", kwhy(SAY_KQ, "코스닥 대표 150개(바이오·2차전지·기술 중소형)"))]
    if th:
        al.append(theme_slot(used, th))
    al.append(slot("gold", gold, "금", "주식이 크게 빠질 때 버팀목이 되는 보험"))
    if cash:
        al.append(slot("cd", cash, "현금·단기채", "미국 S&P500이 200일선 아래라 규칙대로 쉬어 가는 돈 — 하루만 맡겨도 이자가 붙고, 복귀 신호에 다시 주식으로", "안전"))
    if usd:
        for a in al:
            if a["k"] in USX:
                a["code"], a["inst"], a["us"] = USX[a["k"]]["code"], USX[a["k"]]["name"], USX[a["k"]]["us"]
        for a in al:
            if a["k"] in ("k200", "kq"):
                a["why"] += " · 한국 몫은 원화로 국내 계좌에서"
    return norm([a for a in al if a["pct"] > 0]), th


def f_gl_stock(usd=False):
    al, th = gl_alloc(not usd, usd)
    gold = next((a["pct"] for a in al if a["k"] == "gold"), 0)
    cash = next((a["pct"] for a in al if a["k"] == "cd"), 0)
    tp = next((a["pct"] for a in al if a["k"] == "theme"), 0)
    us = sum(a["pct"] for a in al if a["k"] in ("spx", "ndx"))
    kr = sum(a["pct"] for a in al if a["k"] in ("k200", "kq"))
    eq = us + kr + tp
    nus = sum(1 for t in th if t["pick"]["where"].startswith("미국"))
    return {
        "key": "gl_stock", "icon": "🌏", "title": "국내 + 해외 주식 포트폴리오", "short": "국내+해외 주식", "color": "#2f6fdf",
        "sub": ("💵 환전 투자 · 미국 상장 ETF" if usd else "💴 원화 투자 · 국내 상장 ETF") + " — 미국 지수 코어 + 한국 + 시황 테마 칸 + 금 (매일 아침 시황 배분표)",
        "fit": "한국·미국에 고루 나눠 투자하고 싶은 고객 · 장기 자산 증식",
        "headline": f"미국 지수 {us:g}% · 한국 {kr:g}%" + (f" · 🧭 시황 테마 {tp:g}%" if tp else "") + f" · 금 {gold:g}%" + (f" · 현금 {cash:g}%" if cash else "") + " 제안임",
        "points": [
            us_rule_line(),
            f"주식 {eq:g}% · 금 {gold:g}%" + (f" · 현금 {cash:g}%" if cash else "") + " — 주식은 미국 지수 + 한국 + 시황 테마로 한 회사·한 업종에 몰리지 않게 함",
            (f"🧭 시황 테마 {tp:g}%는 매일 아침 리포트가 「돈이 몰리는 곳」으로 고른 {len(th)}개 테마를 ETF로 담음 — 리포트 의견이 바뀌면 비중도 같이 바뀜") if th else "오늘은 시황 테마 칸이 비어 있음",
            "한국은 앱 오늘 판정대로 " + " · ".join(x for x in (f"코스피 {SAY_KR.get('share_txt', '')}" if SAY_KR else "", f"코스닥 {SAY_KQ.get('share_txt', '')}" if SAY_KQ else "") if x) + f" → 한국 {kr:g}% · 금 {gold:g}%로 큰 하락에 대비함",
            ("💵 환전해서 미국 상장 ETF로 직접 — 달러로 보유 · 매매차익은 양도소득세 22%(연 250만원 공제 · 분리과세)라 금융소득종합과세에 안 잡힘" if usd else
             "💴 원화로 국내 상장 ETF만 — 환전 없이 원화로 바로 사고팖 · 매매차익·분배금은 배당소득세 15.4%(금융소득종합과세 대상)"),
        ],
        "alloc": al, "themes": th,
        "table": theme_table(th) if th else None,
        "chart": {"type": "donut"},
        "risks": ["해외 자산은 환율이 오르내리면 원화 수익도 같이 변함 (원화가 강해지면 손해) — 원화 투자도 똑같음",
                  (f"주식 비중 {eq:g}%는 공격적인 편임 — 1년에 −20% 이상도 가능" if eq >= 70 else f"주식 비중 {eq:g}%라도 주식 칸 자체는 1년에 −20% 이상 빠질 수 있음 · 복귀 신호에 주식을 다시 늘리면 출렁임도 커짐"),
                  "테마 칸은 업종이 몰려 있어 지수보다 크게 출렁임 · 8주마다 지수보다 나았는지 점검해 늘리거나 줄임",
                  "배분은 매일 시황 규칙으로 바뀜 — " + (SAY_USM.get("cond") or "S&P500 200일선 기준") + (" · " + SAY_USM.get("cond2") if SAY_USM.get("cond2") else "")],
        "tags": ["💵 환전 · 미국 상장" if usd else "💴 원화 · 국내 상장", f"주식 {eq:g} · 현금 {cash:g}" if cash else "주식 꽉 채움", "🟢 상승장" if US_UP else "🔴 조심"],
        "mode": "usd" if usd else "krw",
        "taxbox": (["매매차익: 양도소득세 22% · 해마다 이익−손실 합산 250만원까지 공제 · 분리과세(금융소득종합과세 안 됨)", "배당: 미국에서 15% 떼고 들어옴", "환전 수수료가 들고, 미국 장 시간(한국 밤)에 거래", "달러로 들고 있어 원화로 바꿀 때를 고를 수 있음"] if usd else
                   ["매매차익·분배금: 배당소득세 15.4% · 금융소득 연 2,000만원 넘으면 종합과세", "환전 없이 원화로 낮(한국 장)에 바로 거래", "연금저축·IRP에도 같은 상품을 담을 수 있음", "환율 영향은 똑같이 받음(환노출)"]),
    }


# ───────── 3. 개인연금 (연금저축) ─────────
def f_pension():
    al, th = gl_alloc(True)
    return {
        "key": "pension", "icon": "🌱", "title": "개인연금(연금저축) 포트폴리오", "short": "개인연금", "color": "#3fb28f",
        "sub": "세액공제 받으며 국내 상장 ETF로 미국·한국·금에 나눠 투자",
        "fit": "노후 준비 + 연말정산 절세를 같이 원하는 고객",
        "headline": "연금저축 계좌로 같은 배분을 — 세금은 줄이고 수익은 길게 굴리는 제안임",
        "points": [
            "연금저축은 위험자산 한도가 없어 주식형 ETF로 100% 가능함 (레버리지·인버스는 안 됨)",
            "해외 주식을 직접은 못 사서 한국에 상장된 미국 지수·테마 ETF로 담음" + (f" — 시황 테마는 국내 상장 ETF가 있는 {len(th)}개({', '.join(t['name'] for t in th)})만" if th else ""),
            "운용 중 생긴 수익엔 세금이 안 붙고, 나중에 연금으로 받을 때 낮은 세율(3.3~5.5%)만 냄",
            "매년 넣은 돈 600만원까지 세액공제 — 바로 아래 계산 참고",
        ],
        "alloc": al, "themes": th, "table": theme_table(th) if th else None,
        "tax": {"kind": "pension", "limit": 600, "rates": [[16.5, "총급여 5,500만원 이하"], [13.2, "총급여 5,500만원 초과"]],
                "note": "연금저축 600만 + IRP 합쳐 연 900만원까지 · 2026년 현행 세법 기준(바뀔 수 있음)"},
        "chart": {"type": "donut"},
        "risks": ["55세 이후·가입 5년 이상이어야 연금으로 받을 수 있음",
                  "중간에 깨면 공제받은 세금을 기타소득세(16.5%)로 다시 냄",
                  "ETF는 원금 손실이 날 수 있음"],
        "tags": ["세액공제", "과세이연", "국내 상장 ETF"],
    }


# ───────── 4·5. 퇴직연금 DC · IRP (위험자산 70% 한도) ─────────
def retire_alloc():
    al0, th = gl_alloc(True)
    risky = [a for a in al0 if a["kind"] == "위험"]
    tot = sum(a["pct"] for a in risky) or 1
    cap = 70 if US_UP else 55
    out = []
    for a in risky:
        b = dict(a)
        b["pct"] = round(a["pct"] * min(1, cap / tot), 1)
        out.append(b)
    norm(out, min(cap, tot))
    safe = 100 - sum(a["pct"] for a in out)
    out.append(slot("corp", safe / 2, "우량 회사채", "신용 좋은 회사채에 나눠 투자 — 예금보다 조금 높은 이자", "안전"))
    out.append(slot("cd", safe / 2, "CD금리 (현금성)", "매일 이자가 붙는 현금성 ETF — 언제든 갈아탈 수 있음", "안전"))
    out = norm(out)
    tp = next((a["pct"] for a in out if a["k"] == "theme"), 0)
    s0 = sum(t["w"] for t in th) or 1
    th = [dict(t, w=round(t["w"] * tp / s0, 1)) for t in th]
    return out, cap, th


def f_dc():
    al, cap, th = retire_alloc()
    risky = sum(a["pct"] for a in al if a["kind"] == "위험")
    return {
        "key": "dc", "icon": "🏢", "title": "퇴직연금 DC형 포트폴리오", "short": "DC", "color": "#4f8fbf",
        "sub": "회사가 넣어 준 퇴직금을 내가 굴리는 계좌 — 위험자산 70% 한도 안에서",
        "fit": "DC형 퇴직연금 가입 직장인 · 예금에만 넣어 두고 계신 분",
        "headline": f"위험자산 {risky:g}% · 안전자산 {100 - risky:g}% — 한도(70%) 안에서 시황 배분을 그대로 줄여 담는 제안임",
        "points": [
            "DC형은 운용 결과가 내 퇴직금이 됨 — 예금만 두면 물가를 못 따라갈 수 있음",
            "법으로 주식형(위험자산)은 70%까지 · 나머지 30%는 채권·현금성(안전자산)으로 채움",
            ("미국 시장이 상승 추세라 한도(70%)까지 채움" if US_UP and risky >= 69.5 else f"오늘 판정(미국·코스피·코스닥 각자 규칙)대로 위험자산을 {risky:g}%로 낮춤 (한도 70%)"),
            "회사가 넣는 돈과 별개로 내가 더 넣으면 IRP처럼 세액공제됨",
        ],
        "alloc": al, "themes": th, "table": theme_table(th) if th else None,
        "chart": {"type": "donut", "split": True},
        "risks": ["원리금 보장 상품이 아님 — 손실이 나면 퇴직금이 줄어듦",
                  "위험자산 70% 한도는 매수할 때 기준 — 주가가 오르면 넘을 수 있어 1년에 한 번 맞춰 줌",
                  "퇴직 전 중도 인출은 무주택 주택 구입 등 법정 사유만 가능"],
        "tags": ["위험 70% 한도", "안전 30%", "연 1회 리밸런싱"],
    }


def f_irp():
    al, cap, th = retire_alloc()
    risky = sum(a["pct"] for a in al if a["kind"] == "위험")
    return {
        "key": "irp", "icon": "🛡️", "title": "IRP(개인형 퇴직연금) 포트폴리오", "short": "IRP", "color": "#7b5cff",
        "sub": "연 900만원까지 세액공제 · 위험자산 70% 한도",
        "fit": "연말정산 절세 + 퇴직금 운용이 필요한 고객 · 연금저축 600만원을 이미 채운 고객",
        "headline": f"IRP로 위험 {risky:g}% · 안전 {100 - risky:g}% — 세액공제 최대 148.5만원(연 900만 납입 시)과 함께 굴리는 제안임",
        "points": [
            "연금저축과 합쳐 연 900만원까지 세액공제 — 연금저축 600만 + IRP 300만 조합이 흔함",
            "퇴직금을 IRP로 받으면 퇴직소득세를 바로 안 내고 연금으로 받을 때 30~40% 덜 냄",
            "주식형은 70%까지 · 나머지는 채권·현금성 · 예금·ELB 같은 원리금보장 상품도 안전 칸에 넣을 수 있음",
            ("미국 상승 추세라 한도까지 채움" if US_UP and risky >= 69.5 else f"오늘 판정(미국·코스피·코스닥 각자 규칙)대로 위험자산 {risky:g}%로 낮춤 (한도 70%)"),
        ],
        "alloc": al, "themes": th, "table": theme_table(th) if th else None,
        "tax": {"kind": "irp", "limit": 900, "rates": [[16.5, "총급여 5,500만원 이하"], [13.2, "총급여 5,500만원 초과"]],
                "note": "연금저축과 합산 연 900만원 · 2026년 현행 세법 기준(바뀔 수 있음)"},
        "chart": {"type": "donut", "split": True},
        "risks": ["55세 전 해지하면 세액공제 받은 금액에 16.5% 기타소득세",
                  "IRP는 일부만 찾을 수 없어(법정 사유 제외) 급한 돈은 넣지 않는 것이 좋음",
                  "ETF·채권형은 원금 손실이 날 수 있음"],
        "tags": ["세액공제 900만", "위험 70% 한도", "퇴직금 이전"],
    }


# ───────── 6. 국고채 ─────────
def bond_mix():
    """금리 시나리오 → 단기·중기·장기 비중"""
    if RATE_DOWN >= 50:
        return 20, 30, 50, "금리가 내려갈 가능성이 크다고 보여 장기채(값이 더 크게 오름) 비중을 높임"
    if RATE_UP >= 45:
        return 50, 30, 20, f"시황리포트가 「금리가 더 오르는 경우」를 {RATE_UP}%로 가장 높게 봐서 단기 위주로 안전하게 감"
    return 35, 35, 30, "금리 방향이 반반이라 단기·중기·장기를 고르게 나눔"


# ───────── 11/12 사용자 「제안서에서 상품 고르면 왜 회차나 다른 채권들 선택이 안 되니?」 ─────────
# 채권·ELS 폼은 그동안 기간별 1등만 자동으로 골라 PB가 바꿀 수 없었음 → 고를 수 있는 후보 전체(cands)를 같이 실어 보냄
# 앱(propose.js)에서 PB가 회차·종목을 골라 비중을 적으면 그걸로 제안서·계산서를 다시 짬 (계산 재료 s 는 proposal_mkt 가 붙임)
def yrs_of(b):
    return (b.get("yrs") or 0) + (b.get("days") or 0) / 365


def krw_entry(b, k="c", lab=None):
    yrs = yrs_of(b)
    bk = b.get("kind") or "채권"
    return {"k": k, "pct": 0, "name": lab or f"{bk} · {yrs:.1f}년", "code": b.get("code"), "inst": b.get("name"), "us": None,
            "why": f"세후 {b['after']:.2f}% (은행 예금으로 치면 {b['bank']:.2f}%) · 만기 {b['mat']}" + ("" if bk == "국채" else f" · {b.get('risk') or ''}"),
            "kind": "안전", "color": C.get(k, "#1f9fb5"),
            "y": b.get("after"), "bank": b.get("bank"), "buy": b.get("buy"), "px": b.get("px"), "mat": b.get("mat"), "yrs": round(yrs, 1), "cpn": b.get("cpn"),
            "id": b.get("code") or b.get("name"), "bk": bk, "risk": b.get("risk")}


def ust_entry(b, k="c", lab=None, sold=True):
    try:
        yrs = (dt.date.fromisoformat(b["mat"]) - NOW.date()).days / 365.25
    except Exception:
        yrs = 0
    ytm = b.get("ytm") if b.get("ytm") is not None else b.get("y")
    nm = b.get("name") or b.get("nm")
    return {"k": k, "pct": 0, "name": lab or f"미국채 · {yrs:.1f}년", "code": b.get("cu"), "inst": nm, "us": None,
            "why": f"달러 기준 연 {ytm:.2f}% · 표면금리 {b.get('cpn')}% · 만기 {b.get('mat')}" + ("" if sold else " · 판매 목록 밖(창구 확인)"), "kind": "안전", "color": C.get(k, "#2f6fdf"),
            "y": ytm, "mat": b.get("mat"), "cpn": b.get("cpn"), "yrs": round(yrs, 1),
            "id": nm, "bk": "판매 중" if sold else "전체 미국채", "sold": sold}


def brl_entry(a=None, u=None, k="c", lab=None):
    if a is not None:      # 헤알 국채 NTN-F(연 10% 이표) · LTN(이자 없이 싸게 사서 만기에 액면)
        code = a["code"]
        nm = f"{code} {a['mat'][:4]}년 {int(a['mat'][5:7])}월 만기" + (" (연 10% 이표)" if code == "NTN-F" else " (무이표 · 할인채)")
        return {"k": k, "pct": 0, "name": lab or ("헤알 국채 " + code), "code": None, "inst": nm, "us": None,
                "why": f"헤알 기준 연 {a['r']:.2f}% · 개인 이자·차익·환차익 비과세(한-브라질 조세협약)", "kind": "위험", "color": "#22a06b",
                "y": r1(a["r"], 2), "mat": a["mat"], "cur": "BRL", "bt": code, "id": f"{code}-{a['mat']}", "bk": "헤알 " + code}
    return {"k": k, "pct": 0, "name": lab or "달러표시 브라질 국채", "code": u.get("isin"), "inst": u.get("name"), "us": None,
            "why": f"달러 기준 연 {u['ytm']:.2f}% · 헤알 환율 걱정 없이 달러로 받음 (세금은 창구 확인)", "kind": "위험", "color": "#e6a817",
            "y": r1(u["ytm"], 2), "mat": u.get("mat"), "cur": "USD", "bt": "USD", "id": u.get("isin") or u.get("name"), "bk": "달러표시"}


def els_entry(e, k="c", lab=None, color="#2f6fdf", why=None):
    ki = e.get("ki")
    pp = e.get("t") == "ELB" or (e.get("pp") or 0) >= 100
    idx = (not pp) and all(u.strip() in INDEX_UA for u in (e.get("ua") or "").split(","))
    return {"k": k, "pct": 0, "name": lab or ("원금지급형 ELB" if pp else "지수형 ELS" if idx else "종목형 ELS"), "code": e.get("isin"), "inst": e.get("n"), "us": None,
            "why": f"연 {e['cpn']:g}% · 기초자산 {e.get('ua')} · " + (f"손실 기준선(KI) {ki:g}%" if ki else "원금 지급형") + f" · 청약 마감 {md(e.get('e'))}",
            "kind": "안전" if pp else "위험", "color": color, "y": e.get("cpn"), "ua": e.get("ua"), "ki": ki, "desc": strip(e.get("desc")), "mat": e.get("mat"), "cyc": e.get("cyc"), "end": e.get("e"),
            "id": e.get("isin") or e.get("n"), "bk": "ELB" if pp else "지수형" if idx else "종목형", "pp": pp}


def f_ktb():
    ks = [b for b in (PR.get("krw") or []) if b.get("kind") == "국채" and b.get("after") is not None]
    def best(lo, hi):
        c = [b for b in ks if lo <= (b.get("yrs") or 0) + (b.get("days") or 0) / 365 < hi]
        return max(c, key=lambda b: b.get("after") or 0) if c else None
    picks = [("short", "단기 (5년 안)", best(0, 5.01)), ("mid", "중기 (5~15년)", best(5.01, 15)), ("long", "장기 (15년 넘게)", best(15, 99))]
    s, m, l = bond_mix()[:3]
    why = bond_mix()[3]
    pcts = {"short": s, "mid": m, "long": l}
    al, rows = [], []
    for k, lab, b in picks:
        if not b:
            continue
        al.append(dict(krw_entry(b, k, lab), pct=pcts[k]))
        rows.append([lab, b.get("name"), f"{b['buy']:.3f}%", f"{b['after']:.2f}%", f"{b['bank']:.2f}%", b.get("mat"), f"{comma(b.get('px'))}원"])
    tot = sum(a["pct"] for a in al) or 1
    for a in al:
        a["pct"] = a["pct"] * 100 / tot
    norm(al)
    avg = sum(a["pct"] * (a.get("y") or 0) for a in al) / 100 if al else None
    avgb = sum(a["pct"] * (a.get("bank") or 0) for a in al) / 100 if al else None
    curve = sorted(ks, key=lambda b: (b.get("yrs") or 0) + (b.get("days") or 0) / 365)
    return {
        "key": "ktb", "icon": "🏛️", "title": "국고채 투자 제안", "short": "국고채", "color": "#1f9fb5",
        "sub": "대한민국 정부가 갚는 가장 안전한 채권 — 세후 수익률 높은 것으로",
        "fit": "예금보다 높은 이자 + 원금 안정성을 원하는 고객 · 금융소득종합과세 대상 고객",
        "headline": (f"국고채 3개로 나눠 평균 세후 {avg:.2f}%(예금 환산 {avgb:.2f}%) 제안임" if avg else "국고채 제안임"),
        "points": [
            why,
            "표면금리가 낮은 옛날 국고채는 싸게 사서 만기에 액면을 받는 차익이 비과세 → 세후 수익률이 높음",
            "중간에 팔 수도 있음 — 금리가 내리면 값이 올라 이자 + 차익을 같이 얻음",
            f"미래에셋증권이 지금 파는 국고채 {len(ks)}개 중 기간별 세후 1등만 골랐음",
        ],
        "alloc": al,
        "avg": r1(avg, 2), "avg_bank": r1(avgb, 2),
        "table": {"title": "고른 국고채", "cols": ["구분", "종목", "매수 금리", "세후", "예금 환산", "만기", "단가(1만원당)"], "rows": rows},
        "chart": {"type": "bar", "title": "남은 기간별 세후 수익률 (지금 파는 국고채)", "unit": "%",
                  "labels": [f"{(b.get('yrs') or 0)}년" for b in curve], "vals": [b.get("after") for b in curve],
                  "hl": [b.get("name") in [a["inst"] for a in al] for b in curve]},
        "risks": ["만기 전에 팔면 그날 금리에 따라 이익·손실이 날 수 있음 (금리가 오르면 값이 내림)",
                  "장기채일수록 금리 변화에 값이 크게 움직임",
                  "예금자보호 대상은 아니지만 정부가 원리금을 갚음"],
        "tags": ["정부 보증", "분리과세 X · 차익 비과세", "기간 분산"],
        "cands": [krw_entry(b) for b in sorted([b for b in (PR.get("krw") or []) if b.get("after") is not None and b.get("px")],
                                               key=lambda b: ({"국채": 0, "공사채·지방채": 1, "회사채": 2}.get(b.get("kind"), 3), yrs_of(b)))],
    }


# ───────── 7. 미국채 ─────────
def f_ust():
    u = PR.get("ust") or {}
    it = sorted(u.get("items") or [], key=lambda b: b.get("mat") or "")
    def yrs(b):
        try:
            return (dt.date.fromisoformat(b["mat"]) - NOW.date()).days / 365.25
        except Exception:
            return 0
    def best(lo, hi):
        c = [b for b in it if lo <= yrs(b) < hi]
        return max(c, key=lambda b: b.get("ytm") or 0) if c else None
    s, m, l, why = bond_mix()
    picks = [("short", "단기 (3년 안)", best(0, 3), s), ("mid", "중기 (3~12년)", best(3, 12), m), ("long", "장기 (12년 넘게)", best(12, 99), l)]
    al, rows = [], []
    for k, lab, b, p in picks:
        if not b:
            continue
        al.append(dict(ust_entry(b, k, lab), pct=p, code=None))
        rows.append([lab, b.get("name"), f"{b['cpn']}%", f"{b['ytm']:.2f}%", b.get("mat"), f"{yrs(b):.1f}년"])
    tot = sum(a["pct"] for a in al) or 1
    for a in al:
        a["pct"] = a["pct"] * 100 / tot
    norm(al)
    avg = sum(a["pct"] * (a.get("y") or 0) for a in al) / 100 if al else None
    h = (PR.get("ust_hist") or {})
    y10 = (h.get("y10") or [])[-260:]
    fxh = (h.get("usdkrw") or [])[-260:]
    return {
        "key": "ust", "icon": "💵", "title": "미국 국채 투자 제안", "short": "미국채", "color": "#2f6fdf",
        "sub": "세계에서 가장 안전한 달러 자산 — 이자 + 환율 두 가지로 수익",
        "fit": "달러 자산을 늘리고 싶은 고객 · 원화 약세(환율 상승)에 대비하려는 고객",
        "headline": (f"미국채 {len(al)}개로 나눠 달러 기준 평균 연 {avg:.2f}% 제안임" if avg else "미국채 제안임"),
        "points": [
            why,
            f"지금 미국 10년 금리 {US10:.2f}% · 달러 {comma(FX, 1)}원" if US10 and FX else "미국 금리·환율은 매일 바뀜",
            "표면금리가 낮은 채권은 싸게 사서 만기 차익이 커 세금이 유리함 (차익·환차익 비과세, 이자만 15.4%)",
            "원화가 약해지면(환율 상승) 환차익이 더해지는 「보험」 역할을 함",
        ],
        "alloc": al,
        "avg": r1(avg, 2), "fx": r1(FX, 1),
        "table": {"title": "고른 미국채 (미래에셋 판매정보 " + md(u.get("date")) + ")", "cols": ["구분", "종목", "표면금리", "달러 수익률", "만기", "남은 기간"], "rows": rows},
        "chart": {"type": "line", "title": "미국 10년 국채금리 · 1년", "unit": "%", "labels": [x[0] for x in y10], "vals": [x[1] for x in y10],
                  "chart2": {"title": "달러·원 환율 · 1년", "unit": "원", "labels": [x[0] for x in fxh], "vals": [x[1] for x in fxh]}},
        "risks": ["환율이 내리면(원화 강세) 원화로 바꿀 때 손해가 날 수 있음",
                  "만기 전에 팔면 금리에 따라 값이 오르내림",
                  "장외 거래라 최소 금액·매매 시간이 정해져 있음"],
        "tags": ["달러 자산", "AA+ 국가", "환차익 비과세"],
        "cands": ust_cands(it),
    }


def ust_cands(it):
    out, seen = [], set()
    for b in it:
        if b.get("ytm") is None:
            continue
        out.append(ust_entry(b))
        seen.add(b.get("name"))
    # 판매 목록 밖 미국채(재무부 전체) — 이표채(N·B)만 · 3개월 넘게 남은 것 · 같은 만기 달엔 표면금리 낮은 것 하나(차익 비과세가 커서 세후 유리)
    best = {}
    for b in ((PR.get("ust_all") or {}).get("items") or []):
        if b.get("k") not in ("N", "B") or b.get("y") is None or b.get("nm") in seen:
            continue
        try:
            if (dt.date.fromisoformat(b["mat"]) - NOW.date()).days < 92:
                continue
        except Exception:
            continue
        m = b["mat"][:7]
        if m not in best or (b.get("cpn") or 0) < (best[m].get("cpn") or 0):
            best[m] = b
    for m in sorted(best):
        out.append(ust_entry(best[m], sold=False))
    for c in out:          # 무게 줄이기 — 앱에서 안 쓰는 칸
        for q in ("us", "code", "color"):
            c.pop(q, None)
    return out


# ───────── 8. 브라질 국채 ─────────
def f_brl():
    anb = PR.get("anb") or []
    ntnf = sorted([a for a in anb if a.get("code") == "NTN-F"], key=lambda a: a.get("mat"))
    pick = None
    for a in ntnf:     # 5~9년 사이 가장 높은 금리 (미래에셋이 흔히 파는 구간)
        y = int(a["mat"][:4]) - NOW.year
        if 4 <= y <= 9 and (pick is None or a["r"] > pick["r"]):
            pick = a
    pick = pick or (ntnf[len(ntnf) // 2] if ntnf else None)
    usd = sorted(BL.get("usd") or [], key=lambda b: -(b.get("ytm") or 0))
    upk = None
    for b in sorted(BL.get("usd") or [], key=lambda b: b.get("mat") or ""):
        y = int(b["mat"][:4]) - NOW.year
        if 3 <= y <= 12:
            upk = b if upk is None or b["ytm"] > upk["ytm"] else upk
    upk = upk or (usd[0] if usd else None)
    al = []
    if pick:
        al.append(dict(brl_entry(a=pick, k="brlf"), pct=70))
    if upk:
        al.append(dict(brl_entry(u=upk, k="brlu"), pct=30))
    tot = sum(a["pct"] for a in al) or 1
    for a in al:
        a["pct"] = a["pct"] * 100 / tot
    norm(al)
    fx = (PR.get("brl") or {}).get("fx") or []
    fx = fx[-260:]
    f1 = fx[0][1] if fx else None
    fN = fx[-1][1] if fx else None
    ntn_rows = [["NTN-F " + a["mat"][:4], "연 10% · 6개월마다", f"{a['r']:.2f}%", a["mat"]] for a in ntnf]
    return {
        "key": "brl", "icon": "💱", "title": "브라질 국채 투자 제안", "short": "브라질국채", "color": "#22a06b",
        "sub": "높은 이자(연 14~15%) + 개인 비과세 — 대신 환율이 크게 움직임",
        "fit": "금융소득종합과세가 부담인 자산가 · 높은 이자를 원하고 환율 변동을 견딜 수 있는 고객",
        "headline": (f"헤알 국채(연 {pick['r']:.1f}%) {al[0]['pct']:g}% + 달러표시({upk['ytm']:.1f}%) {al[-1]['pct']:g}% — 전체 자산의 10~20% 안에서 제안임" if pick and upk else "브라질 국채 제안임"),
        "points": [
            f"브라질 10년 금리 {BR10:.2f}% — 한국·미국보다 3배 가까이 높은 이자" if BR10 else "브라질 금리는 한국·미국보다 훨씬 높음",
            "한-브라질 조세협약으로 개인은 이자·매매차익·환차익 모두 비과세 → 금융소득종합과세에 안 잡힘",
            f"다만 헤알 환율이 1년 새 {sg((fN / f1 - 1) * 100) if f1 and fN else '크게'} 움직였음 — 환율이 이자를 까먹을 수 있어 일부를 달러표시로 섞음",
            "6개월마다 이자가 나와 생활비 계좌로 쓰기 좋음",
        ],
        "alloc": al,
        "fx": r1(fN, 2), "usdbrl": r1(USDBRL, 4),
        "table": {"title": "헤알 국채 NTN-F 금리 (ANBIMA " + md(pick["asof"] if pick else "") + ")", "cols": ["종목", "이자", "금리", "만기"], "rows": ntn_rows},
        "chart": {"type": "line", "title": "헤알·원 환율 · 1년 (원/헤알 100단위)", "unit": "원", "labels": [x[0] for x in fx], "vals": [x[1] for x in fx]},
        "risks": ["투기등급(BB) 국가 — 신용 위험이 선진국보다 큼",
                  "헤알 환율이 20~30% 빠진 해도 있음 → 원화 기준 원금 손실 가능",
                  "조세협약·세법이 바뀌면 비과세가 달라질 수 있음 · 달러표시채 세금은 창구 확인"],
        "tags": ["비과세(개인)", "고금리", "환율 위험 큼"],
        "cands": [brl_entry(a=a) for a in sorted([a for a in anb if a.get("code") in ("NTN-F", "LTN") and a.get("pu")], key=lambda a: (a["code"] != "NTN-F", a["mat"]))]
                 + [brl_entry(u=b) for b in sorted([b for b in (BL.get("usd") or []) if b.get("ytm") is not None], key=lambda b: b.get("mat") or "")],
    }


# ───────── 9. ELS ─────────
INDEX_UA = {"KOSPI200", "S&P500", "EuroStoxx50", "Nikkei225", "HSCEI"}


def f_els():
    E = [e for e in (PR.get("els") or []) if e.get("cpn") is not None]
    elb = sorted([e for e in E if e.get("t") == "ELB" or (e.get("pp") or 0) >= 100], key=lambda e: -(e.get("cpn") or 0))
    idx = [e for e in E if e.get("t") == "ELS" and all(u.strip() in INDEX_UA for u in (e.get("ua") or "").split(","))]
    idx = sorted(idx, key=lambda e: (-(e.get("cpn") or 0) / max(1, (e.get("ki") or 50)) * 40, ))
    idx_safe = sorted(idx, key=lambda e: ((e.get("ki") or 100), -(e.get("cpn") or 0)))
    stk = sorted([e for e in E if e.get("t") == "ELS" and e not in idx], key=lambda e: -(e.get("cpn") or 0))
    picks = []
    if elb:
        picks.append(("elb", "원금지급형 ELB", elb[0], 40, "#3fb28f", "원금을 지키면서 조건이 맞으면 높은 이자"))
    used = set()
    for e in idx_safe[:1] + sorted(idx, key=lambda e: -(e.get("cpn") or 0))[:2]:
        if e["isin"] in used:
            continue
        used.add(e["isin"])
        picks.append(("idx%d" % len(used), "지수형 ELS", e, 0, "#2f6fdf" if len(used) == 1 else "#7b5cff", "개별 회사가 아닌 나라 대표 지수에 걸어 상대적으로 안정적"))
        if len(used) >= 2:
            break
    left = 100 - sum(p[3] for p in picks)
    ni = sum(1 for p in picks if p[0].startswith("idx")) or 1
    picks = [(a, b, c, (left / ni if a.startswith("idx") else d), e, f) for a, b, c, d, e, f in picks]
    al = []
    for k, lab, e, p, col, why in picks:
        al.append(dict(els_entry(e, k, lab, col), pct=round(p, 1)))
    norm(al)
    rows = [[e.get("n"), e.get("ua"), f"{e['cpn']:g}%", (f"{e['ki']:g}%" if e.get("ki") else "원금지급"), strip(e.get("desc"))[:30], md(e.get("e"))] for e in sorted(E, key=lambda e: -(e.get("cpn") or 0))]
    avg = sum(a["pct"] * (a.get("y") or 0) for a in al) / 100 if al else None
    stk_line = (f"종목형(예: {stk[0].get('ua')}, 연 {stk[0]['cpn']:g}%)은 이자가 높은 만큼 손실 위험도 커서 이번 제안에선 뺐음") if stk else "종목형 ELS는 이번 제안에서 뺐음"
    return {
        "key": "els", "icon": "🎯", "title": "ELS · ELB 투자 제안", "short": "ELS", "color": "#f08a3c",
        "sub": "지금 청약 중인 상품 중 — 원금지급형 + 지수형으로 나눠 담기",
        "fit": "예금보다 높은 이자를 원하고 3년 정도 묶어 둘 수 있는 고객",
        "headline": (f"ELB {al[0]['pct']:g}% + 지수형 ELS {100 - al[0]['pct']:g}% · 조건 충족 시 평균 연 {avg:.1f}% 제안임" if al and al[0]["k"] == "elb" and avg else "ELS 제안임"),
        "points": [
            "ELS는 「주가가 많이 안 떨어지면 약속한 이자를 주는」 상품 — 6개월마다 조건을 봄",
            "원금지급형 ELB를 섞어 원금 손실 가능성을 낮춤",
            "지수형(코스피200·S&P500 등)은 개별 회사보다 덜 흔들림",
            stk_line,
        ],
        "alloc": al,
        "avg": r1(avg, 2),
        "table": {"title": f"지금 청약 중인 ELS·ELB {len(E)}개 (이자 높은 순)", "cols": ["상품", "기초자산", "연 이자", "손실 기준선", "구조", "마감"], "rows": rows},
        "chart": {"type": "bar", "title": "지금 청약 중인 상품 연 이자", "unit": "%", "labels": [e.get("n", "").replace("미래에셋증권", "").strip("()") for e in sorted(E, key=lambda e: -(e.get("cpn") or 0))],
                  "vals": [e.get("cpn") for e in sorted(E, key=lambda e: -(e.get("cpn") or 0))], "hl": [e.get("n") in [a["inst"] for a in al] for e in sorted(E, key=lambda e: -(e.get("cpn") or 0))]},
        "risks": ["ELS는 원금 보장이 안 됨 — 기초자산이 손실 기준선(KI) 아래로 떨어지고 만기에 회복 못 하면 크게 손실",
                  "6개월마다 조건이 안 맞으면 다음으로 미뤄지고, 최대 3년 묶일 수 있음",
                  "예금자보호 대상 아님 · 발행사(증권사) 신용 위험이 있음"],
        "tags": ["청약 마감 " + md(al[0]["end"]) if al else "청약 중", "원금지급형 섞음", "지수형"],
        "cands": [els_entry(e) for e in sorted(E, key=lambda e: ({"ELB": 0, "지수형": 1}.get(els_entry(e)["bk"], 2), -(e.get("cpn") or 0)))],
    }


def main():
    forms = []
    for f in (f_kr_stock, f_gl_stock, f_pension, f_dc, f_irp, f_ktb, f_ust, f_brl, f_els):
        try:
            x = f()
            if f is f_gl_stock:       # 10/29 사용자 「원화로 할지 환전해서 할지 물어보고 ETF·종목을 맞춰」
                u = f_gl_stock(True)
                x["alt"] = {"usd": {k2: u[k2] for k2 in ("sub", "headline", "points", "alloc", "themes", "table", "tags", "mode", "taxbox", "risks")}}
            if x and x.get("alloc"):
                forms.append(x)
        except Exception as e:
            print("기본폼 실패", f.__name__, repr(e))
    # 10/28 사용자 「각각 좀 전문되게」 — 상품마다 시장 분석·모의투자 계산서
    old = jl(OUT, {}) or {}
    macro = old.get("macro") or {}
    try:
        import sys
        import proposal_mkt
        macro = proposal_mkt.enrich(forms, sys.modules[__name__], macro)
    except Exception as e:
        import traceback
        traceback.print_exc()
        print("시장·계산서 붙이기 실패", repr(e))
    # 🩹 11/29 💵 환전 투자 모드는 테마가 다름(미국 상장 ETF 포함) → 「돈이 몰리는 곳」 줄도 그 모드 테마로 (앱은 alt.usd 키를 덮어씀)
    for x in forms:
        u = (x.get("alt") or {}).get("usd")
        if u and x.get("mkt") and u.get("themes"):
            names = [t["name"] for t in sorted(u["themes"], key=lambda t: -(t.get("pct") or 0))][:4]
            u["mkt"] = dict(x["mkt"], view=[("요즘 돈이 몰리는 곳: " + " · ".join(names) + " — 아래 🧭 시황 테마 칸에 ETF로 담은 테마임") if str(v).startswith("요즘 돈이 몰리는 곳") else v for v in x["mkt"]["view"]])
    out = {
        "at": NOW.strftime("%Y-%m-%d %H:%M"),
        "macro": macro,
        "basis": f"{md(D.get('date'))} {D.get('edition_label') or '아침판'} 시황 · 상품 {str(PR.get('updated') or '')[5:16].replace('-', '/')} · 시세 {PB.get('label') or ''}",
        "market": market_block(),
        "forms": forms,
        "notice": ["본 자료는 투자 권유를 위한 참고 자료이며, 투자 결과에 대한 책임은 투자자 본인에게 있음",
                   "금융투자상품은 예금자보호법에 따라 보호되지 않으며 원금 손실이 발생할 수 있음",
                   "과거 수익률·확률은 미래 수익을 보장하지 않음 · 세제는 현행 기준이며 바뀔 수 있음",
                   "가입 전 상품설명서·투자설명서를 반드시 읽어 보시기 바람"],
        "note": "AI 없이 시황·포트·상품 자료를 규칙으로 조립 · 매일 아침 + 장중 갱신",
    }
    os.makedirs(X, exist_ok=True)
    tmp = OUT + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp, OUT)
    print("제안서 기본폼", len(forms), "종 →", OUT, os.path.getsize(OUT), "bytes")


if __name__ == "__main__":
    main()
