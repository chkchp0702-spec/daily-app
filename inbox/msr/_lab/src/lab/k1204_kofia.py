"""🔒 12/4 사모 라인업 보완 — 금융투자협회(dis.kofia.or.kr) 기준가를 오라클 서버(도쿄)에서 받아 보기 (k1204_kofia)
  왜: 11/27부터 GitHub 러너에서 금투협 접속이 막혀(ConnectTimeout) 앱의 📡 실측 사모 41개·🧮 추정(같은 운용사 공모) 줄이 11/26 에 멈춤
  하는 일: 11/26 ~ 오늘 평일마다 사모(kind 2) 전체 + 공모(kind 1, 사모 운용사 공모펀드만) 기준가를 받아 market/lab/k1204_kofia.json 으로
  daily-app products.py 가 금투협 직접 접속에 실패하면 이 파일(archive/mb 로 내려온 사본)로 pv_nav·pv_pub·pv_kofia 를 이어 붙임
  비밀 값 안 씀 · 공개 공시 자료만 · 매수 추천 아님
"""
from __future__ import annotations
import datetime as dt, html, json, os, re, signal, time, urllib.request
from pathlib import Path

OUT = Path("market/lab/k1204_kofia.json")
URL = "https://dis.kofia.or.kr/proframeWeb/XMLSERVICES/"
HOLD = "https://raw.githubusercontent.com/chkchp0702-spec/daily-app/main/archive/x/pv_hold.json"
KST = dt.timezone(dt.timedelta(hours=9))
signal.signal(signal.SIGALRM, lambda *_: (print("시간 초과 25분 — 스스로 끝냄", flush=True), os._exit(3)))
signal.alarm(25 * 60)


def num(s):
    try:
        return float(str(s).replace(",", ""))
    except Exception:
        return None


def q(d: str, kind: int) -> dict:
    body = ('<?xml version="1.0" encoding="utf-8"?><message><proframeHeader><pfmAppName>FS-DIS2</pfmAppName><pfmSvcName>DISFundStdPrcRateSO</pfmSvcName>'
            '<pfmFnName>select</pfmFnName></proframeHeader><systemHeader></systemHeader><DISCondFuncDTO>'
            f'<tmpV30>{d}</tmpV30><tmpV3></tmpV3><tmpV4></tmpV4><tmpV5></tmpV5><tmpV7>{kind}</tmpV7><tmpV11></tmpV11><tmpV12></tmpV12><tmpV50></tmpV50><tmpV51></tmpV51>'
            '</DISCondFuncDTO></message>')
    rq = urllib.request.Request(URL, data=body.encode("utf-8"), headers={"Content-Type": "text/xml", "Accept": "text/xml",
                                "Referer": "https://dis.kofia.or.kr/websquare/index.jsp", "User-Agent": "Mozilla/5.0"})
    t = urllib.request.urlopen(rq, timeout=120).read().decode("utf-8", "replace")
    g = lambda rec, k: (re.search(rf"<{k}>(.*?)</{k}>", rec, re.S) or [None, ""])[1]
    out = {}
    for rec in re.findall(r"<selectMeta>(.*?)</selectMeta>", t, re.S):
        c = g(rec, "tmpV13")
        if c:
            out[c] = {"co": html.unescape(g(rec, "tmpV1")), "n": html.unescape(g(rec, "tmpV2")), "nav": num(g(rec, "tmpV6")),
                      "d1": num(g(rec, "tmpV8")), "w1": num(g(rec, "tmpV10"))}
    return out


res = {"at": dt.datetime.now(KST).strftime("%Y-%m-%d %H:%M KST"), "ok": False, "err": [], "days": {}, "n1": {}, "last2": {}}
try:
    MGS = set(json.loads(urllib.request.urlopen(HOLD, timeout=30).read()).get("mg", {}).keys())
except Exception as e:
    MGS = set(); res["err"].append(f"pv_hold: {str(e)[:80]}")
today = dt.datetime.now(KST).date()
d = dt.date(2026, 11, 26)
t0 = time.time()
while d <= today:
    if d.weekday() < 5:
        day = {}
        for kind in (2, 1):
            try:
                rows = q(d.strftime("%Y%m%d"), kind)
                print(d, kind, len(rows), flush=True)
                if len(rows) > 100:
                    if kind == 1:
                        rows = {c: x for c, x in rows.items() if x["co"] in MGS}
                        for c, x in rows.items():
                            res["n1"][c] = [x["n"], x["co"]]
                    day[str(kind)] = {c: round(x["nav"], 2) for c, x in rows.items() if x.get("nav")}
                    if kind == 2:
                        res["last2"] = {"d": d.isoformat(), "i": {c: [x["nav"], x["d1"], x["w1"]] for c, x in rows.items() if x.get("nav")}}
            except Exception as e:
                res["err"].append(f"{d} kind{kind}: {type(e).__name__} {str(e)[:80]}")
                print("실패", d, kind, e, flush=True)
        if day.get("2"):
            res["days"][d.isoformat()] = day
    d += dt.timedelta(days=1)
res["ok"] = bool(res["days"])
res["sec"] = round(time.time() - t0)
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(res, ensure_ascii=False, separators=(",", ":")))
print("끝", res["ok"], "날짜", sorted(res["days"]), "오류", len(res["err"]), flush=True)
