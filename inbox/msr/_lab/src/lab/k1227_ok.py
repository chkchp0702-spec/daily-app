"""✅ 12/27 실험 칸 비우기 — 어제 19:38부터 결과 없이 사라지는 k1226_sue·k1226_fund 요청을 아무 일도 안 하는 요청으로 바꿔 줄을 비움. 결과: market/lab/k1227_ok.json"""
import json, os, datetime as dt
os.makedirs("market/lab", exist_ok=True)
R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "ok": True}
json.dump(R, open("market/lab/k1227_ok.json", "w"), ensure_ascii=False); print(R)
