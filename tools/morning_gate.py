#!/usr/bin/env python3
"""📰 12/28 아침 리포트 「글 쓰기 전 재료 · 보내기 전 검사」 (사용자 「어떠한 아침시황리포트보다 뛰어나게 · 다 진행」)
쓰기 (daily-app 루트):
  python3 tools/morning_gate.py                      ← 글 쓰기 전: 등급 재료 · 놀람 크기 · 정상 범위 · 주도주 차트 · 두 곳 대조
  python3 tools/morning_gate.py inbox/msr/_morning/data/YYYY-MM-DD.json   ← 보내기 전: 위 + 🕳 빠진 것 검사
읽기만 한다(아무 파일도 안 바꿈). 숫자는 archive/mb/market/* · archive/x/* 에 있는 그대로 — 없는 값은 「자료 없음」.
"""
import csv, json, math, re, sys, glob, os

M = "archive/mb/market/"


def L(p):
    try:
        return json.load(open(p, encoding="utf-8"))
    except Exception:
        return None


def hist():
    """history.csv → {열: [(날짜, 값), ...]} (빈 칸 건너뜀)"""
    out = {}
    try:
        for row in csv.DictReader(open(M + "history.csv", encoding="utf-8")):
            for k, v in row.items():
                if k == "date" or v in ("", None):
                    continue
                try:
                    out.setdefault(k, []).append((row["date"], float(v)))
                except ValueError:
                    pass
    except Exception:
        pass
    return out


NAME = {"sp500": "S&P500", "nasdaq": "나스닥", "dow": "다우", "kospi": "코스피", "kosdaq": "코스닥", "samsung": "삼성전자",
        "hynix": "SK하이닉스", "micron": "마이크론", "nvidia": "엔비디아", "gold": "금", "wti": "WTI", "brent": "브렌트",
        "dxy": "달러지수", "usdkrw": "달러/원", "vix": "VIX", "us10y": "미 10년 금리", "us2y": "미 2년 금리",
        "us30y": "미 30년 금리", "tlt": "미 장기채(TLT)", "kbe": "미 은행(KBE)"}
RATE = {"us10y", "us2y", "us30y"}
SKIP = {"foreign_kospi", "us10y_tsy", "us2y_tsy", "us30y_tsy"}
# 리포트 글에서 이 이름을 찾을 때 같이 인정하는 다른 표기
ALIAS = {"S&P500": ["S&P", "에스앤피"], "나스닥": ["나스닥"], "SK하이닉스": ["하이닉스"], "삼성전자": ["삼성"],
         "미 10년 금리": ["10년"], "미 2년 금리": ["2년"], "미 30년 금리": ["30년"], "달러/원": ["원/달러", "환율", "달러/원"],
         "달러지수": ["달러"], "WTI": ["유가", "WTI"], "브렌트": ["유가", "브렌트"], "미 장기채(TLT)": ["TLT", "장기채"],
         "미 은행(KBE)": ["KBE", "은행"], "금": ["금 ", "金", "GLD", "금값"], "VIX": ["VIX", "공포"]}


def surprise(H):
    """마지막 하루 움직임 ÷ 최근 60번 하루 움직임의 표준편차 = 평소의 몇 배"""
    rows = []
    for k, s in H.items():
        if k in SKIP or len(s) < 25:
            continue
        if k in RATE:
            ch = [(s[i][1] - s[i - 1][1]) * 100 for i in range(1, len(s))]  # bp
            unit = "bp"
        else:
            ch = [(s[i][1] / s[i - 1][1] - 1) * 100 for i in range(1, len(s)) if s[i - 1][1]]
            unit = "%"
        if len(ch) < 21:
            continue
        base = ch[-61:-1]
        sd = math.sqrt(sum(x * x for x in base) / len(base)) or 1e-9
        rows.append({"k": k, "name": NAME.get(k, k), "date": s[-1][0], "chg": ch[-1], "unit": unit, "x": abs(ch[-1]) / sd, "n": len(base)})
    return sorted(rows, key=lambda r: -r["x"])


def normal_range(H, latest):
    out = []
    it = (latest or {}).get("items") or {}
    vix, sp = (it.get("vix") or {}).get("value"), (it.get("sp500") or {}).get("value")
    if vix and sp:
        d = vix / math.sqrt(252)
        out.append(f"🇺🇸 S&P500 오늘 밤 정상 범위 ±{d:.1f}%(±{sp * d / 100:,.0f}p · {sp * (1 - d / 100):,.0f}~{sp * (1 + d / 100):,.0f}) — 옵션 값(VIX {vix}) ÷ √252")
    for k, flag in (("kospi", "🇰🇷 코스피"), ("kosdaq", "🇰🇷 코스닥")):
        s = H.get(k) or []
        if len(s) >= 21:
            ch = [(s[i][1] / s[i - 1][1] - 1) * 100 for i in range(len(s) - 20, len(s))]
            sd = math.sqrt(sum(x * x for x in ch) / len(ch)); last = s[-1][1]
            out.append(f"{flag} 오늘 정상 범위 ±{sd:.1f}%(±{last * sd / 100:,.0f}p · {last * (1 - sd / 100):,.0f}~{last * (1 + sd / 100):,.0f}) — 옵션 값이 아니라 최근 20일 실제 흔들림({s[-1][0]} 종가 기준)")
        else:
            out.append(f"{flag} 정상 범위: 자료 없음")
    return out


def chart(prev_txt):
    out = []
    S = L(M + "sectors.json") or {}
    rows = sorted(S.get("rows") or [], key=lambda r: r.get("rank") or 99)[:5]
    if rows:
        out.append(f"🇺🇸 미국 5일 힘 순위({S.get('asof')}):")
        for r in rows:
            c = r.get("rank_chg") or 0
            mv = "NEW" if (r.get("rank_prev") or 99) > 10 and r["rank"] <= 5 else (f"▲{c}" if c > 0 else f"▼{-c}" if c < 0 else "—")
            lead = ", ".join(x["t"] for x in (r.get("lead") or [])[:2])
            out.append(f"  {r['rank']}위 {r['name']}({r['sym']}) {mv} · 5일 {r.get('r5'):+.1f}% · 20일 {r.get('r20'):+.1f}% · 대표 {lead or '—'}")
    T = (L("archive/x/trend.json") or {}).get("mk") or {}
    for cc, flag in (("KR", "🇰🇷"), ("JP", "🇯🇵"), ("CN", "🇨🇳"), ("HK", "🇭🇰"), ("US", "🇺🇸추세")):
        m = T.get(cc) or {}
        ld = m.get("lead") or []
        if not ld:
            out.append(f"{flag} 추세 주도 업종 없음({m.get('day')})"); continue
        parts = []
        for x in ld[:3]:
            tag = "" if prev_txt is None else (" 계속" if x["name"].split("·")[0] in prev_txt else " NEW(어제 리포트에 없던 이름)")
            st = ", ".join(s.get("n", s.get("s", "")) for s in (x.get("lead") or [])[:2])
            parts.append(f"{x['name']}[{x.get('st')}]{tag}" + (f" ({st})" if st else ""))
        out.append(f"{flag} 추세 주도({m.get('day')}): " + " · ".join(parts))
    return out


def two_source(H, latest):
    """같은 값을 두 군데서 — 0.3% 넘게 다르면 ⚠ (날짜가 다르면 날짜를 같이 보여 줌)"""
    out, it = [], (latest or {}).get("items") or {}
    kr, us = L("archive/x/live_kr.json") or {}, L("archive/x/live_us.json") or {}
    other = {}
    for x in kr.get("index") or []:
        other[{"코스피": "kospi", "코스닥": "kosdaq"}.get(x["name"], x["name"])] = (x["last"], f"live_kr {kr.get('date')} {kr.get('t')} {x.get('status', '')}")
    for x in us.get("index") or []:
        other[{"S&P500": "sp500", "나스닥": "nasdaq"}.get(x["name"], x["name"])] = (x["last"], f"live_us {x.get('date')}")
    txt = json.dumps(kr, ensure_ascii=False)
    for code, k in (("005930.KS", "samsung"), ("000660.KS", "hynix")):
        m = re.search(r'"s": ?"%s", ?"n": ?"[^"]+", ?"r": ?[-\d.]+, ?"p": ?([\d.]+)' % code, txt)
        if m:
            other[k] = (float(m.group(1)), f"live_kr {kr.get('date')} {kr.get('t')}")
    for k in ("kospi", "kosdaq", "samsung", "hynix", "sp500", "nasdaq"):
        a = it.get(k) or {}
        v = a.get("value"); h = (H.get(k) or [(None, None)])[-1]
        line = f"{NAME[k]}: 수집 {v} ({a.get('asof_kst')})"
        if h[1] is not None:
            line += f" · 장부 {h[1]:,.2f} ({h[0]})"
        if k in other:
            line += f" · 둘째 {other[k][0]:,.2f} ({other[k][1]})"
        bad = []
        for lab, w in (("장부", h[1]), ("둘째", (other.get(k) or (None,))[0])):
            if v and w and abs(v / w - 1) > 0.003:
                bad.append(f"{lab} {(v / w - 1) * 100:+.2f}%")
        chg = a.get("change_pct")
        if chg == 0 and k in ("kospi", "kosdaq", "samsung", "hynix"):
            bad.append("전일비 0.00%(휴장 다음 날이 아니면 수집 의심)")
        out.append(("⚠ " if bad else "✓ ") + line + ((" → 차이 " + ", ".join(bad) + " — 날짜·장중 여부를 따져 맞는 쪽을 쓰고 리포트에 기준을 적을 것") if bad else ""))
    return out


def grade(S, say):
    """오늘의 등급 재료 — 판정은 글 쓰는 쪽이 설명서 규칙대로"""
    out = []
    big = [r for r in S if r["x"] >= 2.0]
    out.append(f"평소의 2배 넘게 움직인 것 {len(big)}개: " + (", ".join(f"{r['name']} {r['chg']:+.1f}{r['unit']}({r['x']:.1f}배)" for r in big) or "없음"))
    try:
        sh = (say or {}).get("shares") or {}
        out.append("say.json 주식 몫: " + " · ".join(f"{k} {v}" for k, v in list(sh.items())[:13]) + f" (asof {say.get('asof')})")
    except Exception:
        pass
    return out


def missing(data_path, S):
    try:
        raw = open(data_path, encoding="utf-8").read()
    except Exception as e:
        return [f"❌ {data_path} 못 읽음: {e}"]
    need = []
    for r in S:
        if r["x"] >= 2.0:
            need.append((r["name"], ALIAS.get(r["name"], [r["name"]]), f"{r['chg']:+.1f}{r['unit']} · 평소의 {r['x']:.1f}배 ({r['date']})"))
    sec = L(M + "sectors.json") or {}
    for r in sec.get("rows") or []:
        rel = (r.get("r1") or 0) - ((sec.get("spy") or {}).get("r1") or 0)
        if abs(r.get("r1") or 0) >= 3 or abs(rel) >= 2.5 or (r.get("rank") or 99) <= 3:
            why = f"하루 {r.get('r1'):+.1f}% · 5일 순위 {r.get('rank')}위({r.get('rank_chg'):+d})" if r.get("rank_chg") is not None else f"하루 {r.get('r1'):+.1f}%"
            need.append((f"{r['name']}({r['sym']})", [r["sym"], r["name"].split("·")[0]], "미국 " + why))
    for cc, m in ((L("archive/x/trend.json") or {}).get("mk") or {}).items():
        for x in (m.get("lead") or [])[:1]:
            need.append((f"{cc} 추세 1위 {x['name']}", [x["name"].split("·")[0]], "추세 주도 업종 1위"))
    ix = (L("archive/x/live_ix.json") or {}).get("ix") or {}
    for k, v in ix.items():
        if abs(v.get("chg") or 0) >= 2:
            need.append((v["name"], [v["name"], v["name"][:2]], f"하루 {v['chg']:+.1f}% ({v.get('asof')})"))
    out, seen = [], set()
    for name, keys, why in need:
        if name in seen:
            continue
        seen.add(name)
        if not any(k and k in raw for k in keys):
            out.append(f"🕳 {name} — {why} · 리포트 글에 없음")
    return out or ["✓ 크게 움직인 것·순위 3위 안·나라별 추세 1위가 모두 글에 있음"]


def main():
    H, latest, say = hist(), L(M + "latest.json"), L(M + "say.json")
    S = surprise(H)
    data = sys.argv[1] if len(sys.argv) > 1 else None
    prev = None
    fs = sorted(f for f in glob.glob("archive/mb/data/20*.json"))
    if fs:
        try:
            prev = open(fs[-1], encoding="utf-8").read()
        except Exception:
            pass
    P = print
    P("## 🚦 오늘의 등급 재료"); [P(" ", x) for x in grade(S, say)]
    P("\n## 📏 놀람 크기 (하루 움직임 ÷ 최근 60번 평소 흔들림 · 위 8개)")
    for r in S[:8]:
        P(f"  {r['name']}: {r['chg']:+.2f}{r['unit']} = 평소의 {r['x']:.1f}배 ({r['date']} · 표본 {r['n']})")
    P("\n## 🎯 오늘의 정상 범위"); [P(" ", x) for x in normal_range(H, latest)]
    P(f"\n## 🎵 주도주 차트 (어제 리포트 = {os.path.basename(fs[-1]) if fs else '없음'})"); [P(" ", x) for x in chart(prev)]
    P("\n## 🔁 숫자 두 곳 대조"); [P(" ", x) for x in two_source(H, latest)]
    if data:
        P(f"\n## 🕳 빠진 것 검사 ({data})"); [P(" ", x) for x in missing(data, S)]


if __name__ == "__main__":
    main()
