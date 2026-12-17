"""
앱 2차 업그레이드 서버 계산 (extras.py 끝에서 같은 프로세스로 실행 → 받은 가격(PX) 공유)
  users.json      관심종목·목표가·조용한 시간 (앱이 ntfy 'chkchp-ch-sync' 에 올린 것을 모아 둠)
  earn_cal.json   다가오는 실적 발표 (신호 종목 + 관심종목) · earn_cache.json 미국 종목 지난 실적일
  whale_plus.json 고래 매도 경보 · 확신도 · 내부자 매수
  wcup.json       주봉 컵 (큰 회사들)
  gap_plus.json   연속 갭
  accum_x.json    (보강) 매집 강도 · 거래대금 급감 · 목록에서 빠진 종목 · 연기금 · 13D/13G
  알림: 관심종목 신호(개인 주제) · 아침 요약(brief) · 단타 연속 손절
"""
import datetime as dt
import glob
import json
import os
import re
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

X = None          # extras 모듈 (main 에서 넣어 줌)
OPD = "https://raw.githubusercontent.com/chkchp0702-spec/daily-app/opdata/"
SYNC = "chkchp-ch-sync"
UA = {"User-Agent": "Mozilla/5.0 (CH-Investing app; github.com/chkchp0702-spec/daily-app)"}


def P(*a):
    print(*a, flush=True)


CACHE = None


def cached(kind, key, fn, days=1):
    """바깥 사이트 조회는 하루 한 번만 (collect 가 하루 9번 돌아서)"""
    global CACHE
    path = os.path.join(X.OUT, "cache_ext.json")
    if CACHE is None:
        CACHE = X.jl(path, {}) or {}
    box = CACHE.setdefault(kind, {})
    hit = box.get(key)
    cut = (dt.date.today() - dt.timedelta(days=days - 1)).isoformat()
    if hit and hit.get("d", "") >= cut:
        return hit.get("v")
    v = fn()
    box[key] = {"d": dt.date.today().isoformat(), "v": v}
    old = (dt.date.today() - dt.timedelta(days=10)).isoformat()
    for k in list(CACHE):
        CACHE[k] = {kk: vv for kk, vv in CACHE[k].items() if vv.get("d", "") >= old}
    json.dump(CACHE, open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    return v


def http(url, headers=None, timeout=25, data=None):
    h = dict(UA)
    h.update(headers or {})
    req = urllib.request.Request(url, headers=h, data=data)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        b = r.read()
        if r.headers.get("Content-Encoding") == "gzip":
            import gzip
            b = gzip.decompress(b)
        return b.decode("utf-8", errors="ignore")


def hjson(url, **kw):
    return json.loads(http(url, **kw))


def opfile(sym):
    return re.sub(r"[^A-Za-z0-9.-]", "_", sym)


def latest_json(cat, fname, d=None):
    ds = sorted(glob.glob(os.path.join(X.ARC, cat, "20*", fname)))
    return (X.jl(ds[-1], d) if ds else d), (os.path.basename(os.path.dirname(ds[-1])) if ds else None)


def kn(code):
    """비교용 키: 한국은 6자리, 나머지는 티커"""
    c = str(code or "")
    return c[:6] if re.fullmatch(r"\d{6}(\.K[SQ])?", c) else c


def yfs(code):
    """앱 코드 → 야후 심볼 (한국 6자리는 .KS)"""
    c = str(code or "")
    return c + ".KS" if re.fullmatch(r"\d{6}", c) else c


# ── 0. 사용자 관심종목 동기화 ─────────────────────────────────
def sync_users():
    """앱이 ntfy 에 올린 관심종목 (12시간 보관) → archive/x/users.json 에 누적"""
    path = os.path.join(X.OUT, "users.json")
    U = X.jl(path, {}) or {}
    try:
        from ntsrc import both   # 📮 12/17 ntfy + 서버 기록 칸
        txt = both(f"https://ntfy.sh/{SYNC}/json?poll=1&since=24h", 30)
    except Exception as e:
        P("동기화 실패", e)
        return U
    n = 0
    for line in txt.splitlines():
        try:
            ev = json.loads(line)
            if ev.get("event") != "message":
                continue
            m = json.loads(ev.get("message") or "{}")
        except Exception:
            continue
        uid = str(m.get("uid") or "")
        if not re.fullmatch(r"[a-z0-9]{6,16}", uid):
            continue
        ts = int(ev.get("time") or 0)
        if uid in U and U[uid].get("ts", 0) >= ts:
            continue
        wl = []
        for it in (m.get("wl") or [])[:80]:
            if not isinstance(it, list) or not it:
                continue
            sym = str(it[0])[:20]
            if not re.fullmatch(r"[A-Za-z0-9.\-^=]{1,20}", sym):
                continue
            num = lambda v: float(v) if isinstance(v, (int, float)) and v > 0 else None
            wl.append([sym, str(it[1] if len(it) > 1 else sym)[:40], num(it[2] if len(it) > 2 else None),
                       num(it[3] if len(it) > 3 else None), num(it[4] if len(it) > 4 else None)])
        q = m.get("quiet")
        q = [int(q[0]) % 24, int(q[1]) % 24] if isinstance(q, list) and len(q) == 2 else None
        lim = m.get("lim")
        cp = []
        for it in (m.get("cp") or [])[:60]:                      # 10/28 📌 내 고객 상품: [종류, 코드, 이름, 만기]
            if isinstance(it, list) and len(it) >= 2 and str(it[0]) in ("krw", "ust", "aud", "brl", "fund"):
                cp.append([str(it[0]), str(it[1])[:40], str(it[2] if len(it) > 2 else "")[:40], (str(it[3])[:10] if len(it) > 3 and it[3] else None)])
        els = []
        for it in (m.get("els") or [])[:30]:                     # [isin, 이름, key, 가입 기준일]
            if isinstance(it, list) and len(it) >= 4 and it[2] and it[3]:
                els.append([str(it[0])[:20], str(it[1])[:40], str(it[2])[:80], str(it[3])[:10]])
        U[uid] = {"ts": ts, "wl": wl, "quiet": q, "brief": 1 if m.get("brief", 1) else 0, "lim": int(lim) if isinstance(lim, (int, float)) and 0 < lim < 100 else None,
                  "cp": cp, "els": els, "seen": dt.date.today().isoformat()}
        n += 1
    # 60일 넘게 소식 없는 사용자 정리
    cut = (dt.date.today() - dt.timedelta(days=60)).isoformat()
    U = {k: v for k, v in U.items() if v.get("seen", "") >= cut}
    json.dump(U, open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    P("관심종목 동기화", n, "명 갱신 · 전체", len(U))
    return U


def all_watch(U):
    out = {}
    for u in U.values():
        for it in u.get("wl") or []:
            out.setdefault(it[0], it[1])
    return out


# ── 1. 실적 일정 ─────────────────────────────────────────────
def signal_syms():
    """탭별 신호 종목 → {심볼: {"n": 이름, "why": set}}"""
    S = {}

    def add(code, name, why):
        s = yfs(code)
        if not s:
            return
        S.setdefault(s, {"n": name or s, "why": set()})["why"].add(why)
    cup, _ = latest_json("cup", "cards.json", {})
    for r in (cup or {}).get("ath", []) + (cup or {}).get("top", [])[:40]:
        add(r.get("code"), r.get("name"), "컵")
    gap, _ = latest_json("gap", "cards.json", {})
    for r in (gap or {}).get("top", [])[:40]:
        add(r.get("code"), r.get("name"), "갭")
    acc, _ = latest_json("accum", "list.json", [])
    for r in (acc or [])[:40]:
        add(r.get("code"), r.get("name"), "매집")
    wx = X.jl(os.path.join(X.OUT, "whale_x.json"), {}) or {}
    for c in (wx.get("consensus") or [])[:20] + (wx.get("cheap") or [])[:10]:
        add(c["t"], c["t"], "고래")
    return S


def earn_cal(U):
    S = signal_syms()
    for s, n in all_watch(U).items():
        S.setdefault(s, {"n": n, "why": set()})["why"].add("관심")
    syms = list(S)[:450]

    def one(s):
        for c in [s] + ([s[:6] + ".KQ"] if s.endswith(".KS") else []):
            try:
                return s, hjson(OPD + "e/" + opfile(c) + ".json", timeout=20)
            except Exception:
                continue
        return s, None
    with ThreadPoolExecutor(12) as ex:
        res = dict(ex.map(one, syms))
    today = dt.date.today()
    items = []
    # 🔤 10/31 A6: 한글 이름 붙이기 (opdata names_ko — 「CHUGIN FINANCI」처럼 잘린 영어 대신)
    try:
        KO = hjson(OPD + "names_ko.json", timeout=30) or {}
    except Exception:
        KO = {}
    try:
        KO.update(X.jl(os.path.join(X.OUT, "sig_names.json"), {}) or {})
    except Exception:
        pass
    for s, j in res.items():
        cal = (j or {}).get("cal") or {}
        for d in cal.get("earn") or []:
            try:
                dd = dt.date.fromisoformat(d[:10])
            except Exception:
                continue
            if -1 <= (dd - today).days <= 45:
                items.append({"s": s, "n": S[s]["n"], "ko": KO.get(s) or KO.get(s.split(".")[0]) or "", "d": dd.isoformat(), "why": sorted(S[s]["why"]), "kind": "실적"})
                break
        ex_ = cal.get("exdiv")
        if ex_:
            try:
                dd = dt.date.fromisoformat(ex_[:10])
                if 0 <= (dd - today).days <= 30:
                    items.append({"s": s, "n": S[s]["n"], "ko": KO.get(s) or KO.get(s.split(".")[0]) or "", "d": dd.isoformat(), "why": sorted(S[s]["why"]), "kind": "배당락"})
            except Exception:
                pass
    items.sort(key=lambda x: (x["d"], x["kind"]))
    X.js("earn_cal.json", {"updated": X.NOW.strftime("%Y-%m-%d %H:%M"), "items": items})
    P("실적 일정", len(items))


def earn_history():
    """미국 갭 후보의 지난 실적 발표일 (갭 유형 '실적 갭' 판정, 7일마다 갱신)"""
    path = os.path.join(X.OUT, "earn_cache.json")
    C = X.jl(path, {}) or {}
    D, T = C.get("d", {}), C.get("ts", {})
    gap, _ = latest_json("gap", "cards.json", {})
    perf = X.jl(os.path.join(X.OUT, "perf_gap.json"), {}) or {}
    codes = [r.get("code") for r in (gap or {}).get("top", [])] + [r.get("code") for r in (perf.get("signals") or [])[:150]]
    us = [c for c in dict.fromkeys(codes) if c and re.fullmatch(r"[A-Z][A-Z.\-]{0,6}", c)]
    todo = [c for c in us if T.get(c, "") < (dt.date.today() - dt.timedelta(days=7)).isoformat()][:70]
    if todo:
        import yfinance as yf
        for c in todo:
            try:
                df = yf.Ticker(c).get_earnings_dates(limit=12)
                if df is not None and len(df):
                    D[c] = sorted({i.strftime("%Y-%m-%d") for i in df.index if i.date() <= dt.date.today()})[-8:]
                T[c] = dt.date.today().isoformat()
                time.sleep(0.3)
            except Exception as e:
                T[c] = dt.date.today().isoformat()
                if "429" in str(e) or "Too Many" in str(e):
                    break
    json.dump({"d": D, "ts": T}, open(path, "w", encoding="utf-8"), separators=(",", ":"))
    P("실적 이력", len(D))


# ── 2. 고래 ─────────────────────────────────────────────────
def insider(tickers):
    """openinsider.com 최근 90일 내부자 '매수' (P) — 종목별"""
    out = {}
    for t in tickers[:40]:
        url = ("http://openinsider.com/screener?s=" + urllib.parse.quote(t) + "&fd=90&xp=1&xs=&vl=&vh=&ocl=&och=&sic1=-1&sicl=100&sich=9999&grp=0"
               "&nfl=&nfh=&nil=&nih=&nol=&noh=&v2l=&v2h=&oc2l=&oc2h=&sortcol=0&cnt=40&page=1")
        try:
            h = http(url, timeout=20)
        except Exception as e:
            P("내부자 실패", t, e)
            time.sleep(1)
            continue
        m = re.search(r'<table[^>]*class="tinytable"[^>]*>(.*?)</table>', h, re.S)
        if not m:
            out[t] = []
            continue
        tb = m.group(1)
        heads = [re.sub(r"[^a-z]", "", re.sub(r"<[^>]+>|&nbsp;", " ", x).lower()) for x in re.findall(r"<th[^>]*>(.*?)</th>", tb, re.S)]
        rows = []
        for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", tb, re.S):
            cells = [re.sub(r"<[^>]+>", "", c).replace("&nbsp;", " ").strip() for c in re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S)]
            if len(cells) < 8:
                continue
            r = dict(zip(heads, cells))
            if not str(r.get("tradetype", "")).strip().startswith("P"):
                continue
            val = re.sub(r"[^\d\-]", "", r.get("value", "") or "0") or "0"
            rows.append({"d": (r.get("tradedate") or "")[:10], "who": (r.get("insidername") or "")[:30], "title": (r.get("title") or "")[:24],
                         "px": r.get("price", ""), "val": int(val)})
        out[t] = rows[:8]
        time.sleep(0.6)
    return out


def whale_plus(U):
    base = os.path.join(X.SRC, "whale40", "data")
    hist = X.jl(os.path.join(base, "history.json"), {}) or {}
    prev = X.jl(os.path.join(base, "prev.json"), {}) or {}
    WH = (X.jl(os.path.join(X.OUT, "whale_holdings.json"), {}) or {}).get("m", {})
    pf = X.person_fund()
    res = {"updated": X.NOW.strftime("%Y-%m-%d %H:%M")}
    # ① 매도 경보: 이번 분기에 여러 고래가 '전부 판' 종목
    sells = {}
    if len(hist) >= 2:
        qs = sorted(hist, key=X.qend)
        H, Pq = hist[qs[-1]], hist[qs[-2]]
        watch = set(prev.get("inst", [])) | set(prev.get("ppl", []))
        for t, v in Pq.items():
            if t == "NONE":
                continue
            gone = [b for b in v.get("by", []) if b not in set((H.get(t) or {}).get("by", []))]
            gone = X.uniq_whales([b for b in gone if b in watch] if watch else gone, pf)
            if gone:
                sells[t] = set(gone)
        res["quarter"] = qs[-1]
    for nm, m in WH.items():               # 보유 내역에서 '정리'한 종목도 합치기
        for x in m.get("sold") or []:
            sells.setdefault(x["t"], set()).add(nm)
    reduce_ = {}
    for nm, m in WH.items():               # 크게 줄인 종목 (−30% 이상)
        for x in m.get("items") or []:
            if x.get("chg") == "down" and (x.get("d") or 0) <= -30:
                reduce_.setdefault(x["t"], []).append([nm, x["d"]])
    sl = []
    for t, by in sells.items():
        by = X.uniq_whales(sorted(by), pf)
        red = reduce_.get(t, [])
        if len(by) + len(red) >= 2:
            px = X.wpx(t)
            last = px[max(px)] if px else None
            sl.append({"t": t, "n": len(by), "by": by[:8], "red": len(red), "rby": [r[0] for r in red][:5], "last": X.r2(last)})
    sl.sort(key=lambda x: (-(x["n"] + x["red"] * 0.5), -x["n"]))
    res["sells"] = sl[:25]
    # ② 확신도: 비중 × (신규 1.0 / 추가 매수 증가율 / 축소는 마이너스)
    conv = {}
    for nm, m in WH.items():
        for x in m.get("items") or []:
            w = x.get("w") or 0
            ch, d = x.get("chg"), x.get("d") or 0
            if ch == "new":
                v, tag = w * 1.0, "신규"
            elif ch == "up":
                v, tag = w * min(1.0, d / 100), f"+{d:.0f}%"
            elif ch == "down":
                v, tag = -w * min(1.0, abs(d) / 100), f"{d:.0f}%"
            else:
                continue
            c = conv.setdefault(x["t"], {"t": x["t"], "nm": x.get("nm"), "sc": 0.0, "buy": 0, "sell": 0, "who": []})
            c["sc"] += v
            if v > 0:
                c["buy"] += 1
            else:
                c["sell"] += 1
            c["who"].append([nm, tag, X.r2(w, 1)])
    cl = [dict(c, sc=X.r2(c["sc"], 2), who=sorted(c["who"], key=lambda w: -(w[2] or 0))[:8]) for c in conv.values() if c["buy"] >= 1]
    cl.sort(key=lambda c: -c["sc"])
    res["conviction"] = cl[:25]
    # ③ 내부자 매수 (고래가 산 종목 + 관심종목 미국 주식)
    wx = X.jl(os.path.join(X.OUT, "whale_x.json"), {}) or {}
    ts = [c["t"] for c in (wx.get("consensus") or [])[:15]] + [c["t"] for c in (wx.get("cheap") or [])[:8]] + [c["t"] for c in cl[:10]]
    ts += [s for s in all_watch(U) if re.fullmatch(r"[A-Z][A-Z.\-]{0,6}", s)]
    ts = [t for t in dict.fromkeys(ts) if re.fullmatch(r"[A-Z][A-Z.\-]{0,6}", t)]
    ins = cached("ins2", ",".join(sorted(ts)), lambda: insider(ts)) or {}
    res["insider"] = {t: v for t, v in ins.items() if v}
    res["insider_checked"] = len(ins)
    try:
        res["wstats"] = whale_follow_stats(hist, prev, pf)
    except Exception as e:
        P("고래별 성적 실패", e)
    X.js("whale_plus.json", res)
    P("고래+", len(sl), len(cl), len(res["insider"]))


def whale_follow_stats(hist, prev, pf):
    """고래별: 새로 산 종목을 공시일(분기말+46일)에 샀다면 지금까지 / 1년 뒤 수익률 분포"""
    qs = sorted(hist, key=X.qend)
    names = list(prev.get("inst", [])) + list(prev.get("ppl", []))
    today = dt.date.today()
    out = {}
    for m in names:
        rets, r1y = [], []
        for i in range(1, len(qs)):
            a, b = hist[qs[i]], hist[qs[i - 1]]
            start = X.qend(qs[i]) + dt.timedelta(days=46)
            if start >= today:
                continue
            for t, v in a.items():
                if t == "NONE" or m not in v.get("by", []) or m in (b.get(t) or {}).get("by", []):
                    continue
                px = X.wpx(t)
                if not px:
                    continue
                d0, p0 = X.at(px, start)
                if not p0:
                    continue
                last = px[max(px)]
                rets.append((last / p0 - 1) * 100)
                d1, p1 = X.at(px, start + dt.timedelta(days=365))
                if p1 and d1 and (dt.date.fromisoformat(d1) - start).days >= 300:
                    r1y.append((p1 / p0 - 1) * 100)
        rets = [r for r in rets if -95 < r < 1000]
        if len(rets) >= 3:
            srt = sorted(rets)
            bins = [0] * 7          # <-30, -30~-10, -10~0, 0~10, 10~30, 30~100, 100+
            for r in rets:
                bins[0 if r < -30 else 1 if r < -10 else 2 if r < 0 else 3 if r < 10 else 4 if r < 30 else 5 if r < 100 else 6] += 1
            out[m] = {"n": len(rets), "avg": X.r2(sum(rets) / len(rets)), "med": X.r2(srt[len(srt) // 2]), "win": X.r2(sum(1 for r in rets if r > 0) / len(rets) * 100, 0),
                      "bins": bins, "n1y": len(r1y), "avg1y": X.r2(sum(r1y) / len(r1y)) if r1y else None,
                      "win1y": X.r2(sum(1 for r in r1y if r > 0) / len(r1y) * 100, 0) if r1y else None}
    return out


# ── 3. 주봉 컵 ───────────────────────────────────────────────
def wcup_one(df):
    import numpy as np
    H, L, C = df["High"].values, df["Low"].values, df["Close"].values
    n = len(C)
    if n < 40:
        return None
    lo_i = max(0, n - 66)
    if n - 7 <= lo_i:
        return None
    Li = lo_i + int(np.argmax(H[lo_i:n - 7]))
    left = H[Li]
    pre = L[max(0, Li - 30):Li]
    if len(pre) and left < 1.15 * pre.min():          # 컵 전에 오름세가 있어야
        return None
    Bi = Li + int(np.argmin(L[Li:n]))
    bottom = L[Bi]
    depth = 1 - bottom / left
    if not (0.12 <= depth <= 0.5) or Bi - Li < 3 or n - 1 - Bi < 3:
        return None
    Ri = Bi + int(np.argmax(H[Bi:n]))
    right = H[Ri]
    if right < left * 0.9:
        return None
    hw = n - 1 - Ri
    hlow = L[Ri:n].min()
    hdepth = 1 - hlow / right if hw >= 1 else 0.0
    if hw > 8 or hdepth > 0.15 or hlow < bottom + (left - bottom) * 0.5:
        return None
    pivot = max(left, right) if hw >= 1 else left
    last = C[-1]
    dist = (last / pivot - 1) * 100
    if not (-12 <= dist <= 5):
        return None
    weeks = n - 1 - Li
    if weeks < 7:
        return None
    score = 100 - abs(depth * 100 - 25) * 1.2 - hdepth * 100 * 1.5 - max(0, -dist) * 2 + min(10, (right / left - 0.9) * 100)
    return {"depth": round(depth * 100, 1), "weeks": int(weeks), "hw": int(hw), "hd": round(hdepth * 100, 1), "pivot": round(float(pivot), 4),
            "last": round(float(last), 4), "dist": round(float(dist), 2), "score": round(float(score), 1),
            "spark": [round(float(v), 4) for v in C[-60:]], "li": int(60 - (n - Li)) if n - Li <= 60 else 0}


def weekly_cup():
    path = os.path.join(X.OUT, "wcup.json")
    old = X.jl(path, {}) or {}
    if (old.get("updated") or "")[:10] == X.TODAY:
        return
    import yfinance as yf
    import pandas as pd
    try:
        sec = hjson(OPD + "sec.json", timeout=60)
        idx = hjson(OPD + "idx.json", timeout=60)
    except Exception as e:
        P("주봉컵 목록 실패", e)
        return
    mkt = {r[0]: r[2] for r in idx if len(r) > 2 and not (len(r) > 5 and r[5] == "E")}
    name = {r[0]: r[1] for r in idx}
    N = {"US": 450, "KR": 200, "JP": 120, "HK": 80, "CN": 80}
    uni = []
    for m, k in N.items():
        cand = [(s, v[2] or 0) for s, v in sec.items() if mkt.get(s) == m and isinstance(v, list) and len(v) > 2]
        cand.sort(key=lambda x: -x[1])
        uni += [s for s, _ in cand[:k]]
    out = []
    for i in range(0, len(uni), 120):
        part = uni[i:i + 120]
        try:
            df = yf.download(part, period="3y", interval="1wk", group_by="ticker", auto_adjust=False, progress=False, threads=True)
        except Exception as e:
            P("주봉 실패", e)
            continue
        for s in part:
            try:
                sub = (df[s] if isinstance(df.columns, pd.MultiIndex) else df)[["High", "Low", "Close"]].dropna()
                r = wcup_one(sub)
                if r:
                    v = sec.get(s) or ["", "", 0]
                    r.update({"s": s, "n": name.get(s, s), "mkt": mkt.get(s), "sector": v[1] or v[0], "cap": v[2]})
                    out.append(r)
            except Exception:
                continue
    out.sort(key=lambda r: -r["score"])
    X.js("wcup.json", {"updated": X.NOW.strftime("%Y-%m-%d %H:%M"), "n_scan": len(uni), "items": out[:60]})
    P("주봉 컵", len(out), "/", len(uni))


# ── 4. 연속 갭 ───────────────────────────────────────────────
def gap_plus():
    gap, day = latest_json("gap", "cards.json", {})
    cup, _ = latest_json("cup", "cards.json", {})
    codes = {}
    for r in (gap or {}).get("top", []) + (cup or {}).get("top", [])[:30]:
        codes[r["code"]] = r.get("name") or r["code"]
    syms = []
    for c in codes:
        y = X.ysym(c)
        syms += [y, y[:-3] + ".KQ"] if y.endswith(".KS") else [y]
    X.load_prices(syms)
    out = []
    for c, nm in codes.items():
        y = X.ysym(c)
        px = X.PX.get(y) if X.PX.get(y) is not None else X.PX.get(y[:-3] + ".KQ") if y.endswith(".KS") else None
        if px is None or "Open" not in px or len(px) < 25:
            continue
        t = px.iloc[-21:]
        gaps = []
        for i in range(1, len(t)):
            o, ph = float(t["Open"].iloc[i]), float(t["High"].iloc[i - 1])
            if ph > 0 and o > ph * 1.01:
                lowk = float(t["Low"].iloc[i])
                gaps.append({"d": t.index[i].strftime("%Y-%m-%d"), "g": X.r2((o / float(t["Close"].iloc[i - 1]) - 1) * 100), "held": lowk > ph})
        if len(gaps) >= 2:
            last = float(px["Close"].iloc[-1])
            out.append({"code": c, "name": nm, "n": len(gaps), "gaps": gaps[-4:], "r20": X.r2((last / float(t["Close"].iloc[0]) - 1) * 100),
                        "all_held": all(g["held"] for g in gaps)})
    out.sort(key=lambda x: (-x["n"], -(x["r20"] or 0)))
    X.js("gap_plus.json", {"updated": X.NOW.strftime("%Y-%m-%d %H:%M"), "date": day, "multi": out[:25]})
    P("연속 갭", len(out))


# ── 5. 조용한 매집 보강 ─────────────────────────────────────
def isin_kr(code):
    """한국 종목코드 → ISIN (KR7 + 코드 + 00 + 검증숫자)"""
    body = "KR7" + code + "00"
    digits = "".join(str(int(ch, 36)) for ch in body)
    tot = 0
    for i, ch in enumerate(reversed(digits)):
        d = int(ch)
        if i % 2 == 0:
            d *= 2
            d = d - 9 if d > 9 else d
        tot += d
    return body + str((10 - tot % 10) % 10)


def pension_flow(code):
    """연기금·프로그램 순매수 (다음 금융 → KRX 순서로 시도, 못 받으면 None)"""
    out = {}
    try:
        j = hjson(f"https://finance.daum.net/api/investor/days?symbolCode=A{code}&page=1&perPage=5",
                  headers={"Referer": f"https://finance.daum.net/quotes/A{code}", "Accept": "application/json"}, timeout=15)
        rows = j.get("data") if isinstance(j, dict) else j
        for row in rows or []:
            for k, v in row.items():
                kl = k.lower()
                if "pension" in kl and isinstance(v, (int, float)):
                    out["pen"] = out.get("pen", 0) + v
                if "program" in kl and isinstance(v, (int, float)):
                    out["prog"] = out.get("prog", 0) + v
        if out:
            out["src"] = "다음"
            return out
        DIAG["daum"] = "키 없음: " + ",".join(sorted((rows or [{}])[0].keys()))[:200]
    except Exception as e:
        DIAG["daum"] = f"{type(e).__name__} {str(e)[:120]}"
    try:
        end = dt.date.today()
        start = end - dt.timedelta(days=9)
        data = urllib.parse.urlencode({"bld": "dbms/MDC/STAT/standard/MDCSTAT02303", "isuCd": isin_kr(code), "strtDd": start.strftime("%Y%m%d"),
                                       "endDd": end.strftime("%Y%m%d"), "askBid": "3", "trdVolVal": "2", "detailView": "1"}).encode()
        j = hjson("http://data.krx.co.kr/comm/bldAttendant/getJsonData.cmd", data=data,
                  headers={"Referer": "http://data.krx.co.kr/contents/MDC/MDI/mdiLoader/index.cmd", "Content-Type": "application/x-www-form-urlencoded"}, timeout=15)
        for row in j.get("output") or []:
            num = lambda s: float(str(s or "0").replace(",", "") or 0)
            if "연기금" in str(row.get("INVST_TP_NM", "")):
                out["pen"] = num(row.get("NETBID_TRDVAL"))
        if out:
            out["src"] = "KRX"
            return out
        DIAG["krx"] = "연기금 줄 없음: " + str(j)[:160]
    except Exception as e:
        DIAG["krx"] = f"{type(e).__name__} {str(e)[:120]}"
    return None


SEC_MAP = None
DIAG = {}          # 바깥 자료원 오류 기록 (accum_x.json 의 diag 로 남김)
SEC_UA = {"User-Agent": "CH Investing chkchp0702-spec@users.noreply.github.com", "Accept-Encoding": "gzip, deflate", "Accept": "application/json"}


def sec_13dg(ticker):
    """미국: 최근 60일 안에 이 회사에 대한 5% 이상 대량 보유 신고 (SC 13D·13G)"""
    global SEC_MAP
    try:
        if SEC_MAP is None:
            j = hjson("https://www.sec.gov/files/company_tickers.json", timeout=30, headers=SEC_UA)
            SEC_MAP = {v["ticker"].upper(): int(v["cik_str"]) for v in j.values()}
        cik = SEC_MAP.get(ticker.upper())
        if not cik:
            DIAG["sec_nocik"] = DIAG.get("sec_nocik", []) + [ticker]
            return []
        j = hjson(f"https://data.sec.gov/submissions/CIK{cik:010d}.json", timeout=20, headers=SEC_UA)
        r = j.get("filings", {}).get("recent", {})
        cut = (dt.date.today() - dt.timedelta(days=60)).isoformat()
        out = []
        for f, d, acc in zip(r.get("form", []), r.get("filingDate", []), r.get("accessionNumber", [])):
            if d < cut:
                break
            if re.match(r"^(SC 13[DG]|SCHEDULE 13[DG])", f):
                out.append({"f": f.replace("SCHEDULE", "SC"), "d": d,
                            "u": f"https://www.sec.gov/Archives/edgar/data/{cik}/{acc.replace('-', '')}/{acc}-index.htm"})
        time.sleep(0.15)
        return out
    except Exception as e:
        P("13D/G 실패", ticker, e)
        DIAG["sec"] = f"{ticker}: {type(e).__name__} {str(e)[:120]}"
        return None


def accum_plus(U):
    path = os.path.join(X.OUT, "accum_x.json")
    A = X.jl(path, {}) or {}
    days = sorted(d for d in os.listdir(os.path.join(X.ARC, "accum")) if re.match(r"20\d\d-\d\d-\d\d$", d)) if os.path.isdir(os.path.join(X.ARC, "accum")) else []
    if not A or not days:
        return
    rows = {r["code"]: r for r in X.jl(os.path.join(X.ARC, "accum", days[-1], "list.json"), []) or []}
    prev = {r["code"]: r for r in X.jl(os.path.join(X.ARC, "accum", days[-2], "list.json"), []) or []} if len(days) >= 2 else {}
    for o in A.get("items") or []:
        r = rows.get(o["code"]) or {}
        y = X.ysym(o["code"])
        px = X.PX.get(y) if X.PX.get(y) is not None else X.PX.get(y[:-3] + ".KQ") if y.endswith(".KS") else None
        comp = {"매집점수": min(100, r.get("score") or 0)}
        if px is not None and len(px) > 60:
            rng = (px["High"] - px["Low"]) / px["Close"]
            contr = float(rng.iloc[-10:].mean() / max(1e-9, rng.iloc[-60:].mean()))
            o["contr"] = X.r2(contr)
            comp["변동성 축소"] = max(0, min(100, (1.3 - contr) / 0.7 * 100))
            if "Volume" in px:
                o["vspark"] = [int(v) for v in px["Volume"].iloc[-60:].fillna(0).values]
                o["pspark"] = [X.r2(float(v), 4) for v in px["Close"].iloc[-60:].values]
                val = px["Close"] * px["Volume"]
                v5, v20 = float(val.iloc[-5:].mean()), float(val.iloc[-25:-5].mean())
                if v20 > 0:
                    o["v5"] = X.r2(v5 / v20)
                    o["dry"] = v5 / v20 < 0.5
        comp["거래량"] = min(100, (r.get("vol") or 0) / 3 * 100)
        if o.get("flow"):
            f5 = o["flow"][:5]
            F, Oo = sum(d["f"] for d in f5), sum(d["o"] for d in f5)
            comp["외국인·기관"] = 100 if F > 0 and Oo > 0 else 50 if F > 0 or Oo > 0 else 0
        w = {"매집점수": 0.4, "변동성 축소": 0.2, "거래량": 0.2, "외국인·기관": 0.2}
        tw = sum(w[k] for k in comp)
        o["power"] = round(sum(comp[k] * w[k] for k in comp) / tw)
        o["comp"] = {k: round(v) for k, v in comp.items()}
        if re.fullmatch(r"\d{6}(\.K[SQ])?", o["code"]) and (r.get("score") or 0) >= 60:
            pf = cached("pen", o["code"][:6], lambda: pension_flow(o["code"][:6]))
            if pf:
                o["pen"] = pf
        elif re.fullmatch(r"[A-Z][A-Z.\-]{0,6}", o["code"]):
            f = cached("dg4", o["code"], lambda: sec_13dg(o["code"]))
            if f is not None:
                o["dg"] = f
    for s in all_watch(U):
        if re.fullmatch(r"[A-Z][A-Z.\-]{0,6}", s) and not any(o["code"] == s for o in A["items"]):
            f = cached("dg4", s, lambda: sec_13dg(s))
            if f:
                A.setdefault("watch_dg", {})[s] = f
    A["dropped"] = [{"code": c, "name": p.get("name"), "score": p.get("score"), "mkt": p.get("mkt")} for c, p in prev.items() if c not in rows][:20]
    A["prev_day"] = days[-2] if len(days) >= 2 else None
    A["diag"] = DIAG
    json.dump(A, open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    P("매집+", len(A.get("items") or []), "빠짐", len(A["dropped"]))


# ── 6. 알림: 관심종목 · 아침 요약 · 단타 연속 손절 ─────────────
def user_topic(uid):
    return "chkchp-ch-u-" + uid


def today_hits():
    """오늘 각 탭에 뜬 신호 → {심볼(야후식): [설명, 탭]}"""
    hits = {}

    def add(code, txt, tab):
        hits.setdefault(kn(code), []).append([txt, tab])
    cup, cday = latest_json("cup", "cards.json", {})
    for r in (cup or {}).get("top", []) + (cup or {}).get("ath", []):
        if r.get("brk") and r.get("brkday") == cday:
            add(r["code"], "☕ 컵 돌파", "cup")
        elif r.get("dist") is not None and -3 <= r["dist"] < 0:
            add(r["code"], f"☕ 컵 돌파 임박 ({-r['dist']:.1f}% 남음)", "cup")
    gap, _ = latest_json("gap", "cards.json", {})
    for r in (gap or {}).get("top", []):
        if r.get("new"):
            add(r["code"], f"📈 새 갭 +{r.get('gap') or 0:.0f}%", "gap")
    ax = X.jl(os.path.join(X.OUT, "accum_x.json"), {}) or {}
    for o in ax.get("items") or []:
        if o.get("brk"):
            add(o["code"], "🤫 매집 박스 돌파", "accum")
    acc, aday = latest_json("accum", "list.json", [])
    for r in acc or []:
        if (r.get("days") or 0) == 1:
            add(r["code"], "🤫 조용한 매집 새로 포착", "accum")
    da, dday = latest_json("danta", "alerts.json", [])
    if dday == X.TODAY:
        for r in da or []:
            if r.get("sent", True):   # 🙋 기록만 한 알람은 관심종목 알림에도 안 넣음 (10/14)
                add(r["code"], f"⚡ 단타 알람 {r.get('time')} {r.get('type')}", "danta")
    wx = X.jl(os.path.join(X.OUT, "whale_x.json"), {}) or {}
    for c in (wx.get("consensus") or [])[:20]:
        add(c["t"], f"🐋 고래 {c['n']}명 새로 매수", "whale")
    return hits


def alerts2(U):
    hits = today_hits()
    # ① 관심종목 신호 → 사용자별 주제
    IMP = lambda txt: 3 if ("돌파" in txt and "임박" not in txt) or "단타" in txt else 2 if ("임박" in txt or "갭" in txt or "고래" in txt) else 1
    sent = X.jl(X.SENT_P, {}) or {}
    for uid, u in U.items():
        lim = u.get("lim") or 99
        used = sum(1 for k, v in sent.items() if k.startswith(f"w:{uid}:") and v == X.TODAY)
        cand = []
        for it in u.get("wl") or []:
            s, nm = it[0], it[1]
            for txt, tab in hits.get(kn(s), []):
                cand.append((IMP(txt), s, nm, txt, tab))
        cand.sort(key=lambda x: -x[0])
        for imp, s, nm, txt, tab in cand:
            if used >= lim:
                break
            key = f"w:{uid}:{s}:{txt[:14]}:{X.TODAY}"
            if key in sent:
                continue
            X.push("u", f"⭐ {nm[:16]} — {txt}", "관심종목에 신호가 떴어요. 눌러서 확인.", tab, key, tags="star", syms=[[s, None]],
                   quiet=tuple(u.get("quiet") or X.QUIET), full_topic=user_topic(uid), log=False, level="hi" if imp == 3 else "mid" if imp == 2 else "lo")
            used += 1
    # ①-2 📌 내 고객 상품 변동 (10/28 동료 PB ③·④) — 하루 한 번, 사용자별 한 묶음: 만기·이자일 D-3 안 · 펀드 1주 ±3% · ELS 평가 D-3 안
    try:
        cp_alerts(U)
    except Exception as e:
        P("고객 상품 알림 실패", e)
    # ④ 월요일 아침: 지난주 알림 성적 (보낸 때 가격 → 지금)
    now = dt.datetime.now(X.KST)
    if now.weekday() == 0 and 8 <= now.hour < 12:
        try:
            weekly_report()
        except Exception as e:
            P("주간 알림 성적 실패", e)
    # ② 단타: 오늘 연속 손절 3번
    S = X.jl(os.path.join(X.OUT, "danta_stats.json"), {}) or {}
    t = S.get("today") or {}
    if t.get("d") == X.TODAY and (t.get("streak") or 0) >= 3:
        X.push("danta", f"🛑 단타 연속 손절 {t['streak']}번", f"오늘 가상 매매 {t.get('pnl', 0):+.1f}% · 오늘은 쉬어 가는 게 좋아요.", "danta", f"streak:{X.TODAY}:{t['streak']}", tags="stop_sign", quiet=None)
    # ③ ☀️ PB 한 장 — 07:55 ~ 10:59 첫 실행 때 한 번 (brief.yml 이 07:58 에 먼저 보냄 · 같은 key 라 두 번 안 감)
    h, mi = dt.datetime.now(X.KST).hour, dt.datetime.now(X.KST).minute
    if (h == 7 and mi >= 55) or 8 <= h < 11:
        msg = brief_text(hits)
        if msg:
            X.push("brief", f"☀️ {dt.datetime.now(X.KST).strftime('%m/%d')} 오늘 한 장", msg, "market", f"brief:{X.TODAY}", tags="sunny", quiet=None, level="mid")
            for uid, u in U.items():
                if not u.get("brief", 1):
                    continue
                mine = [f"⭐ {it[1][:12]}: " + ", ".join(x[0] for x in hits.get(kn(it[0]), [])[:2]) for it in u.get("wl") or [] if hits.get(kn(it[0]))]
                if mine:
                    X.push("u", "☀️ 내 관심종목 아침 요약", "\n".join(mine[:8]), "market", f"ubrief:{uid}:{X.TODAY}", tags="sunny",
                           quiet=None, full_topic=user_topic(uid), log=False)


def _addm(s, m):
    y, mo, d = int(s[:4]), int(s[5:7]), int(s[8:10])
    mo += m; y += (mo - 1) // 12; mo = (mo - 1) % 12 + 1
    import calendar
    return dt.date(y, mo, min(d, calendar.monthrange(y, mo)[1]))


def cp_alerts(U):
    today = dt.date.today()
    PR = X.jl(os.path.join(X.OUT, "products.json"), {}) or {}
    F = {f.get("c"): f for f in PR.get("funds") or []}
    B = {b.get("code"): b for b in PR.get("krw") or []}
    now = dt.datetime.now(X.KST)
    if not (8 <= now.hour < 20):
        return
    # 🔍 11/05 B8 「내 일이 생길 때만」 — 채권 매수 금리가 어제보다 0.15%p 넘게 움직이면(값이 크게 바뀜) 같이 알림
    PV_P = os.path.join(X.OUT, "cp_prev.json")
    PV = X.jl(PV_P, {}) or {}
    yday = PV.get("d")
    prev = PV.get("y") or {}
    if yday != X.TODAY:
        PV = {"d": X.TODAY, "y": {c: b.get("buy") for c, b in B.items() if b.get("buy") is not None}, "p": prev}
        json.dump(PV, open(PV_P, "w", encoding="utf-8"), ensure_ascii=False)
    old_y = PV.get("p") or {}
    for uid, u in U.items():
        key = f"cp:{uid}:{X.TODAY}"
        lines = []
        for k, cid, nm, mat in u.get("cp") or []:
            if k == "fund":
                f = F.get(cid)
                if f and f.get("w1") is not None and abs(f["w1"]) >= 3:
                    lines.append(f"📦 {nm[:18]} 1주 {f['w1']:+.1f}%")
                continue
            if mat:
                try:
                    dm = (dt.date.fromisoformat(mat) - today).days
                except Exception:
                    dm = None
                if dm is not None and 0 <= dm <= 3:
                    lines.append(f"🏦 {nm[:18]} 만기 D-{dm} · 재투자 상담")
            b = B.get(cid) if k == "krw" else None
            if b and b.get("buy") is not None and old_y.get(cid) is not None and abs(b["buy"] - old_y[cid]) >= 0.15:
                dy = b["buy"] - old_y[cid]
                lines.append(f"🏦 {nm[:18]} 매수 금리 {old_y[cid]:.2f}→{b['buy']:.2f}% ({dy:+.2f}%p) · " + ("값 내려감 — 추가 매수 기회" if dy > 0 else "값 올라감 — 차익 상담"))
            if b and b.get("freq") and b.get("issue") and "복리" not in str(b.get("ctype") or ""):
                t, n = dt.date.fromisoformat(b["issue"]), 0
                while t < today and n < 600:
                    t = _addm(t.isoformat(), int(b["freq"])); n += 1
                if 0 <= (t - today).days <= 3:
                    lines.append(f"🏦 {nm[:18]} 이자 지급일 D-{(t - today).days}")
        for isin, nm, keyx, base in u.get("els") or []:
            try:
                pr = keyx.split("|"); cyc = int(pr[2]); bars = pr[1].split("-")
                t, kk = dt.date.fromisoformat(base), 0
                while t <= today and kk < len(bars):
                    t = _addm(base, cyc * (kk + 1)); kk += 1
                dd = (t - today).days
                if 0 <= dd <= 3:
                    lines.append(f"🎯 {nm[:18]} {'만기' if kk == len(bars) else str(kk) + '차'} 평가 D-{dd} · 배리어 {bars[kk - 1]}")
            except Exception:
                continue
        if lines:
            X.push("u", "📌 내 고객 상품 — 오늘 챙길 것", "\n".join(lines[:8]), "home", key, tags="pushpin", quiet=tuple(u.get("quiet") or X.QUIET), full_topic=user_topic(uid), log=False, level="mid")


def weekly_report():
    lg = X.jl(os.path.join(X.OUT, "push_log.json"), []) or []
    cut = (dt.date.today() - dt.timedelta(days=8)).isoformat()
    items = [(x, s) for x in lg if x["t"][:10] >= cut for s in (x.get("syms") or []) if s and s[1]]
    if not items:
        return
    syms = list({X.ysym(s[0]) for _, s in items})
    syms += [y[:-3] + ".KQ" for y in syms if y.endswith(".KS")]
    X.load_prices(syms, period="1mo")
    res = []
    for x, (sym, p0) in items:
        y = X.ysym(sym)
        px = X.PX.get(y) if X.PX.get(y) is not None else X.PX.get(y[:-3] + ".KQ") if y.endswith(".KS") else None
        if px is None or not p0:
            continue
        r = (float(px["Close"].iloc[-1]) / float(p0) - 1) * 100
        if abs(r) < 80:
            res.append((r, sym, x["title"]))
    if not res:
        return
    res.sort(key=lambda z: -z[0])
    avg = sum(r for r, _, _ in res) / len(res)
    win = sum(1 for r, _, _ in res if r > 0)
    msg = f"알림 {len(res)}종목 · 평균 {avg:+.1f}% · 오른 종목 {win}/{len(res)}\n잘 간 것: " + ", ".join(f"{s} {r:+.1f}%" for r, s, _ in res[:3]) + "\n못 간 것: " + ", ".join(f"{s} {r:+.1f}%" for r, s, _ in res[-2:])
    X.push("brief", "📊 지난주 알림 성적", msg, "alarm", f"weekly:{X.TODAY}", tags="bar_chart", level="lo")
    X.js("push_weekly.json", {"date": X.TODAY, "n": len(res), "avg": X.r2(avg), "win": win, "rows": [[s, X.r2(r), t] for r, s, t in res]})


def strip(t):
    return re.sub(r"<[^>]+>", "", re.sub(r"<br\s*/?>", " ｜ ", str(t or ""), flags=re.I)).replace("&nbsp;", " ").strip()


def brief_text(hits):
    """☀️ PB 한 장 (10/28 사용자 「동료 PB」 — 아침 8시 고정): ① 국면 한 줄 ② 고객에게 할 말 3줄 ③ 오늘 만기·이벤트.
       시황리포트 data.json 의 kakao.lines(고객용 5줄)·summary·schedule 을 그대로 씀 → 리포트가 좋아지면 알림도 좋아짐."""
    L = []
    cs = sorted(glob.glob(os.path.join(X.ARC, "sector", "20*", "compass.json")))
    reg = ""
    if cs:
        C = X.jl(cs[-1], {}) or {}
        ms = C.get("markets") or {}
        reg = " · ".join(f"{m['flag']}{m['regime'][:2]}" for k, m in ms.items())
    md = sorted(d for d in glob.glob(os.path.join(X.ARC, "market", "20*", "data.json")))
    d = X.jl(md[-1], {}) if md else {}
    d = d or {}
    one = strip(d.get("one_liner"))[:90]
    L.append("🧭 " + (reg + (" — " if reg and one else "") + one if (reg or one) else "국면 자료 없음"))
    kk = [strip(x) for x in ((d.get("kakao") or {}).get("lines") or [])]
    if not kk:
        kk = [strip(x) for x in ((d.get("summary") or {}).get("three_lines") or [])]
    PB = X.jl(os.path.join(X.OUT, "pbbrief.json"), {}) or {}        # 10/28 pbbrief.py(장중 매시간)와 같은 글
    if str(PB.get("asof", ""))[:10] == X.TODAY and PB.get("talk"):
        kk = list(PB["talk"])
    # 🔍 11/05 B5 「알림 본문 자체가 쓸 만하게」 — 고객 전화가 오면 그대로 할 한 마디(오늘 한 장 advice.read)를 맨 앞에
    rd = strip(((PB.get("advice") or {}).get("read") or "")) if str(PB.get("asof", ""))[:10] == X.TODAY else ""
    if rd:
        L.insert(0, "📞 고객 전화엔: " + rd[:120])
    if kk:
        L.append("💬 고객에게 할 말")
        for x in kk[:3]:
            L.append("· " + x[:120])
    ev = []
    for sc in (d.get("schedule") or [])[:1]:
        ev.append(strip(sc.get("what"))[:70])
    ec = X.jl(os.path.join(X.OUT, "earn_cal.json"), {}) or {}
    soon = [x for x in ec.get("items") or [] if x["kind"] == "실적" and x["d"] <= (dt.date.today() + dt.timedelta(days=1)).isoformat()]
    if soon:
        ev.append("실적 " + ", ".join(f"{x['n'][:10]}" for x in soon[:3]))
    els = X.jl(os.path.join(X.OUT, "els_watch.json"), {}) or {}
    for x in (els.get("soon") or [])[:3]:
        ev.append(strip(x)[:60])
    if ev:
        L.append("📅 오늘 " + " · ".join(ev))
    by = {}
    for s, xs in hits.items():
        for txt, tab in xs:
            by[tab] = by.get(tab, 0) + 1
    nm = {"cup": "☕ 컵", "gap": "📈 갭", "whale": "🐋 큰손"}
    sig = " · ".join(f"{nm[k]} {v}" for k, v in by.items() if k in nm)
    if sig:
        L.append("신호 " + sig + " (앱 신호 탭)")
    # 🔍 11/05 B6 「이 앱은 제안서 뽑는 앱」 — 알림을 하나 더 보내지 않고(알림 다이어트) 아침 한 장 끝에 한 줄
    PP = X.jl(os.path.join(X.OUT, "proposal.json"), {}) or {}
    if str(PP.get("at", ""))[:10] == X.TODAY and PP.get("forms"):
        L.append(f"📝 오늘 시황에 맞춘 제안서 기본폼 {len(PP['forms'])}종 준비 — 고객 이름·성향·금액만 넣으면 PDF·PPT (제안서 탭)")
    return "\n".join(L)


# ── 7. 시황: 내 배분 vs 시장 · 킥 되감기 ─────────────────────────
KICK_SEED = [   # 형식에 킥 칸이 생기기 전(9/29·10/1) 리포트의 킥
    {"date": "2026-09-29", "title": "지수 기록 −1.5%인데 430개 종목 합산 −21.7% · 신저가가 신고가보다 9일 연속 많음", "so": "지수는 멀쩡, 종목은 약세장 — 종목보다 현금·지수 쪽", "view": "down"},
    {"date": "2026-10-01", "title": "유가·물가·연준 셋 다 내렸는데 미 10년 금리만 올랐음 (5.298%)", "so": "남는 원인은 국채 공급 — 장기채 0 유지", "view": "rate_up"},
]


def market_perf():
    import re as _re
    led = X.jl(os.path.join(X.ARC, "market", "ledger.json"), {}) or {}
    alloc = led.get("allocation") or []
    if not alloc:
        return
    start = "2026-09-18"
    groups = []
    syms = ["^KS11", "^GSPC"]
    for a in alloc:
        ins = a.get("instruments") or ""
        tk = [t for t in _re.findall(r"(?<![A-Za-z0-9])([A-Z]{2,5})(?![A-Za-z0-9])", ins) if t not in ("TIGER", "RISE", "KRX", "ETF", "SOL", "ACE", "AI", "HBM", "CD")]
        kr = [c + ".KS" for c in _re.findall(r"(?<![0-9A-Z])(\d{6})(?![0-9])", ins)]
        g = (tk + kr)[:4]
        if "현금" in a["name"]:
            g = ["SGOV"]
        groups.append({"name": a["name"], "pct": a["pct"], "syms": g})
        syms += g
    X.load_prices(list(dict.fromkeys(syms + [x[:-3] + ".KQ" for x in syms if x.endswith(".KS")])), period="3mo")
    import pandas as pd
    def series(sy):
        px = X.PX.get(sy)
        if px is None and sy.endswith(".KS"):
            px = X.PX.get(sy[:-3] + ".KQ")
        if px is None:
            return None
        c = px["Close"]
        c = c[c.index >= pd.Timestamp(start)]
        return c / c.iloc[0] if len(c) else None
    idx = None
    parts = []
    for g in groups:
        ss = [series(sy) for sy in g["syms"]]
        ss = [x for x in ss if x is not None]
        if not ss:
            continue
        gs = pd.concat(ss, axis=1).ffill().mean(axis=1)
        parts.append((g, gs))
    if not parts:
        return
    allidx = sorted(set().union(*[set(x.index) for _, x in parts]))
    tot = sum(g["pct"] for g, _ in parts)
    port = sum(x.reindex(allidx).ffill().bfill() * g["pct"] / tot for g, x in parts)
    ks, sp = series("^KS11"), series("^GSPC")
    def lst(x):
        x = x.reindex(allidx).ffill().bfill() if x is not None else None
        return [X.r2(float(v) * 100, 2) for v in x.values] if x is not None else []
    out = {"updated": X.NOW.strftime("%Y-%m-%d %H:%M"), "start": start, "dates": [d.strftime("%m/%d") for d in allidx],
           "port": lst(port), "kospi": lst(ks), "sp500": lst(sp),
           "groups": [{"name": g["name"], "pct": g["pct"], "syms": g["syms"], "ret": X.r2((float(x.iloc[-1]) - 1) * 100)} for g, x in parts]}
    # 킥 되감기: 킥 날짜 → 지금까지 코스피·S&P·미 10년
    kicks = list(KICK_SEED)
    for f in sorted(glob.glob(os.path.join(X.ARC, "market", "20*", "data.json"))):
        d = X.jl(f, {}) or {}
        k = d.get("kick")
        if k and not k.get("none") and k.get("title"):
            kicks.append({"date": d.get("date") or os.path.basename(os.path.dirname(f))[:10], "title": re.sub(r"<[^>]+>", "", k["title"]), "so": re.sub(r"<[^>]+>", "", k.get("so", ""))})
    X.load_prices(["^TNX"], period="3mo")
    def chg(sy, d0):
        px = X.PX.get(sy)
        if px is None:
            return None
        c = px["Close"]
        a = c[c.index >= pd.Timestamp(d0)]
        if not len(a):
            return None
        return float(a.iloc[-1]) - float(a.iloc[0]) if sy == "^TNX" else (float(a.iloc[-1]) / float(a.iloc[0]) - 1) * 100
    for k in kicks:
        k["kospi"] = X.r2(chg("^KS11", k["date"]))
        k["sp500"] = X.r2(chg("^GSPC", k["date"]))
        t = chg("^TNX", k["date"])
        k["us10y_bp"] = X.r2(t * 100, 1) if t is not None else None
    out["kicks"] = sorted(kicks, key=lambda k: k["date"], reverse=True)
    try:
        tn, kp = X.PX.get("^TNX"), X.PX.get("^KS11")
        if tn is not None and kp is not None:
            j = pd.concat([tn["Close"].rename("y"), kp["Close"].rename("k")], axis=1).ffill().dropna().iloc[-40:]
            out["ratemap"] = [[d.strftime("%Y-%m-%d"), X.r2(float(r.y), 3), X.r2(float(r.k), 2)] for d, r in j.iterrows()]
    except Exception as e:
        P("금리 지도 실패", e)
    X.js("market_perf.json", out)
    P("내 배분 vs 시장", out["port"][-1] if out["port"] else None, "킥", len(kicks))


# ── 8. 미국 갭 → 다음 날 한국 짝꿍 ─────────────────────────────
PAIRS = [("NVDA", ["005930.KS", "000660.KS", "042700.KS"]), ("MU", ["000660.KS", "005930.KS"]), ("AVGO", ["000660.KS"]), ("AMD", ["000660.KS", "005930.KS"]),
         ("GEV", ["267260.KS", "010120.KS", "298040.KS"]), ("VRT", ["267260.KS", "010120.KS"]), ("ETN", ["010120.KS"]),
         ("LMT", ["012450.KS", "064350.KS"]), ("RTX", ["012450.KS"]), ("TSLA", ["373220.KS", "006400.KS", "247540.KQ"]),
         ("LLY", ["207940.KS", "196170.KQ"]), ("CEG", ["034020.KS", "052690.KS"]), ("OKLO", ["034020.KS"]), ("META", ["035420.KS"]), ("GOOGL", ["035420.KS"])]


def gap_pairs():
    path = os.path.join(X.OUT, "gap_pairs.json")
    old = X.jl(path, {}) or {}
    if (old.get("updated") or "")[:10] == X.TODAY:
        return
    import yfinance as yf
    import pandas as pd
    us = [u for u, _ in PAIRS]
    kr = sorted({k for _, ks in PAIRS for k in ks})
    try:
        du = yf.download(us, period="2y", interval="1d", group_by="ticker", auto_adjust=False, progress=False, threads=True)
        dk = yf.download(kr, period="2y", interval="1d", group_by="ticker", auto_adjust=False, progress=False, threads=True)
    except Exception as e:
        P("짝꿍 실패", e)
        return
    out = []
    for u, ks in PAIRS:
        try:
            a = du[u][["Open", "Close"]].dropna()
        except Exception:
            continue
        g = (a["Open"] / a["Close"].shift(1) - 1) * 100
        days = g[g.abs() >= 3]
        for k in ks:
            try:
                b = dk[k][["Open", "Close"]].dropna()
            except Exception:
                continue
            rk = (b["Close"] / b["Close"].shift(1) - 1) * 100
            ok = (b["Open"] / b["Close"].shift(1) - 1) * 100
            up, dn = [], []
            for d, gv in days.items():
                nxt = rk.index[rk.index > d]
                if not len(nxt):
                    continue
                nd = nxt[0]
                if (nd - d).days > 4:
                    continue
                (up if gv > 0 else dn).append((float(ok.get(nd, float("nan"))), float(rk[nd])))
            def st_(L):
                L = [x for x in L if x[1] == x[1]]
                if len(L) < 3:
                    return None
                return {"n": len(L), "open": X.r2(sum(x[0] for x in L if x[0] == x[0]) / max(1, sum(1 for x in L if x[0] == x[0]))),
                        "close": X.r2(sum(x[1] for x in L) / len(L)), "same": X.r2(sum(1 for x in L if x[1] > 0) / len(L) * 100, 0)}
            su, sd = st_(up), st_(dn)
            if su or sd:
                out.append({"us": u, "kr": k, "up": su, "dn": sd})
    last = {}
    for u, _ in PAIRS:
        try:
            a = du[u][["Open", "Close"]].dropna()
            last[u] = X.r2((float(a["Open"].iloc[-1]) / float(a["Close"].iloc[-2]) - 1) * 100)
        except Exception:
            pass
    X.js("gap_pairs.json", {"updated": X.NOW.strftime("%Y-%m-%d %H:%M"), "pairs": out, "last_gap": last})
    P("갭 짝꿍", len(out))


def main(mod):
    global X
    X = mod
    U = {}
    for fn in (sync_users,):
        try:
            U = fn() or {}
        except Exception as e:
            P("실패 sync", e)
    for fn, args in ((earn_history, ()), (earn_cal, (U,)), (whale_plus, (U,)), (gap_plus, ()), (gap_pairs, ()), (market_perf, ()), (accum_plus, (U,)), (weekly_cup, ()), (alerts2, (U,))):
        try:
            fn(*args)
        except Exception:
            import traceback
            P("실패", fn.__name__)
            traceback.print_exc()
    P("plus ok")


if __name__ == "__main__":
    import sys
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import extras as _X
    X = _X
    if len(sys.argv) > 1 and sys.argv[1] == "week1":          # 📨 10/31 C7 금요일 16시 — 「이번 주 한 장」 준비됐어요
        import glob as _g
        cs = sorted(_g.glob(os.path.join("archive", "sector", "20*", "compass.json")))
        C = X.jl(cs[-1], {}) if cs else {}
        parts = []
        for k, lab in (("KR", "코스피"), ("US", "S&P500"), ("JP", "닛케이"), ("CN", "상해"), ("HK", "항셍")):
            ix = ((C.get("markets") or {}).get(k) or {}).get("index") or []
            v = ix[0].get("chg5") if ix else None
            if v is not None:
                parts.append(f"{lab} {v:+.1f}%".replace("+-", "−").replace("-", "−"))
        msg = ("이번 주 " + " · ".join(parts) + "\n" if parts else "") + "고객에게 보낼 「이번 주 한 장」이 준비됐어요 — 홈에서 눌러 바로 보내기"
        X.push("brief", "📨 이번 주 한 장", msg, "home~wk1", f"week1:{X.TODAY}", tags="incoming_envelope", quiet=None, level="mid")
        sys.exit(0)
    if len(sys.argv) > 1 and sys.argv[1] == "vote1":          # 🔍 11/05 B7 금요일 마감 채점 뒤 — 「이번 주 1등 ○○」 (vote.yml)
        now_ = dt.datetime.now(X.KST)
        V = X.jl(os.path.join(X.OUT, "vote.json"), {}) or {}
        rows = (V.get("week") or {}).get("rows") or []
        if now_.weekday() == 4 and now_.hour >= 15 and rows:
            top = rows[0]
            jw, pw = (V.get("week") or {}).get("joey") or {}, (V.get("week") or {}).get("people") or {}
            more = " · ".join(f"{i + 2}위 {r['nm']} {r['w']}/{r['n']}" for i, r in enumerate(rows[1:3]))
            msg = f"🥇 {top['nm']} {top['w']}/{top['n']} 맞힘" + (f"\n{more}" if more else "") + (f"\n🧒 조이 {jw.get('w', 0)}/{jw.get('n', 0)} vs 👥 사람 {round(pw['w'] / pw['n'] * 100)}%" if pw.get("n") else "") + "\n다음 주 월요일 아침 9시까지 첫 표를 던져 보세요"
            X.push("brief", "🏆 이번 주 1탭 예측 1등", msg, "home", f"vote1:{X.TODAY}", tags="trophy", quiet=None, level="mid")
        sys.exit(0)
    if len(sys.argv) > 1 and sys.argv[1] == "brief":          # brief.yml: 07:58 PB 한 장만
        U = {}
        try:
            U = sync_users() or {}
        except Exception as e:
            P("실패 sync", e)
        hits = {}
        try:
            hits = today_hits()
        except Exception as e:
            P("실패 hits", e)
        msg = brief_text(hits)
        print(msg)
        if msg:
            X.push("brief", f"☀️ {dt.datetime.now(X.KST).strftime('%m/%d')} 오늘 한 장", msg, "market", f"brief:{X.TODAY}", tags="sunny", quiet=None, level="mid")
            for uid, u in U.items():
                if not u.get("brief", 1):
                    continue
                mine = [f"⭐ {it[1][:12]}: " + ", ".join(x[0] for x in hits.get(kn(it[0]), [])[:2]) for it in u.get("wl") or [] if hits.get(kn(it[0]))]
                if mine:
                    X.push("u", "☀️ 내 관심종목 아침 요약", "\n".join(mine[:8]), "market", f"ubrief:{uid}:{X.TODAY}", tags="sunny", quiet=None, full_topic=user_topic(uid), log=False)
