"""12/24 공통 — 시장별 종목 목록·시세 받기 (k1224_dip · k1224_thrust 가 불러 씀)
한국·미국 = k1222_trend 의 목록(업종 묶음) · 중국·홍콩·일본 = 앱 나침반(archive/sector/2026-12-24/compass.json)의 업종 30곳 × 시가총액 큰 3종목 + 시총 상위 10
중국 기술 = 사용자 HTS 관심종목(k1220_pickrank 의 CN · 반도체·AI 인프라 · 본토+홍콩). 목록이 오늘 기준이라 없어진 회사는 빠져 있음.
"""
import os, sys, time
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1222_trend as K

CN = ["000333.SZ", "000338.SZ", "000538.SZ", "000651.SZ", "000792.SZ", "000858.SZ", "001979.SZ", "002027.SZ", "002050.SZ", "002230.SZ", "002340.SZ", "002352.SZ", "002371.SZ", "002379.SZ", "002475.SZ", "002558.SZ", "002594.SZ", "002602.SZ", "002653.SZ", "002714.SZ", "002821.SZ", "003816.SZ", "300012.SZ", "300015.SZ", "300058.SZ", "300059.SZ", "300144.SZ", "300274.SZ", "300308.SZ", "300413.SZ", "300418.SZ", "300442.SZ", "300604.SZ", "300750.SZ", "300759.SZ", "300760.SZ", "301526.SZ", "301638.SZ", "600011.SS", "600018.SS", "600025.SS", "600030.SS", "600031.SS", "600036.SS", "600048.SS", "600150.SS", "600176.SS", "600258.SS", "600276.SS", "600309.SS", "600406.SS", "600415.SS", "600436.SS", "600489.SS", "600660.SS", "600690.SS", "600754.SS", "600760.SS", "600887.SS", "600893.SS", "600895.SS", "600900.SS", "600930.SS", "600938.SS", "600941.SS", "600988.SS", "600989.SS", "601088.SS", "601100.SS", "601138.SS", "601211.SS", "601233.SS", "601319.SS", "601390.SS", "601398.SS", "601600.SS", "601601.SS", "601628.SS", "601668.SS", "601698.SS", "601728.SS", "601816.SS", "601857.SS", "601899.SS", "601939.SS", "601985.SS", "601988.SS", "603259.SS", "603568.SS", "603986.SS", "603993.SS"]
HK = ["0001.HK", "0002.HK", "0005.HK", "0016.HK", "0019.HK", "0066.HK", "0100.HK", "0136.HK", "0267.HK", "0300.HK", "0317.HK", "0388.HK", "0390.HK", "0669.HK", "0700.HK", "0728.HK", "0762.HK", "0857.HK", "0883.HK", "0914.HK", "0916.HK", "0939.HK", "0941.HK", "0968.HK", "0981.HK", "1038.HK", "1088.HK", "1099.HK", "1109.HK", "1113.HK", "1186.HK", "1211.HK", "1276.HK", "1288.HK", "1299.HK", "1378.HK", "1398.HK", "1440.HK", "1566.HK", "1729.HK", "1735.HK", "1766.HK", "1772.HK", "1787.HK", "1801.HK", "1810.HK", "1816.HK", "1860.HK", "1913.HK", "1919.HK", "1929.HK", "2020.HK", "2259.HK", "2268.HK", "2269.HK", "2318.HK", "2338.HK", "2357.HK", "2359.HK", "2475.HK", "2513.HK", "2600.HK", "2611.HK", "2628.HK", "2714.HK", "2899.HK", "3288.HK", "3308.HK", "3606.HK", "3692.HK", "3750.HK", "3808.HK", "3986.HK", "3988.HK", "3993.HK", "6030.HK", "6031.HK", "6160.HK", "6288.HK", "6618.HK", "6656.HK", "6809.HK", "6935.HK", "9607.HK", "9633.HK", "9660.HK", "9696.HK", "9888.HK", "9961.HK", "9988.HK", "9992.HK", "9999.HK"]
JP = ["1605.T", "1802.T", "1812.T", "2160.T", "2802.T", "2914.T", "3382.T", "3402.T", "4063.T", "4091.T", "4307.T", "4324.T", "4452.T", "4502.T", "4519.T", "4543.T", "4565.T", "4578.T", "4588.T", "4612.T", "4661.T", "4689.T", "5019.T", "5020.T", "5108.T", "5401.T", "5411.T", "5713.T", "5801.T", "6098.T", "6146.T", "6301.T", "6367.T", "6501.T", "6503.T", "6504.T", "6701.T", "6702.T", "6758.T", "6857.T", "6861.T", "6954.T", "6981.T", "7003.T", "7011.T", "7014.T", "7203.T", "7267.T", "7409.T", "7550.T", "7733.T", "7741.T", "7832.T", "7936.T", "7974.T", "8001.T", "8035.T", "8050.T", "8058.T", "8306.T", "8316.T", "8411.T", "8591.T", "8601.T", "8604.T", "8725.T", "8750.T", "8766.T", "8801.T", "8802.T", "8830.T", "9020.T", "9022.T", "9101.T", "9401.T", "9432.T", "9434.T", "9501.T", "9503.T", "9504.T", "9513.T", "9531.T", "9532.T", "9602.T", "9766.T", "9983.T", "9984.T"]
CNT = ["2513.HK", "0100.HK", "600775.SS", "0981.HK", "9660.HK", "688795.SS", "300236.SZ", "6082.HK", "1879.HK", "603986.SS", "3308.HK", "002636.SZ", "601869.SS", "6869.HK", "002463.SZ", "001389.SZ", "1989.HK", "600183.SS", "002384.SZ", "002975.SZ", "002916.SZ", "1888.HK", "600105.SS", "000657.SZ", "002171.SZ", "6809.HK", "600176.SS", "0522.HK", "002436.SZ", "002185.SZ", "600498.SS", "0148.HK", "0068.HK", "000021.SZ", "2431.HK", "000938.SZ", "002245.SZ", "002156.SZ", "600330.SS", "688802.SS", "688256.SS", "300373.SZ", "600641.SS", "600770.SS", "002815.SZ", "600410.SS", "002913.SZ", "002838.SZ", "000810.SZ", "603118.SS", "0763.HK", "002396.SZ", "1347.HK", "002254.SZ", "002351.SZ", "000158.SZ", "002475.SZ", "002938.SZ", "600584.SS", "600563.SS", "603283.SS", "002080.SZ", "002444.SZ", "000977.SZ", "600171.SS", "600460.SS", "002338.SZ", "002402.SZ", "002429.SZ", "002180.SZ", "002123.SZ", "002409.SZ", "002371.SZ", "002194.SZ", "600667.SS", "002886.SZ", "002617.SZ", "600446.SS", "600941.SS", "0941.HK", "603005.SS", "603888.SS", "002241.SZ", "603160.SS", "603690.SS", "002897.SZ", "002049.SZ", "002449.SZ", "600703.SS", "603626.SS", "002456.SZ", "603666.SS", "600745.SS", "603881.SS", "688825.SS", "688836.SS", "300327.SZ"]
FEE = 0.003; SPLIT = "2016-01-01"


def _ix_kr(t): return "^KQ11" if t.endswith(".KQ") else "^KS11"
def _ix_cnt(t): return "^HSI" if t.endswith(".HK") else "000001.SS"   # 12/24 고침: 000300.SS 는 야후에서 안 받아짐 → 상해종합

MK = {  # 이름 · 종목 · 종목별 견줄 지수 · 장 판정 지수
    "kr": ("🇰🇷 한국", sorted({t for v in K.KR.values() for t in v}), _ix_kr, "^KS11"),
    "us": ("🇺🇸 미국", sorted({t for v in K.US.values() for t in v}), (lambda t: "^GSPC"), "^GSPC"),
    "cn": ("🇨🇳 중국 본토 대형주", CN, (lambda t: "000001.SS"), "000001.SS"),
    "hk": ("🇭🇰 홍콩 대형주", HK, (lambda t: "^HSI"), "^HSI"),
    "cnt": ("🇨🇳 중국 반도체·AI 인프라(사용자 목록)", CNT, _ix_cnt, "000001.SS"),
    "jp": ("🇯🇵 일본 대형주", JP, (lambda t: "^N225"), "^N225"),
}


def dl2(tks, start):
    import yfinance as yf
    out = {"Open": {}, "Close": {}}
    tks = list(dict.fromkeys(tks))
    for i in range(0, len(tks), 40):
        part = tks[i:i + 40]
        for tr in range(3):
            try:
                d = yf.download(part, start=start, auto_adjust=True, progress=False, threads=True)
                for f in out:
                    x = d[f]
                    if isinstance(x, pd.Series):
                        x = x.to_frame(part[0])
                    for t in part:
                        if t in x.columns and x[t].notna().sum() > 150:
                            out[f][t] = x[t].dropna()
                break
            except Exception as e:
                print("retry", i, tr, repr(e)[:120], flush=True); time.sleep(4)
    print("받음", len(out["Close"]), "/", len(tks), flush=True)
    return out


def load(key, start="2004-01-01"):
    name, tks, idx_of, reg = MK[key]
    idxs = sorted(set(idx_of(t) for t in tks) | {reg})
    px = dl2(tks + idxs, start)
    if reg not in px["Close"]:
        return None
    cal = pd.to_datetime(px["Close"][reg].index)
    cal = cal.tz_localize(None) if getattr(cal, "tz", None) is not None else cal
    have = [t for t in tks if t in px["Close"]]
    C = K.frame({t: px["Close"][t] for t in have}, cal)
    O = K.frame({t: px["Open"][t] for t in have if t in px["Open"]}, cal).reindex(columns=C.columns)
    I = K.frame({t: px["Close"][t] for t in idxs if t in px["Close"]}, cal)
    IS = pd.DataFrame({t: (I[idx_of(t)] if idx_of(t) in I.columns else I[reg]) for t in C.columns}, index=cal)
    return {"name": name, "cal": cal, "C": C, "O": O, "IS": IS, "reg": I[reg]}
