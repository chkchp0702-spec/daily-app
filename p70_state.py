"""🎯 12/24 「이 시장의 솔직한 확률」 — 지금 어느 조건인지(매일 · 돈·AI 안 씀) → archive/x/p70_state.json
앱(pb1207.js p70Html)이 archive/x/p70.json(과거 확률 · 서버 실험 요약)에서 「지금 장」에 맞는 칸을 고를 때 씀. 확률 숫자는 여기서 만들지 않는다.
시장 6곳(서버 실험과 같은 종목 목록 inbox/msr/_lab/src/lab/k1224_u.py · 같은 계산):
  cur  = 지수가 200일선·50일선 위(m2) / 200일선 위·50일선 아래(m1) / 200일선 아래·50일선 위(m4) / 둘 다 아래(m5)
  z6   = 폭 급반전(오른 종목 비율 10일 EMA 40%↓ → 10거래일 안 61.5%↑)이 최근 126거래일 안에 있었나 · zlast = 그 날짜
  cop  = 코폭 곡선(월 종가 · 14개월+11개월 등락의 10개월 가중평균): pv 지난달 말 값 · ppv 그 전달 · cv 이번 달 잠정 값 · last 마지막 신호(0 아래에서 위로 꺾인 달 말) · sig6 그 신호가 최근 190일 안
         soon = 이번 달이 이대로 끝나면 신호(cv < 0 · cv > pv · pv ≤ ppv)
  k2   = 🧺 강한 종목 묶음에 오늘 드는 종목(1/1 사용자 「여기서 강한 종목 묶음을 알려줘야지」) — 서버 실험 k1224_chain 의 k2 와 같은 식:
         종가 > 50일 평균 > 200일 평균(정배열) 이고 1년(252거래일) 고점에서 10% 안 · n = 개수 · of = 본 종목 수 · d = 종목 값이 있는 마지막 날 · l = [코드, 이름, 석 달 등락%, 고점까지 거리%] 석 달 등락 큰 순(60개까지)
지수를 못 받으면 그 시장은 뺀다(앱은 p70.json 의 기준일 값으로). 종목을 60% 못 받으면 z6·zlast 는 안 적는다. 한 시장도 못 만들면 파일을 안 바꾼다.
"""
import json, os, sys, time, glob, re, datetime as dt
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


def names(root="."):
    """종목 코드 → 이름 (앱 자료 파일에서 모음 · 한글 이름 우선 · 못 찾으면 없음)"""
    cs = sorted(glob.glob(root + "/archive/sector/*/compass.json"))[::-1]
    files = cs[:1] + cs[::7] + [root + "/archive/x/" + f for f in ("prob_sec.json", "cn_growth.json", "trend.json", "flow_kr.json", "live_kr.json", "live_us.json", "live_cn.json", "live_hk.json", "live_jp.json", "strong_jp.json", "strong_cn.json", "wcup.json", "bt40.json", "whale_holdings.json")] + [root + "/archive/mb/market/" + f for f in ("sectors.json", "peers.json", "kick_cands.json")]
    M = {}
    han = lambda x: bool(re.search("[가-힣]", x))
    def put(c, n):
        if not isinstance(c, str) or not isinstance(n, str) or not n.strip() or len(n) > 40 or n.strip() == c:
            return
        for k in ([c + ".KS", c + ".KQ"] if re.fullmatch(r"\d{6}", c) else [c]):
            old = M.get(k)
            if old is None or (han(n) and not han(old)):
                M[k] = n.strip()
    def walk(o):
        if isinstance(o, dict):
            c = next((o[k] for k in ("s", "t", "code", "tk", "c") if isinstance(o.get(k), str)), None)
            n = next((o[k] for k in ("n", "name", "nm") if isinstance(o.get(k), str)), None)
            if c and n:
                put(c, n)
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)
    for f in files:
        try:
            walk(json.load(open(f, encoding="utf-8")))
        except Exception:
            pass
    return M


def k2list(C, NM):
    """오늘 🧺 강한 종목 묶음에 드는 종목 — k1224_chain 의 k2(정배열 + 1년 고점 10% 안)와 같은 식"""
    try:
        # 🩹 1/1 미국: 지수는 12/31 줄이 있는데 종목 값이 아직 비어 「0개 중 0개」 → 종목 60%↑ 값이 있는 마지막 날까지만 봄(그 날짜를 d 로 적음)
        cnt = C.notna().sum(axis=1); full = cnt[cnt >= 0.6 * C.shape[1]]
        if not len(full):
            return None
        C = C.loc[:full.index[-1]]
        ma50 = C.rolling(50, min_periods=40).mean().iloc[-1]; ma200 = C.rolling(200, min_periods=150).mean().iloc[-1]
        hi = C.rolling(252, min_periods=120).max().iloc[-1]; c = C.iloc[-1]
        ok = (c > ma50) & (ma50 > ma200) & (c / hi - 1 >= -0.10)
        seen = c.notna() & ma200.notna() & hi.notna()
        r63 = (C.iloc[-1] / C.shift(63).iloc[-1] - 1) * 100
        L = []
        for t in C.columns:
            if bool(ok.get(t, False)) and bool(seen.get(t, False)):
                r = r63.get(t); d = (c[t] / hi[t] - 1) * 100
                L.append([t, NM.get(t, ""), (None if r != r else round(float(r), 1)), round(float(d), 1)])
        L.sort(key=lambda x: -(x[2] if x[2] is not None else -999))
        return {"n": len(L), "of": int(seen.sum()), "d": str(C.index[-1].date()), "l": L[:60]}
    except Exception as e:
        print("k2 실패", repr(e)[:120]); return None


def state(C, reg, NM=None):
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
        k2 = k2list(C, NM or {})
        if k2:
            o["k2"] = k2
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
    NM = names(os.path.dirname(os.path.abspath(__file__)))
    print("이름", len(NM), flush=True)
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
            o = state(C, r, NM)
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
            print(key, {k: (v if k != "k2" else {"n": v["n"], "of": v["of"], "앞": v["l"][:3]}) for k, v in (o or {}).items()}, flush=True)
        except Exception as e:
            print(key, "실패", repr(e)[:200], flush=True)
    if not R["mk"]:
        print("한 시장도 못 만듦 — 파일 그대로"); return
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(R, open(OUT, "w"), ensure_ascii=False, separators=(",", ":"))
    print("저장", OUT, list(R["mk"]))


if __name__ == "__main__":
    main()
