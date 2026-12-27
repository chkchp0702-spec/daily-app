"""🧩 12/27 계산 조각 — 실적 서프라이즈 묶음 한국(가벼운 판: 우연 검사 뒤섞기는 빼고 표만 — k1227_c_kr 가 3분을 넘겨 결과 없이 사라져서). 결과: market/lab/k1227_sue_kr.json"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1227_lib as L
import k1226_sue as S
S.earn_dates = lambda tks, budget=0: L.load_earn("kr")
S.CAND = {}          # 뒤섞기 우연 검사·합격 판정은 건너뜀(표를 보고 기준에 닿을 때만 따로 돌림)
S.MARKETS = ("kr",); S.LIMIT = 300; S.OUT = "market/lab/k1227_sue_kr.json"
if __name__ == "__main__":
    S.main()
