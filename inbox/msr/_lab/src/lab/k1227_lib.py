"""🧩 12/27 — 서버 실험 칸에서 3분 넘는 요청이 결과 없이 사라져(원인 미확정) 「받기」와 「계산」을 작은 조각으로 나눔.
받기 조각(k1227_g_*.py)은 실적 발표일·서프라이즈(야후) 또는 미국 공시 매출·순이익(SEC companyconcept)을 60~90종목씩 받아 market/lab/k1227_ev_*.json 에 적고,
계산 조각(k1227_c_*.py)은 그 파일들을 모아 k1226_sue / k1226_fund 의 계산만 돌림. 이 파일 자체는 돌려도 아무 일 안 함."""
import json, os, sys, time, glob, signal
import numpy as np, pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = "market/lab"


def _tks(key):
    import k1224_u as U
    return list(U.MK[key][1])


class _TO(Exception):
    pass


def _h(*_):
    raise _TO()


def get_earn(key, lo, hi, tag, budget=120):
    import yfinance as yf
    tks = _tks(key)[lo:hi]; out = {}; t0 = time.time(); bad = 0
    signal.signal(signal.SIGALRM, _h)
    for t in tks:
        if time.time() - t0 > budget:
            break
        try:
            signal.alarm(10); e = yf.Ticker(t).get_earnings_dates(limit=100); signal.alarm(0)
            if e is None or len(e) == 0:
                bad += 1; continue
            idx = pd.to_datetime(e.index); idx = idx.tz_localize(None) if getattr(idx, "tz", None) is not None else idx
            sc = [c for c in e.columns if "urprise" in c]; sp = e[sc[0]].values if sc else [np.nan] * len(e)
            out[t] = [[str(pd.Timestamp(d).date()), (round(float(x), 3) if x == x else None)] for d, x in zip(idx, sp)]
        except Exception:
            signal.alarm(0); bad += 1
    signal.alarm(0); os.makedirs(D, exist_ok=True)
    json.dump({"key": key, "lo": lo, "hi": hi, "n": len(out), "bad": bad, "sec": round(time.time() - t0), "ev": out}, open("%s/k1227_ev_%s.json" % (D, tag), "w"), ensure_ascii=False)
    print("발표일", key, lo, hi, "받음", len(out), "/", len(tks), "실패", bad, "초", round(time.time() - t0), flush=True)


def load_earn(key):
    out = {}
    for p in sorted(glob.glob("%s/k1227_ev_%s*.json" % (D, key))):
        o = json.load(open(p))
        for t, ev in (o.get("ev") or {}).items():
            out[t] = [(pd.Timestamp(d), (float(x) if x is not None else np.nan)) for d, x in ev]
    print("발표일 파일", key, "종목", len(out), flush=True)
    return out


def get_fund(lo, hi, tag, budget=130):
    import requests
    import k1226_fund as F
    tks = _tks("us")[lo:hi]; S = requests.Session(); t0 = time.time(); out = {}; bad = 0
    r = S.get("https://www.sec.gov/files/company_tickers.json", headers=F.UA, timeout=(8, 30)); r.raise_for_status()
    cik = {v["ticker"].upper(): int(v["cik_str"]) for v in r.json().values()}
    for t in tks:
        if time.time() - t0 > budget:
            break
        c = cik.get(t.upper()) or cik.get(t.upper().replace("-", "."))
        if not c:
            bad += 1; continue
        try:
            g = {}
            for tg in F.REV[:4] + F.NI[:1]:
                r = S.get("https://data.sec.gov/api/xbrl/companyconcept/CIK%010d/us-gaap/%s.json" % (c, tg), headers=F.UA, timeout=(6, 15))
                if r.ok:
                    g[tg] = {"units": {k: v for k, v in (r.json().get("units") or {}).items() if k == "USD"}}
                time.sleep(0.11)
            rv = F.yoy(F.quarters(g, F.REV)); ni = {e: x for _, e, x in F.yoy(F.quarters(g, F.NI))}
            ev = [[f, round(x, 4), (round(rv[i - 1][2], 4) if i > 0 else None), (round(ni[e], 4) if e in ni else None)] for i, (f, e, x) in enumerate(rv)]
            if len(ev) >= 4:
                out[t] = ev
            else:
                bad += 1
        except Exception as ex:
            bad += 1
    os.makedirs(D, exist_ok=True)
    json.dump({"lo": lo, "hi": hi, "n": len(out), "bad": bad, "sec": round(time.time() - t0), "ev": out}, open("%s/k1227_ev_fund%s.json" % (D, tag), "w"), ensure_ascii=False)
    print("공시", lo, hi, "받음", len(out), "/", len(tks), "실패", bad, "초", round(time.time() - t0), flush=True)


def load_fund():
    out = {}; nn = lambda x: (np.nan if x is None else float(x))
    for p in sorted(glob.glob("%s/k1227_ev_fund*.json" % D)):
        for t, ev in (json.load(open(p)).get("ev") or {}).items():
            out[t] = [(pd.Timestamp(f), nn(a), nn(b), nn(c)) for f, a, b, c in ev]
    print("공시 파일 종목", len(out), flush=True)
    return out
