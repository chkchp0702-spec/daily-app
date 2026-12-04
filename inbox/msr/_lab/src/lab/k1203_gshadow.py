"""👻 공포 정점 통과(g1)·바닥 급반등(g8) 그림자 기록 (12/3 사용자 「세 개 다 하고」 · 앱·규칙·확률에는 쓰지 않음)
1차(k1203_sentdir)에서 2015 뒤에만 먹힌 두 칸을 13곳에 날마다 한 줄 적고, 20·60거래일 지난 줄은 올랐나·60일 저점 −3% 다시 깼나 채점.
급등 후 급락 장(1년 고점 전 2년 +60% 또는 1년 +40% · 지금 −25% 아래)인지도 같이 적어 그 장끼리만 따로 셈.
결과: market/lab/g_shadow.json · 매일 밤 k1130_shadow13 끝에서 함께 돎
"""
import json, os, datetime as dt
import numpy as np, pandas as pd

OUT = "market/lab/g_shadow.json"; HK = {"h20": 20, "h60": 60}
IDX = {"kospi": ["^KS11"], "kosdaq": ["^KQ11"], "nikkei": ["^N225"], "shanghai": ["000001.SS"], "shenzhen": ["399001.SZ"],
       "star50": ["000688.SS", "588000.SS"], "chinext": ["399006.SZ", "159915.SZ"], "hsi": ["^HSI"], "hscei": ["^HSCE"],
       "hstech": ["^HSTECH", "3033.HK"], "sox": ["^SOX"], "sp500": ["^GSPC"], "nasdaq": ["^NDX"]}


def _dl(tks, per="4y"):
    import yfinance as yf
    for tk in tks:
        try:
            d = yf.download(tk, period=per, auto_adjust=False, progress=False)
            c = d["Close"]
            if isinstance(c, pd.DataFrame): c = c.iloc[:, 0]
            c = c.dropna(); c = c[c > 0]
            c.index = pd.to_datetime(c.index).tz_localize(None) if getattr(c.index, "tz", None) is not None else pd.to_datetime(c.index)
            if len(c) > 300: return c
        except Exception:
            pass
    return None


def run():
    os.makedirs("market/lab", exist_ok=True)
    import shutil; shutil.rmtree("market/lab/_pylib", ignore_errors=True)   # 12/3 k1203_alike2 가 받아 둔 pykrx 꾸러미 치우기(앱 저장소로 복사되지 않게)
    try: S = json.load(open(OUT))
    except Exception: S = {"start": None, "rows": {}}
    v = _dl(["^VIX"], "1y")
    g1 = None
    if v is not None:
        g1 = int(v.rolling(60).max().iloc[-1] >= 30 and v.iloc[-1] <= 0.7 * v.rolling(60).max().iloc[-1])
    key = dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d"); today, PX = {}, {}
    for k, t in IDX.items():
        c = _dl(t)
        if c is None: continue
        PX[k] = c; lo60 = c.rolling(60).min(); hi = c.rolling(252).max()
        g8 = int(c.iloc[-1] / c.iloc[-10:].min() - 1 >= 0.10 and c.iloc[-10:].min() <= lo60.iloc[-1] * 1.01)
        ip = len(c) - 252 + int(np.argmax(c.iloc[-252:].values)); pk = c.iloc[ip]
        run2 = pk / c.iloc[ip - 504] - 1 if ip - 504 >= 0 else np.nan; run1 = pk / c.iloc[ip - 252] - 1 if ip - 252 >= 0 else np.nan
        alike = bool((run2 >= 0.6 or run1 >= 0.4) and c.iloc[-1] / hi.iloc[-1] - 1 <= -0.25)
        today[k] = {"d": str(c.index[-1].date()), "c": round(float(c.iloc[-1]), 2), "lo60": round(float(lo60.iloc[-1]), 2), "g1": g1, "g8": g8, "alike": alike}
    # 📅 12/4 외국인 돌아옴(k1 · 20%·5일) 그림자 — k1204_month 에서 18칸 모두 같은 방향이었으나 이웃 문턱 기준에 4칸 못 미쳐 앱엔 안 실음
    try:
        fl = pd.read_csv("market/kr_flow_hist.csv", parse_dates=["date"])
        for mk in ("kospi", "kosdaq"):
            f = fl[fl.mk == mk].set_index("date")["frg"].sort_index(); f20 = f.rolling(20).sum()
            q = f20.rolling(250, min_periods=120).apply(lambda a: (a[:-1] < a[-1]).mean(), raw=True)
            k1 = bool((q.iloc[-10:] <= 0.2).any() and f.iloc[-5:].sum() > 0)
            if mk in today: today[mk]["k1"] = int(k1); today[mk]["k1_d"] = str(f.index[-1].date())
    except Exception as e:
        print("k1 그림자 못 함", str(e)[:80])
    S["rows"][key] = today; S["start"] = S["start"] or key
    tally = {}
    for day, R in S["rows"].items():
        for k, r in R.items():
            c = PX.get(k)
            if c is None: continue
            pos = c.index.searchsorted(pd.Timestamp(r["d"]))
            for hk, h in HK.items():
                if pos + h >= len(c): continue
                up = bool(c.iloc[pos + h] > r["c"]); brk = bool(c.iloc[pos + 1:pos + h + 1].min() < r["lo60"] * 0.97)
                for g in ("g1", "g8", "k1"):
                    if r.get(g) is None: continue
                    if g == "k1" and hk != "h20": continue
                    for grp in ("all", "alike") if r.get("alike") else ("all",):
                        t = tally.setdefault("%s_%s_%s_%s" % (g, hk, grp, "on" if r[g] else "off"), [0, 0, 0]); t[0] += up; t[1] += brk; t[2] += 1
    S["tally"] = {k: {"up": v[0], "rebreak": v[1], "n": v[2]} for k, v in sorted(tally.items())}
    S["at"] = dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M")
    S["note"] = "2015 뒤에만 먹힌 칸의 그림자 기록 — 앱·규칙·확률에 쓰지 않음 · alike = 급등 후 급락 장"
    json.dump(S, open(OUT, "w"), ensure_ascii=False, indent=1)
    print("👻 g1·g8 그림자", key, "VIX g1", g1, {k: (r["g8"], r["alike"]) for k, r in today.items()})
    return S


if __name__ == "__main__":
    run()
