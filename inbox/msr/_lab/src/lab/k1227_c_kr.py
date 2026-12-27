"""🧩 12/27 계산 조각 — 실적 서프라이즈 묶음 kr (받아 둔 발표일 파일로 k1226_sue 계산만). 결과: market/lab/k1227_sue_kr.json"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1227_lib as L
import k1226_sue as S
S.earn_dates = lambda tks, budget=0: L.load_earn("kr")
S.MARKETS = ("kr",); S.LIMIT = 400; S.OUT = "market/lab/k1227_sue_kr.json"
main = S.main
if __name__ == "__main__":
    S.main()
