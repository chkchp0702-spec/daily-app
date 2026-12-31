"""
⏳ 12/31 A12/31-1 (사용자 「네 추천대로」) — 잠정 판정 / 확정 판정: 「장중에 선을 넘은 날, 종가까지 버텼나」 기록
→ archive/x/flip_hist.json   (앱 ux1231.js 가 읽음 · 돈·AI 안 씀 · 비밀 값 없음)

  13곳 지수의 지난 약 10년 일봉(시가·고가·저가·종가)에서, 20·50·200일선마다:
    up — 전날 종가가 선 아래였는데 그날 장중 고가가 선(전날까지의 평균 = 장중에 앱이 보여 주는 선)에 닿은 날
         n 번 중 종가도 그날 선 위로 끝난 날 held 번 · 그 뒤 이틀도 선 위(= 3일 연속)였던 날 h3 번
    dn — 전날 종가가 선 위였는데 그날 장중 저가가 선에 닿은 날 n 번 중 종가도 선 아래로 끝난 날 held 번
  y  — 같은 셈을 올해(달력 해)만

원칙: 과거 기록이며 앞날 보장 아님 · 사라·팔라는 말 없음 · 자료가 모자라면 숫자를 지어내지 않고 그 시장은 뺌.
주의: 지수 일봉 기준이라 앱 규칙(시장마다 선·확인 날수가 다름)과 똑같지는 않음 — 앱은 「선을 넘은 날 종가도 넘었나」 한 가지만 씀.
"""
import datetime as dt
import json
import math
import sys
import urllib.request

OUT = "archive/x/flip_hist.json"
KST = dt.timezone(dt.timedelta(hours=9))
YH = {"kospi": "^KS11", "kosdaq": "^KQ11", "sp500": "^GSPC", "nasdaq": "^NDX", "nikkei": "^N225", "sox": "^SOX",
      "shanghai": "000001.SS", "shenzhen": "399001.SZ", "star50": "000688.SS", "chinext": "399006.SZ",
      "hsi": "^HSI", "hscei": "^HSCE", "hstech": "^HSTECH"}
TC = {"shanghai": "sh000001", "shenzhen": "sz399001", "star50": "sh000688", "chinext": "sz399006",
      "hsi": "hkHSI", "hscei": "hkHSCEI", "hstech": "hkHSTECH"}
LINES = (20, 50, 200)
MIN_ROWS = 500


def ok_bar(o, h, l, c):
    """고가·저가가 시가·종가를 감싸는 정상 봉만 (야후 지수 봉은 가끔 고가=저가=종가로 옴 → 그런 날은 '장중에 닿았나'를 알 수 없어 뺌)"""
    try:
        if not (l > 0 and h >= l and h >= max(o, c) * 0.9995 and l <= min(o, c) * 1.0005):
            return False
        return not (h == l and o == c)
    except Exception:
        return False


def yh_rows(sym, period="10y"):
    import yfinance as yf
    df = yf.download(sym, period=period, interval="1d", auto_adjust=False, progress=False, threads=False)
    if df is None or not len(df):
        return []

    def col(n):
        s = df[n]
        return s.iloc[:, 0] if hasattr(s, "columns") else s
    O, H, L, C = col("Open"), col("High"), col("Low"), col("Close")
    out = []
    for i in C.index:
        try:
            o, h, l, c = float(O[i]), float(H[i]), float(L[i]), float(C[i])
        except Exception:
            continue
        if any(math.isnan(v) for v in (o, h, l, c)) or c <= 0:
            continue
        out.append((str(i)[:10], o, h, l, c))
    return out


def tc_rows(code, n=800):
    url = "https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=%s,day,,,%d,qfq" % (code, n)
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0", "Referer": "https://gu.qq.com/"})
    with urllib.request.urlopen(req, timeout=30) as r:
        j = json.loads(r.read().decode("utf-8"))
    d = (j.get("data") or {}).get(code) or {}
    out = []
    for x in d.get("day") or d.get("qfqday") or []:
        try:   # [날짜, 시가, 종가, 고가, 저가, …]
            o, c, h, l = float(x[1]), float(x[2]), float(x[3]), float(x[4])
            if c > 0:
                out.append((str(x[0])[:10], o, h, l, c))
        except Exception:
            pass
    return out


def stats(rows, year):
    """rows = [(날짜, 시가, 고가, 저가, 종가)] 오래된 것부터 · 마지막 봉은 마감된 봉이어야 함"""
    n = len(rows)
    C = [r[4] for r in rows]
    res = {}
    for w in LINES:
        if n < w + 60:
            continue
        ma = [None] * n
        s = 0.0
        for i, v in enumerate(C):
            s += v
            if i >= w:
                s -= C[i - w]
            if i >= w - 1:
                ma[i] = s / w
        up, dn, yu, yd = [0, 0, 0], [0, 0], [0, 0], [0, 0]
        for i in range(w, n):
            p = ma[i - 1]
            d, o, h, l, c = rows[i]
            if p is None or not ok_bar(o, h, l, c):
                continue
            ty = d[:4] == year
            if C[i - 1] < p and h >= p:
                up[0] += 1
                yu[0] += ty
                if c > ma[i]:
                    up[1] += 1
                    yu[1] += ty
                    if i + 2 < n and C[i + 1] > ma[i + 1] and C[i + 2] > ma[i + 2]:
                        up[2] += 1
            elif C[i - 1] > p and l <= p:
                dn[0] += 1
                yd[0] += ty
                if c < ma[i]:
                    dn[1] += 1
                    yd[1] += ty
        res["m%d" % w] = {"v": round(ma[-1], 2), "up": up, "dn": dn, "y": {"up": yu, "dn": yd}}
    return res


def closed_only(k, rows, now):
    """오늘 봉이 아직 장중이면 뺌 (pb_today.py drop_open 과 같은 시각표)"""
    if not rows:
        return rows
    shut = {"kospi": 950, "kosdaq": 950, "nikkei": 960, "shanghai": 980, "shenzhen": 980, "star50": 980, "chinext": 980, "hsi": 1045, "hscei": 1045, "hstech": 1045}
    if k in shut:
        day, done = now.date().isoformat(), now.hour * 60 + now.minute >= shut[k]
    else:
        from zoneinfo import ZoneInfo
        ny = now.astimezone(ZoneInfo("America/New_York"))
        day, done = ny.date().isoformat(), ny.hour * 60 + ny.minute >= 980
    return rows[:-1] if rows[-1][0] >= day and not done else rows


def main():
    now = dt.datetime.now(KST)
    year = str(now.year)
    mk, bad = {}, []
    for k, sym in YH.items():
        rows = []
        try:
            rows = yh_rows(sym)
        except Exception as e:
            print("야후 실패", k, e)
        if len(rows) < MIN_ROWS and TC.get(k):
            try:
                t = tc_rows(TC[k])
                if len(t) > len(rows):
                    rows = t
            except Exception as e:
                print("텐센트 실패", k, e)
        rows = closed_only(k, rows, now)
        print("받음", k, len(rows))
        if len(rows) < MIN_ROWS:
            bad.append(k)
            continue
        st = stats(rows, year)
        if st:
            mk[k] = {"from": rows[0][0], "last": rows[-1][0], "n": len(rows), "L": st}
    if len(mk) < 6:
        print("자료 모자람 — 저장 안 함", len(mk))
        sys.exit(1)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump({"at": now.isoformat(timespec="seconds"), "year": year, "bad": bad,
                   "note": "장중에 선(20·50·200일선)에 닿은 날 종가까지 버텼나 — 지수 일봉 약 10년 · up=[닿은 날, 종가도 위, 3일 연속 위] · dn=[닿은 날, 종가도 아래] · y=올해만 · 과거 기록이며 앞날 보장 아님",
                   "mk": mk}, f, ensure_ascii=False, separators=(",", ":"))
    print("flip_hist", len(mk), "곳", "빠짐", bad)


if __name__ == "__main__":
    main()
