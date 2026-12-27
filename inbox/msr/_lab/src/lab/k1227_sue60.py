"""📣 12/27 원인 가르기 — k1226_sue(미국)를 종목 60개·짧게 돌려 봄. k1226_sue 요청만 결과 없이 사라져서, 양(시간)이 문제인지 내용이 문제인지 가름. 결과: market/lab/k1227_sue60.json"""
import os, sys, signal
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1226_sue as S
try:
    signal.alarm(300)
except Exception:
    pass
_orig = S.earn_dates
S.earn_dates = lambda tks, budget=0: _orig(list(tks)[:60], 70)
S.MARKETS = ("us",); S.OUT = "market/lab/k1227_sue60.json"
if __name__ == "__main__":
    S.main()
