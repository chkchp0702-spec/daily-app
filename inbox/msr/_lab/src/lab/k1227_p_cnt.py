"""🎯 12/27 70% 플랜 격자 조각 — 시장 cnt (k1227_plan 을 불러 시장만 바꿔 돌림). 결과: market/lab/k1227_plan_cnt.json"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1227_plan as P
P.MARKET = "cnt"; P.LIMIT = 175
main = P.main
if __name__ == "__main__":
    P.main()
