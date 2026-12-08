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

# 🏛 12/8 사용자 「다 반영」 — 정책 발표일 사건 표시 (단계: 1 말 · 2 제도 · 3 돈) · 날짜 뒤 5·20·60거래일 경로와 발표 전 20일 저점 재이탈을 채점
POLICY = [
    ("2015-07-08", 3, "증권금융공사 구제(장외 레버리지 큼)"),
    ("2024-01-22", 1, "국무원 증시 안정 대책 언급"),
    ("2024-02-06", 3, "중앙회금 ETF 매수 확대"),
    ("2024-09-24", 3, "924 종합 부양(금리·수단 2종)"),
    ("2025-04-07", 3, "관세 충격 · 회금 준 평준기금 + 인민은행 재대출"),
    ("2026-11-04", 2, "인민은행 자사주 재대출 금리 1%"),
    ("2026-11-06", 1, "국무원 「자본시장 안정 메커니즘 보완」"),
    ("2026-11-27", 2, "국무원 「국가대표팀」 첫 명기 · 인민은행 비은행 유동성 검토"),
    ("2026-12-07", 2, "정치국회의 「자본시장 안정 메커니즘 완비」 첫 명기 · 사회보장기금 규정 개정"),
]
PH = (5, 20, 60)


def _long(tks):
    import yfinance as yf
    for tk in tks:
        try:
            d = yf.download(tk, period="max", auto_adjust=False, progress=False)
            if d is None or not len(d): continue
            c = d["Close"]
            if isinstance(c, pd.DataFrame): c = c.iloc[:, 0]
            c.index = pd.to_datetime(c.index).tz_localize(None) if getattr(c.index, "tz", None) is not None else pd.to_datetime(c.index)
            c = c.dropna()
            if len(c) > 300: return c
        except Exception:
            pass
    return None


def policy_events():
    out = []
    LC = {k: _long(tks) for k, (tks, _) in CN.items()}
    for d, stg, what in POLICY:
        row = {"d": d, "stage": stg, "what": what, "m": {}}
        for k, c in LC.items():
            if c is None: continue
            pos = int(c.index.searchsorted(pd.Timestamp(d)))
            if pos >= len(c) or pos < 20: continue
            base = float(c.iloc[pos]); pre = float(c.iloc[pos - 20:pos + 1].min())  # 발표일 종가 포함(발표날 급락이 곧 저점인 경우)
            r = {"base": round(base, 2), "pre_low": round(pre, 2)}
            for h in PH:
                r["r%d" % h] = round((float(c.iloc[pos + h]) / base - 1) * 100, 1) if pos + h < len(c) else None
            win = c.iloc[pos + 1:pos + 61]
            brk = bool(len(win)) and float(win.min()) < pre
            r["rebreak60"] = True if brk else (False if len(win) >= 60 else None)  # None = 60일 안 지나 진행 중
            r["days"] = int(len(c) - 1 - pos)
            row["m"][k] = r
        out.append(row)
    return out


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
    try:
        S["policy"] = policy_events()
        S["policy_note"] = "정책 발표일 사건 표시(12/8) — rN = 발표일 종가 대비 N거래일 뒤 % · rebreak60 = 60거래일 안에 발표 전 20일 저점을 종가로 다시 깼나 · 단계 1 말·2 제도·3 돈 · 참고용"
    except Exception as e:
        S["policy_err"] = str(e)[:200]
    S["at"] = dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M")
    S["note"] = "검증 통과 못 한 칸(사건 5번)의 그림자 기록 — 앱·규칙·확률에 쓰지 않음 · on = 국가대 ETF 거래량 3배 흔적이 최근 10일 안"
    json.dump(S, open(OUT, "w"), ensure_ascii=False, indent=1)
    print("🇨🇳 국가대 그림자", key, "on" if on else "off", "ETF 거래량", ratio, "배 · 사건", len(S["events"]), "· 채점", S["tally"])
    return S


if __name__ == "__main__":
    run()
