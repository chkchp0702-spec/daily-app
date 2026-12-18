"""🇨🇳 중국 반도체·AI 인프라 — 「성장하는데 바닥권」 추리기 (12/16 사용자: 관심종목 사진 13장 · 「PER 빼고 성장성만 봤을 때 지금 바닥권이라 살 만한 애들을 추려서 이 칸에」)
   목록 = 사용자가 HTS 관심종목 화면으로 준 종목(이름은 그 화면 표기 그대로 · 잘린 이름은 잘린 대로). 새 판정 규칙이 아니라 「사실 + 그림자 채점」.
   기준(결과 보기 전에 고정):
     · 성장  = 최근 분기 매출이 1년 전 같은 분기보다 +20% 이상 (PER·이익 규모는 판단에 안 씀 — 이익 증가율·PER 은 참고로만 적음)
     · 바닥권 = 1년(상장 1년 안 됐으면 상장 뒤) 고점보다 −40% 이상 빠져 있음
     · 돌아섬 = 종가가 50일 평균 위
       (12/16 08:48 사용자 결정 — 처음 기준 「−25% · 20일 평균 위 + 60일 저점 +8%」는 97개 중 29개가 걸려 너무 많았음. 앞으로 등락을 보고 고친 것 아님)
     → 🟢 go  = 성장 + 바닥권 + 돌아섬   (칸에 올림)
       🟡 wait = 성장 + 바닥권 + 아직 안 돌아섬 (이름만)
       나머지   = 성장 기준 미달이거나 바닥권 아님 (안 올림)
     · 🔒 = 과창판(688·689)·창업판(300·301) — 한국 개인은 후강퉁·선강퉁으로 못 삼(앱 peers.json 과 같은 표기)
   그림자 채점: 날마다 🟢 종목과 그날 값을 적고, 20기록 뒤 「🟢 평균 등락 − 목록 전체 평균 등락」을 셈.
   자료: 야후(yfinance) 시세 1년 · 분기 손익(없으면 info 의 revenueGrowth). 실적은 7일에 한 번만 다시 받음.
   쓰는 것: archive/x/cn_growth.json   사용: python cn_growth.py [--full]   (TEST=1 이면 인터넷 없이 가짜 값으로 틀만 확인)
"""
import datetime as dt
import json
import os
import sys
import time

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "archive/x/cn_growth.json")
LOG = os.path.join(ROOT, "archive/x/cn_growth_log.json")   # 그림자 채점 기록(앱은 안 읽음 — 무거워서 따로)
TEST = os.environ.get("TEST") == "1"
KST = dt.timezone(dt.timedelta(hours=9))
A, B = "반도체·AI칩·기술", "통신·PCB·광통신·부품"
# (코드, 거래소, HTS 화면 이름, 묶음)
L = [
    ("688836", "상해", "유니트리", A), ("688825", "상해", "창신메모리", A), ("03308", "홍콩", "ZJ INNOLIGHT", A), ("688802", "상해", "METAX INT", A),
    ("01879", "홍콩", "XIZHI TEC", A), ("00068", "홍콩", "MANYCOR", A), ("688795", "상해", "MOORE T", A), ("06082", "홍콩", "BIREN TEC", A),
    ("00100", "홍콩", "MINIMAX", A), ("02513", "홍콩", "Z.AI", A), ("06809", "홍콩", "MONTAGE", A), ("688256", "상해", "캠브리콘", A),
    ("00981", "홍콩", "SMIC", A), ("01347", "홍콩", "화홍반도체", A), ("000938", "심천", "즈광", A), ("002049", "심천", "자광국미", A),
    ("603986", "상해", "기가디바이스", A), ("600641", "상해", "상하이 바(600641)", A), ("002371", "심천", "베이팡화창", A), ("603690", "상해", "즈춘클린시", A),
    ("600584", "상해", "강소장전테크", A), ("603283", "상해", "사이텅정밀", A), ("600171", "상해", "상해BELLING", A), ("002436", "심천", "싱썬써키트", A),
    ("000158", "심천", "창산베이밍", A), ("002156", "심천", "퉁푸마이크로", A), ("002409", "심천", "야극과기", A), ("600667", "상해", "무석태극실업", A),
    ("300236", "심천", "신양반도체", A), ("002338", "심천", "아오푸광전", A), ("600703", "상해", "삼안광전", A), ("002617", "심천", "루샤오테크", A),
    ("002171", "심천", "추장신소재", A), ("300373", "심천", "양제전자", A), ("600745", "상해", "원타이과기", A), ("002402", "심천", "화이태지능", A),
    ("600775", "상해", "숭마오전자", A), ("002815", "심천", "충다테크", A), ("603118", "상해", "궁진전자", A), ("002123", "심천", "멍왕그룹", A),
    ("002449", "심천", "궈싱광전", A), ("600410", "상해", "화성톈청", A), ("002180", "심천", "판툴과기", A), ("600770", "상해", "장수종합예", A),
    ("002185", "심천", "화천과기", A), ("002245", "심천", "아오양쉰창", A), ("300327", "심천", "중잉전자", A), ("603005", "상해", "정방테크놀", A),
    ("603160", "상해", "구딕스테크", A), ("600563", "상해", "파라전자", A), ("002456", "심천", "구비광", A), ("603666", "상해", "이자허테크", A),
    ("000021", "심천", "선전창청개발", A), ("600446", "상해", "금증테크놀", A), ("000810", "심천", "촹웨이디지", A), ("000977", "심천", "낭조정보", A),
    ("603881", "상해", "상하이데이(603881)", A), ("603888", "상해", "신화왕", A), ("002444", "심천", "거석과기", A),
    ("600941", "상해", "차이나모바일 A", B), ("00763", "홍콩", "ZTE", B), ("002384", "심천", "동산정밀", B), ("002938", "심천", "펑딩홀딩스", B),
    ("002916", "심천", "선난써키트", B), ("00148", "홍콩", "찌엔타오그룹", B), ("001389", "심천", "광허테크", B), ("002913", "심천", "아오스캉테크", B),
    ("002636", "심천", "진안궈지", B), ("002975", "심천", "보제전자", B), ("600330", "상해", "톈퉁홀딩스", B), ("002463", "심천", "호사전자", B),
    ("600183", "상해", "생이테크놀", B), ("600176", "상해", "중국거석", B), ("002080", "심천", "중재과기", B), ("01888", "홍콩", "건도적층판", B),
    ("002254", "심천", "태화신소재", B), ("600460", "상해", "항주SILAN", B), ("002475", "심천", "입신정밀", B), ("002351", "심천", "만부저테크", B),
    ("002241", "심천", "가이", B), ("603626", "상해", "커썬테크", B), ("002429", "심천", "자오츠", B), ("601869", "상해", "창페이광섬유 A", B),
    ("06869", "홍콩", "장비광섬유 H", B), ("600498", "상해", "봉화통신", B), ("600105", "상해", "융딩", B), ("002396", "심천", "성망예첩", B),
    ("00941", "홍콩", "차이나모바일 H", B), ("002194", "심천", "판구전기", B), ("02431", "홍콩", "MINIEYE", B), ("09660", "홍콩", "HORIZON ROBOTICS", B),
    ("002886", "심천", "워터첨단소재", B), ("002838", "심천", "다오언고분자", B), ("002897", "심천", "이화커넥터", B), ("000657", "심천", "중위하이테크", B),
    ("00522", "홍콩", "ASM태평양", B), ("01989", "홍콩", "DELTON", B),
]
REV_MIN, DD_MIN, MA = 20.0, -40.0, 50


def ysym(code, mkt):
    if mkt == "홍콩":
        return code[-4:] + ".HK"
    return code + (".SS" if mkt == "상해" else ".SZ")


def locked(code, mkt):
    return mkt != "홍콩" and code[:3] in ("688", "689", "300", "301")


def rd(p):
    try:
        with open(p, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


def drop_open(days, closes, now=None):
    """🩹 12/18 아침 08:40 예약이 11:42 에야 돌아 장중 값이 「12/18 종가」로 판정됨 → 중국·홍콩이 다 마감되고 시세 늦음까지 지난 17:25(한국) 전엔 오늘 봉을 뺌"""
    now = now or dt.datetime.now(KST)
    if days and days[-1] >= now.strftime("%Y-%m-%d") and now.hour * 60 + now.minute < 17 * 60 + 25:
        return days[:-1], closes[:-1]
    return days, closes


def prices(syms):
    """{sym: [종가…]} (오래된 → 최근)"""
    if TEST:
        import random
        random.seed(7)
        out = {}
        for i, s in enumerate(syms):
            c, v = [], 100.0
            for d in range(250):
                v *= 1 + random.uniform(-0.03, 0.031) + (0.004 if d > 225 and i % 3 == 0 else -0.001 if i % 2 else 0.001)
                c.append(round(v, 3))
            out[s] = {"c": c, "d": "2026-12-15"}
        return out
    import yfinance as yf
    out = {}
    for i in range(0, len(syms), 25):
        part = syms[i:i + 25]
        try:
            df = yf.download(part, period="1y", interval="1d", auto_adjust=True, progress=False, group_by="ticker", threads=True)
        except Exception as e:
            print("시세 묶음 실패", part[:2], str(e)[:80])
            continue
        for s in part:
            try:
                col = df[s]["Close"].dropna()
                ds_, cs_ = drop_open([str(i)[:10] for i in col.index], col.tolist())
                if len(cs_) >= 15:
                    out[s] = {"c": [round(float(x), 4) for x in cs_], "d": ds_[-1]}
            except Exception:
                pass
        time.sleep(1.0)
    return out


def fund(sym):
    """최근 분기 매출·순이익 전년 같은 분기 대비 % · PER(참고) → {"rev","ni","pe","q","src"}"""
    if TEST:
        h = sum(ord(ch) for ch in sym)
        return {"rev": float(h % 90 - 20), "ni": float(h % 140 - 60), "pe": float(h % 120), "q": "2026-09-30", "src": "test"}
    import yfinance as yf
    r = {"rev": None, "ni": None, "pe": None, "q": None, "src": None}
    tk = yf.Ticker(sym)
    try:
        q = tk.quarterly_income_stmt
        if q is not None and not q.empty:
            cols = list(q.columns)

            def yoy(row):
                if row not in q.index:
                    return None, None
                s = q.loc[row]
                a = s.get(cols[0])
                for c in cols[1:]:
                    gap = (cols[0] - c).days
                    if 320 <= gap <= 410:
                        b = s.get(c)
                        if a == a and b == b and b and abs(b) > 0:
                            return round((float(a) - float(b)) / abs(float(b)) * 100, 1), str(cols[0])[:10]
                return None, None
            r["rev"], r["q"] = yoy("Total Revenue")
            r["ni"], _ = yoy("Net Income")
            if r["rev"] is not None:
                r["src"] = "분기 손익"
    except Exception as e:
        r["err"] = str(e)[:60]
    try:
        if r["rev"] is None or r["pe"] is None:
            info = tk.info or {}
            if r["rev"] is None and info.get("revenueGrowth") is not None:
                r["rev"] = round(float(info["revenueGrowth"]) * 100, 1)
                r["src"] = "야후 요약"
            if r["ni"] is None and info.get("earningsGrowth") is not None:
                r["ni"] = round(float(info["earningsGrowth"]) * 100, 1)
            if info.get("trailingPE"):
                r["pe"] = round(float(info["trailingPE"]), 1)
    except Exception as e:
        r.setdefault("err", str(e)[:60])
    return r


def main():
    now = dt.datetime.now(KST)
    old = rd(OUT) or {}
    oldf = {x["t"]: x for x in old.get("rows", []) if x.get("f_at")}
    full = "--full" in sys.argv
    syms = [ysym(c, m) for c, m, _, _ in L]
    P = prices(syms)
    rows, nofund = [], 0
    for (code, mkt, name, g), s in zip(L, syms):
        x = {"t": s, "code": code, "mkt": mkt, "n": name, "g": g, "lock": locked(code, mkt)}
        p = P.get(s)
        if p:
            c = p["c"]
            n = len(c)
            px = c[-1]
            hi = max(c[-252:])
            lo60 = min(c[-60:])
            ma = lambda k: sum(c[-k:]) / k if n >= k else None
            x.update({"px": px, "d": p["d"], "days": n, "new": n < 200, "dd": round((px / hi - 1) * 100, 1), "up": round((px / lo60 - 1) * 100, 1),
                      "r5": round((px / c[-6] - 1) * 100, 1) if n > 6 else None, "r20": round((px / c[-21] - 1) * 100, 1) if n > 21 else None,
                      "a20": bool(ma(20) and px > ma(20)), "a50": bool(ma(50) and px > ma(50)) if ma(50) else None, "a200": bool(px > ma(200)) if ma(200) else None})
        of = oldf.get(s)
        fresh = of and not full and (now - dt.datetime.fromisoformat(of["f_at"])).days < 7 and of.get("rev") is not None
        if fresh:
            for k in ("rev", "ni", "pe", "q", "src", "f_at"):
                x[k] = of.get(k)
        else:
            f = fund(s)
            if f.get("rev") is None and of:      # 이번에 못 받았으면 지난 값을 그대로(날짜도 그대로)
                for k in ("rev", "ni", "pe", "q", "src", "f_at"):
                    x[k] = of.get(k)
            else:
                x.update({k: f.get(k) for k in ("rev", "ni", "pe", "q", "src")})
                x["f_at"] = now.isoformat(timespec="minutes")
            if not TEST:
                time.sleep(0.4)
        if x.get("rev") is None:
            nofund += 1
        grow = x.get("rev") is not None and x["rev"] >= REV_MIN
        base = x.get("dd") is not None and x["dd"] <= DD_MIN
        turn = bool(x.get("a50"))
        x["state"] = "go" if (grow and base and turn) else "wait" if (grow and base) else "no"
        rows.append(x)
    # 같은 회사 A주·H주가 둘 다 같은 칸이면 A주에 표시(앱은 H주 한 줄만 보임)
    by = {x["code"]: x for x in rows}
    for a, hk in (("601869", "06869"), ("001389", "01989"), ("600941", "00941")):
        if a in by and hk in by and by[a]["state"] == by[hk]["state"]:
            by[a]["dup"] = by[hk]["n"]
    got = [x for x in rows if x.get("px")]
    if len(got) < len(L) * 0.5:
        print("cn_growth: 시세를 절반도 못 받음 (%d/%d) — 지난 파일을 그대로 둠" % (len(got), len(L)))
        return 1 if not old else 0
    day = max(x["d"] for x in got)
    # 그림자 채점
    log = {d: v for d, v in (rd(LOG) or {}).items() if d <= day}   # 🩹 12/18 장중 값으로 적힌 줄 버림(마감 뒤 다시 적음)
    log[day] = {"go": [x["t"] for x in rows if x["state"] == "go"], "px": {x["t"]: x["px"] for x in got}}
    ds = sorted(log)
    ex, n, w = [], 0, 0
    for i, d0 in enumerate(ds):
        if i + 20 >= len(ds) or not log[d0]["go"]:
            continue
        p0, p1 = log[d0]["px"], log[ds[i + 20]]["px"]
        allr = [p1[t] / p0[t] - 1 for t in p0 if t in p1 and p0[t]]
        gor = [p1[t] / p0[t] - 1 for t in log[d0]["go"] if t in p1 and p0.get(t)]
        if allr and gor:
            e = (sum(gor) / len(gor) - sum(allr) / len(allr)) * 100
            ex.append(e)
            n += 1
            w += 1 if e > 0 else 0
    for d in ds[:-260]:
        log.pop(d, None)
    order = {"go": 0, "wait": 1, "no": 2}
    rows.sort(key=lambda x: (order[x["state"]], x["lock"], -(x.get("rev") or -999)))
    out = {"at": now.strftime("%Y-%m-%d %H:%M"), "day": day, "n": len(L), "got": len(got), "nofund": nofund,
           "crit": {"rev": REV_MIN, "dd": DD_MIN, "ma": MA},
           "count": {k: sum(1 for x in rows if x["state"] == k) for k in ("go", "wait", "no")},
           "shadow": {"days": len(ds), "n": n, "win": w, "ex": round(sum(ex) / len(ex), 2) if ex else None},
           "note": "성장 = 최근 분기 매출 전년 같은 분기 대비 +20%↑ · 바닥권 = 1년 고점 −40%↓ · 돌아섬 = 50일 평균 위 · PER 은 판단에 안 씀 · 사실 + 그림자 채점, 매수 추천 아님",
           "rows": rows}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    with open(LOG, "w", encoding="utf-8") as f:
        json.dump(log, f, ensure_ascii=False, separators=(",", ":"))
    print("cn_growth:", day, "시세", len(got), "/", len(L), "· 실적 없음", nofund, "·", out["count"])
    for x in rows[:12]:
        print("  ", x["state"], x["n"], x["code"], "매출", x.get("rev"), "고점대비", x.get("dd"), "저점대비", x.get("up"), "🔒" if x["lock"] else "")
    return 0


if __name__ == "__main__":
    sys.exit(main())
