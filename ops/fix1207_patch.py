"""🩹 12/7 아침 리포트 「🔁 시장별 지금 규칙」 미국 두 줄 = 💼 포트 규칙과 같은 말로 (사용자 「ㅇㅇ」 12/7 09:27)

까닭: rules_now() 가 S&P500·나스닥 줄을 닮은 장 규칙(bear.json analog)대로 「주식 0%」로 그림.
      같은 리포트 배분표·say.json·앱은 💼 포트 규칙(200일선 아래 3일이면 절반 · 나머지는 20일선 반등 날)대로 「주식 100%」.
      11/24 결정 「미국 줄은 포트 규칙과 같은 말로」를 이 카드에도 적용 — 숫자는 say.json us(원본 하나)에서만 가져옴.
고치는 곳: src/build_report.py rules_now() 한 곳 (카드·요약본 주식 몫 줄·카톡 「지금 규칙」 줄이 다 이 값을 씀)
같은 내용이 이미 들어가 있으면 아무것도 안 함.
"""
import sys, re
from pathlib import Path

p = Path(sys.argv[1] if len(sys.argv) > 1 else "src/build_report.py")
t = p.read_text(encoding="utf-8")
if "fix1207" in t:
    print("이미 고쳐져 있음 — 그대로"); sys.exit(0)

A = '''        return {}
    rows = []
    for m in (B.get("markets") or []) + (B.get("more") or []):'''
B_ = '''        return {}
    # 🩹 fix1207 (12/7 사용자 「ㅇㅇ」): 미국(S&P500·나스닥) 줄은 💼 포트 규칙과 같은 말 — say.json us 하나에서
    try:
        U = json.loads((ROOT / "market" / "say.json").read_text(encoding="utf-8")).get("us") or {}
    except Exception:
        U = {}
    UK = set(U.get("keys") or []) if U.get("share") is not None else set()
    rows = []
    for m in (B.get("markets") or []) + (B.get("more") or []):'''
C = '''                     "next": a.get("next") or "", "chg": (m.get("cash_old") is not None and m.get("cash_old") != m.get("cash"))})
    return {"at": B.get("at"), "rows": rows}'''
D = '''                     "next": a.get("next") or "", "chg": (m.get("cash_old") is not None and m.get("cash_old") != m.get("cash"))})
        if m.get("key") in UK:
            rows[-1].update(stock=U["share"], next=("S&P500 " + U["cond"]) if U.get("cond") else "",
                            rule="💼 포트 규칙(3일 확인 · 절반씩)")
    return {"at": B.get("at"), "rows": rows}'''
if t.count(A) != 1 or t.count(C) != 1:
    print("❌ 고칠 자리를 못 찾음(코드가 바뀐 듯) — 아무것도 안 바꿈"); sys.exit(3)
t = t.replace(A, B_).replace(C, D)
p.write_text(t, encoding="utf-8")
print("✅ rules_now 미국 두 줄 = 💼 포트 규칙")
