# 🧪 실험 칸 도우미 설명서 (서버가 자동으로 만듦 · 코드가 아니라 함수 목록)

# 🌙 킥 포트 밤 연구 실험실
- 실험 하나 = `src/lab/kMMDD_<주제>.py` 하나. 결과는 `market/lab/kMMDD_<주제>.json` 에 쓴다.
- 돌리기: `gh api -X POST repos/chkchp0702-spec/market-strategy-report/actions/workflows/lab.yml/dispatches -f ref=main -f inputs[script]=src/lab/kMMDD_<주제>.py` → 끝나면 `git pull` (로그: market/lab/_last_log.txt)
- 공통 틀은 `src/conc_bt.py`(stats·regimes·IS/OOS 나누기), `src/rules7.py`(킥 규칙), `src/rules_bt.py`(섹터 ETF 규칙 검증)를 가져다 쓴다.
- 판정 기준: 2008-07~2016 에서 고르고 2017~ 에서 시험. 시험 구간에서 S&P 대비 연수익 + 이면서 최대낙폭이 S&P 보다 작고, 손잡이를 조금 바꿔도(±20%) 결과가 유지돼야 「통과」.
- 연구 일지: brain/kick_lab.md
 

## src/conc_bt.py
- ROOT = Path(__file__).resolve().parent.parent
- OUT = ROOT / 'market' / 'conc_bt.json'
- KST = dt.timezone(dt.timedelta(hours=9))
- SECT = ['XLB', 'XLE', 'XLF', 'XLI', 'XLK', 'XLP', 'XLU', 'XLV', 'XLY']
- THEME = ['SOXX', 'IGV', 'IBB', 'ITA', 'XHB', 'KRE', 'XME', 'XOP', 'IYT', 'QQQ', 'XLRE', 'XLC', 'SKYY', 'CIBR', 'TAN', 'PAVE', 'G
- NAMES = {'XLB': '소재', 'XLE': '에너지', 'XLF': '금융', 'XLI': '산업재', 'XLK': '기술', 'XLP': '필수소비재', 'XLU': '유틸리티', 'XLV': '헬스케어', 'XLY':
- START = '2008-07-01'
- COST = 0.001
- def stats(nav: pd.Series, bench: pd.Series | None=None)  
- def regimes(spx: pd.Series, univ: pd.DataFrame)  
- REG_LAB = {'none': '판정 없이 늘 집중', 'A': 'S&P 200일선 위', 'B': '200일선 위 + 50일선>200일선', 'C': 'B + 200일선이 오르는 중', 'D': 'C + 종목 60% 이상 200
- def regime_eval(px: pd.Series, reg: pd.Series)  
- def momentum(C: pd.DataFrame, kind: str)  
- def _prep(C, univ, mom)  
- def simulate(C, univ, spy, bil, reg, k, mode, off, reb, mom, start, end, conv=False)  반환: 일별 NAV. 판단일 t 종가 → t+1 종가부터 새 비중.
- BORROW = 0.005
- def sim_exp(C, reg, on: dict, off: dict, start, end, sat=0.0, sat_k=3, sat_univ=None, reb='W')  on/off: {티커: 비중} (BIL 음수 = 빌림). sat>0 이면 상승장일 때 그만큼을 모멘텀 상위 sat_k 위성으로(on 비중은 1-sat 로 줄임).
- EXP = [('cur', '지금 포트 닮은꼴 — 늘 섹터 같은 비중 74% + 현금 26%', None, None, 0, 0), ('e100', '상승장 S&P 100% · 아니면 S&P 50%+현금 50%', {'SPY':
- def exposure(C, R, spy, end, out)  
- def main()  

## src/rules7.py
- RULE_FROM = '2026-10-12'
- CASH_BY_QUAD = {'상승 국면': 5, '시장 우위': 5, '경기 속 조정': 10, '경기 우위': 15, '후반부 · 천장 조심': 15, '시장 약세': 15, '엇갈림': 25, '경기 약세': 35, '하락 국면': 40
- VOL_FROM = '2026-10-13'
- VOL_BAND = 0.05
- VOL_ROLES = {'base': {'role': '방어형', 'lb': 20, 'target': 15, 'floor': 0.3}, 'kick': {'role': '중간', 'lb': 20, 'target': 18, 'floor': 
- def vol_line(spy, qqq, lb)  S&P500½+나스닥100½ 하루 수익의 lb일 실현 변동성(연율, 소수) — pandas Series
- def held_scale_line(spy, qqq, p)  → (변동성 Series, 밴드 걸린 배율 Series) · p = VOL_ROLES[...]
- def raw_scale(vol, target, floor)  vol: 연율 소수(0.14) · target: % 숫자(15) → 배율 0~1
- def hold_band(vals, band=VOL_BAND)  배율 줄 → 5%p 넘게 바뀔 때만 따라가는 줄 (잦은 매매 막기)
- def is_gold(name: str)  
- def quad(c, t)  daily-app regime.py 의 quad 와 같은 경계
- def is_cash(name: str)  
- def stats_of(series_list, spy)  칸의 상품들(그날까지 잘린 종가 Series들) → {mom, rel63, below50, below200}. 자료가 모자라면 None
- def rule_weights(alloc, stats, qd, use=('cash', 'tilt', 'brake'), vol_scale=None)  alloc: [(이름, 비중%)] · stats: 이름 → stats_of 결과 · qd: 국면 이름 → ({이름: 새 비중}, {이름: 이유}, 현금 목표)

## src/rules_bt.py
- ROOT = Path(__file__).resolve().parent.parent
- OUT = ROOT / 'market' / 'rules_bt.json'
- ASSETS = ['XLB', 'XLE', 'XLF', 'XLI', 'XLK', 'XLP', 'XLU', 'XLV', 'XLY', 'GLD']
- NAMES = {'XLB': '소재', 'XLE': '에너지', 'XLF': '금융', 'XLI': '산업재', 'XLK': '기술', 'XLP': '필수소비재', 'XLU': '유틸리티', 'XLV': '헬스케어', 'XLY':
- START = '2008-07-01'
- STRATS = [('same', '같은 비중 (현금 10%)', ()), ('cash', '① 국면 현금 · 킥 포트에 켬', ('cash',)), ('tilt', '③ 칸 기울이기', ('tilt',)), ('brake', '④
- def main()  

## src/kick_sleeve.py
- KST = dt.timezone(dt.timedelta(hours=9))
- ROOT = Path(__file__).resolve().parent.parent
- PORT = ROOT / 'market' / 'port.json'
- CANDS = ROOT / 'market' / 'kick_cands.json'
- OUT = ROOT / 'market' / 'kick.json'
- WFZ = ROOT / 'market' / 'whale_basket.json'
- RAW = 'https://raw.githubusercontent.com/chkchp0702-spec/daily-app/main/'
- PARAMS = ROOT / 'market' / 'kick_params.json'
- _DEF = {'sleeve': 0.15, 'slots': 5, 'stop': -0.05, 'take': 0.15, 'time_d': 15, 'time_min': 0.03, 'brake': -0.06, 'brake_d': 10,
- WHALE_RAW = 'https://raw.githubusercontent.com/chkchp0702-spec/whale40/main/data/signals.json'
- BIO = {'EcoR1 Capital', 'Baker Bros. Advisors', 'BVF', 'Perceptive Advisors', 'Deep Track Capital', 'Avoro Capital Advisors', 
- NOT_STOCK = {'SPY', 'QQQ', 'IWM', 'DIA', 'VOO', 'IVV', 'RSP', 'XLF', 'XLP', 'XLI', 'XLE', 'XLK', 'XLV', 'XLU', 'XLY', 'XLB', 'XLC', 
- QEND = {'Q1': '-03-31', 'Q2': '-06-30', 'Q3': '-09-30', 'Q4': '-12-31'}
- def whale_lists()  분기 → (목록 공개일, [종목]) — whale40 의 13F 큰 신규 포지션
- PRI = {**_DEF['pri'], **_P.get('pri', {})}
- OFF = set(_P.get('off', []))
- OFF_FROM = _P.get('off_from', {}) or {}
- MIX = _P.get('mix') or {}
- MIX_FROM = MIX.get('from', '9999')
- PARK = _P.get('park') or {}
- def sl_at(d)  
- def w2_at(d, base)  
- SRC_NAME = {'nh52': '🏔 신고가', 'pead': '📊 실적 표류', 'dip': '🩹 급락 반등', 'trend': '🧭 추세', 'earn': '📊 실적 갭', 'focus': '🎯 집중 돌파', 'cup_eye':
- TAG = {'cup_eye': '☕', 'cup': '☕', 'gap': '📈', 'accum': '🤫', 'whale': '🐋', 'focus': '🎯', 'lead': '🔗', 'earn': '📊', 'nh52': '🏔'
- KICK_SRCS = ['cup_eye', 'cup', 'gap', 'accum', 'whale', 'earn', 'nh52', 'pead', 'dip', 'cust', 'ins']
- IDEAS = ('nh52', 'pead', 'dip', 'trend', 'cust', 'ins')
- def _rj(path, d=None)  
- IB = _rj(ROOT / 'market' / 'kick_ideas_bt.json').get('ideas', {})
- IL = _rj(ROOT / 'market' / 'kick_ideas_live.json')
- Q16B = _rj(ROOT / 'market' / 'q16_bt.json')
- Q18B = _rj(ROOT / 'market' / 'q18_bt.json')
- Q10B = _rj(ROOT / 'market' / 'q10_bt.json')
- Q15B = _rj(ROOT / 'market' / 'q15_bt.json')
- Q13B = _rj(ROOT / 'market' / 'q13_bt.json')
- BK = Q13B.get('brake') or {}
- Q16X = _rj(ROOT / 'market' / 'q16b_bt.json')
- QL = _rj(ROOT / 'market' / 'q16_live.json')
- _EXM = {'f10': {'hold': 10}, 'f20': {'hold': 20}, 'f40': {'hold': 40}, 's8_20': {'stop': -0.08, 'hold': 20}, 's8t20_20': {'stop
- def src_exit(src)  신호마다 다른 출구 — 없으면 None(킥 기본: −5% 손절 · +15% 절반 · 15일 시간 손절)
- XR = {k: src_exit(k) for k in ('nh52', 'pead', 'dip', 'cust', 'ins')}
- def xr_doc(x)  
- GUARD_FAM = lambda s: 'cup' if s in ('cup', 'cup_eye') else s
- def guard_state(closed, i, gs)  그날(i)까지 닫힌 거래로 신호별 한도 상태 → {fam: {"mult": 1/0.5/0, "dd": %, "eq": %, "why"}} · gs 는 되짚기 동안 들고 다니는 기억
- TRIAL_N = 10
- def proof()  신호별 성과 확인 — {src: {n, pf, avg, on, why}}
- def short(x)  
- def get_json(path)  
- def collect(now)  새 신호를 후보 장부에 쌓는다 (앞으로는 성적 파일이 300개로 잘려도 장부에 남음)
- def trend_slice(D, nin, nout, wmode)  🧭 자산 추세 칸 — src/kick_ideas_bt.py trend_run 과 같은 규칙(신호 다음 날 종가 실행 · 왕복 0.5%). → ({날짜: 값}, 들고 있는 것, 거래)
- BRAIN_GATE_FROM = '2026-10-14'
- def is_brain(v)  
- def brain_gate()  두뇌 선제 아이디어 킥 편입 문: 승패 난 것 20건↑ · 승률 45%↑ · 평균 + 일 때만 열림
- def main()  

## src/lab/k1028_qflow.py
- OUT = Path('market/lab/k1028_qflow.json')
- G_PORT = {'SPY': 0.475, 'QQQ': 0.475, 'GLD': 0.05}
- RD_PORT = {'SPY': 0.315, 'QQQ': 0.315, 'GLD': 0.11}
- G_CONC = {'SPY': 0.5, 'QQQ': 0.5, 'GLD': 0.0}
- RD_CONC = {'SPY': 0.25, 'QQQ': 0.25, 'GLD': 0.0}
- def drifts(C)  
- def rfe(idx)  
- def make(C, DM, DQ, K=5, th=0.005, f=0.6, mode='M', fq=None, Kq=None, lag=2)  돌려줌: 부호 신호 sig(+1 = 펀드가 주식 팔 차례), 그날 옮길 몫 fs
- def edge(C, sig, mask, a, b, bond='TLT')  
- def core_run(C, reg, idx, sc, sig, fs, G, Rd, bond='TLT', band=0.05)  
- def main()  

## src/lab/k1111_splitcore.py
- OUT = Path('market/lab/k1111_splitcore.json')
- def sticky(s, k=3)  
- def split_run(C, regS, regQ, idx, scS, scQ, sig, fs, G, Rd, bond='TLT', band=0.05)  core_run 과 같은 규칙 — 단 S 칸·Q 칸이 각자 국면(regS/regQ)·배율(scS/scQ). 금 칸은 두 국면 평균.
- def main()  

## src/lab/k1106_portexec2.py
- OUT = Path('market/lab/k1106_portexec2.json')
- A = math.sqrt(252) * 100
- def tstat(x)  
- def main()  

## 지금 있는 실험 결과 파일
- market/lab/k1105_resmom.json
- market/lab/k1105_riskmenu.json
- market/lab/k1105_thrflow.json
- market/lab/k1105_volmeas.json
- market/lab/k1106_coreglob.json
- market/lab/k1106_exectime.json
- market/lab/k1106_exectime2.json
- market/lab/k1106_exectime3.json
- market/lab/k1106_portexec.json
- market/lab/k1106_portexec2.json
- market/lab/k1108_crash.json
- market/lab/k1109_bundle.json
- market/lab/k1109_fill.json
- market/lab/k1109_flowsize.json
- market/lab/k1109_portmenu.json
- market/lab/k1109_strev.json
- market/lab/k1110_ddctl.json
- market/lab/k1110_kvol.json
- market/lab/k1110_trendstop.json
- market/lab/k1111_krexec.json
- market/lab/k1111_preearn.json
- market/lab/k1111_preearn2.json
- market/lab/k1111_splitcore.json
- market/lab/k1112_megamom.json
- market/lab/k1112_pebridge.json
- market/lab/k1112_pecal.json
- market/lab/k1112_strongcore.json
- market/lab/k1113_betaladder.json
- market/lab/k1113_pitsect.json
- market/lab/k1113_pitsleeve.json
- market/lab/k1113_trail.json
- market/lab/k1114_fomc.json
- market/lab/k1115_costexit.json
- market/lab/k1116_btcsleeve.json
- market/lab/k1116_btcvol.json
- market/lab/k1116_volbrk.json
- market/lab/k1117_attack.json
- market/lab/k1117_attack2.json
- market/lab/k1117_macro.json
- market/lab/k1118_fastback.json
- market/lab/k1118_holdband.json
- market/lab/k1118_portattack.json
- market/lab/k1119_credit.json
- market/lab/k1119_downbeta.json
- market/lab/k1119_rateshock.json
- market/lab/k1120_krwbtc.json
- market/lab/k1120_krwbtc2.json
- market/lab/k1120_n100mix.json
- market/lab/k1120_n100pit.json
- market/lab/k1120_seasonal.json
- market/lab/k1123_dualsat.json
- market/lab/k1123_flowgate.json
- market/lab/k1123_midmom.json
- market/lab/k1124_flowstock.json
- market/lab/k1124_longbond.json
- market/lab/k1129_line_confirm.json
- market/lab/k1130_deep.json
- market/lab/k1130_graded.json
- market/lab/k1130_now_vs_wait.json
- market/lab/kr_flow_hist.json
