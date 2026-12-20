"""🎯 12/20 사용자 「저 종목 선정 진짜 잘 해야 한다 · 두뇌 풀 가동」 — 🔻 새 돈이면 ③ 종목을 「고르는 순서」 검증
지금 앱: 센 업종(20일 등락 위쪽) 안에서 20일 +·지수보다 센 종목을 「20일 많이 오른 순」으로 3개(미국) / 「외국인+기관 5일 순매수 큰 순」 3개(한국 · 수급은 과거 자료가 없어 여기선 못 봄 · 10년 검증 불합격은 이미 확인).
묻는 것: 같은 후보 안에서 순서만 바꾸면(업종당 1개 · 너무 달린 것 빼기 · 닷새 쉰 것 · 신고가 근처 · 석 달 힘 · 고르게 오른 것) 20거래일 뒤 지수 대비가 나아지나? 아예 「고르지 않고 후보 전부」보다 나은가?
지금과 비슷한 장만 따로: 지수가 200일선 아래(bear) · 그중 20일 등락 +(반등 중 = reb).
판단은 그날 종가 · 사는 건 다음 날 종가 · 20거래일 뒤 종가에 팜 · 비용 0.3% · 5거래일마다 · 앞(~2015)·뒤(2016~).
🇨🇳 「크는데 바닥권」: 매출 과거 자료가 없어 값 조건만 — 고점 −40%↓ + 50일선 위(지금) vs 「저점에서 이미 +60% 넘게 달린 것 빼기」 vs 「20일선도 위」.
미리 정한 합격선: bear 구간에서 지금 순서보다 평균 +0.5%p 넘게 낫고 · 앞·뒤 둘 다 낫고 · 지수 이긴 비율 50%↑ · 100번↑.
한계: 종목·업종 목록이 오늘 기준(없어진 회사 빠짐 · 업종 소속도 오늘 것) → 절대 수익은 실제보다 좋게 나옴. 순서끼리 비교만 믿을 것.
결과: market/lab/k1220_pickrank.json · 앱 규칙은 안 바꿈(결과 보고 정함)
"""
import json, os, sys, signal, time, datetime as dt
import numpy as np, pandas as pd


def _bye(*_):
    print("시간 초과 — 스스로 끝냄", flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1500)
except Exception:
    pass

US = {"ARKK":["PLTR","TSLA","SHOP","COIN","CRSP"],"SMH":["ARM","AMD","AVGO","NVDA","ASML","QCOM","LRCX","INTC","KLAC","TSM","MU","AMAT"],"SKYY":["ORCL","DDOG","NET","SNOW","MDB","NOW","GOOGL","AMZN","TEAM","MSFT","HUBS","CRM"],"CIBR":["NET","OKTA","PANW","CRWD","ZS","FTNT","S","TENB","CHKP","QLYS"],"NLR":["CEG","OKLO","SMR","VST","BWXT","CCJ"],"XLK":["ORCL","AMD","AVGO","CSCO","NVDA","MSFT","AAPL","CRM"],"IGV":["ORCL","DDOG","PLTR","SNOW","APP","NOW","MSFT","INTU","WDAY","ADBE","ADSK","CRM"],"IGM":["NVDA","GOOGL","AMZN","META","MSFT","AAPL","NFLX"],"TAN":["RUN","SEDG","NXT","ENPH","FSLR"],"URA":["DNN","UEC","CCJ","NXE"],"BOTZ":["NVDA","TER","SYM","ISRG","ROK"],"GRID":["GEV","VRT","PWR","ETN","HUBB"],"XLU":["CEG","VST","NEE","SO","DUK"],"XLC":["GOOGL","TMUS","META","NFLX","DIS"],"XME":["CLF","NUE","STLD","AA","FCX"],"LIT":["TSLA","ALB","SQM"],"XLE":["SLB","XOM","COP","CVX","EOG"],"XLY":["TSLA","AMZN","MCD","BKNG","HD","NKE"],"XOP":["XOM","COP","EOG","OXY","DVN"],"XLRE":["EQIX","AMT","PLD","WELL","O"],"PAVE":["PWR","ETN","URI","MLM","VMC"],"XLI":["CAT","ETN","HON","UBER","GE","RTX"],"XBI":["MRNA","ALNY","VRTX","INSM","REGN","SRPT"],"IAI":["HOOD","IBKR","GS","MS","SCHW","CME"],"XLF":["GS","BRK-B","BAC","JPM","V","MA"],"IHI":["ISRG","BSX","MDT","ABT","EW","SYK"],"COPX":["FCX","SCCO","TECK"],"ITA":["LHX","GD","NOC","LMT","GE","RTX","BA"],"XLP":["PEP","PG","COST","KO","WMT"],"XRT":["AMZN","TGT","ANF","COST","WMT"],"XLV":["ISRG","UNH","JNJ","ABBV","MRK","LLY"],"KBE":["WFC","BAC","C","PNC","JPM","USB"],"IBIT":["RIOT","HOOD","MARA","MSTR","COIN"],"XLB":["NUE","FCX","NEM","LIN","SHW"],"IYT":["FDX","UPS","ODFL","UBER","UNP","DAL"],"KRE":["HBAN","FITB","CFG","ZION","RF","KEY"],"GDX":["WPM","FNV","NEM","AEM","GOLD"],"JETS":["LUV","AAL","DAL","UAL"],"ITB":["TOL","PHM","NVR","DHI","LEN"]}
KR = {"전자부품·하드웨어":["005930.KS","009150.KS","066570.KS","003550.KS","011070.KS","000500.KS","007660.KS","353200.KS","108490.KQ","034220.KS","010170.KQ","178320.KQ","007810.KS","204270.KQ","140860.KQ","032500.KQ"],"반도체":["000660.KS","042700.KS","222800.KQ","058470.KQ","039030.KQ","240810.KQ","403870.KQ","000990.KS","319660.KQ","281820.KS","098460.KQ","440110.KQ","036540.KQ","232140.KQ","089030.KQ","420770.KQ","356860.KQ","089970.KQ"],"증권·자산운용·카드":["402340.KS","006800.KS","005940.KS","071050.KS","016360.KS","039490.KS","029780.KS","010060.KS","001720.KS","023590.KS","415640.KS","030190.KS","003540.KS"],"2차전지":["373220.KS","006400.KS","003670.KS","247540.KQ","086520.KQ","066970.KS","020150.KS","450080.KS","078600.KQ","005070.KS","121600.KQ"],"바이오":["207940.KS","068270.KS","196170.KQ","326030.KS","310210.KQ","298380.KQ","302440.KS","226950.KQ","141080.KQ","145020.KQ","214450.KQ","347850.KQ","950260.KQ","096530.KQ","476830.KQ","456160.KQ","115180.KQ"],"자동차·부품":["005380.KS","000270.KS","012330.KS","161390.KS","018880.KS","007340.KS","005850.KS","000240.KS","204320.KS","073240.KS","011210.KS","160190.KQ"],"보험":["032830.KS","000810.KS","005830.KS","001450.KS","088350.KS","085620.KS","031210.KS","003690.KS"],"은행":["105560.KS","055550.KS","086790.KS","316140.KS","024110.KS","323410.KS","175330.KS","138930.KS","139130.KS","279570.KS"],"건설·건자재":["028260.KS","028050.KS","000720.KS","047040.KS","028300.KQ","052690.KS","006360.KS","375500.KS","294870.KS","051600.KS","012630.KS","300720.KS","097230.KS"],"산업 서비스·지주":["034730.KS","000150.KS","047050.KS","078930.KS","000880.KS","001040.KS","012750.KS","004800.KS","489790.KS","089860.KS","001120.KS","001740.KS"],"기계·중장비":["034020.KS","277810.KQ","241560.KS","267270.KS","454910.KS","082740.KS","017800.KS","030530.KQ","112610.KS","323280.KQ","103140.KS","071970.KS","056190.KQ"],"방산·항공우주":["012450.KS","329180.KS","009540.KS","042660.KS","010140.KS","272210.KS","047810.KS","443060.KS","079550.KS","439260.KS"],"인터넷·게임":["035420.KS","035720.KS","259960.KS","036570.KS","251270.KS","181710.KS","263750.KQ","462870.KS","192080.KS","293490.KQ"],"전력장비":["010120.KS","298040.KS","267260.KS","006260.KS","062040.KS","001440.KS","103590.KS","437730.KQ","336260.KS","229640.KS"],"소프트웨어·IT서비스":["018260.KS","307950.KS","064400.KS","377300.KS","022100.KS","053800.KQ"],"철강·비철금속":["005490.KS","010130.KS","004020.KS","001430.KS"],"운송·물류":["011200.KS","086280.KS","003490.KS","064350.KS","028670.KS","020560.KS","000120.KS"],"화학·소재":["051910.KS","002380.KS","011790.KS","011780.KS","011170.KS","014680.KS","357780.KQ","005290.KQ","120110.KS","003240.KS","093370.KS"],"음식료·생활용품":["033780.KS","278470.KS","003230.KS","090430.KS","271560.KS","192820.KS","051900.KS","161890.KS","097950.KS","026960.KS","004990.KS","002790.KS","004370.KS","005440.KS","257720.KQ","483650.KS","006040.KS","001800.KS","003380.KQ","280360.KS","241710.KQ","007310.KS","000080.KS"],"에너지(석유·가스)":["096770.KS","267250.KS","010950.KS","018670.KS","006120.KS"],"통신":["017670.KS","030200.KS","032640.KS"],"미디어·엔터":["352820.KS","041510.KQ","030000.KS","035900.KQ","035760.KQ"],"기타":["036930.KQ","000250.KQ","088980.KS","031980.KQ","457190.KS","095340.KQ","058610.KQ","218410.KQ","087010.KQ","319400.KQ","140410.KQ","131290.KQ","064760.KQ","095610.KQ","080220.KQ","084370.KQ","237690.KQ","067310.KQ","214370.KQ","032820.KQ","043260.KQ","131970.KQ","007390.KQ","083650.KQ","039200.KQ","060370.KQ","086450.KQ","100790.KQ","082920.KQ","099320.KQ"],"유통·온라인·생활":["021240.KS","004170.KS","282330.KS","023530.KS","139480.KS","007070.KS","069960.KS","008770.KS","065350.KQ"],"제약":["128940.KS","000100.KS","009420.KS","068760.KQ","006280.KS","195940.KQ","069620.KS"],"의료기기·서비스":["008930.KS","214150.KQ","328130.KQ","347700.KQ","290650.KQ","491000.KQ"],"의류·명품":["111770.KS","383220.KS","009970.KS","298020.KS"]}
CN = ["2513.HK","0100.HK","600775.SS","0981.HK","9660.HK","688795.SS","300236.SZ","6082.HK","1879.HK","603986.SS","3308.HK","002636.SZ","601869.SS","6869.HK","002463.SZ","001389.SZ","1989.HK","600183.SS","002384.SZ","002975.SZ","002916.SZ","1888.HK","600105.SS","000657.SZ","002171.SZ","6809.HK","600176.SS","0522.HK","002436.SZ","002185.SZ","600498.SS","0148.HK","0068.HK","000021.SZ","2431.HK","000938.SZ","002245.SZ","002156.SZ","600330.SS","688802.SS","688256.SS","300373.SZ","600641.SS","600770.SS","002815.SZ","600410.SS","002913.SZ","002838.SZ","000810.SZ","603118.SS","0763.HK","002396.SZ","1347.HK","002254.SZ","002351.SZ","000158.SZ","002475.SZ","002938.SZ","600584.SS","600563.SS","603283.SS","002080.SZ","002444.SZ","000977.SZ","600171.SS","600460.SS","002338.SZ","002402.SZ","002429.SZ","002180.SZ","002123.SZ","002409.SZ","002371.SZ","002194.SZ","600667.SS","002886.SZ","002617.SZ","600446.SS","600941.SS","0941.HK","603005.SS","603888.SS","002241.SZ","603160.SS","603690.SS","002897.SZ","002049.SZ","002449.SZ","600703.SS","603626.SS","002456.SZ","603666.SS","600745.SS","603881.SS","688825.SS","688836.SS","300327.SZ"]
FEE = 0.003
SPLIT = "2016-01-01"
H = 20
STEP = 5
OUT = "market/lab/k1220_pickrank.json"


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


def feats(C):
    F = {}
    F["r5"] = C / C.shift(5) - 1
    F["r20"] = C / C.shift(20) - 1
    F["r60"] = C / C.shift(60) - 1
    F["ma20"] = C.rolling(20, min_periods=15).mean()
    F["ma50"] = C.rolling(50, min_periods=40).mean()
    F["hi"] = C.rolling(252, min_periods=120).max()
    F["lo"] = C.rolling(252, min_periods=120).min()
    d = C / C.shift(1) - 1
    F["vol"] = d.rolling(20, min_periods=15).std() * np.sqrt(20)
    F["age"] = C.notna().cumsum()
    return F


def st(rows, key="ex"):
    if not rows:
        return {"n": 0}
    a = np.array([r[key] for r in rows], float)
    raw = np.array([r["raw"] for r in rows], float)
    b = a[::max(1, H // STEP)]
    t = float(b.mean() / (b.std(ddof=1) / np.sqrt(len(b)))) if len(b) > 5 and b.std(ddof=1) > 0 else None
    return {"n": int(len(a)), "ex": round(100 * float(a.mean()), 2), "ex_med": round(100 * float(np.median(a)), 2),
            "win": round(100 * float((a > 0).mean())), "raw": round(100 * float(raw.mean()), 2),
            "up": round(100 * float((raw > 0).mean())), "bad10": round(100 * float(np.percentile(a, 10)), 1),
            "t": None if t is None else round(t, 2)}


def cut(rows):
    f = lambda c: [r for r in rows if c(r)]
    return {"all": st(rows), "bear": st(f(lambda r: r["bear"])), "reb": st(f(lambda r: r["bear"] and r["reb"])),
            "bear_a": st(f(lambda r: r["bear"] and r["d"] < SPLIT)), "bear_b": st(f(lambda r: r["bear"] and r["d"] >= SPLIT)),
            "bull": st(f(lambda r: not r["bear"]))}


MODES = {"now": "지금(20일 많이 오른 순)", "div": "업종당 1개", "cap": "20일 +30% 넘게 달린 것 빼기", "divcap": "업종당 1개 + 달린 것 빼기",
         "rest": "닷새 쉰 것(5일 ≤0)만", "hi": "1년 고점 5% 안", "r60": "석 달 많이 오른 순", "smooth": "고르게 오른 순(20일 등락÷흔들림)",
         "weak20": "후보 중 20일 덜 오른 순", "all": "고르지 않고 후보 전부", "grp": "센 업종 종목 전부"}


def run_sector(tag, GR, idx_of, reg_idx, start, ntop, need_r5, need_a50, N=3):
    tks = sorted({t for v in GR.values() for t in v})
    idxs = sorted(set(idx_of(t) for t in tks) | {reg_idx})
    px = dl(tks + idxs, start)
    if reg_idx not in px:
        return {"err": "지수 자료 없음"}
    cal = pd.to_datetime(px[reg_idx].index)
    cal = cal.tz_localize(None) if getattr(cal, "tz", None) is not None else cal
    C = frame({t: px[t] for t in tks if t in px}, cal)
    I = frame({t: px[t] for t in idxs if t in px}, cal)
    F = feats(C); FI = feats(I)
    ri = I[reg_idx]; ma200 = ri.rolling(200, min_periods=150).mean()
    have = [t for t in tks if t in C.columns]
    gr = {g: [t for t in v if t in have] for g, v in GR.items()}
    gr = {g: v for g, v in gr.items() if len(v) >= 3}
    a = {k: v.values for k, v in F.items()}; col = {t: j for j, t in enumerate(C.columns)}
    Cv = C.values; Iv = I.values; icol = {t: j for j, t in enumerate(I.columns)}
    ir20 = FI["r20"].values
    res = {m: [] for m in MODES}; npk = {m: [] for m in MODES}; ex_last = None
    T = len(cal)
    for t in range(280, T - H - 2, STEP):
        if np.isnan(ma200.iloc[t]):
            continue
        gs = []
        for g, v in gr.items():
            j = [col[x] for x in v]
            r20 = a["r20"][t, j]; r5 = a["r5"][t, j]; e50 = Cv[t, j] / a["ma50"][t, j] - 1
            ok = ~np.isnan(r20)
            if ok.sum() < 3:
                continue
            g20 = float(np.nanmedian(r20)); g5 = float(np.nanmedian(r5)); ga = float(np.nanmedian(e50))
            if need_r5 and not g5 > 0:
                continue
            if need_a50 and not ga > 0:
                continue
            gs.append((g20, g))
        gs.sort(reverse=True)
        top = [g for _, g in gs[:ntop]]
        if not top:
            continue
        cand = {}; grpall = {}
        for g in top:
            for x in gr[g]:
                j = col[x]; ij = icol.get(idx_of(x))
                if ij is None:
                    continue
                p0 = Cv[t + 1, j]; p1 = Cv[t + 1 + H, j]; i0 = Iv[t + 1, ij]; i1 = Iv[t + 1 + H, ij]
                if not (p0 > 0 and p1 > 0 and i0 > 0 and i1 > 0) or a["age"][t, j] < 260:
                    continue
                raw = p1 / p0 - 1 - FEE; ex = raw - (i1 / i0 - 1)
                if abs(raw) > 3:
                    continue
                grpall.setdefault(x, (raw, ex))
                r20 = a["r20"][t, j]; x20 = ir20[t, ij]
                if np.isnan(r20) or np.isnan(x20) or not (r20 > 0 and r20 > x20) or x in cand:
                    continue
                cand[x] = {"g": g, "r20": r20, "r5": a["r5"][t, j], "r60": a["r60"][t, j], "hi": Cv[t, j] / a["hi"][t, j] - 1,
                           "vol": a["vol"][t, j], "raw": raw, "ex": ex}
        if not cand:
            continue
        L = sorted(cand.items(), key=lambda kv: -kv[1]["r20"])

        def div(lst):
            seen = set(); o = []
            for k, v in lst:
                if v["g"] in seen:
                    continue
                seen.add(v["g"]); o.append((k, v))
            return o
        capL = [kv for kv in L if kv[1]["r20"] <= 0.30]
        sel = {"now": L[:N], "div": div(L)[:N], "cap": capL[:N], "divcap": div(capL)[:N],
               "rest": [kv for kv in L if kv[1]["r5"] <= 0][:N], "hi": [kv for kv in L if kv[1]["hi"] >= -0.05][:N],
               "r60": sorted([kv for kv in L if not np.isnan(kv[1]["r60"])], key=lambda kv: -kv[1]["r60"])[:N],
               "smooth": sorted([kv for kv in L if kv[1]["vol"] > 0], key=lambda kv: -kv[1]["r20"] / kv[1]["vol"])[:N],
               "weak20": L[::-1][:N], "all": L}
        base = {"d": str(cal[t].date()), "bear": bool(ri.iloc[t] < ma200.iloc[t]), "reb": bool(ri.iloc[t] / ri.iloc[t - 20] - 1 > 0)}
        for m, pk in sel.items():
            if not pk:
                continue
            r = dict(base); r["raw"] = float(np.mean([v["raw"] for _, v in pk])); r["ex"] = float(np.mean([v["ex"] for _, v in pk]))
            res[m].append(r); npk[m].append(len(pk))
        if grpall:
            r = dict(base); r["raw"] = float(np.mean([v[0] for v in grpall.values()])); r["ex"] = float(np.mean([v[1] for v in grpall.values()]))
            res["grp"].append(r); npk["grp"].append(len(grpall))
        ex_last = {"d": base["d"], "top": top, "now": [k for k, _ in sel["now"]], "divcap": [k for k, _ in sel["divcap"]]}
    out = {"n_stock": len(have), "n_group": len(gr), "first": str(cal[280].date()), "last": str(cal[-1].date()), "last_form": ex_last, "modes": {}}
    for m in MODES:
        o = cut(res[m]); o["picks_avg"] = round(float(np.mean(npk[m])), 1) if npk[m] else 0
        out["modes"][m] = o
    # 같은 날끼리 지금 순서와 맞대기(bear)
    nowd = {r["d"]: r["ex"] for r in res["now"]}
    vs = {}
    for m in MODES:
        if m == "now":
            continue
        pr = [(r["ex"] - nowd[r["d"]], r) for r in res[m] if r["d"] in nowd]
        def one(c):
            x = np.array([p for p, r in pr if c(r)], float)
            return None if len(x) < 10 else {"n": int(len(x)), "diff": round(100 * float(x.mean()), 2), "better": round(100 * float((x > 0).mean()))}
        vs[m] = {"bear": one(lambda r: r["bear"]), "bear_a": one(lambda r: r["bear"] and r["d"] < SPLIT),
                 "bear_b": one(lambda r: r["bear"] and r["d"] >= SPLIT), "reb": one(lambda r: r["bear"] and r["reb"]), "all": one(lambda r: True)}
    out["vs_now"] = vs
    ps = {}
    for m, v in vs.items():
        b, A, B = v["bear"], v["bear_a"], v["bear_b"]; mm = out["modes"][m]["bear"]
        ps[m] = bool(b and A and B and b["diff"] > 0.5 and A["diff"] > 0 and B["diff"] > 0 and mm.get("win", 0) >= 50 and b["n"] >= 100)
    out["pass"] = ps
    return out


def run_cn():
    idx = {"HK": "^HSI", "SS": "000001.SS", "SZ": "399001.SZ"}
    px = dl(CN + list(idx.values()), "2012-01-01")
    if "^HSI" not in px:
        return {"err": "지수 자료 없음"}
    cal = pd.to_datetime(px["^HSI"].index)
    cal = cal.tz_localize(None) if getattr(cal, "tz", None) is not None else cal
    C = frame({t: px[t] for t in CN if t in px}, cal); I = frame({t: px[t] for t in idx.values() if t in px}, cal)
    F = feats(C); Cv = C.values; Iv = I.values; icol = {t: j for j, t in enumerate(I.columns)}
    hs = I["^HSI"]; ma200 = hs.rolling(200, min_periods=150).mean()
    M = {"now": "고점 −40%↓ + 50일선 위(지금)", "norun": "+ 저점에서 +60% 넘게 달린 것 빼기", "a20": "+ 20일선도 위",
         "both": "+ 둘 다", "early": "+ 저점에서 +30% 안", "pool": "목록 전부(견줄 것)"}
    res = {m: [] for m in M}; npk = {m: [] for m in M}
    for t in range(150, len(cal) - H - 2, STEP):
        rows = []
        for j, x in enumerate(C.columns):
            ij = icol.get(idx[x.split(".")[-1]])
            if ij is None or F["age"].values[t, j] < 130:
                continue
            p0 = Cv[t + 1, j]; p1 = Cv[t + 1 + H, j]; i0 = Iv[t + 1, ij]; i1 = Iv[t + 1 + H, ij]
            if not (p0 > 0 and p1 > 0 and i0 > 0 and i1 > 0):
                continue
            raw = p1 / p0 - 1 - FEE
            if abs(raw) > 3:
                continue
            c = Cv[t, j]
            rows.append({"raw": raw, "exi": raw - (i1 / i0 - 1), "dd": c / F["hi"].values[t, j] - 1, "up": c / F["lo"].values[t, j] - 1,
                         "a50": c > F["ma50"].values[t, j], "a20": c > F["ma20"].values[t, j]})
        if len(rows) < 8:
            continue
        pool = float(np.mean([r["raw"] for r in rows]))
        go = [r for r in rows if r["dd"] <= -0.40 and r["a50"]]
        sel = {"now": go, "norun": [r for r in go if r["up"] <= 0.60], "a20": [r for r in go if r["a20"]],
               "both": [r for r in go if r["up"] <= 0.60 and r["a20"]], "early": [r for r in go if r["up"] <= 0.30], "pool": rows}
        base = {"d": str(cal[t].date()), "bear": bool(hs.iloc[t] < ma200.iloc[t]) if not np.isnan(ma200.iloc[t]) else False, "reb": bool(hs.iloc[t] / hs.iloc[t - 20] - 1 > 0)}
        for m, pk in sel.items():
            if not pk:
                continue
            r = dict(base); r["raw"] = float(np.mean([x["raw"] for x in pk])); r["ex"] = r["raw"] - pool; r["exi"] = float(np.mean([x["exi"] for x in pk]))
            res[m].append(r); npk[m].append(len(pk))
    out = {"n_stock": int(C.shape[1]), "first": str(cal[150].date()), "last": str(cal[-1].date()), "ex_is": "목록 평균 대비(앱 그림자 채점과 같은 자)", "modes": {}}
    for m in M:
        o = cut(res[m]); o["vs_index"] = st(res[m], "exi") if res[m] else {"n": 0}; o["picks_avg"] = round(float(np.mean(npk[m])), 1) if npk[m] else 0
        o["last2y"] = st([r for r in res[m] if r["d"] >= "2025-01-01"])
        out["modes"][m] = o
    out["names"] = M
    return out


def main():
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"),
         "why": "🔻 새 돈이면 ③ 종목 — 같은 후보 안에서 고르는 순서 검증(사용자 12/20 「종목 선정 잘 해야 한다」)",
         "how": "그날 종가 판단 · 다음 날 종가 삼 · 20거래일 뒤 팜 · 비용 0.3% · 5거래일마다 · ex=지수 대비 · bear=지수 200일선 아래 · reb=그중 20일 + · a ~2015 / b 2016~",
         "names": MODES, "pass_rule": "bear 에서 지금 순서보다 +0.5%p↑ · 앞·뒤 둘 다 + · 지수 이긴 비율 50%↑ · 100번↑",
         "note": "종목·업종 목록이 오늘 기준(없어진 회사 빠짐) — 순서끼리 비교만 믿을 것 · 한국 수급 순서는 과거 자료가 없어 빠짐 · 매수 추천 아님"}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)

    def save():
        json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1)
    for tag, fn in (("us", lambda: run_sector("us", US, lambda t: "^GSPC", "^GSPC", "2004-01-01", 4, False, True)),
                    ("kr", lambda: run_sector("kr", KR, lambda t: "^KQ11" if t.endswith(".KQ") else "^KS11", "^KS11", "2004-01-01", 6, True, False)),
                    ("cn", run_cn)):
        try:
            R[tag] = fn()
        except Exception as e:
            import traceback; traceback.print_exc()
            R[tag] = {"err": repr(e)[:300]}
        save(); print(tag, "끝", flush=True)
    for tag in ("us", "kr"):
        o = R.get(tag) or {}
        for m, v in (o.get("modes") or {}).items():
            print(tag, m, v.get("bear"), (o.get("vs_now") or {}).get(m, {}).get("bear"), (o.get("pass") or {}).get(m))
    for m, v in ((R.get("cn") or {}).get("modes") or {}).items():
        print("cn", m, v.get("all"), v.get("last2y"))


if __name__ == "__main__":
    main()
