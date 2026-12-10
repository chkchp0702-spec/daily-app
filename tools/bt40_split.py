"""📏 40주선 결과 나누기 (12/10)
bt40.json(1.5MB)을 휴대폰이 한 번에 받다 끊기면 화면이 「불러오는 중…」에서 멈췄음.
→ 첫 화면용 가벼운 파일(bt40_lite.json, 약 0.2MB) + 종목 탭할 때만 받는 종목별 파일(bt40_d/티커.json)로 나눔.
   원본 bt40.json 은 그대로 둠(다른 곳·예전 화면 호환).
사용: python tools/bt40_split.py   (bt40.py 끝에서 저절로 부름)
"""
import json, os, re, sys

HEAVY = ("curve", "years_tbl", "trades")


def safe(tk):
    return re.sub(r"[^0-9A-Za-z._-]", "_", tk)


def split(src="archive/x/bt40.json"):
    base = os.path.dirname(src)
    d = json.load(open(src, encoding="utf-8"))
    ddir = os.path.join(base, "bt40_d")
    os.makedirs(ddir, exist_ok=True)
    keep = set()
    lite = dict(d)
    lite["rows"] = []
    for r in d.get("rows", []):
        lite["rows"].append({k: v for k, v in r.items() if k not in HEAVY})
        fn = safe(r["tk"]) + ".json"
        keep.add(fn)
        with open(os.path.join(ddir, fn), "w", encoding="utf-8") as f:
            json.dump({k: r.get(k) for k in ("tk",) + HEAVY}, f, ensure_ascii=False, separators=(",", ":"))
    for fn in os.listdir(ddir):   # 빠진 종목 파일 정리
        if fn.endswith(".json") and fn not in keep:
            os.remove(os.path.join(ddir, fn))
    with open(os.path.join(base, "bt40_lite.json"), "w", encoding="utf-8") as f:
        json.dump(lite, f, ensure_ascii=False, separators=(",", ":"))
    print("bt40_split:", len(keep), "종목 ·", os.path.getsize(os.path.join(base, "bt40_lite.json")) // 1024, "KB")


if __name__ == "__main__":
    split(*sys.argv[1:])
