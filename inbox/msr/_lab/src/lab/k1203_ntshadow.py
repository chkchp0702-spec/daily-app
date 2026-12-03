"""👻🇨🇳 중국 국가대 지문 그림자 기록 (12/3 사용자 「1번」 · 앱·규칙·확률에는 쓰지 않음)
k1203_moneyfirst 의 s3(국가대가 사는 CSI300 ETF 510300.SS 의 5일 평균 거래량이 120일 가운데값 3배 넘은 날이 최근 10일 안)을
중국 본토 4곳(상해·심천·과창판50·창업판)에 날마다 한 줄 적고, 63·126거래일 지난 줄은 실제로 올랐는지·60일 저점 −3% 를 다시 깼는지 채점.
검증 때 사건이 5번뿐이라(6개월 이익 96% vs 45%) 앞으로의 실전 기록으로만 판단하려는 것.
결과: market/lab/nt_shadow.json · 매일 밤 k1130_shadow13 끝에서 함께 돎(혼자 돌려도 됨)
"""
import json, os, datetime as dt
import numpy as np, pandas as pd

OUT = "market/lab/nt_shadow.json"
CN = {"shanghai": (["000001.SS"], "상해종합"), "shenzhen": (["399001.SZ"], "심천성분"),
      "star50": (["000688.SS", "588000.SS"], "과창판50"), "chinext": (["399006.SZ", "159915.SZ"], "창업판")}
HK = {"h63": 63, "h126": 126}


def _dl(tks):
    import yfinance as yf
    for tk in tks:
        try:
            d = yf.download(tk, period="2y", auto_adjust=False, progress=False)
            if d is None or not len(d): continue
            c, v = d["Close"], d["Volume"]
            if isinstance(c, pd.DataFrame): c = c.iloc[:, 0]
            if isinstance(v, pd.DataFrame): v = v.iloc[:, 0]
            c.index = pd.to_datetime(c.index).tz_localize(None) if getattr(c.index, "tz", None) is not None else pd.to_datetime(c.index)
            v.index = c.index; c = c.dropna()
            if len(c) > 150: return c, v.reindex(c.index)
        except Exception:
            pass
    return None, None


def run():
    os.makedirs("market/lab", exist_ok=True)
    try: S = json.load(open(OUT))
    except Exception: S = {"start": None, "rows": {}, "events": []}
    _, ev = _dl(["510300.SS"])
    if ev is None: S["err"] = "510300.SS 거래량 못 받음"; json.dump(S, open(OUT, "w"), ensure_ascii=False, indent=1); return S
    e = ev.replace(0, np.nan); e5 = e.rolling(5).mean(); med = e.rolling(120, min_periods=60).median()
    hit = (e5 >= 3 * med); on = bool(hit.iloc[-10:].any())
    ratio = round(float(e5.iloc[-1] / med.iloc[-1]), 2) if med.iloc[-1] == med.iloc[-1] else None
    key = dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d")
    today, PX = {}, {}
    for k, (tks, nm) in CN.items():
        c, _ = _dl(tks)
        if c is None: continue
        PX[k] = c; lo60 = float(c.iloc[-60:].min())
        today[k] = {"d": str(c.index[-1].date()), "c": round(float(c.iloc[-1]), 2), "lo60": round(lo60, 2), "on": int(on)}
    S["rows"][key] = {"etf_ratio": ratio, "etf_on": int(on), "m": today}
    S["start"] = S["start"] or key
    last = S["events"][-1]["d"] if S["events"] else None
    if on and (last is None or (pd.Timestamp(key) - pd.Timestamp(last)).days > 28):
        S["events"].append({"d": key, "ratio": ratio})
    tally = {hk: {"on": [0, 0, 0], "off": [0, 0, 0]} for hk in HK}  # [오른 수, 저점 다시 깬 수, 전체]
    for day, R in S["rows"].items():
        for k, r in R.get("m", {}).items():
            c = PX.get(k)
            if c is None: continue
            pos = c.index.searchsorted(pd.Timestamp(r["d"]))
            for hk, h in HK.items():
                if pos + h >= len(c): continue
                up = bool(c.iloc[pos + h] > r["c"]); brk = bool(c.iloc[pos + 1:pos + h + 1].min() < r["lo60"] * 0.97)
                r[hk + "_up"], r[hk + "_brk"] = up, brk
                t = tally[hk]["on" if r["on"] else "off"]; t[0] += up; t[1] += brk; t[2] += 1
    S["tally"] = {hk: {s: {"up": v[0], "rebreak": v[1], "n": v[2]} for s, v in t.items()} for hk, t in tally.items()}
    S["at"] = dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M")
    S["note"] = "검증 통과 못 한 칸(사건 5번)의 그림자 기록 — 앱·규칙·확률에 쓰지 않음 · on = 국가대 ETF 거래량 3배 흔적이 최근 10일 안"
    json.dump(S, open(OUT, "w"), ensure_ascii=False, indent=1)
    print("🇨🇳 국가대 그림자", key, "on" if on else "off", "ETF 거래량", ratio, "배 · 사건", len(S["events"]), "· 채점", S["tally"])
    return S


if __name__ == "__main__":
    run()
