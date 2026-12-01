"""📈 12/1 (사용자 「네 추천대로」) — Q12/1-1 「그때 큰 것 5개」 절반 칸 확인 3개
 ① 알파벳 시총 2배(A주+C주 두 번 더함) 바로잡기 → 1등 판(T5 같은 비중 분기)·절반 섞기 다시
 ② 실제 🎯 틀(k1106_exectime3 · 월말 흐름 포함) 위 재측정 준비 — 서버의 틀 소스를 읽어 결과에 적음(다음 요청에서 씀)
 ③ 절반 섞기 자체 흔들기(N 4·6 · 주기 · 비용 0.25% · 순위 늦춤 · 목표 변동성·아래 한도 ±20% · 한 종목씩 빼기 · 시총 ±30% 20판)
결과: market/lab/k1201_topcap2.json
"""
import json, os, sys, math, datetime as dt, importlib.util, inspect, signal
from pathlib import Path
import numpy as np, pandas as pd

def _bye(*_):
    print('시간 초과 25분 — 스스로 끝냄', flush=True); os._exit(3)

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = Path('market/lab/k1201_topcap2.json')
if not Path('market/lab').exists():
    OUT = ROOT / 'market' / 'lab' / 'k1201_topcap2.json'

spec = importlib.util.spec_from_file_location('tc', HERE / 'k1201_topcap.py')
T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)
try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1500)
except Exception:
    pass


def dump_src():
    out = {'lab_files': sorted(p.name for p in HERE.glob('*.py'))[-80:]}
    sys.path.insert(0, str(ROOT))
    for nm in ('k1106_exectime3', 'k1028_qflow', 'k1117_attack', 'k1124_longbond'):
        p = HERE / f'{nm}.py'
        if p.exists():
            txt = p.read_text(errors='replace')
            out[nm] = txt[:45000]
            out[nm + '_len'] = len(txt)
        else:
            out[nm] = None
    return out


def main():
    res = {'at': dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime('%Y-%m-%d %H:%M KST'), 'test': T.TEST}
    try:
        res['src'] = dump_src()
    except Exception as e:
        res['src_err'] = str(e)[:300]
    C, A, sh, src = T.load()
    end = str(C['SPY'].dropna().index[-1].date()); res['end'] = end
    g_before = sh.get('GOOGL')
    if 'GOOGL' in sh:
        sh['GOOGL'] = sh['GOOGL'] / 2.0   # ① A주+C주 시총을 두 번 더한 것 바로잡기
    names = [t for t in T.UNIV if t in sh and t in A.columns and A[t].notna().sum() > 250]
    last = {t: float(C[t].dropna().iloc[-1]) for t in names}
    res['cap_now_bn(바로잡은 뒤)'] = dict(sorted({t: round(sh[t] * last[t] / 1e9, 1) for t in names}.items(), key=lambda x: -x[1])[:12])
    res['googl_fix'] = {'before_bn': round(g_before * last['GOOGL'] / 1e9, 1) if g_before else None, 'after_bn': round(sh['GOOGL'] * last['GOOGL'] / 1e9, 1)}
    R = A[names].pct_change(fill_method=None)
    CAP = C[names] * pd.Series({t: sh[t] for t in names})
    spx = C['^GSPC'].dropna() if C['^GSPC'].notna().sum() > 1000 else C['SPY'].dropna()
    on = T.regime(spx)
    rq = A['QQQ'].pct_change(fill_method=None); rc = A['BIL'].pct_change(fill_method=None).fillna(0)
    S0 = '2008-06-02'; idx = R.loc[S0:].index

    def fr(ra, **k):
        return T.frame(ra.reindex(idx).fillna(0), rc, on, rq, **k)

    sq = T.split(fr(rq), rc)
    q_is, q_os = sq['is']['cagr'], sq['oos']['cagr']
    res['qqq_frame'] = {'is': q_is, 'oos': q_os, 'oos_mdd': sq['oos']['mdd'], 'worst': sq['oos']['worst_year']}

    def row(s, qs):
        return {'is': s['is']['cagr'], 'oos': s['oos']['cagr'], 'oos_mdd': s['oos']['mdd'], 'worst': s['oos']['worst_year'],
                'is_d': round(s['is']['cagr'] - qs['is']['cagr'], 2), 'oos_d': round(s['oos']['cagr'] - qs['oos']['cagr'], 2)}

    # ① 바로잡은 시총으로 격자(같은 비중만 · N 3·5·7 × Y·Q·M) + 1등 + 고른 종목
    grid = {}
    for N in (3, 5, 7, 10):
        for fq in ('Y', 'Q', 'M'):
            b = T.basket(R, CAP, N, 'ew', fq, 0.001, start=S0)
            grid[f'T{N}_ew_{fq}'] = row(T.split(fr(b.pct_change().fillna(0)), rc), sq)
    res['grid_fixed'] = grid
    pick = max(grid, key=lambda k: grid[k]['is']); res['pick_fixed'] = pick
    log = {}
    T.basket(R, CAP, 5, 'ew', 'Y', 0.001, start=S0, log=log)
    res['picks_by_year(T5·연말)'] = log
    b5 = T.basket(R, CAP, 5, 'ew', 'Q', 0.001, start=S0); r5 = b5.pct_change().fillna(0)
    n5 = fr(r5)
    res['T5_ew_Q_fixed'] = {'frame': T.split(n5, rc), 'turn': b5.attrs.get('turn_per_year')}

    # ③ 절반 섞기 흔들기 — 매일 반반이 아니라 「분기 맞춤」: 바구니 칸 50% + QQQ 50% (분기 말 다시 맞춤)
    def half(rb, f=0.5):
        return f * rb + (1 - f) * rq.reindex(idx).fillna(0)

    H = {}
    H['기준 절반(T5·같은 비중·분기)'] = row(T.split(fr(half(r5)), rc), sq)
    for f in (0.4, 0.6, 0.33):
        H[f'섞는 몫 {int(f*100)}%'] = row(T.split(fr(half(r5, f)), rc), sq)

    def one(tag, N=5, fq='Q', cost=0.001, lag=1, excl=(), noise=None, **fk):
        b = T.basket(R, CAP, N, 'ew', fq, cost, lag=lag, start=S0, excl=excl, noise=noise)
        s = T.split(fr(half(b.pct_change().fillna(0)), cost=cost, **fk), rc)
        qs = T.split(fr(rq, cost=cost, **fk), rc)
        H[tag] = row(s, qs)

    one('N=4', N=4); one('N=6', N=6)
    one('주기 Y', fq='Y'); one('주기 M', fq='M')
    one('비용 0.25%', cost=0.0025)
    one('순위 21일 전', lag=21); one('순위 63일 전', lag=63)
    one('목표 변동성 ×0.8', target=0.176); one('목표 변동성 ×1.2', target=0.264)
    one('아래 한도 0.56', floor=0.56); one('아래 한도 0.84', floor=0.84)
    for x in ('NVDA', 'AAPL', 'MSFT', 'AMZN', 'GOOGL', 'META', 'TSLA', 'AVGO'):
        if x in names:
            one(f'{x} 없이', excl=(x,))
    one('NVDA·AAPL 없이', excl=('NVDA', 'AAPL'))
    res['half_shake'] = H
    rng = np.random.default_rng(11); nz = []
    for _ in range(20):
        noise = np.exp(rng.normal(0, 0.3, len(names)))
        b = T.basket(R, CAP, 5, 'ew', 'Q', 0.001, start=S0, noise=noise)
        s = T.split(fr(half(b.pct_change().fillna(0))), rc)
        nz.append((round(s['is']['cagr'] - q_is, 2), round(s['oos']['cagr'] - q_os, 2), s['oos']['mdd']))
    res['half_cap_noise'] = {'all': nz, 'oos_min': min(x[1] for x in nz), 'oos_med': float(np.median([x[1] for x in nz])),
                             'oos_ge2': sum(1 for x in nz if x[1] >= 2), 'is_pos': sum(1 for x in nz if x[0] > 0),
                             'mdd_worst': min(x[2] for x in nz)}
    hb = T.split(fr(half(r5)), rc)
    res['half_yr_diff'] = {y: round(v - sq['oos']['yr'].get(y, 0), 1) for y, v in hb['oos']['yr'].items()}
    res['half_yr_diff_is'] = {y: round(v - sq['is']['yr'].get(y, 0), 1) for y, v in hb['is']['yr'].items()}
    res['half_full'] = hb
    res['spy_hold'] = T.split((1 + A['SPY'].pct_change(fill_method=None).reindex(idx).fillna(0)).cumprod(), rc)
    # 실제 🎯 틀 위에 얹을 때 쓸 일별 바구니 수익(다음 요청이 읽음)
    try:
        p = (OUT.parent / 'k1201_t5q_daily.csv')
        OUT.parent.mkdir(parents=True, exist_ok=True)
        pd.DataFrame({'t5q': r5}).to_csv(p, float_format='%.8f')
        res['daily_csv'] = str(p)
    except Exception as e:
        res['daily_err'] = str(e)[:200]
    res['note'] = '틀 = 🎯 닮은꼴(월말 흐름 뺌). 알파벳 시총 ÷2. 절반 = 바구니 50% + QQQ 50% 매일 맞춤 근사. 후보 55개 지금 상장 종목(생존 편향).'
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(res, ensure_ascii=False, indent=1, default=str))
    print('pick', pick, grid[pick], 'half', H['기준 절반(T5·같은 비중·분기)'])


if __name__ == '__main__':
    main()
