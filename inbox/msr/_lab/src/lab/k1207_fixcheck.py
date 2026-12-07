"""🔎 12/7 10시 — 서버 저장소의 src/build_report.py 에 fix1207(시장별 지금 규칙 미국 두 줄 = 💼 포트 규칙)이 들어갔는지 읽기만 함"""
import json, os, subprocess
t = open("src/build_report.py", encoding="utf-8").read()
log = subprocess.run(["git", "log", "-5", "--format=%h %ci %s"], capture_output=True, text=True).stdout
os.makedirs("market/lab", exist_ok=True)
json.dump({"has_fix": "fix1207" in t, "log": log}, open("market/lab/k1207_fixcheck.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("fix1207", "fix1207" in t); print(log)
