# 12/28 휴장일 가짜 봉 확인 — 한국·홍콩 12/25 봉이 어떻게 오는지
import prob
H = prob.load_hist(["^KS11", "^HSI", "^N225"])
for s in ["^KS11", "^HSI", "^N225"]:
    d = H[s].tail(6)
    print(s); print(d.to_string())
