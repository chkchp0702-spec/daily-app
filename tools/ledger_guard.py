"""🔒 미국 몫 단계 지킴이 (12/18 사용자 「오늘이랑 시황이 같은 말 하고 있는거 맞아?」)

왜: 서버 fetch 의 us_cut.py 가 12/18 06:18·09:02 에 「나머지 절반도 현금(down_all)」으로 바꿨는데 그 장부(ledger.json)가 저장되지 않음
    → 뒤이어 도는 bear-fast·아침 리포트가 옛 장부를 읽어 「절반」으로 되돌림(0% → 50% → 0%). 오늘 0% · 시황 절반으로 갈린 원인.
하는 일: live.yml 이 서버 자료를 받은 뒤, us_cut.py 와 똑같은 규칙(11/24 사용자 「2번」)을 서버 숫자(say.json facts · us_regime A · conc up)로 다시 보고
    장부 단계가 뒤처져 있으면 고친 장부를 받은편지함(inbox/msr/_morning)에 넣음. 새 규칙을 만들지 않음 · 단계가 맞으면 아무것도 안 함.
안전: ① 아침 채널에 아직 안 가져간 것이 있으면 다음 회차로 ② 숫자가 하나라도 없으면 안 함 ③ skeleton·allocation·change_note 만 바꿈.
사용: python3 tools/ledger_guard.py [--dry]
"""
import datetime as dt
import json
import os
import sys

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MB = os.path.join(APP, "archive", "mb")
BOX = os.path.join(APP, "inbox", "msr", "_morning")
DOWNS = ("down", "down_half", "down_all")
KEY = {"up": "up", "down": "down", "down_half": "half", "down_all": "all"}


def jread(p):
    try:
        with open(p, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


def decide(L, say, regime, conc, today):
    """(새 단계, 이유, cut) — 그대로면 (None, 까닭, None)"""
    sk = L.get("skeleton") or {}
    now, cut = sk.get("now"), dict(sk.get("cut") or {})
    f = ((say or {}).get("facts") or {}).get("sp500") or {}
    up, A = ((conc or {}).get("regime") or {}).get("up"), (regime or {}).get("A")
    if now not in DOWNS or not isinstance(up, bool) or not isinstance(A, bool):
        return None, "해당 없음 또는 자료 없음", None
    if up:
        return "up", "🟢 판정 바뀜 — S&P500 200일선 위 3일 · 미국 주식 칸 전부 복귀", {}
    if not A:
        return (None, "그대로", None) if now == "down" else ("down", "셋 다 겹친 장이 풀림 — 보통 🔴 뼈대(현금 26·금 11)로", {})
    c, m20, m200, asof = (f.get(k) for k in ("close", "m20", "m200", "asof"))
    if not (c and m20 and m200 and asof):
        return None, "S&P500 숫자 없음", None
    if now == "down":
        return "down_half", "셋 다 겹친 장 + S&P500 200일선 아래 — 미국 주식 몫 절반 현금으로", {"from": today, "asof": asof, "half_at": today, "all_at": None, "stage": 1}
    if now == "down_half" and asof > (cut.get("asof") or cut.get("from") or "9999") and m20 < c < m200:
        cut.update(all_at=asof, stage=2)
        return "down_all", f"S&P500 이 20일선 위로 반등({asof}) — 나머지 절반도 현금으로 · 200일선 위 3일이면 전부 복귀", cut
    return None, "그대로", None


def apply(L, want, why, cut, today):
    sk = L["skeleton"]
    tgt = sk[KEY[want]]
    for a in L.get("allocation") or []:
        if a["name"] in tgt:
            a["pct"] = tgt[a["name"]]
    sk["now"] = want
    if want in ("down_half", "down_all"):
        sk["cut"] = cut
    else:
        sk.pop("cut", None)
    cn = L.get("change_note") or {}
    prev = cn.get("why") if cn.get("date") == today else ""
    prev = (prev or "").split(" · 뼈대: ")[0]   # 아침 글의 「뼈대: … 판정 대기」는 이제 틀린 말
    L["change_note"] = {"date": today, "why": (prev + " · " if prev else "") + why}
    return L


def main():
    k = dt.datetime.now(dt.timezone(dt.timedelta(hours=9)))
    today = k.strftime("%Y-%m-%d")
    L = jread(os.path.join(MB, "ledger", "ledger.json"))
    if not L:
        print("🔒 장부 없음"); return 0
    g = lambda n: jread(os.path.join(MB, "market", n))
    want, why, cut = decide(L, g("say.json"), g("us_regime.json"), g("conc.json"), today)
    if not want:
        print("🔒 장부 단계", (L.get("skeleton") or {}).get("now"), "·", why); return 0
    man = jread(os.path.join(BOX, "manifest.json")) or {}
    st = jread(os.path.join(MB, "inbox_status_morning.json")) or {}
    if man.get("id") != st.get("id"):
        print("🔒 아침 채널에 안 가져간 것이 있음 — 다음 회차에", man.get("id"), st.get("id")); return 0
    print("🔒", L["skeleton"]["now"], "→", want, "|", why)
    if "--dry" in sys.argv:
        return 0
    apply(L, want, why, cut, today)
    os.makedirs(os.path.join(BOX, "ledger"), exist_ok=True)
    with open(os.path.join(BOX, "ledger", "ledger.json"), "w", encoding="utf-8") as fo:
        fo.write(json.dumps(L, ensure_ascii=False, indent=1) + "\n")
    with open(os.path.join(BOX, "manifest.json"), "w", encoding="utf-8") as fo:
        json.dump({"id": k.strftime("%Y%m%d-%H%M-guard"), "at": k.strftime("%Y-%m-%d %H:%M"), "files": ["ledger/ledger.json"], "jobs": [], "fcbase": [],
                   "note": "🔒 장부 단계 맞춤(ledger_guard): " + why}, fo, ensure_ascii=False, indent=1)
    return 0


if __name__ == "__main__":
    sys.exit(main())
