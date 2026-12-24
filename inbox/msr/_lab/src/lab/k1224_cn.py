"""🇨🇳 12/24 — k1224_dip · k1224_thrust 의 중국 본토·중국 기술 칸만 다시(첫 실행은 견줄 지수 000300.SS 를 못 받아 빠짐 → 상해종합 000001.SS 로)
방식·합격선은 두 스크립트 그대로. 결과: market/lab/k1224_cn.json = {"dip": {cn, cnt}, "thrust": {cn, cnt}}
"""
import json, os, sys, datetime as dt
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1224_dip as DP, k1224_thrust as TH

OUT = "market/lab/k1224_cn.json"
R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "dip": {}, "thrust": {}}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
for key in ("cn", "cnt"):
    for nm, mod in (("dip", DP), ("thrust", TH)):
        try:
            R[nm][key] = mod.run(key)
        except Exception as e:
            import traceback; traceback.print_exc()
            R[nm][key] = {"err": repr(e)[:300]}
        json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1); print(key, nm, "끝", flush=True)
