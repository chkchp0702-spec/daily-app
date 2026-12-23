"""📈 12/23 16시 — k1223_probe: 실험 칸이 살아 있는지 + k1222_spxeps 가 어디서 느린지 재기(위키 읽기 · 150종목 시세 한 묶음 · EPS 날짜 5종목) · 3분 안 · 숫자 판정 없음"""
import json, time, datetime as dt, signal, os
from pathlib import Path
OUT = Path('market/lab/k1223_probe.json')
def _bye(*_):
    OUT.write_text(json.dumps(R, ensure_ascii=False, indent=1), encoding='utf-8'); os._exit(3)
R = {'at': dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime('%Y-%m-%d %H:%M'), 'steps': {}}
signal.signal(signal.SIGALRM, _bye); signal.alarm(300)
OUT.parent.mkdir(parents=True, exist_ok=True)
def step(nm, fn):
    t = time.time()
    try:
        v = fn(); R['steps'][nm] = {'ok': True, 'sec': round(time.time() - t, 1), 'v': v}
    except Exception as e:
        R['steps'][nm] = {'ok': False, 'sec': round(time.time() - t, 1), 'err': str(e)[:200]}
    OUT.write_text(json.dumps(R, ensure_ascii=False, indent=1), encoding='utf-8')
def wiki():
    import requests
    r = requests.get('https://en.wikipedia.org/wiki/List_of_S%26P_500_companies', timeout=30, headers={'User-Agent': 'Mozilla/5.0 (lab research; contact none)'})
    return {'code': r.status_code, 'kb': len(r.content) // 1024}
def dl():
    import yfinance as yf
    tk = ['AAPL', 'MSFT', 'AMZN', 'GOOGL', 'META', 'NVDA', 'JPM', 'XOM', 'JNJ', 'PG', 'WMT', 'KO', 'PFE', 'INTC', 'CSCO', 'ORCL', 'IBM', 'GE', 'C', 'BAC'] * 1
    df = yf.download(tk, start='2006-06-01', auto_adjust=False, progress=False, threads=True)
    return {'n': len(tk), 'rows': int(len(df)), 'cols_ok': int(df['Close'].notna().any().sum())}
def eps():
    import yfinance as yf
    o = {}
    for t in ['AAPL', 'MSFT', 'XOM', 'JNJ', 'GE']:
        t0 = time.time()
        try:
            ed = yf.Ticker(t).get_earnings_dates(limit=100); o[t] = [0 if ed is None else int(len(ed)), round(time.time() - t0, 1)]
        except Exception as e:
            o[t] = ['err ' + str(e)[:60], round(time.time() - t0, 1)]
    return o
def ver():
    import yfinance, pandas, sys
    return {'yf': yfinance.__version__, 'pd': pandas.__version__, 'py': sys.version.split()[0]}
step('ver', ver); step('wiki', wiki); step('dl20', dl); step('eps5', eps)
R['done'] = True
OUT.write_text(json.dumps(R, ensure_ascii=False, indent=1), encoding='utf-8')
print(json.dumps(R, ensure_ascii=False))
