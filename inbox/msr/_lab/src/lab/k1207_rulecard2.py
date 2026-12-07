"""🔎 12/7 아침(2차 · rules9 만드는 곳) — 아침 리포트의 「🔁 시장별 지금 규칙」 카드가 어디서 무슨 값으로 그려지는지 읽기만 함(코드·자료 안 바꿈)
까닭: 이 카드는 S&P500·나스닥을 닮은 장 규칙(analog_pick)대로 「주식 0%」로 그리는데, 같은 리포트의 배분표·say.json·앱은
      💼 포트 규칙(200일선 아래 3일이면 절반)대로 「주식 100%」 — 11/24 「미국 줄은 포트 규칙과 같은 말로」 결정과 어긋남.
하는 일: 저장소 안 .py · .j2 · .html 중 카드 문구가 든 파일을 찾아, 그 둘레 코드와 카드가 읽는 자료 칸 이름을 market/lab/k1207_rulecard.json 에 적음.
"""
import json, os, re

OUT = "market/lab/k1207_rulecard2.json"
KEYS = ["rules9", "시장별 지금 규칙", "닮았던 때에서", "analog_pick", "say.json"]
res = {"hits": [], "files": {}}
for root, dirs, files in os.walk("."):
    dirs[:] = [d for d in dirs if d not in (".git", "node_modules", "archive", "data", "reviews", "feeds") and not d.startswith(".")]
    for f in files:
        if not f.endswith((".py", ".j2", ".html", ".jinja", ".css")):
            continue
        p = os.path.join(root, f)[2:]
        if p.startswith("market/"):
            continue
        try:
            t = open(p, encoding="utf-8").read()
        except Exception:
            continue
        found = [k for k in KEYS if k in t]
        if not found:
            continue
        lines = t.split("\n")
        res["hits"].append({"file": p, "keys": found, "lines": len(lines)})
        if not any(k in t for k in KEYS[:2]):
            # analog_pick·say.json 만 나오는 파일은 그 줄 둘레만
            snip = []
            for i, ln in enumerate(lines):
                if "analog_pick" in ln or "say.json" in ln:
                    snip.append({"at": i + 1, "code": "\n".join(lines[max(0, i - 6):i + 12])})
            res["files"][p] = {"snips": snip[:12]}
            continue
        if len(t) < 25000 and not p.startswith("src/lab/"):
            res["files"][p] = {"full": t}
        else:
            snip = []
            for i, ln in enumerate(lines):
                if any(k in ln for k in KEYS[:2]):
                    snip.append({"at": i + 1, "code": "\n".join(lines[max(0, i - 40):i + 60])})
            res["files"][p] = {"snips": snip[:6]}
os.makedirs("market/lab", exist_ok=True)
json.dump(res, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("hits", [h["file"] for h in res["hits"]])
