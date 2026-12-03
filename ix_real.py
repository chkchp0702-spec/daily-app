"""
📏 11/28 실제 지수 값 (사용자 「다른 곳 시세라도 가져와」)
오라클 서버 계기판(bear.json)의 과창판50 값이 실제 지수와 달랐음(11/27 서버 1,446 · 실제 1,346) — 서버 프로그램은 여기서 못 고치니,
앱이 중국·홍콩 지수의 「실제 지수」 일봉을 텐센트 시세에서 따로 받아 종가·20·50·200일선·60일 저점을 계산해 둔다.
→ archive/x/live_ix.json  (앱 ux1124.js 가 🔦 바닥 점검표의 「선까지 거리·저점 지킨 날」을 이 값으로 그림 · 판정·주식 몫은 그대로 서버 것)
돈·AI 안 씀 · 하루 몇 번 호출 · 비밀 값 없음.
"""
import datetime, json, os, urllib.request

OUT = "archive/x/live_ix.json"
KST = datetime.timezone(datetime.timedelta(hours=9))
IX = {"shanghai": ("sh000001", "상해종합"), "shenzhen": ("sz399001", "심천성분"), "star50": ("sh000688", "과창판50"),
      "chinext": ("sz399006", "창업판"), "hsi": ("hkHSI", "항셍"), "hscei": ("hkHSCEI", "항셍 H주"), "hstech": ("hkHSTECH", "항셍테크")}
# 🌏 11/30 사용자 「나스닥도 이름 통일」 — 서버 계기판 「나스닥」은 나스닥 종합, 바닥 점검표는 나스닥100이라 앱 전체를 나스닥100 으로 맞춤(야후 ^NDX · 안 되면 텐센트)
YH = {"nasdaq": ("^NDX", "나스닥100", ["us.NDX", "usNDX"])}
URL = "https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=%s,day,,,320,qfq"


def rows(code):
    req = urllib.request.Request(URL % code, headers={"User-Agent": "Mozilla/5.0", "Referer": "https://gu.qq.com/"})
    with urllib.request.urlopen(req, timeout=25) as r:
        j = json.loads(r.read().decode("utf-8"))
    d = (j.get("data") or {}).get(code) or {}
    k = d.get("day") or d.get("qfqday") or []
    out = []
    for x in k:
        try:
            c = float(x[2])
            if c > 0:
                out.append((str(x[0])[:10], c))
        except Exception:
            pass
    return out


def ma(v, n):
    return round(sum(v[-n:]) / n, 2) if len(v) >= n else None


def one(code, name):
    r = rows(code)
    if len(r) < 60:
        raise ValueError("일봉 %d개뿐" % len(r))
    ds = [a for a, _ in r]; v = [b for _, b in r]
    w = v[-60:]; lo = min(w); li = len(v) - 60 + max(i for i, x in enumerate(w) if x == lo)   # 60일 종가 저점(같은 값이면 나중 날)
    hi = max(v[-250:])
    return {"name": name, "code": code, "asof": ds[-1], "close": round(v[-1], 2), "prev": round(v[-2], 2),
            "chg": round((v[-1] / v[-2] - 1) * 100, 2), "m20": ma(v, 20), "m50": ma(v, 50), "m200": ma(v, 200),
            "low60": {"v": round(lo, 2), "d": ds[li], "days": len(v) - 1 - li}, "hi250": round(hi, 2), "dd": round((v[-1] / hi - 1) * 100, 1), "n": len(v)}


def rows_yh(sym):
    import yfinance as yf
    df = yf.download(sym, period="2y", interval="1d", auto_adjust=False, progress=False, threads=False)
    if df is None or not len(df):
        return []
    c = df["Close"]
    if hasattr(c, "columns"):
        c = c.iloc[:, 0]
    return [(str(i)[:10], float(v)) for i, v in c.dropna().items() if float(v) > 0][-320:]


def one_rows(r, code, name):
    if len(r) < 200:
        raise ValueError("일봉 %d개뿐" % len(r))
    ds = [a for a, _ in r]; v = [b for _, b in r]
    w = v[-60:]; lo = min(w); li = len(v) - 60 + max(i for i, x in enumerate(w) if x == lo)
    hi = max(v[-250:])
    return {"name": name, "code": code, "asof": ds[-1], "close": round(v[-1], 2), "prev": round(v[-2], 2),
            "chg": round((v[-1] / v[-2] - 1) * 100, 2), "m20": ma(v, 20), "m50": ma(v, 50), "m200": ma(v, 200),
            "low60": {"v": round(lo, 2), "d": ds[li], "days": len(v) - 1 - li}, "hi250": round(hi, 2), "dd": round((v[-1] / hi - 1) * 100, 1), "n": len(v)}


def week():
    """🌤 12/3 이번 주 방향 (사용자 「띄워」) — 오라클 검증 k1203_alike2 B 통과 2칸
    급등 후 급락 장(코스피·코스닥)에서 d2 S&P500 5일 +2%↑ · d5 미국 반도체 5일 +4%↑ 이면 그다음 5거래일 오른 비율이 높았음
    (닮은 장 961일 · d2 앞 55 vs 47 · 뒤 68 vs 49 / d5 앞 54 vs 46 · 뒤 59 vs 50) · 주식 몫 규칙은 안 바꿈 · 앞날 보장 아님"""
    import yfinance as yf
    def cl(sym, per):
        df = yf.download(sym, period=per, interval="1d", auto_adjust=False, progress=False, threads=False)
        c = df["Close"]
        if hasattr(c, "columns"):
            c = c.iloc[:, 0]
        return c.dropna()[lambda x: x > 0]
    out = {}
    for k, sym in (("sp", "^GSPC"), ("sox", "^SOX")):
        c = cl(sym, "1mo")
        out[k] = {"asof": str(c.index[-1])[:10], "chg5": round((float(c.iloc[-1]) / float(c.iloc[-6]) - 1) * 100, 2)}
    out["d2"] = out["sp"]["chg5"] >= 2.0; out["d5"] = out["sox"]["chg5"] >= 4.0
    # 12/3 16:56 13곳 모두 — 오라클 k1203_week13 꼴(A 급등 후 급락 · B 하락장 · C 조정 · D 고점 근처)
    MK = {"kospi": "^KS11", "kosdaq": "^KQ11", "nikkei": "^N225", "shanghai": "000001.SS", "shenzhen": "399001.SZ",
          "star50": "000688.SS", "chinext": "399006.SZ", "hsi": "^HSI", "hscei": "^HSCE", "hstech": "^HSTECH",
          "sox": "^SOX", "us": "^GSPC", "nasdaq": "^NDX"}
    out["mk"] = {}
    for k, sym in MK.items():
        try:
            c = cl(sym, "5y"); v = [float(x) for x in c.values]; n = len(v)
            if k in ("star50", "chinext", "hstech") and n < 600:
                raise ValueError("짧음")
        except Exception:
            alt = {"star50": "588000.SS", "chinext": "159915.SZ", "hstech": "3033.HK"}.get(k)
            if not alt:
                continue
            try:
                c = cl(alt, "5y"); v = [float(x) for x in c.values]; n = len(v)
            except Exception:
                continue
        if n < 300:
            continue
        w = v[-252:]; ip = n - 252 + max(range(len(w)), key=lambda i: w[i]); pk = v[ip]
        r2 = pk / v[ip - 504] - 1 if ip - 504 >= 0 else None; r1 = pk / v[ip - 252] - 1 if ip - 252 >= 0 else None
        dd = v[-1] / max(w) - 1; boom = (r2 is not None and r2 >= 0.6) or (r1 is not None and r1 >= 0.4)
        out["mk"][k] = {"rg": "A" if boom and dd <= -0.25 else "B" if dd <= -0.20 else "C" if dd <= -0.07 else "D", "dd": round(dd * 100, 1), "asof": str(c.index[-1])[:10]}
    for k, sym in (("kospi", "^KS11"), ("kosdaq", "^KQ11")):
        c = cl(sym, "5y"); v = [float(x) for x in c.values]; n = len(v)
        w = v[-252:]; ip = n - 252 + max(range(len(w)), key=lambda i: w[i]); pk = v[ip]
        r2 = pk / v[ip - 504] - 1 if ip - 504 >= 0 else None; r1 = pk / v[ip - 252] - 1 if ip - 252 >= 0 else None
        dd = v[-1] / max(w) - 1
        out[k] = {"dd": round(dd * 100, 1), "alike": bool(((r2 is not None and r2 >= 0.6) or (r1 is not None and r1 >= 0.4)) and dd <= -0.25),
                  "peak": str(c.index[ip])[:10], "run2": None if r2 is None else round(r2 * 100), "run1": None if r1 is None else round(r1 * 100)}
    return out


def main():
    old = {}
    try:
        old = json.load(open(OUT, encoding="utf-8")).get("ix") or {}
    except Exception:
        pass
    ix, bad = {}, []
    for key, (code, name) in IX.items():
        try:
            ix[key] = one(code, name)
        except Exception as ex:
            bad.append("%s: %s" % (name, str(ex)[:80]))
            if key in old:
                ix[key] = old[key]          # 못 받으면 지난 값 그대로(asof 가 낡으면 앱이 안 씀)
    for key, (sym, name, alts) in YH.items():
        got = None
        try:
            got = one_rows(rows_yh(sym), sym, name)
        except Exception as ex:
            bad.append("%s 야후: %s" % (name, str(ex)[:60]))
            for code in alts:
                try:
                    got = one_rows(rows(code), code, name); break
                except Exception as ex2:
                    bad.append("%s %s: %s" % (name, code, str(ex2)[:60]))
        if got:
            ix[key] = got
        elif key in old:
            ix[key] = old[key]
    if not ix:
        print("📏 실제 지수 — 하나도 못 받음:", bad); return
    wk = None
    try:
        wk = week()
    except Exception as ex:
        bad.append("이번 주 방향: %s" % str(ex)[:80])
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump({"at": datetime.datetime.now(KST).strftime("%Y-%m-%d %H:%M"), "src": "텐센트 시세 · 야후(나스닥100) · 실제 지수 일봉", "ix": ix, "week": wk, "bad": bad},
              open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("📏 실제 지수 %d개" % len(ix), {k: (x["close"], x["asof"]) for k, x in ix.items()}, "이번 주:", wk, "못 받음:", bad)


if __name__ == "__main__":
    main()
