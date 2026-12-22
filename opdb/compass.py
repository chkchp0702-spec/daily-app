"""
나침반: 5개 시장(미국·한국·일본·중국·홍콩)의 하루 흐름
  - 상승/하락/보합 종목 수 (오늘 + 최근 40거래일)
  - 대표 지수 흐름 + 20·60일선 → 상승장/하락장/횡보장
  - 52주 신고가·신저가 종목 수
  - 세부 섹터(30개 — 큰 섹터 11개를 업종으로 나눔, subsec.py)·업종별 등락 + 대표 종목
build_prices.py 가 받은 일봉(종가 Series)을 그대로 받아 계산한다 → <dest>/compass.json
"""
import datetime as dt
import glob
import sys as _sys
import os as _os
_sys.path.insert(0, _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
from subsec import sub_of, META as SUB_META   # 🧭 세부 섹터 30개 (10/11)
import json
import os
from collections import defaultdict

MKT_NAME = {"US": "미국", "KR": "한국", "JP": "일본", "CN": "중국", "HK": "홍콩"}
MKT_FLAG = {"US": "🇺🇸", "KR": "🇰🇷", "JP": "🇯🇵", "CN": "🇨🇳", "HK": "🇭🇰"}
INDEX = {
    "US": [("^GSPC", "S&P 500"), ("^DJI", "다우"), ("^IXIC", "나스닥"), ("^NDX", "나스닥 100")],
    "KR": [("^KS11", "코스피"), ("^KQ11", "코스닥")],
    "JP": [("^N225", "닛케이 225")],
    "CN": [("000001.SS", "상해종합"), ("399001.SZ", "선전(심천)성분"), ("000688.SS", "과창판 50"), ("000300.SS", "CSI 300")],
    "HK": [("^HSI", "항셍"), ("^HSCE", "HSCEI(H지수)")],
    # 🏁 포트 비교 지수 중 나라 지수가 아닌 것 (미국 상장 ETF로 따라감) — 나침반 미국 탭에 같은 차트로
    "GL": [("ACWI", "MSCI 전세계"), ("URTH", "MSCI 선진국"), ("EEM", "MSCI 신흥국"), ("AOR", "주식·채권 60/40")],
}
SECTOR_KO = {
    "Technology": ("💻", "IT·기술"), "Financial Services": ("🏦", "금융"), "Healthcare": ("💊", "헬스케어"),
    "Consumer Cyclical": ("🛍️", "경기소비재"), "Consumer Defensive": ("🛒", "필수소비재"), "Industrials": ("🏭", "산업재"),
    "Communication Services": ("📡", "통신·미디어"), "Energy": ("🛢️", "에너지"), "Basic Materials": ("⛏️", "소재"),
    "Utilities": ("⚡", "유틸리티"), "Real Estate": ("🏢", "부동산"),
}
EPS = 0.0005   # ±0.05% 이내는 보합


def _r(v, d=2):
    return None if v is None or v != v else round(float(v), d)


def load_meta(dest):
    """d/*.json → {심볼: (섹터, 업종(한글), 시가총액)} — 무거우니 sec.json 으로 캐시"""
    cache = os.path.join(dest, "sec.json")
    files = glob.glob(os.path.join(dest, "d", "*.json"))
    if os.path.exists(cache) and len(files) < 100:
        return json.load(open(cache, encoding="utf-8"))
    out = {}
    for f in files:
        try:
            r = json.load(open(f, encoding="utf-8"))
        except Exception:
            continue
        sym = r.get("ticker", {}).get("symbol")
        if not sym:
            continue
        ind = (r.get("industry_ko") or r.get("industry") or "").strip()
        pe, pb = r.get("pe"), r.get("pb")
        out[sym] = [r.get("sector") or "", ind, r.get("market_cap") or 0,
                    round(pe, 2) if isinstance(pe, (int, float)) and 0 < pe < 1000 else None,
                    round(pb, 2) if isinstance(pb, (int, float)) and 0 < pb < 200 else None]
    if out:
        json.dump(out, open(cache, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
        ind_values(out, dest)
    return out


def ind_values(meta, dest):
    """업종별 PER·PBR 중간값 → ind_val.json (종목리포트 '밸류 위치'용)"""
    g = defaultdict(lambda: [[], []])
    for v in meta.values():
        if len(v) < 5 or not v[1]:
            continue
        if v[3]:
            g[v[1]][0].append(v[3])
        if v[4]:
            g[v[1]][1].append(v[4])
    med = lambda a: round(sorted(a)[len(a) // 2], 2) if len(a) >= 5 else None
    q = lambda a, f: round(sorted(a)[int(len(a) * f)], 2) if len(a) >= 5 else None
    out = {k: {"pe": med(a), "pe25": q(a, .25), "pe75": q(a, .75), "pb": med(b), "n": len(a)} for k, (a, b) in g.items() if len(a) >= 5}
    json.dump(out, open(os.path.join(dest, "ind_val.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))


def load_names(dest):
    p = os.path.join(dest, "idx.json")
    if not os.path.exists(p):
        return {}
    return {r[0]: r[1] for r in json.load(open(p, encoding="utf-8"))}


def regime(closes):
    """지수 종가 리스트(1년) → (국면, 이유, ma20 리스트, ma60 마지막)"""
    import pandas as pd
    s = pd.Series(closes)
    ma20 = s.rolling(20).mean()
    ma60 = s.rolling(60).mean()
    c, m20, m60 = s.iloc[-1], ma20.iloc[-1], ma60.iloc[-1]
    slope = (ma20.iloc[-1] / ma20.iloc[-11] - 1) * 100 if len(s) > 31 else 0
    if m60 != m60:
        return "횡보장", "데이터가 짧아 판단 보류", ma20, None, slope
    above20, above60 = c > m20, c > m60
    # 📉 10/15 사용자: "이걸 횡보장이라고 하는게 말이 되니?" — 코스피 20일 −17.6%·하루 −5% 인데 20일선이 아직 60일선 위라 「횡보장」.
    # 급락은 선이 따라오기 전에 먼저 하락장으로: 지수가 20일선 아래 + (20일 등락 ≤ −8% 또는 20일 고점 대비 ≤ −10%).
    # 1년 검증: 미국·상해·CSI300·항셍은 바뀐 날 0, 바뀐 날은 코스피 3월·7월·10월 급락 같은 구간뿐.
    if len(s) > 21 and not above20:
        r20 = (c / s.iloc[-21] - 1) * 100
        dd20 = (c / s.iloc[-20:].max() - 1) * 100
        if r20 <= -8 or dd20 <= -10:
            return "하락장", f"급락 — 20거래일 {r20:+.1f}%, 20일 고점 대비 {dd20:+.1f}% (20일선 아래)", ma20, m60, slope
    if above20 and m20 > m60 and slope > 0.3:
        lab, why = "상승장", "지수가 20일선·60일선 위, 20일선이 오르는 중"
    elif (not above20) and m20 < m60 and slope < -0.3:
        lab, why = "하락장", "지수가 20일선·60일선 아래, 20일선이 내려가는 중"
    else:
        lab = "횡보장"
        if above60 and not above20:
            why = "60일선 위에서 숨 고르기 (20일선 아래)"
        elif above20 and not above60:
            why = "20일선은 회복, 60일선은 아직 아래"
        elif above20:
            why = "선들 위에 있지만 20일선 기울기가 평평"
        else:
            why = "선들 아래지만 하락 기울기가 완만"
    return lab, why, ma20, m60, slope


def ohlc_1y(sub, c):
    """고퀄 지수 차트용: 1년 일봉 [날짜, 시, 고, 저, 종, 거래량] (앱에서 기간·캔들·이평선 계산)"""
    import pandas as pd
    out = []
    try:
        for d in c.index[-260:]:
            r = sub.loc[d]
            cl = float(r["Close"])
            o, h, l = (float(r[k]) if k in r and pd.notna(r[k]) else cl for k in ("Open", "High", "Low"))
            v = float(r["Volume"]) if "Volume" in r and pd.notna(r["Volume"]) else 0
            out.append([d.strftime("%Y-%m-%d"), _r(o), _r(max(h, o, cl)), _r(min(l, o, cl)), _r(cl), int(v)])
    except Exception as e:
        print("ohlc 실패", e, flush=True)
    return out


LOGX = []


# 야후가 늦거나 없는 지수는 다른 곳에서 (한국: 네이버, 과창판: 동방재부)
ALT = {"^KS11": ("naver", "KOSPI"), "^KQ11": ("naver", "KOSDAQ"), "000688.SS": ("em", "1.000688"), "000300.SS": ("em", "1.000300")}


def alt_frame(s):
    import pandas as pd, urllib.request, re
    kind, code = ALT[s]
    rows = []
    try:
        if kind == "naver":
            u = f"https://fchart.stock.naver.com/sise.nhn?symbol={code}&timeframe=day&count=300&requestType=0"
            req = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"})
            x = urllib.request.urlopen(req, timeout=20).read().decode("euc-kr", "ignore")
            for m in re.finditer(r'data="(\d{8})\|([\d.]+)\|([\d.]+)\|([\d.]+)\|([\d.]+)\|(\d+)"', x):
                d, o, h, l, c, v = m.groups()
                rows.append((pd.Timestamp(f"{d[:4]}-{d[4:6]}-{d[6:]}"), float(o), float(h), float(l), float(c), float(v)))
        else:   # 과창판 50 · CSI 300: 동방재부 → 텐센트 → 시나 순서로
            sc = ("sh" if code.startswith("1.") else "sz") + code.split(".")[1]
            hdr = {"User-Agent": "Mozilla/5.0"}
            def get(u, ref=None):
                h = dict(hdr); h.update({"Referer": ref} if ref else {})
                return urllib.request.urlopen(urllib.request.Request(u, headers=h), timeout=20).read().decode("utf-8", "ignore")
            for src in ("em", "qq", "sina"):
                try:
                    if src == "em":
                        j = json.loads(get(f"https://push2his.eastmoney.com/api/qt/stock/kline/get?secid={code}&fields1=f1,f2,f3&fields2=f51,f52,f53,f54,f55,f56&klt=101&fqt=0&lmt=300&end=20500101", "https://quote.eastmoney.com/"))
                        for k in ((j.get("data") or {}).get("klines") or []):
                            d, o, c, h, l, v = k.split(",")[:6]
                            rows.append((pd.Timestamp(d), float(o), float(h), float(l), float(c), float(v)))
                    elif src == "qq":
                        j = json.loads(get(f"https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param={sc},day,,,320,", "https://gu.qq.com/"))
                        dd = ((j.get("data") or {}).get(sc) or {})
                        for k in (dd.get("day") or dd.get("qfqday") or []):
                            rows.append((pd.Timestamp(k[0]), float(k[1]), float(k[3]), float(k[4]), float(k[2]), float(k[5])))
                    else:
                        j = json.loads(get(f"https://money.finance.sina.com.cn/quotes_service/api/json_v2.php/CN_MarketData.getKLineData?symbol={sc}&scale=240&ma=no&datalen=300", "https://finance.sina.com.cn/"))
                        for k in j or []:
                            rows.append((pd.Timestamp(k["day"][:10]), float(k["open"]), float(k["high"]), float(k["low"]), float(k["close"]), float(k.get("volume") or 0)))
                    LOGX.append(f"{s} {src}: {len(rows)}")
                    if len(rows) >= 25:
                        break
                    rows = []
                except Exception as e2:
                    LOGX.append(f"{s} {src} 실패: {str(e2)[:100]}")
                    rows = []
    except Exception as e:
        print("지수 대체 실패", s, e, flush=True)
    if len(rows) < 25:
        return None
    f = pd.DataFrame(rows, columns=["Date", "Open", "High", "Low", "Close", "Volume"]).set_index("Date").sort_index()
    return f[f.index >= f.index[-1] - pd.Timedelta(days=372)]


MKT_TZ = {"US": ("America/New_York", 16, 0), "KR": ("Asia/Seoul", 15, 30), "JP": ("Asia/Tokyo", 15, 30),
          "CN": ("Asia/Shanghai", 15, 0), "HK": ("Asia/Hong_Kong", 16, 10)}


def _live(mkt, d):
    """마지막 봉이 그 시장의 「오늘」이고 아직 마감 전이면 True (장중 숫자)"""
    try:
        from datetime import datetime
        from zoneinfo import ZoneInfo
        tz, hh, mm = MKT_TZ[mkt]
        now = datetime.now(ZoneInfo(tz))
        return d.strftime("%Y-%m-%d") == now.strftime("%Y-%m-%d") and (now.hour, now.minute) < (hh, mm)
    except Exception:
        return False


def fill_last_close(df, syms):
    """🧭 11/18 섹터 자료 지연의 진짜 원인 — 야후는 장이 끝난 뒤 몇 시간 동안 마지막 일봉을 「시가·고가·저가·거래량은 있고 종가만 빈 칸」으로 준다
       (11/18 10:25 시험: AAPL 11/17 봉 종가 null · 그 시각 1시간 봉 마지막 값 351.90 · 현재가 351.91).
       종가만 보고 빈 칸을 버리면(dropna) 그 시장 전체가 하루 전 마감으로 돌아감 → 그 봉의 종가를 같은 날 1시간 봉의 마지막 값으로 채운다.
       df: yf.download(group_by="ticker") 결과(그 자리에서 고침) · 돌려주는 값 = 채운 종목 수"""
    import pandas as pd
    import yfinance as yf
    if df is None:
        return 0
    multi = isinstance(df.columns, pd.MultiIndex)
    need = {}
    for s in syms:
        try:
            g = df[s] if multi else df
            o = g["Open"].dropna()
            if len(o) and pd.isna(g["Close"].loc[o.index[-1]]):
                need[s] = o.index[-1]
        except Exception:
            pass
    if not need:
        return 0
    try:
        h = yf.download(list(need), period="5d", interval="1h", group_by="ticker", auto_adjust=False, threads=True, progress=False, ignore_tz=True)
    except Exception as e:
        print("빈 종가 채우기 실패", str(e)[:120], flush=True)
        return 0
    hm = isinstance(h.columns, pd.MultiIndex)
    n = 0
    for s, ts in need.items():
        try:
            hc = (h[s] if hm else h)["Close"].dropna()
            hv = hc[hc.index.normalize() == pd.Timestamp(ts).normalize()]
            if not len(hv):
                continue
            v = float(hv.iloc[-1])
            if multi:
                df.loc[ts, (s, "Close")] = v
                if (s, "Adj Close") in df.columns:
                    df.loc[ts, (s, "Adj Close")] = v
            else:
                df.loc[ts, "Close"] = v
                if "Adj Close" in df.columns:
                    df.loc[ts, "Adj Close"] = v
            n += 1
        except Exception:
            pass
    return n


def index_block(mkt):
    import yfinance as yf
    import pandas as pd
    out = []
    syms = [s for s, _ in INDEX[mkt]]
    try:
        df = yf.download(syms, period="1y", interval="1d", group_by="ticker", auto_adjust=False, progress=False, threads=True)
    except Exception as e:
        print("지수 실패", mkt, e, flush=True)
        df = None
    try:
        nf = fill_last_close(df, syms)
        if nf:
            print("지수 빈 종가 채움", mkt, nf, flush=True)
    except Exception as e:
        print("지수 빈 종가 채우기 실패", mkt, e, flush=True)
    for s, nm in INDEX[mkt]:
        sub = None
        try:
            sub = df[s] if isinstance(df.columns, pd.MultiIndex) else df
            if sub["Close"].dropna().empty:
                sub = None
        except Exception:
            sub = None
        if sub is None and s not in ALT:      # 묶음 받기에서 빠지면 하나씩 다시 (최대 3번)
            import time
            for k_ in range(3):
                try:
                    one = yf.download(s, period="1y", interval="1d", auto_adjust=False, progress=False)
                    if isinstance(one.columns, pd.MultiIndex):
                        one.columns = one.columns.get_level_values(0)
                    if not one["Close"].dropna().empty:
                        sub = one
                        break
                except Exception as e3:
                    LOGX.append(f"{s} 재시도 실패: {str(e3)[:80]}")
                time.sleep(2 + 2 * k_)
            LOGX.append(f"{s} 하나씩 다시 받기: {'성공' if sub is not None else '실패'}")
        if s in ALT:
            a = alt_frame(s)
            if a is not None and (sub is None or a.index[-1] >= sub["Close"].dropna().index[-1]):
                sub = a
        if sub is None:
            print("지수 없음", s, flush=True); LOGX.append(f"{s} 없음")
            continue
        c = sub["Close"].dropna()
        if len(c) < 25:
            continue
        lab, why, ma20, m60, slope = regime(list(c.values))
        tail = c.iloc[-60:]
        vals = list(c.values)
        rh = [[c.index[i].strftime("%m/%d"), regime(vals[:i + 1])[0]] for i in range(max(70, len(vals) - 60), len(vals))]
        m20t = ma20.iloc[-60:]
        out.append({
            "sym": s, "name": nm, "date": c.index[-1].strftime("%Y-%m-%d"), "last": _r(c.iloc[-1]),
            "chg1": _r((c.iloc[-1] / c.iloc[-2] - 1) * 100), "chg5": _r((c.iloc[-1] / c.iloc[-6] - 1) * 100),
            "chg20": _r((c.iloc[-1] / c.iloc[-21] - 1) * 100),
            "chgYtd": _r((c.iloc[-1] / c[c.index.year < c.index[-1].year].iloc[-1] - 1) * 100) if (c.index.year < c.index[-1].year).any() else None,
            "hi52": _r(c.max()), "lo52": _r(c.min()),
            "dates": [d.strftime("%m/%d") for d in tail.index], "close": [_r(v) for v in tail.values],
            "ma20": [_r(v) for v in m20t.values], "ma60": _r(m60), "slope20": _r(slope),
            "regime": lab, "why": why, "reg_hist": rh, "crash": why.startswith("급락"),
            "live": _live(mkt, c.index[-1]),
            "ohlc": ohlc_1y(sub, c),
        })
    return out


FACTORS = {"KR": ("KRW=X", "원/달러 환율"), "JP": ("JPY=X", "엔/달러 환율"), "CN": ("CNY=X", "위안/달러 환율"),
           "HK": ("DX-Y.NYB", "달러지수"), "US": ("DX-Y.NYB", "달러지수")}
FX_CACHE = {}


def factor_series():
    """환율·금리 하루 변화 (나침반 민감도용)"""
    if FX_CACHE:
        return FX_CACHE
    import yfinance as yf
    import pandas as pd
    syms = sorted({v[0] for v in FACTORS.values()} | {"^TNX"})
    try:
        df = yf.download(syms, period="6mo", interval="1d", group_by="ticker", auto_adjust=False, progress=False, threads=True)
        for s in syms:
            c = (df[s]["Close"] if isinstance(df.columns, pd.MultiIndex) else df["Close"]).dropna()
            c.index = pd.to_datetime(c.index).tz_localize(None).normalize()
            FX_CACHE[s] = c.diff() if s == "^TNX" else c.pct_change() * 100
    except Exception as e:
        print("환율·금리 실패", e, flush=True)
    return FX_CACHE


def sensitivity(mkt, sec_ret):
    """섹터 하루 수익률과 (환율 변화, 미국 10년 금리 변화)의 상관 — 최근 60거래일"""
    F = factor_series()
    fx_s, fx_nm = FACTORS[mkt]
    fx, rt = F.get(fx_s), F.get("^TNX")
    if fx is None or rt is None or not sec_ret:
        return None
    items = []
    for k, ser in sec_ret.items():
        s = ser.dropna().iloc[-60:]
        a = s.to_frame("s").join(fx.rename("fx"), how="inner").join(rt.rename("rt"), how="inner").dropna()
        if len(a) < 25:
            continue
        mt = SUB_META.get(k) or {"icon": SECTOR_KO.get(k, ("", k))[0], "name": SECTOR_KO.get(k, ("", k))[1]}
        if k.startswith("other_"):
            mt = {"icon": "▫️", "name": k}
        items.append({"k": k, "icon": mt["icon"], "name": mt["name"], "fx": _r(a["s"].corr(a["fx"]), 2), "rate": _r(a["s"].corr(a["rt"]), 2), "n": len(a)})
    if not items:
        return None
    return {"fx_name": fx_nm, "fx_chg1": _r(fx.dropna().iloc[-1], 2) if len(fx.dropna()) else None,
            "rate_chg1": _r(rt.dropna().iloc[-1] * 100, 1) if len(rt.dropna()) else None, "items": items}


# 📈 12/22 사용자 「추세 추종 매매의 관점에서 각 시장의 가장 강한 업종과 가장 강한 종목들의 선정이 아주 중요」
#   20일 등락만 보면 「한 달만 튄 반등」과 「석 달·여섯 달째 오르는 추세」가 섞임 → 업종마다 1·3·6개월 지수 대비 + 50일선 위 비율 + 정배열 비율 + 1년 고점 근처 비율로 상태를 가르고,
#   그 업종 큰 종목 중 추세가 살아 있는 종목(값 > 50일선 > 200일선 · 1년 고점 10% 안 · 석 달 지수보다 셈)을 뽑는다. 사실 계산만(돈·AI 안 씀) · 검증은 서버 실험 k1222_trend.
#   상태: T 추세(1·3·6개월 모두 지수보다 셈) · N 새 추세(1·3개월 셈) · B 반등(한 달만 셈) · P 눌림(3·6개월 세지만 한 달 쉼) · W 약함  — k1222_trend.py 와 같은 정의
TREND_TOP = 30


def trend_block(df, sec, sectors, idx, mkt):
    import numpy as np
    if len(df) < 130:
        return None
    last = df.iloc[-1]

    def nr(n):
        return (last / df.iloc[-1 - n] - 1)
    r1, r3, r6 = nr(21), nr(63), nr(126)
    w50 = df.iloc[-50:]; ma50 = w50.mean().where(w50.notna().sum() >= 40)
    w200 = df.iloc[-200:]; ma200 = w200.mean().where(w200.notna().sum() >= 150)
    hd = last / df.iloc[-252:].max() - 1
    stale = df.iloc[-10:].nunique() <= 1                      # 열흘째 값이 그대로 = 거래 멈춤
    bx = None
    try:                                                       # 견줄 지수 = 그 시장 대표 지수 1년 일봉
        oh = (idx or [{}])[0].get("ohlc") or []
        day = df.index[-1].strftime("%Y-%m-%d")
        cl = [r[4] for r in oh if r[0] <= day]
        if len(cl) > 127:
            bx = [cl[-1] / cl[-1 - n] - 1 for n in (21, 63, 126)]
    except Exception:
        bx = None
    if bx is None:
        return None
    ok = lambda v: v == v and -0.95 < v < 20
    out = []
    for x in sectors:
        items = sorted([it for it in sec[x["k"]] if it["s"] in df.columns and it["cap"] > 0 and not bool(stale.get(it["s"], False))], key=lambda it: -it["cap"])[:TREND_TOP]
        use = [it for it in items if ok(r1.get(it["s"], float("nan"))) and ok(r3.get(it["s"], float("nan"))) and ok(r6.get(it["s"], float("nan")))]
        if len(use) < 5:
            continue
        ss = [it["s"] for it in use]
        m1, m3, m6 = float(r1[ss].median()), float(r3[ss].median()), float(r6[ss].median())
        e1, e3, e6 = m1 - bx[0], m3 - bx[1], m6 - bx[2]
        a50 = [bool(last[s] > ma50[s]) for s in ss if ma50[s] == ma50[s]]
        al = [bool(last[s] > ma50[s] > ma200[s]) for s in ss if ma50[s] == ma50[s] and ma200[s] == ma200[s]]
        nh = [bool(hd[s] >= -0.10) for s in ss if hd[s] == hd[s]]
        if e1 > 0 and e3 > 0 and m1 > 0 and m3 > 0:
            st = "T" if e6 > 0 else "N"
        elif e1 > 0 and m1 > 0:
            st = "B"
        elif e3 > 0 and e6 > 0 and m3 > 0:
            st = "P"
        else:
            st = "W"
        L = []
        for it in use:
            s = it["s"]
            if not (ma50[s] == ma50[s] and ma200[s] == ma200[s] and hd[s] == hd[s]):
                continue
            if last[s] > ma50[s] > ma200[s] and hd[s] >= -0.10 and r3[s] > bx[1] and r1[s] > 0:
                o = {"s": s, "n": it["n"], "r1": _r(float(r1[s]) * 100, 1), "r3": _r(float(r3[s]) * 100, 1), "r6": _r(float(r6[s]) * 100, 1),
                     "hd": _r(float(hd[s]) * 100, 1), "ext": _r(float(last[s] / ma50[s] - 1) * 100, 1)}
                if mkt == "CN" and s[:3] in ("688", "689", "300", "301", "302"):
                    o["lock"] = 1                               # 과창판·창업판 — 한국 개인이 못 삼
                L.append(o)
        L.sort(key=lambda o: -o["r3"])
        cw = (x.get("heat") or {}).get("1M")
        o = {"k": x["k"], "name": x["name"], "icon": x.get("icon"), "n": len(use), "st": st,
             "m": [_r(m1 * 100, 1), _r(m3 * 100, 1), _r(m6 * 100, 1)], "e": [_r(e1 * 100, 1), _r(e3 * 100, 1), _r(e6 * 100, 1)],
             "a50": round(100 * sum(a50) / len(a50)) if a50 else None, "al": round(100 * sum(al) / len(al)) if al else None,
             "nh": round(100 * sum(nh) / len(nh)) if nh else None, "nl": len(L), "lead": L[:4]}
        if cw is not None and cw - m1 * 100 >= 15:              # 시총 가중 한 달 등락이 큰 종목 가운데값보다 15%p 넘게 높음 = 한두 종목이 끈 업종
            top = max(use, key=lambda it: it["cap"] * float(r1[it["s"]]))
            o["solo"] = {"cw": cw, "n": top["n"], "r1": _r(float(r1[top["s"]]) * 100, 0)}
        out.append(o)
    if len(out) < 6:
        return None
    for i, key in enumerate(("e1", "e3", "e6")):
        for rk, o in enumerate(sorted(out, key=lambda o: -o["e"][i])):
            o["bl"] = o.get("bl", 0) + rk
    for o in out:
        o["bl"] = round(o["bl"] / 3, 1)
    out.sort(key=lambda o: ("TNPBW".index(o["st"]) if o["st"] in "TN" else 9, o["bl"]))
    cnt = {k: sum(1 for o in out if o["st"] == k) for k in "TNBPW"}
    return {"day": df.index[-1].strftime("%Y-%m-%d"), "ix": (idx or [{}])[0].get("name"), "bx": [_r(v * 100, 1) for v in bx], "cnt": cnt, "top": TREND_TOP, "secs": out}



def build(daily, hl, mkt_of, dest, hlh=None):
    """daily: {심볼: pandas Series(최근 ~70일 종가)}, hl: {심볼: 1(52주 신고가)/-1(신저가)/0}"""
    import pandas as pd
    meta = load_meta(dest)
    names = load_names(dest)
    res = {"updated": dt.datetime.utcnow().replace(microsecond=0).isoformat() + "Z",
           "date": (dt.datetime.utcnow() + dt.timedelta(hours=9)).strftime("%Y-%m-%d"), "markets": {}}
    by_m = defaultdict(list)
    for s in daily:
        if s in mkt_of:
            by_m[mkt_of[s]].append(s)
    for mkt in ["US", "KR", "JP", "CN", "HK"]:
        syms = by_m.get(mkt, [])
        if len(syms) < 50:
            continue
        df = pd.DataFrame({s: daily[s] for s in syms})
        df.index = pd.to_datetime(df.index).normalize()
        df = df.groupby(level=0).last().sort_index()
        cnt = df.notna().sum(axis=1)
        df = df[cnt >= max(30, 0.3 * len(syms))]          # 거래일만
        # 🧭 11/16: 아침 작업이 늦게(09:43) 돌면 한국·일본 「오늘」 봉이 장 시작 몇십 분짜리로 들어와 하루 종일 「마감」처럼 얼어붙음
        #   → 마지막 봉이 아직 장중이면 빼고 지난 마감까지로 만든다 (장중 값은 live.yml → ixlive 가 10분마다 덧입힘)
        if len(df) > 3 and _live(mkt, df.index[-1]):
            print("나침반", mkt, df.index[-1].strftime("%Y-%m-%d"), "장중 봉 뺌", flush=True)
            df = df.iloc[:-1]
        if len(df) < 3:
            continue
        ret = df.pct_change(fill_method=None)
        last_day = df.index[-1]
        hist = []
        for d in ret.index[1:][-40:]:
            r = ret.loc[d].dropna()
            hist.append([d.strftime("%m/%d"), int((r > EPS).sum()), int((r < -EPS).sum()), int(((r >= -EPS) & (r <= EPS)).sum())])
        r1 = ret.iloc[-1]

        def nret(n):
            if len(df) <= n:
                return pd.Series(dtype=float)
            return (df.iloc[-1] / df.iloc[-1 - n] - 1)
        r5, r20 = nret(5), nret(20)
        today = r1.dropna()
        up, dn = int((today > EPS).sum()), int((today < -EPS).sum())
        flat = int(len(today) - up - dn)
        lim_up = int((today >= 0.295).sum()) if mkt == "KR" else int((today >= 0.095).sum()) if mkt == "CN" else None
        highs = sum(1 for s in today.index if hl.get(s) == 1)
        lows = sum(1 for s in today.index if hl.get(s) == -1)

        # 종목별 정보
        rows = []
        import re as _re
        for s in today.index:
            if mkt == "HK" and s.startswith("43") and len(s) == 7:
                continue                                   # 12/18 홍콩에 이름만 올라 있는 미국 주식(시스코 4333·인텔 4335 …) — 거래가 없어 늘 0%인데 시총이 커서 업종 평균을 끌어내림
            m = meta.get(s) or ["", "", 0]
            if mkt == "KR" and _re.search(r"우[A-Z]?$|우\(.*\)$", names.get(s, "")):
                continue                                   # 우선주는 대표 종목에서 빼기
            rows.append({"s": s, "n": names.get(s, s), "sec": m[0], "ind": m[1], "cap": m[2] or 0,
                         "r1": float(today[s]), "r5": float(r5.get(s)) if s in r5 and r5.get(s) == r5.get(s) else None,
                         "r20": float(r20.get(s)) if s in r20 and r20.get(s) == r20.get(s) else None})

        def wavg(items, k):
            vals = [(x[k], x["cap"]) for x in items if x[k] is not None]
            if not vals:
                return None
            tw = sum(max(c, 0) for _, c in vals)
            if tw > 0:
                return sum(v * max(c, 0) for v, c in vals) / tw * 100
            vs = sorted(v for v, _ in vals)
            return vs[len(vs) // 2] * 100

        def stock(x):
            return {"s": x["s"], "n": x["n"], "r1": _r(x["r1"] * 100), "r5": _r((x["r5"] or 0) * 100) if x["r5"] is not None else None}

        sec, SUBI = defaultdict(list), {}
        for x in rows:
            r_ = sub_of(x["sec"], x["ind"], x["s"])
            if r_:
                sec[r_[0]].append(x)
                SUBI[r_[0]] = r_
        sectors = []
        for k, items in sec.items():
            if len(items) < 5:
                continue
            big = sorted(items, key=lambda x: -x["cap"])
            movers = sorted([x for x in big[: max(10, len(big) // 5)]], key=lambda x: -x["r1"])
            sectors.append({"k": k, "icon": SUBI[k][1], "name": SUBI[k][2], "p": SUBI[k][3], "pn": SECTOR_KO.get(SUBI[k][3], ("", ""))[1], "n": len(items),
                            "up": sum(1 for x in items if x["r1"] > EPS), "down": sum(1 for x in items if x["r1"] < -EPS),
                            "r1": _r(wavg(items, "r1")), "r5": _r(wavg(items, "r5")), "r20": _r(wavg(items, "r20")),
                            "big": [stock(x) for x in big[:3]], "hot": [stock(x) for x in movers[:3]], "top": [stock(x) for x in big[:10]]})
        sectors.sort(key=lambda x: -(x["r1"] or -999))
        # 섹터 흐름 (최근 15거래일의 1주·1개월 수익률) + 섹터 하루 수익률 시계열 (민감도용)
        R5, R20 = df / df.shift(5) - 1, df / df.shift(20) - 1
        # 🗓 11/17 사용자 「섹터 전체에 1개월·3개월·6개월 탭」 — 3개월(가로 63일·세로 20일)·6개월(가로 126일·세로 63일) 흐름도 같이
        R63 = df / df.shift(63) - 1 if len(df) > 63 else None
        R126 = df / df.shift(126) - 1 if len(df) > 126 else None
        sec_ret = {}
        for x in sectors:
            items = sec[x["k"]]
            ss = [it["s"] for it in items if it["s"] in df.columns]
            w = pd.Series({it["s"]: max(it["cap"], 0) or 1 for it in items if it["s"] in df.columns})
            if not ss:
                continue

            def wm(D):
                D = D[ss]
                return (D * w).sum(axis=1) / (D.notna() * w).sum(axis=1).replace(0, float("nan"))
            a5, a20 = wm(R5).iloc[-15:], wm(R20).iloc[-15:]
            x["path"] = [[d.strftime("%m/%d"), _r(v5 * 100), _r(v20 * 100)] for d, v5, v20 in zip(a5.index, a5.values, a20.values) if v5 == v5 and v20 == v20]
            pp = {}
            # 🗓 11/17 사용자 「되감기 1·3·6개월 흐름 맞는겨?」 — 되감기 길이도 기간에 맞춤: 1개월 = 15거래일 매일 · 3개월 = 60거래일 4일 간격 · 6개월 = 120거래일 8일 간격 (모두 16칸)
            for lab_, YY, XX, span, step in (("3M", R20, R63, 60, 4), ("6M", R63, R126, 120, 8)):
                if XX is None:
                    continue
                ay, ax = wm(YY), wm(XX)
                ii = list(range(len(ay) - 1, max(-1, len(ay) - 2 - span), -step))[::-1]
                q = [[ay.index[i].strftime("%m/%d"), _r(ay.iloc[i] * 100), _r(ax.iloc[i] * 100)] for i in ii if ay.iloc[i] == ay.iloc[i] and ax.iloc[i] == ax.iloc[i]]
                if q:
                    pp[lab_] = q
            if pp:
                x["pathp"] = pp
            sec_ret[x["k"]] = wm(ret) * 100
            # 섹터 히트맵: 1주·1개월·3개월·6개월·12개월 (시가총액 가중)
            hm = {}
            for lab, n in (("1W", 5), ("1M", 21), ("3M", 63), ("6M", 126), ("12M", 250)):
                if len(df) > n:
                    r = (df[ss].iloc[-1] / df[ss].iloc[-1 - n] - 1).dropna()
                    r = r[(r > -0.95) & (r < 20)]
                    if len(r) >= 3:
                        ww = w[r.index]
                        hm[lab] = _r(float((r * ww).sum() / ww.sum()) * 100, 1) if ww.sum() > 0 else _r(float(r.median()) * 100, 1)
            x["heat"] = hm

        ind = defaultdict(list)
        for x in rows:
            if x["ind"]:
                ind[x["ind"]].append(x)
        inds = []
        for k, items in ind.items():
            if len(items) < 5:
                continue
            capsum = sum(x["cap"] for x in items)
            big = sorted(items, key=lambda x: -x["cap"])
            # 업종을 끌어올린 종목: 시가총액 × 등락
            contrib = sorted(items, key=lambda x: -(x["cap"] * x["r1"]))
            inds.append({"name": k, "n": len(items), "cap": capsum,
                         "up": sum(1 for x in items if x["r1"] > EPS), "down": sum(1 for x in items if x["r1"] < -EPS),
                         "r1": _r(wavg(items, "r1")), "r5": _r(wavg(items, "r5")),
                         "lead": [stock(x) for x in contrib[:3]], "big": [stock(x) for x in big[:2]]})
        # 너무 작은 업종 제외: 시가총액 상위 60% 업종 중에서 고르기
        inds.sort(key=lambda x: -x["cap"])
        pool = inds[: max(15, int(len(inds) * 0.6))]
        strong = sorted([x for x in pool if x["r1"] is not None], key=lambda x: -x["r1"])
        for x in strong:
            x.pop("cap", None)

        # 🗓 11/17 기간별(1·3·6개월) 강한·약한 업종 + 많이 오른/내린 대형주 — 앱 섹터 기간 탭용
        def _pcards(large_):
            ind_p, lead_p = {}, {}
            for lab_, n_ in (("1M", 20), ("3M", 63), ("6M", 126)):
                if len(df) <= n_:
                    continue
                rr = (df.iloc[-1] / df.iloc[-1 - n_] - 1)
                rr = rr[(rr > -0.95) & (rr < 20)].dropna()
                R = {s_: float(v) for s_, v in rr.items()}
                pst = lambda x: {"s": x["s"], "n": x["n"], "r": _r(R[x["s"]] * 100)}
                L = []
                for it in pool:
                    items = [x for x in ind[it["name"]] if x["s"] in R]
                    tw = sum(max(x["cap"], 0) for x in items)
                    if len(items) < 5 or tw <= 0:
                        continue
                    v = sum(R[x["s"]] * max(x["cap"], 0) for x in items) / tw * 100
                    srt = sorted(items, key=lambda x: -(x["cap"] * R[x["s"]]))
                    L.append({"name": it["name"], "n": len(items), "r": _r(v),
                              "up": sum(1 for x in items if R[x["s"]] > EPS), "down": sum(1 for x in items if R[x["s"]] < -EPS),
                              "lead": [pst(x) for x in srt[:3]], "lag": [pst(x) for x in srt[-2:]]})
                L.sort(key=lambda x: -x["r"])
                if len(L) >= 6:
                    ind_p[lab_] = {"strong": L[:5], "weak": list(reversed(L[-5:]))}
                lg = sorted([x for x in large_ if x["s"] in R], key=lambda x: -R[x["s"]])
                if lg:
                    lead_p[lab_] = {"up": [pst(x) for x in lg[:8]], "dn": [pst(x) for x in lg[::-1][:5]]}
            return ind_p, lead_p

        caps = sorted([x["cap"] for x in rows if x["cap"]], reverse=True)
        cut = caps[min(len(caps) - 1, max(30, len(caps) // 5))] if caps else 0
        large = [x for x in rows if x["cap"] >= cut and x["cap"]]
        leaders = sorted(large, key=lambda x: -x["r1"])[:8]
        laggards = sorted(large, key=lambda x: x["r1"])[:5]
        top_cap = sorted(rows, key=lambda x: -x["cap"])[:10]

        idx = index_block(mkt)
        reg = idx[0]["regime"] if idx else "횡보장"
        # 200일선 위 종목 비율 (국면 신호판용) — 최근 40일 기록을 이어 붙인다
        b200, b200_hist = None, []
        try:
            if len(df) >= 200:
                ma200 = df.rolling(200, min_periods=200).mean()
                ab = (df > ma200).sum(axis=1)
                ok = ma200.notna().sum(axis=1)
                ser = (ab / ok.where(ok > 0) * 100).dropna().iloc[-40:]
                if ok.iloc[-1] >= 100:
                    b200 = _r(float(ser.iloc[-1]), 1)
                    b200_hist = [[d.strftime("%m/%d"), _r(float(v), 1)] for d, v in ser.items()]
        except Exception as _e:
            print("b200 실패", mkt, _e, flush=True)
        # 등락 비율로 보정 설명
        up10 = [h[1] / max(1, h[1] + h[2]) for h in hist[-10:]]
        breadth10 = round(sum(up10) / len(up10) * 100) if up10 else None
        mk = {
            "name": MKT_NAME[mkt], "flag": MKT_FLAG[mkt], "date": last_day.strftime("%Y-%m-%d"),
            "total": len(today), "up": up, "down": dn, "flat": flat, "limit_up": lim_up,
            "highs": highs, "lows": lows, "breadth_hist": hist, "breadth10": breadth10,
            "index": idx, "regime": reg,
            "b200": b200, "b200_hist": b200_hist,
            "median1": _r(float(today.median()) * 100),
            "sectors": sectors, "strong": strong[:8], "weak": list(reversed(strong[-5:])) if len(strong) > 8 else [],
            "leaders": [stock(x) for x in leaders], "laggards": [stock(x) for x in laggards],
            "top_cap": [stock(x) for x in top_cap],
        }
        try:                                                   # 📈 12/22 추세 추종 — 업종 상태·추세 주도 종목
            tb_ = trend_block(df, sec, sectors, idx, mkt)
            if tb_:
                mk["trend"] = tb_
        except Exception as _e:
            print("추세 칸 실패", mkt, _e, flush=True)
        try:
            ip_, lp_ = _pcards(large)
            if ip_:
                mk["ind_p"] = ip_
            if lp_:
                mk["lead_p"] = lp_
        except Exception as _e:
            print("기간 카드 실패", mkt, _e, flush=True)
        # 52주 신고가 종목 (시가총액 큰 순) + 신고가가 많이 나온 업종
        spac = lambda x: ("스팩" in (x["ind"] or "")) or ("Shell" in (x["ind"] or "")) or ("Acquisition" in (x["n"] or ""))
        hi_rows = sorted([x for x in rows if hl.get(x["s"]) == 1 and not spac(x)], key=lambda x: -x["cap"])
        # 📐 10/26 A10/26-2 「오늘 등락 세 조각」 — 업종(sec.json 업종 이름)마다 시총 가중 등락과 가중 합(W)을 남겨
        #   앱이 「이 종목을 뺀 업종 평균」 = (업종×W − 종목×시총) / (W − 시총) 으로 계산하게. 지수도 같은 마감일 값으로 함께.
        try:
            ir = {}
            for k_, items in ind.items():
                v1 = [x for x in items if x["r1"] is not None and x["cap"] > 0]
                if len(v1) < 3:
                    continue
                W1 = sum(x["cap"] for x in v1)
                v20 = [x for x in v1 if x["r20"] is not None]
                W20 = sum(x["cap"] for x in v20)
                ir[k_] = [len(v1), float(f"{W1:.4g}"), _r(sum(x["r1"] * x["cap"] for x in v1) / W1 * 100, 3),
                          float(f"{W20:.4g}") if W20 > 0 else None, _r(sum(x["r20"] * x["cap"] for x in v20) / W20 * 100, 3) if W20 > 0 else None]
            mk["ind_r"] = {"d": last_day.strftime("%Y-%m-%d"),
                           "ix": {x["sym"]: [x.get("chg1"), x.get("chg20"), x.get("date")] for x in (idx or [])},
                           "i": ir}
        except Exception as _e:
            print("ind_r 실패", mkt, _e, flush=True)
        mk["high_list"] = [stock(x) for x in hi_rows[:15]]
        hic = defaultdict(int)
        for x in hi_rows:
            if x["ind"]:
                hic[x["ind"]] += 1
        mk["high_inds"] = sorted(hic.items(), key=lambda kv: -kv[1])[:8]
        hbi = defaultdict(list)
        for x in hi_rows:
            if x["ind"] and len(hbi[x["ind"]]) < 15:
                hbi[x["ind"]].append(stock(x))
        mk["high_by_ind"] = {k: hbi[k] for k, _ in mk["high_inds"]}
        # 최근 40일 신고가·신저가 종목 수
        if hlh:
            hh = defaultdict(lambda: [0, 0])
            for s_ in syms:
                f = hlh.get(s_)
                if f is None:
                    continue
                for d, v in f.items():
                    hh[d.strftime("%m/%d") if hasattr(d, "strftime") else str(d)][0 if v > 0 else 1] += 1
            days_ = [d.strftime("%m/%d") for d in df.index[-40:]]
            mk["hl_hist"] = [[d, hh[d][0], hh[d][1]] for d in days_]
        try:
            mk["sens"] = sensitivity(mkt, sec_ret)
        except Exception as e:
            print("민감도 실패", mkt, e, flush=True)
        mk["fg"] = fear_greed(mk, mkt)
        mk["summary"] = summary(mk)
        res["markets"][mkt] = mk
        print("나침반", mkt, mk["date"], f"상승 {up} 하락 {dn}", reg, flush=True)
    try:
        res["bench"] = index_block("GL")
    except Exception as e:
        print("비교 지수 실패", e, flush=True)
    json.dump(res, open(os.path.join(dest, "compass.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    return res


def _vix():
    try:
        import yfinance as yf
        c = yf.download("^VIX", period="1mo", interval="1d", progress=False)["Close"].dropna()
        return float(c.iloc[-1].iloc[0] if hasattr(c.iloc[-1], "iloc") else c.iloc[-1])
    except Exception:
        return None


def fear_greed(m, mkt):
    """0(극단적 공포) ~ 100(극단적 탐욕): 등락 비율·신고가 비율·지수와 20일선 거리·20일 수익률 (+미국은 VIX)"""
    clamp = lambda v: max(0.0, min(100.0, v))
    parts = []
    if m.get("breadth10") is not None:
        parts.append(("최근 10일 상승 종목 비율", clamp((m["breadth10"] - 35) / 30 * 100), f"{m['breadth10']}%"))
    h, l = m.get("highs") or 0, m.get("lows") or 0
    if h + l >= 10:
        parts.append(("52주 신고가 vs 신저가", clamp(h / (h + l) * 100), f"{h} : {l}"))
    ix = (m.get("index") or [None])[0]
    if ix and ix.get("ma20") and ix["ma20"][-1]:
        gap = (ix["last"] / ix["ma20"][-1] - 1) * 100
        parts.append(("지수와 20일선 거리", clamp((gap + 5) / 10 * 100), f"{gap:+.1f}%"))
    if ix and ix.get("chg20") is not None:
        parts.append(("지수 20일 수익률", clamp((ix["chg20"] + 10) / 20 * 100), f"{ix['chg20']:+.1f}%"))
    if mkt == "US":
        v = _vix()
        if v:
            parts.append(("VIX(변동성)", clamp((35 - v) / 23 * 100), f"{v:.1f}"))
    if not parts:
        return None
    sc = round(sum(p[1] for p in parts) / len(parts))
    lab = "극단적 공포" if sc < 20 else "공포" if sc < 40 else "중립" if sc < 60 else "탐욕" if sc < 80 else "극단적 탐욕"
    return {"score": sc, "label": lab, "parts": [[p[0], round(p[1]), p[2]] for p in parts]}


def summary(m):
    """한 줄 해석"""
    up, dn = m["up"], m["down"]
    tot = max(1, up + dn)
    ratio = up / tot
    if ratio >= 0.65:
        mood = "오른 종목이 압도적으로 많은 날"
    elif ratio >= 0.55:
        mood = "오른 종목이 더 많은 날"
    elif ratio > 0.45:
        mood = "오른 종목과 내린 종목이 비슷한 날"
    elif ratio > 0.35:
        mood = "내린 종목이 더 많은 날"
    else:
        mood = "내린 종목이 압도적으로 많은 날"
    idx = m["index"][0] if m["index"] else None
    parts = [mood]
    if idx and idx.get("chg1") is not None:
        # 지수와 종목 수가 엇갈리면 짚어주기
        if idx["chg1"] > 0.3 and ratio < 0.45:
            parts.append(f"{idx['name']}는 {idx['chg1']:+.1f}% 올랐지만 대형주 위주 (중소형은 약세)")
        elif idx["chg1"] < -0.3 and ratio > 0.55:
            parts.append(f"{idx['name']}는 {idx['chg1']:+.1f}% 내렸지만 중소형주는 선방")
        else:
            parts.append(f"{idx['name']} {idx['chg1']:+.1f}%")
    s = m["sectors"]
    if s:
        best = [x["name"] for x in s[:2] if (x["r1"] or 0) > 0]
        worst = [x["name"] for x in s[-2:] if (x["r1"] or 0) < 0]
        if best:
            parts.append("·".join(best) + " 강세")
        if worst:
            parts.append("·".join(reversed(worst)) + " 약세")
    return ", ".join(parts) + "."
