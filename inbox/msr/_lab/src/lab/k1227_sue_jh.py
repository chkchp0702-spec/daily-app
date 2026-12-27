"""📣 12/27 3회차 — 실적 서프라이즈 묶음(k1226_sue 를 불러 시장만 바꿔 돌림): ("jp", "hk"). 결과: market/lab/k1227_sue_jh.json"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1226_sue as S
S.MARKETS = ("jp", "hk"); S.LIMIT = 800; S.OUT = "market/lab/k1227_sue_jh.json"
main = S.main
if __name__ == "__main__":
    S.main()
