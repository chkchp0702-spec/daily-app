"""🎯 12/24 「이 시장의 솔직한 확률」 — 지금 어느 조건인지(매일 · 돈·AI 안 씀) → archive/x/p70_state.json
앱(pb1207.js p70Html)이 archive/x/p70.json(과거 확률 · 서버 실험 요약)에서 「지금 장」에 맞는 칸을 고를 때 씀. 확률 숫자는 여기서 만들지 않는다.
시장 6곳(서버 실험과 같은 종목 목록 inbox/msr/_lab/src/lab/k1224_u.py · 같은 계산):
  cur  = 지수가 200일선·50일선 위(m2) / 200일선 위·50일선 아래(m1) / 200일선 아래·50일선 위(m4) / 둘 다 아래(m5)
  z6   = 폭 급반전(오른 종목 비율 10일 EMA 40%↓ → 10거래일 안 61.5%↑)이 최근 126거래일 안에 있었나 · zlast = 그 날짜
  cop  = 코폭 곡선(월 종가 · 14개월+11개월 등락의 10개월 가중평균): pv 지난달 말 값 · ppv 그 전달 · cv 이번 달 잠정 값 · last 마지막 신호(0 아래에서 위로 꺾인 달 말) · sig6 그 신호가 최근 190일 안
         soon = 이번 달이 이대로 끝나면 신호(cv < 0 · cv > pv · pv ≤ ppv)
지수를 못 받으면 그 시장은 뺀다(앱은 p70.json 의 기준일 값으로). 종목을 60% 못 받으면 z6·zlast 는 안 적는다. 한 시장도 못 만들면 파일을 안 바꾼다.
"""
import json, os, sys, time, datetime as dt
import numpy as np, pandas as pd

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "inbox", "msr", "_lab", "src", "lab"))
import k1224_u as U

OUT = "archive/x/p70_state.json"
KST = dt.timezone(dt.timedelta(hours=9))


def closes(tks, start):
    import yfinance as yf
    out = {}
    tks = list(dict.fromkeys(tks))
    for i in range(0, len(tks), 60):
        part = tks[i:i + 60]
        for tr in range(3):
            try:
                d = yf.download(part, start=start, auto_adjust=True, progress=False, threads=True)["Close"]
                if isinstance(d, pd.Series):
                    d = d.to_frame(part[0])
                for t in part:
                    if t in d.columns and d[t].notna().sum() > 60:
                        out[t] = d[t].dropna()
                break
            except Exception as e:
                print("retry", i, tr, repr(e)[:100], flush=True); time.sleep(3)
    return out


def state(C, reg):
    """C = 종목 종가(지수 달력) · reg = 지수 종가"""
    o = {}
    m50 = reg.rolling(50, min_periods=40).mean(); m200 = reg.rolling(200, min_periods=150).mean()
    c, a, b = float(reg.iloc[-1]), float(m50.iloc[-1]), float(m200.iloc[-1])
    if not (c == c and a == a and b == b):
        return None
    o.update({"asof": str(reg.index[-1].date()), "close": round(c, 2), "m50": round(a, 2), "m200": round(b, 2),
              "cur": "m2" if (c > b and c > a) else "m1" if c > b else "m4" if c > a else "m5"})
    if C is not None and C.shape[1] >= 40:
        ch = C.diff(); adv = (ch > 0).sum(axis=1); dec = (ch < 0).sum(axis=1); live = C.notna().sum(axis=1)
        ema = (adv / (adv + dec)).where(live >= 40).ewm(span=10, adjust=False, min_periods=10).mean().values
        T = len(ema); z = []
        for t in range(10, T):
            if ema[t] == ema[t] and ema[t - 1] == ema[t - 1] and ema[t] > 0.615 and ema[t - 1] <= 0.615 and np.nanmin(ema[t - 10:t]) < 0.40:
                z.append(t)
        rec = [t for t in z if T - 1 - t <= 126]
        o["z6"] = bool(rec); o["zlast"] = str(C.index[rec[-1]].date()) if rec else None
        o["ema10"] = None if ema[-1] != ema[-1] else round(100 * float(ema[-1]), 1)
    return o


def coppock(reg, today):
    try:
        try:
            m = reg.resample("ME").last().dropna()
        except Exception:
            m = reg.resample("M").last().dropna()
        if len(m) < 27:
            return None
        roc = (m / m.shift(14) - 1) + (m / m.shift(11) - 1); w = np.arange(1, 11)
        cop = (roc.rolling(10).apply(lambda x: float(np.dot(x, w) / w.sum()), raw=True) * 100).dropna()
        part = (m.index[-1].year, m.index[-1].month) == (today.year, today.month)      # 마지막 줄이 아직 안 끝난 이번 달
        done = cop.iloc[:-1] if part else cop
        if len(done) < 3:
            return None
        sig = [done.index[i] for i in range(2, len(done)) if done.iloc[i] < 0 and done.iloc[i] > done.iloc[i - 1] and done.iloc[i - 1] <= done.iloc[i - 2]]
        last = None
        if sig:
            d = reg.index[reg.index <= sig[-1]]
            last = str(d[-1].date()) if len(d) else str(sig[-1].date())
        pv, ppv = float(done.iloc[-1]), float(done.iloc[-2]); cv = float(cop.iloc[-1]) if part else None
        o = {"pv": round(pv, 1), "ppv": round(ppv, 1), "cv": (None if cv is None else round(cv, 1)), "pm": str(done.index[-1].date())[:7], "last": last,
             "sig6": bool(last and (today - dt.date.fromisoformat(last)).days <= 190), "soon": bool(cv is not None and cv < 0 and cv > pv and pv <= ppv)}
        return o
    except Exception as e:
        print("코폭 실패", repr(e)[:120]); return None


def main():
    today = dt.datetime.now(KST).date()
    start = (dt.datetime.now(KST) - dt.timedelta(days=560)).strftime("%Y-%m-%d"); start_ix = (dt.datetime.now(KST) - dt.timedelta(days=1400)).strftime("%Y-%m-%d")
    R = {"at": dt.datetime.now(KST).strftime("%Y-%m-%d %H:%M"), "mk": {}}
    for key, (name, tks, idx_of, reg) in U.MK.items():
        try:
            px = closes([reg] + tks, start)
            if reg not in px:
                print(key, "지수 못 받음", flush=True); continue
            r = px[reg]; r.index = pd.to_datetime(r.index).tz_localize(None) if getattr(r.index, "tz", None) is not None else pd.to_datetime(r.index)
            have = [t for t in tks if t in px]
            C = None
            if len(have) >= 0.6 * len(tks):
                fr = {}
                for t in have:
                    s = px[t]; s.index = pd.to_datetime(s.index).tz_localize(None) if getattr(s.index, "tz", None) is not None else pd.to_datetime(s.index)
                    fr[t] = s[~s.index.duplicated()].reindex(r.index)
                C = pd.DataFrame(fr, index=r.index)
            o = state(C, r)
            if o:
                try:
                    lg = closes([reg], start_ix).get(reg)
                    if lg is not None:
                        lg.index = pd.to_datetime(lg.index).tz_localize(None) if getattr(lg.index, "tz", None) is not None else pd.to_datetime(lg.index)
                        cp = coppock(lg, today)
                        if cp:
                            o["cop"] = cp
                except Exception as e:
                    print(key, "코폭 건너뜀", repr(e)[:120])
                o["n"] = len(have); R["mk"][key] = o
            print(key, o, flush=True)
        except Exception as e:
            print(key, "실패", repr(e)[:200], flush=True)
    if not R["mk"]:
        print("한 시장도 못 만듦 — 파일 그대로"); return
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(R, open(OUT, "w"), ensure_ascii=False, separators=(",", ":"))
    print("저장", OUT, list(R["mk"]))


if __name__ == "__main__":
    main()
