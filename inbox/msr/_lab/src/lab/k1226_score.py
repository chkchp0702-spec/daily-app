"""🧮 12/26 사용자 「시장, 업종, 종목 성공 확률 높이기 · 시작해」 — ① 시장 「점수판」
지금까지: 신호 하나씩(10가지 × 6개 시장)은 대부분 미달. 안 해 본 것 = 「여러 조건을 동시에 세기」 + 「지수 밖 자료(공포지수·금리·신용·구리/금·달러)」.
시장 6곳(한·미·중 본토·홍콩·중국 기술·일본) 지수마다 날마다 조건 14가지가 켜졌는지 세고, 켜진 비율(점수)대별로
  다음 날 종가부터 63·126·252거래일 뒤 지수가 오른 비율을 봄. 날짜는 21거래일마다 하나(겹침 줄이기).
조건(시장 안 8): a200 지수>200일선 · a50 지수>50일선 · gx 50일선>200일선 · m12 1년 등락>0 · b200 200일선 위 종목 비율≥50% · b50 50일선 위 종목 비율≥50%
               · nh 1년 고점 −10% 안 · calm 석 달 흔들림 < 지난 1년 가운데값
조건(시장 밖 6 · 미국 자료 · 아시아 시장은 하루 전 값): vix 공포지수<20 · curve 미국 10년−3개월 금리>0 · cred 하이일드/국채 비율>200일선
               · cug 구리/금 비율>200일선 · usd 달러지수<200일선 · spx S&P500>200일선(미국 시장은 a200 과 같아 뺌)
점수대: H 켜진 비율 75%↑ · M2 50~75% · M1 25~50% · L 25%↓ (쓸 수 있는 조건이 8개↑인 날만)
미리 정한 합격선(결과 보기 전 고정): 한 점수대가 날짜 40개↑(앞 ~2015·뒤 2016~ 각각 12개↑) · 126일 뒤 오른 비율 70%↑(앞·뒤 각각 65%↑)
  · 아무 날보다 8%p↑(앞·뒤 각각 5%p↑) · 앞·뒤 평균 + · 우연 검사 p 0.05↓(점수 줄을 1년↑ 밀어 300번 — 가짜 자료 시험에서 24칸 중 1칸이 우연히 넘어 12/26 결과 보기 전에 추가).
  6개 시장 × 4칸 = 24칸을 보므로 「같은 점수대가 두 시장 이상」에서 넘을 때만 튼튼.
배워서 시험(더 엄격): 앞 구간(~2015)에서 켜졌을 때가 꺼졌을 때보다 5%p↑ 좋았던 조건만 고르고(반대면 뒤집어 씀), 뒤 구간(2016~)에서만 채점.
  합격선: 고른 조건 3개↑ · 뒤 구간 H 칸 날짜 15개↑ · 126일 뒤 오른 비율 70%↑ · 뒤 구간 아무 날보다 8%p↑ · 평균 +.
한계: 종목 폭은 오늘 목록 종목으로만(없어진 회사 빠짐) · 21일 간격이어도 126일 구간은 서로 겹침 · 매수 추천 아님. 결과: market/lab/k1226_score.json
"""
import json, os, sys, signal, datetime as dt
import numpy as np, pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1224_u as U
import k1222_trend as K


def _bye(*_):
    print("시간 초과 — 스스로 끝냄", flush=True); os._exit(3)


try:
    signal.signal(signal.SIGALRM, _bye); signal.alarm(1350)
except Exception:
    pass

SPLIT = U.SPLIT; HS = (63, 126, 252); STEP = 21; OUT = "market/lab/k1226_score.json"
XT = ["^VIX", "^TNX", "^IRX", "HYG", "IEF", "HG=F", "GC=F", "DX-Y.NYB", "^GSPC"]
CN = {"a200": "지수 > 200일선", "a50": "지수 > 50일선", "gx": "50일선 > 200일선", "m12": "1년 등락 > 0", "b200": "200일선 위 종목 절반↑", "b50": "50일선 위 종목 절반↑",
      "nh": "1년 고점 −10% 안", "calm": "석 달 흔들림이 1년 가운데값보다 작음", "vix": "공포지수(VIX) < 20", "curve": "미국 10년 − 3개월 금리 > 0",
      "cred": "하이일드/국채 비율 > 200일선", "cug": "구리/금 비율 > 200일선", "usd": "달러지수 < 200일선", "spx": "S&P500 > 200일선"}
BK = ("H", "M2", "M1", "L"); BN = {"H": "조건 75%↑ 켜짐", "M2": "50~75%", "M1": "25~50%", "L": "25%↓"}


def st(xs):
    xs = np.array([x for x in xs if x == x], float)
    if len(xs) == 0:
        return {"n": 0}
    return {"n": int(len(xs)), "up": round(100 * float((xs > 0).mean())), "avg": round(100 * float(xs.mean()), 1), "med": round(100 * float(np.median(xs)), 1), "worst": round(100 * float(xs.min()), 1)}


def bucket(f):
    if f != f:
        return None
    return "H" if f >= 0.75 else ("M2" if f >= 0.5 else ("M1" if f >= 0.25 else "L"))


def tri(cond, valid):
    """1 켜짐 · 0 꺼짐 · nan 자료 없음"""
    out = np.where(np.asarray(cond, bool), 1.0, 0.0); out[~np.asarray(valid, bool)] = np.nan
    return out


def conds(D, X, key):
    C, reg, cal = D["C"], D["reg"], D["cal"]; T = len(reg)
    i50 = reg.rolling(50, min_periods=40).mean(); i200 = reg.rolling(200, min_periods=150).mean()
    ma50 = C.rolling(50, min_periods=40).mean(); ma200 = C.rolling(200, min_periods=150).mean()
    n50 = ma50.notna().sum(axis=1); n200 = ma200.notna().sum(axis=1)
    b50 = (C > ma50).sum(axis=1) / n50.replace(0, np.nan); b200 = (C > ma200).sum(axis=1) / n200.replace(0, np.nan)
    hi = reg.rolling(252, min_periods=120).max(); vol = reg.pct_change().rolling(63, min_periods=40).std(); vmed = vol.rolling(252, min_periods=150).median()
    r252 = reg / reg.shift(252) - 1
    R = {"a200": tri(reg > i200, i200.notna()), "a50": tri(reg > i50, i50.notna()), "gx": tri(i50 > i200, i200.notna()), "m12": tri(r252 > 0, r252.notna()),
         "b200": tri(b200 >= 0.5, n200 >= 40), "b50": tri(b50 >= 0.5, n50 >= 40), "nh": tri(reg / hi - 1 >= -0.10, hi.notna()), "calm": tri(vol < vmed, vmed.notna())}
    lag = 0 if key == "us" else 1

    def al(t):
        if t not in X:
            return None
        s = X[t].copy(); s.index = pd.to_datetime(s.index).tz_localize(None) if getattr(s.index, "tz", None) is not None else pd.to_datetime(s.index)
        s = s[~s.index.duplicated()].sort_index().reindex(s.index.union(cal)).ffill().reindex(cal)
        return s.shift(lag) if lag else s
    vx = al("^VIX"); tnx = al("^TNX"); irx = al("^IRX"); hyg = al("HYG"); ief = al("IEF"); cu = al("HG=F"); au = al("GC=F"); dx = al("DX-Y.NYB"); sp = al("^GSPC")
    if vx is not None:
        R["vix"] = tri(vx < 20, vx.notna())
    if tnx is not None and irx is not None:
        R["curve"] = tri(tnx - irx > 0, (tnx - irx).notna())
    if hyg is not None and ief is not None:
        q = hyg / ief; m = q.rolling(200, min_periods=150).mean(); R["cred"] = tri(q > m, m.notna())
    if cu is not None and au is not None:
        q = cu / au; m = q.rolling(200, min_periods=150).mean(); R["cug"] = tri(q > m, m.notna())
    if dx is not None:
        m = dx.rolling(200, min_periods=150).mean(); R["usd"] = tri(dx < m, m.notna())
    if sp is not None and key != "us":
        m = sp.rolling(200, min_periods=150).mean(); R["spx"] = tri(sp > m, m.notna())
    return R


def frac(R, keys, inv=()):
    M = np.vstack([(1 - R[k]) if k in inv else R[k] for k in keys]); av = (~np.isnan(M)).sum(axis=0)
    f = np.nansum(M, axis=0) / np.where(av > 0, av, np.nan)
    return f, av


def run(key, X):
    D = U.load(key)
    if D is None:
        return {"err": "지수 자료 없음"}
    reg, cal = D["reg"], D["cal"]; rv = reg.values; T = len(cal); dates = [str(x.date()) for x in cal]
    R = conds(D, X, key); keys = list(R.keys())
    fw = {h: np.array([(rv[t + 1 + h] / rv[t + 1] - 1) if t + 1 + h < T and rv[t + 1] > 0 else np.nan for t in range(T)]) for h in HS}
    smp = [t for t in range(260, T, STEP)]; A = [t for t in smp if dates[t] < SPLIT]; B = [t for t in smp if dates[t] >= SPLIT]
    base = {h: {"all": st(fw[h][smp]), "a": st(fw[h][A]), "b": st(fw[h][B])} for h in HS}
    f, av = frac(R, keys); need = min(8, len(keys))
    out = {"name": D["name"], "n_stock": int(D["C"].shape[1]), "first": dates[260] if T > 260 else None, "last": dates[-1], "n_cond": len(keys), "base": base, "bk": {}, "pass": [], "cond": {}}
    for b in BK:
        pick = lambda S: [t for t in S if av[t] >= need and bucket(f[t]) == b]
        tab = {h: {"all": st(fw[h][pick(smp)]), "a": st(fw[h][pick(A)]), "b": st(fw[h][pick(B)])} for h in HS}
        x = tab[126]; ok = False; why = "표본 부족"
        if x["all"].get("n", 0) >= 40 and x["a"].get("n", 0) >= 12 and x["b"].get("n", 0) >= 12:
            ok = bool(x["all"]["up"] >= 70 and x["a"]["up"] >= 65 and x["b"]["up"] >= 65 and x["all"]["up"] - base[126]["all"]["up"] >= 8
                      and x["a"]["up"] - base[126]["a"]["up"] >= 5 and x["b"]["up"] - base[126]["b"]["up"] >= 5 and x["a"]["avg"] > 0 and x["b"]["avg"] > 0)
            why = "합격" if ok else "기준 미달"
        # 우연 검사: 점수 줄을 1년↑ 밀어 놓고(자료의 흐름은 그대로) 같은 칸의 오른 비율이 진짜만큼 나오는 횟수
        p = None; real = x["all"].get("up")
        if real is not None and x["all"].get("n", 0) >= 20 and T > 800:
            rng = np.random.default_rng(7); hit = 0; tot = 0
            for _ in range(300):
                sh = int(rng.integers(252, T - 252)); fs = np.roll(f, sh); S = [t for t in smp if bucket(fs[t]) == b]; v = fw[126][S]; v = v[v == v]
                if len(v) >= 20:
                    tot += 1; hit += int(round(100 * float((v > 0).mean())) >= real)
            p = round(hit / tot, 3) if tot >= 100 else None
        if ok and (p is None or p > 0.05):
            ok = False; why = "우연 검사 미달(p %s)" % p
        if ok:
            out["pass"].append(b)
        out["bk"][b] = {"tab": tab, "ok": ok, "why": why, "p": p}
    # 조건 하나씩
    sel, inv = [], []
    for k in keys:
        r = R[k]; row = {}
        for nm, S in (("all", smp), ("a", A), ("b", B)):
            row[nm] = {"on": st(fw[126][[t for t in S if r[t] == 1]]), "off": st(fw[126][[t for t in S if r[t] == 0]])}
        out["cond"][k] = row
        a = row["a"]
        if a["on"].get("n", 0) >= 20 and a["off"].get("n", 0) >= 20:
            d = a["on"]["up"] - a["off"]["up"]
            if d >= 5:
                sel.append(k)
            elif d <= -5:
                sel.append(k); inv.append(k)
    tr = {"sel": sel, "inv": inv, "ok": False, "why": "고른 조건 3개 미만"}
    if len(sel) >= 3:
        tf, tav = frac(R, sel, inv); tneed = max(3, int(np.ceil(len(sel) * 0.6)))
        tr["bk"] = {}
        for b in BK:
            S = [t for t in B if tav[t] >= tneed and bucket(tf[t]) == b]
            tr["bk"][b] = {h: st(fw[h][S]) for h in HS}
        x = tr["bk"]["H"][126]; bb = base[126]["b"]
        if x.get("n", 0) >= 15:
            tr["ok"] = bool(x["up"] >= 70 and x["up"] - bb["up"] >= 8 and x["avg"] > 0); tr["why"] = "합격" if tr["ok"] else "기준 미달"
        else:
            tr["why"] = "표본 부족"
        tr["now"] = {"frac": (None if tf[-1] != tf[-1] else round(float(tf[-1]), 2)), "bucket": bucket(tf[-1]) if tav[-1] >= tneed else None}
    out["train"] = tr
    t = T - 1
    out["now"] = {"asof": dates[t], "on": [k for k in keys if R[k][t] == 1], "off": [k for k in keys if R[k][t] == 0], "na": [k for k in keys if R[k][t] != R[k][t]],
                  "frac": (None if f[t] != f[t] else round(float(f[t]), 2)), "bucket": bucket(f[t]) if av[t] >= need else None,
                  "hist": [{"d": dates[u], "f": (None if f[u] != f[u] else round(float(f[u]), 2))} for u in range(max(0, T - 1 - 21 * 12), T, 21)]}
    return out


def main():
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "why": "🧮 시장 점수판 — 조건 14가지를 동시에 세기 + 지수 밖 자료(사용자 12/26 「시장, 업종, 종목 성공 확률 높이기」)",
         "how": "날마다 켜진 조건 비율 → 점수대(H 75%↑ · M2 50~75 · M1 25~50 · L 25↓) · 21거래일마다 한 날 · 다음 날 종가부터 63·126·252거래일 뒤 지수 · up = 오른 비율 · a ~2015 / b 2016~",
         "cn": CN, "bn": BN, "pass_rule": "날짜 40개↑(앞·뒤 12개↑) · 126일 오른 비율 70%↑(앞·뒤 65%↑) · 아무 날보다 8%p↑(앞·뒤 5%p↑) · 앞·뒤 평균 + · 우연 검사 p 0.05↓",
         "train_rule": "앞 구간에서 5%p↑ 차이 난 조건만 골라(반대면 뒤집음) 뒤 구간에서만 채점 · H 칸 15개↑ · 70%↑ · 뒤 구간 아무 날보다 8%p↑",
         "note": "24칸을 보므로 우연히 넘는 칸이 섞임 — 같은 점수대가 두 시장 이상에서 넘을 때만 튼튼 · 매수 추천 아님"}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    try:
        X = U.dl2(XT, "2003-01-01")["Close"]
    except Exception as e:
        print("시장 밖 자료 실패", repr(e)[:200], flush=True); X = {}
    R["xt"] = sorted(X.keys())
    for key in ("kr", "us", "cn", "hk", "cnt", "jp"):
        try:
            R[key] = run(key, X)
        except Exception as e:
            import traceback; traceback.print_exc()
            R[key] = {"err": repr(e)[:300]}
        json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1); print(key, "끝", flush=True)
    for key in ("kr", "us", "cn", "hk", "cnt", "jp"):
        o = R.get(key) or {}
        if "bk" not in o:
            print(key, o.get("err")); continue
        print(key, "합격", o["pass"], "base126", o["base"][126]["all"].get("up"), "지금", o["now"]["frac"], o["now"]["bucket"], "| 배움", o["train"]["sel"], o["train"]["why"])
        for b in BK:
            x = o["bk"][b]["tab"][126]; print("  ", b, x["all"].get("n"), x["all"].get("up"), "a", x["a"].get("up"), "b", x["b"].get("up"), o["bk"][b]["why"], "p", o["bk"][b]["p"])


if __name__ == "__main__":
    main()
