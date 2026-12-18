"""
⏰ 지킴이 — GitHub 예약 실행(schedule)이 자주 빠지거나 몇 시간 늦어서, 하루를 4교대로 나눠
   한 번 켜지면 그 교대 시간(약 6시간) 동안 깨어 있으면서 정해진 시각에 워크플로를 직접 돌린다.
   - 같은 워크플로가 최근 N분 안에 이미 돌았으면(원래 예약이 제때 돈 경우) 건너뛴다.
   - 같은 교대의 지킴이가 이미 돌고 있으면 바로 끝낸다.
   python keeper.py            (keeper.yml)
"""
import datetime as dt
import json
import os
import sys
import time
import urllib.request

KST = dt.timezone(dt.timedelta(hours=9))
REPO = os.environ.get("GITHUB_REPOSITORY", "chkchp0702-spec/daily-app")
TOKEN = os.environ.get("GH_TOKEN", "")
RUN_ID = os.environ.get("GITHUB_RUN_ID", "")
API = "https://api.github.com/repos/" + REPO

# (KST 시각, 워크플로, 평일만?, 입력, 최근 몇 분 안에 돌았으면 건너뛰기)
JOBS = [("05:47", "opprice.yml", False, None, 120), ("06:27", "opprice.yml", False, None, 120),
        ("07:23", "collect.yml", False, None, 12), ("07:40", "collect.yml", False, None, 12), ("06:50", "regime.yml", False, None, 60), ("07:05", "collect.yml", False, None, 12), ("07:55", "collect.yml", False, None, 8), ("06:05", "collect.yml", False, None, 12),
        ("08:05", "collect.yml", False, None, 12), ("08:35", "collect.yml", False, None, 12), ("09:25", "collect.yml", False, None, 12),
        ("09:43", "collect.yml", False, None, 12), ("15:13", "collect.yml", False, None, 12), ("16:33", "collect.yml", False, None, 12),
        ("16:20", "opprice.yml", True, None, 60), ("17:10", "regime.yml", True, None, 60), ("21:53", "collect.yml", False, None, 12),
        ("20:17", "watch.yml", False, None, 20)]
# 장중 나침반: 10분마다 — 아시아(한·일·중·홍) 09:03~17:53, 미국 22:03~06:53 (미국 장 시간 판정은 live_world.py 가 뉴욕 시각으로 함)
JOBS += [(f"{h:02d}:{m:02d}", "live.yml", True, None, 7) for h in range(9, 18) for m in range(3, 60, 10)]
JOBS += [(f"{h:02d}:{m:02d}", "live.yml", False, None, 7) for h in (22, 23, 0, 1, 2, 3, 4, 5, 6) for m in range(3, 60, 10)]
JOBS += [(f"{h:02d}:35", "watch.yml", True, None, 20) for h in range(9, 16)]
JOBS += [(f"{h:02d}:47", "watch.yml", True, None, 20) for h in (22, 23, 0, 1, 2, 3, 4, 5)]
# 밤 작업 (GitHub 예약이 몇 시간씩 늦게 뜨는 걸 막음): 신호 종목 PDF · 전 종목 PDF · 뉴스
JOBS += [("23:21", "oppdf.yml", False, None, 20), ("00:11", "oppdf-all.yml", False, None, 180), ("00:21", "opnews.yml", False, None, 180), ("02:41", "opest.yml", False, None, 120)]
JOBS += [(f"{h:02d}:12", "feedback.yml", False, None, 30) for h in list(range(5, 24)) + [0, 1, 2, 3, 4]]   # 의견함 (ntfy 첨부는 3시간만 보관)
# 🩺 건강검진: 예약 16:30 이 자주 빠짐(10/11 은 23:15 에 뜸 · 10/12 은 안 뜸) → 16:47 자가 업그레이드 전에 끝나도록 16:25 직접
JOBS += [("16:00", "health.yml", False, None, 120)]   # 10/29 깊은 검진은 35분쯤 걸림 → 16:00 에 켜야 16:47 자가 업그레이드 전에 끝남
# 🎲 시장확률: 매시 예약이 새벽에 자주 빠짐(10/15 05:12 뒤로 안 뜸) → 한국·아시아 장 열기 전 두 번 + 마감 직후 직접
JOBS += [("07:42", "prob.yml", True, None, 25), ("08:38", "prob.yml", True, None, 25), ("15:52", "prob.yml", True, None, 15), ("17:22", "prob.yml", True, None, 15)]
# 10/19 사용자 「08:38 기준이 장중 9:46까지 남아 있어 — 일일이 말 안 해도 되게」: 매시 12분 예약이 통째로 빠짐(09:12 안 뜸)
#   → 🎲 시장확률은 매시 14분 직접(최근 45분 안에 돌았으면 건너뜀) · 개장 직후 09:06 한 번 더
#   → 🧭 섹터·종목 확률(prob_sec)·🛍️ 상품도 예약 시각 2분 뒤 직접 (예약이 제때 돌면 건너뜀)
JOBS += [(f"{h:02d}:14", "prob.yml", False, None, 45) for h in range(24)] + [("09:06", "prob.yml", True, None, 20)]
JOBS += [("06:42", "prob_sec.yml", True, None, 40), ("09:52", "prob_sec.yml", True, None, 40), ("16:22", "prob_sec.yml", True, None, 40), ("17:42", "prob_sec.yml", True, None, 40)]
JOBS += [("07:43", "products.yml", True, None, 30), ("09:49", "products.yml", True, None, 30), ("12:19", "products.yml", True, None, 30)]
# 🧠 11/30 서버 자료 받기(mbpull) — GitHub 예약이 주말에 6번만 떠서(11/28~29) 지킴이가 직접 켬
#   매일 07~09시·18~22시(live 공백) + 주말은 09~18시도 · 최근 25분 안에 돌았으면 건너뜀
JOBS += [(f"{h:02d}:{m:02d}", "mbpull.yml", False, None, 25) for h in (7, 8, 18, 19, 20, 21) for m in (13, 43)]
JOBS += [(f"{h:02d}:{m:02d}", "mbpull.yml", False, "주말만", 25) for h in range(9, 18) for m in (13, 43)]
# 📐 12/2 딜러 감마(gex) — GitHub 예약이 12/1 13:07Z~21:33Z 5번 통째로 빠져 12/1 마감 값이 안 잡힘 → 지킴이가 직접 켬
#   06:40(미국 마감 뒤 close) · 02:40(뉴욕 정오 무렵 장중) · 최근 120분 안에 돌았으면 건너뜀 · 주말은 gex.py 가 금요일 값으로 덮어씀
JOBS += [("06:40", "gex.yml", False, None, 120), ("02:40", "gex.yml", False, None, 120)]
# 🔧 12/18 앱 화면 올리기(pages) — 자동 실행의 push 는 pages 를 못 깨움. 장중·밤엔 live.yml 이 끝날 때 직접 켜고,
#   live 가 안 도는 시간(아침 7~8시 · 저녁 18~21시 · 주말 낮)엔 지킴이가 30분마다 켬(최근 20분 안에 올렸으면 건너뜀)
JOBS += [(f"{h:02d}:{m:02d}", "pages.yml", False, None, 20) for h in (7, 8, 18, 19, 20, 21) for m in (19, 49)]
JOBS += [(f"{h:02d}:{m:02d}", "pages.yml", False, "주말만", 20) for h in range(9, 18) for m in (19, 49)]
# 교대: [시작, 끝) KST 시
SHIFTS = [(4, 10), (10, 16), (16, 22), (22, 28)]


def api(path, method="GET", body=None):
    req = urllib.request.Request(API + path, method=method, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Authorization": "Bearer " + TOKEN, "Accept": "application/vnd.github+json", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        t = r.read()
    return json.loads(t) if t else {}


def log(*a):
    print(dt.datetime.now(KST).strftime("%H:%M:%S"), *a, flush=True)


def recent(wf, minutes):
    try:
        runs = api(f"/actions/workflows/{wf}/runs?per_page=3").get("workflow_runs", [])
    except Exception as e:
        log("조회 실패", wf, e)
        return False
    now = dt.datetime.now(dt.timezone.utc)
    for r in runs:
        t = dt.datetime.fromisoformat(r["created_at"].replace("Z", "+00:00"))
        if (now - t).total_seconds() < minutes * 60:
            return True
    return False


def other_keeper(shift_start):
    """같은 교대의 다른 지킴이가 이미 돌고 있나"""
    try:
        runs = api("/actions/workflows/keeper.yml/runs?status=in_progress&per_page=10").get("workflow_runs", [])
    except Exception:
        return False
    for r in runs:
        if str(r["id"]) == RUN_ID:
            continue
        t = dt.datetime.fromisoformat(r["created_at"].replace("Z", "+00:00")).astimezone(KST)
        h = t.hour + (24 if t.hour < 4 else 0)
        if shift_start <= h < shift_start + 6:
            return True
    return False


def main():
    now = dt.datetime.now(KST)
    h = now.hour + (24 if now.hour < 4 else 0)
    sh = next(((a, b) for a, b in SHIFTS if a <= h < b), None)
    if not sh:
        log("교대 시간 아님")
        return
    if other_keeper(sh[0]):
        log("같은 교대 지킴이가 이미 돌고 있음 — 끝")
        return
    base = (now - dt.timedelta(days=1 if now.hour < 4 else 0)).replace(hour=0, minute=0, second=0, microsecond=0)
    todo = []
    for hm, wf, wk, inp, skip in JOBS:
        hh, mm = map(int, hm.split(":"))
        hx = hh + (24 if hh < 4 else 0)
        if not (sh[0] <= hx < sh[1]):
            continue
        at = base + dt.timedelta(hours=hx, minutes=mm)
        if wk and at.weekday() >= 5:
            continue
        if inp == "주말만":
            if at.weekday() < 5:
                continue
            inp = None
        if at < now - dt.timedelta(minutes=20):        # 20분 넘게 지난 건 건너뜀 (늦게 켜진 경우)
            continue
        todo.append((at, wf, inp, skip))
    todo.sort()
    log(f"교대 {sh[0]}~{sh[1]}시 · 할 일 {len(todo)}개")
    end = base + dt.timedelta(hours=sh[1])
    for at, wf, inp, skip in todo:
        wait = (at - dt.datetime.now(KST)).total_seconds()
        if wait > 0:
            if dt.datetime.now(KST) + dt.timedelta(seconds=wait) > end + dt.timedelta(minutes=5):
                break
            time.sleep(wait)
        if recent(wf, skip):
            log("이미 돌았음 ·", at.strftime("%H:%M"), wf)
            continue
        try:
            api(f"/actions/workflows/{wf}/dispatches", "POST", {"ref": "main", **({"inputs": inp} if inp else {})})
            log("실행 ·", at.strftime("%H:%M"), wf)
        except Exception as e:
            log("실행 실패", wf, e)
    # 이어달리기: GitHub 예약(schedule)이 통째로 빠지는 일이 잦아(10/7 10시 교대 4번 다 안 뜸)
    #   교대가 끝나면 다음 교대 지킴이를 직접 켠다. (예약도 남겨 두고, 같은 교대 중복은 other_keeper 가 막음)
    wait = (end - dt.datetime.now(KST)).total_seconds() + 20
    if 0 < wait < 3600:
        time.sleep(wait)
    try:
        api("/actions/workflows/keeper.yml/dispatches", "POST", {"ref": "main"})
        log("다음 교대 지킴이 켬")
    except Exception as e:
        log("다음 교대 켜기 실패", e)
    log("교대 끝")


if __name__ == "__main__":
    main()
