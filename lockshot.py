#!/usr/bin/env python3
"""🔒 12/21 A12/21-2 잠금 화면 = 오늘의 주문서 (사용자 「진행해」)

하루 2번(KST 08:20 · 16:15 — 판정이 15:51 무렵 그날 종가로 바뀐 뒤) 아이폰 잠금 화면용 그림을 만든다.
  archive/lock/full.jpg  — 어두운 바탕 + 가운데 띠(그대로 배경화면으로)
  archive/lock/quiet.jpg — 가린 판(고객 앞): 시장 이름·몫 없이 「바뀐 곳 n곳 · 앱에서 확인」만
  archive/lock/band.png  — 투명 바탕 + 띠만(단축어 「이미지 오버레이」로 내 사진 위에 얹기)
  archive/lock/lock.json — 만든 시각 · 판정 날짜 · 줄 글
자료: archive/mb/market/say.json(정본 주식 몫 · 앱 한 목소리와 같은 원본) + archive/x/pb_today.json(주문 기록)
주문 계산은 pb1207.js ordModel 과 같은 방식(정본이 기록보다 새것이면 마지막 기록과 바로 비교 · 아니면 orders.chg).
자료가 36시간 넘게 묵었으면 「⚠️ 어제 판정 · 앱 열어 확인」 띠. 새 판정·새 계산 없음 · 매수·매도 권유 아님.
그림: Playwright(chromium) · 393×852 CSS × 3배 = 1179×2556(아이폰 15·16 Pro 화면).
"""
import json, os, sys, html, datetime as dt

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "archive", "lock")
KST = dt.timezone(dt.timedelta(hours=9))
MK1 = {"kospi": "코스피", "kosdaq": "코스닥", "sp500": "미국", "nasdaq": "미국", "nikkei": "닛케이", "shanghai": "상해",
       "shenzhen": "심천", "star50": "과창판", "chinext": "창업판", "hsi": "항셍", "hscei": "항셍 H주", "hstech": "항셍테크",
       "sox": "미 반도체"}
ORDER = ["kospi", "kosdaq", "sp500", "nasdaq", "nikkei", "shanghai", "shenzhen", "star50", "chinext", "hsi", "hscei", "hstech", "sox"]


def load(p):
    try:
        with open(os.path.join(ROOT, p), encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


def md(d):
    try:
        return "%d/%d" % (int(d[5:7]), int(d[8:10]))
    except Exception:
        return str(d or "")


def ease_keys():
    """🪜 12/22 앱 early.js __ease 와 같은 규칙 — 두 칸(0↔100%) 규칙이 선을 막 넘었으면 절반(50%) 먼저.
    종가가 3일 연속 선 위이거나 선보다 1% 넘게 위면 100%. 미국 포트는 제외."""
    B = load("archive/mb/market/bear.json") or {}
    out = set()
    for m in (B.get("markets") or []) + (B.get("more") or []):
        a = m.get("analog") or {}
        k = a.get("k")
        if k not in ("a50", "a200") or m.get("key") in ("sp500", "nasdaq") or m.get("cash") is None or 100 - m["cash"] < 100:
            continue
        lk = "m50" if k == "a50" else "m200"
        lv, c = m.get(lk) or 0, m.get("close") or 0
        if not (lv > 0 and c > lv):
            continue
        gap, run = (c / lv - 1) * 100, 1
        try:
            L = [x for x in (m.get("meet") or {}).get("lines", []) if x.get("k") == lk][0]
            h = L.get("hist") or []
            if h and abs(h[-1][0] / c - 1) < 0.005:
                run = 0
                for px, ln in reversed(h):
                    if px > ln:
                        run += 1
                    else:
                        break
                run = max(run, 1)
        except Exception:
            pass
        if run < 3 and gap < 1.0:
            out.add(m["key"])
    return out


def model(now):
    S = load("archive/mb/market/say.json") or {}
    P = load("archive/x/pb_today.json") or {}
    try:
        EZ = ease_keys()
    except Exception:
        EZ = set()
    if EZ:
        sh = S.get("shares") or {}
        for k in EZ:
            if sh.get(k) == 100:
                sh[k] = 50
        LG = P.get("shares_log") or {}
        if LG:
            last = sorted(LG)[-1]
            for k in EZ:
                if (LG[last] or {}).get(k) == 100:
                    LG[last][k] = 50
        for c in ((P.get("orders") or {}).get("chg") or []) + ((P.get("orders") or {}).get("last") or []):
            if c.get("k") in EZ and c.get("to") == 100:
                c["to"] = 50
    cur = {k: v for k, v in (S.get("shares") or {}).items() if v is not None}
    asof = S.get("asof") or (P.get("orders") or {}).get("asof") or ""
    LOG = P.get("shares_log") or {}
    O = P.get("orders") or {}
    ds = sorted(LOG)
    if ds and asof > ds[-1]:
        b = LOG[ds[-1]] or {}
        chg = [{"k": k, "from": b[k], "to": cur[k]} for k in ORDER if k in cur and b.get(k) is not None and b[k] != cur[k]]
    else:
        chg = list(O.get("chg") or [])
    seen, c2 = set(), []
    for c in chg:
        n = MK1.get(c["k"], c["k"])
        if n in seen:
            continue
        seen.add(n); c2.append(c)
    held = [(k, cur[k]) for k in ORDER if k in cur and k != "nasdaq" and cur[k] > 0]
    rest = [k for k in ORDER if k in cur and k != "nasdaq" and cur[k] == 0]
    # 묵음 판정: say.json 만든 시각(at, KST)이 36시간 넘게 지났으면
    stale = True
    try:
        at = dt.datetime.strptime(S.get("at", "")[:16], "%Y-%m-%d %H:%M").replace(tzinfo=KST)
        stale = (now - at).total_seconds() > 36 * 3600
    except Exception:
        pass
    kospi = next((m for m in (S.get("markets") or []) if m.get("key") == "kospi"), None)
    return {"asof": asof, "chg": c2, "held": held, "rest": rest, "stale": stale, "kospi": kospi, "word": S.get("word") or ""}


def lines(M, quiet=False):
    """띠에 들어갈 줄들(글자만) — 그림과 lock.json 이 같은 글을 씀"""
    L = {"head": "🧾 오늘의 주문서", "sub": (md(M["asof"]) + " 종가 판정") if M["asof"] else "판정 날짜 없음", "rows": [], "foot": ""}
    if M["stale"]:
        L["rows"].append(("warn", "⚠️ 어제 판정 · 앱 열어 확인"))
        L["rows"].append(("dim", "새 자료를 아직 못 받았어요"))
        return L
    ups = [c for c in M["chg"] if c["to"] > c["from"]]
    dns = [c for c in M["chg"] if c["to"] < c["from"]]
    if quiet:
        n = len(M["chg"])
        L["rows"].append(("up" if n else "ok", ("🔔 바뀐 곳 %d곳 · 앱에서 확인" % n) if n else "✋ 오늘 할 일 없음"))
        L["rows"].append(("dim", "담는 곳 %d · 쉬는 곳 %d" % (len(M["held"]), len(M["rest"]))))
        return L
    if ups:
        L["rows"].append(("up", "🟢 늘릴 곳 " + " · ".join("%s %d→%d%%" % (MK1.get(c["k"], c["k"]), c["from"], c["to"]) for c in ups)))
    if dns:
        L["rows"].append(("dn", "🔴 줄일 곳 " + " · ".join("%s %d→%d%%" % (MK1.get(c["k"], c["k"]), c["from"], c["to"]) for c in dns)))
    if not ups and not dns:
        L["rows"].append(("ok", "✋ 오늘 할 일 없음 — 어제와 같은 몫"))
    if M["held"]:
        L["rows"].append(("dim", "담는 곳 " + " · ".join("%s %d" % (MK1.get(k, k), v) for k, v in M["held"])))
    k = M["kospi"]
    if k and k.get("share") == 0 and k.get("dist") is not None and k.get("below"):
        L["rows"].append(("dim", "코스피 %s까지 %.1f%% (종가)" % (k.get("line_txt", "선"), k["dist"])))
    return L


CSS = """
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:393px;height:852px;font-family:'Noto Sans CJK KR','Noto Sans KR','Apple SD Gothic Neo',sans-serif;-webkit-font-smoothing:antialiased}
body.full{background:radial-gradient(120% 70% at 50% 20%,#1b2a4a 0%,#0b0f17 60%,#06080d 100%)}
body.band{background:transparent}
.wrap{position:absolute;left:18px;right:18px;top:300px}
.card{background:rgba(12,17,28,.80);border:1px solid rgba(255,255,255,.16);border-radius:26px;padding:18px 18px 14px;color:#f3f5fa;
 box-shadow:0 10px 40px rgba(0,0,0,.45)}
.hd{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.hd b{font-size:19px;font-weight:800;letter-spacing:-.3px}
.hd span{font-size:13px;color:#aeb6c8;white-space:nowrap}
body.band .card{box-shadow:none;background:rgba(12,17,28,.86)}
.r{margin-top:10px;font-size:20px;font-weight:800;line-height:1.3;letter-spacing:-.4px;word-break:keep-all}
.r.up{color:#ff6b6b}.r.dn{color:#5aa2ff}.r.ok{color:#e9edf6}.r.warn{color:#ffc145}
.r.dim{font-size:14px;font-weight:600;color:#c2c9d8;line-height:1.45;margin-top:8px}
.ft{margin-top:12px;font-size:13px;font-weight:600;color:#9aa3b6;display:flex;justify-content:space-between}
"""


def page(L, made, kind):
    rows = "".join('<p class="r %s">%s</p>' % (c, html.escape(t)) for c, t in L["rows"])
    return ("<!doctype html><html><head><meta charset='utf-8'><style>%s</style></head><body class='%s'><div class='wrap'><div class='card'>"
            "<div class='hd'><b>%s</b><span>%s</span></div>%s"
            "<div class='ft'><span>CH Investing · %s 만듦</span><span>참고용 · 권유 아님</span></div></div></div></body></html>") % (
        CSS, "band" if kind == "band" else "full", html.escape(L["head"]), html.escape(L["sub"]), rows, html.escape(made))


def main():
    now = dt.datetime.now(KST)
    M = model(now)
    made = "%d/%d %02d:%02d" % (now.month, now.day, now.hour, now.minute)
    Lf, Lq = lines(M), lines(M, quiet=True)
    os.makedirs(OUT, exist_ok=True)
    from playwright.sync_api import sync_playwright
    from PIL import Image
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=3)
        pg = ctx.new_page()
        for name, L, kind in (("full", Lf, "full"), ("quiet", Lq, "full"), ("band", Lf, "band")):
            pg.set_content(page(L, made, kind))
            pg.wait_for_timeout(200)
            raw = os.path.join(OUT, "_" + name + ".png")
            pg.screenshot(path=raw, omit_background=(kind == "band"))
            im = Image.open(raw)
            if kind == "band":   # 투명 띠 — 256색으로 줄여 ~30KB
                im.quantize(colors=256, method=Image.FASTOCTREE).save(os.path.join(OUT, "band.png"), optimize=True)
            else:                # 바탕 그림 — JPEG(1.6MB → ~120KB · 하루 두 번 커밋이라 저장소 무게)
                im.convert("RGB").save(os.path.join(OUT, name + ".jpg"), quality=88)
            os.remove(raw)
        b.close()
    meta = {"at": now.strftime("%Y-%m-%d %H:%M"), "asof": M["asof"], "stale": M["stale"],
            "full": [t for _, t in Lf["rows"]], "quiet": [t for _, t in Lq["rows"]],
            "note": "🔒 잠금 화면 그림(A12/21-2) · say.json 정본 몫 + pb_today 주문 기록 그대로 · 새 판정 없음 · 매수·매도 권유 아님"}
    with open(os.path.join(OUT, "lock.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)
    print(json.dumps(meta, ensure_ascii=False))


if __name__ == "__main__":
    sys.exit(main())
