"""📈 12/22 사용자 「추세 추종 매매의 관점에서 각 시장의 가장 강한 업종과 가장 강한 종목들의 선정이 아주 중요」 — 추세 추종식 고르기 검증
지금 앱: ② 업종 = 20일 등락 센 순(한국은 5일 + · 미국은 50일선 위) · ③ 종목 = 그 안에서 20일 많이 오른 순.
묻는 것 ①(업종): 20일만 보는 지금 순서 vs 석 달·여섯 달까지 같이 본 「추세」(1·3·6개월 모두 지수보다 셈) — 고른 업종 종목 전체의 20·60거래일 뒤 지수 대비.
         업종 상태(추세·새 추세·반등·눌림·약함)마다 그 뒤 성적 — 「한 달만 오른 반등」과 「석 달·여섯 달째 오르는 추세」가 정말 다른가.
묻는 것 ②(종목): 센 업종 안에서 20일 많이 오른 순 vs 정배열(값 > 50일선 > 200일선) · 정배열 + 1년 고점 10% 안 · + 50일선에서 20% 넘게 달아난 것 빼기 · 여섯 달 순 · 12-1 모멘텀.
묻는 것 ③(파는 법): 60거래일 들고 가기 vs 50일선 아래 종가면 팖(추세 추종식 손절).
그날 종가 판단 → 다음 날 종가 삼 · 비용 0.3% · 5거래일마다 · bear = 지수 200일선 아래(지금과 비슷) · reb = 그중 20일 + · 앞(~2015)·뒤(2016~).
미리 정한 합격선: bear 에서 지금 순서보다 20일 뒤 +0.5%p↑ · 앞·뒤 둘 다 + · 지수 이긴 비율 50%↑ · 100번↑ (60일 뒤 값은 참고).
한계: 종목·업종 목록이 오늘 기준(없어진 회사 빠짐) → 순서끼리 비교만. 결과: market/lab/k1222_trend.json · 앱 순서는 결과 보고 정함
"""
import json, os, sys, signal, time, datetime as dt
import numpy as np, pandas as pd


def _bye(*_):
    print("시간 초과 — 스스로 끝냄", flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1700)
except Exception:
    pass

US = {"ARKK":["PLTR","TSLA","SHOP","COIN","CRSP"],"SMH":["ARM","AMD","AVGO","NVDA","ASML","QCOM","LRCX","INTC","KLAC","TSM","MU","AMAT"],"SKYY":["ORCL","DDOG","NET","SNOW","MDB","NOW","GOOGL","AMZN","TEAM","MSFT","HUBS","CRM"],"CIBR":["NET","OKTA","PANW","CRWD","ZS","FTNT","S","TENB","CHKP","QLYS"],"NLR":["CEG","OKLO","SMR","VST","BWXT","CCJ"],"XLK":["ORCL","AMD","AVGO","CSCO","NVDA","MSFT","AAPL","CRM"],"IGV":["ORCL","DDOG","PLTR","SNOW","APP","NOW","MSFT","INTU","WDAY","ADBE","ADSK","CRM"],"IGM":["NVDA","GOOGL","AMZN","META","MSFT","AAPL","NFLX"],"TAN":["RUN","SEDG","NXT","ENPH","FSLR"],"URA":["DNN","UEC","CCJ","NXE"],"BOTZ":["NVDA","TER","SYM","ISRG","ROK"],"GRID":["GEV","VRT","PWR","ETN","HUBB"],"XLU":["CEG","VST","NEE","SO","DUK"],"XLC":["GOOGL","TMUS","META","NFLX","DIS"],"XME":["CLF","NUE","STLD","AA","FCX"],"LIT":["TSLA","ALB","SQM"],"XLE":["SLB","XOM","COP","CVX","EOG"],"XLY":["TSLA","AMZN","MCD","BKNG","HD","NKE"],"XOP":["XOM","COP","EOG","OXY","DVN"],"XLRE":["EQIX","AMT","PLD","WELL","O"],"PAVE":["PWR","ETN","URI","MLM","VMC"],"XLI":["CAT","ETN","HON","UBER","GE","RTX"],"XBI":["MRNA","ALNY","VRTX","INSM","REGN","SRPT"],"IAI":["HOOD","IBKR","GS","MS","SCHW","CME"],"XLF":["GS","BRK-B","BAC","JPM","V","MA"],"IHI":["ISRG","BSX","MDT","ABT","EW","SYK"],"COPX":["FCX","SCCO","TECK"],"ITA":["LHX","GD","NOC","LMT","GE","RTX","BA"],"XLP":["PEP","PG","COST","KO","WMT"],"XRT":["AMZN","TGT","ANF","COST","WMT"],"XLV":["ISRG","UNH","JNJ","ABBV","MRK","LLY"],"KBE":["WFC","BAC","C","PNC","JPM","USB"],"IBIT":["RIOT","HOOD","MARA","MSTR","COIN"],"XLB":["NUE","FCX","NEM","LIN","SHW"],"IYT":["FDX","UPS","ODFL","UBER","UNP","DAL"],"KRE":["HBAN","FITB","CFG","ZION","RF","KEY"],"GDX":["WPM","FNV","NEM","AEM","GOLD"],"JETS":["LUV","AAL","DAL","UAL"],"ITB":["TOL","PHM","NVR","DHI","LEN"]}
KR = {"전자부품·하드웨어":["005930.KS","009150.KS","066570.KS","003550.KS","011070.KS","000500.KS","007660.KS","353200.KS","108490.KQ","034220.KS","010170.KQ","178320.KQ","007810.KS","204270.KQ","140860.KQ","032500.KQ"],"반도체":["000660.KS","042700.KS","222800.KQ","058470.KQ","039030.KQ","240810.KQ","403870.KQ","000990.KS","319660.KQ","281820.KS","098460.KQ","440110.KQ","036540.KQ","232140.KQ","089030.KQ","420770.KQ","356860.KQ","089970.KQ"],"증권·자산운용·카드":["402340.KS","006800.KS","005940.KS","071050.KS","016360.KS","039490.KS","029780.KS","010060.KS","001720.KS","023590.KS","415640.KS","030190.KS","003540.KS"],"2차전지":["373220.KS","006400.KS","003670.KS","247540.KQ","086520.KQ","066970.KS","020150.KS","450080.KS","078600.KQ","005070.KS","121600.KQ"],"바이오":["207940.KS","068270.KS","196170.KQ","326030.KS","310210.KQ","298380.KQ","302440.KS","226950.KQ","141080.KQ","145020.KQ","214450.KQ","347850.KQ","950260.KQ","096530.KQ","476830.KQ","456160.KQ","115180.KQ"],"자동차·부품":["005380.KS","000270.KS","012330.KS","161390.KS","018880.KS","007340.KS","005850.KS","000240.KS","204320.KS","073240.KS","011210.KS","160190.KQ"],"보험":["032830.KS","000810.KS","005830.KS","001450.KS","088350.KS","085620.KS","031210.KS","003690.KS"],"은행":["105560.KS","055550.KS","086790.KS","316140.KS","024110.KS","323410.KS","175330.KS","138930.KS","139130.KS","279570.KS"],"건설·건자재":["028260.KS","028050.KS","000720.KS","047040.KS","028300.KQ","052690.KS","006360.KS","375500.KS","294870.KS","051600.KS","012630.KS","300720.KS","097230.KS"],"산업 서비스·지주":["034730.KS","000150.KS","047050.KS","078930.KS","000880.KS","001040.KS","012750.KS","004800.KS","489790.KS","089860.KS","001120.KS","001740.KS"],"기계·중장비":["034020.KS","277810.KQ","241560.KS","267270.KS","454910.KS","082740.KS","017800.KS","030530.KQ","112610.KS","323280.KQ","103140.KS","071970.KS","056190.KQ"],"방산·항공우주":["012450.KS","329180.KS","009540.KS","042660.KS","010140.KS","272210.KS","047810.KS","443060.KS","079550.KS","439260.KS"],"인터넷·게임":["035420.KS","035720.KS","259960.KS","036570.KS","251270.KS","181710.KS","263750.KQ","462870.KS","192080.KS","293490.KQ"],"전력장비":["010120.KS","298040.KS","267260.KS","006260.KS","062040.KS","001440.KS","103590.KS","437730.KQ","336260.KS","229640.KS"],"소프트웨어·IT서비스":["018260.KS","307950.KS","064400.KS","377300.KS","022100.KS","053800.KQ"],"철강·비철금속":["005490.KS","010130.KS","004020.KS","001430.KS"],"운송·물류":["011200.KS","086280.KS","003490.KS","064350.KS","028670.KS","020560.KS","000120.KS"],"화학·소재":["051910.KS","002380.KS","011790.KS","011780.KS","011170.KS","014680.KS","357780.KQ","005290.KQ","120110.KS","003240.KS","093370.KS"],"음식료·생활용품":["033780.KS","278470.KS","003230.KS","090430.KS","271560.KS","192820.KS","051900.KS","161890.KS","097950.KS","026960.KS","004990.KS","002790.KS","004370.KS","005440.KS","257720.KQ","483650.KS","006040.KS","001800.KS","003380.KQ","280360.KS","241710.KQ","007310.KS","000080.KS"],"에너지(석유·가스)":["096770.KS","267250.KS","010950.KS","018670.KS","006120.KS"],"통신":["017670.KS","030200.KS","032640.KS"],"미디어·엔터":["352820.KS","041510.KQ","030000.KS","035900.KQ","035760.KQ"],"기타":["036930.KQ","000250.KQ","088980.KS","031980.KQ","457190.KS","095340.KQ","058610.KQ","218410.KQ","087010.KQ","319400.KQ","140410.KQ","131290.KQ","064760.KQ","095610.KQ","080220.KQ","084370.KQ","237690.KQ","067310.KQ","214370.KQ","032820.KQ","043260.KQ","131970.KQ","007390.KQ","083650.KQ","039200.KQ","060370.KQ","086450.KQ","100790.KQ","082920.KQ","099320.KQ"],"유통·온라인·생활":["021240.KS","004170.KS","282330.KS","023530.KS","139480.KS","007070.KS","069960.KS","008770.KS","065350.KQ"],"제약":["128940.KS","000100.KS","009420.KS","068760.KQ","006280.KS","195940.KQ","069620.KS"],"의료기기·서비스":["008930.KS","214150.KQ","328130.KQ","347700.KQ","290650.KQ","491000.KQ"],"의류·명품":["111770.KS","383220.KS","009970.KS","298020.KS"]}

def dl(tks, start):
    import yfinance as yf
    out = {}
    tks = list(dict.fromkeys(tks))
    for i in range(0, len(tks), 40):
        part = tks[i:i + 40]
        for tr in range(3):
            try:
                d = yf.download(part, start=start, auto_adjust=True, progress=False, threads=True)
                c = d["Close"] if "Close" in d else None
                if c is None:
                    raise RuntimeError("no close")
                if isinstance(c, pd.Series):
                    c = c.to_frame(part[0])
                for t in part:
                    if t in c.columns and c[t].notna().sum() > 150:
                        out[t] = c[t].dropna()
                break
            except Exception as e:
                print("retry", i, tr, repr(e)[:120], flush=True); time.sleep(4)
        print("받음", min(i + 40, len(tks)), "/", len(tks), "→", len(out), flush=True)
    return out


def frame(px, cal):
    C = pd.DataFrame({t: s for t, s in px.items()})
    C.index = pd.to_datetime(C.index).tz_localize(None) if getattr(C.index, "tz", None) is not None else pd.to_datetime(C.index)
    C = C[~C.index.duplicated()].sort_index().reindex(cal).ffill(limit=3)
    return C[C > 0]


FEE = 0.003
SPLIT = "2016-01-01"
STEP = 5
HS = (20, 60)
OUT = "market/lab/k1222_trend.json"

SMODE = {"now": "지금(20일 센 순 3곳)", "s60": "석 달 센 순", "s120": "여섯 달 센 순", "blend": "1·3·6개월 지수 대비 순위 평균",
         "tr": "추세·새 추세 업종만(1·3개월 모두 지수보다 셈) · 순위 평균 순", "trb": "tr + 종목 절반 넘게 50일선 위", "all": "업종 고르지 않고 전부"}
KMODE = {"now": "지금(20일 많이 오른 순)", "al": "정배열(값>50일선>200일선) · 20일 순", "alhi": "정배열 + 1년 고점 10% 안 · 석 달 순",
         "alhi_ne": "alhi + 50일선에서 20% 넘게 달아난 것 빼기", "hi5": "1년 고점 5% 안 · 20일 순", "r126": "여섯 달 많이 오른 순",
         "m121": "12-1 모멘텀(1년 등락 − 최근 한 달) 순", "blend": "20일·석 달·여섯 달 순위 평균", "grp": "센 업종 종목 전부"}
STATE = {"T": "추세(1·3·6개월 모두 지수보다 셈)", "N": "새 추세(1·3개월 셈 · 6개월은 아직)", "B": "반등(한 달만 셈)", "P": "눌림(석 달 오름 · 3·6개월 지수보다 세지만 한 달 쉼)", "W": "약함"}


def feats(C):
    F = {}
    for k, n in (("r5", 5), ("r20", 20), ("r21", 21), ("r63", 63), ("r126", 126), ("r250", 250)):
        F[k] = C / C.shift(n) - 1
    F["ma50"] = C.rolling(50, min_periods=40).mean()
    F["ma200"] = C.rolling(200, min_periods=150).mean()
    F["hi"] = C.rolling(252, min_periods=120).max()
    F["age"] = C.notna().cumsum()
    return F


def st(a):
    a = np.array(a, float)
    if len(a) == 0:
        return {"n": 0}
    b = a[::4]
    t = float(b.mean() / (b.std(ddof=1) / np.sqrt(len(b)))) if len(b) > 5 and b.std(ddof=1) > 0 else None
    return {"n": int(len(a)), "ex": round(100 * float(a.mean()), 2), "med": round(100 * float(np.median(a)), 2), "win": round(100 * float((a > 0).mean())),
            "bad10": round(100 * float(np.percentile(a, 10)), 1), "t": None if t is None else round(t, 2)}


def cuts(rows, key):
    f = lambda c: [r[key] for r in rows if c(r) and r.get(key) is not None]
    return {"all": st(f(lambda r: True)), "bear": st(f(lambda r: r["bear"])), "reb": st(f(lambda r: r["bear"] and r["reb"])),
            "bear_a": st(f(lambda r: r["bear"] and r["d"] < SPLIT)), "bear_b": st(f(lambda r: r["bear"] and r["d"] >= SPLIT)), "bull": st(f(lambda r: not r["bear"]))}


def vs(res, base, key):
    bd = {r["d"]: r for r in res[base]}
    out = {}
    for m, rows in res.items():
        if m == base:
            continue
        pr = [(r[key] - bd[r["d"]][key], r) for r in rows if r["d"] in bd and r.get(key) is not None and bd[r["d"]].get(key) is not None]
        def one(c):
            x = np.array([p for p, r in pr if c(r)], float)
            return None if len(x) < 10 else {"n": int(len(x)), "diff": round(100 * float(x.mean()), 2), "better": round(100 * float((x > 0).mean()))}
        out[m] = {"bear": one(lambda r: r["bear"]), "bear_a": one(lambda r: r["bear"] and r["d"] < SPLIT), "bear_b": one(lambda r: r["bear"] and r["d"] >= SPLIT),
                  "reb": one(lambda r: r["bear"] and r["reb"]), "bull": one(lambda r: not r["bear"]), "all": one(lambda r: True)}
    return out


def passed(v, modes_bear):
    ps = {}
    for m, o in v.items():
        b, A, B = o["bear"], o["bear_a"], o["bear_b"]; mm = modes_bear.get(m) or {}
        ps[m] = bool(b and A and B and b["diff"] > 0.5 and A["diff"] > 0 and B["diff"] > 0 and mm.get("win", 0) >= 50 and b["n"] >= 100)
    return ps


def run(tag, GR, idx_of, reg_idx, start, need_r5, need_a50, NS=3, N=3):
    tks = sorted({t for v in GR.values() for t in v})
    idxs = sorted(set(idx_of(t) for t in tks) | {reg_idx})
    px = dl(tks + idxs, start)
    if reg_idx not in px:
        return {"err": "지수 자료 없음"}
    cal = pd.to_datetime(px[reg_idx].index)
    cal = cal.tz_localize(None) if getattr(cal, "tz", None) is not None else cal
    C = frame({t: px[t] for t in tks if t in px}, cal); I = frame({t: px[t] for t in idxs if t in px}, cal)
    F = feats(C); FI = feats(I)
    ri = I[reg_idx]; ma200i = ri.rolling(200, min_periods=150).mean().values; riv = ri.values
    have = set(C.columns)
    gr = {g: [t for t in v if t in have] for g, v in GR.items()}
    gr = {g: v for g, v in gr.items() if len(v) >= 3}
    a = {k: v.values for k, v in F.items()}; col = {t: j for j, t in enumerate(C.columns)}
    Cv = C.values; Iv = I.values; icol = {t: j for j, t in enumerate(I.columns)}
    fi = {k: v.values for k, v in FI.items()}; rj = icol[reg_idx]
    T = len(cal); HM = max(HS)
    sres = {m: [] for m in SMODE}; stres = {s: [] for s in STATE}
    kres = {b: {m: [] for m in KMODE} for b in ("now", "tr")}; exitres = []
    last = None

    def fwd(j, ij, t, h):
        p0 = Cv[t + 1, j]; p1 = Cv[t + 1 + h, j]; i0 = Iv[t + 1, ij]; i1 = Iv[t + 1 + h, ij]
        if not (p0 > 0 and p1 > 0 and i0 > 0 and i1 > 0):
            return None
        raw = p1 / p0 - 1 - FEE
        return None if abs(raw) > 4 else raw - (i1 / i0 - 1)

    def fwd_stop(j, ij, t, h):
        """다음 날 종가 삼 → 종가가 50일선 아래면 그 다음 날 종가에 팖(늦어도 h일) · 판 뒤엔 현금(지수 대비는 같은 h일 지수와 견줌)"""
        p0 = Cv[t + 1, j]; i0 = Iv[t + 1, ij]; i1 = Iv[t + 1 + h, ij]
        if not (p0 > 0 and i0 > 0 and i1 > 0):
            return None
        out = t + 1 + h
        for u in range(t + 2, t + 1 + h):
            c = Cv[u, j]; m = a["ma50"][u, j]
            if c > 0 and m > 0 and c < m:
                out = u + 1; break
        p1 = Cv[out, j]
        if not p1 > 0:
            return None
        raw = p1 / p0 - 1 - FEE
        return None if abs(raw) > 4 else raw - (i1 / i0 - 1)

    for t in range(280, T - HM - 3, STEP):
        if np.isnan(ma200i[t]):
            continue
        base = {"d": str(cal[t].date()), "bear": bool(riv[t] < ma200i[t]), "reb": bool(riv[t] / riv[t - 20] - 1 > 0)}
        x1, x3, x6 = fi["r21"][t, rj], fi["r63"][t, rj], fi["r126"][t, rj]
        if np.isnan(x1) or np.isnan(x3) or np.isnan(x6):
            continue
        G = {}
        for g, v in gr.items():
            j = [col[x] for x in v]
            ok = ~np.isnan(a["r126"][t, j]) & (a["age"][t, j] >= 260)
            if ok.sum() < 3:
                continue
            jj = [q for q, o in zip(j, ok) if o]
            m1 = float(np.nanmedian(a["r21"][t, jj])); m3 = float(np.nanmedian(a["r63"][t, jj])); m6 = float(np.nanmedian(a["r126"][t, jj]))
            m20 = float(np.nanmedian(a["r20"][t, jj])); m5 = float(np.nanmedian(a["r5"][t, jj]))
            e50 = Cv[t, jj] / a["ma50"][t, jj] - 1
            b50 = float(np.nanmean(e50 > 0)); ga = float(np.nanmedian(e50))
            e1, e3, e6 = m1 - x1, m3 - x3, m6 - x6
            if e1 > 0 and e3 > 0 and m1 > 0 and m3 > 0:
                s = "T" if e6 > 0 else "N"
            elif e1 > 0 and m1 > 0:
                s = "B"
            elif e3 > 0 and e6 > 0 and m3 > 0:
                s = "P"
            else:
                s = "W"
            fw = {}
            for h in HS:
                xs = [fwd(q, icol.get(idx_of(C.columns[q])), t, h) for q in jj if icol.get(idx_of(C.columns[q])) is not None]
                xs = [x for x in xs if x is not None]
                fw[h] = float(np.mean(xs)) if len(xs) >= 3 else None
            G[g] = {"m20": m20, "m5": m5, "ga": ga, "m3": m3, "m6": m6, "e1": e1, "e3": e3, "e6": e6, "b50": b50, "s": s, "fw": fw, "jj": jj}
        if len(G) < 6:
            continue
        for g, o in G.items():
            r = dict(base); r["e20"] = o["fw"][20]; r["e60"] = o["fw"][60]; stres[o["s"]].append(r)
        names = list(G)
        def rk(key):
            o = sorted(names, key=lambda g: -G[g][key]); return {g: i for i, g in enumerate(o)}
        R1, R3, R6 = rk("e1"), rk("e3"), rk("e6")
        for g in names:
            G[g]["bl"] = (R1[g] + R3[g] + R6[g]) / 3
        nowc = [g for g in names if (not need_r5 or G[g]["m5"] > 0) and (not need_a50 or G[g]["ga"] > 0)]
        sel = {"now": sorted(nowc, key=lambda g: -G[g]["m20"])[:NS], "s60": sorted(names, key=lambda g: -G[g]["m3"])[:NS],
               "s120": sorted(names, key=lambda g: -G[g]["m6"])[:NS], "blend": sorted(names, key=lambda g: G[g]["bl"])[:NS],
               "tr": sorted([g for g in names if G[g]["s"] in "TN"], key=lambda g: G[g]["bl"])[:NS],
               "trb": sorted([g for g in names if G[g]["s"] in "TN" and G[g]["b50"] > 0.5], key=lambda g: G[g]["bl"])[:NS], "all": names}
        for m, gs in sel.items():
            if not gs:
                continue
            r = dict(base)
            for h in HS:
                xs = [G[g]["fw"][h] for g in gs if G[g]["fw"][h] is not None]
                r["e%d" % h] = float(np.mean(xs)) if xs else None
            sres[m].append(r)
        # 종목 — 센 업종(지금 방식 6곳 / 추세 방식 6곳) 안에서
        for bk, gs in (("now", sorted(nowc, key=lambda g: -G[g]["m20"])[:6]), ("tr", sorted([g for g in names if G[g]["s"] in "TN"], key=lambda g: G[g]["bl"])[:6])):
            cand = {}
            for g in gs:
                for q in G[g]["jj"]:
                    x = C.columns[q]; ij = icol.get(idx_of(x))
                    if ij is None or x in cand:
                        continue
                    f20 = fwd(q, ij, t, 20); f60 = fwd(q, ij, t, 60)
                    if f20 is None:
                        continue
                    c = Cv[t, q]; m50 = a["ma50"][t, q]; m200 = a["ma200"][t, q]
                    cand[x] = {"q": q, "ij": ij, "r20": a["r20"][t, q], "x20": fi["r20"][t, ij], "r63": a["r63"][t, q], "r126": a["r126"][t, q], "r250": a["r250"][t, q], "r21": a["r21"][t, q],
                               "al": bool(c > m50 > m200), "hd": c / a["hi"][t, q] - 1, "ext": c / m50 - 1 if m50 > 0 else np.nan, "e20": f20, "e60": f60}
            if not cand:
                continue
            L = list(cand.values())
            up = sorted([v for v in L if v["r20"] > 0 and v["r20"] > v["x20"]], key=lambda v: -v["r20"])
            def rks(key):
                o = sorted(L, key=lambda v: -(v[key] if not np.isnan(v[key]) else -9)); return {id(v): i for i, v in enumerate(o)}
            A, B, D = rks("r20"), rks("r63"), rks("r126")
            alhi = sorted([v for v in L if v["al"] and v["hd"] >= -0.10], key=lambda v: -v["r63"])
            pk = {"now": up[:N], "al": [v for v in up if v["al"]][:N], "alhi": alhi[:N], "alhi_ne": [v for v in alhi if v["ext"] <= 0.20][:N],
                  "hi5": [v for v in up if v["hd"] >= -0.05][:N], "r126": sorted(L, key=lambda v: -(v["r126"] if not np.isnan(v["r126"]) else -9))[:N],
                  "m121": sorted([v for v in L if not np.isnan(v["r250"])], key=lambda v: -((1 + v["r250"]) / (1 + v["r21"]) - 1))[:N],
                  "blend": sorted(L, key=lambda v: A[id(v)] + B[id(v)] + D[id(v)])[:N], "grp": L}
            for m, ps in pk.items():
                if not ps:
                    continue
                r = dict(base); r["e20"] = float(np.mean([v["e20"] for v in ps])); x60 = [v["e60"] for v in ps if v["e60"] is not None]
                r["e60"] = float(np.mean(x60)) if x60 else None
                kres[bk][m].append(r)
            if bk == "tr" and alhi[:N]:
                hold = [fwd(v["q"], v["ij"], t, 60) for v in alhi[:N]]; stop = [fwd_stop(v["q"], v["ij"], t, 60) for v in alhi[:N]]
                hold = [x for x in hold if x is not None]; stop = [x for x in stop if x is not None]
                if hold and stop:
                    r = dict(base); r["hold"] = float(np.mean(hold)); r["stop"] = float(np.mean(stop)); exitres.append(r)
        last = {"d": base["d"], "state": {g: G[g]["s"] for g in names}, "now": sel["now"], "tr": sel["tr"], "blend": sel["blend"]}
    out = {"n_stock": int(C.shape[1]), "n_group": len(gr), "first": str(cal[280].date()), "last": str(cal[-1].date()), "last_form": last}
    out["state"] = {s: {"e20": cuts(stres[s], "e20"), "e60": cuts(stres[s], "e60")} for s in STATE}
    out["sector"] = {m: {"e20": cuts(sres[m], "e20"), "e60": cuts(sres[m], "e60")} for m in SMODE}
    v20 = vs(sres, "now", "e20"); out["sector_vs_now"] = {"e20": v20, "e60": vs(sres, "now", "e60")}
    out["sector_pass"] = passed(v20, {m: out["sector"][m]["e20"]["bear"] for m in SMODE})
    out["stock"] = {}
    for bk in kres:
        o = {m: {"e20": cuts(kres[bk][m], "e20"), "e60": cuts(kres[bk][m], "e60")} for m in KMODE}
        k20 = vs(kres[bk], "now", "e20")
        out["stock"][bk] = {"modes": o, "vs_now": {"e20": k20, "e60": vs(kres[bk], "now", "e60")}, "pass": passed(k20, {m: o[m]["e20"]["bear"] for m in KMODE})}
    out["exit60"] = {"hold": cuts(exitres, "hold"), "stop50": cuts(exitres, "stop")}
    return out


def main():
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"),
         "why": "📈 추세 추종식 업종·종목 고르기 검증(사용자 12/22 「추세 추종 매매의 관점에서 가장 강한 업종·종목 선정이 아주 중요」)",
         "how": "그날 종가 판단 · 다음 날 종가 삼 · 20·60거래일 뒤 · 비용 0.3% · 5거래일마다 · 값 = 지수 대비 · bear = 지수 200일선 아래 · reb = 그중 20일 + · a ~2015 / b 2016~ · 업종 등락 = 종목 가운데값",
         "names": {"state": STATE, "sector": SMODE, "stock": KMODE, "stock_base": {"now": "지금 방식 센 업종 6곳 안에서", "tr": "추세·새 추세 업종 6곳 안에서"}},
         "pass_rule": "bear 에서 지금 순서보다 20일 뒤 +0.5%p↑ · 앞·뒤 둘 다 + · 지수 이긴 비율 50%↑ · 100번↑",
         "note": "종목·업종 목록이 오늘 기준(없어진 회사 빠짐) — 순서끼리 비교만 믿을 것 · 매수 추천 아님"}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    for tag, fn in (("us", lambda: run("us", US, lambda t: "^GSPC", "^GSPC", "2004-01-01", False, True)),
                    ("kr", lambda: run("kr", KR, lambda t: "^KQ11" if t.endswith(".KQ") else "^KS11", "^KS11", "2004-01-01", True, False))):
        try:
            R[tag] = fn()
        except Exception as e:
            import traceback; traceback.print_exc()
            R[tag] = {"err": repr(e)[:300]}
        json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1); print(tag, "끝", flush=True)
    for tag in ("us", "kr"):
        o = R.get(tag) or {}
        for s, v in (o.get("state") or {}).items():
            print(tag, "상태", s, v["e20"].get("all"), v["e60"].get("all"), "| bear", v["e20"].get("bear"), v["e60"].get("bear"))
        for m, v in (o.get("sector") or {}).items():
            print(tag, "업종", m, v["e20"].get("bear"), v["e60"].get("bear"), (o.get("sector_pass") or {}).get(m))
        for bk, b in (o.get("stock") or {}).items():
            for m, v in b["modes"].items():
                print(tag, "종목", bk, m, v["e20"].get("bear"), v["e60"].get("bear"), b["pass"].get(m))
        print(tag, "파는 법", o.get("exit60"))


if __name__ == "__main__":
    main()
