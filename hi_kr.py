"""🔝 12/20 「센 업종에서 1년 고점 근처」 칸용 값 (사용자 「네 추천대로」 · 검증 market/lab/k1220_pickrank 통과)
   archive/x/flow_kr.json 의 종목마다 hd = 「지금 ÷ 1년 최고 종가 − 1」(% · 야후 수정주가 종가) 를 붙이고, ix20 = 코스피·코스닥 20일 등락을 넣는다.
   flow_kr.py 와 따로 돎(수급 받기가 막혀도 이 값은 받고, 이게 막혀도 수급은 그대로) · 절반도 못 받으면 아무것도 안 바꿈(앱은 그 칸을 안 그림)
   돈·AI 안 씀. 사용: python -u hi_kr.py"""
import json, os, signal, sys

P = "archive/x/flow_kr.json"


def _bye(*_):
    print("hi_kr: 시간 초과 — 아무것도 안 바꾸고 끝냄", flush=True); os._exit(0)


def main():
    try:
        signal.signal(signal.SIGALRM, _bye); signal.alarm(420)
    except Exception:
        pass
    d = json.load(open(P, encoding="utf-8"))
    S = d.get("stocks") or []
    import yfinance as yf
    sym = [s["c"] + (".KQ" if s["m"] == "Q" else ".KS") for s in S]
    hd = {}
    for i in range(0, len(sym), 50):
        part = sym[i:i + 50]
        try:
            df = yf.download(part, period="1y", interval="1d", auto_adjust=True, progress=False, group_by="ticker", threads=True, timeout=20)
        except Exception as e:
            print("묶음 실패", part[:2], str(e)[:80], flush=True); continue
        for t in part:
            try:
                col = df[t]["Close"].dropna()
                if len(col) < 120:
                    continue
                v = (float(col.iloc[-1]) / float(col.max()) - 1) * 100
                if -95 < v <= 0.0001:
                    hd[t[:6]] = round(min(v, 0.0), 1)
            except Exception:
                pass
        print("받음", min(i + 50, len(sym)), "/", len(sym), "→", len(hd), flush=True)
    ix = {}
    for k, t in (("P", "^KS11"), ("Q", "^KQ11")):
        try:
            c = yf.download(t, period="3mo", interval="1d", auto_adjust=False, progress=False, threads=False, timeout=20)["Close"].dropna()
            c = c.iloc[:, 0] if hasattr(c, "columns") else c
            if len(c) > 21:
                ix[k] = round((float(c.iloc[-1]) / float(c.iloc[-21]) - 1) * 100, 1)
        except Exception as e:
            print("지수 실패", t, str(e)[:80], flush=True)
    print("hi_kr: 고점 값", len(hd), "/", len(S), "· 지수 20일", ix, flush=True)
    if len(hd) < max(100, len(S) // 2) or len(ix) < 2:
        print("hi_kr: 자료 부족 — 안 바꿈", flush=True); return 0
    d2 = json.load(open(P, encoding="utf-8"))   # 그 사이 수급 파일이 바뀌었으면 새 것에 붙임
    for s in d2.get("stocks") or []:
        if s["c"] in hd:
            s["hd"] = hd[s["c"]]
        else:
            s.pop("hd", None)
    d2["ix20"] = ix
    json.dump(d2, open(P, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
