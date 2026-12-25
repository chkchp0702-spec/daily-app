"""
🧊 12/7 냉정 분석 9차 (사용자 「4,6,11번 빼고 다 진행해」) — 오늘·시황을 PB 에게 더 쓸모 있게 하는 계산 한 곳
→ archive/x/pb_today.json   (앱 pb1207.js 가 읽음 · 돈·AI 안 씀 · 비밀 값 없음)

  ① hist   — 13곳 + VIX·원달러·미 10년물·금·유가의 최근 260개 종가 (🔦 오늘 딱 하나 다른 것: 앱이 실시간 값을 붙여 1년 순위를 다시 셈)
  ② odd    — 「1년 중 상위 2%·5% 로 드문 움직임」이 나왔던 날, 지금과 같은 꼴(고점 대비 낙폭 구간)일 때만, 그 뒤 5거래일 성적 (10년 · 같은 움직임 구간은 한 번만 셈 · 12/9)
  ③ chain  — ⛓ 밤사이 미국 업종 ETF 가 크게 움직인 다음 날 한국 같은 업종 ETF 가 같은 쪽으로 간 비율 (코스피 꼴이 지금과 같던 날만)
  ④ events — 📅 이번 주 FOMC·옵션 만기 날 전후, 지금과 같은 꼴이던 때 13곳 성적 (FOMC 날짜는 아래 표 · 만기는 달력 규칙으로 계산)
  ⑤ alert  — 📨 큰 움직임(코스피 ±2% 등)이 나오면 ntfy chkchp-ch-report 로 하루 한 번 「고객 한 장 준비됨」

원칙: 과거 기록이며 앞날 보장 아님 · 사라·팔라는 말 없음 · 자료가 모자라면 숫자를 지어내지 않고 빈칸.
꼴(낙폭 구간): 252일 최고 종가 대비 > −10% 「고점 근처」 · −10~−20% 「조정」 · −20% 이하 「하락장」 (하락장 계기판과 같은 칸)
"""
import datetime as dt
import json
import math
import os
import re
import sys
import urllib.request

OUT = "archive/x/pb_today.json"
KST = dt.timezone(dt.timedelta(hours=9))
APP = "https://chkchp0702-spec.github.io/daily-app/"

# 13곳 (say.json shares 와 같은 키) + 참고 5개
YH = {"kospi": "^KS11", "kosdaq": "^KQ11", "sp500": "^GSPC", "nasdaq": "^NDX", "nikkei": "^N225", "sox": "^SOX",
      "vix": "^VIX", "usdkrw": "KRW=X", "us10y": "^TNX", "gold": "GC=F", "wti": "CL=F"}
TC = {"shanghai": "sh000001", "shenzhen": "sz399001", "star50": "sh000688", "chinext": "sz399006",
      "hsi": "hkHSI", "hscei": "hkHSCEI", "hstech": "hkHSTECH"}
NAME = {"kospi": "코스피", "kosdaq": "코스닥", "sp500": "S&P500", "nasdaq": "나스닥100", "nikkei": "닛케이225", "sox": "미 반도체(SOX)",
        "shanghai": "상해종합", "shenzhen": "심천성분", "star50": "과창판50", "chinext": "창업판", "hsi": "항셍", "hscei": "항셍 H주", "hstech": "항셍테크",
        "vix": "VIX(공포지수)", "usdkrw": "원·달러 환율", "us10y": "미 10년물 금리", "gold": "금", "wti": "유가(WTI)"}
US_SIDE = {"sp500", "nasdaq", "sox"}
MK13 = ["kospi", "kosdaq", "sp500", "nasdaq", "nikkei", "shanghai", "shenzhen", "star50", "chinext", "hsi", "hscei", "hstech", "sox"]

# ⛓ 사슬 — 앱 live_us·live_kr sectors 의 k 와 같은 키. 한국 ETF 는 야후 이름에 아래 낱말이 있어야만 씀(번호가 틀려 엉뚱한 ETF 를 쓰는 일 막기)
CHAIN = {
    "semi":    ("SOXX", "091160.KS", ["semicon"]),
    "bank":    ("KBE",  "091170.KS", ["bank"]),
    "auto":    ("CARZ", "091180.KS", ["auto", "car"]),
    "steel":   ("SLX",  "117680.KS", ["steel"]),
    "build":   ("ITB",  "117700.KS", ["construct"]),
    "broker":  ("IAI",  "102970.KS", ["securities", "secu"]),
    "energy":  ("XLE",  "117460.KS", ["energy"]),
    "chem":    ("XLB",  "117460.KS", ["chem"]),
    "pharma":  ("IHE",  "266420.KS", ["health"]),
    "bio":     ("XBI",  "266420.KS", ["health"]),
    "media":   ("PBS",  "228810.KS", ["media", "content"]),
    "transport": ("IYT", "140710.KS", ["transport"]),
    "insure":  ("KIE",  "140700.KS", ["insur"]),
}

# FOMC 결정일(미국 날짜) — 연준 공고 일정. 임시 회의(2020-03-03·03-15)는 뺌
FOMC = """2016-01-27 2016-03-16 2016-04-27 2016-06-15 2016-07-27 2016-09-21 2016-11-02 2016-12-14
2017-02-01 2017-03-15 2017-05-03 2017-06-14 2017-07-26 2017-09-20 2017-11-01 2017-12-13
2018-01-31 2018-03-21 2018-05-02 2018-06-13 2018-08-01 2018-09-26 2018-11-08 2018-12-19
2019-01-30 2019-03-20 2019-05-01 2019-06-19 2019-07-31 2019-09-18 2019-10-30 2019-12-11
2020-01-29 2020-04-29 2020-06-10 2020-07-29 2020-09-16 2020-11-05 2020-12-16
2021-01-27 2021-03-17 2021-04-28 2021-06-16 2021-07-28 2021-09-22 2021-11-03 2021-12-15
2022-01-26 2022-03-16 2022-05-04 2022-06-15 2022-07-27 2022-09-21 2022-11-02 2022-12-14
2023-02-01 2023-03-22 2023-05-03 2023-06-14 2023-07-26 2023-09-20 2023-11-01 2023-12-13
2024-01-31 2024-03-20 2024-05-01 2024-06-12 2024-07-31 2024-09-18 2024-11-07 2024-12-18
2025-01-29 2025-03-19 2025-05-07 2025-06-18 2025-07-30 2025-09-17 2025-10-29 2025-12-10
2026-01-28 2026-03-18 2026-04-29 2026-06-17 2026-07-29 2026-09-16 2026-10-28 2026-12-09""".split()

# 📨 사건 기준 — 앱(pb1207.js EV)과 같은 숫자
EV = {"kospi": 2.0, "kosdaq": 2.5, "sp500": 2.0, "nasdaq": 2.5, "nikkei": 2.5, "hsi": 2.5, "star50": 3.0, "usdkrw": 1.0}


# ───────────────────────── 받기 ─────────────────────────
def yh_rows(sym, period="10y"):
    import yfinance as yf
    df = yf.download(sym, period=period, interval="1d", auto_adjust=False, progress=False, threads=False)
    if df is None or not len(df):
        return []
    c = df["Close"]
    if hasattr(c, "columns"):
        c = c.iloc[:, 0]
    out = []
    for i, v in c.dropna().items():
        v = float(v)
        if v > 0 and not math.isnan(v):
            out.append((str(i)[:10], v))
    return out


# 🩹 12/18 「🪜 힘 순서」·🧺 장바구니 채점이 10:33 장중 값을 12/18 「종가」로 씀 → 13곳은 그 시장이 마감되고 시세 늦음까지 지난 뒤(한국 시각 · 분)에만 오늘 봉을 씀
#   환율·금·유가·금리·VIX 는 하루 종일 거래돼 그대로 둠. 앱 🔦 은 오늘 움직임을 실시간 값으로 덧붙이므로 장중에도 그대로 보임
SHUT = {"kospi": 950, "kosdaq": 950, "nikkei": 960, "shanghai": 980, "shenzhen": 980, "star50": 980, "chinext": 980, "hsi": 1045, "hscei": 1045, "hstech": 1045}


def drop_open(k, rows, now):
    if not rows:
        return rows
    if k in SHUT:
        day, shut = now.date().isoformat(), now.hour * 60 + now.minute >= SHUT[k]
    elif k in US_SIDE:
        from zoneinfo import ZoneInfo
        ny = now.astimezone(ZoneInfo("America/New_York"))
        day, shut = ny.date().isoformat(), ny.hour * 60 + ny.minute >= 980
    else:
        return rows
    return rows[:-1] if rows[-1][0] >= day and not shut else rows


def shut_since(hist_at, now):
    """지난번 받은 뒤로 마감된 아시아 시장이 있나 → 6시간이 안 지났어도 종가를 새로 받음"""
    if now.weekday() > 4:
        return False
    m0 = dt.datetime(now.year, now.month, now.day, tzinfo=KST)
    return any(hist_at < m0 + dt.timedelta(minutes=v) <= now for v in set(SHUT.values()))


def tc_rows(code, n=2600):
    url = "https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=%s,day,,,%d,qfq" % (code, n)
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0", "Referer": "https://gu.qq.com/"})
    with urllib.request.urlopen(req, timeout=30) as r:
        j = json.loads(r.read().decode("utf-8"))
    d = (j.get("data") or {}).get(code) or {}
    out = []
    for x in d.get("day") or d.get("qfqday") or []:
        try:
            c = float(x[2])
            if c > 0:
                out.append((str(x[0])[:10], c))
        except Exception:
            pass
    return out


def yh_name(sym):
    try:
        import yfinance as yf
        t = yf.Ticker(sym)
        try:
            t.history(period="5d")
            md = t.history_metadata or {}
            nm = md.get("longName") or md.get("shortName")
            if nm:
                return nm
        except Exception:
            pass
        info = t.info or {}
        return info.get("longName") or info.get("shortName") or ""
    except Exception:
        return ""


# ───────────────────────── 계산 ─────────────────────────
def regime(closes, i):
    """i 날의 꼴 — 252일 최고 종가 대비 낙폭 구간"""
    lo = max(0, i - 251)
    hi = max(closes[lo:i + 1])
    dd = (closes[i] / hi - 1) * 100
    return ("top" if dd > -10 else "corr" if dd > -20 else "bear"), round(dd, 1)


RG_TXT = {"top": "고점 근처", "corr": "조정", "bear": "하락장"}


def ret(c, i, n):
    return (c[i] / c[i - n] - 1) * 100 if i - n >= 0 else None


def odd_after(rows):
    """상위 2%·5% 로 드문 1일·5일·20일 움직임 뒤 5거래일 — 지금과 같은 꼴일 때만 · 5일 안에 다시 나온 날은 하나로"""
    import numpy as np
    c = np.array([v for _, v in rows], dtype=float)
    n = len(c)
    if n < 600:
        return None
    from numpy.lib.stride_tricks import sliding_window_view as sw
    hi = np.full(n, np.nan)
    hi[251:] = sw(c, 252).max(axis=1)
    for i in range(251):
        hi[i] = c[:i + 1].max()
    dd = (c / hi - 1) * 100
    rg = np.where(dd > -10, 0, np.where(dd > -20, 1, 2))
    now_rg = int(rg[-1])
    fwd = np.full(n, np.nan)
    fwd[:-5] = (c[5:] / c[:-5] - 1) * 100
    out = {"rg": ["top", "corr", "bear"][now_rg], "ep": 1}   # ep=1: 구간 한 번 세기 방식 (앱이 이 표시가 있을 때만 성적을 보임)
    for m in (1, 5, 20):
        r = np.full(n, np.nan)
        r[m:] = (c[m:] / c[:-m] - 1) * 100
        W = sw(r, 250)                      # W[j] = r[j..j+249] → 날 i 의 지난 250일 = W[i-250]
        for sgn in (1, -1):
            for lvl in (2, 5):
                # 🩹 12/9 같은 움직임은 한 번만 (사용자 「이게 맞어?」) — 20일 수익률은 날마다 겹쳐 같은 하락이 5일 간격으로 여러 번 세지던 것
                #   드문 날이 g(=max(5,m))거래일 안에 이어지면 같은 구간 → 첫날만 셈 (last_q = 마지막 드문 날, 센 날이 아니라)
                hits, last_q, g = [], -99, max(5, m)
                for i in range(260 + m, n - 5):
                    x = r[i]
                    if np.isnan(x) or (x > 0) != (sgn > 0) or rg[i] != now_rg:
                        continue
                    win = W[i - 250]
                    win = win[~np.isnan(win)]
                    if len(win) < 200:
                        continue
                    k = int((win >= x).sum() if sgn > 0 else (win <= x).sum()) + 1
                    if k / (len(win) + 1) * 100 > lvl:
                        continue
                    same = i - last_q <= g
                    last_q = i
                    if same:
                        continue
                    hits.append(float(fwd[i]))
                if hits:
                    out["r%d%s%d" % (m, "u" if sgn > 0 else "d", lvl)] = {"n": len(hits), "up": round(sum(1 for h in hits if h > 0) / len(hits) * 100), "avg": round(sum(hits) / len(hits), 2)}
    base = fwd[260:n - 5][rg[260:n - 5] == now_rg]
    if len(base):
        out["base"] = {"n": int(len(base)), "up": round(float((base > 0).mean()) * 100), "avg": round(float(base.mean()), 2)}
    return out


def idx_after(rows, d0, us):
    """d0(현지 날짜) 이벤트 — 미국: 전날 종가 → 그날·+4일 / 아시아: 그날(발표 전) 종가 → 다음 날·+5일"""
    ds = [d for d, _ in rows]
    c = [v for _, v in rows]
    j = None
    for i in range(len(ds) - 1, -1, -1):
        if ds[i] <= d0:
            j = i
            break
    if j is None:
        return None
    if us:
        if ds[j] != d0 or j < 1:
            return None
        b, a1, a5 = j - 1, j, j + 4
    else:
        b, a1, a5 = j, j + 1, j + 5
    if a5 >= len(c) or b < 252:
        return None
    return regime(c, b)[0], (c[a1] / c[b] - 1) * 100, (c[a5] / c[b] - 1) * 100


def third_fri(y, m):
    d = dt.date(y, m, 15)
    while d.weekday() != 4:
        d += dt.timedelta(days=1)
    return d


def second_thu(y, m):
    d = dt.date(y, m, 8)
    while d.weekday() != 3:
        d += dt.timedelta(days=1)
    return d


def ev_dates(kind, y0=2016, y1=2026):
    if kind == "fomc":
        return FOMC
    out = []
    for y in range(y0, y1 + 1):
        for m in range(1, 13):
            out.append((third_fri(y, m) if kind == "us_opex" else second_thu(y, m)).isoformat())
    return out


def ev_stats(H, kind, now_rg):
    res = {}
    dates = ev_dates(kind)
    today = dt.datetime.now(KST).date().isoformat()
    for k in MK13:
        rows = H.get(k)
        if not rows:
            continue
        us = kind != "fomc" or k in US_SIDE      # 장중에 일어나는 일(만기·미국 FOMC)은 전날 종가 → 그날 · 아시아 FOMC 는 그날(발표 전) 종가 → 다음 날
        if kind == "kr_opex" and k not in ("kospi", "kosdaq"):
            continue
        if kind == "us_opex" and k not in US_SIDE:
            continue
        a1, a5 = [], []
        for d in dates:
            if d >= today:
                continue
            x = idx_after(rows, d, us)
            if not x or x[0] != now_rg.get(k):
                continue
            a1.append(x[1]); a5.append(x[2])
        if a1:
            res[k] = {"n": len(a1), "up1": round(sum(1 for v in a1 if v > 0) / len(a1) * 100), "avg1": round(sum(a1) / len(a1), 2),
                      "up5": round(sum(1 for v in a5 if v > 0) / len(a5) * 100), "avg5": round(sum(a5) / len(a5), 2), "rg": now_rg.get(k)}
    return res


def chain_stats(us_rows, kr_rows, kp_rows):
    """미국 ETF 하루 등락 구간별 → 다음 한국 거래일 한국 ETF · 코스피 꼴이 지금과 같던 날만"""
    kd = [d for d, _ in kr_rows]; kc = [v for _, v in kr_rows]
    pd_ = {d: i for i, (d, _) in enumerate(kp_rows)}
    pc = [v for _, v in kp_rows]
    now_rg = regime(pc, len(pc) - 1)[0]
    B = {"d3": (-99, -3), "d15": (-3, -1.5), "u15": (1.5, 3), "u3": (3, 99)}
    acc = {k: [] for k in B}
    import bisect
    for i in range(1, len(us_rows)):
        d, v = us_rows[i]
        r = (v / us_rows[i - 1][1] - 1) * 100
        bk = next((k for k, (a, b) in B.items() if a <= r < b), None)
        if not bk:
            continue
        j = bisect.bisect_right(kd, d)          # 미국 d 날 뒤 첫 한국 거래일
        if j < 1 or j >= len(kd):
            continue
        kr = (kc[j] / kc[j - 1] - 1) * 100
        pj = pd_.get(kd[j - 1])
        if pj is None or pj < 252 or regime(pc, pj)[0] != now_rg:
            continue
        acc[bk].append(kr)
    out = {"rg": now_rg}
    for k, L in acc.items():
        if L:
            same = sum(1 for x in L if (x > 0) == k.startswith("u"))
            out[k] = {"n": len(L), "same": round(same / len(L) * 100), "avg": round(sum(L) / len(L), 2)}
    return out


# ───────────────────────── 📨 사건 알림 ─────────────────────────
def rd(p):
    try:
        return json.load(open(p, encoding="utf-8"))
    except Exception:
        return None


def us_fresh(today, d):
    """미국 값이 「가장 최근 미국 장」인지 — 하루 전까지 · 월요일엔 금요일 장까지 (앱 pb1207.js usFresh 와 같음)"""
    try:
        gap = (dt.date.fromisoformat(today) - dt.date.fromisoformat(d)).days
    except Exception:
        return False
    return gap <= 1 or (dt.date.fromisoformat(today).weekday() == 0 and gap <= 3)


def triggers(today):
    """앱 pb1207.js trig() 와 같은 기준 · 한국·중국·홍콩은 오늘 값만 · 미국은 가장 최근 장"""
    out = []
    K = rd("archive/x/live_kr.json") or {}
    if K.get("date") == today:
        for x in K.get("index") or []:
            k = {"코스피": "kospi", "코스닥": "kosdaq"}.get(x.get("name"))
            if k and x.get("chg") is not None and abs(x["chg"]) >= EV[k]:
                out.append((k, x["chg"]))
    U = rd("archive/x/live_us.json") or {}
    sess = U.get("sess") or ""
    if sess and us_fresh(today, sess):
        for x in U.get("index") or []:
            k = "sp500" if "S&P" in (x.get("name") or "") else None
            if k and x.get("chg") is not None and abs(x["chg"]) >= EV[k]:
                out.append((k, x["chg"]))
    X = rd("archive/x/live_ix.json") or {}
    for k in ("star50", "hsi", "nasdaq"):
        x = (X.get("ix") or {}).get(k) or {}
        if x.get("asof") and (us_fresh(today, x["asof"]) if k == "nasdaq" else x["asof"] == today):
            if x.get("chg") is not None and abs(x["chg"]) >= EV[k]:
                out.append((k, x["chg"]))
    return out


def push(title, msg):
    try:
        urllib.request.urlopen(urllib.request.Request("https://ntfy.sh/", data=json.dumps({
            "topic": "chkchp-ch-report", "title": title, "message": msg[:600], "click": APP + "#home", "tags": ["mailbox_with_mail"], "priority": 4}).encode(),
            headers={"Content-Type": "application/json"}), timeout=15).read()
        return True
    except Exception as e:
        print("ntfy 실패", e)
        return False


# ───────────────────────── 🧾 주문서 · 🪜 사다리 (12/7 2차) ─────────────────────────
SH_KEYS = ["kospi", "kosdaq", "sp500", "nasdaq", "nikkei", "shanghai", "shenzhen", "star50", "chinext", "hsi", "hscei", "hstech", "sox"]


def orders(prev):
    """정본 say.json 의 13곳 주식 몫을 종가 날짜(asof)별로 쌓아, 마지막 두 종가 사이에 바뀐 곳 = 오늘의 주문
       첫날은 say.json markets[].prev_share(코스피·코스닥) 로만 비교 · 새 판정 없음"""
    S = rd("archive/mb/market/say.json") or {}
    sh, asof = S.get("shares") or {}, S.get("asof") or ""
    log = dict(prev.get("shares_log") or {})
    if sh and asof:
        log[asof] = {k: sh.get(k) for k in SH_KEYS if sh.get(k) is not None}
    ds = sorted(log)[-40:]
    log = {d: log[d] for d in ds}
    out = {"asof": asof, "log_n": len(ds), "chg": [], "base": ""}
    if len(ds) >= 2:
        a, b = log[ds[-2]], log[ds[-1]]
        out["base"] = ds[-2]
        for k in SH_KEYS:
            if a.get(k) is not None and b.get(k) is not None and a[k] != b[k]:
                out["chg"].append({"k": k, "from": a[k], "to": b[k]})
    else:
        for m in S.get("markets") or []:
            if m.get("prev_share") is not None and m.get("share") is not None and m["prev_share"] != m["share"]:
                out["chg"].append({"k": m["key"], "from": m["prev_share"], "to": m["share"]})
        out["base"] = "prev_share"
    # 최근 30종가 안 마지막 주문(바뀐 날)
    last = []
    for k in SH_KEYS:
        for i in range(len(ds) - 1, 0, -1):
            x, y = log[ds[i - 1]].get(k), log[ds[i]].get(k)
            if x is not None and y is not None and x != y:
                last.append({"k": k, "d": ds[i], "from": x, "to": y}); break
    if not last:   # 기록이 쌓이기 전 — 계기판 알림 기록(bear.json sent 「시장:날짜:상태:현금」)으로 마지막으로 바뀐 날만 (미국은 💼 규칙이라 뺌)
        B = rd("archive/mb/market/bear.json") or {}
        for k, v in (B.get("sent") or {}).items():
            if k not in SH_KEYS or k in ("sp500", "nasdaq") or not isinstance(v, str):
                continue
            p = v.split(":")
            if len(p) == 4 and re.match(r"\d{4}-\d\d-\d\d$", p[1]):
                try:
                    to = 100 - int(float(p[3]))
                except Exception:
                    continue
                if sh.get(k) == to:          # 지금 정본과 같은 값일 때만(엇갈리면 안 씀)
                    last.append({"k": k, "d": p[1], "from": None, "to": to})
    out["last"] = sorted(last, key=lambda r: r["d"], reverse=True)[:4]
    return out, log


def ladder_now(H):
    """🪜 13곳 최근 힘 = (3·6·12개월 수익률) ÷ 3 — 사실 표시용. 「위부터 담기」 규칙은 ladder_bt.json 검증 통과 때만 앱이 붙임"""
    L = []
    for k in SH_KEYS:
        rows = H.get(k)
        if not rows or len(rows) < 253:
            continue
        c = [v for _, v in rows]
        r = [(c[-1] / c[-1 - n] - 1) * 100 for n in (63, 126, 252)]
        L.append({"k": k, "r3": round(r[0], 1), "r6": round(r[1], 1), "r12": round(r[2], 1), "score": round(sum(r) / 3, 1), "asof": rows[-1][0]})
    L.sort(key=lambda x: -x["score"])
    for i, x in enumerate(L):
        x["rank"] = i + 1
    bt = rd("archive/x/ladder_bt.json") or {}
    v = {}
    if bt.get("main"):
        m = bt["main"]
        v = {"pass": bool(bt.get("pass")), "sim": m.get("sim"), "half1": m.get("half1"), "half2": m.get("half2"), "all": m.get("all"), "at": bt.get("at")}
    return {"rows": L, "bt": v}


# 📈 12/25 A12/25-1 — 종목리포트 1년 차트 배경 띠용: 13곳 지수의 최근 약 1년 종가 + 50일선(날짜 붙임)
#   → archive/x/ix_band.json (종목리포트를 열 때만 앱 ux1225.js 가 읽음 · pb_today.json 은 그대로라 첫 화면 무게 안 늘어남)
#   띠 = 「지수가 50일선 위/아래」 하나만 본 것 — 앱 규칙(🚥 줄)과 같지 않음(앱에 그렇게 적음)
BAND = "archive/x/ix_band.json"


def ix_band(H, now):
    mk = {}
    for k in MK13:
        rows = H.get(k)
        if not rows or len(rows) < 60:
            continue
        v = [float(x[1]) for x in rows]
        ma = [None] * len(v)
        s = 0.0
        for i, x in enumerate(v):
            s += x
            if i >= 50:
                s -= v[i - 50]
            if i >= 49:
                ma[i] = s / 50
        rr = rows[-270:]
        o = len(rows) - len(rr)
        d0 = dt.date.fromisoformat(str(rr[0][0])[:10])
        nd = 0 if max(v[-270:]) >= 1000 else 2
        mk[k] = {"s": d0.isoformat(),
                 "t": [(dt.date.fromisoformat(str(x[0])[:10]) - d0).days for x in rr],
                 "c": [round(x[1], nd) if nd else round(x[1]) for x in rr],
                 "m": [None if ma[o + i] is None else (round(ma[o + i], nd) if nd else round(ma[o + i])) for i in range(len(rr))]}
    if len(mk) < 8:
        return
    with open(BAND, "w", encoding="utf-8") as f:
        json.dump({"at": now.isoformat(timespec="seconds"), "note": "13곳 지수 종가·50일선(약 1년) — 종목리포트 1년 차트 배경 띠용 · 앱 규칙과 같지 않음", "mk": mk},
                  f, ensure_ascii=False, separators=(",", ":"))
    print("ix_band", len(mk), "곳")


# ───────────────────────── 본체 ─────────────────────────
def main():
    now = dt.datetime.now(KST)
    today = now.date().isoformat()
    prev = rd(OUT) or {}
    out = dict(prev)
    out["note"] = "🧊 12/7 냉정 분석 9차 — pb_today.py · 과거 기록이며 앞날 보장 아님 · 꼴 = 252일 최고 종가 대비 낙폭 구간(고점 근처 >−10% · 조정 · 하락장 ≤−20%)"

    # 종가 받기는 6시간에 한 번 (나머지 실행은 📨 사건 알림만)
    age = 1e9
    try:
        age = (now - dt.datetime.fromisoformat(prev.get("hist_at"))).total_seconds()
        if shut_since(dt.datetime.fromisoformat(prev.get("hist_at")), now):
            age = 1e9
    except Exception:
        pass
    force = "--full" in sys.argv
    if force or age > 6 * 3600 or not prev.get("hist"):
        H, bad = {}, []
        for k, s in YH.items():
            try:
                H[k] = yh_rows(s)
            except Exception as e:
                bad.append(k); print("야후 실패", k, e)
        YCN = {"shanghai": "000001.SS", "shenzhen": "399001.SZ", "star50": "000688.SS", "chinext": "399006.SZ", "hsi": "^HSI", "hscei": "^HSCE", "hstech": "^HSTECH"}
        for k, c in TC.items():
            best = []
            for cnt in (320, 800):                      # 12/7 확인: 큰 개수를 먼저 달라면 501 → 앱 live_ix 와 같은 320 먼저, 그다음 더 길게 한 번
                try:
                    r = tc_rows(c, cnt)
                except Exception as e:
                    print("텐센트 실패", k, cnt, e); r = []
                if len(r) > len(best):
                    best = r
                if not r:
                    break
            if len(best) < 2000 and YCN.get(k):         # 10년 통계엔 길어야 함 — 텐센트 앞쪽을 야후 옛 종가로 이어 붙임 — 야후가 더 길면 그것(앱 실시간 값은 텐센트라 마지막 종가는 텐센트로 맞춤)
                try:
                    y = yh_rows(YCN[k])
                    if len(y) > len(best):
                        if best and y and best[-1][0] >= y[-1][0]:
                            y = [x for x in y if x[0] < best[0][0]] + best
                        best = y
                except Exception as e:
                    print("야후 실패", k, e)
            print("받음", k, len(best))
            if best:
                H[k] = best
            else:
                bad.append(k)
        H = {k: drop_open(k, v, now) for k, v in H.items()}
        # 🩹 12/18 야후가 코스닥 12/17 종가를 빠뜨림 → 판정 원본(say.json facts)의 마감 종가로 그 날만 채움(직전 값과 12% 넘게 다르면 안 채움)
        facts = (rd("archive/mb/market/say.json") or {}).get("facts") or {}
        for k in ("kospi", "kosdaq"):
            f, r = facts.get(k) or {}, H.get(k)
            if r and f.get("asof") and f.get("close"):
                i = len([x for x in r if x[0] < f["asof"]])
                if i and (i == len(r) or r[i][0] != f["asof"]) and abs(f["close"] / r[i - 1][1] - 1) < 0.12:
                    r = r[:i] + [(f["asof"], float(f["close"]))] + r[i:]
                    H[k] = drop_open(k, r, now)
                    print("빠진 종가 채움", k, f["asof"], f["close"])
        H = {k: v for k, v in H.items() if v and len(v) >= 260}
        try:
            out["ladder"] = ladder_now(H)
        except Exception as e:
            print("사다리 실패", e)
        hist, odd, rg_now = {}, {}, {}
        for k, rows in H.items():
            hist[k] = {"last": rows[-1][0], "c": [round(v, 4 if k in ("us10y", "usdkrw") else 2) for _, v in rows[-262:]],
                       "d": [str(x[0])[:10] for x in rows[-40:]]}   # 🧾 12/11 A12/11-1: c 의 마지막 40개 날짜(주문 「그 뒤」 꼬리표가 주문 날 종가를 정확히 찾음)
            try:
                o = odd_after(rows)
                if o:
                    odd[k] = o
            except Exception as e:
                print("odd 실패", k, e)
            rg_now[k] = regime([v for _, v in rows], len(rows) - 1)[0]
        if len(hist) >= 8:
            out["hist"], out["odd"], out["rg"] = hist, odd, rg_now
            out["hist_at"] = now.isoformat(timespec="seconds")
            out["bad"] = [k for k in list(YH) + list(TC) if k not in H]
            try:
                ix_band(H, now)
            except Exception as e:
                print("ix_band 실패", e)

        # ⛓ 사슬
        if H.get("kospi"):
            names = (prev.get("chain") or {}).get("_names") or {}
            ch = {"_names": names}
            for sk, (us, kr, kw) in CHAIN.items():
                try:
                    nm = names.get(kr) or yh_name(kr)
                    if not nm or not any(w in nm.lower() for w in kw):
                        print("한국 ETF 이름 안 맞음 — 뺌", sk, kr, nm)
                        continue
                    names[kr] = nm
                    ur, kr_ = yh_rows(us), yh_rows(kr)
                    if len(ur) < 500 or len(kr_) < 500:
                        continue
                    s = chain_stats(ur, kr_, H["kospi"])
                    s.update({"us": us, "kr": kr.split(".")[0], "kr_name": nm})
                    ch[sk] = s
                except Exception as e:
                    print("사슬 실패", sk, e)
            out["chain"] = ch

        # 📅 이번 주 달력
        evs = []
        d0 = now.date()
        for i in range(0, 8):
            d = d0 + dt.timedelta(days=i)
            ds = d.isoformat()
            if ds in FOMC:
                evs.append({"d": ds, "kind": "fomc", "t": "🇺🇸 FOMC 금리 결정", "kst": "한국 시각 다음 날 새벽 4시"})
            if d == third_fri(d.year, d.month):
                evs.append({"d": ds, "kind": "us_opex", "t": "🇺🇸 월간 옵션 만기" + (" (분기 동시 만기)" if d.month % 3 == 0 else ""), "kst": "미국 장 마감"})
            if d == second_thu(d.year, d.month):
                evs.append({"d": ds, "kind": "kr_opex", "t": "🇰🇷 옵션 만기" + (" (선물·옵션 동시 만기)" if d.month % 3 == 0 else ""), "kst": "오후 3시 20분 동시호가"})
        stat = {}
        if out.get("hist"):
            for kind in sorted({e["kind"] for e in evs}):
                try:
                    stat[kind] = ev_stats(H, kind, out.get("rg") or {})
                except Exception as e:
                    print("달력 통계 실패", kind, e)
        cal = rd("archive/x/cal_week.json") or {}
        other = []
        for x in cal.get("econ") or []:
            if (x.get("imp") or "") == "High" and x.get("d", "") >= today and x.get("f") in ("🇺🇸", "🇰🇷", "🇨🇳", "🇯🇵"):
                if any(w in (x.get("en") or x.get("n") or "") for w in ("Federal Funds", "FOMC")):
                    continue
                t = x.get("f", "") + " " + re.sub(r"\s*\((전월비|전년비|전기비|m/m|y/y|q/q)\)", "", (x.get("n") or "")).replace("근원 ", "")
                if not any(o["d"] == x["d"] and o["t"] == t for o in other):   # 근원·전월비·전년비 넷 → 하나
                    other.append({"d": x["d"], "t": t, "tm": x.get("t", "")})
        for x in (cal.get("earn") or [])[:6]:
            if (x.get("mc") or 0) >= 150:
                other.append({"d": x["d"], "t": "📊 " + (x.get("n") or x.get("s") or "") + " 실적", "tm": x.get("tm", "")})
        out["events"] = {"at": now.isoformat(timespec="seconds"), "list": evs, "stat": stat, "other": other[:8]}

    # 🧾 주문서 — 실행마다(정본 say.json 이 바뀌면 바로)
    try:
        out["orders"], out["shares_log"] = orders(prev)
    except Exception as e:
        print("주문서 실패", e)

    # 📨 사건 알림 — 하루 한 번(같은 시장·같은 쪽)
    sent = out.get("sent") or {}
    sent = {k: v for k, v in sent.items() if v >= (now.date() - dt.timedelta(days=5)).isoformat()}
    tr = triggers(today)
    out["trig"] = {"at": now.isoformat(timespec="seconds"), "list": [{"k": k, "chg": round(c, 2)} for k, c in tr]}
    new = [(k, c) for k, c in tr if ("%s:%s:%s" % (today, k, "u" if c > 0 else "d")) not in sent]
    if now.hour >= 10:                       # 미국 움직임 알림은 다음 날 아침(10시 전)에만 — 낮에 지난 장 얘기로 울리지 않게 (앱 칸은 하루 종일 보임)
        new = [(k, c) for k, c in new if k not in US_SIDE]
    if new and "--nopush" not in sys.argv:
        t = " · ".join("%s %s%.1f%%" % (NAME.get(k, k), "+" if c > 0 else "−", abs(c)) for k, c in new)
        if push("📨 큰 움직임 — 고객 한 장 준비됨", t + "\n앱 오늘 화면 맨 위 「📨 오늘 같은 날 고객 한 장」에서 이름만 넣고 보내면 돼요 · 규칙·숫자는 앱과 같음"):
            for k, c in new:
                sent["%s:%s:%s" % (today, k, "u" if c > 0 else "d")] = today
    out["sent"] = sent
    out["at"] = now.isoformat(timespec="seconds")
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("pb_today 끝", len(out.get("hist") or {}), "곳 · 사슬", len([k for k in (out.get("chain") or {}) if not k.startswith("_")]), "· 이벤트", len((out.get("events") or {}).get("list") or []), "· 사건", tr)


if __name__ == "__main__":
    main()
