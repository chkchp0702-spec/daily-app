"""🔎 12/26 3회차 준비 — 서버에서 「가격 밖 자료」가 받아지는지 확인만 함(사용자 「다른 종류의 자료까지 네가 다 찾아서 업그레이드」)
① 미국 SEC 공시 숫자(data.sec.gov companyfacts · 무료 · 공시일 포함) ② 야후 실적 발표일·서프라이즈(미국·한국·일본·홍콩·중국) ③ FRED. 결과: market/lab/k1226_probe.json"""
import json, os, time, datetime as dt
OUT = "market/lab/k1226_probe.json"; R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M")}
UA = {"User-Agent": os.environ.get("SEC_UA") or "CH-Investing-Research/1.0 (personal research script)", "Accept-Encoding": "gzip, deflate"}
try:
    import requests
    t = time.time(); r = requests.get("https://www.sec.gov/files/company_tickers.json", headers=UA, timeout=30); R["sec_tickers"] = {"status": r.status_code, "n": len(r.json()) if r.ok else 0, "sec": round(time.time() - t, 1)}
    for nm, cik in (("AAPL", 320193), ("NVDA", 1045810), ("PLTR", 1321655)):
        t = time.time(); r = requests.get("https://data.sec.gov/api/xbrl/companyfacts/CIK%010d.json" % cik, headers=UA, timeout=60); o = {"status": r.status_code, "kb": round(len(r.content) / 1024), "sec": round(time.time() - t, 1)}
        if r.ok:
            g = r.json().get("facts", {}).get("us-gaap", {})
            for tag in ("Revenues", "RevenueFromContractWithCustomerExcludingAssessedTax", "SalesRevenueNet", "NetIncomeLoss", "EarningsPerShareDiluted", "OperatingIncomeLoss"):
                u = (g.get(tag) or {}).get("units") or {}; rows = next(iter(u.values()), [])
                q = [x for x in rows if x.get("start") and 80 <= (dt.date.fromisoformat(x["end"]) - dt.date.fromisoformat(x["start"])).days <= 100]
                o[tag] = {"n": len(rows), "nq": len(q), "first_filed": min((x["filed"] for x in rows), default=None), "last_end": max((x["end"] for x in rows), default=None), "ex": (q[-1] if q else None)}
        R["sec_" + nm] = o; time.sleep(0.3)
except Exception as e:
    R["sec_err"] = repr(e)[:300]
try:
    import yfinance as yf
    R["yf_ver"] = getattr(yf, "__version__", "?")
    for tk in ("NVDA", "JPM", "005930.KS", "000660.KS", "247540.KQ", "7203.T", "0700.HK", "600519.SS", "300750.SZ"):
        try:
            t = time.time(); e = yf.Ticker(tk).get_earnings_dates(limit=100)
            if e is None or len(e) == 0:
                R["earn_" + tk] = {"n": 0}; continue
            sc = [c for c in e.columns if "urprise" in c]; s = e[sc[0]].dropna() if sc else []
            R["earn_" + tk] = {"n": int(len(e)), "cols": [str(c) for c in e.columns], "n_surprise": int(len(s)), "first": str(e.index.min())[:10], "last": str(e.index.max())[:10], "first_surprise": (str(s.index.min())[:10] if len(s) else None), "sec": round(time.time() - t, 1),
                                 "tail": [[str(i)[:16]] + [None if v != v else round(float(v), 3) for v in row] for i, row in zip(e.index[:3], e.select_dtypes("number").values[:3])]}
        except Exception as ex:
            R["earn_" + tk] = {"err": repr(ex)[:200]}
except Exception as e:
    R["yf_err"] = repr(e)[:300]
os.makedirs(os.path.dirname(OUT), exist_ok=True); json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1); print(json.dumps(R, ensure_ascii=False)[:3000])
