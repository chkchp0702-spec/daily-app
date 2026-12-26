"""📣 12/26 3회차 — 실적 서프라이즈 묶음(k1226_sue 를 불러 시장만 바꿔 돌림): ("jp", "hk", "cn"). 결과: market/lab/k1226_sue_as.json"""
import os, sys, signal
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1226_sue as S
try:
    signal.alarm(900)
except Exception:
    pass
S.MARKETS = ("jp", "hk", "cn"); S.OUT = "market/lab/k1226_sue_as.json"
main = S.main
if __name__ == "__main__":
    S.main()
