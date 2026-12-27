"""🧩 12/27 계산 조각 — 미국 공시 매출·이익 성장 묶음(받아 둔 공시 파일로 k1226_fund 계산만). 결과: market/lab/k1226_fund.json"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1227_lib as L
import k1226_fund as F
F.load_events = lambda tks: L.load_fund()
main = F.main
if __name__ == "__main__":
    F.main()
